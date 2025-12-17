import { Component, inject } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { PerformanceStatsService } from './core/services/performance-stats.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.component.html',
  styles: []
})
export class AppComponent {
  title = 'photo-gallery-ssr';

  // Inject the Performance Stats Service
  private statsService = inject(PerformanceStatsService);

  // Expose the signal to the template
  stats = this.statsService.stats;
}