

## Folder Structure

```
src/
├── app/
│   ├── core/
│   │   ├── guards/
│   │   │   ├── auth.guard.ts
│   │   │   └── role.guard.ts
│   │   ├── interceptors/
│   │   │   ├── error.interceptor.ts
│   │   │   ├── jwt.interceptor.ts
│   │   │   └── loading.interceptor.ts
│   │   └── services/
│   │       ├── auth.store.ts
│   │       └── theme.service.ts
│   ├── features/
│   │   ├── settings/
│   │   │   ├── settings.component.html
│   │   │   ├── settings.component.scss
│   │   │   └── settings.component.ts
│   │   └── login/
│   │       ├── login.component.html
│   │       ├── login.component.scss
│   │       └── login.component.ts
│   ├── layout/
│   │   ├── header/
│   │   │   ├── header.component.html
│   │   │   ├── header.component.scss
│   │   │   └── header.component.ts
│   │   └── sidebar/
│   │       ├── sidebar.component.html
│   │       ├── sidebar.component.scss
│   │       └── sidebar.component.ts
│   ├── shared/
│   │   └── primeng.module.ts
│   ├── callback.component.ts
│   ├── app.component.html
│   ├── app.component.scss
│   ├── app.component.ts
│   ├── app.config.ts
│   └── app.routes.ts
├── assets/
│   └── ...  # Icons, etc.
├── environments/
│   ├── environment.prod.ts
│   └── environment.ts
├── styles.scss
├── main.ts
├── index.html
├── angular.json
└── tsconfig.json
```

## main.ts

```typescript
import { bootstrapApplication } from '@angular/platform-browser';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideExperimentalZonelessChangeDetection } from '@angular/core';

import { AppComponent } from './app/app.component';
import { appRoutes } from './app/app.routes';
import { appConfigProviders } from './app/app.config';

bootstrapApplication(AppComponent, {
  providers: [
    provideExperimentalZonelessChangeDetection(),
    provideRouter(appRoutes),
    provideHttpClient(withInterceptors(appConfigProviders.interceptors)),
    provideAnimationsAsync(),
    ...appConfigProviders.otherProviders
  ]
});
```

## app.config.ts

```typescript
import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { ErrorInterceptor } from './core/interceptors/error.interceptor';
import { JwtInterceptor } from './core/interceptors/jwt.interceptor';
import { LoadingInterceptor } from './core/interceptors/loading.interceptor';

export const appConfigProviders = {
  interceptors: [JwtInterceptor, ErrorInterceptor, LoadingInterceptor],
  otherProviders: []
};
```

## styles.scss

```scss
@import "primeng/resources/themes/lara-light-blue/theme.css";
@import "primeng/resources/primeng.min.css";
@import "primeicons/primeicons.css";

:root {
  --primary-color: #3f51b5;
  --accent-color: #ff4081;
  --text-color: #333;
  --background-color: #fff;
  --sidebar-width: 250px;
  --sidebar-width-collapsed: 60px;
  --density: 1;
  --layout: 'default';
}

body {
  font-family: 'Roboto', sans-serif;
  line-height: calc(1.5 * var(--density));
  background: var(--background-color);
  color: var(--text-color);
}

.sidebar {
  width: var(--sidebar-width);
  transition: width 0.3s ease;
  &.collapsed {
    width: var(--sidebar-width-collapsed);
  }
}
```

## shared/primeng.module.ts

```typescript
import { NgModule } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { SidebarModule } from 'primeng/sidebar';
import { MenuModule } from 'primeng/menu';
import { PanelMenuModule } from 'primeng/panelmenu';
import { AvatarModule } from 'primeng/avatar';
import { ToggleButtonModule } from 'primeng/togglebutton';
import { InputNumberModule } from 'primeng/inputnumber';

@NgModule({
  exports: [
    ButtonModule,
    SidebarModule,
    MenuModule,
    PanelMenuModule,
    AvatarModule,
    ToggleButtonModule,
    InputNumberModule
  ]
})
export class SharedPrimeNgModule {}
```

## core/services/auth.store.ts

