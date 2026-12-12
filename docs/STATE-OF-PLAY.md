# State of play

One file, kept current, so that nobody — human or agent — has to
reconstruct the state of this platform from memory or from scrollback.

The companion to this file is `CLAUDE.md` at the repository root, which
holds the engineering directive and the repository's verified facts.
That file says *how* to work here; this one says *where the work has got
to*. Both are loaded before planning anything.

It exists because the alternative was observed and is expensive: work
gets re-explained, the same question gets asked three times, and a
platform that is actually progressing reads as unstable because there
is no record saying otherwise. A repository that cannot answer "what is
done, what is proven, and who is next" produces that failure every time
the conversation restarts.

Three columns of truth, and they are not the same column:

- **Built** — the code exists and is on the branch.
- **Proven** — it was exercised against a real database or a real
  browser, and the result was observed. Passing tests count. A
  successful build does not.
- **Live** — it is verified working on jessmove.com.

Something can be built and proven and still not live. Saying so plainly
is the point of the file.

---

## Built and proven

| What | Proven by |
|---|---|
| A native shell exists, and the web build does not depend on it | `apps/mobile`. Proven: `window.JessMoveNative` is `undefined` in a browser, the device-calendar button is not rendered, and the Snap request sends the identical payload it sent before the shell existed |
| A weight trajectory is read from the record, not from the caller | `GET /body/trajectory/:userId`, `@SelfOnly`. Proven against real Postgres on all 32 migrations: two readings on one day collapse to one with the later winning, a 400-day-old reading falls outside the 182-day horizon, five readings over 28 days give -0.72 kg/week, and a BMI of 17.4 raises the `stop` from the stored row rather than from a number the caller sent. 401 with no session, 403 for somebody else's id, 200 for your own |
| A daily energy band is anchored on the member's own ledger, and refuses more often than it answers | `energyBand` in `packages/body-command`, `POST /body/energy/:userId`, `@SelfOnly`. Proven against real Postgres: 14 days of ledger at 2,600 kcal returns 2,050–2,325 with a 1,500 floor; an unconfirmed log, a 15-year-old, a declared type 1 diabetes and a BMI of 17.4 are each refused with a different reason. Behind `ENERGY_BAND_RELEASED = false` until a named clinician signs off |
| The day carries a colour; the plate never does | `dayStanding`. Four states and no red: grey while the day is unfinished, amber and loud under the floor, green inside the band, amber and quiet above it. Asserted that the under-floor signal is louder than the over-ceiling one, that an unfinished day is never read as a low one, and that no sentence it produces at any intake trips `bannedTermsIn` |
| A programme has a timeframe and never a deadline on a weight | `programmeFor` / `programmeProgress`. Targets are days scanned, days moved and days finishing inside the band — five of seven, not seven of seven. Proven live: 21 days of ledger at 2,200 gives a 12-week programme of 60/60/48 days and an implied 1.7–3.4 kg stated as a consequence. Asserted that a missed day never removes earned progress, and that overall is the weakest strand rather than an average that hides one |
| The ten food constraints are honoured, not just advertised | `selectSwaps` / `permittedSwapLevels`, published at `GET /foodlens/swaps/policy`. With nothing declared the ladder narrows to levels 1–3, which modify a dish and never replace it; a declared cuisine opens 4 and 5. Exclusions are absolute at every level. Proven live: 3 of 5 offered undeclared, 5 of 5 with a cuisine named |
| The public estate still says only what is true after the body work | `/foodlens` now states the mechanism behind the ten constraints and says plainly it is not a library of every cuisine; `/developers` publishes `/foodlens/swaps/policy`. No public page mentions the energy band, the day colour or the programme, because none of them is released. Re-verified on the rebuilt estate: contrast 7,364 nodes across 28 routes with none below AA, layout clean at 1440 and 390, 43/43 browser journeys, 37/37 adversarial, no secret in 1.4MB of client bundle |
| A confused shell makes the product quieter, never louder | `native-bridge.test.ts` — 26 assertions, five of them reading the Swift and Kotlin source because no compiler here can. Low-confidence motion, stale motion, future timestamps, unknown health scopes and a mismatched bridge version all resolve to `unknown`, refused, or no capabilities |
| The calendar is read, and never seen | `packages/shared/src/calendar.ts` parses .ics in the browser. Proven at runtime: an event titled "Oncology follow-up with Dr Patel" produced 14 correct windows and the payload leaving the browser carried only weekdays and minutes |
| A free trial buys thirty FoodLens analyses, not two | `LENS` moved to `mid_tier_llm` and `FREE_TIER` to 150 ACU. Asserted by what it buys rather than by the number, so a model or rate change fails the test rather than a member's first week |
| The platform can start a conversation | Migration 0030, `/api/nudge/cron`. Proven against real Postgres: candidate → declared window → engine → VAPID sign → encrypt → POST |
| The daily cap is counted, not asserted by the caller | `snapsDeliveredToday`, `dailyCap` and `minutesSinceLastNudge` removed from the request DTO; counted from `member_activity` and read from the age mode. Proven: six offers today → `held / daily_cap_reached` |
| A failed push does not spend the member's ceiling | Proven: a delivery to an unreachable endpoint records `failed` and writes no `snap_offered` row |
| The context engine is no longer fed fabrications | The web client asserted `motionState: 'still'` and `locationClass: 'home'` on every request; both are now `unknown` and `onCall`/`doNotDisturb` are omitted rather than guessed |
| The comms module cannot claim a delivery it did not make | Four phantom provider keys deleted; every channel without a transport in this repository records `sandbox` |
| The status page publishes nothing it has not measured | `/status` reads `/api/health` per request, uncached. Proven both ways: with the API up it renders the live database and gateway checks; with the API killed it renders "Down / Unknown / Unknown" rather than guessing. `public-claims.test.ts` fails if a synthetic history or a dated incident returns |
| An article cannot reach review below 90/100 | `SEO_RULES.scorePass` is 90. At 25/8/3 for blocker/warning/note that permits one warning and nothing else. Both audit fixtures failed when it moved and were rewritten rather than the bar lowered |
| Every article on the site can be quoted, not only the agent's | All eight hand-written corpus articles carry three question-and-answer pairs, drawn from their own prose. `blog.test.ts` audits each one through the real `seoAudit` and asserts no `faq.*` finding |
| An article has a passage an answer engine can lift | `answer.missing` is a blocker: the body must open with 25–90 words containing the phrase, before any heading. `faq` pairs become `FAQPage`, rendered visibly as well as in the markup |
| A share is not a blank rectangle | `opengraph-image` per article. Proven: a real 1200×630 PNG for both a corpus article and a database-backed one. Every page declared `summary_large_image` and no image existed anywhere |
| The site offers no integration nobody can make | `PROVIDER_AVAILABILITY` gives every wearable a "connect today" answer, and `MOBILE_APP_RELEASED` is the one fact the API's readiness and the page's copy both read |
| The brand typefaces are actually delivered | Six self-hosted woff2 in `apps/frontend/public/fonts`; §8 named Inter and Manrope and nothing ever loaded them |
| Every text node on every public route clears WCAG AA | `pnpm check:contrast` — 7,274 nodes across 28 routes, 0 below threshold, down from 1,097. Translucent layers composited, gradients measured at every stop |
| The landing page speaks to one audience, and the organisation page to the other | `/` is consumer; `/industries` carries the command centre, the k-anonymity architecture and seat pricing |
| No efficacy target is drawn as though it were a result | `CompareBars` renders a `pending` row as a dashed outline labelled `target`; the 62% figure has never been measured |
| No page overflows, clips its own text or ships an undersized target | `pnpm check:layout` — 28 routes at 1440px and 390px, 0 problems, down from 133 |
| Walking counts as movement | Migration 0018, tests against real Postgres |
| Macros in the ledger, protein in the advice | Migration 0020, coverage honesty tested |
| A human check on every door | `packages/shared/src/humanity.ts`, 6 doors, per-door token age and attempt limits |
| Instructions from outside are refused | Guard runs before the provider chain, so a deployment with no key still refuses |
| Injection detection calibrated on member language | 0 false positives on 22 realistic sentences, 0 misses on 16 hostile |
| Security events recorded | Migration 0019 |
| Registration reachable from every page | The zero-customer cause. Build fails if it regresses |
| Funnel instrumented and readable | Migration 0021, funnel screen on the account page |
| Referral route for care settings | Migration 0022, 9 referrer kinds, no referral fee |
| Posts persist and publish | Migration 0023, status machine has no draft-to-published edge |
| Autopilot runs survive a restart | Migration 0024, shown as "What it tried" |
| Every ACU says where it came from | `grantSourceLabel`, disclosure on the account page |
| Weekly newsletter, composed from the site's own pages | Migration 0025, 6–7 links an issue, 11-week rotation, sent and re-sent against real Postgres |
| A newsletter reaches nobody twice | `UNIQUE (issue_id, user_id)`; second send attempted 0 with 4 rows for 4 people |
| No marketing email without consent, and none to minors | Consent defaults false with a dated CHECK; an opted-in 12-year-old is still refused |
| One-click unsubscribe with no session | Token `NOT NULL DEFAULT`, so no INSERT can create a member who cannot opt out |
| A launch screen on every installed platform | 36 iOS launch images generated at build from one list; in-document splash verified in Chromium app mode |
| The splash never reaches the open web | `display: none` outside `display-mode: standalone`, confirmed in a browser tab and mutation-tested |
| A failed bundle cannot leave a blank screen | With JavaScript disabled the splash still clears itself and the site is usable |
| No route names a user without guarding them | Structural test walks every controller; the three that did not are fixed |
| A guard is never imported and left unapplied | Six controllers carried a dead guard import; the test now fails on any |
| The smoke suite matches the security posture | 83/83 signed out and signed in, and idempotent across runs |
| Every committed script runs | `docs:sales` and `economics` had never executed |
| Meta Pixel and Google Tag, consent-gated | Browser-verified: no vendor contacted before an opt-in, none at all on the account, the children's page, or with GPC set |
| Conversions counted without a tag on health screens | Signup and payment go server to server, carrying an event and a value and no identity |
| Blog views actually arrive and actually persist | Migration 0026; a real browser session writes a row, and it survives a restart |
| Every published article has an SEO score | The prose moved to shared, so the audit has a body — scores now 15–40, and the findings are real |
| One balance cannot be spent twice | Migration 0027. Measured against real Postgres: eight concurrent full-balance writes, **eight accepted before, one after** |
| A stale instance cannot resurrect spent allowance | The same run, mutation-tested — removing the version guard restores 500 spent ACU |
| A spend that cannot be written is refused, not allowed | `persist` throws instead of logging; the caller refuses and the provider is never called |
| Money that goes back takes the allowance with it | `charge.refunded` and `charge.dispute.created` reverse proportionally against the grant the payment created |
| A reversal happens once | `UNIQUE (kind, reference)` on `wallet_adjustments` — five deliveries of one refund claimed it once |
| What could not be recovered is counted, not hidden | `shortfall_acus`, with a partial index so the losses can be found |
| A dispute freezes the subscription | State moves to `paused` at the same moment the allowance is reversed |
| The billing portal opens only your own account | `customerId` no longer comes from the request; it is resolved server-side from the session |
| A self-only check cannot be skipped by sending an array | The guard refuses anything that is not a string equal to the caller's id |
| The past-due grace period ends | `state_since` only moves on a real transition, so a second failed payment cannot extend it |
| A top-up credits what the pricing advertises | £10 buys the published 1,040 ACU, not 1,000 |
| **Every AI call clears 4× its provider cost** | Token counts priced at real per-model rates, then `× 4 × 100` once. Every model on the chain measured at 4.08×–6.79× on three call shapes |
| Every plan clears 4× | Allowance is `price × 100` on all five. Pinned per plan; anything below 4× fails the build |
| An unpriced call is refused, not served free | A zero, negative or unknown provider cost now breaches the guard instead of passing it |
| No caller can discount an action | Every cost component floored at zero, contingency clamped to 0–0.2 |
| An unrecognised model is charged at the dearest rate known | So a changed environment variable cannot switch the margin off |
| An annual plan is delivered monthly | Migration 0028. Eleven deposits owed, released on read, exactly once under four concurrent claims |
| Compute delivered and not paid for is counted | Recorded against `wallet_adjustments`, not silently absorbed |
| A non-GBP invoice grants nothing | Every plan is priced in GBP; an unexpected currency is refused, not converted at an invented rate |

| **Losing the database no longer kills the API** | Postgres stopped under a running API: before, `[exited with code 1]` and every route dead including `/health`; after, five read routes still 200 and the pool reconnects with no restart |
| The login rate limit survives an instance restart | 8 attempts, restart, limit engages at 14 total — a fresh instance used to allow 12 more |
| The API sends security headers | Eight headers on every response, and `X-Powered-By: Express` removed |
| The site sends a Content-Security-Policy, and it does not break the site | It had none — five headers in `vercel.json` and no CSP in either place. Now in `next.config.mjs`, with hosts derived from `NEXT_PUBLIC_API_BASE_URL` so the policy cannot drift from the API the bundle calls. In the Next config rather than `vercel.json` on purpose: a platform header exists on a deployment and nowhere else, and a CSP's failure mode is silently refusing something a page needs. Proven by `pnpm check:csp` — 9 routes in Chromium, 0 refusals, `script-src` exercised by accepting consent on the 6 routes that offer it and observing both measurement hosts requested and allowed; then by deleting those two hosts from the policy and watching the audit report the exact refusals and exit 1. `'unsafe-inline'` on `script-src` is accepted and documented, so the value is `connect-src`, `object-src`, `base-uri` and `form-action` |
| A quote can never say an action is free | `providerCostGbp: 0` is a 400, not "0 ACU" |
| The build is reproducible from a clean clone | `pnpm build`, `typecheck` and `test` all pass with every `dist/` deleted |
| Zero known dependency vulnerabilities | `pnpm audit` clean at every severity. Held there twice: Next 14 → 15, React 18 → 19 first; then 33 advisories including **two critical** — an unauthenticated RCE in Next's image optimiser (≤15.5.27) and IP spoofing in `proxy-addr` — closed by Next 15.5.28 and eleven major-qualified overrides. The two pins that had gone stale, `fast-uri` and `brace-expansion`, are why the override list now says to re-audit after any dependency change |
| The tests are type-checked, not only type-stripped | `tsconfig.test.json` in the backend and both logic packages, wired into `pnpm typecheck`. The suite runs under `--experimental-strip-types`, which removes types without reading them, so 943 tests had never been checked. Five defects were hiding there, every one a test that passed while asserting against `undefined`: a condition card misspelt `appetite_suppressing_command`, a WCAG colour-and-label loop iterating `BRAND_COLOURS.status ?? {}` (no such key, so it ran zero times), an `EnergyBandInput` spread of `coveredDays` that did nothing, and an SEO fixture missing the two fields the FAQ thresholds read |
| No route takes an account identifier from the caller unguarded | `test/identity-boundary.test.ts` parses every decorator block in all 31 controllers. Two were open: `POST /push/subscribe` wrote `user_id` straight from the body into `push_subscriptions`, so a request naming another member registered an attacker's endpoint against them and the scheduler delivered that member's Snaps to it — `ON CONFLICT (endpoint) DO UPDATE` made it reassignable too; and `POST /accounts` reached `createAccount` with no credential, the function `POST /auth/register` calls after taking one, which let a stranger squat a member's chosen id and block them from registering it. Proven by reverting each fix and watching the test fail |
| The restore procedure works | 53 tables, 387 rows, 29 migrations and 177 constraints rebuilt from a dump into an empty database, and compared |
| Deletion removes the member | Searched every text, uuid and jsonb column in the schema afterwards — no trace |
| The product works in a real browser | 21 routes render, registration completes, the view beacon fires, no sideways scroll at 360px, focus visible on 25/25 elements |
| No secret reaches the browser | 1.4MB of client bundle scanned for Stripe keys, webhook secrets, Postgres URLs, AI provider keys and AUTH_SECRET |
| It holds under concurrency | 6,300 requests, **0 errors**, including a 200-way spike; recovers cleanly and does not drift under soak |

