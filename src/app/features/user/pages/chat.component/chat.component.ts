import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { UserService } from '../../../../core/services/user.service';
import { MessageService } from '../../../../core/services/message.service';
import { ChatService } from '../../../../core/services/chat.service';
import { VideoCallComponent } from '../../../shared/components/video-call.component/video-call.component';
import { VideoCallService } from '../../../../core/services/video-call.service';
import { Subscription } from 'rxjs';
@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, VideoCallComponent],
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.css'],
})
export class ChatComponent implements OnInit, OnDestroy {
  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;

  users: any[] = [];
  activeUsers: any[] = [];
  conversations: any[] = [];
  selectedConversation: any = null;
  messages: any[] = [];
  messageText: string = '';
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
    private router: Router,
   private videoCallService: VideoCallService
  ) {}

  async ngOnInit(): Promise<void> {
    this.videoCallService.startConnection();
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

    this.chatService.activeUsers$.subscribe((users) => {
      this.activeUsers = users;
    });

    this.chatService.messages$.subscribe((messages) => {
      this.messages = messages;
      this.scrollToBottom();
    });
  }

  ngOnDestroy(): void {
    // Cleanup if needed
  }

  loadUsers(): void {
    this.userService.getActiveUsers().subscribe({
      next: (users) => {
        console.log('Users loaded successfully:', users);
        this.users = users;
        this.activeUsers = users;
        console.log('Active users count:', this.activeUsers.length);

        if (this.activeUsers.length > 0) {
          console.log(
            'Available users:',
            this.activeUsers.map((u) => ({ id: u.id, name: u.fullName }))
          );
        } else {
          console.log('No active users found');
        }
      },
      error: (error) => {
        console.error('Error loading users:', error);
      },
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
    const existingConvo = this.conversations.find((c) =>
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
        messages: [],
      });
    }

    // Load existing messages for this user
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
      console.log(`Loading messages between ${currentUserId} and ${receiverId}`);

      this.messageService.getMessages(currentUserId, receiverId).subscribe({
        next: (messages) => {
          console.log('Messages loaded successfully:', messages);
          if (messages && Array.isArray(messages)) {
            this.messages = messages;
            console.log(`Loaded ${messages.length} messages`);
          } else {
            console.log('No messages returned or invalid format');
            this.messages = [];
          }
          this.scrollToBottom();
          this.logMessages();
        },
        error: (error) => {
          console.error('Error loading messages:', error);
          console.log('Continuing with empty messages array');
          this.messages = [];
          this.logMessages();
        },
      });
    }
  }

  async sendMessage(): Promise<void> {
    console.log('sendMessage called');
    console.log('newMessage:', this.newMessage);
    console.log('selectedUser:', this.selectedUser);

    if (!this.newMessage.trim() || !this.selectedUser) {
      console.log('Message empty or no user selected');
      return;
    }

    const currentUserId = this.auth.getUserId();
    const receiverId = this.selectedUser.id;

    console.log('currentUserId:', currentUserId);
    console.log('receiverId:', receiverId);

    if (!currentUserId || !receiverId) {
      console.log('Missing user IDs');
      return;
    }

    try {
      // Create a temporary message for immediate UI update
      const tempMessage = {
        id: Date.now(),
        senderId: currentUserId,
        receiverId: receiverId,
        content: this.newMessage,
        timestamp: new Date().toISOString(),
        isTemp: true,
      };

      console.log('Adding temp message to UI:', tempMessage);

      // Add to messages immediately for instant feedback
      this.messages = [...this.messages, tempMessage];
      this.newMessage = '';
      this.scrollToBottom();
      this.logMessages(); // Log after adding temp message

      console.log('Calling messageService.sendMessage via HTTP API');

      // Send via HTTP API (bypass SignalR for now)
      this.messageService.sendMessage(currentUserId, receiverId, tempMessage.content).subscribe({
        next: (savedMessage) => {
          console.log('Message saved via API:', savedMessage);
          // Replace temp message with saved message
          this.messages = this.messages.map((msg) => (msg.isTemp ? savedMessage : msg));
          this.logMessages(); // Log after replacing with saved message
        },
        error: (error) => {
          console.error('Error saving message via API:', error);
          console.error('Error details:', error.error);
          // Keep the temp message but mark it as failed
          const failedMessage = { ...tempMessage, failed: true };
          this.messages = this.messages.map((msg) => (msg.isTemp ? failedMessage : msg));
          this.logMessages(); // Log after marking as failed
        },
      });
    } catch (error) {
      console.error('Error in sendMessage:', error);
    }
  }
  // 🚀 START VIDEO CALL
  startVideoCall() {
    if (!this.selectedUser) return;
    this.videoCallService.initiateCall(this.selectedUser.id, 'video');
  }

  // 🎧 START AUDIO CALL
  startAudioCall() {
    if (!this.selectedUser) return;
    this.videoCallService.initiateCall(this.selectedUser.id, 'audio');
  }

  async sendFile(event: any): Promise<void> {
    const file = event.target.files[0];
    if (!file) return;

    // Implement file upload logic here
    // After upload, send message with file URL
  }

  getCurrentUserName(): string {
    const currentUser = this.activeUsers.find((u) => u.id === this.auth.getUserId());
    return currentUser?.fullName || 'User';
  }

  getSelectedUserName(): string {
    return this.selectedUser?.fullName || 'Select a user';
  }

  deleteMessage(message: any): void {
  if (!message.id || message.isTemp) {
    console.log('Cannot delete temporary message');
    return;
  }

  // Check if user owns the message
  if (message.senderId !== this.auth.getUserId()) {
    console.log('Cannot delete other users messages');
    return;
  }

  if (confirm('Are you sure you want to delete this message?')) {
    console.log('Deleting message:', message.id);

    // Mark message as deleting for UI feedback
    message.isDeleting = true;

    this.messageService.deleteMessage(message.id).subscribe({
      next: (response) => {
        console.log('Message deleted successfully:', response);
        // Remove message from the array
        this.messages = this.messages.filter(m => m.id !== message.id);
        this.logMessages();
      },
      error: (error) => {
        console.error('Error deleting message:', error);
        // Remove deleting state
        message.isDeleting = false;
        alert('Failed to delete message. Please try again.');
      }
    });
  }
}

// Add method to check if user can delete a message
canDeleteMessage(message: any): boolean {
  return message.senderId === this.auth.getUserId() && !message.isTemp && !message.isDeleting;
}

  getUserInitial(userId: number): string {
    const user =
      this.activeUsers.find((u) => u.id === userId) || this.users.find((u) => u.id === userId);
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

  // ADD THIS MISSING METHOD
  private logMessages(): void {
    console.log('Current messages:', this.messages);
    console.log('Messages count:', this.messages.length);

    if (this.messages.length > 0) {
      this.messages.forEach((msg, index) => {
        console.log(`Message ${index}:`, {
          id: msg.id,
          senderId: msg.senderId,
          content: msg.content,
          isTemp: msg.isTemp,
          failed: msg.failed,
          timestamp: msg.timestamp,
          createdAt: msg.createdAt
        });
      });
    }
  }
}
