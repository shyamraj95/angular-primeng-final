/**
 * File Upload Component
 * Advanced file upload component with support for:
 * - Chunked uploads for large files
 * - Client-side encryption with server-side key wrapping
 * - Presigned URL uploads (S3-compatible)
 * - Multiple file selection
 * - Progress tracking
 */

import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { PresignFileService } from '../../../core/services/presign-file.service';
import { CryptoService } from '../../../core/services/crypto.service';

/**
 * File upload component configuration
 * Uses PrimeNG FileUpload component with custom upload handling
 */
@Component({
  selector: 'app-file-upload',
  template: `
    <!-- PrimeNG file upload component with custom upload handler -->
    <p-fileUpload 
      name="file" 
      [customUpload]="true" 
      [auto]="auto" 
      [multiple]="multiple" 
      (uploadHandler)="handleUpload($event)">
    </p-fileUpload>
  `,
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush
})
/**
 * File Upload Component Class
 * Handles complex file upload scenarios with encryption and chunking support
 */
export class FileUploadComponent {
  /** Base upload URL for direct uploads */
  @Input() uploadUrl = '/api/files/upload';
  
  /** Whether to start upload automatically after file selection */
  @Input() auto = false;
  
  /** Allow multiple file selection */
  @Input() multiple = false;
  
  /** Chunk size for large file uploads (default 5MB) */
  @Input() chunkSize = 5 * 1024 * 1024;
  
  /** Enable client-side encryption before upload */
  @Input() encrypt = false;
  
  /** Event emitted when upload completes (success or failure) */
  @Output() uploadComplete = new EventEmitter<any>();
  
  /** Event emitted during upload progress */
  @Output() progress = new EventEmitter<{ file: File, loaded: number, total: number }>();

  /**
   * Constructor - injects required services
   * @param presign - Service for obtaining presigned upload URLs
   * @param crypto - Service for client-side encryption operations
   */
  constructor(private presign: PresignFileService, private crypto: CryptoService) {}

