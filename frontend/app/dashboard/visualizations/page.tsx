'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid,
  ScatterChart, Scatter, PieChart, Pie, Cell,
} from 'recharts';
import { useTheme } from '@/components/theme-provider';
import { useInsightAIClient } from '@/lib/api';
import type { ColumnProfile, Dataset } from '@/lib/types';
import { File, ArrowRight, Loader2, AlertCircle, LineChart as LineChartIcon } from 'lucide-react';

type ChartType = 'distribution' | 'boxplot' | 'scatter' | 'violin' | 'categorical';

const PIE_COLORS = ['#818cf8', '#a78bfa', '#60a5fa', '#34d399', '#fbbf24', '#f472b6', '#38bdf8', '#fb923c'];

export default function VisualizationsPage() {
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
          <h1 className="font-display text-2xl sm:text-3xl font-bold mb-1">Visualizations</h1>
          <p className={textMuted}>Pick a dataset to visualize.</p>
        </div>
        {ready.length === 0 ? (
          <div className={`rounded-2xl border-2 border-dashed ${cardBorder} p-16 text-center`}>
            <LineChartIcon className={`w-10 h-10 mx-auto mb-4 ${textMuted}`} />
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

  return <VizExplorer dataset={selected} onBack={() => setSelectedId(null)} />;
}

function VizExplorer({ dataset, onBack }: { dataset: Dataset; onBack: () => void }) {
  const { isDark } = useTheme();
  const client = useInsightAIClient();
  const [columns, setColumns] = useState<ColumnProfile[] | null>(null);
  const [chartType, setChartType] = useState<ChartType>('distribution');
  const [colA, setColA] = useState('');
  const [colB, setColB] = useState('');

  const textMuted = isDark ? 'text-slate-400' : 'text-slate-600';
  const cardBg = isDark ? 'bg-slate-900/60' : 'bg-white';
  const cardBorder = isDark ? 'border-slate-800' : 'border-slate-200';

  useEffect(() => {
    client.getDatasetColumns(dataset.id).then((cols) => {
      setColumns(cols);
      const numeric = cols.find((c) => c.type === 'numerical');
      const categorical = cols.find((c) => c.type === 'categorical');
      setColA((numeric ?? categorical)?.name ?? '');
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset.id]);

  const numericCols = useMemo(() => (columns ?? []).filter((c) => c.type === 'numerical'), [columns]);
  const categoricalCols = useMemo(() => (columns ?? []).filter((c) => c.type === 'categorical'), [columns]);

  const chartTypes: { id: ChartType; label: string }[] = [
    { id: 'distribution', label: 'Distribution' },
    { id: 'boxplot', label: 'Boxplot' },
    { id: 'scatter', label: 'Scatter' },
    { id: 'violin', label: 'Violin' },
    { id: 'categorical', label: 'Bar / Pie' },
  ];

  if (!columns) {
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
        <p className={textMuted}>Visualizations</p>
      </div>

      <div className={`flex gap-1 p-1 rounded-lg border ${cardBorder} ${cardBg} mb-5 w-fit flex-wrap`}>
        {chartTypes.map((t) => (
          <button
            key={t.id}
            onClick={() => setChartType(t.id)}
            className={`px-3.5 py-2 rounded-md text-sm font-medium transition-colors ${
              chartType === t.id ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white' : `${textMuted} hover:opacity-80`
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className={`rounded-2xl border ${cardBorder} ${cardBg} p-5`}>
        <ColumnPickers
          chartType={chartType}
          numericCols={numericCols}
          categoricalCols={categoricalCols}
          colA={colA}
          colB={colB}
          setColA={setColA}
          setColB={setColB}
          cardBorder={cardBorder}
          cardBg={cardBg}
          textMuted={textMuted}
        />

        {chartType === 'distribution' && colA && <DistributionView datasetId={dataset.id} column={colA} isDark={isDark} />}
        {chartType === 'boxplot' && colA && <BoxplotView datasetId={dataset.id} column={colA} isDark={isDark} textMuted={textMuted} />}
        {chartType === 'scatter' && colA && colB && <ScatterView datasetId={dataset.id} x={colA} y={colB} isDark={isDark} />}
        {chartType === 'violin' && colA && <ViolinView datasetId={dataset.id} column={colA} groupBy={colB || undefined} isDark={isDark} textMuted={textMuted} />}
        {chartType === 'categorical' && colA && <CategoricalView datasetId={dataset.id} column={colA} isDark={isDark} />}
      </div>
    </div>
  );
}

function ColumnPickers({
  chartType, numericCols, categoricalCols, colA, colB, setColA, setColB, cardBorder, cardBg, textMuted,
}: {
  chartType: ChartType;
  numericCols: ColumnProfile[];
  categoricalCols: ColumnProfile[];
  colA: string;
  colB: string;
  setColA: (v: string) => void;
  setColB: (v: string) => void;
  cardBorder: string;
  cardBg: string;
  textMuted: string;
}) {
  const selectClass = `px-3 py-2 rounded-lg border ${cardBorder} ${cardBg} text-sm`;
  const aOptions = chartType === 'categorical' ? categoricalCols : numericCols;

  return (
    <div className="flex flex-wrap gap-3 mb-5">
      <div>
        <label className={`text-xs font-medium ${textMuted} block mb-1.5`}>
          {chartType === 'scatter' ? 'X axis' : chartType === 'violin' ? 'Value column' : 'Column'}
        </label>
        <select value={colA} onChange={(e) => setColA(e.target.value)} className={selectClass}>
          {aOptions.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      {chartType === 'scatter' && (
        <div>
          <label className={`text-xs font-medium ${textMuted} block mb-1.5`}>Y axis</label>
          <select value={colB} onChange={(e) => setColB(e.target.value)} className={selectClass}>
            <option value="">Select&hellip;</option>
            {numericCols.filter((c) => c.name !== colA).map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      )}
      {chartType === 'violin' && (
        <div>
          <label className={`text-xs font-medium ${textMuted} block mb-1.5`}>Group by (optional)</label>
          <select value={colB} onChange={(e) => setColB(e.target.value)} className={selectClass}>
            <option value="">None</option>
            {categoricalCols.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}

function DistributionView({ datasetId, column, isDark }: { datasetId: string; column: string; isDark: boolean }) {
  const client = useInsightAIClient();
  const [data, setData] = useState<{ label: string; count: number }[] | null>(null);

  useEffect(() => {
    setData(null);
    client.getDistribution(datasetId, column, 12).then((res) => setData(res.bins.map((b) => ({ label: b.range, count: b.count }))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datasetId, column]);

  if (!data) return <ChartLoading />;
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#e2e8f0'} />
          <XAxis dataKey="label" tick={{ fontSize: 10, fill: isDark ? '#94a3b8' : '#64748b' }} interval={0} angle={-30} textAnchor="end" height={60} />
          <YAxis tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#64748b' }} />
          <Tooltip contentStyle={{ background: isDark ? '#0f172a' : '#fff', border: 'none', borderRadius: 8, fontSize: 12 }} />
          <Bar dataKey="count" fill="#818cf8" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function CategoricalView({ datasetId, column, isDark }: { datasetId: string; column: string; isDark: boolean }) {
  const client = useInsightAIClient();
  const [data, setData] = useState<{ label: string; count: number }[] | null>(null);
  const [mode, setMode] = useState<'bar' | 'pie'>('bar');

  useEffect(() => {
    setData(null);
    client.getCategoricalBreakdown(datasetId, column).then((res) => setData(res.values));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datasetId, column]);

  if (!data) return <ChartLoading />;
  return (
    <div>
      <div className="flex justify-end gap-2 mb-3">
        <button onClick={() => setMode('bar')} className={`text-xs px-2.5 py-1 rounded-md ${mode === 'bar' ? 'bg-indigo-500 text-white' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
          Bar
        </button>
        <button onClick={() => setMode('pie')} className={`text-xs px-2.5 py-1 rounded-md ${mode === 'pie' ? 'bg-indigo-500 text-white' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
          Pie
        </button>
      </div>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          {mode === 'bar' ? (
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#e2e8f0'} />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: isDark ? '#94a3b8' : '#64748b' }} interval={0} angle={-30} textAnchor="end" height={60} />
              <YAxis tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#64748b' }} />
              <Tooltip contentStyle={{ background: isDark ? '#0f172a' : '#fff', border: 'none', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="count" fill="#818cf8" radius={[4, 4, 0, 0]} />
            </BarChart>
          ) : (
            <PieChart>
              <Pie data={data} dataKey="count" nameKey="label" cx="50%" cy="50%" outerRadius={90} label={(entry) => entry.label}>
                {data.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: isDark ? '#0f172a' : '#fff', border: 'none', borderRadius: 8, fontSize: 12 }} />
            </PieChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function ScatterView({ datasetId, x, y, isDark }: { datasetId: string; x: string; y: string; isDark: boolean }) {
  const client = useInsightAIClient();
  const [points, setPoints] = useState<{ x: number; y: number }[] | null>(null);

  useEffect(() => {
    setPoints(null);
    client.getScatter(datasetId, x, y).then((res) => setPoints(res.points));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datasetId, x, y]);

  if (!points) return <ChartLoading />;
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart>
          <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#e2e8f0'} />
          <XAxis dataKey="x" name={x} type="number" tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#64748b' }} />
          <YAxis dataKey="y" name={y} type="number" tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#64748b' }} />
          <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ background: isDark ? '#0f172a' : '#fff', border: 'none', borderRadius: 8, fontSize: 12 }} />
          <Scatter data={points} fill="#818cf8" fillOpacity={0.6} />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}

function ChartLoading() {
  return (
    <div className="h-72 flex items-center justify-center">
      <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Boxplot and violin have no native recharts component, so these render raw
// SVG from the backend's five-number-summary / KDE data directly.
// ---------------------------------------------------------------------------
function BoxplotView({ datasetId, column, isDark, textMuted }: { datasetId: string; column: string; isDark: boolean; textMuted: string }) {
  const client = useInsightAIClient();
  const [box, setBox] = useState<{ min: number | null; q1: number | null; median: number | null; q3: number | null; max: number | null; outliers: number[] } | null>(null);

  useEffect(() => {
    setBox(null);
    client.getBoxplot(datasetId, column).then(setBox);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datasetId, column]);

  if (!box) return <ChartLoading />;
  if (box.min == null || box.q1 == null || box.median == null || box.q3 == null || box.max == null) {
    return <p className={`text-sm ${textMuted} text-center py-16`}>Not enough numeric data in this column for a boxplot.</p>;
  }

  const allValues = [box.min, box.max, ...box.outliers];
  const lo = Math.min(...allValues);
  const hi = Math.max(...allValues);
  const range = hi - lo || 1;
  const width = 320;
  const height = 260;
  const padding = 30;
  const plotHeight = height - padding * 2;
  const centerX = width / 2;
  const boxWidth = 90;
  const yFor = (v: number) => padding + plotHeight - ((v - lo) / range) * plotHeight;
  const lineColor = isDark ? '#475569' : '#94a3b8';

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-sm mx-auto" style={{ height: 260 }}>
      <line x1={centerX} y1={yFor(box.min)} x2={centerX} y2={yFor(box.q1)} stroke={lineColor} strokeWidth={2} />
      <line x1={centerX} y1={yFor(box.q3)} x2={centerX} y2={yFor(box.max)} stroke={lineColor} strokeWidth={2} />
      <line x1={centerX - 20} y1={yFor(box.min)} x2={centerX + 20} y2={yFor(box.min)} stroke={lineColor} strokeWidth={2} />
      <line x1={centerX - 20} y1={yFor(box.max)} x2={centerX + 20} y2={yFor(box.max)} stroke={lineColor} strokeWidth={2} />
      <rect x={centerX - boxWidth / 2} y={yFor(box.q3)} width={boxWidth} height={Math.max(yFor(box.q1) - yFor(box.q3), 1)} fill="#818cf8" fillOpacity={0.3} stroke="#818cf8" strokeWidth={2} />
      <line x1={centerX - boxWidth / 2} y1={yFor(box.median)} x2={centerX + boxWidth / 2} y2={yFor(box.median)} stroke="#818cf8" strokeWidth={2.5} />
      {box.outliers.map((o, i) => (
        <circle key={i} cx={centerX + (i % 2 === 0 ? 1 : -1) * (18 + Math.floor(i / 2) * 5)} cy={yFor(o)} r={3} fill="#f59e0b" fillOpacity={0.8} />
      ))}
      {([['max', box.max], ['q3', box.q3], ['median', box.median], ['q1', box.q1], ['min', box.min]] as [string, number][]).map(([label, v]) => (
        <text key={label} x={centerX + boxWidth / 2 + 12} y={yFor(v) + 3} fontSize={10} fill={isDark ? '#94a3b8' : '#64748b'}>
          {v.toFixed(1)}
        </text>
      ))}
    </svg>
  );
}

function ViolinView({
  datasetId, column, groupBy, isDark, textMuted,
}: {
  datasetId: string;
  column: string;
  groupBy?: string;
  isDark: boolean;
  textMuted: string;
}) {
  const client = useInsightAIClient();
  const [groups, setGroups] = useState<{ group: string; min: number; max: number; x: number[]; density: number[] }[] | null>(null);

  useEffect(() => {
    setGroups(null);
    client.getViolin(datasetId, column, groupBy).then((res) => setGroups(res.groups));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datasetId, column, groupBy]);

  if (!groups) return <ChartLoading />;
  if (groups.length === 0) {
    return <p className={`text-sm ${textMuted} text-center py-16`}>Not enough data for a violin plot (need at least 5 numeric points per group).</p>;
  }

  const width = 560;
  const height = 300;
  const padding = 50;
  const plotHeight = height - padding * 2;
  const plotWidth = width - padding * 2;
  const globalMin = Math.min(...groups.map((g) => g.min));
  const globalMax = Math.max(...groups.map((g) => g.max));
  const range = globalMax - globalMin || 1;
  const maxDensity = Math.max(...groups.flatMap((g) => g.density));
  const groupWidth = plotWidth / groups.length;
  const yFor = (v: number) => padding + plotHeight - ((v - globalMin) / range) * plotHeight;
  const textColor = isDark ? '#94a3b8' : '#64748b';

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ height: 300 }}>
      {groups.map((g, gi) => {
        const cx = padding + groupWidth * (gi + 0.5);
        const maxHalfWidth = Math.min(groupWidth * 0.42, 70);
        const rightPoints = g.x.map((xv, i) => `${cx + (g.density[i] / maxDensity) * maxHalfWidth},${yFor(xv)}`);
        const leftPoints = g.x.map((xv, i) => `${cx - (g.density[i] / maxDensity) * maxHalfWidth},${yFor(xv)}`).reverse();
        const pathD = `M ${rightPoints.join(' L ')} L ${leftPoints.join(' L ')} Z`;
        return (
          <g key={g.group}>
            <path d={pathD} fill="#818cf8" fillOpacity={0.4} stroke="#818cf8" strokeWidth={1.5} />
            <text x={cx} y={height - padding + 22} fontSize={11} textAnchor="middle" fill={textColor}>
              {g.group}
            </text>
          </g>
        );
      })}
      <text x={padding - 10} y={yFor(globalMax) + 3} fontSize={10} textAnchor="end" fill={textColor}>
        {globalMax.toFixed(1)}
      </text>
      <text x={padding - 10} y={yFor(globalMin) + 3} fontSize={10} textAnchor="end" fill={textColor}>
        {globalMin.toFixed(1)}
      </text>
    </svg>
  );
}
