import { RenderMode, ServerRoute } from '@angular/ssr';

import { BLOG_POSTS } from './core/data/blog.data';
import { PHONE_SIGNUP_GATE } from './core/guards/customer-signup-guard';

/** Carriers reviewing the SMS sign-up must always be able to read these, so they are always pre-rendered. */
const legalRoutes: ServerRoute[] = [
  { path: 'privacy', renderMode: RenderMode.Prerender },
  { path: 'sms-terms', renderMode: RenderMode.Prerender },
];

/**
 * Home and the blog are pre-rendered to full HTML so search engines can read and rank them.
 * While the phone signup requirement is on, they are client-rendered instead: pre-rendering
 * would put their content in the static HTML that a direct link serves. Search engines then
 * see only the signup page, so turning the requirement on costs search ranking.
 */
const marketingRoutes: ServerRoute[] = PHONE_SIGNUP_GATE.enabled
  ? []
  : [
      { path: 'home', renderMode: RenderMode.Prerender },
      { path: 'blog', renderMode: RenderMode.Prerender },
      {
        path: 'blog/:slug',
        renderMode: RenderMode.Prerender,
        getPrerenderParams: async () => BLOG_POSTS.map((post) => ({ slug: post.slug })),
      },
    ];

export const serverRoutes: ServerRoute[] = [
  ...legalRoutes,
  ...marketingRoutes,
  { path: '**', renderMode: RenderMode.Client },
];
