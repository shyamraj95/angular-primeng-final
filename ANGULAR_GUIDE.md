# The Complete Angular 20 with PrimeNG Development Guide

Angular 20, released in May 2025, represents a transformative milestone in modern web development. This release introduces stable signals-based reactivity, zoneless change detection, and revolutionary AI-powered development tools that fundamentally change how we build applications. Combined with PrimeNG 20's redesigned theming system based on design tokens, developers now have access to the most sophisticated and performant Angular stack ever created.

This guide provides comprehensive instruction for building production-ready applications with Angular 20 and PrimeNG, covering everything from initial setup to advanced optimization techniques. Each practice includes not just implementation details but the reasoning behind why these approaches matter for building scalable, maintainable applications.

## Angular 20's revolutionary new features

Angular 20 introduces several groundbreaking capabilities that represent years of evolution in web development patterns. **Stable signals** have graduated from developer preview, providing the most significant change to Angular's reactivity model since its inception. The signals API includes `signal()`, `computed()`, `effect()`, `linkedSignal()`, and seamless bridges to observables through `toSignal()` and `toObservable()`.

**Zoneless change detection** has advanced from experimental to developer preview status, with the provider renamed from `provideExperimentalZonelessChangeDetection()` to `provideZonelessChangeDetection()`. Community reports show Lighthouse score improvements of several points when adopting zoneless architecture, primarily due to elimination of Zone.js overhead and more precise change detection triggers.

The **new @angular/build system** powered by esbuild delivers 60% smaller installations (115MB vs 291MB) and 5x faster build times compared to previous webpack-based builds. Development server startup is 4x faster, dramatically improving developer experience during active development cycles.

**Enhanced template capabilities** now support template string literals (`{{ \`Hello \${name}!\` }}`), exponentiation operators (`{{ base ** exponent }}`), the 'in' keyword for object property checks, and the 'void' operator for expression evaluation without return values.

**Dynamic component creation** receives a declarative API that simplifies programmatic component instantiation with `createComponent(MyDialog, { bindings: [inputBinding('canClose', signal(true))] })`, reducing boilerplate while improving type safety.

## Setting up your Angular 20 project structure

Modern Angular applications benefit from domain-driven architecture that organizes code by business logic rather than technical function. This approach scales better as applications grow and teams expand.

The recommended project structure places business domains at the top level, with each domain containing its own components, services, and pages:

```typescript
src/
└── app/
    ├── core/                    // App-wide utilities and services
    │   ├── auth/
    │   ├── layout/
    │   ├── error-handling/
    │   └── services/
    ├── domains/                 // Business-specific features
    │   ├── user-management/
    │   │   ├── components/
    │   │   ├── services/
    │   │   └── pages/
    │   └── product-catalog/
    │       ├── components/
    │       ├── services/
    │       └── pages/
    ├── shared/                  // Reusable components
    │   ├── components/
    │   ├── directives/
    │   └── pipes/
    ├── app.config.ts           // Configuration
    ├── app.routes.ts           // Routing
    ├── app.ts                  // Root component
    └── main.ts                 // Bootstrap
```

This structure follows the **LIFT principle**: **L**ocate code quickly, **I**dentify code at a glance, maintain **F**lat folder structure as long as possible, and **T**ry to be DRY. Domain organization reduces cognitive load when navigating large codebases because related functionality clusters together naturally.

**Naming conventions** have evolved significantly in Angular 20. Components now use class names without suffixes (`UserProfile` instead of `UserProfileComponent`) with corresponding file names using hyphens (`user-profile.ts`). Services adopt domain-specific names like `auth-store.ts`, `user-api.ts`, and `data-client.ts` rather than generic patterns. Guards and interceptors retain their suffixes but use hyphens: `auth-guard.ts` and `api-interceptor.ts`.

## Mastering component development with signals and standalone architecture

Angular 20 makes standalone components the default choice for new applications. Standalone components offer superior tree-shaking, reduced boilerplate, easier testing, and improved modularity compared to module-based components.

