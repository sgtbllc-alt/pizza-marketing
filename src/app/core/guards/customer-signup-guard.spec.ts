import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';

import { CUSTOMER_SIGNED_UP_KEY, PHONE_SIGNUP_GATE, customerSignupGuard, safeNextUrl } from './customer-signup-guard';

describe('customerSignupGuard', () => {
  const run = (url: string, data: Record<string, unknown> = {}) =>
    TestBed.runInInjectionContext(() =>
      customerSignupGuard({ data } as unknown as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
    );

  const switchedOn = PHONE_SIGNUP_GATE.enabled;

  beforeEach(() => {
    PHONE_SIGNUP_GATE.enabled = true;
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  afterEach(() => {
    PHONE_SIGNUP_GATE.enabled = switchedOn;
    localStorage.clear();
  });

  it('lets everyone through while the switch is off', () => {
    PHONE_SIGNUP_GATE.enabled = false;

    expect(run('/home')).toBe(true);
  });

  it('still requires signup for Deals while the switch is off', () => {
    PHONE_SIGNUP_GATE.enabled = false;

    const result = run('/deals', { alwaysRequireSignup: true }) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/?next=%2Fdeals');

    localStorage.setItem(CUSTOMER_SIGNED_UP_KEY, 'true');
    expect(run('/deals', { alwaysRequireSignup: true })).toBe(true);
  });

  it('sends a visitor who has not signed up to the signup page, remembering the page they wanted', () => {
    const result = run('/deals/abc') as UrlTree;

    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/?next=%2Fdeals%2Fabc');
  });

  it('lets a signed-up customer through', () => {
    localStorage.setItem(CUSTOMER_SIGNED_UP_KEY, 'true');

    expect(run('/home')).toBe(true);
  });
});

describe('safeNextUrl', () => {
  it('keeps a page on this site', () => {
    expect(safeNextUrl('/blog/best-pizza-near-me')).toBe('/blog/best-pizza-near-me');
  });

  it('falls back to Home for a missing value or another site', () => {
    expect(safeNextUrl(null)).toBe('/home');
    expect(safeNextUrl('https://example.com')).toBe('/home');
    expect(safeNextUrl('//example.com')).toBe('/home');
    expect(safeNextUrl('/\\example.com')).toBe('/home');
  });
});
