// Clerk's `appearance` + `variables` API is the stable, well-documented way
// to reskin the prebuilt <SignIn>/<SignUp> components to match a brand --
// unlike the raw useSignIn()/useSignUp() hooks (which have real, working
// custom-flow examples in Clerk's docs, but whose exact method signatures
// showed inconsistencies across doc pages when checked, suggesting that API
// surface is still settling). Prebuilt components + appearance theming also
// gets you email verification, MFA, rate limiting, and bot protection for
// free -- a hand-rolled custom flow has to reimplement all of that itself.
//
// If you want to go further than variables allow (pixel-parity with
// insight-ai-auth.jsx, including the password strength meter and the
// tab-switching single-card layout), see Clerk's "Build your own UI" /
// custom flow docs and verify the current signIn/signUp method names
// against them directly before wiring it up -- don't trust an AI-generated
// guess on that specific surface.
export const clerkAppearance = {
  variables: {
    colorPrimary: '#6366f1', // indigo-500
    colorBackground: '#0f172a', // slate-900
    colorInputBackground: '#020617', // slate-950
    colorInputText: '#f8fafc', // slate-50
    colorText: '#f8fafc',
    colorTextSecondary: '#94a3b8', // slate-400
    colorNeutral: '#64748b', // slate-500, used to derive border/hover shades
    borderRadius: '0.75rem',
    fontFamily: 'var(--font-inter)',
  },
  elements: {
    card: 'shadow-2xl',
    footerAction: 'hidden', // we render our own "don't have an account" link in the branded shell below
  },
};
