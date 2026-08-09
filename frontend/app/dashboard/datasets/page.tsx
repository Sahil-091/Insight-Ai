'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTheme } from '@/components/theme-provider';
import { useInsightAIClient } from '@/lib/api';
import type { Dataset } from '@/lib/types';
import { Upload, FolderOpen, File, Loader2, AlertCircle } from 'lucide-react';

export default function DatasetsPage() {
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

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mb-1">My Datasets</h1>
          <p className={textMuted}>
            {datasets.length} dataset{datasets.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Link
          href="/dashboard/upload"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-sm font-semibold hover:opacity-90 transition-opacity"
        >
          <Upload className="w-4 h-4" />
          Upload dataset
        </Link>
      </div>

      {datasets.length === 0 ? (
        <div className={`rounded-2xl border-2 border-dashed ${cardBorder} p-16 text-center`}>
          <FolderOpen className={`w-10 h-10 mx-auto mb-4 ${textMuted}`} />
          <h3 className="font-semibold mb-1">No datasets yet</h3>
          <p className={`text-sm ${textMuted} mb-5`}>Upload a CSV or Excel file to get started.</p>
          <Link href="/dashboard/upload" className="px-4 py-2 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-sm font-semibold">
            Upload a dataset
          </Link>
        </div>
      ) : (
        <div className={`rounded-2xl border ${cardBorder} ${cardBg} overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className={`border-b ${cardBorder} ${textMuted} text-xs uppercase tracking-wide`}>
                  <th className="text-left font-medium px-5 py-3 whitespace-nowrap">Name</th>
                  <th className="text-left font-medium px-5 py-3 whitespace-nowrap">Rows</th>
                  <th className="text-left font-medium px-5 py-3 whitespace-nowrap">Columns</th>
                  <th className="text-left font-medium px-5 py-3 whitespace-nowrap">Size</th>
                  <th className="text-left font-medium px-5 py-3 whitespace-nowrap">Quality</th>
                  <th className="text-left font-medium px-5 py-3 whitespace-nowrap">Uploaded</th>
                  <th className="text-left font-medium px-5 py-3 whitespace-nowrap">Status</th>
                  <th className="text-left font-medium px-5 py-3 whitespace-nowrap">Insights</th>
                </tr>
              </thead>
              <tbody>
                {datasets.map((d) => (
                  <tr key={d.id} className={`border-b last:border-b-0 ${cardBorder} hover:bg-indigo-500/5 transition-colors`}>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <File className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                        <span className="font-medium truncate max-w-[200px] inline-block align-middle">{d.filename}</span>
                      </div>
                    </td>
                    <td className={`px-5 py-3.5 whitespace-nowrap ${textMuted}`}>{d.row_count != null ? d.row_count.toLocaleString() : '\u2014'}</td>
                    <td className={`px-5 py-3.5 whitespace-nowrap ${textMuted}`}>{d.column_count ?? '\u2014'}</td>
                    <td className={`px-5 py-3.5 whitespace-nowrap ${textMuted}`}>{(d.size_bytes / 1024).toFixed(1)} KB</td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      {d.quality_score != null ? (
                        <span
                          className={`text-xs font-medium px-2 py-1 rounded-full ${
                            d.quality_score >= 90 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
                          }`}
                        >
                          {d.quality_score}%
                        </span>
                      ) : (
                        <span className={`text-xs ${textMuted}`}>\u2014</span>
                      )}
                    </td>
                    <td className={`px-5 py-3.5 whitespace-nowrap ${textMuted}`}>{new Date(d.uploaded_at).toLocaleDateString()}</td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${d.status === 'ready' ? 'text-emerald-400' : 'text-amber-400'}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${d.status === 'ready' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                        {d.status === 'ready' ? 'Ready' : 'Processing'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      {d.status === 'ready' ? (
                        <Link href={`/dashboard/insights/${d.id}`} className="text-xs font-medium text-indigo-400 hover:underline">
                          View
                        </Link>
                      ) : (
                        <span className={`text-xs ${textMuted} opacity-40`}>View</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
