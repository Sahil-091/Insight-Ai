# Insight AI \u2014 Next.js Frontend

A complete, runnable Next.js 16 App Router project \u2014 not another artifact.
It is **not** a finished app: a few pages are ported at full fidelity to
prove the pattern end-to-end, and the rest are honest, specific stubs (see
"What's ported vs. stubbed" below) rather than silently-broken placeholders.

## Start here

```bash
npm install
cp .env.local.example .env.local   # fill in real values, see "Clerk setup" below
npm run dev
```

That's it \u2014 `package.json`, `next.config.mjs`, `tsconfig.json`,
`postcss.config.js`, `tailwind.config.ts`, and `components.json` are all
included and consistent with each other. Two honesty notes on exactly what
that "complete" claim covers:

- **Version numbers use caret ranges** (`^16.0.0`, `^4.1.18`, etc.) deliberately.
  This project was built without npm registry access, so exact current
  patch versions couldn't be confirmed by installing them \u2014 caret ranges
  mean `npm install` resolves to whatever's actually latest-compatible at
  install time rather than trusting a guessed exact version. The
  *structural* facts (Next.js 16 uses `proxy.ts` not `middleware.ts`;
  Tailwind v4's CSS-first config shape; shadcn's current v4 setup pattern)
  were checked against live docs rather than guessed \u2014 see "What was
  verified" further down.
- **`npm install && npm run dev` has not actually been run.** This sandbox
  has no network access to install packages or start a dev server against
  real npm. Every file was written as carefully and correctly as possible
  and checked with `tsc` against hand-built type stubs for every external
  package (React, Next, Clerk, Radix, CVA, etc.) to catch real structural
  errors \u2014 that check passed clean \u2014 but a stub is still a stand-in for
  the real package, not the real package. The first actual `npm install`
  is the real test.

## Every page is a real implementation now

Nothing in `app/dashboard/` is a placeholder \u2014 all 9 dashboard pages plus
the landing page and both auth pages render real UI backed by real backend
calls (or, for the 4 pages ported from earlier artifacts, real client-side
logic). What each one is and where it came from:

**Ported from artifacts, adapted to call the real backend instead of the
artifact's client-side/direct-to-Anthropic logic:**
- `app/page.tsx` \u2014 the landing page, essentially 1:1. Only real changes:
  `next/font` replaces the runtime Google Fonts `<style>` tag, and CTAs are
  real `<Link href="/sign-up">`s.
- `app/dashboard/layout.tsx` \u2014 the sidebar/topbar shell. Real routing via
  `<Link>` + `usePathname()` instead of the artifact's `activeView` state;
  Clerk's `<UserButton>` replaces the hardcoded "JD" avatar.
- `app/dashboard/page.tsx`, `datasets/page.tsx` \u2014 fetch real datasets via
  `GET /api/datasets` instead of seeded mock state.
- `app/dashboard/upload/page.tsx` \u2014 the artifact's client-side Papa Parse /
  SheetJS parsing is gone entirely; this page uploads the raw file and
  renders whatever the backend's tested `profiler.py` sends back.
- `app/dashboard/insights/page.tsx` + `insights/[datasetId]/` \u2014 the tabbed
  Insights/Chat/ML view. This is the one with the architecturally important
  change: the artifact called `fetch('https://api.anthropic.com/...')`
  directly from the browser (an Artifact-only capability); every AI call
  here goes through `client.getInsights()` / `client.sendChatMessage()` in
  `lib/api.ts` instead, which hit the backend \u2014 the only place holding the
  real `ANTHROPIC_API_KEY`.
- `app/dashboard/reports/page.tsx` \u2014 the artifact's disabled "Download PDF"
  button is now real, via `client.downloadReport()`.
- `app/dashboard/settings/page.tsx`, `profile/page.tsx` \u2014 wired to Clerk's
  `useUser()` for real name/email/avatar instead of "demo@insightai.app",
  and to `client.deleteAccount()` for a real (if Clerk-account-preserving \u2014
  see `backend/app/routers/users.py`) account deletion.

**Built from scratch (no artifact ever covered these):**
- `app/dashboard/eda/page.tsx` \u2014 dataset summary, a hand-rendered
  correlation heatmap, and a clickable column-summary table that loads a
  distribution chart per column.
- `app/dashboard/visualizations/page.tsx` \u2014 an interactive chart-type
  explorer (Distribution / Boxplot / Scatter / Violin / Bar-Pie) with column
  pickers. Boxplot and violin are hand-built SVG, since recharts has no
  native component for either \u2014 built from the backend's five-number-summary
  and KDE endpoints respectively.

**Real infrastructure, available but not retrofitted onto existing pages:**
- `components/ui/` \u2014 shadcn/ui is actually set up (`components.json`,
  `lib/utils.ts`'s `cn()`, Tailwind v4's `@theme inline` pattern in
  `globals.css`), with Button/Card/Input/Label as a real starting set.
  Existing pages keep their own explicit `isDark`-driven Tailwind classes
  rather than being rewritten to consume shadcn \u2014 that would've been
  unrequested churn on already-working UI. Run
  `npx shadcn@latest add <component>` for more.
