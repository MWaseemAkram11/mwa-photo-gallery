import { Component, inject, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MemoryTrackerService, MemoryStats } from '@core/services/memory-tracker.service';

@Component({
  selector: 'app-debug',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container mx-auto px-4 py-8 max-w-6xl font-inter">
       <header class="mb-8 flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div>
          <h1 class="text-3xl font-outfit font-bold text-slate-900 mb-1">Heap Monitor</h1>
          <p class="text-slate-500 text-sm">
            Live memory tracking and leak detection.
          </p>
        </div>
        <div class="flex gap-3">
           <button 
              (click)="refreshStats()"
              class="px-4 py-2 bg-slate-50 border border-slate-200 shadow-sm rounded-lg text-slate-600 hover:text-emerald-600 font-medium transition-colors text-sm flex items-center gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </button>
            <button (click)="requestGC()" class="px-4 py-2 bg-emerald-600 text-white shadow-lg shadow-emerald-500/20 rounded-lg text-sm font-bold hover:bg-emerald-700 transition-colors">
              Request GC
            </button>
        </div>
      </header>

      @if (stats) {
        <div class="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
           <!-- Chart Section (Spans 3 cols) -->
           <div class="lg:col-span-3 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <div class="flex justify-between items-center mb-6">
                <h2 class="font-bold text-slate-800">Heap Utilization History</h2>
                <div class="flex gap-2 text-xs">
                   <span class="flex items-center gap-1 text-slate-500"><span class="w-2 h-2 rounded-full bg-emerald-500"></span> Used</span>
                   <span class="flex items-center gap-1 text-slate-500"><span class="w-2 h-2 rounded-full bg-slate-200"></span> Total</span>
                </div>
              </div>

              <!-- CSS/SVG Chart -->
              <div class="h-64 w-full flex items-end gap-2 border-b border-slate-100 pb-2 relative">
                 <!-- Y-Axis Lines (Background) -->
                 <div class="absolute inset-0 flex flex-col justify-between text-[10px] text-slate-300 pointer-events-none z-0">
                    <div class="border-t border-dashed border-slate-100 w-full pt-1">50MB</div>
                    <div class="border-t border-dashed border-slate-100 w-full pt-1">25MB</div>
                    <div class="border-t border-dashed border-slate-100 w-full pt-1">0MB</div>
                 </div>

                 <!-- Bars -->
                 @for (snap of stats.snapshots.slice(-20); track snap.timestamp) {
                   <div class="relative flex-1 flex flex-col justify-end group z-10 h-full">
                      <!-- Tooltip -->
                      <div class="opacity-0 group-hover:opacity-100 absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] py-1 px-2 rounded whitespace-nowrap z-50 pointer-events-none transition-opacity">
                         {{ (snap.memory.usedJSHeapSize / 1024 / 1024).toFixed(1) }} MB
                         <div class="text-slate-400">{{ snap.route }}</div>
                      </div>
                      
                      <!-- Bar -->
                      <div 
                        class="bg-emerald-500/80 hover:bg-emerald-500 rounded-t w-full transition-all duration-300 min-w-[4px]"
                        [style.height.%]="(snap.memory.usedJSHeapSize / stats.maxMemory) * 80 + 10"  
                      ></div>
                   </div>
                 }
              </div>
              <div class="mt-2 text-center text-xs text-slate-400">Time (Session events) &rarr;</div>
           </div>

           <!-- Metrics Sidebar -->
           <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col gap-6">
              
              <div>
                <div class="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Current Usage</div>
                <div class="text-4xl font-outfit font-bold text-slate-900">
                  {{ (stats.snapshots[stats.snapshots.length - 1].memory.usedJSHeapSize / 1024 / 1024).toFixed(1) }}
                  <span class="text-sm font-sans font-medium text-slate-400">MB</span>
                </div>
                <div class="h-2 w-full bg-slate-100 rounded-full mt-2 overflow-hidden">
                   <div class="h-full bg-emerald-500 rounded-full" [style.width.%]="stats.snapshots[stats.snapshots.length - 1].memory.usedPercent"></div>
                </div>
              </div>

               <div>
                <div class="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Leak Probability</div>
                <div class="flex items-center gap-2">
                  @if (stats.totalLeaks > 0) {
                     <span class="w-3 h-3 rounded-full bg-red-500 animate-pulse"></span>
                     <span class="font-bold text-red-600">High ({{ stats.totalLeaks }})</span>
                  } @else {
                     <span class="w-3 h-3 rounded-full bg-emerald-500"></span>
                     <span class="font-bold text-emerald-600">Low</span>
                  }
                </div>
                <p class="text-xs text-slate-400 mt-1">
                  Analysis based on route navigation delta.
                </p>
              </div>

              <div class="mt-auto">
                 <div class="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Bundle Size (Est.)</div>
                 <div class="font-mono font-bold text-slate-700">1.2 MB</div>
              </div>

           </div>
        </div>

        <!-- Detailed Log Table -->
        <div class="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
           <div class="p-4 bg-slate-50 border-b border-slate-200 flex justify-between">
              <h3 class="font-bold text-slate-700 text-sm">Snapshot Log</h3>
              <span class="text-xs text-slate-500 font-mono">{{ stats.snapshots.length }} entries</span>
           </div>
           
           <div class="overflow-x-auto max-h-[400px]">
             <table class="w-full text-left text-sm text-slate-600">
               <thead class="bg-slate-50 sticky top-0 z-10 text-slate-500 uppercase font-medium text-[10px] tracking-wider">
                 <tr>
                   <th class="px-6 py-3 border-b border-slate-200">Timestamp</th>
                   <th class="px-6 py-3 border-b border-slate-200">Route Context</th>
                   <th class="px-6 py-3 border-b border-slate-200">Usage</th>
                   <th class="px-6 py-3 border-b border-slate-200">Delta</th>
                   <th class="px-6 py-3 border-b border-slate-200">Status</th>
                 </tr>
               </thead>
               <tbody class="divide-y divide-slate-100">
                 @for (snap of stats.snapshots.slice().reverse(); track snap.timestamp) {
                   <tr class="hover:bg-slate-50/50 transition-colors">
                     <td class="px-6 py-3 font-mono text-slate-400 text-xs">{{ snap.timestamp | date:'HH:mm:ss' }}</td>
                     <td class="px-6 py-3 font-medium text-slate-900">{{ snap.route }}</td>
                     <td class="px-6 py-3">{{ (snap.memory.usedJSHeapSize / 1024 / 1024).toFixed(2) }} MB</td>
                     <td class="px-6 py-3 font-mono text-xs">
                       @if (snap.delta) {
                         <span [class.text-red-500]="snap.delta.absolute > 5000000" [class.text-emerald-600]="snap.delta.absolute <= 0">
                           {{ snap.delta.absolute > 0 ? '+' : '' }}{{ (snap.delta.absolute / 1024).toFixed(0) }} KB
                         </span>
                       } @else {
                         <span class="text-slate-300">-</span>
                       }
                     </td>
                     <td class="px-6 py-3">
                       <span class="w-2 h-2 rounded-full inline-block mr-2" 
                        [class.bg-red-500]="snap.warning"
                        [class.bg-emerald-500]="!snap.warning">
                       </span>
                     </td>
                   </tr>
                 }
               </tbody>
             </table>
           </div>
        </div>

      } @else {
         <div class="p-20 text-center border-2 border-dashed border-slate-200 rounded-2xl">
           <div class="animate-spin w-8 h-8 border-4 border-slate-200 border-t-emerald-500 rounded-full mx-auto mb-4"></div>
           <p class="text-slate-400 font-medium">Initializing Memory Analysis...</p>
         </div>
      }
    </div>
  `
})
export class DebugComponent {
  private memoryTracker = inject(MemoryTrackerService);
  stats: MemoryStats | null = null;

  constructor() {
    this.refreshStats();
  }

  refreshStats() {
    this.stats = this.memoryTracker.getStats();
  }

  requestGC() {
    // In a real environment, we cannot force GC from JS.
    // However, in Chrome DevTools using --js-flags="--expose-gc", window.gc() might work.
    // For this demo, we'll simulate a cleanup action.
    if ((window as any).gc) {
      try {
        (window as any).gc();
        alert('Garbage Collection requested (via window.gc)');
      } catch (e) { console.error(e); }
    } else {
      // Simulate visual outcome
      alert('Garbage Collection is managed by the browser. \n\nTip: In DevTools > Memory, click the Trash icon to force GC manually.');
    }
    this.refreshStats();
  }
}