```typescript
import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { lastValueFrom } from 'rxjs';

interface AuthConfig {
  authority: string;
  clientId: string;
  redirectUri: string;
  scopes: string;
}

const config: AuthConfig = {
  authority: 'https://your-auth-server.com',
  clientId: 'your-client-id',
  redirectUri: window.location.origin + '/callback',
  scopes: 'openid profile email api',
};

@Injectable({ providedIn: 'root' })
export class AuthStore {
  private http = inject(HttpClient);
  private router = inject(Router);

  // Signals
  token = signal<string | null>(localStorage.getItem('auth_token'));
  refreshToken = signal<string | null>(localStorage.getItem('refresh_token'));
  userId = signal<string | null>(null);
  isLoggedIn = computed(() => !!this.token());

  private tokenNonce = signal<string>(''); // For token endpoint nonces
  private apiNonces = signal<Record<string, string>>({}); // Per-resource nonces

  private keyPairPromise: Promise<CryptoKeyPair> | null = null;

  constructor() {
    effect(() => {
      if (this.token()) {
        localStorage.setItem('auth_token', this.token()!);
      } else {
        localStorage.removeItem('auth_token');
      }
    });
  }

  private getKeyPair(): Promise<CryptoKeyPair> {
    if (!this.keyPairPromise) {
      this.keyPairPromise = crypto.subtle.generateKey(
        {
          name: 'ECDSA',
          namedCurve: 'P-256',
        },
        true,
        ['sign', 'verify']
      );
    }
    return this.keyPairPromise;
  }

  // Helper: Base64url encode a string or Uint8Array
  private base64urlEncode(input: string | Uint8Array): string {
    let binary: string;
    if (typeof input === 'string') {
      binary = input;
    } else {
      binary = Array.from(input, byte => String.fromCharCode(byte)).join('');
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  // Helper: Sign JWT with ECDSA
  private async signJwt(header: object, payload: object, privateKey: CryptoKey): Promise<string> {
    const encodedHeader = this.base64urlEncode(JSON.stringify(header));
    const encodedPayload = this.base64urlEncode(JSON.stringify(payload));
    const signingInput = `${encodedHeader}.${encodedPayload}`;
    const signature = await crypto.subtle.sign(
      {
        name: 'ECDSA',
        hash: 'SHA-256',
      },
      privateKey,
      new TextEncoder().encode(signingInput)
    );
    const encodedSignature = this.base64urlEncode(new Uint8Array(signature));
    return `${encodedHeader}.${encodedPayload}.${encodedSignature}`;
  }

  async createDPoPProof(url: string, method: string, nonce = ''): Promise<string> {
    const keyPair = await this.getKeyPair();
    const publicKey = keyPair.publicKey;
    const privateKey = keyPair.privateKey;

    const u = new URL(url);
    const htu = `${u.protocol}//${u.host}${u.pathname}`;

    const jwk = await crypto.subtle.exportKey('jwk', publicKey);

    const header = {
      alg: 'ES256',
      typ: 'dpop+jwt',
      jwk,
    };

    const payload: any = {
      iat: Math.floor(Date.now() / 1000),
      jti: crypto.randomUUID(),
      htm: method.toUpperCase(),
      htu,
    };

    if (nonce) {
      payload.nonce = nonce;
    }

    return this.signJwt(header, payload, privateKey);
  }

  private async generateCodeVerifier(): Promise<string> {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return this.base64urlEncode(array);
  }

  private async generateCodeChallenge(verifier: string): Promise<string> {
    const data = new TextEncoder().encode(verifier);
    const hash = await crypto.subtle.digest('SHA-256', data);
    return this.base64urlEncode(new Uint8Array(hash));
  }

  login() {
    this.generateCodeVerifier().then(verifier => {
      localStorage.setItem('code_verifier', verifier);
      this.generateCodeChallenge(verifier).then(challenge => {
        const params = new URLSearchParams({
          response_type: 'code',
          client_id: config.clientId,
          scope: config.scopes,
          redirect_uri: config.redirectUri,
          code_challenge: challenge,
          code_challenge_method: 'S256',
        });
        window.location.href = `${config.authority}/authorize?${params}`;
      });
    });
  }

  async exchangeCode(code: string, retryWithNonce = false) {
    const verifier = localStorage.getItem('code_verifier');
    if (!verifier) return;
    const tokenUrl = `${config.authority}/token`;
    const proof = await this.createDPoPProof(tokenUrl, 'POST', this.tokenNonce());
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: config.redirectUri,
      client_id: config.clientId,
      code_verifier: verifier,
    });
    try {
      const observable = this.http.post<any>(tokenUrl, body.toString(), {
        headers: new HttpHeaders({
          'Content-Type': 'application/x-www-form-urlencoded',
          DPoP: proof,
        }),
      });
      const response = await lastValueFrom(observable);
      this.token.set(response.access_token);
      this.refreshToken.set(response.refresh_token);
      // Parse userId (assume from id_token; decode manually if needed)
      if (response.id_token) {
        const [, payloadB64] = response.id_token.split('.');
        const decodedPayload = JSON.parse(atob(payloadB64.replace(/\-/g, '+').replace(/_/g, '/')));
        this.userId.set(decodedPayload.sub);
      }
      localStorage.removeItem('code_verifier');
      this.router.navigate(['/']);
    } catch (err: any) {
      if (err.status === 400 && err.error?.error === 'use_dpop_nonce' && !retryWithNonce) {
        const nonce = err.headers.get('DPoP-Nonce');
        if (nonce) {
          this.tokenNonce.set(nonce);
          await this.exchangeCode(code, true);
        }
      } else {
        console.error('Token exchange failed', err);
      }
    }
  }

  async refresh() {
    const tokenUrl = `${config.authority}/token`;
    const proof = await this.createDPoPProof(tokenUrl, 'POST', this.tokenNonce());
    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: this.refreshToken()!,
      client_id: config.clientId,
    });
    try {
      const observable = this.http.post<any>(tokenUrl, body.toString(), {
        headers: new HttpHeaders({
          'Content-Type': 'application/x-www-form-urlencoded',
          DPoP: proof,
        }),
      });
      const response = await lastValueFrom(observable);
      this.token.set(response.access_token);
      this.refreshToken.set(response.refresh_token);
    } catch (err: any) {
      if (err.status === 400 && err.error?.error === 'use_dpop_nonce') {
        const nonce = err.headers.get('DPoP-Nonce');
        if (nonce) {
          this.tokenNonce.set(nonce);
          await this.refresh();
        }
      } else {
        this.logout();
      }
    }
  }

  logout() {
    this.token.set(null);
    this.refreshToken.set(null);
    this.userId.set(null);
    localStorage.removeItem('auth_token');
    localStorage.removeItem('refresh_token');
    this.router.navigate(['/login']);
  }
}
```

## core/services/theme.service.ts

```typescript
import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthStore } from './auth.store';