All of the following were re-run end to end against the committed build,
a real Postgres 16 on all 34 migrations, and a real Chromium:

Test suite: **1,001 passing, 0 failing** — 946 backend, 27 body-command, 28 foodlens.
Type check: **clean, including the test suites** (`pnpm typecheck`).
Build: **clean** on Next 15.5.28 (`pnpm build`).
Smoke suite: **85/85**, signed out.
Adversarial probe: **38/38**, 2 warnings (`pnpm verify:adversarial`).
Money integrity: **16/16** against real Postgres (`pnpm verify:money`).
Recovery and deletion: **9/9** — 58 tables, 349 rows, 34 migrations and 195
constraints rebuilt from a dump and compared; then a deletion, and every
text, uuid and jsonb column in the schema searched for a trace.
Browser journeys: **43/43** in Chromium (`pnpm verify:journeys`), including
1.66MB of client bundle scanned for provider keys and `AUTH_SECRET`.
Contrast: **7,376 text nodes across 28 routes**, none below its AA threshold.
Layout: **no problems at 1440px or 390px**.
CSP: **served on 9/9 routes, nothing refused** (`pnpm check:csp`).
`script-src` exercised on a build with the measurement IDs set — consent
accepted on the six routes that offer it, both vendor hosts observed
requested and allowed. Without those IDs no banner can render, and the
audit reports `script-src NOT exercised` rather than a clean pass.
Load: p99 11ms alone and 51ms at 20-way, a 200-way spike with **0% errors**,
and no drift under soak.
Schema constraints: **21/21** (`pnpm db:test`).
Dependency audit: **no known vulnerabilities at any severity**.
Migrations **0001–0034 verified applying to an empty database** on a real boot.

Routes: **188 scanned**, 130 reached by the site or published on
`/developers`. The single member-facing route with no caller is still
`POST /wearables/callback`.

---

## Built, not yet verified live

These are the only open items. Each names who can close it, because
none of them can be closed from inside a sandbox.

| What | Who can close it | How |
|---|---|---|
| Do the AI provider keys actually work in production? | Justin | Account page → editorial queue → "Check the AI keys actually work" |
| Has the deploy picked up the branch head? | Justin | Vercel build log |
| Four CSO registration fields for DCB0129 | Justin | See `docs/GO-LIVE.md` |
| Are the pixel IDs set? | Justin | `NEXT_PUBLIC_META_PIXEL_ID` and `NEXT_PUBLIC_GOOGLE_TAG_ID` in Vercel. Without them the banner never appears and nothing tracks |
| Server-side conversions | Justin | `META_PIXEL_ID` + `META_CAPI_TOKEN`, and `GOOGLE_TAG_ID` + `GOOGLE_MP_API_SECRET`. Signup and payment stay uncounted until these exist |
| Does the newsletter actually deliver? | Justin | Needs `SMTP_USER` / `SMTP_PASS` in Vercel. Without them every issue renders in full and is recorded as `sandbox` — the flow is proven, the delivery is not |
| Weekly cron for the newsletter | Justin | `POST /api/newsletter/cron` with `Authorization: Bearer $CRON_SECRET` |
| Automatic sending, or approve each issue by hand? | Justin | Unset, the scheduler composes and queues for review. Set `NEWSLETTER_AUTO_APPROVE_BY` to a real name to have it approve and send too — that name is recorded on every issue |
| Migration 0027 applied in production | Justin | Applies on the next boot via `DbService.onModuleInit`. Until it does, the wallet write is unconditional and the reversal tables do not exist |
| **The Stripe webhook URL is wrong in the dashboard** | Justin | Registered as `https://www.jessmove.com/v1/payments/stripe-webhook`. That host is the Next.js site and that path exists nowhere in this repo, so every event 404s. Change it to **`https://api.jessmove.com/api/stripe/webhook`**, confirm the signing secret still matches `STRIPE_WEBHOOK_SECRET`, then replay the failed events. `GET /api/stripe/status` now prints the correct URL |
| **The AI token rates are right** | Justin | `MODEL_TOKEN_RATES` in `packages/shared/src/ai-costs.ts` — list prices rounded up at $1 = £0.80. Check against real invoices; an under-estimate is a loss on every call. `AI_TOKEN_RATES_JSON` overrides without a deploy |
| Migration 0028 applied in production | Justin | Applies on the next boot. Until it does, an annual plan still grants the whole year at once |
| Stripe Price IDs still match the plans | Justin | Allowances changed; prices did not, so no Stripe Price needs recreating. Worth confirming the metadata still says the plan name |

**Why an agent cannot close these.** Outbound HTTPS from the build
sandbox to `jessmove.com` and `api.jessmove.com` is refused by the
environment's network policy — `CONNECT tunnel failed, 403`. That is a
policy denial, not an outage, and it is not to be worked around. Any
claim about production behaviour made from inside this sandbox is a
guess, and should be written as one or not written.

---

## Why no payment has ever granted anything

The Stripe endpoint for Jess Move is registered as
`https://www.jessmove.com/v1/payments/stripe-webhook`. Both halves are
wrong:

- `www.jessmove.com` is the Next.js site on Vercel. The NestJS API is a
  separate deployment at `api.jessmove.com` — see `apiBase()`.
- `/v1/payments/stripe-webhook` exists nowhere in this repository. There is
  no such route and no rewrite in `apps/frontend/vercel.json`. The
  controller is `@Controller('stripe')` + `@Post('webhook')` under
  `setGlobalPrefix('api')`, which is `/api/stripe/webhook`.

So every event has hit the frontend and 404'd. What follows from that:

- **`invoice.paid` is the only event that grants ACU, and it has never
  arrived.** No subscription has ever granted allowance.
- **`payment_intent.succeeded` credits top-ups, and it has never arrived.**
  No top-up has ever credited.
- **`checkout.session.completed` links a Stripe customer to an account.**
  It has never arrived, so `stripe_customers` is empty — which means a
  refund for an existing customer still cannot be matched to a wallet even
  after the URL is fixed, until that member transacts again.
- Signup and payment conversions were never counted, independently of
  whether the pixel IDs are set.

It also corroborates the ACU finding from earlier: the observed balance
reconstructed exactly as free tier plus staff grants, with no subscription
component. There was none to have.

The fix is a dashboard change and cannot be made from here. `GET
/api/stripe/status` now returns `webhookUrl` — the absolute URL, built from
`API_PUBLIC_URL` and `WEBHOOK_PATH` so the two cannot disagree. It used to
report only a path, and a path is not enough to get right.

Stripe retries a failed event for about three days, so anything older than
that is gone; the recent ones can be resent from the Events tab once the
URL is corrected.

---

## What a launch audit could not test from here

The audit that produced the fixes above ran against the release candidate
on a local instance with a real Postgres. These are the areas it could not
reach, and none of them should be read as passing:

| Area | Why | Who can close it |
|---|---|---|
| Anything on production | `CONNECT tunnel failed, 403` — the environment refuses jessmove.com and api.jessmove.com by policy | Justin |
| Load, stress, soak, p95/p99 | No production-like environment to load; local figures would be meaningless | Justin |
| Backup restoration | No production backup is reachable. **A backup that has never been restored is not a verified backup** | Justin |
| Rollback | Never exercised against a real deployment | Justin |
| Monitoring and alerting | None found in the repository. There is no error tracker, no uptime check, no alert routing, and no assigned responder | Justin |
| Cross-browser and device | Only Chromium is available here; Safari, Firefox and real mobile untested | Justin |
| Email, SMS and WhatsApp delivery | No SMTP credentials; every issue renders and is recorded as `sandbox` | Justin |
| Accessibility | No screen-reader or keyboard-only pass was run | Justin |
| The 31 dependency advisories | 16 high, mostly Next.js (SSRF in rewrites, middleware bypass, DoS). Patched versions require a major upgrade from Next 14 | Justin |

**No rate limit on `/blog/views`.** Forty unauthenticated writes in a row
were all accepted. It costs no AI, so it is not a denial-of-wallet — it is
analytics pollution and a spam surface. The humanity doors are limited;
this route is not behind one.

---

## The December 2026 security sweep

A deliberate hunt across the whole system — authorisation, injection,
secrets, cryptography, uploads, headers, redirects, transport, money and
dependencies. Most of it came back clean, and the clean parts are worth
naming because they are the reason the findings are few:

- **SQL** is parameterised everywhere. The handful of interpolated
  fragments (`${COLUMNS}`, `${sets}`) are code constants and allowlisted
  column names, never request values.
- **Uploads** sniff the actual bytes, refuse a declared MIME that does
  not match them, strip EXIF, and store under a `randomUUID()` key. No
  stored HTML can be served from the API origin, and `nosniff` is set on
  every response regardless.
- **The session token** is HMAC-SHA256 with one construction and no
  algorithm field, compared in constant time after a length check. Action
  tokens bind the action name, so one cannot be replayed as another.
- **Passwords** are scrypt (N=16384, r=8) with a 32-byte salt and the
  parameters stored beside the hash.
- **Headers** set nosniff, `no-referrer`, `frame-ancestors 'none'`,
  `default-src 'none'`, COOP, CORP, Permissions-Policy and two-year HSTS,
  with `X-Powered-By` removed.
- **The barcode lookup** strips every non-digit before the code reaches
  an outbound URL, so there is no SSRF there — a thing worth checking and
  worth recording as checked.
- **No secrets are committed.** The only matches are documentation
  placeholders and the detection patterns in `journeys.mjs`.

Three findings, all now closed.

### 1 · An open redirect on the three billing routes

`/stripe/checkout`, `/stripe/topup` and `/stripe/portal` took
`successUrl`, `cancelUrl` and `returnUrl` from the request body under
`@IsUrl({ require_tld: false })` — which accepts any URL anywhere — and
handed them to Stripe, which redirects the member there after the
payment or the billing session.

So the member finishes paying and lands on somebody else's page, one step
after a screen about their card, on a journey that began here. Nothing in
it looks wrong, and a page in that position can ask for the card again and
be believed. `@SelfOnly` does not help: the request is the member's own
and correctly authenticated, with one field of it chosen by somebody
else. `SameSite=lax` does not help either; it stops a cross-site POST
carrying the cookie, not a URL the member's own client was persuaded to
send.

`isPlatformUrl` in `packages/shared/src/origins.ts` now decides it, by
**parsing** the URL rather than matching it — `https://jessmove.com@evil.example/`
and `https://jessmove.com.evil.example/` both have host `evil.example`,
and both would pass a careless `startsWith`. Credentials in the URL are
refused outright. Checked in the DTO *and* again in the service, because
the DTO guards the HTTP boundary and the service guards the Stripe call,
and a value that leaves the platform carrying a member with it should be
checked where it leaves.

Proven at runtime as a signed-in member: four hostile targets refused
with 400, and `https://www.jessmove.com/account` passing the URL check
and failing afterwards on Stripe not being configured — that difference
is the proof the check ran rather than refusing everything.

### 2 · A session cookie whose `Secure` flag failed open

`secure: process.env.NODE_ENV === 'production'`. One missing or misspelt
environment variable and the `.jessmove.com` session cookie goes out
without `Secure`, so the browser attaches it to any plaintext http://
request to any subdomain — on a café network, to whoever is listening.
Nothing asserted the flag and no response body shows it, so it would have
been wrong silently and indefinitely.

It is now decided from the request's own hostname: secure unless the
request demonstrably arrived at localhost. That is the fail-safe
direction — too strict is noticed in a second, too loose is noticed by
somebody else. Set and cleared through one options helper, so a logout
cannot write a cookie whose attributes differ from the one it replaces
and leave the live one in the browser.

Proven with `NODE_ENV` **unset**, the exact condition that used to drop
the flag:

```
localhost    HttpOnly; SameSite=Lax
api.jessmove.com    HttpOnly; Secure; SameSite=Lax
```

### 3 · Thirty-eight dependency advisories

Down to 26, and the critical one gone. `cross-spawn` (command injection),
`ws` (DoS), `protobufjs`, `tar`, `glob`, `minimatch` and `terser` raised
to the release carrying the fix, each inside its own major. **Next.js
15.5.28 → 15.5.29** for an SVG rejection bypass in image optimization —
the only one of them on a public request path.

Three are deliberately not forced, with the reasons written into
`package.json` beside the overrides: 22 `tar` advisories need tar 8 and
`@capacitor/cli@8.5.1` declares `^7.5.3`; `glob` needs 14 and
`@nestjs/cli@11.0.24` pins 13.0.6 exactly, and `nest build` is how the
API is compiled. Both are build-time only and neither is reachable from a
request. Breaking the build that ships the fix is not a security
improvement.

### A security check that cried wolf

Found while verifying the above. The adversarial probe's SQL-injection
assertion read a **hardcoded** database name, so pointing the API at any
other database made `psql` fail — and a psql that cannot connect took the
same branch as a dropped table and announced **"SQL injection
succeeded"**. It now reads `DATABASE_URL`, counts the tables actually
present, and treats "could not reach the database" as its own answer,
which is a warning rather than a pass or a catastrophe. A check that
reports the most alarming finding it has for an environmental reason is
dismissed the first time and dismissed again on the day it is right.

**What this sweep did not cover.** Anything only a running production
host can answer, which this environment cannot reach; the authorisation
*logic* inside a correctly guarded route; whether a service leaks across
accounts beneath a correct guard; and the 30 routes in H-12, which are
still a decision rather than a finding.

---

## An open door can no longer be added by forgetting

Built 1 December 2026. `auth.guard.ts` contains this line, and everything
below follows from it:

