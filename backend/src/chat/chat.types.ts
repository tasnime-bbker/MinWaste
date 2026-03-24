export interface ChatMessage {
  id: number;
  conversationId: number;
  senderId: number;
  recipientId: number;
  text: string;
  createdAt: string;
}

export interface SendChatMessagePayload {
  conversationId: number;
  senderId: number;
  text: string;
}

export interface OpenConversationPayload {
  currentUserId: number;
  otherUserId: number;
}