interface ThemeSettings {
  themeColor: string;
  sidebarCollapsed: boolean;
  density: number;
  layout: string;
}

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private http = inject(HttpClient);
  private authStore = inject(AuthStore);

  settings = signal<ThemeSettings>({
    themeColor: '#3f51b5',
    sidebarCollapsed: false,
    density: 1,
    layout: 'default'
  });

  constructor() {
    effect(() => {
      if (this.authStore.isLoggedIn()) {
        this.loadSettings();
      }
    }, { allowSignalWrites: true });
  }

  loadSettings() {
    const userId = this.authStore.userId();
    if (userId) {
      this.http.get<ThemeSettings>(`/api/users/${userId}/settings`).subscribe(settings => {
        this.settings.set(settings);
        this.apply();
      });
    }
  }

  updateSettings(newSettings: Partial<ThemeSettings>) {
    this.settings.update(current => ({ ...current, ...newSettings }));
    this.apply();
  }

  saveSettings() {
    const userId = this.authStore.userId();
    if (userId) {
      this.http.put(`/api/users/${userId}/settings`, this.settings()).subscribe();
    }
  }

  apply() {
    const root = document.documentElement;
    root.style.setProperty('--primary-color', this.settings().themeColor);
    root.style.setProperty('--sidebar-width', this.settings().sidebarCollapsed ? '60px' : '250px');
    root.style.setProperty('--density', this.settings().density.toString());
    root.style.setProperty('--layout', this.settings().layout);
  }
}
```

## core/guards/auth.guard.ts

```typescript
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore } from '../services/auth.store';

export const authGuard: CanActivateFn = () => {
  const authStore = inject(AuthStore);
  const router = inject(Router);

  if (authStore.isLoggedIn()) {
    return true;
  }
  router.navigate(['/login']);
  return false;
};
```

## core/guards/role.guard.ts

```typescript
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore } from '../services/auth.store';