```typescript
import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'product-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="card" [class.discounted]="hasDiscount()">
      <h3>{{ product().name }}</h3>
      <p class="price">{{ finalPrice() | currency }}</p>
      <button (click)="handlePurchase()" 
              [disabled]="!canPurchase()">
        Add to Cart
      </button>
    </div>
  `
})
export class ProductCard {
  // Signal inputs provide reactive data flow
  product = input.required<Product>();
  discount = input(0);
  
  // Signal outputs enable clean event communication
  purchase = output<Product>();
  
  // Computed signals automatically recalculate when dependencies change
  protected readonly hasDiscount = computed(() => this.discount() > 0);
  protected readonly finalPrice = computed(() => 
    this.product().price * (1 - this.discount() / 100)
  );
  protected readonly canPurchase = computed(() => 
    this.product().inStock && this.finalPrice() > 0
  );
  
  protected handlePurchase() {
    this.purchase.emit(this.product());
  }
}
```

**Signal-based reactivity** eliminates many common Angular patterns while providing more predictable behavior. Computed signals automatically track dependencies and update only when necessary, reducing unnecessary calculations. Effects handle side-effects cleanly without subscription management complexity.

**Control flow syntax** replaces structural directives with more intuitive template syntax. The new `@if`, `@for`, and `@switch` constructs provide better performance and cleaner templates:

```html
@if (user()) {
  <div>Welcome {{ user().name }}!</div>
} @else {
  <div>Please log in</div>
}

@for (item of items(); track item.id) {
  <div class="item">{{ item.name }}</div>
}

@switch (status()) {
  @case ('loading') {
    <spinner></spinner>
  }
  @case ('error') {
    <error-message></error-message>
  }
  @default {
    <content></content>
  }
}
```

**Visibility modifiers** follow specific patterns in Angular 20. Public properties should only expose APIs for external access. Protected properties make template-accessible data explicit. Private properties handle internal logic that templates never access. The readonly modifier indicates Angular-managed dependencies.

## Integrating PrimeNG 20 with Angular 20

PrimeNG 20.0.1 provides full Angular 20 compatibility with a completely redesigned theming system based on design tokens. This architectural shift enables more flexible customization and better maintainability compared to previous SCSS-based approaches.

Installation involves two primary packages:

```bash
npm install primeng @primeuix/themes
npm install primeicons primeflex  # Optional but recommended
```

**Configuration** uses the new standalone bootstrap pattern with the `providePrimeNG` function:

```typescript
import { ApplicationConfig } from '@angular/core';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { providePrimeNG } from 'primeng/config';
import Aura from '@primeuix/themes/aura';

export const appConfig: ApplicationConfig = {
  providers: [
    provideAnimationsAsync(),
    providePrimeNG({
      theme: {
        preset: Aura,
        options: {
          prefix: 'p',
          darkModeSelector: 'system',
          cssLayer: {
            name: 'primeng',
            order: 'tailwind-base, primeng, tailwind-utilities'
          }
        }
      }
    })
  ]
};
```

**Component integration** benefits from individual imports that optimize bundle size and improve tree-shaking:

```typescript
import { Component } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';

@Component({
  selector: 'app-demo',
  standalone: true,
  imports: [ButtonModule, TableModule],
  template: `
    <p-button label="Click Me" />
    <p-table [value]="data">
      <!-- table content -->
    </p-table>
  `
})
export class DemoComponent {}
```

**Theming architecture** operates through three token layers. Primitive tokens define basic color palettes (blue-50 through blue-900). Semantic tokens provide contextual meaning (primary.color, surface.background). Component tokens handle specific component styling (button.background, inputtext.border.color).

**Custom themes** extend existing presets rather than starting from scratch:

```typescript
import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

const MyPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '{indigo.50}',
      500: '{indigo.500}',
      900: '{indigo.900}'
    }
  }
});
```

**Performance optimization** becomes critical with large datasets. Virtual scrolling handles thousands of rows efficiently:

```html
<p-table 
  [value]="data" 
  [scrollable]="true" 
  scrollHeight="400px"
  [virtualScroll]="true" 
  [virtualScrollItemSize]="46">
  
  <ng-template pTemplate="body" let-item>
    <tr style="height:46px">
      <td>{{ item.name }}</td>
    </tr>
  </ng-template>
</p-table>
```

The virtual scroll item size must match actual row height precisely for smooth scrolling. Data keys enable efficient object comparison while row tracking optimizes DOM operations.

## Implementing modern state management patterns

Angular 20's stable signals enable multiple state management approaches, from lightweight local patterns to complex application-wide stores. **NgRx Signal Store** represents the evolution of Redux patterns specifically designed for Angular's signal-based architecture.

```typescript
export const TodoStore = signalStore(
  { providedIn: 'root' },
  withState<TodoState>({ 
    items: [], 
    loading: false 
  }),
  withComputed((state) => ({
    completedTodos: computed(() => 
      state.items().filter(todo => todo.completed)
    )
  })),
  withMethods((store, todoService = inject(TodoService)) => ({
    async loadTodos() {
      patchState(store, { loading: true });
      try {
        const items = await todoService.getAll();
        patchState(store, { items, loading: false });
      } catch (error) {
        patchState(store, { loading: false });
      }
    }
  }))
);
```

**Service-level state management** works well for feature-specific state that doesn't require global access. This pattern encapsulates state while providing readonly access:

```typescript
@Injectable({ providedIn: 'root' })
export class UserStore {
  private readonly http = inject(HttpClient);
  
  // Private state signals
  private readonly _users = signal<User[]>([]);
  private readonly _loading = signal(false);
  private readonly _selectedUser = signal<User | null>(null);
  
  // Public readonly signals
  readonly users = this._users.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly selectedUser = this._selectedUser.asReadonly();
  
  // Computed properties
  readonly hasUsers = computed(() => this._users().length > 0);
  
  // Actions modify state through controlled methods
  async loadUsers() {
    this._loading.set(true);
    try {
      const users = await firstValueFrom(this.http.get<User[]>('/users'));
      this._users.set(users);
    } finally {
      this._loading.set(false);
    }
  }
  
