/**
 * Login component
 * Provides user authentication interface with username/password form
 */

import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AppAuthService } from '../../core/services/auth.service';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';

/**
 * Login component configuration
 * Renders a centered login form with username and password fields
 * Uses PrimeNG components for consistent UI styling
 */
@Component({
  selector: 'app-login',
  template: `
    <!-- Login form container -->
    <div style="max-width:420px;margin:2rem auto;padding:2rem;border:1px solid #eee;border-radius:8px;">
      <h2>Login</h2>
      
      <!-- Form fields container -->
      <div class="p-fluid">
        <!-- Username input field -->
        <label>Username</label>
        <input pInputText [(ngModel)]="username" />
        
        <!-- Password input field -->
        <label>Password</label>
        <input pInputText type="password" [(ngModel)]="password" />
        
        <!-- Login action button -->
        <div style="margin-top:1rem;">
          <button pButton label="Login" (click)="login()"></button>
        </div>
      </div>
    </div>
  `,
  standalone: true,
  imports: [FormsModule, ButtonModule, InputTextModule]
})
/**
 * Login component class
 * Handles user authentication through username/password credentials
 */
export class LoginComponent {
  /** Username input binding */
  username = '';
  
  /** Password input binding */
  password = '';
  
  /**
   * Constructor - injects authentication service
   * @param auth - Authentication service for login operations
   */
  constructor(private auth: AppAuthService) {}
  
  /**
   * Handles login form submission
   * Attempts to authenticate user with entered credentials
   */
  async login(): Promise<void> {
    await this.auth.loginWithCredentials(this.username, this.password);
  }
}
