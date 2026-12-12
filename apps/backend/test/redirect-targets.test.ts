/**
 * Where this platform is willing to send a member, and the flag that says
 * their session may not travel in clear text.
 *
 * Two findings from the December 2026 security sweep, both of the same
 * shape: a control that was permissive by default and that nothing
 * asserted, so it would have been wrong silently.
 *
 * ## The open redirect
 *
 * `/stripe/checkout`, `/stripe/topup` and `/stripe/portal` take
 * `successUrl`, `cancelUrl` and `returnUrl` from the request body and
 * hand them to Stripe, which redirects the member there after the
 * payment or the billing session. They were validated with
 * `@IsUrl({ require_tld: false })` — any URL, anywhere.
 *
 * So the member finishes paying and lands on somebody else's page, one
 * step after a screen about their card, on a journey that started here.
 * Nothing in that journey looks wrong, and a page in that position can
 * ask for the card again and be believed.
 *
 * `@SelfOnly` does not help, because the request is the member's own and
 * correctly authenticated — only one field of it was chosen by somebody
 * else. `SameSite=lax` does not help either; it stops a cross-site POST
 * carrying the cookie, not a URL the member's own client was persuaded
 * to send.
 *
 * ## The cookie flag
 *
 * `secure: process.env.NODE_ENV === 'production'`. A security control
 * that fails open: NODE_ENV unset, misspelt or changed by the platform
 * and the `.jessmove.com` session cookie goes out without `Secure`, so
 * the browser attaches it to any plaintext http:// request to any
 * subdomain. Now derived from the request's own hostname, which is the
 * fail-safe direction — too strict is noticed in a second, too loose is
 * noticed by whoever was listening.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { PLATFORM_ORIGINS, isPlatformOrigin, isPlatformUrl } from '@jessmove/shared';

const SRC = join(import.meta.dirname, '..', 'src');

test('a redirect target off this platform is refused', () => {
  const hostile = [
    'https://evil.example/',
    'http://evil.example/',
    // The two that beat a careless string check, and the reason the
    // predicate parses the URL instead of matching it.
    'https://jessmove.com.evil.example/',
    'https://evil.example/jessmove.com',
    'https://jessmove.com@evil.example/',
    'https://user:pass@jessmove.com/',
    // Not http(s) at all.
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'file:///etc/passwd',
    // A subdomain of something else entirely.
    'https://www.jessmove.com.attacker.net/',
    // Close, but not ours.
    'https://notjessmove.com/',
    'https://jessmove.co/',
    '',
    'not a url',
  ];
  for (const url of hostile) {
    assert.equal(
      isPlatformUrl(url, { allowLocalhost: true }),
      false,
      `${url} must not be accepted as a redirect target`,
    );
  }
});

test('the platform’s own addresses are accepted', () => {
  const ours = [
    'https://jessmove.com/',
    'https://www.jessmove.com/account',
    'https://api.jessmove.com/api/health',
    // A Vercel preview alias is a single-label subdomain.
    'https://jessie-move-git-branch-x.jessmove.com/billing?ok=1',
    'https://WWW.JESSMOVE.COM/account',
  ];
  for (const url of ours) {
    assert.equal(isPlatformUrl(url), true, `${url} is ours and must be accepted`);
  }
});

test('localhost is allowed only when the caller opts in', () => {
  assert.equal(isPlatformUrl('http://localhost:3000/billing', { allowLocalhost: true }), true);
  assert.equal(isPlatformUrl('http://127.0.0.1:3000/billing', { allowLocalhost: true }), true);
  /*
   * The production path must not accept it. Both call sites pass
   * `allowLocalhost: process.env.NODE_ENV !== 'production'`, so this is
   * the behaviour that matters live: a development convenience cannot
   * become a live redirect target.
   */
  assert.equal(isPlatformUrl('http://localhost:3000/billing'), false);
  assert.equal(isPlatformUrl('http://127.0.0.1/billing'), false);
});

test('an origin check and a URL check agree about what is ours', () => {
  for (const origin of PLATFORM_ORIGINS) {
    assert.equal(isPlatformOrigin(origin), true, `${origin} is in the canonical list`);
    assert.equal(isPlatformUrl(`${origin}/some/path`), true);
  }
  assert.equal(isPlatformOrigin('https://api.jessmove.com'), true);
  assert.equal(isPlatformOrigin('https://evil.example'), false);
  // An origin has no path; a URL with one must not pass the origin check.
  assert.equal(isPlatformOrigin('https://jessmove.com/account'), false);
});