```ts
if (!needsAuth && !needsAdmin) return true;
```

A route carrying none of `@Protected`, `@AdminOnly` or `@SelfOnly` is
public — to anybody, permanently, in every environment. Correct for
`/api/health`; catastrophic for anything holding a member's record. No
type breaks, no test fails, and nothing in the toolchain can tell the two
apart, so the security of 199 routes rested on remembering a decorator
while writing the two hundredth. This platform has already paid for that
twice: the Stripe Billing Portal route took a customer id from the
request body with no session, and `19e15fd` closed two more.

`pnpm check:routes` now enumerates every route and what guards it, and
`route-guards.test.ts` fails the build on any route that is neither
guarded, nor self-enforcing, nor recorded as a decision.

| | 1 Dec | 12 Dec |
|---|---|---|
| `@AdminOnly` | 57 | **58** |
| `@SelfOnly` | 23 | 23 |
| `@Protected` | 0 — exported, used by nothing | 0 |
| undecorated, refuses in the handler | 19 | **37** |
| public on purpose, reason recorded | 68 | **79** |
| **awaiting a decision** | **30** | **0** |

**H-12 is closed, and twenty-one of the thirty were never open.** The
census matched one hardcoded helper name, `this.session(`, so every route
in the falls and growth-engine controllers was listed as unchecked for
calling a helper named `me()` that does the same job; four more called
`who()`, which delegates the refusal one hop; five — the whole food log —
called `requireWho()`, which resolves through `who()` and throws itself;
two wrote the refusal inline instead of borrowing it. The check was
measuring the shape of the code rather than what it does, and the cost
was twenty-one routes sitting on a list of things nobody had examined,
which is exactly the noise that makes such a list get ignored.

It now reads each controller, finds the helpers that resolve a session
**and** refuse an anonymous caller — directly or through another helper,
closed to a fixed point — and credits only routes that call one. Eight
were genuinely public and are recorded in their own groups with reasons:
the measurement beacon, the referral-code lookup, the metered visitor
surface, the media capability URL and the two push removals whose token
is itself the credential.

**One was wrong.** `GET /api/blog/analytics` returned the view summary
and the post leaderboard to anybody who asked. The blog being public does
not make its performance public, and nothing on the site calls it — it
carries `@AdminOnly()` now, and `smoke.sh` asserts the 401 rather than
dropping the check, because a check deleted for failing is a check that
stops noticing when the guard comes off again.

`awaitingDecision` is empty and the test asserts **empty**, not "no worse
than thirty". A baseline that tolerates thirty unexamined routes will
hold thirty unexamined routes forever, because nothing ever fails.

Confirmed by breaking it: softening one controller's session helper now
reports all five of its routes as open, by file and line.

**"Ours" is decided in one place.** The CORS check kept its own apex-and-www
list and its own subdomain regular expression, and the billing fix was
about to add a second pair meaning the same thing. Both now call
`isPlatformOrigin`. Behaviour is deliberately unchanged and pinned by a
decision table written before the refactor, and checked live: our origins
answered with the header, `evil.example` with none.

**The runtime default is deliberately untouched.** Flipping the guard to
refuse-by-default would change a hundred genuinely public routes in one
commit — the kind of change that takes a platform down to fix something
not yet broken. The default can no longer be *extended* instead, which is
the same protection with none of the blast radius.

**The census is verified against the framework, not trusted.** It parses
controller files, so it was checked against Nest's own route table: boot
the API, read every `Mapped {...}` line, diff. **199 for 199, no
differences.** It also asserts its own completeness — every HTTP
decorator it counts must appear in the output, because a census that
silently skips a route reports a clean API while the skipped route is the
open one.

**Its own first defect was the one it exists to find.** Scanning only
upwards for decorators missed every route in the newsletter controller,
which writes `@Get('console')` *above* its `@AdminOnly()`. The report was
one step from asserting that anybody could send email to the whole list.
Nest puts a method's decorators in one contiguous run and does not care
about their order; it is now read in both directions. A security check
that cries wolf is spent the first time it does it.

**The assertion that matters most is the least obvious one.** Nineteen
routes are safe only because their handler calls a private `session(req)`
that throws `UnauthorizedException`, and six controllers each keep their
own copy. Change one to return `null` — a reasonable-looking refactor
while adding an optional-session route — and every route in that
controller opens at once, with no decorator changed and nothing in the
diff that looks like security. So the mechanism the census *claims* is
checked rather than trusted, which is the difference between a census and
a guarantee.

Each assertion was confirmed by breaking it: a helper that stops throwing,
a new undecorated `:userId` route (the failure names the file and line),
and a stale entry in the decision file. All three failed the suite.

**What this does not do.** It proves no route is *unintentionally* open.
It says nothing about whether a guarded route's logic is right, whether a
service leaks across accounts beneath a correct guard, or whether a
dependency has a hole. It is one defect class, closed properly.

---

## Watch list

**The API has not deployed since 19 August 2026. Root cause found and
fixed; the fix is unverified in production.**

Read from the repository's own deployment records, since production is
unreachable from here. Every push fires two Vercel projects. `jessie-move`
has succeeded every time. `jessie-backend` last succeeded on
**2026-08-19 (218cc58)** and has failed on every one of the ~90 deployments
since — eight weeks, including every commit of this session.

The cause was not a bad commit. The first failure, `080256b` on 22 August,
touched no build configuration at all. The backend project had nothing
Vercel could deploy: no `framework`, no `outputDirectory`, no `public/`, and
no function under `api/`. The build command compiled `dist/` and the
platform then had nothing to serve.

The belief that made it look finished is written down in the repository.
`apps/backend/src/setup.ts` said: *"on Vercel the platform's NestJS support
finds `src/main.ts`, builds it, and runs the same listening server as a
function."* Vercel has no NestJS preset, and nothing calls `listen` on a
serverless platform. That sentence is corrected in the file.

Fixed here by giving the project the entry point it never had:
`apps/backend/src/serverless.ts` builds the same application through the
same `configureApp`, calls `app.init()` instead of `app.listen()`, and
returns the Express request handler; `apps/backend/api/index.js` is the one
function Vercel looks for; `vercel.json` rewrites every path to it.

Proven locally, served exactly as the platform serves it — the function
required through `api/index.js`, handed `(req, res)`, never listening:
**smoke 85/85**, security headers present, `X-Powered-By` gone, and the
Stripe webhook verified over the raw bytes (a correctly signed event → 201,
one tampered byte → 400, a replay → `duplicate`). Raw body survival was the
real risk in the change and it is the thing most directly proven.

**The API deployed on 06e3779, 18 October 2026 — the first successful
`jessie-backend` deployment since 218cc58 on 19 August.** Sixty days, and
~90 consecutive refusals in between.

That is Vercel's own deployment record, not a claim about behaviour.
**Deployed is not yet proven serving:** outbound HTTPS to api.jessmove.com
is refused by this environment's network policy, so three things remain
unverified from here and each is one request from anywhere else:

```bash
curl -s https://api.jessmove.com/api/health | grep -o '"shortCommit":"[^"]*"'   # expect 06e3779
bash scripts/smoke.sh https://api.jessmove.com/api                              # expect pass=85 fail=0
curl -s https://api.jessmove.com/api/auth/status                                 # expect configured: true
```

The third is the one that bites. Without `AUTH_SECRET` in the project's
environment the API answers perfectly and registration and login are off,
which from outside is indistinguishable from nobody signing up. The other
five capability reports — `push`, `mail`, `stripe`,
`accounts/storage`, `db` — each name their own missing variable the same
way; `docs/DEPLOY.md` has the loop that reads all six.

Also unverified and separate: whether jessmove.com is aliased to the
`jessie-move` project's production deployments. `/status` answers that from
a browser now, naming the site's build beside the API's.

### 20 November 2026 — the first outside evidence, and it is bad

Stripe reported a **live-mode** webhook endpoint failing:
`https://api.jessmove.com/api/stripe/webhook`, 34 attempts since
**17 November 19:16 UTC**, and it stops sending on **26 November**.

This is the first thing that has ever told us how that host behaves from
outside, and it says: **it does not answer.** Stripe classifies delivery
failures, and the email says *"34 requests had other errors"* — not
"returned a 4xx" and not "returned a 5xx". No HTTP status came back at
all, which rules out three things that would each have produced one:

- the wrong `whsec_` on the deployment (that is a 400 — proven below),
- the domain serving the site instead of the API (404),
- deployment protection refusing anonymous callers (401/403).

What is left is DNS, TLS, or the alias: `api.jessmove.com` is not
resolving to, or not terminating TLS for, the `jessie-backend` project.
`06e3779` deployed on 18 October and this record said then that
**deployed is not proven serving**. Thirty-three days later something
outside finally asked, and the answer is no.

**The endpoint's code is not the fault, and that is established rather
than assumed.** Driven locally with real Stripe-scheme signatures, every
case behaved: a signed `checkout.session.completed` → 201; an event type
the platform ignores → 201 (a 4xx here is precisely what makes Stripe
retry for days and then disable an endpoint, which is what the email
threatens); a forged signature → 400; no signature header → 400; a replay
timestamped an hour ago → 400; the same event delivered twice → 201 both
times with no second money. `/api/stripe/status` also reports the URL
Stripe is calling, character for character.

`scripts/verify-live.sh` now answers the question this incident asked.
It used to say "either the domain does not resolve to this project, or
the deployment is not running" — two guesses — while curl already knew
which, and it was being discarded with `2>/dev/null`. It now names the
wall: DNS, connection refused, timeout, TLS, or an HTTP status with an
empty body. It also POSTs the webhook route directly, because every other
check here sends a GET and Stripe does not: an unsigned POST is refused
at signature verification before anything is read or written, so **400 is
the healthy answer**, while 404/405 means this host is not serving the
API, 403 means something in front is refusing anonymous callers, and a
2xx would mean the endpoint accepts unsigned payment events and is an
emergency. Each branch was exercised: 400 against the real API, 404
against the frontend host — which is the live "domain points at the site"
case — and connection-refused against a dead port.

One branch cannot be reached from here and is handled on purpose. Every
external host in this container answers `curl (56) CONNECT tunnel failed,
403`, healthy or not, so the script says in as many words that this is
**not a verdict on the host** and that the run proves nothing either way.
A tool whose whole job is diagnosing an unreachable host must not let
the development container's own network policy read as an outage.

**Root cause, from the owner's build log. One line of `vercel.json`, and
nothing in the application.**

The project uses Vercel's **backend framework preset** for Nest. It wants
neither a serverless handler nor a static directory: it searches the output
directory for `src/main.*`, `main.*`, `app.*` or `server.*` and runs it as
a listening server. `nest build` emits `dist/main.js`, and the project was
pointing the preset at a directory with none of those in it:

```
Error: [BUILD_FAILED] No entrypoint found in output directory: "public"
```

`"outputDirectory": "dist"` is the fix, and the whole of it. Reproduced
byte for byte locally by running `npx vercel build --prod` with
`framework: "nestjs"` in the project stub, then fixed and verified the same
way: build completes, one function at `functions/index.func` whose handler
is `apps/backend/dist/main.js`, the catch-all routes every path to it with
the path preserved by a `request.path` transform, and that artefact — run
as the platform runs it — serves **smoke 85/85** including multi-segment
routes.

**Three things were wrong that I added while guessing, now removed.**

- `api/index.js`. Its presence alone makes the builder emit
  `{"src": "^/api(/.*)?$", "status": 404}` **ahead of** the catch-all — a
  404 over the entire API, since every route sits under the `api` prefix —
  and builds a second 22 MB copy of the application. Build green,
  deployment serving nothing.
- The catch-all `rewrites`. The build log says why: *"Internal rewrites in
  backend framework projects now route requests using the rewritten
  destination path."* Every request would have arrived at the literal path
  `/api`, which this application 404s.
- `src/serverless.ts`, and the comment in `setup.ts` that justified it.
  **That comment was right and I was wrong.** It said Vercel's NestJS
  support finds `src/main.ts` and runs the listening server; I deleted it
  as a false belief and wrote the opposite into the file, a commit message
  and the state of play. The preset exists. `main.ts` is the only entry
  point, as it always was.

Worth keeping from the wreckage: `npx vercel build --prod` needs no account
and no token, and the `framework` field of the `.vercel/project.json` stub
**must match the project's real preset** or it answers a different
question — with `null` it reported `STATIC_BUILD_NO_OUT_DIR`, which is a
genuine error for a contract this project does not use. Four commits were
spent fixing that error. The log was always the shorter path.

**Superseded below. Kept because being wrong in a recorded way is the point
of this file.**

The deadlock was that nobody here could read the build log. It turns out
nobody needed to: `npx vercel build --prod` runs the platform's real build
and detection pipeline locally, offline, with no account and no token — it
only wants a `.vercel/project.json`, and a stub with null settings is
enough to make it reason exactly as the platform does. Run from a clean
checkout in `apps/backend`, it said:

```
Error: [STATIC_BUILD_NO_OUT_DIR] No Output Directory named "public" found
after the Build completed. Update vercel.json#outputDirectory to ensure
the correct output directory is generated.
```

With a build command and no framework, Vercel treats the project as a
**static** build. It compiles `dist/`, looks for a static output directory,
finds none, and refuses the deployment — **before it ever builds the
function under `api/`**. That is why eight weeks of commits made no
difference, and why both earlier fixes were no-ops against it: the first
never got to run, and the second was never the problem.

So two things were wrong, and both had to be fixed:

1. **No serverless entry point** (668ac18). Real, and necessary — without
   it there is nothing for the platform to serve even once it gets that
   far.
2. **No output directory.** `vercel.json` now declares
   `"outputDirectory": "public"`, and `apps/backend/public/index.html` is a
   real page rather than a placeholder: the root of an API host is
   somewhere people land, and a 404 there reads as an outage. It links the
   three endpoints that answer without credentials.

Proven with the platform's own builder, from a clean checkout of tracked
files: **build completes**, the function is produced at
`.vercel/output/functions/api/index.func` (22 MB, well inside the limit)
with `dist/serverless.js` and the whole module graph traced into it, the
catch-all route compiles to `^(?:/(.*))$ → /api`, and the static page's
security headers compile to exactly `/` and `/index.html` and not to any
API path.

Then proven end to end against **that built artefact** — the handler named
in `.vc-config.json`, loaded from inside the `.func` directory, which is
the bytes Vercel uploads: **smoke 85/85**, including a two-segment route.
That last check matters: `api/[...path].js` was tried first and the builder
compiled it to `^/api/([^/]+)$`, a single segment, which would have 404'd
`/api/body/pathways` while passing `/api/health`. A deployment that half
works is worse than one that fails, and only running the builder found it.

The same technique confirmed the site: its build completes and `sw.js` is
now present in `.vercel/output/static`, where it has never been before.

**7372465 was refused too, and that now says something definite: the
project is not reading `apps/backend/vercel.json`.**

