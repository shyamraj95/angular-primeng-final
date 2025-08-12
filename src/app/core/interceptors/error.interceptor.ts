import { Injectable, inject } from '@angular/core';
import { HttpInterceptor, HttpHandler, HttpRequest, HttpEvent, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError, from } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { AppAuthService } from '../services/auth.service';

@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  private auth = inject(AppAuthService);

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return next.handle(req).pipe(catchError((err: HttpErrorResponse) => {
      if (err.status === 401 && !req.headers.has('x-retried')) {
        return from(this.auth.initFromStorage()).pipe(switchMap(()=> next.handle(req.clone({ setHeaders: { 'x-retried':'1' } }))));
      }
      return throwError(()=>err);
    }));
  }
}
