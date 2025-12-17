import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PhotoService } from '@core/services/photo.service';
import { ClusteringService } from '@core/services/clustering.service';

@Component({
  selector: 'app-clusters',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container mx-auto px-4 py-8">
      <!-- CHANGED: Heading color Slate-900 -->
      <h1 class="text-4xl font-outfit font-bold text-slate-900 mb-8 tracking-tight">Cluster Analysis</h1>
      
      @if (stats) {
        <!-- Stats Cards (Light Theme) -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          @for (cluster of ['A', 'B', 'C', 'D']; track cluster) {
            <!-- CHANGED: bg-white, border-slate-200, shadow -->
            <div class="bg-white border border-slate-200 rounded-2xl p-6 relative overflow-hidden group hover:shadow-lg transition-all">
              <div class="absolute -right-4 -top-4 text-9xl font-bold text-slate-50 group-hover:text-slate-100 transition-colors select-none">
                {{ cluster }}
              </div>
              
              <h2 class="text-lg font-medium text-slate-500 mb-1">Cluster {{ cluster }}</h2>
              <div class="flex items-baseline gap-2 mb-4">
                <span class="text-4xl font-bold text-slate-800">{{ stats[cluster].count }}</span>
                <span class="text-sm text-slate-400">items</span>
              </div>
              
              <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-50 border border-slate-100 text-xs text-slate-600">
                <span>Avg Score:</span>
                <span class="font-mono font-bold text-teal-600">{{ stats[cluster].avgScore.toFixed(1) }}</span>
              </div>
            </div>
          }
        </div>
        
        <!-- Cluster Breakdown -->
        <div class="space-y-12">
          @for (cluster of ['A', 'B', 'C', 'D']; track cluster) {
            <section>
              <div class="flex items-end gap-4 mb-6 border-b border-slate-200 pb-2">
                <h3 class="text-2xl font-bold text-slate-800">Cluster {{ cluster }}</h3>
                <span class="text-slate-400 pb-1">Sample items</span>
              </div>
              
              <div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                @for (photo of stats[cluster].photos.slice(0, 6); track photo.id) {
                  <!-- CHANGED: bg-slate-100 for skeleton -->
                  <div class="group relative rounded-xl overflow-hidden aspect-square bg-slate-100">
                    <img 
                      [src]="photo.thumbnailUrl" 
                      [alt]="photo.title" 
                      class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                    >
                    <div class="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-slate-900/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                      <p class="text-xs text-white line-clamp-2">{{ photo.title }}</p>
                    </div>
                  </div>
                }
              </div>
            </section>
          }
        </div>
      }
    </div>
  `
})
export class ClustersComponent implements OnInit {
  private photoService = inject(PhotoService);
  private clusteringService = inject(ClusteringService);

  stats: any = null;

  ngOnInit() {
    this.photoService.getPhotos().subscribe(photos => {
      const clustered = this.clusteringService.clusterPhotos(photos);
      this.stats = this.clusteringService.getClusterStats(clustered);
    });
  }
}