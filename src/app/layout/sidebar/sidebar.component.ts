/**
 * Sidebar navigation component
 * Provides collapsible navigation menu with theme integration
 */

import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';
import { RouterModule } from '@angular/router';
import { TooltipModule } from 'primeng/tooltip';
import { ButtonModule } from 'primeng/button';

/**
 * Sidebar component configuration
 * Responsive navigation sidebar with collapsible functionality
 */
@Component({
  selector: 'app-sidebar',
  template: `
    <!-- Main sidebar container with dynamic styling -->
    <aside class="sidebar" 
           [class.collapsed]="theme.settings().sidebarCollapsed" 
           [style.width]="theme.settings().sidebarCollapsed ? 'var(--sidebar-collapsed-width)' : theme.settings().sidebarWidth">
      
      <!-- Sidebar header with toggle and branding -->
      <div class="sidebar-top">
        <button pButton pRipple icon="pi pi-bars" class="collapse-btn" (click)="toggle()"></button>
        <div class="brand" *ngIf="!theme.settings().sidebarCollapsed">My App</div>
      </div>
      
      <!-- Navigation menu -->
      <nav class="nav">
        <a routerLink="/dashboard" pTooltip="Home" tooltipPosition="right" class="nav-item">
          <i class="pi pi-home"></i>
          <span class="label" *ngIf="!theme.settings().sidebarCollapsed">Home</span>
        </a>
        <a routerLink="/library" pTooltip="Library" tooltipPosition="right" class="nav-item">
          <i class="pi pi-folder"></i>
          <span class="label" *ngIf="!theme.settings().sidebarCollapsed">Library</span>
        </a>
      </nav>
      
      <!-- Sidebar footer with settings access -->
      <div class="sidebar-footer">
        <button pButton label="Settings" icon="pi pi-cog" (click)="openSettings()" 
                *ngIf="!theme.settings().sidebarCollapsed"></button>
      </div>
    </aside>
  `,
  styles: [`
    /* Main sidebar styling with smooth transitions */
    .sidebar { 
      height: 100vh; 
      background: var(--app-surface); 
      border-right: 1px solid rgba(0,0,0,0.06); 
      transition: width .18s; 
      display: flex; 
      flex-direction: column; 
    }
    
    /* Sidebar header layout */
    .sidebar .sidebar-top { 
      padding: 0.75rem; 
      display: flex; 
      align-items: center; 
      gap: 0.5rem; 
    }
    
    /* Navigation container */
    .nav { 
      padding: .5rem; 
      display: flex; 
      flex-direction: column; 
      gap: .25rem; 
    }
    
    /* Individual navigation items */
    .nav-item { 
      display: flex; 
      align-items: center; 
      gap: .75rem; 
      padding: .6rem; 
      border-radius: 6px; 
      color: inherit; 
      text-decoration: none; 
    }
    
    /* Hide labels when sidebar is collapsed */
    .sidebar.collapsed .label { 
      display: none; 
    }
    
    /* Footer positioning */
    .sidebar-footer { 
      margin-top: auto; 
      padding: .75rem; 
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [RouterModule, TooltipModule, ButtonModule]
})
/**
 * Sidebar component class
 * Manages sidebar state and navigation functionality
 */
export class SidebarComponent {
  /** Injected theme service for managing sidebar state */
  theme = inject(ThemeService);
  
  /**
   * Toggles sidebar collapsed/expanded state
   * Updates theme settings to persist state
   */
  toggle(): void {
    this.theme.set({ 
      sidebarCollapsed: !this.theme.settings().sidebarCollapsed 
    });
  }
  
  /**
   * Opens the settings panel
   * Uses DOM manipulation to toggle settings panel visibility
   */
  openSettings(): void {
    document.querySelector('.settings-panel')?.classList.toggle('open');
  }
}
