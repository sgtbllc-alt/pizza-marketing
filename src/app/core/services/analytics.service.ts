import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

import { STORE } from '../data/store.data';

export type AnalyticsConsent = 'granted' | 'denied';

/** The visitor's cookie choice, kept on their device. */
export const ANALYTICS_CONSENT_KEY = 'mmk_analytics_consent';
/** Set this in a browser's storage to send analytics from a test address (localhost) too. */
export const ANALYTICS_DEBUG_KEY = 'mmk_analytics_debug';

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

/**
 * Google Analytics, loaded only after the visitor accepts cookies (see ConsentBanner).
 *
 * Page views (including page changes inside the app), outbound clicks and scrolling are counted by
 * Google's own enhanced measurement, switched on in the Google Analytics property. This adds named
 * events for Order and Call taps and signups. Never sends names or phone numbers, and is not loaded
 * when the visit starts on an admin page. Stays off while STORE.gaMeasurementId is empty.
 */
@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly measurementId: string = STORE.gaMeasurementId;
  private started = false;
  private loaded = false;

  /** null until the visitor picks; the banner shows while it is null. */
  readonly consent = signal<AnalyticsConsent | null>(null);

  /** True when analytics can run here at all (an ID is set and this is the real site or debug mode). */
  get available(): boolean {
    if (!this.isBrowser || !this.measurementId) return false;
    const host = this.document.location.hostname;
    return host === new URL(STORE.siteUrl).hostname || localStorage.getItem(ANALYTICS_DEBUG_KEY) === 'true';
  }

  /** Called once when the app starts. */
  start(): void {
    if (this.started || !this.available) return;
    this.started = true;

    const saved = localStorage.getItem(ANALYTICS_CONSENT_KEY);
    this.consent.set(saved === 'granted' || saved === 'denied' ? saved : null);
    if (this.consent() === 'granted' && !this.isAdminPage()) this.load();

    // A visit that started on an admin page loads analytics once it reaches a customer page.
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(() => {
        if (this.consent() === 'granted' && !this.isAdminPage()) this.load();
      });
    this.document.addEventListener('click', (event) => this.trackLinkTap(event), { capture: true });
  }

  setConsent(choice: AnalyticsConsent): void {
    if (!this.isBrowser) return;
    localStorage.setItem(ANALYTICS_CONSENT_KEY, choice);
    this.consent.set(choice);
    if (choice === 'granted') {
      // Loading sends this page's view; Google counts later page changes itself.
      this.load();
    } else if (this.loaded) {
      // Google stops reading and writing its cookies once storage is denied.
      window.gtag?.('consent', 'update', { analytics_storage: 'denied' });
    }
  }

  /** Lets the visitor choose again (Privacy Policy link): the banner shows again. */
  resetConsent(): void {
    if (!this.isBrowser) return;
    localStorage.removeItem(ANALYTICS_CONSENT_KEY);
    this.consent.set(null);
  }

  /** A named event. Only send counts and labels here: never names, phone numbers or other personal details. */
  event(name: string, params: Record<string, string | number | boolean> = {}): void {
    if (!this.canSend()) return;
    window.gtag?.('event', name, params);
  }

  private canSend(): boolean {
    return this.loaded && this.consent() === 'granted' && !this.isAdminPage();
  }

  private isAdminPage(): boolean {
    return this.document.location.pathname.startsWith('/admin');
  }

  private trackLinkTap(event: Event): void {
    const link = (event.target as Element | null)?.closest?.('a');
    if (!link) return;
    const href = link.getAttribute('href') ?? '';
    const where = this.document.location.pathname;
    if (href === STORE.orderUrl) {
      this.event('order_click', { link_text: (link.textContent ?? '').trim().slice(0, 40), page_path: where });
    } else if (href.startsWith('tel:')) {
      this.event('call_click', { page_path: where });
    }
  }

  private load(): void {
    if (this.loaded || !this.available) return;
    this.loaded = true;

    window.dataLayer = window.dataLayer ?? [];
    // gtag must push the arguments object itself, exactly as Google's snippet does.
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments);
    };
    window.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    window.gtag('js', new Date());
    window.gtag('config', this.measurementId, { allow_google_signals: false, allow_ad_personalization_signals: false });

    const script = this.document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(this.measurementId)}`;
    this.document.head.appendChild(script);
  }
}
