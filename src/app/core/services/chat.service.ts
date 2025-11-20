// chat.service.ts - UPDATED with proper HTTP fallback
import { Injectable } from '@angular/core';
import { HubConnection, HubConnectionBuilder } from '@microsoft/signalr';
import { BehaviorSubject } from 'rxjs';
import { AuthService } from './auth.service';
import { Router } from '@angular/router';
import { MessageService } from './message.service';

@Injectable({
  providedIn: 'root',
})
export class ChatService {
  private hubConnection!: HubConnection;
  private messagesSubject = new BehaviorSubject<any[]>([]);
  public messages$ = this.messagesSubject.asObservable();
  private activeUsersSubject = new BehaviorSubject<any[]>([]);
  public activeUsers$ = this.activeUsersSubject.asObservable();
  private isConnected = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private messageService: MessageService
  ) {}

  async startConnection(): Promise<void> {
    const token = this.authService.getToken();

    if (!token) {
      console.warn('No token available for SignalR connection');
      this.router.navigate(['/login']);
      return;
    }

    this.hubConnection = new HubConnectionBuilder()
      .withUrl('http://localhost:5114/chathub', {
        accessTokenFactory: () => token,
      })
      .withAutomaticReconnect()
      .build();

    try {
      await this.hubConnection.start();
      console.log('SignalR connection started');
      this.isConnected = true;
      this.registerEvents();
    } catch (err) {
      console.error('Error while starting SignalR connection:', err);
      this.isConnected = false;
    }
  }

  private registerEvents(): void {
    this.hubConnection.on('ReceiveMessage', (message: any) => {
      console.log('Message received via SignalR:', message);
      const currentMessages = this.messagesSubject.value;
      this.messagesSubject.next([...currentMessages, message]);
    });

    this.hubConnection.on('ActiveUsersUpdated', (users: any[]) => {
      console.log('Active users updated:', users);
      this.activeUsersSubject.next(users);
    });

    this.hubConnection.on('UserTyping', (userId: number, isTyping: boolean) => {
      console.log(`User ${userId} typing: ${isTyping}`);
    });

    this.hubConnection.onclose((error) => {
      console.log('SignalR connection closed:', error);
      this.isConnected = false;
    });
  }

  isConnectionActive(): boolean {
    return this.isConnected && this.hubConnection?.state === 'Connected';
  }

  async sendMessage(
    receiverId: number,
    message: string,
    messageType: string = 'Text',
    fileUrl?: string
  ): Promise<void> {
    if (!this.isConnectionActive()) {
      console.warn('Cannot send message - SignalR not connected');
      // Fallback to HTTP API
      this.fallbackToHttp(receiverId, message);
      return;
    }

    try {
      await this.hubConnection.invoke('SendMessage', receiverId, message, messageType, fileUrl);
      console.log('Message sent via SignalR');
    } catch (err) {
      console.error('Error sending message via SignalR:', err);
      // Fallback to HTTP API
      this.fallbackToHttp(receiverId, message);
    }
  }

  private fallbackToHttp(receiverId: number, message: string): void {
    console.log('Falling back to HTTP API for message sending');
    const senderId = this.authService.getUserId();

    if (senderId && receiverId) {
      this.messageService.sendMessage(senderId, receiverId, message).subscribe({
        next: (savedMessage) => {
          console.log('Message saved via HTTP API:', savedMessage);
          // Emit the message through our subject so the UI updates
          const currentMessages = this.messagesSubject.value;
          this.messagesSubject.next([...currentMessages, savedMessage]);
        },
        error: (error) => {
          console.error('Error saving message via HTTP API:', error);
        }
      });
    }
  }

  async joinConversation(conversationId: number): Promise<void> {
    if (!this.isConnectionActive()) return;

    try {
      await this.hubConnection.invoke('JoinConversation', conversationId);
    } catch (err) {
      console.error('Error joining conversation:', err);
    }
  }

  async leaveConversation(conversationId: number): Promise<void> {
    if (!this.isConnectionActive()) return;

    try {
      await this.hubConnection.invoke('LeaveConversation', conversationId);
    } catch (err) {
      console.error('Error leaving conversation:', err);
    }
  }

  async typing(receiverId: number, isTyping: boolean): Promise<void> {
    if (!this.isConnectionActive()) return;

    try {
      await this.hubConnection.invoke('Typing', receiverId, isTyping);
    } catch (err) {
      console.error('Error sending typing indicator:', err);
    }
  }
}
