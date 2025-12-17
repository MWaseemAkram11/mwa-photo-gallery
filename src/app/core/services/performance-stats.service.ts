import { Injectable, NgZone, signal } from '@angular/core';

export interface SystemStats {
    memory: string;
    lcp: string;
    cls: string;
    inp: string;
}

@Injectable({
    providedIn: 'root'
})
export class PerformanceStatsService {
    stats = signal<SystemStats>({
        memory: '---',
        lcp: '---',
        cls: '0',
        inp: '---'
    });

    constructor(private ngZone: NgZone) {
        if (typeof window !== 'undefined') {
            this.initObservers();
        }
    }

    private initObservers() {
        this.ngZone.runOutsideAngular(() => {
            // 1. Memory Observer (Interval)
            setInterval(() => {
                this.updateMemory();
            }, 2000);

            // 2. Web Vitals Observers
            this.observeLCP();
            this.observeCLS();
            this.observeINP();
        });
    }

    private updateMemory() {
        const perf = window.performance as any;
        if (perf && perf.memory) {
            const used = perf.memory.usedJSHeapSize / (1024 * 1024);
            this.ngZone.run(() => {
                this.stats.update(s => ({ ...s, memory: `${used.toFixed(1)} MB` }));
            });
        }
    }

    private observeLCP() {
        try {
            new PerformanceObserver((entryList) => {
                const entries = entryList.getEntries();
                const lastEntry = entries[entries.length - 1];
                this.ngZone.run(() => {
                    this.stats.update(s => ({ ...s, lcp: `${(lastEntry.startTime / 1000).toFixed(2)}s` }));
                });
            }).observe({ type: 'largest-contentful-paint', buffered: true });
        } catch (e) {
            // Observer not supported
        }
    }

    private observeCLS() {
        try {
            let clsValue = 0;
            new PerformanceObserver((entryList) => {
                for (const entry of entryList.getEntries()) {
                    if (!(entry as any).hadRecentInput) {
                        clsValue += (entry as any).value;
                    }
                }
                this.ngZone.run(() => {
                    this.stats.update(s => ({ ...s, cls: clsValue.toFixed(3) }));
                });
            }).observe({ type: 'layout-shift', buffered: true });
        } catch (e) { }
    }

    private observeINP() {
        // Basic interaction tracking approximation for demo
        // Real INP is complex, we will just track long tasks or input delay if possible
        // For this UI demo, we'll assume "Good" (<200ms) or track specific interactions
        try {
            new PerformanceObserver((entryList) => {
                const entries = entryList.getEntries();
                const maxDuration = Math.max(...entries.map(e => e.duration));
                this.ngZone.run(() => {
                    this.stats.update(s => ({ ...s, inp: `${maxDuration.toFixed(0)}ms` }));
                });
            }).observe({ type: 'event', buffered: true }); // 'event' or 'first-input'
        } catch (e) { }
    }
}
