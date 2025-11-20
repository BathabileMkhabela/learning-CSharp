// message.service.ts - UPDATED with auth headers
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class MessageService {
  private apiUrl = 'http://localhost:5114/api/messages';

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  getMessages(senderId: number, receiverId: number): Observable<any> {
    const headers = this.authService.getAuthHeaders();
    return this.http.get<any>(`${this.apiUrl}?senderId=${senderId}&receiverId=${receiverId}`, { headers });
  }

  getConversationMessages(conversationId: number): Observable<any> {
    const headers = this.authService.getAuthHeaders();
    return this.http.get<any>(`${this.apiUrl}/${conversationId}`, { headers });
  }

  sendMessage(senderId: number, receiverId: number, content: string): Observable<any> {
  const headers = this.authService.getAuthHeaders();
  return this.http.post<any>(this.apiUrl, { senderId, receiverId, content }, { headers });
}



  deleteMessage(messageId: number): Observable<any> {
    const headers = this.authService.getAuthHeaders();
    return this.http.delete<any>(`${this.apiUrl}/${messageId}`, { headers });
  }

}
