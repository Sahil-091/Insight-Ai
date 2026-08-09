'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useUser } from '@clerk/nextjs';
import { useTheme } from '@/components/theme-provider';
import { useInsightAIClient } from '@/lib/api';
import type { Dataset } from '@/lib/types';
import { Sparkles, Loader2 } from 'lucide-react';

export default function ProfilePage() {
  const { isDark } = useTheme();
  const { user } = useUser();
  const client = useInsightAIClient();
  const [datasets, setDatasets] = useState<Dataset[] | null>(null);

  useEffect(() => {
    client.listDatasets().then(setDatasets).catch(() => setDatasets([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const textMuted = isDark ? 'text-slate-400' : 'text-slate-600';
  const cardBg = isDark ? 'bg-slate-900/60' : 'bg-white';
  const cardBorder = isDark ? 'border-slate-800' : 'border-slate-200';

  const withQuality = (datasets ?? []).filter((d) => d.quality_score != null);
  const avgQuality = withQuality.length
    ? Math.round(withQuality.reduce((s, d) => s + (d.quality_score ?? 0), 0) / withQuality.length)
    : 0;

  const initials =
    [user?.firstName, user?.lastName]
      .filter(Boolean)
      .map((n) => n!.charAt(0))
      .join('')
      .toUpperCase() || user?.primaryEmailAddress?.emailAddress?.charAt(0).toUpperCase() || '?';

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    : '\u2014';

  return (
    <div className="max-w-2xl mx-auto">
      <div className={`rounded-2xl border ${cardBorder} ${cardBg} p-8 text-center mb-6`}>
        {user?.imageUrl ? (
          <Image src={user.imageUrl} alt="" width={80} height={80} className="w-20 h-20 mx-auto rounded-full mb-4 object-cover" />
        ) : (
          <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white text-2xl font-bold mb-4">
            {initials}
          </div>
        )}
        <h1 className="font-display text-xl font-bold mb-1">{user?.fullName || user?.username || 'Your account'}</h1>
        <p className={`text-sm ${textMuted} mb-3`}>{user?.primaryEmailAddress?.emailAddress ?? '\u2014'}</p>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400">
          <Sparkles className="w-3 h-3" />
          Free Plan
        </span>
      </div>

      {!datasets ? (
        <div className="text-center py-8">
          <Loader2 className="w-5 h-5 mx-auto animate-spin text-indigo-400" />
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4 mb-6">
          {([
            ['Datasets', datasets.length],
            ['Avg. Quality', `${avgQuality}%`],
            ['Member since', memberSince],
          ] as [string, string | number][]).map(([label, value]) => (
            <div key={label} className={`p-4 rounded-2xl border ${cardBorder} ${cardBg} text-center`}>
              <div className="text-lg font-bold font-display">{value}</div>
              <div className={`text-xs ${textMuted}`}>{label}</div>
            </div>
          ))}
        </div>
      )}

      <div className={`rounded-2xl border ${cardBorder} ${cardBg} p-5 flex items-center justify-between flex-wrap gap-4`}>
        <div>
          <h3 className="font-semibold text-sm mb-1">Free Plan</h3>
          <p className={`text-xs ${textMuted}`}>3 datasets / month, core EDA & charts, community support.</p>
        </div>
        <button className="px-4 py-2 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-sm font-semibold hover:opacity-90 transition-opacity flex-shrink-0">
          Upgrade to Pro
        </button>
      </div>
    </div>
  );
}
