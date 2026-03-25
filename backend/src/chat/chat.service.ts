import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ChatMessage } from './chat.types';

interface OpenConversationInput {
  currentUserId: string;
  otherUserId: string;
}

export interface ConversationSummary {
  id: string;
  otherParticipant: {
    id: string;
    displayName: string;
  };
  updatedAt: string;
  createdAt: string;
  lastMessage: {
    id: string;
    text: string;
    createdAt: string;
    senderId: string;
    senderName: string;
  } | null;
}

export interface ChatUserSummary {
  id: string;
  displayName: string;
  email: string;
}

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  async getAvailableUsers(limit = 20): Promise<ChatUserSummary[]> {
    const users = await this.prisma.user.findMany({
      where: {
        status: 'ACTIVE',
      },
      select: {
        id: true,
        displayName: true,
        email: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
      take: limit,
    });

    return users.map((user) => ({
      id: user.id,
      displayName: user.displayName ?? `User ${user.id}`,
      email: user.email,
    }));
  }

  async openConversation(input: OpenConversationInput): Promise<ConversationSummary> {
    const currentUserId = this.normalizeUserId(input.currentUserId, 'currentUserId');
    const otherUserId = this.normalizeUserId(input.otherUserId, 'otherUserId');

    if (currentUserId === otherUserId) {
      throw new BadRequestException('You cannot open a conversation with yourself.');
    }

    const [currentUser, otherUser] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: currentUserId },
        select: { id: true, displayName: true },
      }),
      this.prisma.user.findUnique({
        where: { id: otherUserId },
        select: { id: true, displayName: true },
      }),
    ]);

    if (!currentUser || !otherUser) {
      throw new BadRequestException('One or both users do not exist.');
    }

    const pair = this.normalizeParticipants(currentUserId, otherUserId);
    const existingMessage = await this.prisma.message.findFirst({
      where: {
        OR: [
          { senderId: pair[0], receiverId: pair[1] },
          { senderId: pair[1], receiverId: pair[0] },
        ],
      },
      orderBy: { createdAt: 'desc' },
      include: {
        sender: {
          select: {
            id: true,
            displayName: true,
          },
        },
      },
    });

    const now = new Date().toISOString();

    return {
      id: this.toConversationId(pair[0], pair[1]),
      otherParticipant: {
        id: otherUser.id,
        displayName: otherUser.displayName ?? `User ${otherUser.id}`,
      },
      updatedAt: existingMessage?.createdAt.toISOString() ?? now,
      createdAt: existingMessage?.createdAt.toISOString() ?? now,
      lastMessage: existingMessage
        ? {
            id: existingMessage.id,
            text: existingMessage.content,
            createdAt: existingMessage.createdAt.toISOString(),
            senderId: existingMessage.senderId,
            senderName: existingMessage.sender.displayName ?? `User ${existingMessage.sender.id}`,
          }
        : null,
    };
  }

  async getConversationsForUser(userId: string): Promise<ConversationSummary[]> {
    const normalizedUserId = this.normalizeUserId(userId, 'userId');

    const [currentUser, messages] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: normalizedUserId },
        select: { id: true },
      }),
      this.prisma.message.findMany({
        where: {
          OR: [{ senderId: normalizedUserId }, { receiverId: normalizedUserId }],
        },
        include: {
          sender: {
            select: {
              id: true,
              displayName: true,
            },
          },
          receiver: {
            select: {
              id: true,
              displayName: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    if (!currentUser) {
      throw new BadRequestException('User not found.');
    }

    const conversationsById = new Map<string, ConversationSummary>();

    for (const message of messages) {
      const [participantOneId, participantTwoId] = this.normalizeParticipants(message.senderId, message.receiverId);
      const conversationId = this.toConversationId(participantOneId, participantTwoId);

      if (conversationsById.has(conversationId)) {
        continue;
      }

      const otherParticipant =
        message.senderId === normalizedUserId
          ? message.receiver
          : message.sender;

      conversationsById.set(conversationId, {
        id: conversationId,
        otherParticipant: {
          id: otherParticipant.id,
          displayName: otherParticipant.displayName ?? `User ${otherParticipant.id}`,
        },
        updatedAt: message.createdAt.toISOString(),
        createdAt: message.createdAt.toISOString(),
        lastMessage: {
          id: message.id,
          text: message.content,
          createdAt: message.createdAt.toISOString(),
          senderId: message.senderId,
          senderName: message.sender.displayName ?? `User ${message.sender.id}`,
        },
      });
    }

    return Array.from(conversationsById.values()).sort(
      (a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt),
    );
  }

  async getMessages(conversationId: string, currentUserId: string): Promise<ChatMessage[]> {
    const normalizedCurrentUserId = this.normalizeUserId(currentUserId, 'userId');
    const [participantOneId, participantTwoId] = this.parseConversationId(conversationId);

    this.assertParticipant(participantOneId, participantTwoId, normalizedCurrentUserId);

    const messages = await this.prisma.message.findMany({
      where: {
        OR: [
          { senderId: participantOneId, receiverId: participantTwoId },
          { senderId: participantTwoId, receiverId: participantOneId },
        ],
      },
      orderBy: { createdAt: 'asc' },
    });

    return messages.map((message) => ({
      id: message.id,
      conversationId: this.toConversationId(participantOneId, participantTwoId),
      senderId: message.senderId,
      recipientId: message.receiverId,
      text: message.content,
      createdAt: message.createdAt.toISOString(),
    }));
  }

  async createMessage(conversationId: string, senderId: string, text: string): Promise<ChatMessage> {
    const normalizedSenderId = this.normalizeUserId(senderId, 'senderId');
    const [participantOneId, participantTwoId] = this.parseConversationId(conversationId);
    const normalizedText = text?.trim();

    if (!normalizedText) {
      throw new BadRequestException('Message text is required.');
    }

    this.assertParticipant(participantOneId, participantTwoId, normalizedSenderId);

    const recipientId = participantOneId === normalizedSenderId ? participantTwoId : participantOneId;

    const [sender, recipient] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: normalizedSenderId }, select: { id: true } }),
      this.prisma.user.findUnique({ where: { id: recipientId }, select: { id: true } }),
    ]);

    if (!sender || !recipient) {
      throw new BadRequestException('Sender or recipient not found.');
    }

    const message = await this.prisma.message.create({
      data: {
        senderId: normalizedSenderId,
        receiverId: recipientId,
        content: normalizedText,
      },
    });

    return {
      id: message.id,
      conversationId: this.toConversationId(participantOneId, participantTwoId),
      senderId: message.senderId,
      recipientId: message.receiverId,
      text: message.content,
      createdAt: message.createdAt.toISOString(),
    };
  }

  private normalizeUserId(value: string, fieldName: string): string {
    const normalized = value?.trim();

    if (!normalized) {
      throw new BadRequestException(`${fieldName} is required.`);
    }

    return normalized;
  }

  private normalizeParticipants(a: string, b: string): [string, string] {
    return a < b ? [a, b] : [b, a];
  }

  private toConversationId(participantOneId: string, participantTwoId: string): string {
    const [left, right] = this.normalizeParticipants(participantOneId, participantTwoId);
    return `${left}__${right}`;
  }

  private parseConversationId(conversationId: string): [string, string] {
    const normalized = conversationId?.trim();

    if (!normalized) {
      throw new BadRequestException('conversationId is required.');
    }

    const [left, right] = normalized.split('__');

    if (!left || !right || left === right) {
      throw new BadRequestException('conversationId is invalid.');
    }

    return this.normalizeParticipants(left, right);
  }

  private assertParticipant(participantOneId: string, participantTwoId: string, userId: string): void {
    if (participantOneId !== userId && participantTwoId !== userId) {
      throw new ForbiddenException('You are not a participant in this conversation.');
    }
  }
}
