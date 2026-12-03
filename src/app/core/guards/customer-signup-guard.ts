import { PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CanActivateFn, Router } from '@angular/router';

/** Set by the signup page once a customer has entered their phone number. */
export const CUSTOMER_SIGNED_UP_KEY = 'customer_signed_up';

/**
 * On/off switch for requiring signup before customer pages.
 * OFF since 2026-12-02: signup fails while the Twilio key in Supabase is rejected (Twilio error 70051),
 * so requiring it would lock every new customer out. Set back to true once signup works again.
 */
export const PHONE_SIGNUP_GATE = { enabled: false };

/**
 * Customer pages are only for visitors who have signed up with a phone number.
 * Anyone else, including someone opening a direct link, is sent to the signup page,
 * which forwards them to the page they wanted once they sign up.
 *
 * This keeps casual visitors out; it is not a security boundary (the page code still
 * ships to every browser), so never put anything secret behind it.
 */
export const customerSignupGuard: CanActivateFn = (route, state) => {
  // Routes marked { data: { alwaysRequireSignup: true } } (Deals) need signup even while the switch is off.
  if (!PHONE_SIGNUP_GATE.enabled && !route.data?.['alwaysRequireSignup']) {
    return true;
  }

  const router = inject(Router);

  const signedUp =
    isPlatformBrowser(inject(PLATFORM_ID)) && localStorage.getItem(CUSTOMER_SIGNED_UP_KEY) === 'true';

  if (signedUp) {
    return true;
  }

  return router.createUrlTree(['/'], { queryParams: { next: state.url } });
};

/** The page to open after signup: only a path on this site, never another site. */
export function safeNextUrl(next: string | null | undefined): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) {
    return '/home';
  }
  return next;
}
