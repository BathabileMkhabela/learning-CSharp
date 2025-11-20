import { Routes } from '@angular/router';
import { LoginComponent } from './features/auth/pages/login.component/login.component';
import { RegisterComponent } from './features/auth/pages/register.component/register.component';
import { ChatComponent } from './features/user/pages/chat.component/chat.component';
import { AdminDashboardComponent } from './features/admin/pages/admin-dashboard.component/admin-dashboard.component';
import { AuthGuard } from './core/guards/auth.guard';
import { RoleGuard } from './core/guards/role.guard';
import { NonAdminGuard } from './core/guards/non-admin.guard';

export const routes: Routes = [
  // Default route - users land on register page first
  { path: '', redirectTo: 'register', pathMatch: 'full' },

  // Auth routes (no guard needed)
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },

  // Regular user chat (only for non-admin users)
  {
    path: 'chat',
    component: ChatComponent,
    canActivate: [AuthGuard, NonAdminGuard]
  },

  // Admin dashboard (only for admin users)
  {
    path: 'admin',
    component: AdminDashboardComponent,
    canActivate: [AuthGuard, RoleGuard],
    data: { role: 'Admin' }
  },

  // Catch all - redirect to register
  { path: '**', redirectTo: 'register' }
];