  selectUser(user: User) {
    this._selectedUser.set(user);
  }
}
```

**State management selection** depends on application complexity and team preferences. Native signals work well for simple component state and small applications. NgRx Signal Store provides structure and tooling for medium to large applications. Traditional NgRx Store remains suitable for complex applications requiring time-travel debugging and sophisticated middleware.

## Building robust HTTP integration patterns

Angular 20 introduces functional interceptors that replace class-based interceptors with more composable and testable patterns. The new `provideHttpClient` configuration offers modern setup approaches:

```typescript
export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(
      withInterceptors([
        authInterceptor,
        errorInterceptor,
        loggingInterceptor
      ]),
      withFetch(), // Use modern fetch API instead of XMLHttpRequest
    )
  ]
};
```

**Functional interceptors** provide cleaner composition and easier testing:

```typescript
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.getToken();
  
  if (token) {
    const authReq = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` }
    });
    return next(authReq);
  }
  
  return next(req);
};

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        inject(Router).navigate(['/login']);
      } else if (error.status >= 500) {
        inject(NotificationService).showError('Server error occurred');
      }
      return throwError(() => error);
    })
  );
};
```

**HTTP service patterns** benefit from generic implementations that reduce code duplication:

```typescript
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly http = inject(HttpClient);

  get<T>(endpoint: string, params?: HttpParams): Observable<T> {
    return this.http.get<T>(`${this.baseUrl}${endpoint}`, { params });
  }

  post<T>(endpoint: string, data: any): Observable<T> {
    return this.http.post<T>(`${this.baseUrl}${endpoint}`, data);
  }

  getWithRetry<T>(endpoint: string): Observable<T> {
    return this.http.get<T>(`${this.baseUrl}${endpoint}`).pipe(
      retry({ count: 3, delay: 1000 }),
      catchError(this.handleError)
    );
  }

  private handleError(error: HttpErrorResponse): Observable<never> {
    console.error('API Error:', error);
    return throwError(() => error);
  }
}
```

**Error handling strategies** should operate at multiple levels. Global error handlers catch unexpected errors, HTTP interceptors manage request/response errors, and service methods handle operation-specific failures. This layered approach ensures graceful degradation and appropriate user feedback.

## Mastering reactive forms with strong typing

Angular 20 features strictly typed reactive forms by default, eliminating many runtime errors and improving development experience. Form controls know their exact types, validators provide better error information, and form values maintain type safety throughout the component lifecycle.

```typescript
interface LoginForm {
  email: string;
  password: string;
  rememberMe: boolean;
}

@Component({
  template: `
    <form [formGroup]="loginForm" (ngSubmit)="onSubmit()">
      <input formControlName="email" type="email">
      <input formControlName="password" type="password">
      <input formControlName="rememberMe" type="checkbox">
      <button type="submit" [disabled]="loginForm.invalid">Login</button>
    </form>
  `
})
export class LoginComponent {
  private fb = inject(FormBuilder);

  loginForm = this.fb.group<LoginForm>({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    rememberMe: [false]
  });

  onSubmit() {
    if (this.loginForm.valid) {
      const formValue: LoginForm = this.loginForm.getRawValue();
      // TypeScript knows the exact type of formValue
    }
  }
}
```

**Custom validators** enhance form validation beyond built-in options:

```typescript
export function customEmailValidator(control: AbstractControl): ValidationErrors | null {
  const email = control.value;
  if (!email) return null;
  
  const domain = email.split('@')[1];
  return domain === 'company.com' ? null : { invalidDomain: true };
}

export function uniqueEmailValidator(http: HttpClient): AsyncValidatorFn {
  return (control: AbstractControl): Observable<ValidationErrors | null> => {
    if (!control.value) return of(null);
    
    return http.get(`/api/check-email/${control.value}`).pipe(
      map(response => response.exists ? { emailTaken: true } : null),
      catchError(() => of(null))
    );
  };
}
```

**Dynamic forms** handle varying input requirements through FormArray:

```typescript
export class DynamicFormComponent {
  private fb = inject(FormBuilder);

  form = this.fb.group({
    name: ['', Validators.required],
    skills: this.fb.array<FormGroup<{ name: FormControl<string>, level: FormControl<string> }>>([])
  });

  get skillsArray() {
    return this.form.get('skills') as FormArray;
  }

  addSkill() {
    const skillGroup = this.fb.group({
      name: ['', Validators.required],
      level: ['beginner', Validators.required]
    });
    this.skillsArray.push(skillGroup);
  }
}
```

**Performance optimization** for forms involves strategic validation timing. Use `updateOn: 'blur'` for expensive validators to avoid excessive API calls. Implement OnPush change detection for form components to reduce unnecessary renders.

## Implementing efficient lazy loading and code splitting

Angular 20's routing system provides multiple lazy loading strategies that dramatically reduce initial bundle sizes and improve application startup times. Route-based lazy loading works at the module and component level:

```typescript
// app.routes.ts
export const routes: Routes = [
  {
    path: 'dashboard',
    loadComponent: () => import('./dashboard/dashboard.component').then(c => c.DashboardComponent)
  },
  {
    path: 'users',
    loadChildren: () => import('./users/users.routes').then(r => r.USERS_ROUTES)
  }
];

// users.routes.ts
export const USERS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./user-list/user-list.component').then(c => c.UserListComponent)
  },
  {
    path: ':id',
    loadComponent: () => import('./user-detail/user-detail.component').then(c => c.UserDetailComponent)
  }
];
```

**Service lazy loading** enables loading heavy dependencies only when needed:

```typescript
export function lazyLoadService<T>(loader: () => Promise<{ [key: string]: any }>) {
  return defer(() => 
    from(loader()).pipe(
      map(module => inject(Injector).get(module.default || Object.values(module)[0]))
    )
  );
}

@Component({})
export class MyComponent {
  private heavyService$ = lazyLoadService(() => import('./heavy.service'));

  loadData() {
    this.heavyService$.pipe(
      switchMap(service => service.getData())
    ).subscribe(data => {
      // Handle data
    });
  }
}
```

**Preloading strategies** balance performance and user experience by loading routes that users will likely visit:

```typescript
export class CustomPreloadingStrategy implements PreloadingStrategy {
  preload(route: Route, load: Function): Observable<any> {
    // Only preload routes marked with preload: true
    return route.data?.['preload'] ? load() : of(null);
  }
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(
      routes,
      withPreloading(CustomPreloadingStrategy)
    )
  ]
};
```

**Code splitting with @defer** handles heavy components within templates:

```html
@defer (on viewport) {
  <heavy-component />
} @placeholder {
  <div class="skeleton">Loading...</div>
} @error {
  <div class="error">Failed to load component</div>
}
```

This template-level lazy loading triggers when components enter the viewport, reducing initial rendering time for complex pages.

## Optimizing application performance

Angular 20 provides multiple performance optimization techniques that significantly improve application speed and user experience. **OnPush change detection strategy** reduces unnecessary component checks:

```typescript
@Component({
  selector: 'app-optimized',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div *ngFor="let item of items; trackBy: trackByFn">
      {{ item.name }}
    </div>
  `
})
export class OptimizedComponent {
  @Input() items: Item[] = [];
  
