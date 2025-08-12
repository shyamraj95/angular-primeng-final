/**
 * Application routing configuration
 * Defines all routes and their associated components and guards
 */

import { Routes } from '@angular/router';
import { LoginComponent } from './features/auth/login.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { authGuard } from './core/guards/auth.guard';

/**
 * Application route definitions
 * Configures navigation paths, components, and route guards
 */
export const routes: Routes = [
  // Default route - redirect empty path to dashboard
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  
  // Authentication route - publicly accessible login page
  { path: 'login', component: LoginComponent },
  
  // Protected dashboard route - requires authentication
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
];
