'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTheme } from '@/components/theme-provider';
import { useInsightAIClient } from '@/lib/api';
import type { Dataset } from '@/lib/types';
import { Brain, File, ArrowRight, Loader2, AlertCircle } from 'lucide-react';

export default function InsightsIndexPage() {
  const { isDark } = useTheme();
  const client = useInsightAIClient();
  const router = useRouter();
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
      <div className="max-w-2xl mx-auto text-center py-16">
        <AlertCircle className="w-8 h-8 mx-auto text-red-400 mb-3" />
        <p className={`text-sm ${textMuted}`}>{error}</p>
      </div>
    );
  }

  if (!datasets) {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <Loader2 className="w-6 h-6 mx-auto animate-spin text-indigo-400" />
      </div>
    );
  }

  const ready = datasets.filter((d) => d.status === 'ready');

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
       <h1 className="font-display text-2xl sm:text-3xl font-bold mb-1">AI Insights</h1>
        <p className={textMuted}>Pick a dataset to analyze.</p>
      </div>

      {ready.length === 0 ? (
        <div className={`rounded-2xl border-2 border-dashed ${cardBorder} p-16 text-center`}>
          <Brain className={`w-10 h-10 mx-auto mb-4 ${textMuted}`} />
          <h3 className="font-semibold mb-1">No datasets ready yet</h3>
          <p className={`text-sm ${textMuted}`}>Upload a dataset first, then come back here.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {ready.map((d) => (
            <button
              key={d.id}
              onClick={() => router.push(`/dashboard/insights/${d.id}`)}
              className={`w-full flex items-center justify-between px-5 py-4 rounded-xl border ${cardBorder} ${cardBg} hover:border-indigo-500/50 transition-colors text-left`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <File className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{d.filename}</div>
                  <div className={`text-xs ${textMuted}`}>{d.row_count != null ? `${d.row_count.toLocaleString()} rows` : ''}</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-indigo-400 flex-shrink-0" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