The local probe passes on exactly the tree that was pushed — build
completes, function produced, artefact serves 85/85. The platform refuses
the same tree. Those two facts together mean the platform is not using that
configuration, which is a project setting and not a file.

Narrowed as far as evidence allows, and no further:

- A build run at the **repository root** fails with the identical error,
  `STATIC_BUILD_NO_OUT_DIR`. So "Root Directory is the repository root"
  produces exactly the signature observed.
- But the timing argues against it. The root `build` script builds the
  packages, the backend **and** the frontend; the site alone takes ~78
  seconds from commit to a success record, while every backend failure
  lands in 36–40 seconds. Too fast to have built the frontend first.
- Which fits a project that fails **before building anything** — a Root
  Directory pointing at a path that does not exist being the obvious way
  to do that, and one that also explains eight weeks of identical failures
  and every file-level fix being a no-op.

**A root `vercel.json` shim was considered and rejected.** It would fix the
"root is the repository root" case, and the repository root is read by any
project pointed at it — including the site, if it were ever pointed there.
`vercel.json` overrides dashboard build settings, so that shim could take
the one deployment that works and make it serve the API's static page
instead. The evidence says the site is rooted at `apps/frontend`; it does
not say so strongly enough to risk the only thing that is live.

So this one cannot be closed from inside the repository, and saying
otherwise would be the fourth guess in a row. Two ways to finish it:

1. **Set the `jessie-backend` project's Root Directory to `apps/backend`**
   (Settings → Build and Deployment → Root Directory), with "Include files
   outside the Root Directory" on, which a pnpm workspace needs. Everything
   else is already proven correct against the platform's own builder.
2. **Put a Vercel token in the environment** and this becomes finishable
   here rather than described: `vercel pull` prints the project's actual
   Root Directory — ending the guessing outright — and `vercel deploy
   --prebuilt` ships the artefact that has already passed 85/85, after
   which `scripts/smoke.sh https://api.jessmove.com/api` proves it from
   outside.

**What is still not proven, and what would disprove it.** The deployment
itself. Everything above was verified against the platform's own builder
and its own output artefact, which is as close as this machine gets; it
does not prove that the upload, the alias and the runtime environment then
behave. Two things remain conditional on the project's settings, both
visible in one screen of the dashboard and neither inspectable from here:

- **Root Directory must be `apps/backend`.** If it is not, that
  `vercel.json` is never read and none of this applies. The equivalent
  holds for the site: its Root Directory must be `apps/frontend`, and the
  evidence says it is, because a zero-config build at the repository root
  would find no framework and fail the same way the backend did — and the
  site has been succeeding.
- **"Include files outside the Root Directory" must be on**, as any pnpm
  workspace needs. `scripts/embed-sql.mjs` reads `db/migrations` at the
  repository root, so if it is off the build fails loudly rather than
  quietly shipping a backend with no migrations. That is the right way
  round, and it is worth knowing it is the failure to expect.

Two earlier candidates are closed. ~~Cron jobs against the plan~~ — ruled
out by experiment: both crons were removed as the only changed variable
(0c86b58) and the deployment was refused identically. The daily blog cron
is back, since a daily schedule is accepted on every plan; the half-hourly
nudge sweep stays out until the plan is known, not as a theory about this
failure but because it is the one setting here that is unsafe under an
unknown plan, and `docs/DEPLOY.md` says how to restore it.

Still open and independent of all of the above: whether jessmove.com is
aliased to the `jessie-move` project's production deployments, and which
host answers api.jessmove.com. `/status` now answers the first from a
browser — it names the site's own build beside the API's, so a stale site
is visible rather than inferred.

**The energy band is released. Reviewer: Justin Nseya, platform owner.
18 October 2026. Not a clinician.**

`ENERGY_BAND_RELEASED = true`, on the owner's explicit instruction, after
the gate was raised twice and reaffirmed. The standing rule — nothing an
agent writes about health reaches a member without a named human reviewer —
is satisfied: there is a named person who reviewed it and decided.

Recorded precisely rather than generously, because this flag will be read
later as evidence of something: **a clinical review has not happened.** An
earlier draft of the flag's own comment asked for a clinician, and that bar
was not met. It is still worth meeting, and it is still outstanding.

What the reviewer is accountable for, stated so the record is concrete:

- a floor of **1,500 kcal** that is never crossed, named before the ceiling
  and labelled as a floor so a skimmer cannot read it as the target
- a deficit capped at the lesser of **0.5 kg/week and 1% of body weight**
- anchored on the member's **own recorded intake** over at least **seven
  confirmed days** — never on a formula, never on a figure the client can
  assert
- **the refusal copy**, which is the larger part of the surface: seven of
  the eight possible answers are a refusal, so those sentences are what
  most members actually receive. `under_18`, `not_opted_in`,
  `pathway_not_reducing`, `reduction_not_permitted`,
  `condition_needs_clinician`, `bmi_below_healthy_range`,
  `not_enough_record`, `record_may_be_incomplete`,
  `already_at_safe_minimum`
- the day colouring, which has **no red state** — `green`, `amber`, `grey`,
  and an unfinished low day reads as `early` rather than as failure

Proven before release: 14 days of ledger at 2,600 kcal returns 2,050–2,325
against the floor; an unconfirmed log, a 15-year-old, a declared type 1
diabetes and a BMI of 17.4 are each refused with a different reason.

Fixed as part of releasing it, and worth more than the release:
`reductionPermitted` — the gate on whether somebody may be told to eat less
at all — was being asserted by the browser as `true` on every request. It
is now read from `PATHWAY_DEFINITIONS` server-side. Harmless while the
surface was off; not harmless from the moment it was on.

**The live site has never had a service worker. Found and fixed here.**
`apps/frontend/vercel.json` ended its build command in `next build` rather
than the package's own `build` script, so `scripts/stamp-sw.mjs` never ran
on Vercel. That script is the only thing that writes `public/sw.js` from
its template, and `sw.js` is generated, not committed — confirmed by
building from a clean checkout of tracked files, where the old command
produces neither `sw.js` nor a build stamp and the corrected one produces
both. `app/pwa.tsx` registers `/sw.js`, so on jessmove.com that
registration has been asking for a file that is not there: no offline
shell, no cached assets, and nothing for a push to wake.

Covered by `deployable.test.ts`, which fails if the command ends in a bare
`next build` again. Proven locally to the extent it can be: clean checkout
→ corrected command → both files present → `next start` serves `/status`.
Not proven on Vercel, like everything else on this list.

**`/status` now says which build of the site is answering.** It reported
the API's commit and not its own, so "is the new work live?" had no answer
anybody could look up — which is the question that started this. The site
stamps itself from the same script and the same commit as the service
worker, and the first row of the status table is now the site's own build
beside the API's.

**Two FoodLens guard classes are declared and never thrown.**
`FalsePrecisionError` and `ForbiddenClaimError` are exported from
`packages/foodlens/src/confidence.ts` and nothing in the repository
constructs either. The behaviour they describe is real — `estimate()`
returns a range from a visual source and `evidenced()` collapses to a
figure only for a verified one — so this is not a safety hole. It is a
claim trap: the names invite "it throws rather than guess" into a
marketing page or an ad, and that sentence would be untrue. Either make
them throw at the boundary where a caller asks for an exact figure from
an estimate source, or delete them and keep the behaviour.

**Nineteen body agents are specified and none of them runs.**
`BC_AGENTS` in `packages/body-command` describes nineteen agents —
orchestrator, adiposity interpreter, composition protection, plateau
intelligence, root-cause investigator, dynamic adherence and the rest.
The only code that touches it is `GET /api/body/agents`, which returns
the list. Nothing executes, and the entire body subsystem never calls
the AI gateway: `body.service.ts` imports no gateway and makes no model
call. That is not a fault — deterministic first is the right order — but
the catalogue reads as a running system and it is a published one.

What *is* real, and it is the hard half: nine pathways, eight blocking
signals, fourteen escalation signals, nine guardian powers, eight
prohibited mechanics, `assessSafety` that can only narrow, and C6 —
a minor gets `metrics: null` with consent set true, proven against the
running service. Plus `interpretAdiposity`, which never reads BMI in
isolation, and `trendFrom`/`warningsFor` for rate of change.

The gap between those two lists is the whole body roadmap. The agents
that need no model at all — minimum effective change, plateau
classification, adherence ranking, micro-movement timing — are the ones
to build first, because they are ranking and arithmetic over data the
platform already holds.

**`acu_grants` is a dead table, and it is the one with the constraints.**
Found while reading a screenshot of a real account. `0001_core.sql`
defines `acu_grants` with `amount integer CHECK (amount > 0)`,
`remaining integer CHECK (remaining >= 0)` and
`CONSTRAINT remaining_within_amount CHECK (remaining <= amount)` — three
database-level promises about allowance. Nothing reads or writes it. The
live wallet is `app_wallets.data`, a whole-wallet jsonb snapshot guarded
by `version` (0004, 0027), and jsonb enforces none of those three.

So "nothing may mint ACU allowance" is currently a property of
`WalletService` only. The comment at `wallet.service.ts:659` says
`remaining` is capped at the grant amount, and it is — in JavaScript.
That is exactly the arrangement this file's own rule warns against: a
CHECK is a promise that survives a refactor of the service that makes
it, and this one does not exist where it would survive.

Two things to decide, and both are architecture rather than a patch, so
neither was done while chasing the display bug above. Whether the wallet
moves onto the relational table it was designed for, or whether the
constraints move onto the jsonb it actually uses — a CHECK on
`app_wallets` asserting no grant in `data` has `remaining > amount` is
a few lines and would close the minting hole tomorrow. Either way, drop
the dead table or start using it. Two ledger schemas where one is
unreachable is the duplicate architecture the refusals list forbids.

**ACU balances accumulate in floating point.** 49.099 + 50 evaluates to
99.09899999999999. The account page renders through `toLocaleString`,
which rounds to three fraction digits, so a member sees 99.099 and the
display is not wrong. The residue is orders of magnitude below a penny —
1 ACU is 1p — and it has no path into a Stripe charge, so this is
recorded rather than fixed. It matters only if ACU ever become
directly refundable in cash, at which point the wallet should hold
integer thousandths rather than floats.

**One backend test failed once and has not failed again.** A recursive
`pnpm test` reported `# fail 1` on a single run; eight subsequent full
runs reported 942 passing and 0 failing, and the failing subtest's name
was not captured. So there is a flaky test in `apps/backend/test` and its
identity is unknown. That matters more than it looks: a suite that fails
one run in nine teaches everybody to re-run it, and the habit of
re-running a red suite is how a real regression gets shipped. Next time
it appears, capture the output — `pnpm test 2>&1 | tee /tmp/t.log` and
read the `not ok` line — rather than re-running to see if it clears.

**The sales deck's figures are a snapshot, not a live read.**
`docs/sales/` holds the corporate deck, its generator and a table mapping
every claim on every slide to the file it came from. Slide 7 and slide 9
name four things as *not built* — a trend series, sedentary-risk
distribution, a return-on-investment model, and single sign-on with
directory sync. Single sign-on is a contracted inclusion of the
organisation plan that exists nowhere in the code, which is exactly why
the slide says so. If one of the four gets built, move it across in the
deck and in that table. If a figure changes and the deck does not, the
deck is quoting an invented number with a provenance attached, which is
worse than no deck.

**The editorial pipeline now writes for being quoted, not only ranked.**
The bar moved from 80 to 90 and three things were added that decide
whether an article is extractable at all. Everything downstream of a
search box takes a passage rather than ranking a page — a featured
snippet, an AI overview, an assistant asked a question — and an article
that opens by setting the scene has nothing to take.

- **An opening answer is a blocker.** 25–90 words before any heading,
  containing the phrase, written to stand alone when quoted.
- **`FAQPage` structured data**, from pairs the agent must now return.
  Rendered visibly as well as in the markup: structured data describing
  content a reader cannot see is hidden markup by every search engine's
  guidelines, and penalised.
- **The named reviewer reaches the structured data** as `reviewedBy`. It
  is the one E-E-A-T signal this platform can make truthfully and most
  cannot, because the review is a clinical safety control rather than a
  workflow step — `posts` has a CHECK refusing a published row without
  one. `author` becomes a `Person` only when a person wrote it; a
  manufactured byline is worse than the lost signal.

Three gaps closed alongside it. **Every page declared
`twitter: summary_large_image` and no image existed anywhere** — no
`opengraph-image`, no static file, no `images` key — so every share into
Slack, WhatsApp or LinkedIn arrived as a reserved blank. There is now a
generated card per article, typographic rather than a stock photograph of
somebody stretching. **`/llms.txt`** describes the site to an assistant
in the form the convention expects, generated from the same registry the
sitemap reads. **`robots.txt` names the assistants explicitly** —
`GPTBot`, `ClaudeBot`, `PerplexityBot`, `Google-Extended` and the rest —
which changes no permission the wildcard already gave and makes it a
decision somebody has to argue with rather than a default that gets
tightened by accident.

**A real linking defect, found on the way.** `renderBody` applied
`max: 6` per paragraph with `exclude` computed from that paragraph alone,
so no state crossed a paragraph boundary and a twelve-paragraph article
could link `/micro-movement` twelve times. `autoLinksFor` documents "one
link per destination" and the rule held inside each call while the
article as a whole broke it. One budget now spends top-down across the
article, and it scales with length — `linkBudgetFor` at seven per
thousand words, floored at four and capped at fourteen, because density
is what a reader notices and that is a rate rather than a count. Proven
against a rendered article: one link per destination in the body, with
the cluster's own navigation link separate and deliberate.

**The platform could not take money, and nothing reported it.**
`/stripe/checkout`, `/topup`, `/portal` and `/subscription/:userId` were
complete — `@SelfOnly` guarded, priced from `PLAN_DEFINITIONS`, covered by
a webhook that is idempotent about money — and **no code in the
application called any of them**. The homepage advertised Premium at a
monthly price with a button reading "Start free" that created a free
account. There was no path from anywhere on the site to a payment.

Now wired into the account panel: Upgrade, Manage billing and a £5 top-up.
The checkout URL is always taken from our own API's response — a URL
assembled on the client is one somebody else can assemble too — and a
deployment without `STRIPE_SECRET_KEY` says "payments are not switched on
for this deployment yet" rather than offering a button that fails.
Proven: both routes refuse an unauthenticated POST with 401, and
`/stripe/status` reports `secretKeyConfigured: false` here, which is what
the honest UI state reads.

**`scripts/find-unreachable.mjs`, and why it is a different question.**
`find-unwired` asks whether an export is consulted; `admin-guard` asks
whether a route is guarded. Neither asks whether a member can get to the
thing, which is the failure that has cost the most here — the native
bridge, calendar permission, push in the app and now payment all
compiled, typechecked and passed every test while being unreachable.

