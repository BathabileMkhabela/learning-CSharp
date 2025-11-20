import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { UserService } from '../../../../core/services/user.service';
import { MessageService } from '../../../../core/services/message.service';
import { ChatService } from '../../../../core/services/chat.service';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.css']
})
export class ChatComponent implements OnInit, OnDestroy {
  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;

  users: any[] = [];
  activeUsers: any[] = [];
  conversations: any[] = [];
  selectedConversation: any = null;
  messages: any[] = [];
  newMessage = '';
  isTyping = false;
  typingUsers: Set<number> = new Set();
  selectedUserId: number | null = null;
  selectedUser: any = null;

  constructor(
    private userService: UserService,
    private messageService: MessageService,
    private chatService: ChatService,
    public auth: AuthService,
    private router: Router
  ) {}

  async ngOnInit(): Promise<void> {
    // Check if user is logged in
    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    console.log('User ID:', this.auth.getUserId());
    console.log('User Role:', this.auth.getUserRole());

    // Wait a bit for auth to complete
    setTimeout(async () => {
      await this.chatService.startConnection();
      this.loadUsers();
      this.loadConversations();
    }, 1000);

    this.chatService.activeUsers$.subscribe(users => {
      this.activeUsers = users;
      console.log('Active users received:', users);
    });

    this.chatService.messages$.subscribe(message => {
      console.log('New message received:', message);
      // Add the new message to the messages array
      this.messages = [...this.messages, message];
      this.scrollToBottom();
    });
  }

  ngOnDestroy(): void {
    // Cleanup if needed
  }

  loadUsers(): void {
    this.userService.getActiveUsers().subscribe({
      next: (users) => {
        console.log('Users loaded:', users);
        this.users = users;
        this.activeUsers = users;
      },
      error: (error) => {
        console.error('Error loading users:', error);
      }
    });
  }

  loadConversations(): void {
    // Implementation for loading user conversations
    // This would call your backend API
  }

  selectUser(user: any): void {
    console.log('User selected:', user);
    this.selectedUserId = user.id;
    this.selectedUser = user;

    // Create or select conversation with user
    const existingConvo = this.conversations.find(c =>
      c.members.some((m: any) => m.id === user.id)
    );

    if (existingConvo) {
      this.selectConversation(existingConvo);
    } else {
      // Create new conversation
      this.selectConversation({
        id: Date.now(), // Temporary ID
        isGroup: false,
        members: [user],
        messages: []
      });
    }

    // Load existing messages for this conversation
    this.loadMessagesWithUser(user.id);
  }

  async selectConversation(conversation: any): Promise<void> {
    this.selectedConversation = conversation;
    if (conversation.id) {
      await this.chatService.joinConversation(conversation.id);
    }
  }

  loadMessagesWithUser(receiverId: number): void {
    const currentUserId = this.auth.getUserId();
    if (currentUserId && receiverId) {
      this.messageService.getMessages(currentUserId, receiverId).subscribe({
        next: (messages) => {
          console.log('Messages loaded:', messages);
          this.messages = messages || [];
          this.scrollToBottom();
        },
        error: (error) => {
          console.error('Error loading messages:', error);
          this.messages = []; // Initialize empty if error
        }
      });
    }
  }

  async sendMessage(): Promise<void> {
    if (!this.newMessage.trim() || !this.selectedUser) return;

    const currentUserId = this.auth.getUserId();
    const receiverId = this.selectedUser.id;

    if (!currentUserId || !receiverId) return;

    try {
      // Create a temporary message for immediate UI update
      const tempMessage = {
        id: Date.now(), // Temporary ID
        senderId: currentUserId,
        receiverId: receiverId,
        content: this.newMessage,
        timestamp: new Date().toISOString(),
        isTemp: true
      };

      // Add to messages immediately for instant feedback
      this.messages = [...this.messages, tempMessage];
      this.newMessage = '';
      this.scrollToBottom();

      // Send via SignalR
      await this.chatService.sendMessage(receiverId, tempMessage.content);

      // Send via HTTP API as backup
      this.messageService.sendMessage(currentUserId, receiverId, tempMessage.content).subscribe({
        next: (savedMessage) => {
          console.log('Message saved via API:', savedMessage);
          // Replace temp message with saved message
          this.messages = this.messages.map(msg =>
            msg.isTemp ? savedMessage : msg
          );
        },
        error: (error) => {
          console.error('Error saving message via API:', error);
        }
      });

    } catch (error) {
      console.error('Error sending message:', error);
    }
  }

  async sendFile(event: any): Promise<void> {
    const file = event.target.files[0];
    if (!file) return;

    // Implement file upload logic here
    // After upload, send message with file URL
  }

  getCurrentUserName(): string {
    const currentUser = this.activeUsers.find(u => u.id === this.auth.getUserId());
    return currentUser?.fullName || 'User';
  }

  getSelectedUserName(): string {
    return this.selectedUser?.fullName || 'Select a user';
  }

  getUserInitial(userId: number): string {
    const user = this.activeUsers.find(u => u.id === userId) || this.users.find(u => u.id === userId);
    return user ? user.fullName.charAt(0).toUpperCase() : 'U';
  }

  isMyMessage(message: any): boolean {
    return message.senderId === this.auth.getUserId();
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      if (this.messagesContainer) {
        this.messagesContainer.nativeElement.scrollTop =
          this.messagesContainer.nativeElement.scrollHeight;
      }
    }, 100);
  }

  formatTime(date: string): string {
    return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
}
