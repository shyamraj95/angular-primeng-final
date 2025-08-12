import { Injectable, signal, computed } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LoadingService {
  private _loading = signal(false);
  readonly loading = computed(() => this._loading());
  set(loading: boolean){ this._loading.set(loading); }
}
