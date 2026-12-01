# Human Action List

Everything only a person can do. Each item says what is needed, why it
blocks, and what I will do the moment it is supplied.

---

## Blocking an unrestricted launch

### H-12 — Thirty routes nobody has decided about

**Owner:** whoever owns the API's authorisation model
**Blocks:** nothing today. Each entry is a question, not a confirmed hole.

`pnpm check:routes` now lists every route the API serves and what guards
it. Of 199 routes, 57 carry `@AdminOnly`, 23 carry `@SelfOnly`, 19 are
undecorated but refuse anonymous callers inside the handler, and 68 are
public on purpose with the reason recorded in
`apps/backend/test/route-guards.json`.

That leaves **30**. They read or write stored member data, or cost money,
and carry no guard and no enforcement the census can see:

```
GET    /api/accounts/media/local/:key      serves stored media by key
GET    /api/blog/analytics                 POST   /api/body/progress
GET    /api/body/scorecard                 POST   /api/challenges
POST   /api/challenges/join                GET/POST /api/falls/checks
GET    /api/falls/history                  GET/POST/DELETE /api/foodlens/log
GET/POST /api/foodlens/constraints         POST   /api/funnel
POST   /api/groups                         POST   /api/groups/join
GET    /api/growth/engine/tools            POST   /api/growth/engine/write
GET    /api/growth/engine/measure/:toolId  GET    /api/growth/engine/dashboard
GET/POST /api/growth/engine/results        DELETE /api/growth/engine/results/:id
GET    /api/growth/engine/drafts           POST   /api/mova/ask
POST   /api/push/unsubscribe               POST   /api/push/device/remove
GET    /api/referrers                      GET    /api/referrers/:code
```

Several are probably fine — enforcement may live in a service where a
parser cannot see it. The point is that **"nobody has checked" and
"checked and fine" currently look identical**, and three of them are the
shape that has already cost this platform real defects: a `:userId` or a
`:key` in the path with no `@SelfOnly`, and a route that spends ACU.

The two worth looking at first, on stakes rather than likelihood:
`/api/accounts/media/local/:key`, because an enumerable key serving
somebody else's uploaded photograph is a data-protection incident on a
platform holding children's accounts; and `/api/falls/checks` plus
`/api/falls/history`, because falls data belongs to older adults and is
health data under Article 9.

**For each: either add `@SelfOnly('userId')` / `@AdminOnly()`, or move it
to `publicByDesign` with the reason.** The list may shrink and cannot
grow — `route-guards.test.ts` fails if a new undecided route appears, and
the ceiling of 30 is asserted, so raising it takes an edit somebody has
to make on purpose.

### H-0 — api.jessmove.com is not answering, and Stripe has a deadline

**Owner:** whoever can read the Vercel dashboard and the DNS records
**Blocks:** every live payment. **Deadline: 26 November 2026.**

Stripe has been failing to deliver **live-mode** webhook events to
`https://api.jessmove.com/api/stripe/webhook` since **17 November,
19:16 UTC** — 34 attempts — and stops sending on **26 November**.

The error class is the useful part. Stripe said *"34 requests had other
errors"*, which is its bucket for **no HTTP response at all**, separate
from "returned a 4xx" and "returned a 5xx". So this is not the webhook
secret, not the route, and not deployment protection; each of those
answers with a status code. It is DNS, TLS, or the alias.

Three commands, from any machine with normal outbound access — not from
a development container, which refuses every external host identically:

```bash
curl -sI https://api.jessmove.com/api/health        # does anything answer?
bash scripts/verify-live.sh https://api.jessmove.com/api
```

`verify-live.sh` now names the wall rather than guessing, and POSTs the
webhook route itself: **400 is the healthy answer** there, 404 means the
domain is serving the site instead of the API, 403 means anonymous
callers are being refused, and a 2xx is an emergency.

Then, in the Stripe Dashboard → Developers → Webhooks → that endpoint →
recent deliveries: the literal error text per attempt. That screen ends
the guessing outright.

**Do this first, before any of the above.** The email warns that if
Checkout fulfilment depends on `checkout.session.completed`, payments may
have been taken since 17 November whose events never arrived. Check
Payments for successful charges in that window and reconcile what was
fulfilled. Nine days of live-mode events are involved.

**What is already established:** the endpoint's code is correct. Driven
locally with real Stripe-scheme signatures — signed event → 201, an
ignored event type → 201, forged signature → 400, no signature → 400, an
hour-old replay → 400, the same event twice → 201 twice with no second
money. The fault is not in the application.

### H-1 — Deploy and confirm migration 0035 applied

