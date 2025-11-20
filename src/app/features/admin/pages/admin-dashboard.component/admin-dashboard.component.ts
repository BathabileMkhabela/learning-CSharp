import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { UserService } from '../../../../core/services/user.service';
import { AuthService } from '../../../../core/services/auth.service';
import { PresenceService } from '../../../../core/services/presence.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.css']
})
export class AdminDashboardComponent implements OnInit, OnDestroy {
  users: any[] = [];
  stats: any = {};
  loading = true;
  private onlineUsersSubscription?: Subscription;

  constructor(
    private userService: UserService,
    public authService: AuthService,
    private presenceService: PresenceService,
    private router: Router
  ) {}

  ngOnInit(): void {
    if (!this.authService.isAdmin()) {
      this.router.navigate(['/chat']);
      return;
    }

    this.loadUsers();
    this.loadStats();

    // Subscribe to real-time presence updates
    this.onlineUsersSubscription = this.presenceService.onlineUsers$.subscribe(
      onlineUserIds => {
        console.log('Online users updated:', onlineUserIds);
        // Update user active status in real-time
        this.users = this.users.map(user => ({
          ...user,
          isActive: onlineUserIds.includes(user.id)
        }));
        this.updateStats();
      }
    );
  }

  ngOnDestroy(): void {
    this.onlineUsersSubscription?.unsubscribe();
  }

  loadUsers(): void {
    this.userService.getAllUsers().subscribe({
      next: (users) => {
        console.log('All users loaded:', users);
        this.users = users;
        this.loading = false;
        this.updateStats();
      },
      error: (error) => {
        console.error('Error loading users:', error);
        this.loading = false;
      }
    });
  }

  loadStats(): void {
    this.userService.getUserStatistics().subscribe({
      next: (stats) => {
        this.stats = stats;
      },
      error: (error) => {
        console.error('Error loading stats:', error);
      }
    });
  }

  private updateStats(): void {
    const active = this.users.filter(u => u.isActive).length;
    const total = this.users.length;
    this.stats = {
      total,
      active,
      offline: total - active
    };
  }

  deleteUser(userId: number): void {
    if (confirm('Are you sure you want to delete this user?')) {
      this.userService.deleteUser(userId).subscribe({
        next: () => {
          this.loadUsers();
        },
        error: (error) => {
          console.error('Error deleting user:', error);
          alert('Failed to delete user');
        }
      });
    }
  }

  // Remove toggleUserStatus since it's now automatic

  promoteToAdmin(user: any): void {
    if (confirm(`Promote ${user.fullName} to Admin?`)) {
      const updatedUser = { ...user, role: 'Admin' };
      this.userService.updateUser(user.id, updatedUser).subscribe({
        next: () => {
          this.loadUsers();
        },
        error: (error) => {
          console.error('Error promoting user:', error);
          alert('Failed to promote user to admin');
        }
      });
    }
  }
}