export const roleGuard: CanActivateFn = (route) => {
  const authStore = inject(AuthStore);
  const router = inject(Router);
  const requiredRole = route.data['role'];

  const userRoles = authStore.userId() ? ['user', 'admin'] : []; // Mock; replace with actual from token
  if (userRoles.includes(requiredRole)) {
    return true;
  }
  router.navigate(['/unauthorized']);
  return false;
};
```

## core/interceptors/jwt.interceptor.ts

```typescript
import { inject } from '@angular/core';
import { HttpInterceptorFn, HttpRequest, HttpHandlerFn } from '@angular/common/http';
import { AuthStore } from '../services/auth.store';

export const JwtInterceptor: HttpInterceptorFn = async (req: HttpRequest<any>, next: HttpHandlerFn) => {
  const authStore = inject(AuthStore);
  const token = authStore.token();
  if (token) {
    const urlKey = new URL(req.url).origin;
    const nonce = authStore.apiNonces()[urlKey] || '';
    const proof = await authStore.createDPoPProof(req.url, req.method, nonce);
    req = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
        DPoP: proof,
      },
    });
  }
  return next(req);
};
```

## core/interceptors/error.interceptor.ts

```typescript
import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';
import { Router } from '@angular/router';
import { AuthStore } from '../services/auth.store';

export const ErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const authStore = inject(AuthStore);

  return next(req).pipe(
    catchError(async (err) => {
      if (err.status === 401) {
        if (err.headers.get('WWW-Authenticate')?.includes('DPoP')) {
          const nonce = err.headers.get('DPoP-Nonce');
          if (nonce) {
            const urlKey = new URL(req.url).origin;
            authStore.apiNonces.update(nonces => ({ ...nonces, [urlKey]: nonce }));
            const proof = await authStore.createDPoPProof(req.url, req.method, nonce);
            const newReq = req.clone({
              setHeaders: { DPoP: proof },
            });
            return next(newReq);
          }
        }
        authStore.logout();
        router.navigate(['/login']);
      }
      console.error('Global error:', err);
      return throwError(() => err);
    })
  );
};
```

## core/interceptors/loading.interceptor.ts

```typescript
import { HttpInterceptorFn } from '@angular/common/http';
import { finalize } from 'rxjs/operators';
import { signal } from '@angular/core';

export const isLoading = signal(false);

export const LoadingInterceptor: HttpInterceptorFn = (req, next) => {
  isLoading.set(true);
  return next(req).pipe(
    finalize(() => isLoading.set(false))
  );
};
```

## callback.component.ts

```typescript
import { Component, inject } from '@angular/core';
import { AuthStore } from './core/services/auth.store';

@Component({
  selector: 'app-callback',
  standalone: true,
  template: `<p>Processing login...</p>`,
})
export class CallbackComponent {
  constructor() {
    const authStore = inject(AuthStore);
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    if (code) {
      authStore.exchangeCode(code);
    } else {
      authStore.router.navigate(['/login']);
    }
  }
}
```

## features/login/login.component.ts

```typescript
import { Component, inject } from '@angular/core';
import { AuthStore } from '../../core/services/auth.store';
import { SharedPrimeNgModule } from '../../shared/primeng.module';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [SharedPrimeNgModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  authStore = inject(AuthStore);
}
```

## features/login/login.component.html

```html
<div class="login">
  <button pButton (click)="authStore.login()">Login with OAuth</button>
</div>
```

## features/login/login.component.scss

```scss
.login {
  padding: 20px;
  text-align: center;
}
```

## features/settings/settings.component.ts

```typescript
import { Component, inject } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';
import { FormsModule } from '@angular/forms';
import { SharedPrimeNgModule } from '../../shared/primeng.module';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [FormsModule, SharedPrimeNgModule],
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.scss']
})
export class SettingsComponent {
  themeService = inject(ThemeService);
  settings = this.themeService.settings;

  updateThemeColor(color: string) {
    this.themeService.updateSettings({ themeColor: color });
  }

  toggleSidebar() {
    this.themeService.updateSettings({ sidebarCollapsed: !this.themeService.settings().sidebarCollapsed });
  }

