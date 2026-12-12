import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { isPlatformOrigin } from '@jessmove/shared';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AllowanceFilter } from './common/allowance.filter';
import { InstructionFilter } from './common/instruction.filter';
import { SignatureInterceptor } from './common/signature.interceptor';

/** The slice of the response the header middleware writes to. */
interface ResponseLike {
  setHeader: (name: string, value: string) => void;
  removeHeader?: (name: string) => void;
}

/**
 * Everything that makes the app the JESS MOVE API, independent of how it
 * is served.
 *
 * `main.ts` is the only entry point — locally it listens on :4000, and on
 * Vercel the backend framework preset finds the compiled `main.js` in the
 * output directory and runs the same listening server. One entry point,
 * one configuration, nothing to drift.
 *
 * That sentence was deleted from this file on the theory that no such
 * preset existed, and a serverless handler was added beside `main.ts` to
 * replace it. Both were wrong. The preset does exist and searches the
 * output directory for `src/main.*`, `main.*`, `app.*` or `server.*`; the
 * project was pointing it at a directory with none of those in it. Worse,
 * the handler sat in `api/`, whose mere presence makes the builder emit
 * `^/api(/.*)?$ -> 404` ahead of the catch-all — a 404 over the whole API,
 * since every route here is under the `api` prefix.
 *
 * So: nothing in this application needed changing to deploy. One line of
 * `vercel.json` did.
 */
export function configureApp(app: INestApplication): INestApplication {
  // Uploads arrive as base64 inside JSON; the 12mb ceiling covers the 10MB
  // cover-image limit plus base64's one-third overhead. Registered through
  // Nest so req.rawBody keeps working — the Stripe webhook depends on it.
  const express = app as NestExpressApplication;
  if (typeof express.useBodyParser === 'function') {
    express.useBodyParser('json', { limit: '15mb' });
    express.useBodyParser('urlencoded', { extended: true, limit: '15mb' });
  }

  /**
   * Security headers, and the removal of one that should never have been
   * sent.
   *
   * The site sets these in `apps/frontend/vercel.json`. The API set none
   * of them, and answered every request with `X-Powered-By: Express` —
   * so the one host that returns members' data, moves money and takes the
   * Stripe webhook was also the one host announcing its framework and
   * omitting every hardening header the site had.
   *
   * Written by hand rather than by adding Helmet. This is nine header
   * assignments; a dependency for nine header assignments is a dependency
   * to audit, patch and explain forever.
   *
   * `frame-ancestors 'none'` and a `default-src 'none'` CSP are safe here
   * in a way they would not be on the site: this host serves JSON. There
   * is nothing to frame and nothing to load.
   */
  const server = app as unknown as {
    use: (fn: (req: unknown, res: ResponseLike, next: () => void) => void) => void;
    getHttpAdapter?: () => { getInstance?: () => { disable?: (s: string) => void } };
  };

  server.getHttpAdapter?.()?.getInstance?.()?.disable?.('x-powered-by');

  server.use((_req: unknown, res: ResponseLike, next: () => void) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    // Two years, matching the site. An API reached over plain HTTP once is
    // an API whose session cookie has been read once.
    res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
    res.removeHeader?.('X-Powered-By');
    next();
  });

  app.setGlobalPrefix(process.env.API_PREFIX ?? 'api');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalInterceptors(new SignatureInterceptor());

  // An empty allowance is a 402 with an explanation, never a 500 that
  // tells the client to retry something that will never succeed. Text
  // written as an instruction to the system is a 400 that says how to
  // rephrase, never a stack trace and never a lesson in what got close.
  app.useGlobalFilters(new AllowanceFilter(), new InstructionFilter());

  /**
   * Who may call this API from a browser.
   *
   * CORS_ORIGINS is the answer when it is set. When it is not, the default
   * used to be localhost alone — which on a real deployment means the live
   * site cannot call its own API and every signed-in screen is broken,
   * with a console error nobody outside the browser ever sees. So the
   * platform's own origins are always allowed, and local development is
   * kept for the times somebody is doing exactly that.
   */
  const configured = (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  /*
   * "Ours" is decided in one place.
   *
   * This had its own apex-and-www list and its own subdomain regular
   * expression, and the billing routes were about to grow a second pair
   * meaning the same thing. Two definitions of which origins belong to
   * this platform drift, and the day they disagree one of them is wrong
   * in the permissive direction. `isPlatformOrigin` is now the only one,
   * shared with the redirect check in packages/shared.
   *
   * Behaviour is deliberately unchanged: the apex, www, any single-label
   * subdomain over https — which is what a preview deployment aliases to
   * — plus localhost, plus anything CORS_ORIGINS names. Localhost stays
   * allowed in every environment because that is what this already did;
   * narrowing it is a separate decision with its own way of going wrong,
   * and quietly folding it into a refactor is how a working deployment
   * breaks for a reason nobody can find.
   */
  app.enableCors({
    origin: (origin: string | undefined, done: (err: Error | null, allow?: boolean) => void) => {
      if (!origin) return done(null, true); // curl, health checks, native apps
      done(null, configured.includes(origin) || isPlatformOrigin(origin, { allowLocalhost: true }));
    },
    credentials: true,
  });

  return app;
}
