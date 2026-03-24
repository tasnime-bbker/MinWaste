import { Body, Controller, Get, ParseIntPipe, Post, Query } from '@nestjs/common';
import { ChatGateway } from './chat.gateway';
import { ChatService } from './chat.service';

@Controller('chat')
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    private readonly chatGateway: ChatGateway,
  ) {}

  @Get('conversations')
  async getConversations(@Query('userId', ParseIntPipe) userId: number) {
    return this.chatService.getConversationsForUser(userId);
  }

  @Post('conversations/open')
  async openConversation(
    @Body('currentUserId', ParseIntPipe) currentUserId: number,
    @Body('otherUserId', ParseIntPipe) otherUserId: number,
  ) {
    return this.chatService.openConversation({
      currentUserId,
      otherUserId,
    });
  }

  @Get('messages')
  async getMessages(
    @Query('conversationId', ParseIntPipe) conversationId: number,
    @Query('userId', ParseIntPipe) userId: number,
  ) {
    return this.chatService.getMessages(conversationId, userId);
  }

  @Post('messages')
  async sendMessage(
    @Body('conversationId', ParseIntPipe) conversationId: number,
    @Body('senderId', ParseIntPipe) senderId: number,
    @Body('text') text: string,
  ) {
    const message = await this.chatService.createMessage(conversationId, senderId, text);
    this.chatGateway.emitPrivateMessage(message);
    return message;
  }
}