test('both billing layers check the URL, not just the DTO', () => {
  /*
   * The DTO guards the HTTP boundary and the service guards the Stripe
   * call. Keeping both is the point: a future controller, an internal
   * caller or a route that forgets the DTO still cannot hand Stripe a
   * redirect somewhere else. This asserts the second one exists, because
   * it is the one that looks redundant and gets deleted.
   */
  const service = readFileSync(join(SRC, 'stripe', 'stripe.service.ts'), 'utf8');
  assert.match(service, /private assertOurUrl\(/, 'the service lost its own URL check');
  for (const call of ['successUrl', 'cancelUrl', 'returnUrl']) {
    assert.ok(
      new RegExp(`assertOurUrl\\('${call}'`).test(service),
      `${call} reaches Stripe without the service checking it`,
    );
  }

  const dto = readFileSync(join(SRC, 'stripe', 'stripe.dto.ts'), 'utf8');
  assert.ok(
    !/@IsUrl\(/.test(dto),
    'a redirect field is back on @IsUrl, which accepts any URL anywhere',
  );
  assert.equal(
    (dto.match(/@Validate\(IsPlatformUrlConstraint\)/g) ?? []).length,
    5,
    'all five caller-supplied redirect fields must carry the platform-URL check',
  );
});

test('CORS still answers exactly as it did before it shared the predicate', () => {
  /*
   * The CORS check kept its own apex-and-www list and its own subdomain
   * regular expression, and the billing fix was about to add a second
   * pair meaning the same thing. It now calls `isPlatformOrigin`.
   *
   * A refactor of a security control is only safe if its answers are
   * written down first, so this is the decision table it had on the day
   * it changed — browser origins only, no paths, exactly as an `Origin`
   * header arrives. Any difference here is a difference in who may call
   * this API from a browser with credentials attached.
   */
  const allowed = [
    'https://jessmove.com',
    'https://www.jessmove.com',
    'https://api.jessmove.com',
    'https://jessie-move-preview-abc123.jessmove.com',
    'http://localhost:3000',
    'http://localhost:3100',
  ];
  const refused = [
    'https://evil.example',
    'https://jessmove.com.evil.example',
    'https://notjessmove.com',
    'http://www.jessmove.com', // plain http, even for our own name
    'https://deep.sub.jessmove.com', // two labels, which no preview uses
    'null',
    '',
  ];
  for (const origin of allowed) {
    assert.equal(
      isPlatformOrigin(origin, { allowLocalhost: true }),
      true,
      `${origin} was allowed before and must still be`,
    );
  }
  for (const origin of refused) {
    assert.equal(
      isPlatformOrigin(origin, { allowLocalhost: true }),
      false,
      `${origin} was refused before and must still be`,
    );
  }

  const setup = readFileSync(join(SRC, 'setup.ts'), 'utf8');
  assert.ok(
    !/\[a-z0-9-\]\+\\\.jessmove/.test(setup),
    'the hand-rolled subdomain regular expression is back beside the shared one',
  );
  assert.match(setup, /isPlatformOrigin\(origin/, 'CORS must use the shared predicate');
});

test('the session cookie is never Secure-by-environment again', () => {
  const controller = readFileSync(join(SRC, 'auth', 'auth.controller.ts'), 'utf8');

  assert.ok(
    !/secure:\s*process\.env\.NODE_ENV/.test(controller),
    'the Secure flag is tied to NODE_ENV again. That control fails open: one ' +
      'missing environment variable and the session cookie for .jessmove.com ' +
      'travels over plain HTTP.',
  );
  assert.match(
    controller,
    /secure:\s*!this\.localRequest\(res\)/,
    'the Secure flag must be decided from the request, not the environment',
  );
  // Set and cleared through one place, so logout cannot write a cookie
  // whose attributes differ from the one it is replacing.
  assert.equal(
    (controller.match(/this\.cookieOptions\(res,/g) ?? []).length,
    2,
    'the session cookie must be set and cleared through the same options',
  );
  assert.match(controller, /httpOnly: true/, 'the session cookie must stay httpOnly');
  assert.match(controller, /sameSite: 'lax'/, 'SameSite is what blocks a cross-site POST');
});