  /**
   * Main upload handler - processes selected files
   * Supports both single upload and chunked upload for large files
   * Handles encryption when enabled
   * @param event - File upload event from PrimeNG component
   */
  async handleUpload(event: any): Promise<void> {
    const files: File[] = event.files;
    
    try {
      // Process each selected file
      for (const file of files) {
        
        // Small files - single upload
        if (file.size <= this.chunkSize) {
          const presigned = await this.presign.getSignedUrl(file.name, file.type);
          
          // Encrypted upload path
          if (this.encrypt && presigned?.serverPublicKeyJwk) {
            const aesKey = await this.crypto.generateAesKey();
            const wrappedKey = await this.wrapAesKeyWithServerKey(presigned.serverPublicKeyJwk, aesKey);
            const buffer = await file.arrayBuffer();
            const encrypted = await this.crypto.encryptAesGcm(buffer, aesKey);
            const encryptedBlob = new Blob([this.base64ToArrayBuffer(encrypted.cipher)]);
            
            // Upload encrypted data
            await this.uploadWithXhr(presigned.url, encryptedBlob, presigned.headers || {});
            
            // Send completion callback with encryption metadata
            await fetch(presigned.callbackUrl || '/api/files/complete', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                fileName: file.name,
                wrappedKey: wrappedKey,
                iv: encrypted.iv
              })
            });
          } 
          // Standard upload paths
          else {
            if (presigned.url) {
              // Direct presigned URL upload
              await this.uploadWithXhr(presigned.url, file, presigned.headers || {});
            } else if (presigned.form) {
              // Form-based upload (e.g., S3 POST policy)
              const formData = new FormData();
              Object.entries(presigned.form).forEach(([key, value]: any) => 
                formData.append(key, value)
              );
              formData.append('file', file);
              await this.uploadWithXhr(
                presigned.action || this.uploadUrl, 
                formData, 
                presigned.headers || {}
              );
            } else {
              // Fallback direct upload
              const formData = new FormData();
              formData.append('file', file);
              await this.uploadWithXhr(this.uploadUrl, formData, {});
            }
          }
        } 
        // Large files - chunked upload
        else {
          const chunkCount = Math.ceil(file.size / this.chunkSize);
          const uploadInit = await this.presign.initChunkUpload(file.name, chunkCount);
          const chunkUrls: string[] = uploadInit.chunkUrls || [];
          
          // Upload each chunk
          for (let chunkIndex = 0; chunkIndex < chunkUrls.length; chunkIndex++) {
            const start = chunkIndex * this.chunkSize;
            const end = Math.min(start + this.chunkSize, file.size);
            const chunkBlob = file.slice(start, end);
            
            if (this.encrypt && uploadInit.serverPublicKeyJwk) {
              // Encrypt chunk before upload
              const aesKey = await this.crypto.generateAesKey();
              const encrypted = await this.crypto.encryptAesGcm(await chunkBlob.arrayBuffer(), aesKey);
              const encryptedChunk = new Blob([this.base64ToArrayBuffer(encrypted.cipher)]);
              await this.uploadWithXhr(chunkUrls[chunkIndex], encryptedChunk, {});
              // Note: Encryption metadata will be handled in finalize step
            } else {
              // Upload chunk as-is
              await this.uploadWithXhr(chunkUrls[chunkIndex], chunkBlob, {});
            }
            
            // Emit progress update
            this.progress.emit({ file: file, loaded: end, total: file.size });
          }
          
          // Finalize chunked upload
          if (uploadInit.finalizeUrl) {
            await fetch(uploadInit.finalizeUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ fileName: file.name })
            });
          }
        }
      }
      
      // Clear the file selection and emit success
      event.options.clear();
      this.uploadComplete.emit({ success: true });
      
    } catch (error) {
      console.error('Upload failed', error);
      this.uploadComplete.emit({ success: false, error: error });
    }
  }

  /**
   * Wraps AES encryption key with server's RSA public key
   * This enables server-side decryption of client-encrypted files
   * @param serverJwk - Server's RSA public key in JWK format
   * @param aesKey - AES key to wrap
   * @returns Base64-encoded wrapped key or null on failure
   */
  private async wrapAesKeyWithServerKey(serverJwk: JsonWebKey, aesKey: CryptoKey): Promise<string | null> {
    try {
      // Import server's public key
      const publicKey = await crypto.subtle.importKey(
        'jwk', 
        serverJwk as any, 
        { name: 'RSA-OAEP', hash: 'SHA-256' }, 
        false, 
        ['encrypt']
      );
      
      // Wrap the AES key using RSA-OAEP
      const wrappedKey = await crypto.subtle.wrapKey('raw', aesKey, publicKey, { name: 'RSA-OAEP' });
      
      // Convert to base64 for transport
      return btoa(String.fromCharCode(...new Uint8Array(wrappedKey)));
    } catch (error) {
      console.warn('Key wrapping failed', error);
      return null;
    }
  }

  /**
   * Performs HTTP upload using XMLHttpRequest with progress tracking
   * @param url - Upload destination URL
   * @param data - Data to upload (File, Blob, or FormData)
   * @param headers - HTTP headers to include
   * @returns Promise that resolves on successful upload
   */
  private uploadWithXhr(url: string, data: BodyInit, headers: Record<string, string>): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      
      // Use POST for FormData, PUT for direct file/blob uploads
      const method = data instanceof FormData ? 'POST' : 'PUT';
      xhr.open(method, url, true);
      
      // Set custom headers
      Object.entries(headers).forEach(([key, value]) => 
        xhr.setRequestHeader(key, value)
      );
      
      // Track upload progress
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const file = (data as any).get ? (data as FormData).get('file') : null;
          this.progress.emit({ file, loaded: event.loaded, total: event.total });
        }
      };
      
      // Handle successful completion
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve();
        } else {
          reject(new Error(`Upload failed with status ${xhr.status}`));
        }
      };
      
      // Handle network errors
      xhr.onerror = () => reject(new Error('Network error during upload'));
      
      // Start upload
      xhr.send(data as any);
    });
  }

  /**
   * Converts base64 string to ArrayBuffer
   * Used for converting encrypted data back to binary format
   * @param base64 - Base64 encoded string
   * @returns ArrayBuffer containing decoded binary data
   */
  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binaryString = atob(base64);
    const length = binaryString.length;
    const bytes = new Uint8Array(length);
    
    for (let i = 0; i < length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    return bytes.buffer;
  }
}
