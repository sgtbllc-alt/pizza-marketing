import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { InstallService } from './core/services/install.service';
import { AnalyticsService } from './core/services/analytics.service';
import { ConsentBanner } from './shared/consent-banner';
import { UpdateBanner } from './shared/update-banner';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, UpdateBanner, ConsentBanner],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  constructor() {
    // Catch the browser's one-time install offer as early as possible (used by the notification pop-up).
    inject(InstallService).listen();
    // Google Analytics: does nothing until a Measurement ID is set and the visitor accepts cookies.
    inject(AnalyticsService).start();
  }
}
