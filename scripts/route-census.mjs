/**
 * Every route the API exposes, and what guards it.
 *
 * This exists because of one line in `auth.guard.ts`:
 *
 *     if (!needsAuth && !needsAdmin) return true;
 *
 * A route carrying none of `@Protected`, `@AdminOnly` or `@SelfOnly` is
 * public. Not "public in development", not "public until enforcement is
 * switched on" — public, to anybody, permanently. That is the correct
 * default for a health check and a blog index, and it means the security
 * of a 199-route API rests on a person remembering a decorator.
 *
 * This repository already knows how that ends. The Stripe Billing Portal
 * route took a customer id from the request body with no session at all,
 * and anybody holding one — they travel in checkout redirects, receipts
 * and support threads — could cancel somebody else's subscription, read
 * their invoices and change their card. `19e15fd` closed two more open
 * identity doors. Every one of them compiled, typechecked and passed the
 * whole suite, because a missing decorator is not a syntax error and no
 * test asks the question this file asks.
 *
 * So the question is asked mechanically, for every route, every push:
 * **is this route guarded, or has somebody written down why it is open?**
 * A new route that is neither fails the build. The runtime default stays
 * as it is — changing it would silently alter a hundred genuinely public
 * routes — but it can no longer be *extended* without a decision.
 *
 *   node scripts/route-census.mjs          # the report
 *   node scripts/route-census.mjs --json   # for the test
 *
 * Exit 0 always: this prints what it finds. `route-guards.test.ts` is
 * what fails, because a security invariant belongs in the suite that
 * cannot be skipped rather than in a script somebody remembers to run.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(REPO, 'apps', 'backend', 'src');

/** The three decorators that make the guard ask a question. */
const GUARDS = ['AdminOnly', 'SelfOnly', 'Protected'];

const HTTP = /^\s*@(Get|Post|Put|Patch|Delete|All|Head|Options)\(/;

function controllerFiles(dir) {
  const found = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) found.push(...controllerFiles(path));
    else if (entry.endsWith('.controller.ts')) found.push(path);
  }
  return found.sort();
}

