import { CanActivateFn, inject } from '@angular/router';
import { AuthStore } from '../services/auth.store';

export const roleGuard = (roles: string[]): CanActivateFn => {
  return () => {
    const store = inject(AuthStore);
    const claims = store.claims() || {};
    const userRoles = claims.roles || claims.authorities || claims.realm_access?.roles || [];
    return roles.some(r => userRoles.includes(r));
  };
};
