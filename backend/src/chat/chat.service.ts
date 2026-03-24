import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ChatMessage } from './chat.types';

interface OpenConversationInput {
  currentUserId: number;
  otherUserId: number;
}

@Injectable()
export class ChatService {
  private ensureSchemaPromise: Promise<void> | null = null;

  constructor(private readonly prisma: PrismaService) {}

  private async ensureChatSchemaReady(): Promise<void> {
    if (this.ensureSchemaPromise) {
      return this.ensureSchemaPromise;
    }

    this.ensureSchemaPromise = (async () => {
      await this.prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS conversations (
          id SERIAL PRIMARY KEY,
          participant_one_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          participant_two_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await this.prisma.$executeRawUnsafe(`
        CREATE UNIQUE INDEX IF NOT EXISTS conversations_participant_one_id_participant_two_id_key
        ON conversations(participant_one_id, participant_two_id);
      `);

      await this.prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS conversations_participant_one_id_participant_two_id_idx
        ON conversations(participant_one_id, participant_two_id);
      `);

      await this.prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS private_messages (
          id SERIAL PRIMARY KEY,
          conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
          sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          text TEXT NOT NULL,
          created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await this.prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS private_messages_conversation_id_created_at_idx
        ON private_messages(conversation_id, created_at);
      `);

      await this.prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS private_messages_sender_id_idx
        ON private_messages(sender_id);
      `);
    })();

    return this.ensureSchemaPromise;
  }

  private isTableMissingError(error: unknown): boolean {
    return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2021';
  }

  private async withChatSchemaRetry<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (!this.isTableMissingError(error)) {
        throw error;
      }

      await this.ensureChatSchemaReady();
      return operation();
    }
  }

  async openConversation(input: OpenConversationInput) {
    const currentUserId = Number(input.currentUserId);
    const otherUserId = Number(input.otherUserId);

    if (!Number.isInteger(currentUserId) || !Number.isInteger(otherUserId)) {
      throw new BadRequestException('Both currentUserId and otherUserId must be valid integers.');
    }

    if (currentUserId === otherUserId) {
      throw new BadRequestException('You cannot open a conversation with yourself.');
    }

    const [participantOneId, participantTwoId] = this.normalizeParticipants(currentUserId, otherUserId);

    const conversation = await this.withChatSchemaRetry(() =>
      this.prisma.conversation.upsert({
        where: {
          participantOneId_participantTwoId: {
            participantOneId,
            participantTwoId,
          },
        },
        update: {},
        create: {
          participantOneId,
          participantTwoId,
        },
        include: {
          participantOne: {
            select: {
              id: true,
              displayName: true,
            },
          },
          participantTwo: {
            select: {
              id: true,
              displayName: true,
            },
          },
          messages: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            include: {
              sender: {
                select: {
                  id: true,
                  displayName: true,
                },
              },
            },
          },
        },
      }),
    );

    return this.toConversationSummary(conversation, currentUserId);
  }

  async getConversationsForUser(userId: number) {
    const normalizedUserId = Number(userId);

    if (!Number.isInteger(normalizedUserId)) {
      throw new BadRequestException('userId must be a valid integer.');
    }

    const conversations = await this.withChatSchemaRetry(() =>
      this.prisma.conversation.findMany({
        where: {
          OR: [{ participantOneId: normalizedUserId }, { participantTwoId: normalizedUserId }],
        },
        include: {
          participantOne: {
            select: {
              id: true,
              displayName: true,
            },
          },
          participantTwo: {
            select: {
              id: true,
              displayName: true,
            },
          },
          messages: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            include: {
              sender: {
                select: {
                  id: true,
                  displayName: true,
                },
              },
            },
          },
        },
        orderBy: {
          updatedAt: 'desc',
        },
      }),
    );

    return conversations.map((conversation) => this.toConversationSummary(conversation, normalizedUserId));
  }

  async getMessages(conversationId: number, currentUserId: number): Promise<ChatMessage[]> {
    const normalizedConversationId = Number(conversationId);
    const normalizedUserId = Number(currentUserId);

    if (!Number.isInteger(normalizedConversationId) || !Number.isInteger(normalizedUserId)) {
      throw new BadRequestException('conversationId and userId must be valid integers.');
    }

    const conversation = await this.withChatSchemaRetry(() =>
      this.prisma.conversation.findUnique({
        where: { id: normalizedConversationId },
        select: {
          id: true,
          participantOneId: true,
          participantTwoId: true,
        },
      }),
    );

    if (!conversation) {
      throw new BadRequestException('Conversation not found.');
    }

    this.assertParticipant(conversation.participantOneId, conversation.participantTwoId, normalizedUserId);

    const messages = await this.withChatSchemaRetry(() =>
      this.prisma.privateMessage.findMany({
        where: { conversationId: normalizedConversationId },
        orderBy: { createdAt: 'asc' },
      }),
    );

    return messages.map((message) => {
      const recipientId =
        conversation.participantOneId === message.senderId
          ? conversation.participantTwoId
          : conversation.participantOneId;

      return {
        id: message.id,
        conversationId: message.conversationId,
        senderId: message.senderId,
        recipientId,
        text: message.text,
        createdAt: message.createdAt.toISOString(),
      };
    });
  }

  async createMessage(conversationId: number, senderId: number, text: string): Promise<ChatMessage> {
    const normalizedConversationId = Number(conversationId);
    const normalizedSenderId = Number(senderId);
    const normalizedText = text?.trim();

    if (!Number.isInteger(normalizedConversationId) || !Number.isInteger(normalizedSenderId)) {
      throw new BadRequestException('conversationId and senderId must be valid integers.');
    }

    if (!normalizedText) {
      throw new BadRequestException('Message text is required.');
    }

    const conversation = await this.withChatSchemaRetry(() =>
      this.prisma.conversation.findUnique({
        where: { id: normalizedConversationId },
        select: {
          id: true,
          participantOneId: true,
          participantTwoId: true,
        },
      }),
    );

    if (!conversation) {
      throw new BadRequestException('Conversation not found.');
    }

    this.assertParticipant(conversation.participantOneId, conversation.participantTwoId, normalizedSenderId);

    const message = await this.withChatSchemaRetry(() =>
      this.prisma.privateMessage.create({
        data: {
          conversationId: normalizedConversationId,
          senderId: normalizedSenderId,
          text: normalizedText,
        },
      }),
    );

    await this.withChatSchemaRetry(() =>
      this.prisma.conversation.update({
        where: { id: normalizedConversationId },
        data: {
          updatedAt: new Date(),
        },
      }),
    );

    const recipientId =
      conversation.participantOneId === normalizedSenderId
        ? conversation.participantTwoId
        : conversation.participantOneId;

    return {
      id: message.id,
      conversationId: message.conversationId,
      senderId: message.senderId,
      recipientId,
      text: message.text,
      createdAt: message.createdAt.toISOString(),
    };
  }

  private normalizeParticipants(a: number, b: number): [number, number] {
    return a < b ? [a, b] : [b, a];
  }

  private assertParticipant(participantOneId: number, participantTwoId: number, userId: number): void {
    if (participantOneId !== userId && participantTwoId !== userId) {
      throw new ForbiddenException('You are not a participant in this conversation.');
    }
  }

  private toConversationSummary(
    conversation: {
      id: number;
      participantOneId: number;
      participantTwoId: number;
      participantOne: { id: number; displayName: string };
      participantTwo: { id: number; displayName: string };
      updatedAt: Date;
      createdAt: Date;
      messages: Array<{
        id: number;
        text: string;
        createdAt: Date;
        senderId: number;
        sender: { id: number; displayName: string };
      }>;
    },
    currentUserId: number,
  ) {
    const otherParticipant =
      conversation.participantOneId === currentUserId ? conversation.participantTwo : conversation.participantOne;

    const lastMessage = conversation.messages[0]
      ? {
          id: conversation.messages[0].id,
          text: conversation.messages[0].text,
          createdAt: conversation.messages[0].createdAt.toISOString(),
          senderId: conversation.messages[0].senderId,
          senderName: conversation.messages[0].sender.displayName,
        }
      : null;

    return {
      id: conversation.id,
      otherParticipant,
      updatedAt: conversation.updatedAt.toISOString(),
      createdAt: conversation.createdAt.toISOString(),
      lastMessage,
    };
  }
}
