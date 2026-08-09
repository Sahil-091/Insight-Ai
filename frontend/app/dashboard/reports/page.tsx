'use client';

import { useEffect, useState } from 'react';
import { useTheme } from '@/components/theme-provider';
import { useInsightAIClient } from '@/lib/api';
import type { AIInsights, Dataset, MLSuggestion } from '@/lib/types';
import { Download, File, ArrowRight, Loader2, AlertCircle, Info } from 'lucide-react';

export default function ReportsPage() {
  const { isDark } = useTheme();
  const client = useInsightAIClient();
  const [datasets, setDatasets] = useState<Dataset[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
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

  const selected = datasets.find((d) => d.id === selectedId) ?? null;

  if (!selected) {
    const ready = datasets.filter((d) => d.status === 'ready');
    return (
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <h1 className="font-display text-2xl sm:text-3xl font-bold mb-1">Reports</h1>
          <p className={textMuted}>Pick a dataset to preview its report.</p>
        </div>
        {ready.length === 0 ? (
          <div className={`rounded-2xl border-2 border-dashed ${cardBorder} p-16 text-center`}>
            <File className={`w-10 h-10 mx-auto mb-4 ${textMuted}`} />
            <h3 className="font-semibold mb-1">No datasets ready yet</h3>
            <p className={`text-sm ${textMuted}`}>Upload a dataset first, then come back here.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {ready.map((d) => (
              <button
                key={d.id}
                onClick={() => setSelectedId(d.id)}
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

  return <ReportPreview dataset={selected} onBack={() => setSelectedId(null)} />;
}

function ReportPreview({ dataset, onBack }: { dataset: Dataset; onBack: () => void }) {
  const { isDark } = useTheme();
  const client = useInsightAIClient();
  const [insights, setInsights] = useState<AIInsights | null>(null);
  const [mlSuggestions, setMlSuggestions] = useState<MLSuggestion[] | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');

  const textMuted = isDark ? 'text-slate-400' : 'text-slate-600';
  const cardBg = isDark ? 'bg-slate-900/60' : 'bg-white';
  const cardBorder = isDark ? 'border-slate-800' : 'border-slate-200';

  useEffect(() => {
    client.getInsights(dataset.id, false).then((res) => setInsights(res.insights)).catch(() => setInsights(null));
    client.getMlSuggestions(dataset.id).then((res) => setMlSuggestions(res.suggestions)).catch(() => setMlSuggestions([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset.id]);

  async function handleDownload() {
    setDownloading(true);
    setDownloadError('');
    try {
      await client.downloadReport(dataset.id, `${dataset.filename.replace(/\.[^.]+$/, '')}_report.pdf`);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Report generation failed.');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto">
      <button onClick={onBack} className={`text-xs font-medium ${textMuted} hover:underline mb-4 inline-flex items-center gap-1`}>
        &larr; All datasets
      </button>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mb-1">{dataset.filename}</h1>
          <p className={textMuted}>Report preview</p>
        </div>
        <button
          onClick={handleDownload}
          disabled={downloading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-sm font-semibold hover:opacity-90 disabled:opacity-60 transition-opacity"
        >
          {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          {downloading ? 'Generating\u2026' : 'Download PDF'}
        </button>
      </div>

      {downloadError && (
        <div className="mb-4 flex items-center gap-2 text-sm text-red-400 bg-red-500/10 px-4 py-2.5 rounded-lg">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {downloadError}
        </div>
      )}

      <div className={`rounded-2xl border ${cardBorder} ${cardBg} p-5 mb-4`}>
        <h3 className="text-sm font-semibold mb-4">Dataset Summary</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {([
            ['Rows', dataset.row_count != null ? dataset.row_count.toLocaleString() : '\u2014'],
            ['Columns', dataset.column_count ?? '\u2014'],
            ['Size', `${(dataset.size_bytes / 1024).toFixed(1)} KB`],
            ['Quality', dataset.quality_score != null ? `${dataset.quality_score}%` : '\u2014'],
          ] as [string, string | number][]).map(([label, value]) => (
            <div key={label} className={`p-3 rounded-xl border ${cardBorder} text-center`}>
              <div className="text-lg font-bold font-display">{value}</div>
              <div className={`text-xs ${textMuted}`}>{label}</div>
            </div>
          ))}
        </div>
      </div>

      {insights ? (
        <div className={`p-5 rounded-2xl border ${cardBorder} bg-gradient-to-br from-indigo-500/10 to-purple-500/10 mb-4`}>
          <div className="text-xs font-semibold text-indigo-400 uppercase tracking-wide mb-2">Executive Summary</div>
          <p className="text-sm leading-relaxed">{insights.executive_summary}</p>
        </div>
      ) : (
        <div className={`rounded-2xl border-2 border-dashed ${cardBorder} p-6 text-center mb-4`}>
          {/* //<p className={`text-sm ${textMuted} mb-3`}>Generate AI insights first to include them in this report.</p> */}
          {/* <a href="/dashboard/insights" className="text-sm font-medium text-indigo-400 hover:underline">
            Go to AI Insights
          </a> */}
        </div>
      )}

      {mlSuggestions && mlSuggestions.length > 0 && (
        <div className={`rounded-2xl border ${cardBorder} ${cardBg} p-5 mb-4`}>
          <h3 className="text-sm font-semibold mb-3">Machine Learning Suggestions</h3>
          <div className="space-y-2">
            {mlSuggestions.map((s, i) => (
              <p key={i} className={`text-xs leading-relaxed ${textMuted}`}>
                <span className={`font-medium capitalize ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{s.task.replace('_', ' ')}</span> ({s.confidence}{' '}
                confidence) &mdash; {s.reason}
              </p>
            ))}
          </div>
        </div>
      )}

      <div className={`flex items-start gap-2 text-xs ${textMuted}`}>
        <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
        <span>The downloaded PDF also includes a correlation heatmap not shown in this preview.</span>
      </div>
    </div>
  );
}