It maps all 181 routes against every call the site makes, and against the
endpoints `/developers` publishes as a product, since those are reachable
by a third party by design. 113 are reached; 68 are not. Getting the tool
honest took three passes and each correction is recorded in it: matching
helper names missed `api(\`/auth/${mode}\`)` and reported `/auth/login`
as dead on a site that plainly logs people in; exact shape comparison
missed wildcards on the client side; and the character class stopped at
`encodeURIComponent(`. A reachability audit that cries wolf is worse than
none, because the second false positive is when somebody stops reading it.

**Nine member-facing routes remain unreachable, reported not fixed.** Four
are a complete profile subsystem — `autosave` with optimistic concurrency,
`commit`, `media`, and an `as/:viewer` visibility preview — while the
account panel uses `/auth/me` instead. That is two profile implementations,
and choosing between them is an architecture decision rather than a wiring
job. Five are the wearables connection flow, which cannot be reached
because no provider can be connected yet — the same fact
`PROVIDER_AVAILABILITY` publishes on `/wearables`.

**The corpus editing pass is done, and what is left is only the lexicon.**
Scores went from 0–65 to 50–100: three articles at 100, three at 75, two
at 50 — and those numbers are now arithmetic rather than judgement, since
a lexicon blocker costs 25 and nothing else is firing. `blog.test.ts`
asserts exactly that: zero non-lexicon findings on every article, and a
score equal to `100 - lexicon × 25`. A regression names itself.

The root cause was the same on all eight and worth recording: **every
article had zero occurrences of its own target keyword**. The phrases were
assigned as search targets and the prose was never written to them, which
is why `title.keyword`, `answer.keyword` and `keyword.density` fired
together everywhere. Fixed by editing the writing to say what the article
is actually about — titles now carry their phrase inside 30–62 characters,
ledes open with it, descriptions sit under 158, and every article links
to four real pages including its cluster pillar. No keyword was changed to
match weak prose.

**The lexicon exemption, scoped to the blog and narrow by construction.**
All eight corpus articles now score 100. The lexicon was doing two jobs:
stopping the product saying "burn fat" to a person, which is what it was
written for, and stopping the platform writing about its own rules, which
it was never meant to do — but `seoAudit` is the blog's gate and the check
lives inside it. Five essays failed on four terms, every one a mention:
`a number labelled "body fat"` explaining what C6 forbids, `No "you lost
your streak" message` quoting copy that will never be sent, and
"safeguarding failure" three times.

A person now declares the mention, per term, per article, in writing. Four
guards make it narrow rather than merely convenient:

- **A model cannot reach it.** `SeoAgentService` calls
  `assertEditorialSafe`, which throws before the audit is consulted and
  has no notion of an exemption. The path that produces copy at scale is
  exactly as absolute as it was; a declaration can only cover prose a
  person wrote and a named reviewer cleared.
- **Never a title or a description.** Those travel without their article
  into a search result, a social card and `llms.txt`. This guard cost a
  real edit: `why-the-streak-forgives` had "guilt" in its description and
  the description was rewritten rather than the guard widened.
- **Void under `strict`.** Anything a minor or a later-life reader may see
  gets the absolute list, whatever is declared. The strict additions —
  body, shape, size, compete, beat, rank — can never be exempted at all.
- **A stale declaration is a finding.** A permission for a word the
  article does not contain is a gate held open for prose to grow into.

`lexicon-exemption.test.ts` attacks each one, and the title guard was
mutation-tested: weakening it to honour declarations made the test fail,
which is the only evidence that it is testing anything.

**Still not fixed, deliberately: nothing on the corpus.**

The lexicon findings are the interesting half. These are engineering
essays *about* the rules: one is titled "A photograph cannot tell you the
calories", another argues about what counts as a safeguarding problem, a
third is about removing guilt from a streak. The lexicon exists so the
product never says "burn fat" to a member, and no regular expression
separates *using* a term from *framing somebody with* it.

The rest is ordinary and would be a morning's editing: titles that do not
contain their target phrase, descriptions outside the 110–158 window, two
internal links where four is the floor, and ledes that do not name the
phrase they answer.

Not fixed here on purpose. Closing it means either rewriting eight
human-reviewed articles or widening the exemptions on a safety control,
and both are the owner's call rather than a passing test's. The new FAQ
pairs *are* held to the lexicon and pass it — two answers were reworded
during this work rather than the list being touched.

**The public site was audited for claims, and three were not true.**

