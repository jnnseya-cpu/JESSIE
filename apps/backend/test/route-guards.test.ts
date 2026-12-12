/**
 * No route reaches production without somebody deciding it may be open.
 *
 * `auth.guard.ts` has this line, and it is the whole reason this file
 * exists:
 *
 *     if (!needsAuth && !needsAdmin) return true;
 *
 * A route carrying none of `@Protected`, `@AdminOnly` or `@SelfOnly` is
 * public — to anybody, permanently, in every environment. That is right
 * for `/api/health` and catastrophic for anything holding a member's
 * data, and nothing in the toolchain can tell the two apart. A missing
 * decorator is not a syntax error, it breaks no type, and it fails no
 * test, so the security of 199 routes rested on a person remembering one
 * line while writing the two hundredth.
 *
 * This platform has already paid for that. The Stripe Billing Portal
 * route took a customer id from the request body with no session at all,
 * and a Stripe customer id is not a secret — it travels in checkout
 * redirects, receipts and support threads. Anybody holding one could
 * cancel somebody else's subscription, read every invoice they had ever
 * been sent and change the card on file, from an unauthenticated POST.
 * `19e15fd` closed two more open doors of the same shape. Every one
 * compiled, typechecked and passed the full suite.
 *
 * The runtime default is deliberately left alone: flipping the guard to
 * refuse-by-default would change the behaviour of a hundred genuinely
 * public routes in one commit, which is the kind of change that takes a
 * platform down to fix a thing that is not yet broken. Instead the
 * default can no longer be *extended*. A new route is guarded, or
 * self-enforcing, or written down in `route-guards.json` with a reason —
 * or this test fails and says which.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const REPO = join(import.meta.dirname, '..', '..', '..');
const SRC = join(REPO, 'apps', 'backend', 'src');

interface Route {
  file: string;
  line: number;
  method: string;
  path: string;
  guards: string[];
  mechanisms: string[];
}

/** The census, from the same script the report uses — never a second parser. */
function census(): Route[] {
  const out = execFileSync('node', [join(REPO, 'scripts', 'route-census.mjs'), '--json'], {
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });
  return JSON.parse(out) as Route[];
}

const decisions = JSON.parse(
  readFileSync(join(import.meta.dirname, 'route-guards.json'), 'utf8'),
) as {
  publicByDesign: Record<string, { reason: string; routes: string[] }>;
  awaitingDecision: { routes: string[] };
};

const publicRoutes = new Map<string, string>();
for (const [group, entry] of Object.entries(decisions.publicByDesign)) {
  for (const r of entry.routes) publicRoutes.set(r, group);
}
const awaiting = new Set(decisions.awaitingDecision.routes);
const key = (r: Route) => `${r.method} ${r.path}`;

test('every route is guarded, self-enforcing, or a recorded decision', () => {
  const unaccounted: string[] = [];
  for (const route of census()) {
    if (route.guards.length > 0) continue;
    if (route.mechanisms.length > 0) continue;
    const k = key(route);
    if (publicRoutes.has(k) || awaiting.has(k)) continue;
    unaccounted.push(`${k}  (${route.file}:${route.line})`);
  }

  assert.deepEqual(
    unaccounted,
    [],
    'These routes carry no @Protected, @AdminOnly or @SelfOnly, enforce nothing ' +
      'in the handler, and are not recorded in route-guards.json. The guard ' +
      'returns true for them, so they are public to anybody, permanently. Add a ' +
      'decorator, or add the route to route-guards.json with the reason it is ' +
      'open:\n  ' + unaccounted.join('\n  '),
  );
});

test('the decision file describes routes that still exist', () => {
  /*
   * A stale allowlist is how this check would rot into decoration. An
   * entry for a route that has been renamed or deleted is a standing
   * permission nobody is using, and the next route to take that path
   * inherits it silently.
   */
  const live = new Set(census().map(key));
  const ghosts: string[] = [];
  for (const [r, group] of publicRoutes) if (!live.has(r)) ghosts.push(`${r} (publicByDesign.${group})`);
  for (const r of awaiting) if (!live.has(r)) ghosts.push(`${r} (awaitingDecision)`);

  assert.deepEqual(
    ghosts,
    [],
    'route-guards.json names routes the API no longer serves. Remove them, so ' +
      'a future route cannot inherit a permission written for a different one:\n  ' +
      ghosts.join('\n  '),
  );
});