  trackByFn(index: number, item: Item): number {
    return item.id;
  }
}
```

**Memory management** prevents common leaks through proper subscription handling:

```typescript
export class ComponentWithSubscriptions implements OnDestroy {
  private destroyRef = inject(DestroyRef);

  ngOnInit() {
    this.dataService.getData()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(data => {
        // Handle data
      });
  }
}
```

**Virtual scrolling** handles large datasets efficiently:

```typescript
@Component({
  template: `
    <cdk-virtual-scroll-viewport itemSize="50" class="viewport">
      <div *cdkVirtualFor="let item of items">{{ item.name }}</div>
    </cdk-virtual-scroll-viewport>
  `
})
export class VirtualScrollComponent {
  items = Array.from({length: 100000}, (_, i) => ({ id: i, name: `Item ${i}` }));
}
```

**Bundle optimization** involves multiple strategies including tree shaking, lazy loading, and build configuration. The new @angular/build system provides 60% smaller installations and 5x faster builds through esbuild integration.

## Establishing comprehensive testing strategies

Angular 20 introduces experimental Vitest support as a faster alternative to Karma. Vitest provides superior developer experience with faster execution and better integration with modern tooling:

```json
// angular.json
"test": {
  "builder": "@angular/build:unit-test",
  "options": {
    "tsConfig": "tsconfig.spec.json",
    "buildTarget": "::development",
    "runner": "vitest"
  }
}
```

**Component testing** uses TestBed for integration-style tests that verify component behavior in realistic environments:

```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BannerComponent } from './banner.component';

