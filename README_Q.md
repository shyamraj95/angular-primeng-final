Angular PrimeNG Final2 - regenerated per prompt
Includes:
- Zoneless bootstrap, Angular 20
- Signals-based AuthStore & ThemeService
- Auth flow: POST /api/auth/login -> { token, userId } (persist token to localStorage and load user settings)
- angular-oauth2-oidc + PKCE + optional DPoP (CryptoService + DpopService)
- JwtInterceptor reads token from AuthStore and attaches Authorization/DPoP headers
- ErrorInterceptor handles 401 and triggers refresh/initFromStorage
- LoadingInterceptor toggles LoadingService.signal
- Confirm service + p-confirmDialog + confirmPopup directive
- FileUpload component supporting presigned uploads, chunking, optional AES-GCM encryption, AES key wrapping with server RSA JWK
- ThemeService applies CSS variables and persists settings via /api/users/:id/settings
- SharedPrimeNgModule for common PrimeNG imports
- SCSS variables and styles in src/styles/

Quick start:
1. npm install
2. Update src/environments/environment.ts with your issuer & clientId if using oauth flow
3. Implement backend endpoints: /api/auth/login, /api/users/:id/settings, /api/files/presign, /api/files/init-chunk
4. npm start
