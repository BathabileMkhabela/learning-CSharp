import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {
  constructor(private auth: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot): boolean {
    const expectedRole = route.data['role'];
    const userRole = this.auth.getUserRole();

    console.log('RoleGuard - Expected:', expectedRole, 'User:', userRole);

    // If user has the expected role, allow access
    if (userRole === expectedRole) {
      return true;
    }

    // Otherwise, redirect based on their role
    if (userRole === 'Admin') {
      // Admin trying to access non-admin route
      this.router.navigate(['/admin']);
    } else {
      // Regular user trying to access admin route
      this.router.navigate(['/chat']);
    }

    return false;
  }
}
