// auth.service.ts - UPDATED with better token handling
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { PresenceService } from './presence.service'; // Add import

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://localhost:5114/api/users';
  private currentUserSubject = new BehaviorSubject<any>(null);
  currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient, private presenceService: PresenceService) {
    this.loadUserFromStorage();
  }

  private loadUserFromStorage(): void {
    const savedUser = localStorage.getItem('currentUser');
    const token = localStorage.getItem('token');

    if (savedUser && token) {
      try {
        const userData = JSON.parse(savedUser);
        this.currentUserSubject.next(userData);
      } catch (e) {
        this.clearAuthData();
      }
    }
  }


login(email: string, password: string): Observable<any> {
  return this.http.post<any>(`${this.apiUrl}/login`, { email, password })
    .pipe(
      tap(response => {
        console.log('Login response:', response);
        console.log('User role from response:', response.user?.role);

        this.currentUserSubject.next(response);
        localStorage.setItem('currentUser', JSON.stringify(response));
        localStorage.setItem('token', response.token);

        this.presenceService.startConnection().catch(err => {
            console.error('Failed to start presence tracking:', err);
          });
      }),
      catchError(error => {
        console.error('Login error:', error);
        return throwError(() => error);
      })
    );
}

getUserRole(): string {
  const user = this.currentUserSubject.value;
  console.log('Current user in getRole:', user);
  console.log('User role:', user?.user?.role || user?.role);

  return user?.user?.role || user?.role || 'User';
}

  register(user: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/register`, user)
      .pipe(
        catchError(error => {
          console.error('Registration error:', error);
          return throwError(() => error);
        })
      );
  }

  logout(): Observable<any> {
    const headers = this.getAuthHeaders();
        this.presenceService.stopConnection();

    return this.http.post<any>(`${this.apiUrl}/logout`, {}, { headers })
      .pipe(
        tap(() => {
          this.clearAuthData();
        }),
        catchError(error => {
          console.error('Logout error:', error);
          this.clearAuthData();
          return throwError(() => error);
        })
      );
  }

  private clearAuthData(): void {
    this.currentUserSubject.next(null);
    localStorage.removeItem('currentUser');
    localStorage.removeItem('token');
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  getAuthHeaders(): HttpHeaders {
    const token = this.getToken();
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    });
  }

  getUserId(): number {
    const user = this.currentUserSubject.value;
    return user?.user?.id || user?.id;
  }


  isLoggedIn(): boolean {
    const token = this.getToken();
    const user = this.currentUserSubject.value;
    return !!(token && user);
  }

  isAdmin(): boolean {
    return this.getUserRole() === 'Admin';
  }
}
