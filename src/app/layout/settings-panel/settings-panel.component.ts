import { Component, inject } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';

@Component({
  selector: 'app-settings-panel',
  template: `
    <div class="settings-panel" style="position:fixed; right:0; top:4rem; background:#fff; padding:1rem; border-left:1px solid #eee; width:300px;">
      <h3>Appearance</h3>
      <label>Primary color</label>
      <input type="color" [(ngModel)]="local.primary" />
      <div style="margin-top:.5rem;">
        <button pButton label="Apply" (click)="apply()"></button>
        <button pButton label="Save" class="p-button-secondary" (click)="save()"></button>
      </div>
    </div>
  `,
  standalone: true,
  imports: [FormsModule, ButtonModule, InputTextModule]
})
export class SettingsPanelComponent {
  private theme = inject(ThemeService);
  local = { ...this.theme.settings() };
  apply(){ this.theme.set(this.local); }
  async save(){ const uid = localStorage.getItem('userId'); if (uid) await this.theme.saveForUser(uid); }
}