test('every public group states a reason, and no route is in two groups', () => {
  const seen = new Set<string>();
  for (const [group, entry] of Object.entries(decisions.publicByDesign)) {
    assert.ok(
      typeof entry.reason === 'string' && entry.reason.length > 80,
      `publicByDesign.${group} has no reason worth reading. A bare allowlist is ` +
        'indistinguishable from an oversight six months from now.',
    );
    for (const r of entry.routes) {
      assert.ok(!seen.has(r), `${r} is listed under two groups, so neither reason is the reason`);
      seen.add(r);
      assert.ok(!awaiting.has(r), `${r} is both decided and awaiting a decision`);
    }
  }
});

test('nothing is awaiting a decision', () => {
  /*
   * This was a ceiling of thirty on 1 December and is zero now. Every
   * route the API serves is guarded, refuses anonymous callers in its
   * handler, or is written down with the reason it is open.
   *
   * Asserting empty rather than "no worse than before" is the whole
   * difference. A baseline that allows thirty unexamined routes is a
   * baseline that will hold thirty unexamined routes forever, because
   * nothing ever fails. At zero, the next route somebody cannot classify
   * has to be added to the file AND this number raised, in the same
   * commit, by a person who can see what they are doing.
   */
  assert.deepEqual(
    [...awaiting],
    [],
    'Routes are awaiting a decision again. Decide them — add a decorator, or ' +
      'record the route in route-guards.json with the reason it is open — ' +
      'rather than parking them here.',
  );
});

/* ------------------------------------------------------------------ *
 * The nineteen routes that share one line
 * ------------------------------------------------------------------ */

function controllerFiles(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) found.push(...controllerFiles(path));
    else if (entry.endsWith('.controller.ts')) found.push(path);
  }
  return found;
}

test('every private session() helper still refuses an anonymous caller', () => {
  /*
   * The highest-leverage assertion here, and the least obvious.
   *
   * Nineteen routes carry no decorator and are safe only because their
   * handler calls a private `session(req)` that throws
   * UnauthorizedException when no token is present. Six controllers each
   * keep their own copy of that helper. Change one of them to return
   * `null` instead of throwing — a reasonable-looking refactor, the kind
   * made while adding an optional-session route — and every route in that
   * controller opens at once, silently, with no decorator having changed
   * and nothing in the diff that looks like security.
   *
   * So the mechanism the census *claims* is checked rather than trusted.
   * This is the difference between a census and a guarantee.
   */
  const broken: string[] = [];
  for (const file of controllerFiles(SRC)) {
    const text = readFileSync(file, 'utf8');
    const at = text.indexOf('private session(');
    if (at === -1) continue;
    const body = text.slice(at, at + 400);
    const refuses = /throw new UnauthorizedException\(/.test(body);
    if (!refuses) broken.push(file.slice(REPO.length + 1));
  }

  assert.deepEqual(
    broken,
    [],
    'A private session() helper no longer throws UnauthorizedException. Every ' +
      'undecorated route in that controller depends on it to refuse anonymous ' +
      'callers, so they are all open now:\n  ' + broken.join('\n  '),
  );
});

test('a route credited with refusing anonymous callers sits beside a refusal', () => {
  /*
   * The census no longer looks for one hardcoded helper name. It reads
   * each controller, finds the helpers that resolve a session and throw
   * — directly, or through another helper, closed to a fixed point — and
   * credits only routes that call one of those. That change took the
   * undecided list from thirty to eleven on its own, because eight
   * routes were only ever "unchecked" for calling a helper named `me()`
   * rather than `session()`.
   *
   * This asserts the floor the census cannot fake: a file credited with
   * handler enforcement must actually contain a refusal. If somebody
   * softens the helper so it returns null instead of throwing, the
   * census stops crediting those routes and the first test in this file
   * reports every one of them as unaccounted — which is the behaviour
   * worth having, and is confirmed by breaking it.
   */
  const credited = census().filter(
    (r) =>
      r.guards.length === 0 &&
      (r.mechanisms.includes('session-helper') || r.mechanisms.includes('inline-refusal')),
  );
  assert.ok(
    credited.length > 30,
    `only ${credited.length} routes are credited with refusing anonymous callers. ` +
      'That number has only ever gone up; a fall means the census stopped ' +
      'recognising a pattern and those routes are now reported as open.',
  );

  const withoutRefusal = [
    ...new Set(
      credited
        .filter((r) => !/throw new UnauthorizedException\(/.test(readFileSync(join(REPO, r.file), 'utf8')))
        .map((r) => r.file),
    ),
  ];
  assert.deepEqual(
    withoutRefusal,
    [],
    'These controllers are credited with refusing anonymous callers and contain ' +
      'no refusal at all:\n  ' + withoutRefusal.join('\n  '),
  );
});
