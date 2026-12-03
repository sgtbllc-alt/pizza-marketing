import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { STORE } from '../data/store.data';
import { ANALYTICS_CONSENT_KEY, ANALYTICS_DEBUG_KEY, AnalyticsService } from './analytics.service';

describe('AnalyticsService', () => {
  let service: AnalyticsService;

  function setup(measurementId: string): void {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    service = TestBed.inject(AnalyticsService);
    (service as unknown as { measurementId: string }).measurementId = measurementId;
  }

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(ANALYTICS_DEBUG_KEY, 'true');
    delete window.gtag;
    window.dataLayer = [];
    document.querySelectorAll('script[src*="googletagmanager"]').forEach((s) => s.remove());
  });

  afterEach(() => localStorage.clear());

  it('stays off while no Measurement ID is set', () => {
    setup('');
    service.start();

    expect(service.available).toBe(false);
    expect(document.querySelector('script[src*="googletagmanager"]')).toBeNull();
  });

  it('loads nothing until the visitor accepts', () => {
    setup('G-TEST123');
    service.start();

    expect(service.consent()).toBeNull();
    expect(document.querySelector('script[src*="googletagmanager"]')).toBeNull();
  });

  it('loads Google Analytics after Accept and remembers the choice', () => {
    setup('G-TEST123');
    service.start();
    service.setConsent('granted');

    expect(document.querySelector('script[src*="googletagmanager"]')?.getAttribute('src')).toContain('id=G-TEST123');
    expect(localStorage.getItem(ANALYTICS_CONSENT_KEY)).toBe('granted');
  });

  it('never loads after No thanks', () => {
    setup('G-TEST123');
    service.start();
    service.setConsent('denied');
    service.event('sign_up');

    expect(document.querySelector('script[src*="googletagmanager"]')).toBeNull();
    expect(window.gtag).toBeUndefined();
  });

  it('counts Order taps', () => {
    setup('G-TEST123');
    service.start();
    service.setConsent('granted');
    const link = document.createElement('a');
    link.href = STORE.orderUrl;
    link.textContent = 'Order Now';
    link.addEventListener('click', (e) => e.preventDefault());
    document.body.appendChild(link);

    link.click();
    link.remove();

    const events = (window.dataLayer ?? []).map((args) => Array.from(args as ArrayLike<unknown>));
    expect(events.some((a) => a[0] === 'event' && a[1] === 'order_click')).toBe(true);
  });
});
