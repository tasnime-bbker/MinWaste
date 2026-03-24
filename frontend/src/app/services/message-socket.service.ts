import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { firstValueFrom } from 'rxjs';

export interface PrivateMessage {
  id: number;
  conversationId: number;
  senderId: number;
  recipientId: number;
  text: string;
  createdAt: string;
}

export interface ConversationSummary {
  id: number;
  otherParticipant: {
    id: number;
    displayName: string;
  };
  updatedAt: string;
  createdAt: string;
  lastMessage: {
    id: number;
    text: string;
    createdAt: string;
    senderId: number;
    senderName: string;
  } | null;
}

@Injectable({
  providedIn: 'root',
})
export class MessageSocketService {
  private readonly http = inject(HttpClient);
  private readonly socket: Socket;
  private readonly apiBase = 'http://localhost:3000/chat';
  private readonly storageKey = 'minwaste_user_id';

  readonly currentUserId = signal(this.resolveCurrentUserId());
  readonly conversations = signal<ConversationSummary[]>([]);
  readonly selectedConversationId = signal<number | null>(null);
  readonly messages = signal<PrivateMessage[]>([]);
  readonly loadingConversations = signal(false);
  readonly loadingMessages = signal(false);
  readonly connected = signal(false);
  readonly unreadConversations = signal<Record<number, number>>({});

  readonly selectedConversation = computed(() =>
    this.conversations().find((conversation) => conversation.id === this.selectedConversationId()) ?? null,
  );

  readonly unreadMessagesCount = computed(() =>
    Object.values(this.unreadConversations()).reduce((sum, count) => sum + count, 0),
  );

