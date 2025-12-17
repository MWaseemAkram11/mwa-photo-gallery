import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Observable, Subject } from 'rxjs';

export interface WorkerResponse {
  type: 'result' | 'progress' | 'error';
  primes?: number[];
  executionTime?: number;
  cpuUtilization?: number;
  operationsPerSecond?: number;
  primeCount?: number;
  progress?: number;
  error?: string;
}

@Injectable({
  providedIn: 'root'
})
export class PerformanceService {
  private worker: Worker | null = null;
  private workerSubject = new Subject<WorkerResponse>();

  constructor(@Inject(PLATFORM_ID) private platformId: Object) { }

  /**
   * Calculate primes using a Web Worker (Browser only)
   * or fall back to main thread (Server) if absolutely necessary,
   * though typically we just return empty/mock on server for this client-heavy benchmark.
   */
  calculatePrimes(limit: number = 350000): Observable<WorkerResponse> {
    if (isPlatformBrowser(this.platformId)) {
      this.initWorker();

      // Reset subject for new run
      this.workerSubject = new Subject<WorkerResponse>();

      this.worker?.postMessage({
        type: 'calculate',
        limit
      });

      return this.workerSubject.asObservable();
    } else {
      // Server-side fallback (mock response to avoid error)
      return new Observable(observer => {
        observer.next({
          type: 'error',
          error: 'Benchmarks are only available in the browser'
        });
        observer.complete();
      });
    }
  }

  private initWorker() {
    if (this.worker) {
      this.worker.terminate();
    }

    // Initialize worker
    // Note: The path must match the worker file location relative to build output
    // Angular 18+ usually handles 'new Worker(new URL(...))' automatically
    this.worker = new Worker(new URL('../../workers/prime-calculator.worker', import.meta.url));

    this.worker.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
      this.workerSubject.next(data);
      if (data.type === 'result' || data.type === 'error') {
        // We do not complete immediately in case of progress, but result is final
        this.workerSubject.complete();
        this.terminateWorker(); // Cleanup after finish
      }
    };

    this.worker.onerror = (error) => {
      this.workerSubject.error(error);
      this.terminateWorker();
    };
  }

  terminateWorker(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
  }
}