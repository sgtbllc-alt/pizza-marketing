import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * Only the legal pages are pre-rendered: carriers reviewing the SMS sign-up must be able to read them.
 * Every other customer page is only for visitors who signed up with a phone number
 * (customerSignupGuard), so it stays client-rendered: pre-rendering would put its content
 * in the static HTML that a direct link serves.
 */
export const serverRoutes: ServerRoute[] = [
  { path: 'privacy', renderMode: RenderMode.Prerender },
  { path: 'sms-terms', renderMode: RenderMode.Prerender },
  { path: '**', renderMode: RenderMode.Client },
];
