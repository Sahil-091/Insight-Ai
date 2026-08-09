'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useTheme } from '@/components/theme-provider';
import { useInsightAIClient } from '@/lib/api';
import type { UploadResponse } from '@/lib/types';
import { UploadCloud, Check, AlertCircle, Loader2, Sparkles } from 'lucide-react';

function formatBytes(bytes: number) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

// The artifact's parseCSVFile/parseExcelFile/computeQuality (Papa Parse +
// SheetJS running in the browser) are gone from this page entirely -- that
// logic now lives server-side in app/services/profiler.py, already tested
// in Phase 3. This page just uploads the raw file and renders whatever the
// backend hands back.
export default function UploadPage() {
  const { isDark } = useTheme();
  const client = useInsightAIClient();
  const router = useRouter();

  const [status, setStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [fileMeta, setFileMeta] = useState<{ name: string; size: string } | null>(null);
  const [result, setResult] = useState<UploadResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const textMuted = isDark ? 'text-slate-400' : 'text-slate-600';
  const cardBg = isDark ? 'bg-slate-900/60' : 'bg-white';
  const cardBorder = isDark ? 'border-slate-800' : 'border-slate-200';

  async function handleFile(file: File) {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!['csv', 'xlsx', 'xls', 'zip'].includes(ext)) {
      setStatus('error');
      setErrorMsg(`".${ext}" isn\u2019t supported. Upload a CSV, Excel, or zipped Kaggle dataset.`);
      return;
    }

    setStatus('uploading');
    setFileMeta({ name: file.name, size: formatBytes(file.size) });
    setErrorMsg('');

    try {
      const response = await client.uploadDataset(file);
      setResult(response);
      setStatus('success');
    } catch (err) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'Upload failed.');
    }
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="font-display text-2xl sm:text-3xl font-bold mb-1">Upload a dataset</h1>
        <p className={textMuted}>CSV, Excel, or a zipped Kaggle dataset.</p>
      </div>

      {(status === 'idle' || status === 'error') && (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files?.[0];
            if (file) handleFile(file);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`rounded-2xl border-2 border-dashed ${status === 'error' ? 'border-red-500/50' : cardBorder} ${cardBg} p-12 sm:p-16 text-center cursor-pointer hover:border-indigo-500/50 transition-colors`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls,.zip"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
              e.target.value = '';
            }}
          />
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center mb-5">
            <UploadCloud className="w-6 h-6 text-white" />
          </div>
          <p className="font-semibold mb-1">Drag & drop your file here</p>
          <p className={`text-sm ${textMuted} mb-5`}>or click to browse</p>

          {status === 'error' && (
            <div className="mt-6 inline-flex items-center gap-2 text-sm text-red-400 bg-red-500/10 px-4 py-2.5 rounded-lg">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {errorMsg}
            </div>
          )}
        </div>
      )}

      {status === 'uploading' && fileMeta && (
        <div className={`rounded-2xl border ${cardBorder} ${cardBg} p-8 flex items-center gap-3`}>
          <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
          <div>
            <div className="text-sm font-medium">{fileMeta.name}</div>
            <div className={`text-xs ${textMuted}`}>{fileMeta.size} \u00b7 Uploading and profiling on the server\u2026</div>
          </div>
        </div>
      )}

      {status === 'success' && result && (
        <div className={`rounded-2xl border ${cardBorder} ${cardBg} p-8`}>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
              <Check className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="text-sm font-medium">{result.dataset.filename}</div>
              <div className={`text-xs ${textMuted}`}>{fileMeta?.size} \u00b7 Uploaded</div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-6">
            <div className={`p-3 rounded-xl border ${cardBorder} text-center`}>
              <div className="text-lg font-bold font-display">{result.summary.row_count.toLocaleString()}</div>
              <div className={`text-xs ${textMuted}`}>Rows</div>
            </div>
            <div className={`p-3 rounded-xl border ${cardBorder} text-center`}>
              <div className="text-lg font-bold font-display">{result.summary.column_count}</div>
              <div className={`text-xs ${textMuted}`}>Columns</div>
            </div>
            <div className={`p-3 rounded-xl border ${cardBorder} text-center`}>
              <div className="text-lg font-bold font-display">{result.quality_score}%</div>
              <div className={`text-xs ${textMuted}`}>Quality</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => router.push(`/dashboard/insights/${result.dataset.id}`)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              <Sparkles className="w-4 h-4" />
               {/* // Generate AI Insights */}
            </button>
            <button
              onClick={() => router.push('/dashboard/datasets')}
              className={`px-5 py-2.5 rounded-lg border ${cardBorder} text-sm font-semibold ${textMuted}`}
            >
              View in My Datasets
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