**Owner:** whoever can read the Vercel dashboard or `/api/db/status`
**Blocks:** Gate 5 (data integrity), Gate 10 (privacy)

Migration 0035 is the fix for **D-001**, where a confirmed account
deletion left a child's health data in the database. It has been applied
and verified against a real Postgres 16 **here**, and never against
production — this environment cannot reach `api.jessmove.com`
(`CONNECT tunnel failed, 403`, by network policy).

What is needed: deploy, then run
`scripts/verify-live.sh https://api.jessmove.com/api`.

The migration count used to be something a person had to read off
`/api/db/status` and compare against a number in this document, which is
exactly the kind of check that gets ticked from memory. The script now
counts `db/migrations/*.sql` in the working copy and **fails** if
production reports fewer, naming both numbers. At the time of writing
that is **37**; it moves on its own when a migration is added, so this
sentence cannot go stale.

Two things to know before you do. The migration clears orphan rows before
each `ALTER`, so it cannot fail on an orphan — all sixteen candidate
tables had zero here, and the `DELETE` is there because an `ALTER` that
finds one takes the deployment down with it. And it runs under the
existing advisory lock on first boot, so a concurrent deploy will not
apply it twice.

**The moment it is confirmed:** I re-run `pnpm verify:recovery` against
that deployment and record the result in `STATE-OF-PLAY.md`.

### H-2 — Stripe keys, or a decision not to take money yet

**Owner:** whoever holds the Stripe account
**Blocks:** Gate 6 (financial integrity) on the live path

`STRIPE_SECRET_KEY` and the endpoint's `whsec_` are unset
(`/api/health` reports `off=stripe`). No payment can be taken — and, by
design, nothing can grant allowance either, so this is a safe state
rather than a broken one.

What this audit **could** prove: 16/16 money-integrity checks against real
Postgres — a repeated webhook creating no repeated money, a due deposit
released exactly once under concurrency, unbilled compute recorded once.
What it **could not**: a single real charge, refund, chargeback, or
Stripe-signed webhook, because there is no sandbox key here.

**The moment sandbox keys exist:** I run the full 6.12 battery — success,
cancel, abandon, timeout, duplicate and forged webhooks, partial and full
refunds, upgrade, downgrade, failed renewal, grace, and a ledger
reconciliation that must come to zero.

### H-3 — Confirm the Node version on both Vercel projects

**Owner:** whoever can read the Vercel project settings
**Blocks:** Gate 4 (security)

October 2026 brought high-severity Node fixes, the worst allowing code
execution on the server. The patched releases are 22.23.4, 24.22.1 and
26.12.1. `/api/health` publishes the verdict without the version, on
purpose — a precise patch number on an unauthenticated endpoint is what
somebody probing for that fault wants.

This container runs 22.22.2, which is **below** the floor. Production's
version is unknown from here.

**The moment it is confirmed as 22, 24 or 26 at or above those patches:**
`checks.runtime` on `/api/health` reads `ok` and `/status` turns that row
green with no code change.

---

## Blocking a *verified* launch, not the launch itself

### H-4 — A staging environment

**Owner:** whoever owns the Vercel account
**Blocks:** Gate 8 (reliability — rollback tested)

None exists. Section 4.6 of the brief says that if staging does not
exist, creating a safe isolated environment is the first fix: I created
one locally (Postgres 16 on :5433, API on :4100, site on :3100) and every
result in this audit comes from it. What a local stack cannot give is a
**deploy → smoke → rollback → redeploy** drill against a real target.

Backup and restore *is* proven: 58 tables, 918 rows, 35 migrations and
207 constraints rebuilt from a dump into an empty database and compared,
restore completing in 1.3s.

### H-5 — Error monitoring and alerting, which means a vendor decision

**Owner:** the product owner
**Blocks:** Gate 9 (observability)

There is no error monitoring, no APM, no tracing and no alerting. What
exists is good and unwatched: `x-request-id` on every response, 72
structured log sites across 40 services, and a `/status` page that
already tells the public most components have nothing watching them.

This is **not** something I should fix unasked. The directive permits no
vendor beyond Vercel and Firebase, with Meta Pixel and Google Tag added
deliberately — and it says adding a third is a new decision, not a
precedent those two set. Sentry or equivalent is exactly that decision.

**The moment a choice is made:** I wire it, trigger controlled failures,
and prove each alert fires and carries enough context to act on.

### H-6 — Wearable OAuth credentials

**Owner:** whoever can apply to the provider programmes
**Blocks:** nothing else; it is the last member-facing route with no caller

