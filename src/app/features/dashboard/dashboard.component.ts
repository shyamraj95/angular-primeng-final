/**
 * Dashboard component
 * Main application dashboard providing file upload functionality and user interface
 */

import { Component } from '@angular/core';
import { FileUploadComponent } from '../../shared/components/file-upload/file-upload.component';

/**
 * Dashboard component configuration
 * Provides the main dashboard interface with file upload capabilities
 */
@Component({
  selector: 'app-dashboard',
  template: `
    <!-- Dashboard header -->
    <h2>Dashboard</h2>
    
    <!-- File upload component with custom configuration -->
    <app-file-upload 
      uploadUrl="/api/files/upload" 
      [auto]="false" 
      [multiple]="true" 
      (uploadComplete)="onUpload($event)">
    </app-file-upload>
  `,
  standalone: true,
  imports: [FileUploadComponent]
})
/**
 * Dashboard component class
 * Manages dashboard functionality and handles file upload events
 */
export class DashboardComponent {
  /**
   * Handles file upload completion events
   * Called when files are successfully uploaded via the file upload component
   * @param event - Upload completion event data
   */
  onUpload(event: any): void {
    console.log('File upload completed:', event);
    // TODO: Add additional upload completion handling (notifications, refresh, etc.)
  }
}