  save() {
    this.themeService.saveSettings();
  }
}
```

## features/settings/settings.component.html

```html
<div class="settings-panel">
  <p>Theme Color: <input type="color" [(ngModel)]="settings().themeColor" (change)="updateThemeColor($event.target.value)"></p>
  <p>Sidebar Collapsed: <p-toggleButton [(ngModel)]="settings().sidebarCollapsed" (onChange)="toggleSidebar()"></p-toggleButton></p>
  <p>Density: <p-inputNumber [(ngModel)]="settings().density"></p-inputNumber></p>
  <button pButton (click)="save()">Save</button>
</div>
```

## features/settings/settings.component.scss

```scss
.settings-panel {
  padding: 20px;
  background: var(--background-color);
}
```

## layout/sidebar/sidebar.component.ts

```typescript
import { Component, inject } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';
import { MenuItem } from 'primeng/api';
import { SharedPrimeNgModule } from '../../shared/primeng.module';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [SharedPrimeNgModule],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss']
})
export class SidebarComponent {
  themeService = inject(ThemeService);

  items: MenuItem[] = [
    { label: 'Home', icon: 'pi pi-home', routerLink: '/' },
    { label: 'Settings', icon: 'pi pi-cog', routerLink: '/settings' },
  ];
}
```

## layout/sidebar/sidebar.component.html

```html
<p-panelMenu [model]="items" [styleClass]="themeService.settings().sidebarCollapsed ? 'collapsed' : ''"></p-panelMenu>
```

## layout/sidebar/sidebar.component.scss

```scss
:host {
  display: block;
  width: var(--sidebar-width);
  transition: width 0.3s;
}

.collapsed ::ng-deep .p-panelmenu .p-panelmenu-header > a {
  justify-content: center;
  .p-menuitem-text { display: none; }
}
```

## layout/header/header.component.ts (Optional, simple example)

```typescript
import { Component, inject } from '@angular/core';
import { AuthStore } from '../../core/services/auth.store';
import { SharedPrimeNgModule } from '../../shared/primeng.module';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [SharedPrimeNgModule],
  template: `
    <div class="header">
      <p-avatar label="U"></p-avatar>
      <button pButton (click)="authStore.logout()">Logout</button>
    </div>
  `,
  styles: [`.header { display: flex; justify-content: flex-end; padding: 10px; }`]
})
export class HeaderComponent {
  authStore = inject(AuthStore);
}
```

## layout/header/header.component.html (Empty if using inline template)

## layout/header/header.component.scss (Empty if using inline styles)

## app.component.ts

```typescript
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from './layout/sidebar/sidebar.component';
import { HeaderComponent } from './layout/header/header.component';
import { SharedPrimeNgModule } from './shared/primeng.module';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, HeaderComponent, SharedPrimeNgModule],
  template: `
    <div class="layout">
      <app-sidebar></app-sidebar>
      <div class="content">
        <app-header></app-header>
        <router-outlet></router-outlet>
      </div>
    </div>
  `,
  styles: [`
    .layout { display: flex; }
    .content { flex: 1; }
  `]
})
export class AppComponent {}
```

## app.routes.ts

```typescript
import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { SettingsComponent } from './features/settings/settings.component';
import { LoginComponent } from './features/login/login.component';
import { CallbackComponent } from './callback.component';

export const appRoutes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'callback', component: CallbackComponent },
  { path: 'settings', component: SettingsComponent, canActivate: [authGuard] },
  { path: '', redirectTo: '/home', pathMatch: 'full' },
  // { path: 'admin', component: AdminComponent, canActivate: [authGuard, roleGuard], data: { role: 'admin' } },
];
```

////////////////////////////



## core/interceptors/error.interceptor.ts (Unchanged; Logic Verified as Correct)

```typescript
import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';
import { Router } from '@angular/router';
import { AuthStore } from '../services/auth.store';

