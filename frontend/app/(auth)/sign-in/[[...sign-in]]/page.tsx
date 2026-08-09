import { SignIn } from '@clerk/nextjs';
import { Sparkles } from 'lucide-react';
import { clerkAppearance } from '@/lib/clerk-appearance';

// The [[...sign-in]] catch-all path is required by Clerk's <SignIn />
// component -- it handles multi-step flows (email verification, MFA)
// internally by navigating to sub-paths under this route.
export default function SignInPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-950">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-indigo-500 via-purple-500 to-blue-500 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-bold text-xl text-slate-50">Insight AI</span>
        </div>
        <SignIn appearance={clerkAppearance} signUpUrl="/sign-up" />
      </div>
    </div>
  );
}