describe('BannerComponent', () => {
  let component: BannerComponent;
  let fixture: ComponentFixture<BannerComponent>;
  let h1: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [BannerComponent],
    });
    fixture = TestBed.createComponent(BannerComponent);
    component = fixture.componentInstance;
    h1 = fixture.nativeElement.querySelector('h1');
  });

  it('should display original title', () => {
    fixture.detectChanges();
    expect(h1.textContent).toContain(component.title());
  });
});
```

**Service testing** focuses on isolated unit tests that verify business logic:

```typescript
describe('UserService', () => {
  let service: UserService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [UserService]
    });
    service = TestBed.inject(UserService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  it('should retrieve users', () => {
    const mockUsers = [{ id: 1, name: 'John' }];

    service.getUsers().subscribe(users => {
      expect(users).toEqual(mockUsers);
    });

    const req = httpTestingController.expectOne('/api/users');
    expect(req.request.method).toBe('GET');
    req.flush(mockUsers);
  });
});
```

**End-to-end testing** with Cypress provides full application testing:

```typescript
describe('User Management', () => {
  it('should display user list', () => {
    cy.visit('/users');
    cy.get('[data-cy="user-list"]').should('be.visible');
    cy.get('[data-cy="user-item"]').should('have.length.greaterThan', 0);
  });

  it('should create new user', () => {
    cy.visit('/users/new');
    cy.get('[data-cy="name-input"]').type('New User');
    cy.get('[data-cy="email-input"]').type('user@example.com');
    cy.get('[data-cy="submit-button"]').click();
    cy.url().should('include', '/users');
  });
});
```

## Implementing security best practices

Angular 20 provides built-in security features that protect against common web vulnerabilities. **Content Security Policy (CSP)** integration enables nonce-based script execution:

```typescript
import { bootstrapApplication, CSP_NONCE } from '@angular/core';

bootstrapApplication(AppComponent, {
  providers: [{
    provide: CSP_NONCE,
    useValue: globalThis.myRandomNonceValue
  }]
});
```

**XSS prevention** relies on Angular's automatic sanitization, but developers must understand when to use DomSanitizer:

```typescript
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

export class SafeContentComponent {
  constructor(private sanitizer: DomSanitizer) {}

  getSafeHtml(html: string): SafeHtml {
    // Only use when absolutely necessary and content is trusted
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }
}
```

**CSRF protection** configuration through HttpClient:

```typescript
export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(
      withXsrfConfiguration({
        cookieName: 'CUSTOM_XSRF_TOKEN',
        headerName: 'X-Custom-Xsrf-Header',
      }),
    ),
  ]
};
```

**Authentication patterns** should use HTTP interceptors for token management:

```typescript
@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const authToken = this.getAuthToken();
    const authRequest = req.clone({
      headers: req.headers.set('Authorization', `Bearer ${authToken}`)
    });
    return next.handle(authRequest);
  }
}
```

## Ensuring accessibility compliance

Angular 20's CDK a11y package provides comprehensive accessibility utilities. **Semantic HTML and ARIA attributes** form the foundation of accessible applications:

```typescript
@Component({
  selector: 'app-progress-bar',
  template: '<div class="bar" [style.width.%]="value()"></div>',
  host: {
    role: 'progressbar',
    'aria-valuemin': '0',
    'aria-valuemax': '100',
    '[attr.aria-valuenow]': 'value',
  },
})
export class ProgressBarComponent {
  value = input(0);
}
```

**Focus management** ensures keyboard navigation works properly:

```typescript
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';

constructor(private router: Router) {
  router.events.pipe(
    filter(e => e instanceof NavigationEnd)
  ).subscribe(() => {
    const mainHeader = document.querySelector('#main-content-header');
    if (mainHeader) {
      mainHeader.focus();
    }
  });
}
```

**Accessibility testing** should include automated tools and manual verification:

```json
{
  "extends": [
    "plugin:@angular-eslint/template/accessibility"
  ]
}
```

Tools like WAVE browser extension, axe-core automated testing, and Lighthouse audits help identify accessibility issues during development.

## Optimizing builds and deployment

Angular 20's build system delivers significant performance improvements through esbuild integration. **Production builds** require proper configuration:

```json
{
  "configurations": {
    "production": {
      "budgets": [
        {
          "type": "initial",
          "maximumWarning": "500kb",
          "maximumError": "1mb"
        }
      ],
      "outputHashing": "all",
      "sourceMap": false,
      "namedChunks": false,
      "aot": true,
      "extractLicenses": true,
      "vendorChunk": false,
      "buildOptimizer": true,
      "optimization": true
    }
  }
}
```

**Bundle analysis** helps identify optimization opportunities:

```bash
ng build --stats-json
npx webpack-bundle-analyzer dist/my-app/stats.json
```

**Deployment strategies** should include CI/CD automation:

```yaml
name: Angular CI/CD

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '20'
          cache: 'npm'
      
      - run: npm ci
      - run: ng test --watch=false --browsers=ChromeHeadless
      - run: ng lint
      - run: ng build --configuration production
