/**
 * Main application bootstrap file
 * Sets up the Angular application with all necessary providers, services, and interceptors
 */

// Angular core imports for bootstrapping and configuration
import { enableProdMode, importProvidersFrom } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';

// Third-party library imports
import { OAuthModule } from 'angular-oauth2-oidc';
import { providePrimeNG } from 'primeng/config';
import { provideExperimentalZonelessChangeDetection } from '@angular/core';

// Application-specific imports
import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import { ConfirmationService, MessageService } from 'primeng/api';
import { HTTP_INTERCEPTORS } from '@angular/common/http';

// HTTP interceptors for cross-cutting concerns
import { JwtInterceptor } from './app/core/interceptors/jwt.interceptor';
import { ErrorInterceptor } from './app/core/interceptors/error.interceptor';
import { LoadingInterceptor } from './app/core/interceptors/loading.interceptor';

// Enable production mode when not running on localhost
if (!/localhost/.test(window.location.host)) enableProdMode();

/**
 * Bootstrap the Angular application with standalone components
 * Configures all necessary providers and services for the application
 */
bootstrapApplication(AppComponent, {
  providers: [
    // Enable experimental zoneless change detection for better performance
    provideExperimentalZonelessChangeDetection(),
    
    // Configure routing
    provideRouter(routes),
    
    // Provide HTTP client for API calls
    provideHttpClient(),
    
    // Enable animations for PrimeNG components
    provideAnimations(),
    
    // Configure PrimeNG component library
    providePrimeNG(),
    
    // Configure OAuth2 OIDC module for authentication
    importProvidersFrom(OAuthModule.forRoot()),
    
    // PrimeNG services for dialogs and notifications
    { provide: ConfirmationService, useClass: ConfirmationService },
    { provide: MessageService, useClass: MessageService },
    
    // HTTP interceptors for cross-cutting concerns
    { provide: HTTP_INTERCEPTORS, useClass: JwtInterceptor, multi: true },
    { provide: HTTP_INTERCEPTORS, useClass: ErrorInterceptor, multi: true },
    { provide: HTTP_INTERCEPTORS, useClass: LoadingInterceptor, multi: true },
  ],
}).catch(err => console.error('Application bootstrap failed:', err));
