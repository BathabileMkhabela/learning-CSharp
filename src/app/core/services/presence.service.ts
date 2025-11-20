import { Injectable } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class PresenceService {
  private hubConnection?: signalR.HubConnection;
  private onlineUsersSubject = new BehaviorSubject<number[]>([]);
  public onlineUsers$ = this.onlineUsersSubject.asObservable();

  constructor() {}

  startConnection(): Promise<void> {
    // Get token directly from localStorage - no dependency on AuthService
    const token = localStorage.getItem('token');
    if (!token) {
      return Promise.reject('No token available');
    }

    this.hubConnection = new signalR.HubConnectionBuilder()
      .withUrl('http://localhost:5114/hubs/presence', {
        accessTokenFactory: () => token
      })
      .withAutomaticReconnect()
      .build();

    // Listen for user online events
    this.hubConnection.on('UserOnline', (data: any) => {
      console.log('User came online:', data);
      const currentOnline = this.onlineUsersSubject.value;
      if (!currentOnline.includes(data.userId)) {
        this.onlineUsersSubject.next([...currentOnline, data.userId]);
      }
    });

    // Listen for user offline events
    this.hubConnection.on('UserOffline', (data: any) => {
      console.log('User went offline:', data);
      const currentOnline = this.onlineUsersSubject.value;
      this.onlineUsersSubject.next(currentOnline.filter(id => id !== data.userId));
    });

    // Receive initial list of online users
    this.hubConnection.on('OnlineUsers', (userIds: number[]) => {
      console.log('Initial online users:', userIds);
      this.onlineUsersSubject.next(userIds);
    });

    return this.hubConnection
      .start()
      .then(() => {
        console.log('SignalR Connected - Presence tracking active');
      })
      .catch(err => {
        console.error('Error starting SignalR connection:', err);
        throw err;
      });
  }

  stopConnection(): Promise<void> {
    if (this.hubConnection) {
      return this.hubConnection.stop();
    }
    return Promise.resolve();
  }

  isUserOnline(userId: number): boolean {
    return this.onlineUsersSubject.value.includes(userId);
  }

  getOnlineUserIds(): number[] {
    return this.onlineUsersSubject.value;
  }
}
