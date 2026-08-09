'use client';

const getCorrelationColor = (v: number) => {
  const value = Math.max(-1, Math.min(1, v));

  if (value <= -0.8) return "#08306B";
  if (value <= -0.6) return "#08519C";
  if (value <= -0.4) return "#2171B5";
  if (value <= -0.2) return "#6BAED6";
  if (value < 0) return "#C6DBEF";

  if (value < 0.2) return "#FEE5D9";
  if (value < 0.4) return "#FCBBA1";
  if (value < 0.6) return "#FB6A4A";
  if (value < 0.8) return "#DE2D26";

  return "#A50F15";
};

import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from 'recharts';
import { useTheme } from '@/components/theme-provider';
import { useInsightAIClient } from '@/lib/api';
import type { ColumnProfile, CorrelationMatrix, Dataset, DatasetSummary } from '@/lib/types';
import { File, ArrowRight, Loader2, AlertCircle, BarChart3 } from 'lucide-react';

export default function EDAPage() {
  const { isDark } = useTheme();
  const client = useInsightAIClient();
  const [datasets, setDatasets] = useState<Dataset[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    client.listDatasets().then(setDatasets).catch((e: Error) => setError(e.message));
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
          <h1 className="font-display text-2xl sm:text-3xl font-bold mb-1">Exploratory Data Analysis</h1>
          <p className={textMuted}>Pick a dataset to explore.</p>
        </div>
        {ready.length === 0 ? (
          <div className={`rounded-2xl border-2 border-dashed ${cardBorder} p-16 text-center`}>
            <BarChart3 className={`w-10 h-10 mx-auto mb-4 ${textMuted}`} />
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

  return <EDADetail dataset={selected} onBack={() => setSelectedId(null)} />;
}

function EDADetail({ dataset, onBack }: { dataset: Dataset; onBack: () => void }) {
  const { isDark } = useTheme();
  const client = useInsightAIClient();
  const [summary, setSummary] = useState<DatasetSummary | null>(null);
  const [columns, setColumns] = useState<ColumnProfile[] | null>(null);
  const [correlation, setCorrelation] = useState<CorrelationMatrix | null>(null);
  const [activeColumn, setActiveColumn] = useState<string | null>(null);
  const [chartData, setChartData] = useState<{ label: string; count: number }[] | null>(null);
  const [error, setError] = useState('');

  const textMuted = isDark ? 'text-slate-400' : 'text-slate-600';
  const cardBg = isDark ? 'bg-slate-900/60' : 'bg-white';
  const cardBorder = isDark ? 'border-slate-800' : 'border-slate-200';

  useEffect(() => {
    Promise.all([client.getEdaSummary(dataset.id), client.getDatasetColumns(dataset.id), client.getCorrelation(dataset.id)])
      .then(([s, c, corr]) => {
        setSummary(s);
        setColumns(c);
        setCorrelation(corr);
      })
      .catch((e: Error) => setError(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset.id]);

  useEffect(() => {
    if (!activeColumn || !columns) return;
    const col = columns.find((c) => c.name === activeColumn);
    if (!col) return;

    setChartData(null);
    if (col.type === 'numerical') {
      client
        .getDistribution(dataset.id, activeColumn, 10)
        .then((res) => setChartData(res.bins.map((b) => ({ label: b.range, count: b.count }))))
        .catch(() => setChartData([]));
    } else if (col.type === 'categorical') {
      client
        .getCategoricalBreakdown(dataset.id, activeColumn)
        .then((res) => setChartData(res.values))
        .catch(() => setChartData([]));
    } else {
      setChartData([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeColumn, dataset.id, columns]);

  if (error) {
    return (
      <div className="max-w-5xl mx-auto text-center py-16">
        <AlertCircle className="w-8 h-8 mx-auto text-red-400 mb-3" />
        <p className={`text-sm ${textMuted}`}>{error}</p>
      </div>
    );
  }
  if (!summary || !columns || !correlation) {
    return (
      <div className="max-w-5xl mx-auto text-center py-16">
        <Loader2 className="w-6 h-6 mx-auto animate-spin text-indigo-400" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto">
      <button onClick={onBack} className={`text-xs font-medium ${textMuted} hover:underline mb-4 inline-flex items-center gap-1`}>
        &larr; All datasets
      </button>
      <div className="mb-6">
        <h1 className="font-display text-2xl sm:text-3xl font-bold mb-1">{dataset.filename}</h1>
        <p className={textMuted}>Exploratory Data Analysis</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {([
          ['Rows', summary.row_count.toLocaleString()],
          ['Columns', summary.column_count],
          ['Duplicates', `${summary.duplicate_rows} (${summary.duplicate_pct}%)`],
          ['Missing', `${summary.missing_pct}%`],
        ] as [string, string | number][]).map(([label, value]) => (
          <div key={label} className={`p-4 rounded-2xl border ${cardBorder} ${cardBg} text-center`}>
            <div className="text-lg font-bold font-display">{value}</div>
            <div className={`text-xs ${textMuted}`}>{label}</div>
          </div>
        ))}
      </div>

      {correlation.columns.length >= 2 && (
        <div className={`rounded-2xl border ${cardBorder} ${cardBg} p-5 mb-6`}>
          <h3 className="text-sm font-semibold mb-4">Correlation Matrix</h3>
          <div className="overflow-x-auto">
            <div
              className="grid gap-[3px]"
              style={{ gridTemplateColumns: `180px repeat(${correlation.columns.length}, minmax(56px, 1fr))`, minWidth: correlation.columns.length * 74 + 180 }}
            >
              <div />
              {correlation.columns.map((c) => (
                <div key={c} className={`text-[11px] font-semibold text-slate-300 origin-bottom-left rotate-[-40deg] whitespace-nowrap h-16 flex items-end justify-center`} title={c}>
                  {c}
                </div>
              ))}
              {correlation.matrix.map((row, i) => (
                <div key={correlation.columns[i]} className="contents">
                  <div className={`text-xs ${textMuted} truncate pr-2 flex items-center`} title={correlation.columns[i]}>
                    {correlation.columns[i]}
                  </div>
                  {row.map((v, j) => (
                    <div
                      key={j}
                      className="aspect-square rounded-lg flex items-center justify-center text-[12px] font-bold transition-all duration-200 hover:scale-105"
                      style={{
                                backgroundColor: getCorrelationColor(v),
                                color: Math.abs(v) > 0.15 ? "#ffffff" : "#111827",
                                  textShadow:
                                     Math.abs(v) > 0.15
                                       ? "0 1px 3px rgba(0,0,0,0.8)"
                                           : "none",
                                       border: "1px solid rgba(255,255,255,0.08)"
                                        }}
                      title={`${correlation.columns[i]} \u00d7 ${correlation.columns[j]}: ${v}`}
                    >
                      {v.toFixed(1)}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
          {correlation.strong_pairs.length > 0 && (
            <p className={`text-xs ${textMuted} mt-4`}>
              Strongly correlated: {correlation.strong_pairs.map((p) => `${p.column_a} \u2194 ${p.column_b} (${p.correlation})`).join(', ')}
            </p>
          )}
        </div>
      )}

      <div className={`rounded-2xl border ${cardBorder} ${cardBg} overflow-hidden mb-6`}>
        <div className={`px-5 py-4 border-b ${cardBorder}`}>
          <h3 className="text-sm font-semibold">Column Summary</h3>
          <p className={`text-xs ${textMuted} mt-0.5`}>Click a row to see its distribution below.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className={`border-b ${cardBorder} ${textMuted} text-xs uppercase tracking-wide`}>
                <th className="text-left font-medium px-5 py-2.5">Column</th>
                <th className="text-left font-medium px-5 py-2.5">Type</th>
                <th className="text-left font-medium px-5 py-2.5">Missing</th>
                <th className="text-left font-medium px-5 py-2.5">Unique</th>
                <th className="text-left font-medium px-5 py-2.5">Mean / Top value</th>
              </tr>
            </thead>
            <tbody>
              {columns.map((c) => (
                <tr
                  key={c.name}
                  onClick={() => (c.type === 'numerical' || c.type === 'categorical') && setActiveColumn(c.name)}
                  className={`border-b last:border-b-0 ${cardBorder} transition-colors ${c.type === 'numerical' || c.type === 'categorical' ? 'cursor-pointer hover:bg-indigo-500/5' : 'opacity-60'
                    } ${activeColumn === c.name ? 'bg-indigo-500/10' : ''}`}
                >
                  <td className="px-5 py-2.5 font-medium">{c.name}</td>
                  <td className={`px-5 py-2.5 ${textMuted} capitalize`}>{c.type}</td>
                  <td className={`px-5 py-2.5 ${textMuted}`}>{c.missing_pct}%</td>
                  <td className={`px-5 py-2.5 ${textMuted}`}>{c.unique_count}</td>
                  <td className={`px-5 py-2.5 ${textMuted}`}>
                    {c.type === 'numerical' && c.mean != null ? c.mean.toFixed(2) : c.top_values?.[0]?.value ?? '\u2014'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {activeColumn && (
        <div className={`rounded-2xl border ${cardBorder} ${cardBg} p-5`}>
          <h3 className="text-sm font-semibold mb-4">Distribution &mdash; {activeColumn}</h3>
          {!chartData ? (
            <div className="text-center py-8">
              <Loader2 className="w-5 h-5 mx-auto animate-spin text-indigo-400" />
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#e2e8f0'} />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: isDark ? '#94a3b8' : '#64748b' }} interval={0} angle={-30} textAnchor="end" height={60} />
                  <YAxis tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#64748b' }} />
                  <Tooltip contentStyle={{ background: isDark ? '#0f172a' : '#fff', border: 'none', borderRadius: 8, fontSize: 12 }} />
                  <Bar dataKey="count" fill="#818cf8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