  constructor() {
    this.socket = io('http://localhost:3000/messages', {
      transports: ['websocket'],
      auth: {
        userId: this.currentUserId(),
      },
    });

    this.socket.on('connect', () => {
      this.connected.set(true);
      this.socket.emit('chat.join', { userId: this.currentUserId() });
    });

    this.socket.on('disconnect', () => {
      this.connected.set(false);
    });

    this.socket.on('chat.message', (message: PrivateMessage) => {
      if (!message || !message.conversationId) {
        return;
      }

      this.conversations.update((currentConversations) =>
        currentConversations
          .map((conversation) => {
            if (conversation.id !== message.conversationId) {
              return conversation;
            }

            return {
              ...conversation,
              updatedAt: message.createdAt,
              lastMessage: {
                id: message.id,
                text: message.text,
                createdAt: message.createdAt,
                senderId: message.senderId,
                senderName:
                  message.senderId === this.currentUserId()
                    ? 'You'
                    : conversation.otherParticipant.displayName,
              },
            };
          })
          .sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt)),
      );

      if (this.selectedConversationId() === message.conversationId) {
        this.messages.update((currentMessages) => {
          if (currentMessages.some((existingMessage) => existingMessage.id === message.id)) {
            return currentMessages;
          }

          return [...currentMessages, message];
        });

        return;
      }

      this.unreadConversations.update((currentUnreadConversations) => ({
        ...currentUnreadConversations,
        [message.conversationId]: (currentUnreadConversations[message.conversationId] ?? 0) + 1,
      }));
    });
  }

  async loadConversations(): Promise<void> {
    this.loadingConversations.set(true);

    try {
      const userId = this.currentUserId();
      const params = new HttpParams().set('userId', userId.toString());
      const conversations = await firstValueFrom(
        this.http.get<ConversationSummary[]>(`${this.apiBase}/conversations`, { params }),
      );
      this.conversations.set(conversations ?? []);
    } finally {
      this.loadingConversations.set(false);
    }
  }

  async openConversationWithUser(otherUserId: number): Promise<void> {
    const payload: { currentUserId: number; otherUserId: number } = {
      currentUserId: this.currentUserId(),
      otherUserId,
    };

    const openedConversation = await firstValueFrom(
      this.http.post<ConversationSummary>(`${this.apiBase}/conversations/open`, payload),
    );

    this.conversations.update((currentConversations) => {
      const withoutOpenedConversation = currentConversations.filter(
        (conversation) => conversation.id !== openedConversation.id,
      );
      return [openedConversation, ...withoutOpenedConversation];
    });

    await this.selectConversation(openedConversation.id);
  }

  async selectConversation(conversationId: number): Promise<void> {
    this.selectedConversationId.set(conversationId);
    this.loadingMessages.set(true);

    try {
      const params = new HttpParams()
        .set('conversationId', conversationId.toString())
        .set('userId', this.currentUserId().toString());

      const conversationMessages = await firstValueFrom(
        this.http.get<PrivateMessage[]>(`${this.apiBase}/messages`, { params }),
      );

      this.messages.set(conversationMessages ?? []);
      this.unreadConversations.update((currentUnreadConversations) => {
        const nextUnreadConversations = { ...currentUnreadConversations };
        delete nextUnreadConversations[conversationId];
        return nextUnreadConversations;
      });
    } finally {
      this.loadingMessages.set(false);
    }
  }

  async sendMessage(text: string): Promise<void> {
    const conversationId = this.selectedConversationId();
    const normalizedText = text.trim();

    if (!conversationId || !normalizedText) {
      return;
    }

    await firstValueFrom(
      this.http.post<PrivateMessage>(`${this.apiBase}/messages`, {
        conversationId,
        senderId: this.currentUserId(),
        text: normalizedText,
      }),
    );
  }

  private resolveCurrentUserId(): number {
    const storedUserId = Number(localStorage.getItem(this.storageKey));

    if (Number.isInteger(storedUserId) && storedUserId > 0) {
      return storedUserId;
    }

    localStorage.setItem(this.storageKey, '1');
    return 1;
  }

  setCurrentUserId(userId: number): void {
    if (!Number.isInteger(userId) || userId <= 0 || userId === this.currentUserId()) {
      return;
    }

    this.currentUserId.set(userId);
    localStorage.setItem(this.storageKey, userId.toString());

    this.socket.auth = {
      userId,
    };
    this.socket.connect();

    this.messages.set([]);
    this.selectedConversationId.set(null);
    this.unreadConversations.set({});

    void this.loadConversations();
  }

  async initialize(): Promise<void> {
    await this.loadConversations();

    const firstConversationId = this.conversations()[0]?.id;
    if (firstConversationId) {
      await this.selectConversation(firstConversationId);
    }
  }

  async ensureConversationFromRoute(otherUserId?: number | null): Promise<void> {
    if (!otherUserId || !Number.isInteger(otherUserId) || otherUserId <= 0) {
      return;
    }

    await this.openConversationWithUser(otherUserId);
  }

  disconnect(): void {
    this.socket.disconnect();
  }

  reconnect(): void {
    if (!this.socket.connected) {
      this.socket.connect();
    }
  }

  asDate(value: string): Date {
    return new Date(value);
  }

  isCurrentUserMessage(message: PrivateMessage): boolean {
    return message.senderId === this.currentUserId();
  }

  trackByConversation(_index: number, conversation: ConversationSummary): number {
    return conversation.id;
  }

  trackByMessage(_index: number, message: PrivateMessage): number {
    return message.id;
  }

  refreshConversations(): Promise<void> {
    return this.loadConversations();
  }

  connectNow(): void {
    this.reconnect();
  }

  selectConversationById(conversationId: number): Promise<void> {
    return this.selectConversation(conversationId);
  }

  openConversation(otherUserId: number): Promise<void> {
    return this.openConversationWithUser(otherUserId);
  }

  sendTextMessage(text: string): Promise<void> {
    return this.sendMessage(text);
  }

  getCurrentUserId(): number {
    return this.currentUserId();
  }

  getConnectionState(): boolean {
    return this.connected();
  }

  getUnreadCount(): number {
    return this.unreadMessagesCount();
  }

  getSelectedConversationId(): number | null {
    return this.selectedConversationId();
  }

  getConversations(): ConversationSummary[] {
    return this.conversations();
  }

  getMessages(): PrivateMessage[] {
    return this.messages();
  }

  getSelectedConversation() {
    return this.selectedConversation();
  }

  getLoadingConversations(): boolean {
    return this.loadingConversations();
  }

  getLoadingMessages(): boolean {
    return this.loadingMessages();
  }

  getUnreadConversations(): Record<number, number> {
    return this.unreadConversations();
  }

  clearUnreadForConversation(conversationId: number): void {
    this.unreadConversations.update((currentUnreadConversations) => {
      const nextUnreadConversations = { ...currentUnreadConversations };
      delete nextUnreadConversations[conversationId];
      return nextUnreadConversations;
    });
  }
}
