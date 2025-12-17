import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PerformanceService, WorkerResponse } from '@core/services/performance.service';

@Component({
  selector: 'app-performance',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container mx-auto px-4 py-8 max-w-5xl">
      <header class="mb-8">
        <h1 class="text-4xl font-outfit font-bold text-slate-900 mb-2">Performance Sandbox</h1>
        <p class="text-slate-500 text-lg">
          Benchmark CPU performance using Web Workers without blocking the main thread.
        </p>
      </header>
      
      <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
        <!-- Controls -->
        <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm h-fit">
          <h2 class="text-xl font-bold text-slate-800 mb-4">Prime Number Benchmark</h2>
          <p class="text-slate-500 mb-6 text-sm">
            This test calculates prime numbers up to a specified limit. 
            Because it uses a Web Worker, the UI will remain responsive during calculation.
          </p>

          <div class="mb-6">
            <label class="block text-sm font-medium text-slate-700 mb-2">Search Limit</label>
            <select 
              #limitSelect
              class="w-full rounded-lg border-slate-300 bg-slate-50 text-slate-700 focus:ring-teal-500 focus:border-teal-500"
              (change)="limit.set(+limitSelect.value)"
            >
              <option value="100000">100,000 (Fast)</option>
              <option value="350000" selected>350,000 (Medium)</option>
              <option value="1000000">1,000,000 (Heavy)</option>
              <option value="5000000">5,000,000 (Extreme)</option>
            </select>
          </div>

          <button 
            (click)="runBenchmark()"
            [disabled]="isRunning()"
            class="w-full py-3 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold shadow-lg shadow-teal-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
          >
            @if (isRunning()) {
              <svg class="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Running...
            } @else {
              <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              Start Benchmark
            }
          </button>
        </div>

        <!-- Results -->
        <div class="space-y-6">
          @if (result(); as res) {
             <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-lg ring-1 ring-teal-500/10">
               <div class="flex items-center gap-2 mb-4">
                 <div class="p-2 rounded-lg bg-teal-50 text-teal-600">
                   <svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                     <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                   </svg>
                 </div>
                 <h2 class="text-xl font-bold text-slate-800">Benchmark Complete</h2>
               </div>

               <div class="grid grid-cols-2 gap-4">
                 <div class="p-4 bg-slate-50 rounded-xl border border-slate-100">
                   <div class="text-slate-500 text-xs uppercase tracking-wider font-semibold mb-1">Time</div>
                   <div class="text-2xl font-mono font-bold text-slate-900">{{ res.executionTime?.toFixed(2) }}ms</div>
                 </div>
                 <div class="p-4 bg-slate-50 rounded-xl border border-slate-100">
                   <div class="text-slate-500 text-xs uppercase tracking-wider font-semibold mb-1">Primes</div>
                   <div class="text-2xl font-mono font-bold text-teal-600">{{ res.primeCount }}</div>
                 </div>
               </div>
             </div>
          }

          <!-- Explanation -->
          <div class="bg-blue-50 border border-blue-100 rounded-2xl p-6">
            <h3 class="font-bold text-blue-800 mb-2">Why Web Workers?</h3>
            <p class="text-blue-600 text-sm leading-relaxed">
              Heavy calculations on the main thread cause UI freezes (High INP). 
              By offloading to a worker, animations like the sidebar status and hover effects remain buttery smooth even during intense computation.
            </p>
          </div>
        </div>
      </div>
    </div>
  `
})
export class PerformanceComponent {
  private perfService = inject(PerformanceService);

  limit = signal(350000);
  isRunning = signal(false);
  result = signal<WorkerResponse | null>(null);

  runBenchmark() {
    this.isRunning.set(true);
    this.result.set(null);

    this.perfService.calculatePrimes(this.limit()).subscribe({
      next: (res) => {
        if (res.type === 'result') {
          this.result.set(res);
          this.isRunning.set(false);
        }
      },
      error: (err) => {
        console.error(err);
        this.isRunning.set(false);
      }
    });
  }
}