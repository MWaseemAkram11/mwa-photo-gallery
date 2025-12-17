import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { filter } from 'rxjs/operators';

export interface MemorySnapshot {
  timestamp: number;
  route: string;
  memory: {
    usedJSHeapSize: number;
    totalJSHeapSize: number;
    jsHeapSizeLimit: number;
    usedPercent: number;
  };
  delta: {
    absolute: number;
    percent: number;
    fromRoute: string;
  } | null;
  warning?: string;
}

export interface MemoryStats {
  snapshots: MemorySnapshot[];
  maxMemory: number;
  maxMemoryRoute: string;
  totalLeaks: number;
  averageDelta: number;
  problematicRoutes: string[];
}

/**
 * Memory Snapshot Logger Service
 *
 * Tracks memory usage across route changes in the application.
 * Helps identify memory leaks and problematic components.
 */
@Injectable({
  providedIn: 'root'
})
export class MemoryTrackerService {
  private router = inject(Router);
  private platformId = inject(PLATFORM_ID);

  private snapshots: MemorySnapshot[] = [];
  private readonly MAX_SNAPSHOTS = 100;
  private readonly WARNING_THRESHOLD_MB = 10;
  private readonly CRITICAL_THRESHOLD_MB = 50;

  private isSupported = false;
  private lastSnapshot: MemorySnapshot | null = null;

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.checkSupport();
      if (this.isSupported) {
        this.initializeTracking();
        this.takeInitialSnapshot();
      }
    }
  }

  private checkSupport(): void {
    this.isSupported = !!(performance as any).memory;

    if (!this.isSupported) {
      console.warn(
        '[MemoryTracker] performance.memory API not available. ' +
        'Memory tracking disabled. ' +
        'To enable in Chrome: chrome://flags/#enable-precise-memory-info'
      );
    }
  }

  private initializeTracking(): void {
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
        // Wait a bit for components to initialize
        setTimeout(() => {
          this.takeSnapshot(event.urlAfterRedirects);
        }, 100);
      });
  }

  private takeInitialSnapshot(): void {
    setTimeout(() => {
      this.takeSnapshot('initial', true);
    }, 1000);
  }

  takeSnapshot(route: string, isInitial = false): MemorySnapshot | null {
    if (!this.isSupported) {
      return null;
    }

    const memoryInfo = (performance as any).memory;

    const snapshot: MemorySnapshot = {
      timestamp: Date.now(),
      route,
      memory: {
        usedJSHeapSize: memoryInfo.usedJSHeapSize,
        totalJSHeapSize: memoryInfo.totalJSHeapSize,
        jsHeapSizeLimit: memoryInfo.jsHeapSizeLimit,
        usedPercent: (memoryInfo.usedJSHeapSize / memoryInfo.jsHeapSizeLimit) * 100
      },
      delta: null
    };

    if (this.lastSnapshot && !isInitial) {
      const absoluteDelta = snapshot.memory.usedJSHeapSize - this.lastSnapshot.memory.usedJSHeapSize;
      const percentDelta = (absoluteDelta / this.lastSnapshot.memory.usedJSHeapSize) * 100;

      snapshot.delta = {
        absolute: absoluteDelta,
        percent: percentDelta,
        fromRoute: this.lastSnapshot.route
      };

      const deltaMB = Math.abs(absoluteDelta) / (1024 * 1024);

      if (deltaMB > this.CRITICAL_THRESHOLD_MB) {
        snapshot.warning = `CRITICAL: Memory increased by ${deltaMB.toFixed(2)} MB`;
        console.error(`[MemoryTracker] ${snapshot.warning}`, {
          from: this.lastSnapshot.route,
          to: route,
          delta: this.formatBytes(absoluteDelta)
        });
      } else if (deltaMB > this.WARNING_THRESHOLD_MB) {
        snapshot.warning = `WARNING: Memory increased by ${deltaMB.toFixed(2)} MB`;
        console.warn(`[MemoryTracker] ${snapshot.warning}`, {
          from: this.lastSnapshot.route,
          to: route,
          delta: this.formatBytes(absoluteDelta)
        });
      }
    }

    this.snapshots.push(snapshot);
    if (this.snapshots.length > this.MAX_SNAPSHOTS) {
      this.snapshots.shift();
    }

    this.lastSnapshot = snapshot;

    console.log('[MemoryTracker] Snapshot taken:', {
      route,
      used: this.formatBytes(snapshot.memory.usedJSHeapSize),
      total: this.formatBytes(snapshot.memory.totalJSHeapSize),
      percent: snapshot.memory.usedPercent.toFixed(2) + '%',
      delta: snapshot.delta ? this.formatBytes(snapshot.delta.absolute) : 'N/A'
    });

    return snapshot;
  }

  forceGC(): void {
    if (typeof window !== 'undefined' && (window as any).gc) {
      console.log('[MemoryTracker] Forcing garbage collection...');
      (window as any).gc();
      setTimeout(() => {
        this.takeSnapshot('post-gc');
      }, 100);
    } else {
      console.warn(
        '[MemoryTracker] Manual GC not available. ' +
        'Start Chrome with: --js-flags="--expose-gc"'
      );
    }
  }

  getSnapshots(): MemorySnapshot[] {
    return [...this.snapshots];
  }

  getSnapshotsForRoute(route: string): MemorySnapshot[] {
    return this.snapshots.filter(s => s.route === route);
  }

  getStats(): MemoryStats {
    if (this.snapshots.length === 0) {
      return {
        snapshots: [],
        maxMemory: 0,
        maxMemoryRoute: '',
        totalLeaks: 0,
        averageDelta: 0,
        problematicRoutes: []
      };
    }

    const maxSnapshot = this.snapshots.reduce((max, snapshot) =>
      snapshot.memory.usedJSHeapSize > max.memory.usedJSHeapSize ? snapshot : max
    );

    const deltasWithValues = this.snapshots.filter(s => s.delta !== null);
    const averageDelta = deltasWithValues.length > 0
      ? deltasWithValues.reduce((sum, s) => sum + s.delta!.absolute, 0) / deltasWithValues.length
      : 0;

    const totalLeaks = this.snapshots.filter(s => s.warning?.includes('CRITICAL')).length;

    const routeWarnings = new Map<string, number>();
    this.snapshots.forEach(s => {
      if (s.warning) {
        routeWarnings.set(s.route, (routeWarnings.get(s.route) || 0) + 1);
      }
    });
    const problematicRoutes = Array.from(routeWarnings.entries())
      .filter(([_, count]) => count > 1)
      .map(([route, _]) => route);

    return {
      snapshots: this.snapshots,
      maxMemory: maxSnapshot.memory.usedJSHeapSize,
      maxMemoryRoute: maxSnapshot.route,
      totalLeaks,
      averageDelta,
      problematicRoutes
    };
  }

  detectLeaks(): { route: string; suspicion: 'high' | 'medium' | 'low'; evidence: string[] }[] {
    const routeMemory = new Map<string, number[]>();

    this.snapshots.forEach(snapshot => {
      if (!routeMemory.has(snapshot.route)) {
        routeMemory.set(snapshot.route, []);
      }
      routeMemory.get(snapshot.route)!.push(snapshot.memory.usedJSHeapSize);
    });

    const leakSuspects: { route: string; suspicion: 'high' | 'medium' | 'low'; evidence: string[] }[] = [];

    routeMemory.forEach((memories, route) => {
      if (memories.length < 2) return;

      const evidence: string[] = [];
      let suspicion: 'high' | 'medium' | 'low' = 'low';

      let increasingCount = 0;
      for (let i = 1; i < memories.length; i++) {
        if (memories[i] > memories[i - 1]) {
          increasingCount++;
        }
      }

      if (increasingCount === memories.length - 1) {
        suspicion = 'high';
        evidence.push('Memory increases on every visit');
      } else if (increasingCount > memories.length / 2) {
        suspicion = 'medium';
        evidence.push('Memory increases on most visits');
      }

      const totalIncrease = memories[memories.length - 1] - memories[0];
      const increasePercent = (totalIncrease / memories[0]) * 100;

      if (increasePercent > 50) {
        evidence.push(`Memory increased by ${increasePercent.toFixed(0)}% across visits`);
        suspicion = suspicion === 'high' ? 'high' : 'medium';
      }

      if (evidence.length > 0) {
        leakSuspects.push({ route, suspicion, evidence });
      }
    });

    return leakSuspects.sort((a, b) => {
      const order = { high: 3, medium: 2, low: 1 };
      return order[b.suspicion] - order[a.suspicion];
    });
  }

  clearSnapshots(): void {
    this.snapshots = [];
    this.lastSnapshot = null;
    console.log('[MemoryTracker] Snapshots cleared');
  }

  exportSnapshots(): string {
    return JSON.stringify(this.snapshots, null, 2);
  }

  isMemoryTrackingSupported(): boolean {
    return this.isSupported;
  }

  /**
   * Get a DOM path string for a provided element.
   * Safe to call during SSR — does not access global document without guards.
   * If no element is provided, returns 'unknown'.
   */
  private getElementPath(nativeEl?: any): string {
    const el: any = nativeEl ?? null;

    if (!el) {
      return 'unknown';
    }

    // If running in SSR without a document, provide a minimal fallback using tagName and id.
    if (typeof globalThis.document === 'undefined' && !el.ownerDocument) {
      let selector = el?.tagName ? String(el.tagName).toLowerCase() : 'unknown';
      if (el?.id) selector += `#${el.id}`;
      return selector;
    }

    const docBody = (el.ownerDocument || globalThis.document).body;
    const path: string[] = [];
    let element: any = el;

    while (element && element !== docBody) {
      let selector = (element.tagName || 'unknown').toLowerCase();
      if (element.id) {
        selector += `#${element.id}`;
      } else if (element.classList && element.classList.length) {
        const classes = Array.from(element.classList).join('.');
        if (classes) selector += `.${classes}`;
      }
      path.unshift(selector);
      element = element.parentElement;
    }

    return path.join(' > ');
  }

  private formatBytes(bytes: number): string {
    const absBytes = Math.abs(bytes);
    const sign = bytes < 0 ? '-' : '+';

    if (absBytes < 1024) {
      return `${sign}${absBytes} B`;
    } else if (absBytes < 1024 * 1024) {
      return `${sign}${(absBytes / 1024).toFixed(2)} KB`;
    } else {
      return `${sign}${(absBytes / (1024 * 1024)).toFixed(2)} MB`;
    }
  }

  getCurrentMemory() {
    if (!this.isSupported) {
      return null;
    }

    const memoryInfo = (performance as any).memory;
    return {
      used: this.formatBytes(memoryInfo.usedJSHeapSize),
      total: this.formatBytes(memoryInfo.totalJSHeapSize),
      limit: this.formatBytes(memoryInfo.jsHeapSizeLimit),
      percent: ((memoryInfo.usedJSHeapSize / memoryInfo.jsHeapSizeLimit) * 100).toFixed(2) + '%'
    };
  }
}

