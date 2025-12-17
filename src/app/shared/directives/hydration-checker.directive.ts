import {
  Directive,
  ElementRef,
  Renderer2,
  AfterViewInit,
  OnDestroy,
  inject,
  PLATFORM_ID,
  Input
} from '@angular/core';
import { isPlatformBrowser, isPlatformServer } from '@angular/common';

export interface HydrationMismatch {
  timestamp: number;
  element: string;
  serverChecksum: string;
  clientChecksum: string;
  serverContent: string;
  clientContent: string;
  severity: 'warning' | 'error';
  location: {
    tagName: string;
    id?: string;
    classes: string[];
    path: string;
  };
}

/**
 * Hydration Consistency Checker Directive
 * 
 * This directive detects mismatches between server-rendered and client-rendered
 * content during Angular's hydration process.
 * 
 * How it works:
 * 
 * 1. SERVER-SIDE (SSR):
 *    - Calculates checksum of element's innerHTML
 *    - Stores checksum as data-server-checksum attribute
 *    - Stores snapshot of content as data-server-content (optional)
 * 
 * 2. CLIENT-SIDE (Hydration):
 *    - After view initialization, recalculates checksum
 *    - Compares with server checksum from attribute
 *    - If mismatch detected, logs detailed diagnostic info
 *    - Emits event for centralized logging/monitoring
 * 
 * Usage:
 * ```html
 * <div appHydrationCheck [checkLevel]="'strict'">
 *   {{ dynamicContent }}
 * </div>
 * ```
 * 
 * Checksum Algorithm:
 * - Simple but effective hash function (FNV-1a variant)
 * - Fast computation (O(n) where n = content length)
 * - Good distribution for HTML content
 * - Deterministic and consistent across server/client
 * 
 * Common causes of mismatches:
 * - Date/time formatting differences
 * - Browser-specific rendering
 * - Async data loading without proper guards
 * - Platform-dependent logic without isPlatformBrowser checks
 * - Whitespace normalization differences
 */
@Directive({
  selector: '[appHydrationCheck]',
  standalone: true
})
export class HydrationCheckDirective implements AfterViewInit, OnDestroy {
  private el = inject(ElementRef);
  private renderer = inject(Renderer2);
  private platformId = inject(PLATFORM_ID);

  /**
   * Strictness level for checking
   * - 'strict': Compare full innerHTML including whitespace
   * - 'normalized': Normalize whitespace before comparison (default)
   * - 'lenient': Only check if major structure differs
   */
  @Input() checkLevel: 'strict' | 'normalized' | 'lenient' = 'normalized';

  /**
   * Whether to store content snapshot for debugging
   * Increases HTML size but provides better debugging info
   */
  @Input() storeSnapshot = false;

  private static mismatches: HydrationMismatch[] = [];
  private static readonly MAX_STORED_MISMATCHES = 50;

  ngAfterViewInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      // Small delay to ensure hydration is complete
      setTimeout(() => this.checkHydration(), 0);
    } else if (isPlatformServer(this.platformId)) {
      this.setServerChecksum();
    }
  }

  ngOnDestroy(): void {
    // Cleanup stored attributes to reduce memory
    if (isPlatformBrowser(this.platformId)) {
      try {
        this.renderer.removeAttribute(this.el.nativeElement, 'data-server-checksum');
        this.renderer.removeAttribute(this.el.nativeElement, 'data-server-content');
      } catch (e) {
        // Element might already be destroyed
      }
    }
  }

  /**
   * SERVER-SIDE: Calculate and store checksum
   */
  private setServerChecksum(): void {
    const content = this.getContent();
    const checksum = this.calculateChecksum(content);

    // Store checksum as data attribute
    this.renderer.setAttribute(
      this.el.nativeElement,
      'data-server-checksum',
      checksum
    );

    // Optionally store content snapshot for debugging
    if (this.storeSnapshot) {
      // Store compressed/truncated version to save bandwidth
      const snapshot = this.compressContent(content);
      this.renderer.setAttribute(
        this.el.nativeElement,
        'data-server-content',
        snapshot
      );
    }

    // Add marker for hydration tracking
    this.renderer.setAttribute(
      this.el.nativeElement,
      'data-hydration-tracked',
      'true'
    );
  }

  /**
   * CLIENT-SIDE: Check for hydration mismatch
   */
  private checkHydration(): void {
    const serverChecksum = this.el.nativeElement.getAttribute('data-server-checksum');

    // If no server checksum, element wasn't SSR'd or directive wasn't on server
    if (!serverChecksum) {
      console.warn(
        '[HydrationCheck] No server checksum found. Element may not have been server-rendered.',
        this.el.nativeElement
      );
      return;
    }

    const clientContent = this.getContent();
    const clientChecksum = this.calculateChecksum(clientContent);

    if (serverChecksum !== clientChecksum) {
      this.handleMismatch(serverChecksum, clientChecksum, clientContent);
    } else {
      console.log('[HydrationCheck] ✓ Hydration consistent', this.getElementPath());
    }
  }

  /**
   * Handle detected mismatch
   */
  private handleMismatch(
    serverChecksum: string,
    clientChecksum: string,
    clientContent: string
  ): void {
    const serverContent = this.el.nativeElement.getAttribute('data-server-content') || 
                         '[snapshot not available]';

    const mismatch: HydrationMismatch = {
      timestamp: Date.now(),
      element: this.getElementPath(),
      serverChecksum,
      clientChecksum,
      serverContent,
      clientContent: this.compressContent(clientContent),
      severity: this.determineSeverity(serverContent, clientContent),
      location: {
        tagName: this.el.nativeElement.tagName,
        id: this.el.nativeElement.id,
        classes: Array.from(this.el.nativeElement.classList),
        path: this.getElementPath()
      }
    };

    // Store mismatch
    HydrationCheckDirective.mismatches.push(mismatch);
    if (HydrationCheckDirective.mismatches.length > HydrationCheckDirective.MAX_STORED_MISMATCHES) {
      HydrationCheckDirective.mismatches.shift();
    }

    // Log to console
    console.error('[HydrationCheck] ❌ Hydration mismatch detected:', {
      element: mismatch.element,
      severity: mismatch.severity,
      checksums: {
        server: serverChecksum,
        client: clientChecksum
      },
      content: {
        server: serverContent.substring(0, 200),
        client: clientContent.substring(0, 200)
      }
    });

    // Emit custom event for monitoring
    this.emitMismatchEvent(mismatch);
  }

  /**
   * Get element content based on check level
   */
  private getContent(): string {
    let content = this.el.nativeElement.innerHTML;

    switch (this.checkLevel) {
      case 'strict':
        return content;
      
      case 'normalized':
        // Normalize whitespace
        return content.replace(/\s+/g, ' ').trim();
      
      case 'lenient':
        // Remove all whitespace and compare structure only
        return content.replace(/\s+/g, '').toLowerCase();
      
      default:
        return content;
    }
  }

  /**
   * Calculate checksum using FNV-1a hash algorithm
   * Fast and good distribution for strings
   */
  private calculateChecksum(content: string): string {
    let hash = 2166136261; // FNV offset basis

    for (let i = 0; i < content.length; i++) {
      hash ^= content.charCodeAt(i);
      hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
    }

    // Convert to hex string
    return (hash >>> 0).toString(16);
  }

  /**
   * Compress content for storage (keep first and last parts)
   */
  private compressContent(content: string): string {
    const MAX_LENGTH = 500;
    if (content.length <= MAX_LENGTH) {
      return content;
    }

    const partSize = Math.floor(MAX_LENGTH / 2);
    return content.substring(0, partSize) + 
           ' [...] ' + 
           content.substring(content.length - partSize);
  }

  /**
   * Get DOM path for element (for debugging)
   */
  private getElementPath(): string {
    const path: string[] = [];
    let element = this.el.nativeElement;

    while (element && element !== document.body) {
      let selector = element.tagName.toLowerCase();
      if (element.id) {
        selector += `#${element.id}`;
      } else if (element.className) {
        const classes = Array.from(element.classList).join('.');
        if (classes) {
          selector += `.${classes}`;
        }
      }
      path.unshift(selector);
      element = element.parentElement;
    }

    return path.join(' > ');
  }

  /**
   * Determine severity of mismatch
   */
  private determineSeverity(
    serverContent: string,
    clientContent: string
  ): 'warning' | 'error' {
    // Simple heuristic: if content length differs significantly, it's an error
    const lengthDiff = Math.abs(serverContent.length - clientContent.length);
    const avgLength = (serverContent.length + clientContent.length) / 2;
    const diffPercent = (lengthDiff / avgLength) * 100;

    return diffPercent > 20 ? 'error' : 'warning';
  }

  /**
   * Emit custom event for centralized monitoring
   */
  private emitMismatchEvent(mismatch: HydrationMismatch): void {
    const event = new CustomEvent('hydration-mismatch', {
      detail: mismatch,
      bubbles: true,
      composed: true
    });
    this.el.nativeElement.dispatchEvent(event);
  }

  /**
   * Static method to get all mismatches (for debug page)
   */
  static getMismatches(): HydrationMismatch[] {
    return [...HydrationCheckDirective.mismatches];
  }

  /**
   * Static method to clear mismatches
   */
  static clearMismatches(): void {
    HydrationCheckDirective.mismatches = [];
  }

  /**
   * Static method to get mismatch statistics
   */
  static getStats() {
    const mismatches = HydrationCheckDirective.mismatches;
    return {
      total: mismatches.length,
      errors: mismatches.filter(m => m.severity === 'error').length,
      warnings: mismatches.filter(m => m.severity === 'warning').length,
      byElement: mismatches.reduce((acc, m) => {
        acc[m.location.tagName] = (acc[m.location.tagName] || 0) + 1;
        return acc;
      }, {} as Record<string, number>)
    };
  }
}