`POST /wearables/callback` is the one member-facing route of 188 that
nothing reaches. It needs registered client credentials for Fitbit,
Garmin, Oura and Polar; two of the four are partner programmes with an
application queue. Until then `/wearables/providers` names exactly what
is missing rather than pretending the provider is available, which is the
right behaviour.

### H-7 — A named reviewer for the newsletter, or leave it in review

**Owner:** the person who would be accountable

`NEWSLETTER_AUTO_APPROVE_BY` is unset, so the weekly scheduler composes
the issue and stops. Setting it to a name means that person takes
standing responsibility for copy they will not have read before it goes
out, and their name is recorded on every issue sent.

It is defensible here and the code argues it well: newsletter copy is
assembled from `LINK_TARGETS`, which is human-written and already
published, so approving the mechanism once is approving the output. It is
still a person accepting accountability, not a configuration value.

The blog is different and must stay different: `canTransition('draft',
'published')` is `false` and tested, because an agent writes original
health prose there.

### H-8 — Legal sign-off on the public claims

**Owner:** a lawyer, not an engineer

The surface is present and checked: company identity, refund and
cancellation, cookies, under-18 and guardian rules, ICO and supervisory
authority, complaints, VAT. No absolute claims survive — no "100%
secure", no "clinically proven", no fabricated testimonial, and no AI
vendor or model name on any public page.

Two things need a lawyer rather than a scan. The **D-001 wording** now
states that four financial tables are retained after deletion under UK
GDPR Article 17(3)(b) and UK company and tax law — that reasoning should
be confirmed by somebody who can be held to it. And this platform
processes **children's health data from age 10**, which engages the ICO
Children's Code; nothing in this audit assessed conformance with it.

### H-9 — Measure largest contentful paint on production, before anybody optimises

**Owner:** whoever can load jessmove.com on a throttled connection
**Blocks:** nothing. It prevents wasted work.

`pnpm verify:novice` measures the Gate 2 walkthrough on a mid-range
Android over 400 Kbps. Time to a signed-in account is 15.4–16.0 seconds
against Mind 2's thirty, which is comfortable. Largest contentful paint
is 4,032–4,108ms against a 4,000ms budget, on every run — **D-010**, a
measured FAIL by 32 to 108 milliseconds.

The whole of that figure is transfer time. 4x CPU throttling alone puts
LCP at 480ms; slow 3G alone puts it at 3,868ms. The critical path is the
landing document at 38.8 KB gzipped and then `globals.css` at 25.4 KB
gzipped, downloaded serially. Fonts were the first hypothesis and are
not the cause — blocking all 177 KB of them moved LCP by 192ms. That
hypothesis is disproved; please do not retry it.

What is needed, and why it is first: the measurement above is against a
local `next start`, which serves **gzip**. Production is served from
Vercel's edge, which serves **brotli** — typically 15 to 20 per cent
smaller on HTML and CSS. Since the figure is entirely transfer time,
production is faster by some amount that cannot be measured from here,
because the network policy refuses `jessmove.com` by design. **It may
already be inside 4,000ms.**

So: load the landing page on a throttled connection against production
and record the number. If it is under 4,000ms, the only action is to
write that figure down. If it is over, the three options are in
`defects.md` under D-010, in increasing cost, and the cheapest of them
is not free.

What I will do when the figure arrives: if production is inside budget,
add `verify:novice` to CI with the production figure recorded beside the
budget. If it is over, implement whichever of the three options you
choose.
### H-11 — Run the barcode lookup against the real database · **DONE**

**Done on 15 November 2026.** No longer an action; kept because what it
found is worth knowing.

`pnpm check:barcode` was run against live Open Food Facts data from a
session on a network that allows the host. **Exit 0, six checks passed,
none failed** — all thirteen field names the lookup asks for are real,
including the seven added for the processing, additive and origin
readings. A real response has now passed through the mapping.

It failed the first time, and both defects were in the verification
rather than the lookup.

**The checker counted an empty string as present.** `origins` and
`manufacturing_places` come back as `""` on products declaring neither,
and the presence test looked only for null and empty arrays. A script
written to catch a field silently arriving empty was reporting empty as
present — it would have passed on a renamed field the moment the API
returned `""` for it, which is the single failure it exists to catch.

**The expectations were the wrong shape.** It asserted `additives_tags`
on one named product and failed, because that product genuinely carries
none — which says nothing about whether the field name is valid. A wrong
name is absent on *every* product. The check is now three fields required
on every record, and ten that must appear populated on at least one of
five products spread across categories.

Re-run it after changing the `fields=` list in
`apps/backend/src/foodlens/barcode.service.ts`, and otherwise
occasionally — an upstream rename would be silent, and this is what
catches it.

