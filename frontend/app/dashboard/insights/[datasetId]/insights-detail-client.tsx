'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useTheme } from '@/components/theme-provider';
import { useInsightAIClient } from '@/lib/api';
import type { AIInsights, ChatMessage, Dataset, MLSuggestion } from '@/lib/types';
import {
  Brain, MessageSquare, Wand2, Sparkles, Loader2, AlertCircle, ArrowRight,
  TrendingUp, Lightbulb, AlertTriangle, Zap, Layers, CheckCircle2, Lock,
} from 'lucide-react';

type Tab = 'insights' | 'chat' | 'ml';

export function InsightsDetailClient({ datasetId }: { datasetId: string }) {
  const { isDark } = useTheme();
  const client = useInsightAIClient();

  const [tab, setTab] = useState<Tab>('insights');
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [loadError, setLoadError] = useState('');

  const textMuted = isDark ? 'text-slate-400' : 'text-slate-600';
  const cardBg = isDark ? 'bg-slate-900/60' : 'bg-white';
  const cardBorder = isDark ? 'border-slate-800' : 'border-slate-200';

  useEffect(() => {
    client
      .getDataset(datasetId)
      .then(setDataset)
      .catch((e: Error) => setLoadError(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datasetId]);

  if (loadError) {
    return (
      <div className="max-w-3xl mx-auto text-center py-16">
        <AlertCircle className="w-8 h-8 mx-auto text-red-400 mb-3" />
        <p className={`text-sm ${textMuted}`}>{loadError}</p>
      </div>
    );
  }

  if (!dataset) {
    return (
      <div className="max-w-3xl mx-auto text-center py-16">
        <Loader2 className="w-6 h-6 mx-auto animate-spin text-indigo-400" />
      </div>
    );
  }

  const tabs: { id: Tab; label: string; icon: typeof Brain }[] = [
    //{ id: 'insights', label: 'AI Insights', icon: Brain },
    { id: 'chat', label: 'Ask AI', icon: MessageSquare },
    { id: 'ml', label: 'ML Suggestions', icon: Wand2 },
  ];

  return (
    <div className="max-w-4xl mx-auto">
      <Link href="/dashboard/insights" className={`text-xs font-medium ${textMuted} hover:underline mb-4 inline-flex items-center gap-1`}>
        &larr; All datasets
      </Link>
      <div className="mb-6">
        <h1 className="font-display text-2xl sm:text-3xl font-bold mb-1">{dataset.filename}</h1>
        <p className={textMuted}>
          {dataset.row_count != null ? `${dataset.row_count.toLocaleString()} rows` : 'Processing'} &middot;{' '}
          {dataset.column_count != null ? `${dataset.column_count} columns` : '\u2014'}
        </p>
      </div>

      <div className={`flex gap-1 p-1 rounded-lg border ${cardBorder} ${cardBg} mb-6 w-fit`}>
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-md text-sm font-medium transition-colors ${
              tab === t.id ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white' : `${textMuted} hover:opacity-80`
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'insights' && <InsightsTab datasetId={datasetId} dataset={dataset} />}
      {tab === 'chat' && <ChatTab key={datasetId} datasetId={datasetId} dataset={dataset} />}
      {tab === 'ml' && <MLSuggestionsTab datasetId={datasetId} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// AI Insights tab
// ---------------------------------------------------------------------------
function InsightsTab({ datasetId, dataset }: { datasetId: string; dataset: Dataset }) {
  const { isDark } = useTheme();
  const client = useInsightAIClient();
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'done'>('idle');
  const [insights, setInsights] = useState<AIInsights | null>(null);
  const [error, setError] = useState('');

  const textMuted = isDark ? 'text-slate-400' : 'text-slate-600';
  const cardBg = isDark ? 'bg-slate-900/60' : 'bg-white';
  const cardBorder = isDark ? 'border-slate-800' : 'border-slate-200';

  // Check for already-cached insights on mount, without forcing a fresh
  // (paid) Claude call just to find out whether one exists.
  useEffect(() => {
    client
      .getInsights(datasetId, false)
      .then((res) => {
        setInsights(res.insights);
        setStatus('done');
      })
      .catch(() => setStatus('idle')); // no cached insights yet -- that's fine, show the "Generate" button
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datasetId]);

  async function handleGenerate(refresh: boolean) {
    setStatus('loading');
    setError('');
    try {
      const res = await client.getInsights(datasetId, refresh);
      setInsights(res.insights);
      setStatus('done');
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Something went wrong generating insights.');
    }
  }

  if (status === 'idle') {
    return (
      <div className="text-center py-16">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center mb-5">
          <Brain className="w-6 h-6 text-white" />
        </div>
        {/* //<h3 className="font-semibold mb-2">Generate AI insights</h3> */}
        <p className={`text-sm ${textMuted} mb-6 max-w-sm mx-auto`}>
              Gemini will read this dataset&rsquo;s profile and write an executive summary, trends, risks and recommendations in
          plain English.
        </p>
        {/* <button
          onClick={() => handleGenerate(false)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-sm font-semibold hover:opacity-90 transition-opacity"
        >
          <Sparkles className="w-4 h-4" />
          Generate Insights
        </button> */}
      </div>
    );
  }

  if (status === 'loading') {
    return (
      <div className="text-center py-16">
        <Loader2 className="w-8 h-8 mx-auto text-indigo-400 animate-spin mb-4" />
        <p className={`text-sm ${textMuted}`}>Claude is analyzing &ldquo;{dataset.filename}&rdquo;&hellip;</p>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-8 h-8 mx-auto text-red-400 mb-4" />
        <p className={`text-sm ${textMuted} mb-5 max-w-sm mx-auto`}>{error}</p>
        <button onClick={() => handleGenerate(false)} className={`px-4 py-2 rounded-lg border ${cardBorder} text-sm font-semibold`}>
          Try again
        </button>
      </div>
    );
  }

  if (!insights) return null;

  const sections: { key: keyof AIInsights; title: string; icon: typeof TrendingUp; tone?: 'amber' | 'emerald' }[] = [
    { key: 'trends', title: 'Trends', icon: TrendingUp },
    { key: 'business_insights', title: 'Business Insights', icon: Lightbulb },
    { key: 'risk_factors', title: 'Risk Factors', icon: AlertTriangle, tone: 'amber' },
    { key: 'anomalies', title: 'Anomalies', icon: Zap, tone: 'amber' },
    { key: 'patterns', title: 'Patterns', icon: Layers },
    { key: 'recommendations', title: 'Recommendations', icon: CheckCircle2, tone: 'emerald' },
    { key: 'prediction_opportunities', title: 'Prediction Opportunities', icon: Sparkles },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <span className={`text-xs ${textMuted}`}>Generated by Claude</span>
        <button onClick={() => handleGenerate(true)} className="text-xs font-medium text-indigo-400 hover:underline">
          Regenerate
        </button>
      </div>

      <div className={`p-5 rounded-2xl border ${cardBorder} bg-gradient-to-br from-indigo-500/10 to-purple-500/10 mb-4`}>
        <div className="text-xs font-semibold text-indigo-400 uppercase tracking-wide mb-2">Executive Summary</div>
        <p className="text-sm leading-relaxed">{insights.executive_summary}</p>
      </div>

      <div className={`p-4 rounded-xl border ${cardBorder} ${cardBg} mb-4`}>
        <div className={`text-xs font-medium ${textMuted} mb-1.5`}>Dataset Overview</div>
        <p className="text-sm leading-relaxed">{insights.dataset_overview}</p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4 mb-4">
        {sections.map((s) => {
          const items = insights[s.key] as string[];
          return (
            <div key={s.key} className={`p-4 rounded-xl border ${cardBorder} ${cardBg}`}>
              <div className="flex items-center gap-2 mb-3">
                <s.icon className={`w-4 h-4 ${s.tone === 'amber' ? 'text-amber-400' : s.tone === 'emerald' ? 'text-emerald-400' : 'text-indigo-400'}`} />
                <span className="text-sm font-semibold">{s.title}</span>
              </div>
              <ul className="space-y-1.5">
                {items.map((item, i) => (
                  <li key={i} className={`text-xs leading-relaxed ${textMuted} flex gap-1.5`}>
                    <span className="flex-shrink-0">&bull;</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className={`p-4 rounded-xl border ${cardBorder} ${cardBg} mb-4`}>
        <div className="text-xs font-medium text-indigo-400 mb-1.5">Correlation Explanation</div>
        <p className="text-sm leading-relaxed">{insights.correlation_explanation}</p>
      </div>

      <div className={`p-4 rounded-xl border ${cardBorder} ${cardBg}`}>
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-xs font-medium text-indigo-400">Data Quality Explained</span>
          {dataset.quality_score != null && (
            <span
              className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                dataset.quality_score >= 90 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
              }`}
            >
              {dataset.quality_score}%
            </span>
          )}
        </div>
        <p className="text-sm leading-relaxed">{insights.quality_explanation}</p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Chat tab
// ---------------------------------------------------------------------------
function ChatTab({ datasetId, dataset }: { datasetId: string; dataset: Dataset }) {
  const { isDark } = useTheme();
  const client = useInsightAIClient();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  const textMuted = isDark ? 'text-slate-400' : 'text-slate-600';
  const cardBg = isDark ? 'bg-slate-900/60' : 'bg-white';
  const cardBorder = isDark ? 'border-slate-800' : 'border-slate-200';

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, sending]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    const next = [...messages, { role: 'user' as const, content: trimmed }];
    setMessages(next);
    setInput('');
    setSending(true);
    setError('');
    try {
      const { reply } = await client.sendChatMessage(datasetId, next);
      setMessages((prev) => [...prev, { role: 'assistant', content: reply || "I wasn't able to generate a reply \u2014 try rephrasing." }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSending(false);
    }
  }

  const starters = [
    'Summarize this dataset in one sentence',
    'What are the biggest risks here?',
    'Which columns are most correlated?',
    'Should I remove any outliers?',
  ];

  return (
    <div className="flex flex-col" style={{ height: '520px' }}>
      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-3 pr-1">
        {messages.length === 0 && (
          <div className="text-center py-10">
            <MessageSquare className={`w-8 h-8 mx-auto mb-3 ${textMuted}`} />
            <p className={`text-sm ${textMuted} mb-4`}>Ask anything about &ldquo;{dataset.filename}&rdquo;</p>
            <div className="flex flex-wrap gap-2 justify-center">
              {starters.map((s) => (
                <button
                  key={s}
                  onClick={() => sendMessage(s)}
                  className={`text-xs px-3 py-1.5 rounded-full border ${cardBorder} ${textMuted} hover:border-indigo-500/50 transition-colors`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                m.role === 'user' ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white' : `border ${cardBorder} ${cardBg}`
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex justify-start">
            <div className={`rounded-2xl px-4 py-2.5 border ${cardBorder} ${cardBg}`}>
              <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
            </div>
          </div>
        )}
      </div>

      {error && <div className="text-xs text-red-400 bg-red-500/10 px-3 py-2 rounded-lg mt-2">{error}</div>}

      <div className="flex gap-2 pt-3 flex-shrink-0">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !sending) sendMessage(input);
          }}
          placeholder="Ask a question about this dataset&hellip;"
          className={`flex-1 px-4 py-2.5 rounded-lg border ${cardBorder} ${cardBg} text-sm focus:outline-none focus:border-indigo-500/50`}
        />
        <button
          onClick={() => sendMessage(input)}
          disabled={sending || !input.trim()}
          className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 text-white disabled:opacity-40 transition-opacity flex-shrink-0"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// ML Suggestions tab
// ---------------------------------------------------------------------------
function MLSuggestionsTab({ datasetId }: { datasetId: string }) {
  const { isDark } = useTheme();
  const client = useInsightAIClient();
  const [columns, setColumns] = useState<{ name: string; type: string }[] | null>(null);
  const [target, setTarget] = useState('');
  const [suggestions, setSuggestions] = useState<MLSuggestion[] | null>(null);
  const [error, setError] = useState('');

  const textMuted = isDark ? 'text-slate-400' : 'text-slate-600';
  const cardBg = isDark ? 'bg-slate-900/60' : 'bg-white';
  const cardBorder = isDark ? 'border-slate-800' : 'border-slate-200';

  useEffect(() => {
    client
      .getDatasetColumns(datasetId)
      .then((cols) => setColumns(cols.filter((c) => c.type === 'numerical' || c.type === 'categorical')))
      .catch((e: Error) => setError(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datasetId]);

  useEffect(() => {
    client
      .getMlSuggestions(datasetId, target || undefined)
      .then((res) => setSuggestions(res.suggestions))
      .catch((e: Error) => setError(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datasetId, target]);

  if (error) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-8 h-8 mx-auto text-red-400 mb-3" />
        <p className={`text-sm ${textMuted}`}>{error}</p>
      </div>
    );
  }

  return (
    <div>
      <div className={`p-4 rounded-xl border ${cardBorder} ${cardBg} mb-5`}>
        <label className={`text-xs font-medium ${textMuted} block mb-2`}>What do you want to predict? (optional)</label>
        <select
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          className={`w-full px-3 py-2 rounded-lg border ${cardBorder} ${cardBg} text-sm`}
        >
          <option value="">No target &mdash; show unsupervised options</option>
          {(columns ?? []).map((c) => (
            <option key={c.name} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {!suggestions ? (
        <div className="text-center py-10">
          <Loader2 className="w-6 h-6 mx-auto animate-spin text-indigo-400" />
        </div>
      ) : (
        <div className="space-y-3">
          {suggestions.map((s, i) => (
            <div key={i} className={`p-4 rounded-xl border ${cardBorder} ${cardBg}`}>
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <span className="text-sm font-semibold capitalize">{s.task.replace('_', ' ')}</span>
                <span
                  className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                    s.confidence === 'high' ? 'bg-emerald-500/10 text-emerald-400' : s.confidence === 'medium' ? 'bg-amber-500/10 text-amber-400' : textMuted
                  }`}
                >
                  {s.confidence} confidence
                </span>
              </div>
              <p className={`text-sm ${textMuted} mb-3 leading-relaxed`}>{s.reason}</p>
              {s.algorithms.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {s.algorithms.map((a) => (
                    <span key={a} className={`text-xs px-2 py-1 rounded-md ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                      {a}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className={`mt-5 flex items-start gap-2 text-xs ${textMuted}`}>
        <Lock className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
        <span>Insight AI recommends and explains, but never trains a model automatically &mdash; that step is always your call.</span>
      </div>
    </div>
  );
}
