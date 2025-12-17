import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PhotoService } from '@core/services/photo.service';
import { switchMap } from 'rxjs/operators';

@Component({
  selector: 'app-details',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="container mx-auto px-4 py-8">
      @if (photo$ | async; as photo) {
        <div class="max-w-4xl mx-auto">
          <!-- CHANGED: Link color to Slate-500 -> Teal-600 hover -->
          <a routerLink="/" class="inline-flex items-center gap-2 text-slate-500 hover:text-teal-600 font-medium mb-8 transition-colors group">
            <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 transition-transform group-hover:-translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Gallery
          </a>
          
          <!-- CHANGED: Card bg to White, Border to Slate-200 -->
          <div class="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xl">
            <div class="relative aspect-video w-full bg-slate-100">
               <img 
                [src]="photo.url"
                [alt]="photo.title"
                class="w-full h-full object-contain"
              />
            </div>
            
            <div class="p-8">
              <!-- CHANGED: Typography -> Slate-900 -->
              <h1 class="text-3xl md:text-4xl font-outfit font-bold text-slate-900 mb-4 leading-tight">{{ photo.title }}</h1>
              
              <div class="flex flex-wrap gap-4 mb-8">
                <!-- CHANGED: Badges -> Slate-50 bg, Slate-700 text -->
                <div class="px-4 py-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center gap-3">
                  <div class="p-2 rounded bg-purple-100 text-purple-600">
                    <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div>
                    <div class="text-xs text-slate-500 uppercase tracking-wider">Photo ID</div>
                    <div class="text-slate-900 font-mono font-bold">#{{ photo.id }}</div>
                  </div>
                </div>

                <div class="px-4 py-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center gap-3">
                  <div class="p-2 rounded bg-pink-100 text-pink-600">
                    <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                    </svg>
                  </div>
                  <div>
                    <div class="text-xs text-slate-500 uppercase tracking-wider">Album ID</div>
                    <div class="text-slate-900 font-mono font-bold">#{{ photo.albumId }}</div>
                  </div>
                </div>
              </div>

              <div class="h-px w-full bg-slate-100"></div>
            </div>
          </div>
        </div>
      } @else {
        <!-- Skeleton Loading State -->
        <div class="max-w-4xl mx-auto animate-pulse">
          <div class="h-6 w-32 bg-slate-200 rounded mb-8"></div>
          
          <div class="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xl">
             <div class="aspect-video w-full bg-slate-100"></div>
             <div class="p-8">
               <div class="h-10 w-3/4 bg-slate-200 rounded mb-4"></div>
               <div class="flex gap-4 mb-8">
                 <div class="h-12 w-32 bg-slate-100 rounded-lg"></div>
                 <div class="h-12 w-32 bg-slate-100 rounded-lg"></div>
               </div>
               <div class="h-px w-full bg-slate-100"></div>
             </div>
          </div>
        </div>
      }
    </div>
  `
})
export class DetailsComponent {
  private route = inject(ActivatedRoute);
  private photoService = inject(PhotoService);

  photo$ = this.route.params.pipe(
    switchMap(params => this.photoService.getPhotoById(+params['id']))
  );
}