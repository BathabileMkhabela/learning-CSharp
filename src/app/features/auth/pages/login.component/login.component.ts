// login.component.ts - UPDATED with routing logic
import { Component } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, CommonModule, RouterModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  email = '';
  password = '';
  error = '';

  constructor(private auth: AuthService, private router: Router) {}

  login(): void {
    this.error = '';

    if (!this.email || !this.password) {
      this.error = 'Please enter both email and password';
      return;
    }

    this.auth.login(this.email, this.password).subscribe({
      next: (response) => {
        console.log('Login successful:', response);

        // Route based on user role
        const userRole = this.auth.getUserRole();
        console.log('User role after login:', userRole);

        if (userRole === 'Admin') {
          this.router.navigate(['/admin']);
        } else {
          this.router.navigate(['/chat']);
        }
      },
      error: (err) => {
        console.error('Login error:', err);
        if (err.status === 401) {
          this.error = 'Invalid email or password';
        } else if (err.status === 500) {
          this.error = 'Server error. Please try again later.';
        } else {
          this.error = 'Login failed. Please check your connection.';
        }
      }
    });
  }
}
