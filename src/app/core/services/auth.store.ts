/**
 * Authentication state store
 * Manages authentication tokens, user data, and session state using Angular signals
 */

import { Injectable, signal, computed } from '@angular/core';

/**
 * Authentication store service
 * Provides reactive authentication state management using Angular signals
 */
@Injectable({ providedIn: 'root' })
export class AuthStore {
  /** Private signal for authentication token */
  private _token = signal<string|null>(localStorage.getItem('auth_token'));
  
  /** Private signal for user ID */
  private _userId = signal<string|null>(localStorage.getItem('userId'));
  
  /** Private signal for user claims/permissions */
  private _claims = signal<any|null>(null);

  /** Computed readonly token accessor */
  readonly token = computed(() => this._token());
  
  /** Computed readonly user ID accessor */
  readonly userId = computed(() => this._userId());
  
  /** Computed readonly claims accessor */
  readonly claims = computed(() => this._claims());
  
  /** Computed readonly login status */
  readonly isLoggedIn = computed(() => !!this._token());

  /**
   * Sets authentication data and persists to local storage
   * @param token - Authentication token
   * @param userId - User identifier
   * @param claims - Optional user claims/permissions
   */
  set(token: string|null, userId: string|null, claims?: any): void {
    // Update signal state
    this._token.set(token);
    this._userId.set(userId);
    this._claims.set(claims ?? null);
    
    // Persist to local storage
    if (token) {
      localStorage.setItem('auth_token', token);
    } else {
      localStorage.removeItem('auth_token');
    }
    
    if (userId) {
      localStorage.setItem('userId', userId);
    } else {
      localStorage.removeItem('userId');
    }
  }

  /**
   * Clears all authentication data from memory and storage
   * Used during logout to ensure clean state
   */
  clear(): void {
    // Clear signal state
    this._token.set(null);
    this._userId.set(null);
    this._claims.set(null);
    
    // Remove from local storage
    localStorage.removeItem('auth_token');
    localStorage.removeItem('userId');
  }

  /**
   * Synchronously retrieves the current token value
   * Used by interceptors that need immediate token access
   * @returns Current authentication token or null
   */
  tokenSync(): string | null {
    return this._token();
  }
}
