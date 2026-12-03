export const STORE = {
  /** Public origin the site is served from. Used for canonical URLs, sitemap and share previews. */
  siteUrl: 'https://mountainmikes-southsj.com',
  name: "Mountain Mike's Pizza, San Jose",
  shortName: "Mountain Mike's San Jose",
  /** Registered business that operates this franchise location. Must match the SMS (Twilio) registration exactly. */
  legalName: 'SGTB LLC',
  address: '4116 Monterey Road, San Jose, CA 95111',
  streetAddress: '4116 Monterey Road',
  city: 'San Jose',
  region: 'CA',
  postalCode: '95111',
  phoneE164: '+14086224755',
  phoneDisplay: '408-622-4755',
  phoneHref: 'tel:+14086224755',
  /** Where every Order button goes. Opens in a new tab (rel="noopener"). */
  orderUrl: 'https://www.mountainmikespizza.com/locations/san-jose-monterey/',
  /**
   * Google Analytics 4 Measurement ID (looks like G-XXXXXXXXXX), from Admin → Data streams in Google Analytics.
   * This is the property inside Google tag GTM-PFZVQ35M. Empty = analytics off.
   * It is public by design (every visitor's browser sees it), so it is safe to keep here.
   */
  gaMeasurementId: 'G-98GDZDPXM9',
  heroHeading: "Best Pizza in San Jose – Mountain Mike's Pizza",
  heroSubtext: 'Tikka Masala, Custom Request, Specials for Parties, Catering, Fundraising support',
  promoFallback: 'Unlock 30% OFF Now!',
  /** Reward for turning on notifications. Shown in the pop-up, the status page and the in-store poster. */
  pushReward: {
    short: 'FREE soda',
    emoji: '🥤',
    /** Small print. Change to match how the store honours the offer. */
    terms: 'One free fountain soda per customer with any purchase. Show the green ✓ notification page at the counter.',
  },
} as const;
