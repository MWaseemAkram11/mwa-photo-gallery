import { Component, inject, signal } from '@angular/core';
import { CommonModule, NgOptimizedImage, provideImgixLoader } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PhotoService } from '../../core/services/photo.service';
import { catchError, map } from 'rxjs/operators';
import { of } from 'rxjs';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, NgOptimizedImage],
  providers: [],
  template: `
    <div class="flex flex-col lg:flex-row h-full">
      
      <!-- Filters Sidebar (Light Theme) -->
      <aside class="w-full lg:w-64 flex-shrink-0 p-6 lg:p-8 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 z-20">
        <h2 class="text-xl font-outfit font-bold text-slate-800 mb-6 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 text-teal-600" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M3 3a1 1 0 011-1h12a1 1 0 011 1v3a1 1 0 01-.293.707L12 11.414V15a1 1 0 01-.293.707l-2 2A1 1 0 018 17v-5.586L3.293 6.707A1 1 0 013 6V3z" clip-rule="evenodd" />
          </svg>
          Filters
        </h2>

        <!-- Filter Groups -->
        <div class="space-y-6">
          <div>
            <h3 class="text-xs font-bold text-slate-400 mb-3 uppercase tracking-wider">Category</h3>
            <div class="space-y-3">
              <label class="flex items-center gap-3 cursor-pointer group">
                <div class="relative flex items-center">
                  <input type="checkbox" class="peer h-4 w-4 cursor-pointer appearance-none rounded border border-slate-300 bg-white transition-all checked:border-emerald-500 checked:bg-emerald-500 hover:border-emerald-400 focus:ring-2 focus:ring-emerald-500/20" checked />
                  <span class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 peer-checked:opacity-100 pointer-events-none">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                      <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                    </svg>
                  </span>
                </div>
                <span class="text-slate-600 group-hover:text-emerald-700 transition-colors text-sm font-medium">Abstract</span>
              </label>
              
              <label class="flex items-center gap-3 cursor-pointer group">
                <div class="relative flex items-center">
                  <input type="checkbox" class="peer h-4 w-4 cursor-pointer appearance-none rounded border border-slate-300 bg-white transition-all checked:border-emerald-500 checked:bg-emerald-500 hover:border-emerald-400 focus:ring-2 focus:ring-emerald-500/20" />
                   <span class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 peer-checked:opacity-100 pointer-events-none">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                      <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                    </svg>
                  </span>
                </div>
                <span class="text-slate-600 group-hover:text-emerald-700 transition-colors text-sm font-medium">Landscape</span>
              </label>

               <label class="flex items-center gap-3 cursor-pointer group">
                <div class="relative flex items-center">
                  <input type="checkbox" class="peer h-4 w-4 cursor-pointer appearance-none rounded border border-slate-300 bg-white transition-all checked:border-emerald-500 checked:bg-emerald-500 hover:border-emerald-400 focus:ring-2 focus:ring-emerald-500/20" />
                   <span class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 peer-checked:opacity-100 pointer-events-none">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                      <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                    </svg>
                  </span>
                </div>
                <span class="text-slate-600 group-hover:text-emerald-700 transition-colors text-sm font-medium">Portrait (New)</span>
              </label>
            </div>
          </div>

          <div>
             <h3 class="text-xs font-bold text-slate-400 mb-3 uppercase tracking-wider">Orientation</h3>
             <div class="flex gap-2">
               <!-- Landscape Button -->
               <button 
                 (click)="setOrientation('landscape')"
                 [class.bg-teal-600]="orientation() === 'landscape'"
                 [class.text-white]="orientation() === 'landscape'"
                 [class.bg-slate-100]="orientation() !== 'landscape'"
                 [class.text-slate-600]="orientation() !== 'landscape'"
                 class="p-2 rounded hover:bg-slate-200 transition-colors"
                 title="Landscape"
               >
                 <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                   <rect x="4" y="6" width="16" height="12" rx="2" stroke-width="2" />
                 </svg>
               </button>
               
               <!-- Portrait Button -->
               <button 
                 (click)="setOrientation('portrait')"
                 [class.bg-teal-600]="orientation() === 'portrait'"
                 [class.text-white]="orientation() === 'portrait'"
                 [class.bg-slate-100]="orientation() !== 'portrait'"
                 [class.text-slate-600]="orientation() !== 'portrait'"
                 class="p-2 rounded hover:bg-slate-200 transition-colors"
                 title="Portrait"
               >
                 <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <rect x="6" y="4" width="12" height="16" rx="2" stroke-width="2" />
                 </svg>
               </button>

                <!-- Square/Reset Button -->
               <button 
                 (click)="setOrientation('square')"
                 [class.bg-teal-600]="orientation() === 'square'"
                 [class.text-white]="orientation() === 'square'"
                 [class.bg-slate-100]="orientation() !== 'square'"
                 [class.text-slate-600]="orientation() !== 'square'"
                 class="p-2 rounded hover:bg-slate-200 transition-colors"
                 title="Square"
               >
                 <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <rect x="5" y="5" width="14" height="14" rx="2" stroke-width="2" />
                 </svg>
               </button>
             </div>
          </div>
        </div>
      </aside>

      <!-- Main Gallery Area -->
      <div class="flex-1 p-6 lg:p-8 overflow-hidden h-full overflow-y-auto">
        <header class="mb-8 flex flex-col sm:flex-row justify-between items-end gap-4">
          <div>
            <h1 class="text-4xl font-outfit font-bold text-slate-900 mb-2 tracking-tight">Gallery</h1>
            <p class="text-slate-500">Curated collection of {{ (photos$ | async)?.length || 0 }} moments</p>
          </div>
          
          <div class="flex items-center gap-4">
             <!-- Limit Toggle -->
             <div class="hidden sm:flex bg-white rounded-lg p-1 border border-slate-200 shadow-sm">
                <button 
                  (click)="setLimit(10)"
                  [class.bg-slate-100]="limit() === 10"
                  [class.text-slate-800]="limit() === 10"
                  [class.text-slate-500]="limit() !== 10"
                  class="px-2 py-1 rounded transition-colors text-xs font-medium"
                >10</button>
                 <button 
                  (click)="setLimit(30)"
                  [class.bg-slate-100]="limit() === 30"
                  [class.text-slate-800]="limit() === 30"
                  [class.text-slate-500]="limit() !== 30"
                  class="px-2 py-1 rounded transition-colors text-xs font-medium"
                >30</button>
                 <button 
                  (click)="setLimit(50)"
                  [class.bg-slate-100]="limit() === 50"
                  [class.text-slate-800]="limit() === 50"
                  [class.text-slate-500]="limit() !== 50"
                  class="px-2 py-1 rounded transition-colors text-xs font-medium"
                >50</button>
                <button 
                  (click)="setLimit(100)"
                  [class.bg-slate-100]="limit() === 100"
                  [class.text-slate-800]="limit() === 100"
                  [class.text-slate-500]="limit() !== 100"
                  class="px-2 py-1 rounded transition-colors text-xs font-medium"
                >All</button>
             </div>

            <!-- View Toggle -->
            <div class="hidden sm:flex bg-white rounded-lg p-1 border border-slate-200 shadow-sm">
              <button 
                (click)="viewMode.set('grid')"
                [class.bg-teal-50]="viewMode() === 'grid'"
                [class.text-teal-700]="viewMode() === 'grid'"
                [class.text-slate-500]="viewMode() !== 'grid'"
                class="px-3 py-1 rounded transition-colors text-sm font-medium"
              >
                Grid
              </button>
              <button 
                (click)="viewMode.set('list')"
                [class.bg-teal-50]="viewMode() === 'list'"
                [class.text-teal-700]="viewMode() === 'list'"
                [class.text-slate-500]="viewMode() !== 'list'"
                class="px-3 py-1 rounded transition-colors text-sm font-medium"
              >
                List
              </button>
            </div>
          </div>
        </header>

        @if (photos$ | async; as photos) {
          @if (photos.length > 0) {
            
            <!-- Grid View -->
            @if (viewMode() === 'grid') {
              <div class="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-6 space-y-6 pb-20">
                @for (photo of photos.slice(0, limit()); track photo.id) {
                  <a
                    [routerLink]="['/details', photo.id]"
                    class="group block break-inside-avoid relative rounded-2xl overflow-hidden bg-white shadow-sm ring-1 ring-slate-900/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-teal-500/10"
                  >
                    <!-- Image with Dynamic Aspect Ratio based on Orientation -->
                    <div 
                      class="relative w-full overflow-hidden bg-slate-100"
                      [ngClass]="{
                        'aspect-[4/3]': orientation() === 'landscape',
                        'aspect-[3/4]': orientation() === 'portrait',
                        'aspect-square': orientation() === 'square'
                      }"
                    >
                       <!-- Skeleton Placeholder -->
                      <div class="absolute inset-0 bg-slate-200 animate-pulse z-0"></div>
                      
                      <img
                        [ngSrc]="getImageUrl(photo.id)"
                        [alt]="photo.title"
                        width="600"
                        height="600"
                        priority
                        class="relative z-10 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      >
                    </div>

                    <!-- Content -->
                    <div class="p-4">
                      <div class="flex items-center gap-2 mb-2">
                         <span class="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 text-[10px] font-bold uppercase tracking-wider">
                           Category
                         </span>
                      </div>
                      <h3 class="text-slate-800 font-semibold text-sm line-clamp-2 leading-snug mb-2 group-hover:text-teal-700 transition-colors">
                        {{ photo.title }}
                      </h3>
                      <div class="flex items-center gap-2 text-xs text-slate-400">
                        <svg xmlns="http://www.w3.org/2000/svg" class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>2 hrs ago</span>
                      </div>
                    </div>
                  </a>
                }
              </div>
            } @else {
              <!-- List View -->
               <div class="flex flex-col gap-4 pb-20 max-w-4xl mx-auto">
                @for (photo of photos.slice(0, limit()); track photo.id) {
                   <a
                    [routerLink]="['/details', photo.id]"
                    class="flex gap-6 p-4 bg-white rounded-xl shadow-sm ring-1 ring-slate-900/5 hover:shadow-md transition-all group"
                  >
                    <!-- Small Thumbnail -->
                    <div class="w-32 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-slate-100">
                      <img 
                        [ngSrc]="getImageUrl(photo.id)" 
                        [alt]="photo.title"
                        width="128"
                        height="96"
                        class="w-full h-full object-cover"
                      >
                    </div>
                    
                    <div class="flex-1 flex flex-col justify-center">
                       <h3 class="text-slate-900 font-semibold text-lg mb-2 group-hover:text-teal-600 transition-colors">
                        {{ photo.title }}
                       </h3>
                       <p class="text-sm text-slate-500 line-clamp-1">
                         Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore.
                       </p>
                       <div class="mt-2 flex items-center gap-4 text-xs text-slate-400">
                          <span class="flex items-center gap-1">
                            <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                            Photo ID: {{photo.id}}
                          </span>
                       </div>
                    </div>
                  </a>
                }
               </div>
            }

          } @else {
             <!-- Empty State -->
             <div class="flex flex-col items-center justify-center py-20 text-slate-400">
               <svg xmlns="http://www.w3.org/2000/svg" class="w-16 h-16 mb-4 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
               </svg>
               <p>No photos found.</p>
             </div>
          }
        } @else {
          <!-- Skeleton Grid -->
          <div class="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-6 space-y-6">
            @for (item of [1,2,3,4,5,6,7,8]; track item) {
              <div class="break-inside-avoid relative rounded-2xl overflow-hidden bg-white p-4 shadow-sm ring-1 ring-slate-900/5">
                 <div class="w-full aspect-[4/3] bg-slate-200 rounded-xl animate-pulse mb-4"></div>
                 <div class="h-4 bg-slate-200 rounded w-3/4 animate-pulse mb-2"></div>
                 <div class="h-3 bg-slate-100 rounded w-1/2 animate-pulse"></div>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      height: 100%;
    }
  `]
})
export class HomeComponent {
  private photoService = inject(PhotoService);

  viewMode = signal<'grid' | 'list'>('grid');
  orientation = signal<'landscape' | 'portrait' | 'square'>('landscape');
  limit = signal<number>(50);

  photos$ = this.photoService.getPhotos().pipe(
    catchError(() => of([]))
  );

  setOrientation(mode: 'landscape' | 'portrait' | 'square') {
    this.orientation.set(mode);
  }

  setLimit(n: number) {
    this.limit.set(n);
  }

  getImageUrl(id: number): string {
    const o = this.orientation();
    // Adjust dimensions based on orientation to change aspect ratio from source
    // Landscape: 1200x800
    // Portrait: 800x1200
    // Square: 800x800
    if (o === 'portrait') return `https://picsum.photos/id/${id}/800/1200`;
    if (o === 'square') return `https://picsum.photos/id/${id}/800/800`;
    return `https://picsum.photos/id/${id}/1200/800`;
  }
}
