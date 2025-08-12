/**
 * JWT Authentication Interceptor
 * Automatically adds authentication headers to outgoing HTTP requests
 * Supports both Bearer tokens and DPoP (Demonstrating Proof-of-Possession) tokens
 */

import { Injectable, inject } from '@angular/core';
import { HttpInterceptor, HttpHandler, HttpRequest, HttpEvent } from '@angular/common/http';
import { Observable, from } from 'rxjs';
import { mergeMap } from 'rxjs/operators';
import { AuthStore } from '../services/auth.store';
import { DpopService } from '../services/dpop.service';
import { environment } from '../../../environments/environment';

/**
 * JWT HTTP Interceptor
 * Intercepts HTTP requests to add authentication and security headers
 */
@Injectable()
export class JwtInterceptor implements HttpInterceptor {
  /** Authentication store for token management */
  private store = inject(AuthStore);
  
  /** DPoP service for proof-of-possession token generation */
  private dpop = inject(DpopService);

  /**
   * Intercepts HTTP requests to add authentication headers
   * @param req - The outgoing HTTP request
   * @param next - The next handler in the interceptor chain
   * @returns Observable of HTTP events with authentication headers applied
   */
  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    // Add authentication headers asynchronously then continue with request
    return from(this.addAuthHeaders(req)).pipe(
      mergeMap((modifiedRequest: HttpRequest<any>) => next.handle(modifiedRequest))
    );
  }

  /**
   * Adds authentication headers to HTTP request
   * Supports both Bearer token and DPoP authentication methods
   * @param req - The HTTP request to modify
   * @returns Modified request with authentication headers
   */
  private async addAuthHeaders(req: HttpRequest<any>): Promise<HttpRequest<any>> {
    // Get current authentication token
    const token = this.store.tokenSync();
    const headers: Record<string, string> = {};
    
    if (token) {
      // Set Authorization header based on environment configuration
      headers['Authorization'] = environment.useDpop ? `DPoP ${token}` : `Bearer ${token}`;
      
      // Add DPoP proof header if DPoP is enabled
      if (environment.useDpop) {
        try {
          const proof = await this.dpop.createDpopProof(req.method, req.urlWithParams);
          headers['DPoP'] = proof;
        } catch (error) {
          console.warn('Failed to create DPoP proof', error);
        }
      }
    }
    
    // Return original request if no headers to add
    if (Object.keys(headers).length === 0) {
      return req;
    }
    
    // Clone request with new headers
    return req.clone({ setHeaders: headers });
  }
}