*The status page was fiction.* Twelve services with hardcoded `state`
values, each carrying a thirty-day history built from `up(30)` with
invented `degraded` days, under a heading reading "Live availability for
every part of the platform" — and three incident write-ups with dates,
resolution times and detail ("Partner has acknowledged; we will update
daily") describing events that had never happened. A status page is the
page somebody opens when deciding whether to rely on this, and again
during an outage; invented uptime there is worse than no page, because a
missing page tells you nothing and a false one tells you something wrong
with confidence. It now checks `/api/health` per request and reports
three things it can see, lists what is built but unmonitored as
*unknown*, names what is in build, and says plainly that there is no
incident history yet. `/api/health` gained a real database check — it
connects rather than reading a flag, because a green tick sourced from
configuration is the same failure in a smaller box.

*The wearables table offered seven integrations, none connectable.*
Columns for scopes, transport, privacy and lag, and no column for
availability. Two need an app that is in neither store, three need OAuth
credentials nobody has provisioned, one is a partner programme, and
Samsung Health has no client code at all. The API agreed with the page —
`connectionInfo` returned `ready: true` for on-device providers, which
was true about the server and false about the world. `MOBILE_APP_RELEASED`
is now the single fact both read, and flipping it on store-release day
corrects the API, the table and the copy together.

*An unmeasured business figure sat on the B2B page.* "This week — 68% of
enrolled employees completed at least one movement break", unlabelled. No
organisation has run a cohort. A buyer would have carried it into a
procurement document. Now marked as illustrative.

Checked and found honest: `/communications` (the `wired` flag is real and
SMS and WhatsApp are false), the homepage completion chart (the Jess Move
bar is explicitly an outline because it has not been measured), and the
absence of any store link or testimonial anywhere.

Still worth a human eye: the homepage cites 11% and 4% for generic
reminder apps as "Measured" with no source named. It is a claim about
other products rather than this one, and no citation could be added from
an environment that cannot reach the research.

**Settled, on the owner's instruction.** The two below were held back as
money decisions and have now been made.

*The free tier.* `LENS` was `frontier_llm`, so a FoodLens photograph cost
25 ACU and a 50-ACU free month bought two of them. `LENS` is now
`mid_tier_llm` (5 ACU a photograph on the default provider) and
`FREE_TIER.acusPerMonth` is 150. A free month is thirty analyses and
premium is 119. The 4x protection multiple is untouched and holds at
every model, so no margin moved; the real provider cost of a whole free
trial is £0.75. The pinned test now asserts what the allowance *buys*,
because pinning the number is how this broke silently the first time.

*The calendar.* Built as an on-device import rather than a server-side
OAuth integration. Google Calendar OAuth would have added a third vendor
and, more importantly, would have made "your calendar titles never leave
your device" false — the sentence the landing page and the whole
/industries argument rest on. `.ics` is parsed in the browser; the parser
never reads SUMMARY, DESCRIPTION, LOCATION, ATTENDEE or ORGANIZER, which
is asserted against its own source. Known limits, stated rather than
discovered: `RRULE` is expanded for weekly and daily only, and a named
`TZID` is treated as local time.

*What the free tier no longer hides:* `FREE_TIER` is 50 ACU a
month for two months. Measured against the real rates now in
`ai-costs.ts`, one FoodLens photograph (2,600 in / 500 out) costs 25 ACU
on `claude-opus-5` — which is what `LENS` asks for, since its
`modelClass` is `frontier_llm` and `AI_DEFAULT_PROVIDER` is anthropic.
**A free trial is two photographs.** On `claude-sonnet-5` it is ten; on
`gemini-2.5-flash`, fifty. Premium at £5.99 buys 23 opus photographs a
month against a product that invites one per meal.

Three levers, none of which an engineer should pull alone: change
`LENS.modelClass` to `mid_tier_llm` (a quality decision), change
`AI_DEFAULT_PROVIDER` (same), or raise `FREE_TIER.acusPerMonth` (a CAC
decision — 500 ACU a month costs about £1.25 of real provider spend per
free signup). The 4× protection holds at every model, so none of them
touches margin. Nothing has been changed here.

**The native application is written and has never been compiled.**
`apps/mobile` is a Capacitor shell — not a React Native rewrite, because
the web app is thirty routes and a 7,500-line design system and a second
implementation would be a second product to keep correct. The contract
(`packages/shared/src/native.ts`) and the seam
(`apps/frontend/app/native.ts`) are tested and shipped; the plugin's
TypeScript typechecks. **The Swift file and the four Kotlin files have
never been through a compiler** — there is no macOS, no Xcode and no
Android SDK on the machine they were written on, only Java and Gradle.
Treat the first `xcodebuild` and the first Gradle build as the first real
check of them. Neither app has been run on a device.
`apps/mobile/README.md` carries the build runbook, the required
Info.plist strings and manifest permissions, and the two things most
likely to cause a store rejection.

**Android motion is now written, and is shaped by the platform rather
than by preference.** Android has no synchronous "what is happening now"
call: activity recognition is a subscription over a `PendingIntent`, so
`MotionSubscription` registers, `ActivityTransitionReceiver` receives and
`MotionStore` holds the last arrival across a process death.
`readMotion` reads that store. Three rules carry the risk, and only the
last is testable here:

- an ENTER is stored and an EXIT clears, because "stopped driving" does
  not say what replaced it;
- `FLAG_MUTABLE` is required on the `PendingIntent` from Android 12, and
  its absence fails silently as permanent `unknown`;
- a transition-reported state is judged on `continuingSince` rather than
  on the three-minute sample window — the event is old while the state is
  current — with `MAX_CONTINUING_STATE_MINUTES` (six hours) as the
  ceiling. That constant lives in `packages/shared/src/native.ts` and is
  tested precisely because the Kotlin producing it cannot be.

The safety argument for six hours: `ContextService` blocks on `driving`
and `cycling` only, so a stale blocking state over-blocks (silence, the
safe direction) and a stale permissive state fails exactly as `unknown`
already fails. Staleness here can cost a block that would have been
missed anyway; it cannot cause a wrong one.

Also fixed on that path: `requestPermissionForAlias("motion", …)` had no
`Permission` declaration and no `@PermissionCallback`, so the request
would have thrown rather than prompted and the JavaScript promise would
never have settled. Both are now present.

**The iOS side, and five ways it would not have worked.** The Swift was
conventional and wrong in ways a compiler would not have caught, so the
checks are structural — `native-bridge.test.ts` reads the two platform
files:

- **`CAPBridgedPlugin` was missing.** Capacitor 6 replaced the
  Objective-C `CAP_PLUGIN` macro with that protocol. Without it the app
  compiles, links, installs, runs — and the bridge sees no methods, so
  every call fails as "not implemented". Nothing on iOS worked.
- **`capabilities.health` was permanently false.**
  `authorizationStatus(for:)` reports *share* authorisation and this app
  requests `toShare: nil`, so it could never return `.sharingAuthorized`.
  Now derived from `getRequestStatusForAuthorization`, which answers the
  only question HealthKit will answer — whether the sheet has been shown.
  It cannot report whether a read was granted, by design, so the honest
  meaning is "asked", and a read returning nothing is the safe failure.
- **iOS motion had the bug Android was just fixed for.**
  `CMMotionActivity.startDate` is when a state began — hours ago for
  anybody at a desk — and it was being sent as `observedAt`, so every
  reading older than three minutes failed the staleness window. The
  product's core user always read `unknown`. iOS now answers in the
  Android shape: `observedAt` now, `continuingSince` the start, and a
  six-hour query window because CoreMotion returns activities that
  *started* inside the range.
- **The permission sheet contradicted the public disclosure.** The Swift
  asked for six HealthKit categories;
  `PROVIDER_DEFINITIONS.apple_health.requests` publishes four, and
  `judgeSample` refuses the other two on arrival. `NATIVE_HEALTH_SCOPES`
  is now the one source, `toIngestBatch` refuses a scope the provider is
  not declared to request, and the test reads both platform files to check
  they match. Android had the mirror fault: it requested Health Connect's
  `HeartRateRecord` — the beat-to-beat series `NEVER_INGESTED` says nobody
  asks for — and never read `workouts` at all. Now
  `RestingHeartRateRecord` and `ExerciseSessionRecord`.
- **Sleep counted awake time as sleep** and double-counted a watch and a
  phone recording the same night — fourteen hours for a seven-hour night,
  feeding a readiness score. Both platforms now exclude `awake` and merge
  overlapping intervals.

**Two things made every grant useless, on both platforms.** The device
calendar had no request path anywhere, so `capabilities.calendar` could
never be true, so the button offering it was never rendered — a built,
shipped, unreachable feature. And `installHost` resolved capabilities
once at start-up, so a member who granted HealthKit got `true` from the
prompt and found reads still refused until the next cold start. The cache
now refreshes after any request and on return to the foreground.
`requestHealthAccess` and `requestMotionAccess` also no longer race a
4-second timeout against a human reading a permission sheet — a false
refusal looks like a considered answer.

**The bridge was never installed, and would have shipped that way.**
`capacitor.config.ts` sets `server.url` to the deployed site, so the
webview loads www.jessmove.com and no JavaScript from `apps/mobile` is
ever fetched. `installHost()` — written to publish `window.JessMoveNative`,
which `app/native.ts` then looked for — was exported and called from
nowhere, and could not have been called anywhere. Health, calendar,
motion and push registration would every one have returned exactly what a
browser returns, in the app built to provide them, with every test in
this repository passing and nothing failing loudly.

What makes it work was already there: `JSExport.getPluginJS` on Android
and a `WKUserScript` at document start on iOS both inject
`window.Capacitor.Plugins.JessMoveNative` into whatever page the webview
loads, one function per declared method, before the site's first line
runs. So `app/native.ts` reads that global — a global, not an import, so
the web build still has no Capacitor dependency — and `<NativeBridge />`
in the root layout is the thing on the site that asks. The dead plugin
bundle (`index.ts`, `web.ts`) is deleted; `definitions.ts` stays as the
contract the structural tests read.

Proven here: in a browser, `window.Capacitor` is undefined and every
caller behaves as before. Against a faithful simulation of what Capacitor
injects — the exact shape `getPluginJS` generates — the effect runs,
`capabilities()` is called across the bridge, the answer validates through
`usableCapabilities`, and the push tap listener is wired. That is not a
device, and it is the closest this environment can get.

**Notifications reach the installed app, which they could not before.**
Web Push was finished and correct — RFC 8291 against the spec's own test
vector, a real VAPID signature, a service worker, a scheduler — and
reached only browsers. A Capacitor webview has no `PushManager`, so
`account-panel.tsx` checked for one, found nothing, and told members
notifications were unsupported inside the application built to deliver
them.

- Migration 0031 adds `device_push_tokens`, a separate table rather than
  a nullable half of `push_subscriptions`, because the two are not the
  same guarantee: Web Push encrypts to the device and the service relays
  bytes it cannot read; APNs and FCM can read the alert. That is why the
  body stays a movement name and a duration, and why nothing about a
  health reading, a symptom, a measurement or a wallet balance goes
  through either.
- `apns.logic.ts` and `fcm.logic.ts` are the senders, without an SDK, on
  the same rule as the Stripe client and Web Push. iOS goes to Apple
  directly — Apple publishes the endpoint, and routing it through
  Firebase would put a vendor in the path for no capability. Android has
  no alternative to FCM, which is already approved.
- `PushService` stays the only door. The scheduler, account deletion and
  the admin test call one method and the fan-out happens behind it.

Three things would each have made it deliver nothing. The scheduler
aborted every run on `push.configured()`, which names the VAPID keys
alone — a deployment with APNs and FCM but no VAPID would have skipped
every member and reported "push is not configured". The candidate query
joined `push_subscriptions` for a time-zone offset, so a member whose
only device was the app had none, was dropped by the join, and was never
considered — native delivery would have addressed nobody. And that join
multiplied windows by devices; the offset is now reduced per member
before it.

**Caught by this repository's own guard, and it was a real hole.**
`admin-guard.test.ts` failed on `/push/device` taking a `userId` with
nothing checking it — anyone could have bound a device to another
member's account and received their prompts. Now `@SelfOnly` and a
required id. It is not the same case as `/push/subscribe`, which is
deliberately open: a Web Push endpoint is itself the capability, issued
by the browser, while a device token is bound to a member by the claim
alone. Proven: an unauthenticated registration is refused 401 and writes
no row.

Also fixed on the way through: `subscriptionsFor` never selected
`utc_offset_minutes` although `StoredSubscription` declared it, so every
subscription it returned looked offset-less; and the service worker had
no `tag`, so two Snaps stacked instead of the later replacing the
earlier — which matters because the earlier one describes a window that
has closed. Both native transports collapse on the same key.

Proven here, against real Postgres: registration through the guarded
endpoint, an app-only member becoming a scheduler candidate, the fan-out
running, and the failure naming the actual cause — "1 app device(s)
registered and none could be reached: apns not configured". Unproven:
any actual delivery. There is no Apple key, no Google service account and
no device in this environment, so what is asserted is everything decided
before the request leaves — signatures verify against their own keys, the
claims are what Apple and Google require, and every response code maps to
the right action. Getting the last of those wrong has the longest tail: a
dead token treated as retryable means pushing at an uninstalled app
forever, and a live one treated as dead unsubscribes a member who did
nothing.

Unproven until a device runs it: that a notification arrives on a locked
phone and its tap opens `/account`; that a real drive produces `driving`;
that force-stopping the app and reopening it re-subscribes rather than
answering with a state frozen at the force-stop; that the HealthKit sheet
lists four categories; and that granting in system settings and returning
works without a reload.

**The old note, kept because it is still the shape of the gap.** `apps/`
was `backend` and `frontend`.
That forecloses background motion sensing, on-device calendar access,
HealthKit, Health Connect, and reliable iOS notification delivery for
anyone who has not added the PWA to their home screen — and `/wearables`
names Apple Health and Health Connect. Declared movement windows are the
honest substitute for a scheduling signal; they are not a substitute for
the health integrations the page claims.

**SMS is catalogued and has no gateway.** `CHANNEL_DEFINITIONS.sms` said
`wired: true` on the strength of an env var nothing read, so
`resolveDelivery` was routing breach notifications and clinical red flags
to a channel that cannot carry them. It is now `wired: false` and drops
with a reason. Connecting a gateway is a new vendor decision.

**Two documents disagree about where the API runs.**
`docs/BACKEND-RUNBOOK.md` §5 deploys it to Vercel as a second project;
`docs/DEPLOY.md` §3 deploys it to Google Cloud Run. Only one is true, and
it decides which dashboard `STRIPE_SECRET_KEY` and
`STRIPE_WEBHOOK_SECRET` belong in — a secret set in the wrong one is
invisible and refuses every webhook with a 400, which is a shape this
platform has already been in. Settled by
`curl -sI https://api.jessmove.com/api/health` and reading the headers;
then delete whichever section is wrong. Cannot be settled from this
environment, which the network policy refuses that host.

**Pricing is now stated, not hedged.** `/` and `/get-started` said
"indicative pricing, confirmed at launch" under a heading that read
"Published, not quoted". The hedge is gone and the page now stands
behind the figures in `packages/shared/src/core-concepts.ts` — the same
ones the Stripe checkout charges. Two things follow that a person, not a
test, has to settle: whether the consumer prices are VAT-inclusive as UK
price-display rules require, and whether the business is willing to be
held to £5.99 and £12.99. Reverting is one sentence if not.

**There is still no social proof anywhere on the site.** No testimonial,
no named customer, no logo, no photograph of a person, and no measured
outcome. This is recorded as a gap rather than filled: inventing any of
them on a health product would be worse than the gap. The 62% conversion
figure is the platform's target and is now drawn as one.


**One unreproduced backend test failure.** During the design pass a
recursive `pnpm test` reported `807 pass / 1 fail` with an
`ERR_ASSERTION`, and the failing subtest name was not captured before the
output scrolled. Five subsequent runs — two recursive, three of the
backend suite alone — were `808 pass / 0 fail`. It is recorded here
rather than dismissed: an intermittent assertion in a suite that talks to
Postgres is the shape a race has. If it reappears, capture the subtest
name before doing anything else.

---

## Every test run printed seventy warnings

Fixed on 15 November 2026. `MODULE_TYPELESS_PACKAGE_JSON` fired once per
file: Node parsed each `.ts` as CommonJS, failed, and reparsed it as ESM,
noting the cost each time. The noise was the smaller half — a warning
that always fires is a warning nobody reads, and this one sat above every
test result in the log, where a real warning would have had to compete
with it.

**Node's own advice breaks the application.** It suggests adding
`"type": "module"` to the package's package.json; the backend compiles to
CommonJS in `dist/` and the API loads it with `require()`, so declaring
the backend package ESM stops the server starting — at boot, in
production, from a change that looks like housekeeping.

The declaration is scoped instead to the seven directories holding `.ts`
sources and tests, where Node's nearest-package.json lookup finds it and
the compiled output does not. The frontend takes it at the package root,
which is safe there: its only `.js` files are the service worker and its
template, which browsers fetch over HTTP and the field does not reach.

`module-type.test.ts` holds the arrangement from both sides — the scoped
markers must exist and carry an explanation, and the four packages that
compile to CommonJS must stay silent about their type. The dangerous fix
was applied and watched failing. Zero warnings now, with typecheck,
both builds and 1,093 tests passing, and the API verified booting and
serving from the compiled CommonJS afterwards.

---

## The live scanner was broken in production

Fixed on 15 November 2026, from a screenshot of a phone. The camera
opened, the permission was granted, the stage rendered with its reticle
— and the picture went nowhere. A black rectangle.

Four lines of ordinary-looking React. The `<video>` is rendered only
while `live` is true, and the stream was assigned on the line *after*
`setLive(true)`, before the render that creates the element. So
`videoRef.current` was null, the assignment sat inside an `if` that
silently did nothing, and the element mounted with no stream. No error,
no console warning, no failed request, nothing in a log. It had never
worked.

The stream is now handed over by the `<video>`'s **ref callback**, which
fires the instant a node is attached and again whenever one is replaced.
An effect keyed on `live` — what this was fixed to first — closes only
the original case: it runs once per change of `live`, so if React ever
replaces that node while `live` stays true, the effect does not re-run,
its cleanup has already set `srcObject` to null, and the new element
lives out its life empty. The ref callback has no such gap. `play()` is
allowed to be refused and says so rather than being swallowed, and the
element carries `autoPlay` beside `muted` and `playsInline`, the
combination every browser accepts for an inline preview.

**The stage now watches itself.** A stream that is open is not a
picture. A watchdog polls while the preview is meant to be showing one
and, where the browser offers `requestVideoFrameCallback`, counts
*presented frames* rather than trusting `readyState` — because a camera
taken away mid-shop (the phone locks, a call arrives, another app opens
it) leaves the last frame in the element with every property still
reading healthy. If no frame has arrived 2.5 seconds after the camera
was asked for, or frames stop arriving later, the stage says so over
itself, points at **Photograph a barcode** (which needs no permission
and is unaffected), and prints the state it is in — element size,
`readyState`, paused, whether a stream is attached, the track's state,
the frame count and the site build id. That line is readable in a
photograph of the screen, which is how this gets reported.

The message is **on** the stage, never under it. The earlier version put
camera notes four hundred pixels down the page, below the buttons and
off the bottom of a phone screen, so even a `play()` refusal would have
been reported to nobody.

**No unit test could reach this.** It needs a browser, a camera and a
mounted component. `pnpm verify:scanner` drives it with a synthetic
camera and asserts three things the earlier version did not:

- the element's **rendered box** is non-zero. `videoWidth` is the size of
  the *stream*, not of the element — a video laid out at zero height
  carries a perfect 640×480 stream and shows nothing.
- the stage's **pixels actually move**, by screenshotting it twice 700ms
  apart and requiring the bytes to differ. Every property can read
  correctly over a black rectangle; this is the one check a still
  cannot satisfy.
- when there is no picture, the stage **says so** — the check stops the
  camera track the way a real one is taken away and requires the
  explanation to appear. Without it the watchdog could be dead code and
  every run would still be green.

Each was confirmed by breaking it: laying the video out at zero height
(`rendered box: 300x0`, pixels unchanged, FAILED — and the earlier
version of this check would have passed it), and disabling the watchdog
(`says so when it stalls: false`, FAILED).

**What is still not known.** A phone on 15 November still showed a black
stage after the ref fix, with no note, with the button reading "Stop
scanning" — so `getUserMedia` resolved and `play()` did not reject. Two
causes were tested from here and **disproved**: a stale cached bundle
(the service worker treats `/account` as personal and never caches it,
and `/_next/static/` is content-hashed, so there is no stale path) and
the aspect-ratio layout (the video measures 358×269 at phone width in
real Chromium). The remaining candidates need the device, which is what
the on-screen diagnosis is for.

A rate-limited registration exits 2 with the reason rather than failing:
the door policy counting attempts per connection is its abuse control
working, not a finding about the scanner.

---

## The shelf scanner reads four things, never one

Built and proven on 15 November 2026. **Not live.**

The scanner showed a product's front-of-pack bands and its declared
allergens. It now reads four axes, and keeps them apart.

**Nutri-Score, computed rather than copied.** The official algorithm
applied to the panel on the packet, so every point is attributed to the
nutrient that earned it — a letter nobody can interrogate is a verdict,
and "it is a D because of the sugar" is the only version that changes a
purchase. Computing it also means a product the database has never
graded still gets one, which matters most for own-brand and reformulated
lines. Where the database does publish a grade, both are shown and
disagreement is reported rather than smoothed over.

It is the **2017** algorithm, named on every result. The 2023 revision is
real and this is not it; implementing it from memory would produce a
number that looked official and was not.

**Processing (NOVA), additives and origin** are the three things
Nutri-Score is explicit about not seeing, and they are reported beside it
rather than folded into it. Additives are named in English with what each
one does; the six colours requiring a hyperactivity warning carry the
regulator's own words, and that warning is never behind a disclosure.
Origin separates ingredient origin, manufacturing place and markets sold
in, because a list of markets is not a provenance and is routinely
presented as one.

### Additives that a scientific body has classified

Flagged, and deliberately not alarming. Seven additives carry a published
classification: aspartame, sodium nitrite and nitrate, titanium dioxide,
BHA, potassium bromate and cyclamate. Each names the body, the exact
classification, the year, what it means, **what it does not mean**, where
it stands with the regulator today, and whether it is authorised here.

`meansNot` is a required field rather than a footnote, because **hazard
is not risk** and that is the most misread distinction in this subject.
IARC judges whether a substance can cause cancer under any conditions at
any dose, not whether it does at the amount in a tin — Group 1 holds
processed meat and sunlight alongside asbestos, and Group 2B holds
aspartame alongside aloe vera extract and pickled vegetables. An entry
reading "possibly carcinogenic" and stopping there would be true, useless
and frightening, on a platform read by ten-year-olds and by people with
health anxiety.

So a classification always travels with its current status, tested: the
aspartame card carries IARC's 2B *and* JECFA's unchanged acceptable daily
intake from the same month, with the dose in cans. Both are true and only
the pair is honest.

They are presented apart from the legal label warnings, because the two
are different in kind. A regulatory note is wording the law compels onto
a packet — that keeps the amber treatment. A classification is a body's
published view, often decades old and usually alongside an unchanged
authorisation, so it reads as a citation with the body and year leading.
One red box for both would turn "same group as pickled vegetables" into a
warning. An additive can carry both, and aspartame does.

Nothing is scored, ranked or given a traffic light. A severity ordering
would be this platform substituting its own judgement for a regulator's —
the composite verdict `NEVER_CLAIM` forbids, wearing a lab coat — and a
test pins the field list to stop one arriving.

Two defects were caught by reading the output rather than by a test
failing. The summary asserted "all approved for use here" without
checking, which was **false** on an imported loaf carrying potassium
bromate and flatly contradicted the entry below it; authorisation is now
a checked fact and leads the summary when something is not permitted. And
titanium dioxide was marked unauthorised here when it is banned in the EU
and **still permitted in Great Britain** — telling a shopper a legal
product was contraband is a worse error than saying nothing.

### Why there is no single number

`NEVER_CLAIM` forbids a composite health score, and these four would be
the obvious thing to average. They are not commensurable: a tin of
chickpeas from Italy with no additives and a dull Nutri-Score is a
different proposition from a sweetener-heavy drink that scores B, and one
number would rank them and be wrong. Four axes also fail more honestly —
each can be absent on its own, and "not declared" is useful where a
composite quietly scoring it as average is not.

The comparison rule is enforced rather than footnoted. `mayCompare`
refuses a cross-category comparison, and the basket tallies letters
**within** each scoring table — a drink's B and a cheese's B were
produced by different tables and do not rank against each other.

### Three bugs this work found, two of them already shipped

**`Per100gDto` required the four front-of-pack figures**, directly under a
comment arguing that a required field turns a partial label into a
rejected scan — which applied only to the other three. A record carrying
fat but no salt was rejected outright.

**The scanner spread its whole scan object into the basket request**, so
`found`, `brand`, `note` and the allergen fields went too, and
`forbidNonWhitelisted` refused the lot. Every real shop returned 400 and
showed no trolley totals at all.

Both arrived in the D-006 fix, which was verified against eight malformed
payloads and one valid one — none of which was the payload the scanner
actually sends. `basket-contract.test.ts` now compares the keys one file
sends against the keys the other declares, and both defects were restored
and watched failing.

**"Chickpeas in water" was graded A by definition.** The category match
read the product name, and `water` is the one category that
short-circuits the whole algorithm. "Tuna in spring water" and "Peaches
in water" would have gone the same way. Water is now read from the
category tags alone.

A fourth was found by the feature itself: olive oil computed D where the
database published C, because the official allowance crediting olive,
rapeseed and walnut oils on the fruit line was described in a comment and
implemented nowhere. The reconciliation is what surfaced it.

**And four more, on 16 November 2026, found by running the lookup
against real records rather than fixtures.** The water fix above was
right about the name and wrong to stop there: the router was still a
word search across the category tags *and* the name joined into one
string, and every remaining defect was the same shape — a word matching
inside something that meant the reverse of itself.

- **`plant-based-foods-and-beverages`** is one of Open Food Facts' own
  root tags, carried by a very large share of plant foods. "beverages"
  inside it put tinned pulses, pasta and spreads on the **drinks**
  table, where sugar is penalised from 1.5 g instead of 4.5 g. Those
  grades were systematically too harsh, on a lot of products. This is
  the big one.
- **`unsweetened-beverages`** contains "sweetened", so bottled water was
  sent to the drinks table by the tag saying it has no sugar.
- **`low-fat-foods`** contains "fat", so a low-fat yoghurt was scored as
  an added fat — by the tag saying it is low in fat.
- **`nut-butters`** contains "butter", so a hazelnut spread was scored
  against olive oil and margarine.

The category decides which table is used, and the tables are not
variations of each other — getting it wrong does not shade a grade, it
answers a different question. It is now read from category tags by whole
segment, never by substring; the product name is consulted for one thing
only, the flavoured-or-sweetened override on a water; and the OFF root
tag is dropped by name, because no suffix rule can tell it from
`carbonated-beverages`. A record whose tags decide nothing is scored on
the general food table and the agreement line says so when the published
grade disagrees.

Sixteen assertions pin it, including "Cheese & onion crisps" is not a
cheese, "Coffee cake" is not a drink and "Macaroni cheese" is not a
cheese — all of which the name search got wrong. Confirmed by removing
the root-tag filter and watching the suite fail.

### Proven

Twenty-three unit tests on the algorithm, aimed at the four places an
unofficial implementation reliably goes wrong: salt not converted to
sodium, a drink scored on the food table, an oil scored on absolute
saturates, and protein rescuing a product the rule says it must not. Each
costs a grade or two and produces a plausible number.

Checked against realistic records for a cola, an olive oil, tinned
chickpeas, children's sweets and an ungraded own-brand granola: three
agree with the published grade, and the fourth disagreement is the
2017-versus-2023 sugar table, reported as such.

The five grade chips are measured in CI against the published 4.5:1
floor. White on the official E red is 4.15:1 — enough for large text,
short of this platform's own floor — so the foreground is near-black and
the background stays the official colour, because a house-styled E would
be a different label wearing the same name.

### Not proven

Nothing is live.

**A real Open Food Facts response has now passed through this code.**
`pnpm check:barcode` ran against live data on 15 November 2026 from a
session whose environment allows the host — exit 0, six checks passed,
all thirteen field names confirmed real, including the seven added for
the processing, additive and origin readings. It is not in CI, because it
depends on a free community database being up and a red build caused by
somebody else's outage teaches people to ignore red builds; run it after
changing the `fields=` list, and otherwise occasionally.

It failed first, and both defects were in the verification: the presence
test counted an empty string as present, and it asserted a field on a
product that legitimately lacks it. Both are written up under H-11.

No new vendor: Open Food Facts was already the source and the four
readings come from fields the lookup was fetching and discarding. The basket's per-item readings are client-supplied and
validated rather than re-looked-up server-side — a trolley may hold two
hundred items, and re-reading each would turn one request into two
hundred outbound calls against a free community database. Nothing is
stored and nothing reaches another member.

### An absence of data is not a finding

Fixed on 16 November 2026, from a scan of a Nando's sauce on a phone.
Two instances of one error, both in the direction that flatters the
record.

**Additives read "None declared" when nobody had entered the
ingredients.** Open Food Facts does not transcribe an additive list from
the packet — it *derives* `additives_tags` by parsing the ingredients
text. A record with no ingredients therefore returns an empty array
rather than a missing field, and reading that array on its own turns
"nobody has typed in what is in this" into "this product declares no
additives". It is the one line a shopper avoiding an additive would act
on, and it would be acting on nothing. The screenshot carried three
independent signs the ingredients were never entered — no processing
group, no allergen list, no origin — and the additives axis alone
presented the gap as a result. `additiveReading` now takes whether the
record has an ingredients list, and an empty list without one reads as
not declared.

**Origin counted as read when the only geography was where it is sold.**
`source` was set to `open_food_facts` whenever `countries` was filled
in, so a record carrying nothing but "sold in France" counted as an
origin axis that had been read — while the sentence directly above it
said "No origin declared". The summary contradicted its own detail.
Where a product is sold is still kept and still reported, because the
sentence explaining why it is not an origin is worth saying; it is no
longer an answer to the question the axis asks.

Both fed `axesRead` and the trolley's `read` tallies. That record now
reads **0 of 3**, with the summary "a nutrition panel and nothing else",
where it previously claimed 2.

A third, found while fixing them: the frontend's additives chip chose
between "Not declared" and "None declared" by matching a **prefix of the
sentence underneath it**, so the whole distinction rested on prose
nobody would think to keep stable — and the new wording would have
broken it silently. It reads `source` now. The basket payload sends the
additive list only when one was declared, so `read.additivesListed`
keeps its meaning without a contract change.

Pinned by two tests, each confirmed by breaking the fix and watching
them fail.

---

## Trend intelligence

Built and proven, on 10 November 2026, from the Trend Intelligence AI
build specification v2.3. **Not live** — it has never run against
jessmove.com, and this machine cannot reach it.

### What was folded in, and what was not

The specification describes a standalone, multi-tenant, resaleable engine:
installations, entitlements, metering, a React console, signed OCI images,
optional self-hosted GPU inference, Python and FastAPI. That product was
**not** built, by decision. This platform is one product with one tenant,
and a second multi-tenant API architecture inside it would be duplicate
architecture with no customer on the other end.

What was missing here, and is now built:

| Specification | Here |
|---|---|
| §5 observations with provenance | `trend_observations`, four first-party source families, windows kept separate from ingestion time |
| §5 detection and scoring | `packages/shared/src/trend-intelligence.ts` — log lift, MAD-robust z, both count gates, opportunity (25/25/20/15/15), confidence (35/25/20/20) |
| §6 the Growth Brief | `growth_briefs`, versioned, expiring, one active per topic, approved by a named person |
| §6 actions, approvals, outbox | `growth_actions`, `growth_action_approvals`, `growth_action_outbox` — payload-hash-bound approval, author ≠ approver, compare-and-set write, rollback |
| §10 experiments and outcomes | `trend_experiments`, `trend_outcomes` — hypothesis frozen at approval, `inconclusive` a first-class verdict |
| §21 conformance | TI-01, TI-03, TI-04, TI-05, TI-08 covered; `pnpm verify:trends` runs 34 checks end to end |

What was reused rather than rebuilt: `AGENT_REGISTRY` and
`isToolPermitted` for agent authority, `seo-autopilot.logic.ts` and
`seoAudit` for the SEO channel, `POST_STATUSES`/`canTransition` for the
review gate, `ViewEvent`/`aggregateViews` for first-party outcomes,
`funnel_events` for signals, `NotEnoughData` for insufficient evidence.

### The refusal

The specification's §5 makes a score of 85 with a confidence of 85
"eligible for bounded automatic action", and §7 floats automatically
running a CTA variant on a tenth of eligible traffic. **Neither is built,
and neither will be.** On a platform where an agent writes about people's
bodies both are a draft-to-published edge, which is a clinical safety
control rather than a preference.

The band exists and earns attention instead: `priority_review` moves a
topic to the front of a reviewer's queue and does nothing else. It is
pinned in three places, so losing it takes three deliberate acts rather
than one careless one:

- `TREND_DECISIONS` is asserted by name in `trend-intelligence.test.ts`,
  and every member is checked against `/auto|publish|live|send|execute/`;
- the `trend_snapshot_decision_known` CHECK in migration 0036 refuses to
  store any other decision, so a change in the application fails at the
  database;
- `db/test/constraints.sql` proves that refusal on every `pnpm db:test`.

A live patch can touch exactly two columns — `title` and `description` —
on a page that is already published and already carries a named reviewer.
It needs an approver who is not its author, binds that approval to the
payload hash, re-checks every guard after the queue delay, writes by
compare-and-set, and is reversible. It cannot create a page, cannot
publish a draft, and `TrendsModule` imports nothing from the blog so it
cannot reach `publish()` at all.

### Embedded, not bolted on

The first version of this was an island: a module with its own endpoints
that nothing consulted, a brief no agent resolved, and observations that
only arrived if somebody posted them. That is not an engine, it is a
schema.

It now runs inside what already ran. The Vercel cron that has been hitting
`GET /api/blog/agent/autopilot/cron` daily since before any of this
existed now, on every tick:

1. **collects** — `CollectorService` reads `funnel_events` and
   `blog_views`, the two tables the platform has always written, and files
   them as weekly observations against the topic clusters the blog already
   organises itself by. No import, no endpoint call, no credential;
2. **scores** — `scoreClusters()` sweeps all twelve clusters, taking fit
   from `PLATFORM_CLUSTER_FIT`, intent from each cluster's own declared
   search intent, and readiness from whether a published, human-reviewed
   page exists in it to land a change on;
3. **resolves a brief** — and passes the audience, intent and prohibited
   claims into the SEO agent as fenced data, labelled in the prompt as a
   description that cannot change the rules above it.

No second cron. A second schedule is a second thing to forget, and there
was already a daily tick whose whole job is deciding what to write next.

Collection runs **before** the cadence check, so evidence accrues daily
even though drafting is weekly. Reading on only the weeks it writes would
build a baseline from one week in seven.

Two things make it safe to embed. `readEvidence()` swallows its own
failures and logs them — the writing must not depend on the reading, and
an intelligence layer that can stop the thing it was meant to improve is
worse than none. And `briefFor()` returns null on anything at all: no
brief, an expired one, an unapproved one, an error. Null means the agent
writes exactly as it did before, which is the specification's baseline
fallback and the normal case.

### Invisible, and checked

Nothing about this is visible to a member or a visitor. It is a control
layer, not a feature: the whole of its visible effect is that a page's
title reads better and an article got written about the right thing,
which from outside is indistinguishable from a good editor having a good
week.

That is not an aesthetic preference. The engine scores demand and decides
what the platform says about people's bodies; a member who could see it
could learn they are being scored. `trends-invisible.test.ts` asserts the
absence of a surface, which no other test here does — `admin-guard` asks
whether a route is guarded and `unreachable` asks whether it can be
reached, and neither asks whether a member can tell the thing exists:

- no frontend file reaches `/trends`, and none may acquire one;
- the engine's vocabulary appears nowhere a reader could see it;
- all eleven routes are admin-only, with no public write beacon — unlike
  the funnel next door, where a browser saying "somebody landed" is cheap
  and worthless to forge; writing an observation steers what the platform
  publishes about health;
- `TrendsModule` imports nothing from the blog, so `publish()` is out of
  reach, and `ActionsService` is not exported, so the write path has one
  door and it is the admin API;
- the collector reaches no network and reads no configuration beyond
  `DATABASE_URL`.

### One channel, honestly

`AVAILABLE_BRIEF_CHANNELS` is `['seo']`, narrowed during the embedding
from two. `organic_social` was removed on inspection: the only social copy
writer on this platform is the partner growth engine, which writes for
affiliates, bills their own allowance and carries their own brief.
Steering a partner's marketing with the platform's brief would be the
platform putting words in a customer's mouth, and it would be visible to
that customer. So it is not wired, and the channel stays unavailable until
the platform has a social writer of its own. `lifecycle` means emailing
real people and `paid` means spending real money; both stay reserved.

### Proven, and how

`pnpm verify:trends` — 41 checks, repeatable, seeds and cleans its own
fixtures. Most are refusals, because on this platform the refusals are
the feature. Seven of them fire the existing cron and check the engine
ran anyway:

> **It was not repeatable, and that cost twenty minutes on 16 November
> 2026.** It went red with `no topic earned a brief — []`, which reads
> like an engine regression and was not one. An earlier version of the
> embedded section seeded its post under a different slug, and its
> teardown was scoped to that slug — so when the slug changed, 223
> `blog_views` rows outlived it. They were still first-party evidence
> for `micro-movement`, flat across eight earlier weeks, and they
> diluted the week-over-week lift the section constructs until nothing
> cleared the threshold. Three facts isolated it: the check passed on a
> fresh database, passed twice consecutively, and passed again after
> smoke, money, recovery, fuzz, adversarial and db:test all ran first —
> so it was not the other suites. The seed now clears the evidence for
> the whole **cluster** rather than for its own slug, which also makes
> it survive its own future renames; `blog_views` was added to the
> teardown, whose omission is how those rows came to exist; and the
> failure message now names the counts and says where to look. Proved
> on the database that was failing: 223 rows cleared, 18 observations
> filed, the cluster earned its brief, 41/0, and green on two further
> consecutive runs.

```
the existing cron read the evidence without being asked to
27 observations filed from the platform's own tables
12 topic clusters swept
micro-movement earned a brief on first-party evidence alone
with no approved brief, the agent used baseline behaviour
a second tick refiles nothing — collection is idempotent
the run reached no public surface
```

One result worth keeping. Adding the engaged-reads family *lowered*
confidence from 85.8 to 82.4 and moved the topic from `priority_review`
down to `reviewable_brief`. That is correct: attention is context-only
and cannot corroborate, and it carries the lowest source quality. More
data made the platform less sure, which is what an honest confidence
score does and the opposite of what a dashboard usually does.

The scored sweep, from real first-party history:

```
opportunity 92.75  confidence 88.75  → priority_review
used   conversion       z of 5.19 on 64 observations.
used   funnel           z of 5.42 on 70 observations.
unused blog_engagement  No observations. Unknown, not zero interest.
unused support_topic    No observations. Unknown, not zero interest.
```

Proven: an exact replay is all duplicates; readiness of zero vetoes rather
than averaging away; a brief on a channel with no adapter is refused; an
unapproved brief does not resolve; a channel the brief does not allow
resolves to nothing; an unreviewed draft page cannot be patched; a field
outside the allowlist is refused by name; a patch cannot blank a field; a
reserved action kind is refused rather than half-attempted; an identical
proposal returns the same action; the author cannot approve their own
change; an approval for a different payload is refused; a concurrent
editor edit produces a conflict and the editor's words survive; the
approved text reaches the published page; rollback restores exactly what
was there; the audit trail names the approver and the final state.

Also proven: 26 unit tests on the arithmetic, including the
specification's TI-03 figures of 86.25 and 83.5 exactly, each confirmed by
mutating the implementation and watching the intended test fail. And 16
database constraints, including that no acting decision can be stored.

### What is not proven, and will not be from here

- **Nothing is live.** It has never run against jessmove.com.
- **One profile, not two.** The specification's G3 portability gate wants
  two dissimilar profiles with different locales and outcome types. This
  is one product, one locale, one outcome definition — so that gate is out
  of scope rather than pending.
- **First-party signals only.** Search Console, Trends, Keyword Planner
  and every other richer source needs a credential this platform is not
  allowed to hold. The honest cost is written into the scoring: the
  single-family confidence cap of 69 sits below the 75 a brief needs, so a
  topic seen by one family can never earn one. With two families it can.
- **No console, by design.** Every endpoint is admin-API-only and has no
  frontend, so all eleven are in `unreachable-baseline.json` under
  `admin`, and the member-facing ceiling did not move. This is not a
  missing piece: the engine is meant to be invisible, and an operator
  surface is the one part of the specification that would make it visible
  to anybody who should not see it. Approval happens through the admin
  API today. If a console is ever wanted it is a staff-only decision with
  its own argument, not a continuation of this work.
- **No measurement loop yet.** `trend_experiments` and `trend_outcomes`
  exist with their constraints proven, and nothing writes to them from the
  native surface yet. An action's effect is recorded; its lift is not.

---

## What guards what

A fix with no check behind it is a fix waiting to be undone, usually by
somebody who had a good reason and no way to know. This table says, for
each defect the audit closed, the thing that now fails if it comes back,
and whether CI runs that thing.

Every entry in the "proved by reverting" column means exactly that: the
fix was undone, the check was watched failing, and the fix was restored.
A check nobody has seen fail is a check nobody should trust.

| Defect | What it was | Guard | In CI | Proved by reverting |
|---|---|---|---|---|
| D-001 | A confirmed deletion left a child's health data | `deletion-coverage.test.ts` — every member-keyed text column must cascade or be named in `RETAINED` with a reason | yes | yes |
| D-002 | Ten tables declare `user_id uuid` and cannot hold a member id | none — recorded, not fixed | — | — |
| D-004 | Plan cards sent converting visitors to a brochure | `funnel.test.ts` — counts `<JoinCta>` as well as literal links | yes | yes |
| D-005 | "Start free" opened a password prompt | `funnel.test.ts` | yes | yes |
| D-005b | The register form arrived eight seconds late | `verify:novice` — form must be present on first paint | **no** (see D-010) | yes |
| D-006 | A string arrived where a trolley belonged | `body-validation.test.ts` — every `@Body()` binds to a validating class; `verify:fuzz` — a count matching the injected string's length is a failure | yes / yes | yes |
| D-007 | Nine of thirteen injection payloads reached the model | `humanity.test.ts` — an 11-payload must-block and a 9-string must-not-block corpus; `sweeps-not-shrunk.test.ts` holds both floors | yes | yes |
| D-008 | My own CSP blocked the API on builds without the env var | `headers.test.ts` — the CSP must allow every origin `apiBase()` can return | yes | yes |
| D-009 | The consent banner hid its own decline button | `accessibility-promises.test.ts` — the banner's three text colours computed from `globals.css`, plus a refusal of any off-token colour | yes | yes |
| D-010 | LCP over budget on slow 3G | `verify:novice` | **no** — a known open FAIL; see below | n/a |
| — | Eight scripts hard-coded a Chromium path the image no longer ships | `browser-checks-runnable.test.ts` | yes | yes |
| — | `POST /accounts` was a second open door past registration | `admin-guard.test.ts` | yes | yes |
| — | `push/subscribe` took its owner from the request body | `admin-guard.test.ts` | yes | yes |
| — | 943 tests were never type-checked, hiding five defects | `tsconfig.test.json` in three packages, wired into `pnpm typecheck` | yes | yes |
| — | The trend engine must never publish | `trend-intelligence.test.ts` pins `TREND_DECISIONS` by name; migration 0036's `trend_snapshot_decision_known` CHECK; `db/test/constraints.sql` | yes | yes |
| — | A trend patch must not overwrite an editor | `verify:trends` — a concurrent edit must produce a conflict and the editor's words must survive | yes | yes |
| — | The constraint count was stated in two files | collapsed to `EXPECTED_CHECKS` in `sql-text.ts`; `db-apply.mjs` reads it rather than restating it | yes | yes |
| H-1 | The production migration count was printed, never checked | `verify-live.sh` counts `db/migrations/*.sql` and fails if production reports fewer | run by hand against production | yes |
| — | The trend engine must stay invisible to members | `trends-invisible.test.ts` — no frontend reach, no visible vocabulary, every route admin-only, `publish()` out of module reach, `ActionsService` unexported, collector offline | yes | yes |
| — | The autopilot must write even when the engine fails | `trends-invisible.test.ts` asserts `readEvidence` catches and `briefFor` falls back; `verify:trends` proves baseline behaviour with no approved brief | yes | yes |

### What CI runs, and what it does not

CI runs build, typecheck, the full test suite, the database invariants,
the smoke test, the payload sweep, the adversarial probe, money
integrity, backup/restore/deletion, the unwired and unreachable checks,
the critical journeys, and the layout, contrast and CSP audits. No step
uses `continue-on-error`, and no step skips on a missing input: a check
that cannot run fails, because a check that passes without running is
worse than one that fails.

Two are deliberately out, and both are named in the workflow itself so
their absence cannot be mistaken for an oversight:

- **`verify:novice`** fails today on D-010. The budget is not being
  lowered to make it green. A permanently red step is how a red CI stops
  being read, so this one is run by hand until the owner decides between
  the three options in `launch-audit/defects.md`.
- **`verify:load`** measures a machine as much as it measures the code,
  and a shared runner is the wrong machine to conclude from.

One thing in that workflow is unverified: a server started in one step
has to survive into the next. That could not be tested from the
development container, so every dependent step re-checks `/api/health`
or the frontend root first and fails naming the reason, rather than
producing fifty connection errors that look like a product fault.

### Two habits, both bought with real failures

Five of the nine defects the audit closed were controls that passed
while testing nothing, and four more of the same shape were introduced
while fixing them. So:

1. **Assert the scan found something before asserting it found nothing
   wrong.** Every structural check in `apps/backend/test` now begins by
   asserting a floor on what it matched. Three of the four
   self-inflicted defects were caught by a sanity check added minutes
   earlier.
2. **Revert the fix and watch the check fail.** The fourth was caught by
   the repository's own member corpus. The "proved by reverting" column
   above is this habit, written down.

The payload sweep is the clearest case of why both are needed. It was
written to find D-006, and when D-006 was reverted it reported the
defect as handled safely — it read status codes and never read the
answer. It failed that run on an unrelated symptom, which is luck. It
now checks what the response says.

---

## Known and deliberately not done

**This repository has no linter.** Not in the root, not in any of the four
packages. That is why a security decorator sat imported and unapplied in six
controllers for weeks with a green build, a green typecheck and a green test
suite — nothing in the toolchain reports an unused import.

It is not fixed here because adding ESLint across four packages is an
architectural change that would touch far more than the audit it came from,
and it is the owner's call rather than a cleanup. Four structural tests in
`admin-guard.test.ts` now cover the specific class of bug that actually bit —
a route naming a user without a guard, a guard imported without being
applied, an exemption that has outlived its route, and the two specific
routes that were open. A linter would still be worth having.

**Eleven controllers verify the session a second time.** `SessionGuard` is
a global `APP_GUARD`: it verifies the token and attaches `req.session` on
every request before any handler runs. Eleven controllers then call
`tokenFrom(req)` and `auth.verify(...)` again through a local `who()` or
`requireWho()` helper, and one — `push` — uses the `@CurrentSession`
decorator the guard exists to feed. That is three mechanisms for the one
question of who is asking, and a second signature verification per
request on those routes.

It is duplication rather than a defect: both paths call the same
`auth.verify` and reach the same answer, and `requireWho` throws 401
correctly. The cost is that a route's decorators stop describing its real
protection, which is exactly why the two holes above were invisible to a
decorator audit and had to be found by reading fifteen handlers by hand.

Not fixed here because it is eleven working controllers on live request
paths, and rewriting them is the sweep that the directive's "scope creep
is how regressions arrive" is about. The right time is when one of those
files is being changed for its own reasons. `@CurrentSession` is the
mechanism to converge on: it needs no injection, so it cannot reintroduce
the `AuthModule` → `PushModule` cycle that rules out injecting
`AuthService` into `push`.

**The 4× rule is now true, and it was not true anywhere before.** The two
halves both failed, independently, and each hid the other.

**The token price — the larger half.** `requiredAcus` was correct: it takes
a provider cost and returns `cost × 4 × 100 ACU`. It was never given a
provider cost. The adapters computed ACU from a formula of their own —
`((input + output × 3) / 10_000) × (frontier ? 1 : 0.35)` — which knows
nothing about what any model charges, and the gateway then *divided that
back down by 400* to produce the "provider cost" it handed to the
profitability guard. The guard was checking a number reconstructed from the
number it was checking. It could not fail and it never did.

Measured against list prices, on a 2,600-in / 500-out call:

| Model | Billed | Real cost | Cleared |
|---|---|---|---|
| claude-opus-5 | £0.0041 | £0.0602 | **0.068×** |
| claude-sonnet-5 | £0.0014 | £0.0121 | 0.119× |
| gpt-4.1 | £0.0041 | £0.0072 | 0.566× |
| gemini-2.5-pro | £0.0041 | £0.0065 | 0.631× |
| gemini-2.5-flash | £0.0014 | £0.0016 | 0.898× |
| gpt-4.1-mini | £0.0014 | £0.0015 | 0.990× |

Not one AI call this platform ever served cleared 4×. Every one lost money,
and the better the model the worse the loss. `packages/shared/src/ai-costs.ts`
now holds real per-model rates and there is one pricing path; every model
measures 4.08×–6.79× on three call shapes.

**The plan price — the smaller half.** Every allowance sold an ACU below the
penny of revenue the governor assumes, so no plan cleared 4× either.
Allowances are now `price × 100` exactly:

| Plan | Allowance was | Now | Was | Now |
|---|---|---|---|---|
| premium_monthly | 1,200 | 599 | 2.00× | **4.00×** |
| premium_annual | 15,600 | 5,999 | 1.54× | **4.00×** |
| family_monthly | 4,000 | 1,299 | 1.30× | **4.00×** |
| family_annual | 52,000 | 12,999 | **1.00×** | **4.00×** |
| organisation_seat | 400 | 200 | 2.00× | **4.00×** |

Top-up volume bonuses are removed for the same reason — £10 for 1,040 ACU
is 3.85×, and a bonus below face value is the platform paying part of the
member's provider bill. They had never been granted anyway; the tier table
was read by nothing.

**What this costs.** A premium month falls from 1,200 ACU to 599 — roughly
120 mid-model analyses or 24 frontier ones. That is the honest number. The
old one was selling AI at a discount nobody had decided to give.

**One input still needs the owner.** The rates in `ai-costs.ts` are list
prices, rounded up, converted at a deliberately conservative $1 = £0.80.
They are the one number in this model that cannot be derived from the code,
they change without notice, and an under-estimate is a direct loss on every
call. **Justin: check them against real invoices.** `AI_TOKEN_RATES_JSON`
overrides them without a deploy; a zero or negative override is rejected.

**Also worth a look before the pricing page is written.** A family seat
carries 260 ACU a month against premium's 599 for one seat, so five
individual premium subscriptions buy well over twice the allowance of one
family plan. Defensible as a budget tier, but it is a deliberate choice now
rather than an accident.

**Auto top-up is declared and not wired.** `autoTopUpDue` exists, nothing
calls it and nothing sets `autoTopUp`, so it charges nobody today. If it is
ever connected it needs a daily cap first — a wallet pinned at zero would
otherwise trigger a charge on every refused action.

**The free tier is per account, and accounts are per email.** Two free
months of 50 ACU can be had again with a second address. At 50 ACU the
provider cost is about £0.125 an account, so the effort exceeds the prize
and no fingerprinting is being added to a health platform to stop it. Worth
watching if signups ever spike without matching activity.

---

## Settled — do not reopen

Questions that were investigated, answered, and are closed. They are
recorded here so they stop being asked.

**"The ACUs are increasing instead of reducing."** Not a metering
fault. Nothing in the ledger can mint allowance: `refund()` is capped
at `grant.amount - grant.remaining`, so it can only restore spend and
never exceed it, and `settle()` creates no grants. Reproduced against a
real database — the balance held at exactly 50 across three failed
calls, holds released cleanly. The observed 535.094 reconstructs
exactly as 50 free tier + 200 + 286 staff grants = 536. The grants were
issued by the account owner deliberately. Closed.

**"Not a single customer."** Cause found and fixed: registration was
not reachable from any public page. A build-time check now fails if
that regresses.

**"Could somebody cancel their subscription and only top up instead?"**
Investigated in full. Not a loophole on price — the cheapest top-up sells
an ACU at 1.86× the premium monthly rate and 2.85× the family monthly
rate, so a top-up-only member pays roughly double per unit of AI. The real
exposure is the other way round: `OVERHEAD_PER_PAID_USER_MONTH` is £1.49 a
month whether or not the member buys anything, so a top-up-only account
must spend about £20 a year to cover its own overhead. Nothing on the
platform is gated on holding a subscription — every AI gate is a balance
check — so cancelling forfeits the monthly allowance and nothing else. That
is coherent as a design; it is recorded here so it is a decision rather
than an accident. The audit that question triggered found the reversal,
concurrency and billing-portal defects listed above. Closed.

---

## Rules that outlive any one conversation

- Develop on `claude/jessie-os-spec-doc-7audof`. Never push elsewhere.
- No vendor beyond Vercel and Firebase.
- `MIN_TRANSACTION_GBP=5`.
- No AI vendor or model names on public-facing pages.
- API keys live in the Vercel dashboard only. Never in the repository.
- Do not disable TLS verification. Do not unset the proxy. Do not route
  around a policy denial — report the blocked host and stop.

---

## Keeping this file honest

Update it in the same commit as the work it describes. A status file
that lags the code is worse than no status file, because it is believed.

If an item moves from "built" to "proven", move it and say what proved
it. If a question gets settled, move it to Settled with the evidence
attached — the evidence is what stops it being reopened.