```

## Establishing development workflow excellence

Modern Angular development requires comprehensive tooling and process setup. **IDE configuration** should include essential extensions like Angular Language Service, TypeScript Importer, Prettier, ESLint, and GitLens for VS Code. WebStorm users benefit from enabling the Angular plugin and configuring TypeScript service integration.

**Package.json scripts** should provide comprehensive development commands:

```json
{
  "scripts": {
    "start": "ng serve",
    "start:hmr": "ng serve --hmr",
    "build": "ng build",
    "build:prod": "ng build --configuration production",
    "build:stats": "ng build --stats-json",
    "test": "ng test",
    "test:ci": "ng test --watch=false --browsers=ChromeHeadless",
    "lint": "ng lint",
    "lint:fix": "ng lint --fix",
    "e2e": "ng e2e",
    "bundle-report": "npx webpack-bundle-analyzer dist/stats.json"
  }
}
```

**Error handling** should operate at multiple levels with global handlers, HTTP interceptors, and component-level boundaries. A comprehensive error handling strategy provides graceful degradation and appropriate user feedback while logging issues for debugging.

## Avoiding common development pitfalls

Angular development includes several critical mistakes that can impact performance and maintainability. **Memory leaks from subscriptions** remain the most common issue:

```typescript
// ❌ BAD: Memory leak
export class BadComponent implements OnInit {
  ngOnInit() {
    this.dataService.getData().subscribe(data => {
      // No unsubscription causes memory leaks
    });
  }
}

// ✅ GOOD: Proper cleanup
export class GoodComponent implements OnInit, OnDestroy {
  private destroyRef = inject(DestroyRef);

  ngOnInit() {
    this.dataService.getData()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(data => {
        // Automatically unsubscribed on component destruction
      });
  }
}
```

**Direct DOM manipulation** bypasses Angular's change detection and SSR compatibility:

```typescript
// ❌ BAD: Direct DOM access
document.getElementById('myElement').style.display = 'none';

// ✅ GOOD: Use ViewChild and Renderer2
@ViewChild('myElement') myElement!: ElementRef;

constructor(private renderer: Renderer2) {}

hideElement() {
  this.renderer.setStyle(this.myElement.nativeElement, 'display', 'none');
}
```

**Missing TrackBy functions** cause unnecessary DOM manipulations in lists:

```html
<!-- ❌ BAD: Poor performance -->
<div *ngFor="let item of items">{{item.name}}</div>

<!-- ✅ GOOD: With trackBy function -->
<div *ngFor="let item of items; trackBy: trackByFn">{{item.name}}</div>
```

**Improper change detection strategy** leads to performance issues in large applications. Components should use OnPush change detection strategy when possible, especially for list items and frequently updated components.

## Advanced code organization strategies

Large Angular applications benefit from consistent code organization patterns that scale across teams. **Feature modules** should encapsulate related functionality with clear boundaries. **Barrel exports** simplify imports while maintaining internal organization:

```typescript
// feature/index.ts
export * from './components';
export * from './services';
export * from './models';

// Enables clean imports
import { UserService, User, UserComponent } from './user-management';
```

**Dependency injection** patterns should favor the `inject()` function over constructor injection for better tree-shaking and composability:

```typescript
// ✅ Preferred pattern
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
}

// ❌ Old pattern (still functional)
export class UserService {
  constructor(
    private http: HttpClient,
    private router: Router
  ) {}
}
```