- `lib/api.ts` \u2014 typed client for every backend endpoint (including the
  EDA/visualization ones), each call automatically carrying the current
  Clerk session token.
- `lib/types.ts` \u2014 TypeScript types mirroring the backend's Pydantic
  schemas.

## The one architectural rule that matters most


**AI insights and chat must go through your own backend, never the browser,
in the real app.** The dashboard artifact could call
`fetch('https://api.anthropic.com/v1/messages')` directly from the browser
with no API key because Artifacts have a special, sandboxed calling
mechanism for exactly that. A real deployed Next.js site has no such thing,
and shipping your `ANTHROPIC_API_KEY` to client-side code would leak it to
anyone who opens devtools. Every AI call in a finished port goes through
`client.getInsights()` / `client.sendChatMessage()` in `lib/api.ts`, which
hit your FastAPI backend \u2014 the only place that should hold the real key.

The rule-based ML advisor is different: `suggestMlTasks()` (the JS port
from Phase 4) never called Claude to begin with, so if you want it to keep
working standalone you could leave it as-is. The scaffold instead points
the insights page at the backend's `/ml/suggestions` endpoint for
consistency \u2014 one profiling implementation (the tested Python one) instead
of two copies to keep in sync.

## Why not the custom auth artifact, wired to Clerk hooks

insight-ai-auth.jsx is a fully custom login/signup UI. Wiring custom UI
like that to Clerk directly is a real, supported pattern
(`useSignIn()`/`useSignUp()`), and if you want pixel parity with that
artifact, it's worth pursuing. But when checked against Clerk's current
docs, the exact method signatures for that specific API weren't fully
consistent across doc pages \u2014 which reads as an API surface that's still
settling, not a solved reference to copy from confidently. Rather than ship
a guessed method signature for something as easy to get subtly, silently
wrong as an auth flow, this scaffold uses Clerk's prebuilt `<SignIn>` /
`<SignUp>` components with brand theming via `appearance` \u2014 a stable,
long-documented API \u2014 and gets email verification, MFA, and bot protection
included for free besides. If you want full custom control, verify the
current `useSignIn`/`useSignUp` method names against Clerk's own "Build
your own UI" docs directly before wiring them up.

## Clerk setup

1. Create an application at [dashboard.clerk.com](https://dashboard.clerk.com).
2. Copy the publishable key and secret key into `.env.local`.
3. Enable Google as a sign-in method under **User & Authentication → Social Connections** (this is what makes "Continue with Google" real inside the prebuilt `<SignIn>` component \u2014 no custom OAuth code needed).
4. Under **API Keys → JWT Templates** (or the JWKS section of your dashboard), grab the JWKS URL and issuer \u2014 these go into the *backend's* `.env` as `CLERK_JWKS_URL` / `CLERK_ISSUER` (see `backend/README.md`), not this project's.

## Deployment

**Vercel**: once this is a real project with a `package.json`, `vercel deploy`
(or connecting the repo in the Vercel dashboard) is close to zero-config for
Next.js. Set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, and
`NEXT_PUBLIC_API_URL` (your deployed Railway backend URL) as Vercel project
environment variables.

**Backend → Railway**: see `backend/README.md` \u2014 `Dockerfile` and
`railway.toml` are already there and tested for build correctness as much
as they can be without a live Railway account.

## What was verified vs. assumed

Three things here came from live web searches rather than training-data
memory, specifically because they're exactly the kind of fast-moving,
easy-to-get-confidently-wrong detail worth checking rather than guessing:
the Next.js 16 `middleware.ts` \u2192 `proxy.ts` rename (confirmed current, and
confirmed as a real runtime change, not cosmetic); Clerk's `appearance`/
`variables` theming API (confirmed stable and confirmed the specific
variable names used in `lib/clerk-appearance.ts`); and shadcn/ui's current
Tailwind-v4 setup (confirmed the `@theme inline` two-layer CSS variable
pattern, confirmed CSS variables need to be *bare* OKLCH values rather than
wrapped in `oklch()`/`hsl()` \u2014 wrapping them silently breaks opacity
modifiers like `bg-primary/50` \u2014 and confirmed `components.json`'s current
shape, including the `"config": ""` and `iconLibrary` fields, neither of
which existed in shadcn's Tailwind v3 setup). The `useSignIn`/`useSignUp`
custom-hook API was also checked, and specifically *not* used in this
scaffold because that check surfaced inconsistency rather than confidence
\u2014 see "Why not the custom auth artifact" above.

Everything else here (the App Router file conventions, `usePathname()`,
async route `params`, Clerk's `<UserButton>`) reflects patterns stable for
long enough that they weren't independently re-verified against live docs
in this session. If something doesn't compile, that's the first place to
look \u2014 not the Next.js 16 / Clerk appearance pieces above, which were.