### H-10 — Switch on the trend engine, and know what day one looks like

**Owner:** whoever can set environment variables on the API project
**Blocks:** nothing. The platform behaves exactly as it does today until
this is done.

The engine is embedded in the editorial autopilot's existing daily tick.
There is no new cron to create: `apps/backend/vercel.json` already
schedules `/api/blog/agent/autopilot/cron` at `0 7 * * *`, and that tick
now reads the evidence before it decides what to write.

**Two variables, both already used by other things:**

| Variable | Value | Why |
|---|---|---|
| `SEO_AUTOPILOT` | `on` | The existing autopilot flag. Off, the tick returns without drafting and without collecting. |
| `CRON_SECRET` | 16+ random characters | Already required by the autopilot and nudge crons. Without it `assertScheduler` refuses every request, including Vercel's. |

No new credential, no new vendor, no AI provider key beyond whatever the
platform already uses for drafting. The engine reads two tables the
platform has always written.

**Then confirm, in this order:**

1. `scripts/verify-live.sh https://api.jessmove.com/api` — it now fails if
   production is behind the schema, which covers migrations 0036 and 0037.
2. `GET /api/blog/agent/autopilot` as an administrator. Each recent run
   now carries an `evidence` object. After the first tick, `filed` should
   be greater than zero and `topicsScored` should be 12.

**What day one looks like, so it is not mistaken for a fault.**

`briefable` will be **empty**, and will stay empty for roughly a month.
That is the design working, not a failure. A source family needs four
complete comparable weeks before its gate will open at all — with fewer,
the engine reports `insufficient_history` and refuses to score, because a
baseline built from two weeks is a guess with a number attached. And
confidence is capped at 69 for a single source family, which sits below
the 75 a brief needs, so a topic has to be visible to two independent
families before it can earn one.

So the sequence after go-live is: `filed` rises daily from the first tick;
`topicsScored` is 12 from the first tick; `briefable` stays empty until
there are four complete weeks of funnel and conversion history on a topic,
and then names topics as they qualify. An empty `briefable` with a rising
`filed` is the healthy state in week one.

**What it will never do, so nobody needs to watch for it.** It cannot
publish. The highest band it can reach puts a topic at the front of a
reviewer's queue and nothing else; `TrendsModule` imports nothing from the
blog, so `publish()` is out of reach; and a live change to a page's title
or meta description happens only through the admin API, only on a page
already published and already carrying a named reviewer, only with an
approver who is not the author, and is reversible.

**Nothing to show a member.** There is no console and no member-facing
surface, by design rather than by omission — `trends-invisible.test.ts`
fails if one appears. Approval happens through the admin API. If an
operator console is ever wanted, that is a separate decision with its own
argument.

---

## Not blocking, recorded for a decision

- **Ten tables declare `user_id uuid`** while `app_users.user_id` is
  text, so they cannot hold a member id (`acu_wallets`, `agent_actions`,
  `capability_profiles`, `chains`, `consents`, `context_decisions`,
  `nudges`, `prescriptions`, `sessions`, `sparks_ledger`). A dead
  identity scheme. Migrating the column type and wiring them up, or
  dropping them, is a data decision — and dropping tables is
  irreversible, so I did neither. **D-002.**
- **`/pricing`, `/safety`, `/careers` and `/press` return 404.** Prices
  themselves are published on the landing page from `PLANS`, the same
  source that drives Stripe, so this is navigational rather than legal.
  **D-003.**
- **Eleven controllers verify the session a second time** though the
  global guard has already attached it. Duplication, not a defect — and
  the reason a decorator audit could not see either authorisation hole.
  The right time to converge on `@CurrentSession` is when one of those
  files is being changed for its own reasons.
- **No linter.** Adding ESLint across four packages is the owner's call.
  Four structural tests now cover the class of bug that actually bit.
- **The half-hourly nudge cron** is withheld pending the Vercel plan;
  Hobby allows daily only.
- **CI now runs** the payload sweep, the adversarial probe, money,
  backup/restore/deletion, the unwired and unreachable checks, the
  critical journeys and the layout, contrast and CSP audits, alongside
  build, typecheck, tests, the database invariants and the smoke test.
  No step uses `continue-on-error` and no step skips on a missing input.
  Two are deliberately out and named in the workflow: `verify:novice`
  (fails on D-010, below) and `verify:load` (a shared runner is the
  wrong machine to conclude from). One thing in that workflow could not
  be tested from this machine — whether a server started in one step
  survives into the next — so each dependent step re-checks the server
  first and fails naming the reason.
