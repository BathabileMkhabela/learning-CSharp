import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({ providedIn: 'root' })
export class NonAdminGuard implements CanActivate {
  constructor(private auth: AuthService, private router: Router) {}

  canActivate(): boolean {
    const userRole = this.auth.getUserRole();

    // Only non-admin users can access chat
    if (userRole !== 'Admin') {
      return true;
    }

    // Admin users are redirected to admin dashboard
    this.router.navigate(['/admin']);
    return false;
  }
}
