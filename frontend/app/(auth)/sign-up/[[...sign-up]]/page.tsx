import { SignUp } from '@clerk/nextjs';
import { Sparkles } from 'lucide-react';
import { clerkAppearance } from '@/lib/clerk-appearance';

export default function SignUpPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-950">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-indigo-500 via-purple-500 to-blue-500 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-bold text-xl text-slate-50">Insight AI</span>
        </div>
        <SignUp appearance={clerkAppearance} signInUrl="/sign-in" />
      </div>
    </div>
  );
}
