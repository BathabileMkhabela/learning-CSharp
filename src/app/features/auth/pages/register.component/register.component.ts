// register.component.ts - UPDATED with routing logic
import { Component } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, CommonModule, RouterModule],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent {
  user = {
    fullName: '',
    email: '',
    password: ''
  };
  error = '';
  loading = false;

  constructor(private auth: AuthService, private router: Router) {}

  register(): void {
    // Validation
    if (!this.user.fullName || !this.user.email || !this.user.password) {
      this.error = 'Please fill in all fields';
      return;
    }

    if (this.user.password.length < 6) {
      this.error = 'Password must be at least 6 characters';
      return;
    }

    this.loading = true;
    this.error = '';

    this.auth.register(this.user).subscribe({
      next: (response) => {
        console.log('Registration successful:', response);
        // Auto-login after registration
        this.auth.login(this.user.email, this.user.password).subscribe({
          next: (loginResponse) => {
            this.loading = false;

            // Route based on role (though new users will be regular users)
            const userRole = this.auth.getUserRole();
            if (userRole === 'Admin') {
              this.router.navigate(['/admin']);
            } else {
              this.router.navigate(['/chat']);
            }
          },
          error: (err) => {
            this.loading = false;
            this.error = 'Registration successful but login failed. Please login manually.';
            setTimeout(() => {
              this.router.navigate(['/login']);
            }, 2000);
          }
        });
      },
      error: (err) => {
        this.loading = false;
        this.error = err.error?.message || 'Registration failed. Please try again.';
        console.error('Registration error:', err);
      }
    });
  }
}
