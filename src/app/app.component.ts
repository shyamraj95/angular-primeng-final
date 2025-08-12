/**
 * Root application component
 * Provides the main layout structure and initializes authentication
 */

import { Component, OnInit, inject } from '@angular/core';
import { SidebarComponent } from './layout/sidebar/sidebar.component';
import { SettingsPanelComponent } from './layout/settings-panel/settings-panel.component';
import { AppAuthService } from './core/services/auth.service';
import { ConfirmDialogComponent } from './shared/components/confirm/confirm-dialog.component';

/**
 * App component configuration
 * - Defines the main application layout with sidebar, main content, and settings panel
 * - Includes global components for confirmations and toast notifications
 * - Uses standalone component architecture
 */
@Component({
  selector: 'app-root',
  template: `
    <!-- Main application layout container -->
    <div class="app-layout" [class.sidebar-collapsed]="themeCollapsed">
      <!-- Navigation sidebar -->
      <app-sidebar></app-sidebar>
      
      <!-- Main content area where routed components are displayed -->
      <main class="main-content"><router-outlet></router-outlet></main>
      
      <!-- Settings panel for theme and user preferences -->
      <app-settings-panel class="settings-panel"></app-settings-panel>
    </div>
    
    <!-- Global confirmation dialog component -->
    <app-confirm-dialog></app-confirm-dialog>
    
    <!-- Global toast notifications -->
    <p-toast></p-toast>
  `,
  standalone: true,
  imports: [SidebarComponent, SettingsPanelComponent, ConfirmDialogComponent]
})
/**
 * Root application component class
 * Handles application initialization and manages global state
 */
export class AppComponent implements OnInit {
  /** Injected authentication service for user management */
  private auth = inject(AppAuthService);
  
  /** Controls whether the sidebar is collapsed or expanded */
  themeCollapsed = false;
  
  /**
   * Component initialization lifecycle hook
   * Initializes authentication state from browser storage
   */
  ngOnInit(): void {
    // Initialize authentication state from stored tokens/user data
    this.auth.initFromStorage();
  }
}