/** The literal inside a decorator call, or null for a bare `@Get()`. */
function firstArg(line) {
  const open = line.indexOf('(');
  if (open === -1) return null;
  const inner = line.slice(open + 1, line.lastIndexOf(')'));
  const quoted = /^\s*['"`]([^'"`]*)['"`]/.exec(inner);
  return quoted ? quoted[1] : null;
}

function joinPath(prefix, route) {
  const parts = [prefix, route].filter((p) => p !== null && p !== undefined && p !== '');
  return '/' + parts.join('/').replace(/\/+/g, '/').replace(/^\/|\/$/g, '');
}

export function census() {
  const routes = [];
  let httpDecorators = 0;

  for (const file of controllerFiles(SRC)) {
    const text = readFileSync(file, 'utf8');
    const lines = text.split('\n');
    const rel = file.slice(REPO.length + 1);

    /*
     * The helpers in THIS controller that refuse an anonymous caller,
     * found rather than assumed.
     *
     * This used to look for one hardcoded name, `this.session(`, and so
     * it reported every route in the falls and growth-engine controllers
     * as unenforced — they call a helper named `me()` that does exactly
     * the same job. Eight routes sat on a list of things nobody had
     * checked because a parser was matching a word instead of a
     * behaviour.
     *
     * A helper qualifies only by throwing: it must resolve a session
     * from the request AND throw UnauthorizedException when there is
     * none. `foodlens.who()` and `mova.billTo()` resolve a session and
     * deliberately return undefined instead, because those surfaces
     * serve a visitor differently rather than refusing them — so they
     * are not enforcement and are not counted as any.
     */
    const helper = /private\s+(?:async\s+)?(\w+)\s*\([^)]*\breq\b[^)]*\)[\s\S]{0,600}?\n  \}/g;
    const helpers = [];
    for (let m = helper.exec(text); m !== null; m = helper.exec(text)) {
      helpers.push({ name: m[1], body: m[0] });
    }
    /*
     * A helper may resolve the session itself, or delegate to one that
     * does — `foodlens.requireWho()` calls `who()` and throws on an
     * empty answer. Reading only the direct resolvers missed all five
     * food-log routes, which is the same mistake one level in: matching
     * the shape of the code instead of what it does.
     *
     * One hop, not a full call graph. Two hops has never appeared here,
     * and a helper that is three calls away from the thing that refuses
     * is not something to infer safety from — it would land back on the
     * undecided list, which is the safe direction.
     */
    /*
     * Two ways a helper can refuse, and both are in use here.
     *
     * It resolves the session itself and throws — `session()`, `me()`.
     * Or it gets the session from another helper and throws on an empty
     * answer — `foodlens.requireWho()` calls `who()`, which returns
     * undefined for a visitor, and turns that into a 401.
     */
    const resolvers = new Set(
      helpers.filter((h) => /tokenFrom\(|this\.auth\.verify\(/.test(h.body)).map((h) => h.name),
    );
    const refuses = new Set(
      helpers
        .filter((h) => {
          if (!/throw new UnauthorizedException\(/.test(h.body)) return false;
          return (
            resolvers.has(h.name) ||
            [...resolvers].some((r) => new RegExp(`this\\.${r}\\(`).test(h.body))
          );
        })
        .map((h) => h.name),
    );
    /*
     * A helper also refuses if it calls one that does. `challenges.who()`
     * and `groups.who()` resolve a session through `this.session(req)`
     * and add a display name; the throw is one call away, and four
     * routes were on the undecided list because of it.
     *
     * Closed to a fixed point rather than one hop, which costs nothing
     * on ten helpers and means the answer does not depend on the order
     * they happen to be written in.
     */
    for (let changed = true; changed; ) {
      changed = false;
      for (const h of helpers) {
        if (refuses.has(h.name)) continue;
        if ([...refuses].some((r) => new RegExp(`this\\.${r}\\(`).test(h.body))) {
          refuses.add(h.name);
          changed = true;
        }
      }
    }
    const refusing = [...refuses];

    // The class prefix, and any guard applied to the whole controller.
    const controllerLine = lines.findIndex((l) => /^\s*@Controller\(/.test(l));
    const prefix = controllerLine === -1 ? '' : (firstArg(lines[controllerLine]) ?? '');
    const classGuards = [];
    if (controllerLine !== -1) {
      // Decorators stacked with @Controller apply to every route in it.
      for (let i = controllerLine; i < lines.length; i += 1) {
        if (/^\s*export class /.test(lines[i])) break;
        for (const g of GUARDS) if (new RegExp(`^\\s*@${g}\\(`).test(lines[i])) classGuards.push(g);
      }
      for (let i = controllerLine - 1; i >= 0; i -= 1) {
        const l = lines[i];
        if (/^\s*@/.test(l)) {
          for (const g of GUARDS) if (new RegExp(`^\\s*@${g}\\(`).test(l)) classGuards.push(g);
          continue;
        }
        if (l.trim() === '' || /^\s*(\/\/|\/\*|\*)/.test(l)) continue;
        break;
      }
    }

    for (let i = 0; i < lines.length; i += 1) {
      if (!HTTP.test(lines[i])) continue;
      httpDecorators += 1;
      const method = /^\s*@(\w+)\(/.exec(lines[i])[1].toUpperCase();
      const route = firstArg(lines[i]);

      /*
       * The decorator run this HTTP decorator belongs to, read in BOTH
       * directions.
       *
       * Scanning only upwards was this file's own first defect, and it
       * was the exact failure it was written to catch. Nest puts a
       * method's decorators in one contiguous run above the signature and
       * does not care about their order, so `@Get('console')` can sit
       * *above* its `@AdminOnly()` — which is how the newsletter
       * controller writes all fourteen of its routes. Reading upwards
       * alone reported every one of them as unguarded, and the report was
       * one step from asserting that anybody on the internet could send
       * email to the whole list.
       *
       * A security check that cries wolf is spent the first time it does
       * it, so the run is bounded the way the language bounds it: upwards
       * to the first line that is not a decorator or a comment, downwards
       * to the method signature, which is the first line that is neither.
       */
      const guards = [...classGuards];
      const collect = (l) => {
        for (const g of GUARDS) if (new RegExp(`^\\s*@${g}\\(`).test(l)) guards.push(g);
      };
      for (let j = i - 1; j >= 0; j -= 1) {
        const l = lines[j];
        if (/^\s*@/.test(l)) { collect(l); continue; }
        if (l.trim() === '' || /^\s*(\/\/|\/\*|\*|\*\/)/.test(l)) continue;
        break;
      }
      for (let j = i + 1; j < lines.length; j += 1) {
        const l = lines[j];
        if (/^\s*@/.test(l)) { collect(l); continue; }
        if (l.trim() === '' || /^\s*(\/\/|\/\*|\*|\*\/)/.test(l)) continue;
        break;
      }

      /*
       * How this handler protects itself, if it does.
       *
       * A decorator is not the only legitimate mechanism. Six controllers
       * call a private `session(req)` helper that throws
       * UnauthorizedException when no token is present, which is a real
       * refusal — the guard simply is not the thing doing it. The cron
       * route checks CRON_SECRET, and the Stripe webhook verifies a
       * signature. All three are enforcement; none is a decorator.
       *
       * Detected conservatively and reported as a *claim*, never as a
       * verdict: `route-guards.test.ts` then checks that each named
       * mechanism actually refuses. Reporting a mechanism this parser
       * merely recognised, without checking it still bites, would be the
       * false clean bill of health this file exists to prevent.
       */
      const bodyEnd = lines.findIndex((l, k) => k > i && HTTP.test(l));
      const body = lines.slice(i, bodyEnd === -1 ? lines.length : bodyEnd).join('\n');
      const mechanisms = [];
      if (refusing.some((name) => new RegExp(`this\\.${name}\\(`).test(body))) {
        mechanisms.push('session-helper');
      }
      /*
       * The same refusal written out in the handler instead of borrowed
       * from a helper. `foodlens.constraints` resolves the session with
       * `who(req)`, which answers undefined for a visitor, and turns
       * that into a 401 on the next line with a sentence worth reading.
       * It is enforcement; it just does not live in a helper.
       */
      else if (
        [...resolvers].some((r) => new RegExp(`this\\.${r}\\(`).test(body)) &&
        /throw new UnauthorizedException\(/.test(body)
      ) {
        mechanisms.push('inline-refusal');
      }
      if (/@CurrentSession\(\)/.test(body)) mechanisms.push('current-session-param');
      if (/CRON_SECRET|cronSecret/.test(body)) mechanisms.push('cron-secret');
      if (/verifyWebhook|stripe-signature/.test(body)) mechanisms.push('webhook-signature');

      routes.push({
        file: rel,
        line: i + 1,
        method,
        path: `/api${joinPath(prefix, route)}`,
        guards: [...new Set(guards)].sort(),
        mechanisms,
      });
    }
  }

  /*
   * The parser's own completeness, asserted rather than assumed.
   *
   * A census that quietly skips a route is worse than none: it reports a
   * clean API while the skipped route is the open one. Every HTTP
   * decorator counted while scanning must appear in the output.
   */
  if (routes.length !== httpDecorators) {
    throw new Error(
      `the parser saw ${httpDecorators} HTTP decorators and attributed ${routes.length}. ` +
        'A route was dropped, and an incomplete census is a false clean bill of health.',
    );
  }

  return routes;
}

const routes = census();

if (process.argv.includes('--json')) {
  process.stdout.write(JSON.stringify(routes, null, 2));
} else {
  const undecorated = routes.filter((r) => r.guards.length === 0);
  const unaccounted = undecorated.filter((r) => r.mechanisms.length === 0);
  console.log(`\nROUTE CENSUS — ${routes.length} routes across the API\n`);
  for (const g of GUARDS) {
    const n = routes.filter((r) => r.guards.includes(g)).length;
    console.log(`  @${g}`.padEnd(24) + `${n}`);
  }
  console.log('  no decorator'.padEnd(24) + `${undecorated.length}`);
  for (const m of ['session-helper', 'inline-refusal', 'current-session-param', 'cron-secret', 'webhook-signature']) {
    const n = undecorated.filter((r) => r.mechanisms.includes(m)).length;
    if (n) console.log(`    of those, ${m}`.padEnd(24) + ` ${n}`);
  }
  console.log('  nothing detected'.padEnd(24) + `${unaccounted.length}`);
  console.log('\n  No decorator and no mechanism detected — each needs a decision:\n');
  for (const r of unaccounted) {
    console.log(`    ${r.method.padEnd(6)} ${r.path.padEnd(46)} ${r.file}:${r.line}`);
  }
  console.log('');
}