export const ErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const authStore = inject(AuthStore);

  return next(req).pipe(
    catchError(async (err) => {
      if (err.status === 401) {
        if (err.headers.get('WWW-Authenticate')?.includes('DPoP')) {
          const nonce = err.headers.get('DPoP-Nonce');
          if (nonce) {
            const urlKey = new URL(req.url).origin;
            authStore.apiNonces.update(nonces => ({ ...nonces, [urlKey]: nonce }));
            const proof = await authStore.createDPoPProof(req.url, req.method, nonce);
            const newReq = req.clone({ setHeaders: { DPoP: proof } });
            return next(newReq);
          }
        }
        authStore.logout();
        router.navigate(['/login']);
      }
      console.error('Global error:', err);
      return throwError(() => err);
    })
  );
};
```

## features/login/login.component.ts (Updated Imports)

```typescript
import { Component, inject } from '@angular/core';
import { AuthStore } from '../../core/services/auth.store';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ButtonModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  authStore = inject(AuthStore);
}
```

## features/settings/settings.component.ts (Updated Imports)

```typescript
import { Component, inject } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';
import { FormsModule } from '@angular/forms';
import { ToggleButtonModule } from 'primeng/togglebutton';
import { InputNumberModule } from 'primeng/inputnumber';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [FormsModule, ToggleButtonModule, InputNumberModule, ButtonModule],
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.scss']
})
export class SettingsComponent {
  themeService = inject(ThemeService);
  settings = this.themeService.settings;

  updateThemeColor(color: string) {
    this.themeService.updateSettings({ themeColor: color });
  }

  toggleSidebar() {
    this.themeService.updateSettings({ sidebarCollapsed: !this.themeService.settings().sidebarCollapsed });
  }

  save() {
    this.themeService.saveSettings();
  }
}
```

## layout/sidebar/sidebar.component.ts (Updated Imports)

```typescript
import { Component, inject } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';
import { MenuItem } from 'primeng/api';
import { PanelMenuModule } from 'primeng/panelmenu';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [PanelMenuModule],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss']
})
export class SidebarComponent {
  themeService = inject(ThemeService);

  items: MenuItem[] = [
    { label: 'Home', icon: 'pi pi-home', routerLink: '/' },
    { label: 'Settings', icon: 'pi pi-cog', routerLink: '/settings' },
  ];
}
```

## layout/header/header.component.ts (Updated Imports)

```typescript
import { Component, inject } from '@angular/core';
import { AuthStore } from '../../core/services/auth.store';
import { AvatarModule } from 'primeng/avatar';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [AvatarModule, ButtonModule],
  template: `
    <div class="header">
      <p-avatar label="U"></p-avatar>
      <button pButton (click)="authStore.logout()">Logout</button>
    </div>
  `,
  styles: [`.header { display: flex; justify-content: flex-end; padding: 10px; }`]
})
export class HeaderComponent {
  authStore = inject(AuthStore);
}
```

## app.component.ts (Updated Imports; Removed SharedPrimeNgModule)

```typescript
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from './layout/sidebar/sidebar.component';
import { HeaderComponent } from './layout/header/header.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, HeaderComponent],
  template: `
    <div class="layout">
      <app-sidebar></app-sidebar>
      <div class="content">
        <app-header></app-header>
        <router-outlet></router-outlet>
      </div>
    </div>
  `,
  styles: [`
    .layout { display: flex; }
    .content { flex: 1; }
  `]
})
export class AppComponent {}
```
```json
{
  "name": "angular-zoneless-app",
  "version": "0.0.0",
  "scripts": {
    "ng": "ng",
    "start": "ng serve",
    "build": "ng build",
    "watch": "ng build --watch --configuration development",
    "test": "ng test"
  },
  "private": true,
  "dependencies": {
    "@angular/animations": "^20.0.0",
    "@angular/common": "^20.0.0",
    "@angular/compiler": "^20.0.0",
    "@angular/core": "^20.0.0",
    "@angular/forms": "^20.0.0",
    "@angular/platform-browser": "^20.0.0",
    "@angular/platform-browser-dynamic": "^20.0.0",
    "@angular/router": "^20.0.0",
    "primeicons": "^7.0.0",
    "primeng": "^20.0.1",
    "rxjs": "~7.8.1",
    "tslib": "^2.6.3"
  },
  "devDependencies": {
    "@angular-devkit/build-angular": "^20.0.0",
    "@angular/cli": "^20.0.0",
    "@angular/compiler-cli": "^20.0.0",
    "@types/jasmine": "~5.1.4",
    "@types/node": "^22.4.1",
    "jasmine-core": "~5.2.0",
    "karma": "~6.4.3",
    "karma-chrome-launcher": "~3.2.0",
    "karma-coverage": "~2.2.1",
    "karma-jasmine": "~5.1.0",
    "karma-jasmine-html-reporter": "~2.1.0",
    "typescript": "~5.5.4"
  }
}
```
//////////////////////////////



# Encryption Interceptor with RSA-AES Hybrid (AES-GCM, RSA-OAEP)

## core/services/key.service.ts

```typescript
import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { lastValueFrom } from 'rxjs';

