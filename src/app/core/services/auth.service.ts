/**
 * Authentication service
 * Handles user authentication, login/logout operations, and session management
 */

import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthStore } from './auth.store';
import { ThemeService } from './theme.service';

/**
 * Application authentication service
 * Manages user authentication state and provides login/logout functionality
 */
@Injectable({ providedIn: 'root' })
export class AppAuthService {
  /** HTTP client for API calls */
  private http = inject(HttpClient);
  
  /** Authentication state store */
  private store = inject(AuthStore);
  
  /** Theme service for loading user preferences */
  private theme = inject(ThemeService);

  constructor() {}

  /**
   * Authenticates user with username and password
   * @param username - User's login username
   * @param password - User's login password
   * @returns Promise containing authentication token and user ID
   */
  async loginWithCredentials(username: string, password: string): Promise<{ token: string | null; userId: string | null }> {
    // Call backend authentication endpoint
    const res: any = await this.http.post('/api/auth/login', { username, password }).toPromise();
    
    // Extract authentication data from response
    const token = res?.token ?? null;
    const userId = res?.userId ?? null;
    
    // Store authentication state
    this.store.set(token, userId, res?.claims ?? null);
    
    // Load user-specific theme preferences if login successful
    if (userId) {
      await this.theme.loadForUser(userId);
    }
    
    return { token, userId };
  }

  /**
   * Initializes authentication state from browser storage
   * Called on application startup to restore user session
   */
  initFromStorage(): void {
    // Retrieve stored authentication data
    const token = localStorage.getItem('auth_token');
    const userId = localStorage.getItem('userId');
    
    // Restore session if valid tokens exist
    if (token && userId) {
      this.store.set(token, userId, null);
      
      // Attempt to load user settings (ignore failures)
      this.theme.loadForUser(userId).catch(() => {});
    }
  }

  /**
   * Logs out the current user
   * Clears authentication state and user data
   * @returns Promise that resolves when logout is complete
   */
  logout(): Promise<void> {
    // Clear local authentication state
    this.store.clear();
    
    // TODO: Call server-side logout endpoint if needed for token invalidation
    
    return Promise.resolve();
  }
}
