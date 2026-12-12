/**
 * Which origins are this platform's own.
 *
 * One list, because there were about to be two. The API already decides
 * this for CORS — may this browser origin call us — and the billing
 * routes need to decide a closely related thing: may we hand Stripe this
 * URL to send a member back to. Two lists that mean "ours" drift, and the
 * day they disagree is the day one of them is wrong in the permissive
 * direction.
 *
 * ## Why the billing routes need it at all
 *
 * `/stripe/checkout`, `/stripe/topup` and `/stripe/portal` take
 * `successUrl`, `cancelUrl` and `returnUrl` from the request body. They
 * were validated with `@IsUrl({ require_tld: false })`, which accepts any
 * URL anywhere — `https://jessmove.com.example.net/` included. Those
 * values are handed to Stripe, and Stripe sends the member to them after
 * the payment or the billing session.
 *
 * So the redirect arrives at the attacker's page carrying the member's
 * trust, one step after a screen about their card, on a journey that
 * began on this platform. The page it lands on can ask for the card
 * again, or for the password, and nothing about the journey tells the
 * member anything went wrong. It is an open redirect with the worst
 * possible context around it.
 *
 * `@SelfOnly` already stops a stranger opening somebody else's billing,
 * and `SameSite=lax` stops a cross-site POST carrying the session cookie.
 * Neither helps here: the request is the member's own, correctly
 * authenticated, with one field of it chosen by somebody else.
 *
 * ## The rule
 *
 * An https origin on jessmove.com — the apex or any single-label
 * subdomain, which is what a Vercel preview deployment aliases to — plus
 * http://localhost for development, which callers must opt into.
 * Anything else is refused, including a scheme that is not http(s) and a
 * host that merely ends with the string "jessmove.com".
 */

/*
 * `URL` is a host global: present in Node and in every browser, absent
 * from the `ES2022` lib this package compiles against, because URL
 * parsing is not part of the language. Declared here rather than by
 * widening `lib` to include DOM — that would make every browser API look
 * available in a package which also runs on the server, to fix two
 * lines. Nothing is emitted for a `declare`, so at runtime this is the
 * host's own parser either way.
 */
interface ParsedUrl {
  readonly protocol: string;
  readonly origin: string;
  readonly username: string;
  readonly password: string;
}
declare const URL: { new (input: string): ParsedUrl };

/** The registrable domain everything here belongs to. */
export const PLATFORM_DOMAIN = 'jessmove.com';

/**
 * Origins allowed in every environment, written out rather than matched.
 *
 * The apex is here because the subdomain pattern deliberately does not
 * cover it: a pattern loose enough to match both is loose enough to match
 * things nobody intended.
 */
export const PLATFORM_ORIGINS: readonly string[] = [
  `https://${PLATFORM_DOMAIN}`,
  `https://www.${PLATFORM_DOMAIN}`,
];

/** A single-label subdomain over https — `api`, `www`, a preview alias. */
const SUBDOMAIN = new RegExp(
  `^https://[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.${PLATFORM_DOMAIN.replace(/\./g, '\\.')}$`,
  'i',
);

/** Localhost over http, any port. Development only, and opt-in. */
const LOCALHOST = /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d{1,5})?$/i;

/**
 * Is this exact origin string one of ours?
 *
 * Takes an origin — scheme, host and optional port, no path — which is
 * the shape an `Origin` header has.
 */
export function isPlatformOrigin(
  origin: string,
  options: { allowLocalhost?: boolean } = {},
): boolean {
  if (typeof origin !== 'string' || origin === '') return false;
  if (PLATFORM_ORIGINS.includes(origin.toLowerCase())) return true;
  if (SUBDOMAIN.test(origin)) return true;
  if (options.allowLocalhost === true && LOCALHOST.test(origin)) return true;
  return false;
}

/**
 * Is this a full URL we are willing to send a member to?
 *
 * Parsed rather than matched as a string, so the host is whatever the URL
 * parser says it is and not whatever a regular expression hoped it was.
 * `https://jessmove.com@evil.example/` has host `evil.example`, and
 * `https://jessmove.com.evil.example/` has host `evil.example` too —
 * both are refused here and both would pass a careless `startsWith`.
 *
 * Credentials in the URL are refused outright. They have no legitimate
 * use in a return link and they are the oldest way to make a hostile URL
 * read as a friendly one.
 */
export function isPlatformUrl(
  value: string,
  options: { allowLocalhost?: boolean } = {},
): boolean {
  if (typeof value !== 'string' || value.length === 0 || value.length > 2048) return false;
  let url: ParsedUrl;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
  if (url.username !== '' || url.password !== '') return false;
  return isPlatformOrigin(url.origin, options);
}
