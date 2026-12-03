import { Component, computed, inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';

import { AnalyticsService } from '../core/services/analytics.service';

/** Asks once whether we may use Google Analytics cookies. Nothing is loaded until the visitor taps Accept. */
@Component({
  selector: 'app-consent-banner',
  imports: [RouterLink],
  template: `
    @if (show()) {
      <div class="consent-bar" role="region" aria-label="Cookie choice" data-testid="consent-banner">
        <p>
          We use Google Analytics cookies to see how people use this site, so we can improve it.
          <a routerLink="/privacy">Privacy Policy</a>
        </p>
        <div class="actions">
          <button type="button" class="decline" data-testid="consent-decline" (click)="choose('denied')">No thanks</button>
          <button type="button" class="accept" data-testid="consent-accept" (click)="choose('granted')">Accept</button>
        </div>
      </div>
    }
  `,
  styles: `
    .consent-bar {
      position: fixed;
      z-index: 890;
      left: 50%;
      bottom: max(12px, env(safe-area-inset-bottom));
      transform: translateX(-50%);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px 16px;
      width: min(100% - 24px, 720px);
      padding: 12px 14px 12px 16px;
      border-radius: 12px;
      background: #004438;
      color: #fff;
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.3);
      font-size: 0.92rem;
      line-height: 1.4;
    }
    p { flex: 1 1 260px; margin: 0; }
    a { color: #f5d93f; font-weight: 700; }
    .actions { display: flex; gap: 8px; margin-left: auto; }
    button {
      padding: 8px 14px;
      border-radius: 8px;
      font: inherit;
      font-weight: 850;
      cursor: pointer;
    }
    .accept { border: 0; background: #f5d93f; color: #004438; }
    .decline { border: 1px solid rgba(255, 255, 255, 0.6); background: transparent; color: #fff; }
  `,
})
export class ConsentBanner {
  private readonly analytics = inject(AnalyticsService);
  private readonly path = toSignal(
    inject(Router).events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: '' },
  );

  protected readonly show = computed(
    () => this.analytics.available && this.analytics.consent() === null && !this.path().startsWith('/admin'),
  );

  protected choose(choice: 'granted' | 'denied'): void {
    this.analytics.setConsent(choice);
  }
}
