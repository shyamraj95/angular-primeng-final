/**
 * Authentication guard
 * Protects routes by ensuring user is authenticated before allowing access
 */

import { CanActivateFn, inject } from '@angular/router';
import { AuthStore } from '../services/auth.store';
import { AppAuthService } from '../services/auth.service';

/**
 * Route guard function that checks user authentication status
 * Prevents unauthorized access to protected routes
 * 
 * @returns boolean - true if user is authenticated, false otherwise
 */
export const authGuard: CanActivateFn = () => {
  // Inject required services
  const store = inject(AuthStore);
  const auth = inject(AppAuthService);
  
  // Check current authentication status
  const loggedIn = store.isLoggedIn();
  
  // If not logged in, attempt to restore from storage
  if (!loggedIn) {
    auth.initFromStorage();
  }
  
  // Return final authentication status
  return store.isLoggedIn();
};
