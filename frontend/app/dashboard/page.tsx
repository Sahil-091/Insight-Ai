'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTheme } from '@/components/theme-provider';
import { useInsightAIClient } from '@/lib/api';
import type { Dataset } from '@/lib/types';
import { FolderOpen, Check, BarChart3, Brain, File, UploadCloud, Loader2, AlertCircle } from 'lucide-react';

// The artifact seeded `datasets` as local React state (SEED_DATASETS +
// whatever you uploaded that session). Here it's fetched for real from
// GET /api/datasets, scoped server-side to whoever is signed in.
export default function DashboardHomePage() {
  const { isDark } = useTheme();
  const client = useInsightAIClient();
  const [datasets, setDatasets] = useState<Dataset[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    client
      .listDatasets()
      .then(setDatasets)
      .catch((e: Error) => setError(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const textMuted = isDark ? 'text-slate-400' : 'text-slate-600';
  const cardBg = isDark ? 'bg-slate-900/60' : 'bg-white';
  const cardBorder = isDark ? 'border-slate-800' : 'border-slate-200';

  if (error) {
    return (
      <div className="max-w-6xl mx-auto text-center py-16">
        <AlertCircle className="w-8 h-8 mx-auto text-red-400 mb-3" />
        <p className={`text-sm ${textMuted}`}>{error}</p>
        <p className={`text-xs ${textMuted} mt-2`}>Is the backend running at NEXT_PUBLIC_API_URL?</p>
      </div>
    );
  }

  if (!datasets) {
    return (
      <div className="max-w-6xl mx-auto text-center py-16">
        <Loader2 className="w-6 h-6 mx-auto animate-spin text-indigo-400" />
      </div>
    );
  }

  const withQuality = datasets.filter((d) => d.quality_score != null);
  const avgQuality = withQuality.length
    ? Math.round(withQuality.reduce((s, d) => s + (d.quality_score ?? 0), 0) / withQuality.length)
    : 0;
  const totalRows = datasets.reduce((s, d) => s + (d.row_count || 0), 0);

  const stats = [
    { label: 'Datasets', value: datasets.length, icon: FolderOpen },
    { label: 'Avg. data quality', value: `${avgQuality}%`, icon: Check },
    { label: 'Rows analyzed', value: totalRows.toLocaleString(), icon: BarChart3 },
    //{ label: 'AI insights ready', value: String(datasets.filter((d) => d.status === 'ready').length), icon: Brain },
  ];

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="font-display text-2xl sm:text-3xl font-bold mb-1">Welcome back</h1>
        <p className={textMuted}>Here&rsquo;s what&rsquo;s happening with your data.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((s) => (
          <div key={s.label} className={`p-5 rounded-2xl border ${cardBorder} ${cardBg}`}>
            <s.icon className="w-4 h-4 text-indigo-400 mb-3" />
            <div className="text-2xl font-bold font-display mb-0.5">{s.value}</div>
            <div className={`text-xs ${textMuted}`}>{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className={`lg:col-span-2 rounded-2xl border ${cardBorder} ${cardBg} overflow-hidden`}>
          <div className={`px-5 py-4 border-b ${cardBorder} flex items-center justify-between`}>
            <span className="font-semibold text-sm">Recent datasets</span>
            <Link href="/dashboard/datasets" className="text-xs font-medium text-indigo-400 hover:underline">
              View all
            </Link>
          </div>
          {datasets.length === 0 ? (
            <div className="p-8 text-center">
              <p className={`text-sm ${textMuted}`}>No datasets yet.</p>
            </div>
          ) : (
            datasets.slice(0, 4).map((d) => (
              <Link
                key={d.id}
                href={d.status === 'ready' ? `/dashboard/insights/${d.id}` : '#'}
                className={`flex items-center justify-between px-5 py-3 border-t ${cardBorder} transition-colors ${
                  d.status === 'ready' ? 'hover:bg-indigo-500/5' : 'pointer-events-none opacity-70'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-8 h-8 rounded-lg ${isDark ? 'bg-slate-800' : 'bg-slate-100'} flex items-center justify-center flex-shrink-0`}>
                    <File className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{d.filename}</div>
                    <div className={`text-xs ${textMuted}`}>{d.row_count != null ? `${d.row_count.toLocaleString()} rows` : 'Processing'}</div>
                  </div>
                </div>
                {d.quality_score != null ? (
                  <span
                    className={`text-xs font-medium px-2 py-1 rounded-full flex-shrink-0 ${
                      d.quality_score >= 90 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
                    }`}
                  >
                    {d.quality_score}%
                  </span>
                ) : (
                  <span className={`text-xs flex-shrink-0 ${textMuted}`}>&mdash;</span>
                )}
              </Link>
            ))
          )}
        </div>

        <Link
          href="/dashboard/upload"
          className={`rounded-2xl border-2 border-dashed ${cardBorder} hover:border-indigo-500/50 transition-colors flex flex-col items-center justify-center text-center p-8 gap-3`}
        >
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center">
            <UploadCloud className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="font-semibold text-sm mb-1">Upload a dataset</div>
            <p className={`text-xs ${textMuted}`}>CSV, Excel, or a zipped Kaggle dataset</p>
          </div>
        </Link>
      </div>
    </div>
  );
}