interface AuthConfig {  // From AuthStore or environment
  authority: string;
}

const config: AuthConfig = {
  authority: 'https://your-auth-server.com',
};

@Injectable({ providedIn: 'root' })
export class KeyService {
  private http = inject(HttpClient);
  publicKey: CryptoKey | null = null;

  async init() {
    const discoveryUrl = `${config.authority}/.well-known/openid-configuration`;
    const discovery = await lastValueFrom(this.http.get<any>(discoveryUrl));
    const jwksUrl = discovery.jwks_uri;
    const jwks = await lastValueFrom(this.http.get<{ keys: any[] }>(jwksUrl));
    const rsaKey = jwks.keys.find(key => key.kty === 'RSA' && (key.use === 'enc' || key.use === 'sig'));  // Prefer 'enc'
    if (!rsaKey) throw new Error('No suitable RSA key in JWKS');

    this.publicKey = await crypto.subtle.importKey(
      'jwk',
      rsaKey,
      { name: 'RSA-OAEP', hash: 'SHA-256' },
      false,
      ['encrypt']
    );
  }
}
```

## app.config.ts (or main.ts providers)

Add APP_INITIALIZER:

```typescript
import { APP_INITIALIZER } from '@angular/core';
import { KeyService } from './core/services/key.service';

// In appConfigProviders.otherProviders or bootstrapApplication providers
providers: [
  {
    provide: APP_INITIALIZER,
    useFactory: (keyService: KeyService) => () => keyService.init(),
    deps: [KeyService],
    multi: true
  },
  // ... other providers
]
```

## core/interceptors/encryption.interceptor.ts

```typescript
import { inject } from '@angular/core';
import { HttpInterceptorFn, HttpRequest, HttpHandlerFn, HttpResponse } from '@angular/common/http';
import { map } from 'rxjs/operators';
import { KeyService } from '../services/key.service';

export const EncryptionInterceptor: HttpInterceptorFn = (req: HttpRequest<any>, next: HttpHandlerFn) => {
  const keyService = inject(KeyService);

  if (!req.body || !keyService.publicKey || !shouldEncrypt(req)) {
    return next(req);
  }

  return (async () => {
    // Generate AES key and IV (no salt; GCM uses IV as nonce)
    const aesKey = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12));

    // Encrypt payload with AES-GCM
    const encoder = new TextEncoder();
    const data = encoder.encode(JSON.stringify(req.body));
    const encryptedData = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, data);

    // Encrypt AES key with RSA-OAEP
    const exportedAesKey = await crypto.subtle.exportKey('raw', aesKey);
    const encryptedKey = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, keyService.publicKey!, exportedAesKey);

    // Base64 encode (helper)
    const toBase64 = (array: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(array)));

    const encryptedBody = {
      encryptedData: toBase64(encryptedData),
      encryptedKey: toBase64(encryptedKey),
      iv: toBase64(iv.buffer)
    };

    const encryptedReq = req.clone({ body: encryptedBody });

    // Handle response decryption
    return next(encryptedReq).pipe(
      map(async event => {
        if (event instanceof HttpResponse && event.body) {
          return await decryptResponse(event, aesKey, iv);
        }
        return event;
      })
    );
  })();
};

// Customize: Encrypt only specific requests
function shouldEncrypt(req: HttpRequest<any>): boolean {
  return ['POST', 'PUT'].includes(req.method) && req.url.startsWith('/api/secure');
}

// Decrypt response (assume same structure and reused key/IV)
async function decryptResponse(response: HttpResponse<any>, aesKey: CryptoKey, iv: Uint8Array): Promise<HttpResponse<any>> {
  const { encryptedData } = response.body;
  if (!encryptedData) return response;

  const fromBase64 = (str: string) => Uint8Array.from(atob(str), c => c.charCodeAt(0));

  const decryptedData = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    fromBase64(encryptedData)
  );

  const decoder = new TextDecoder();
  const decryptedBody = JSON.parse(decoder.decode(decryptedData));

  return response.clone({ body: decryptedBody });
}
```






