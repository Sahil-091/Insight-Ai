'use client';

import { useAuth } from '@clerk/nextjs';
import type {
  UploadResponse,
  Dataset,
  ColumnProfile,
  CleaningReport,
  CorrelationMatrix,
  InsightsResponse,
  ChatMessage,
  MLSuggestionsResponse,
} from './types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

async function apiFetch<T>(token: string | null, path: string, options: RequestInit = {}): Promise<T> {
  if (!token) throw new Error('Not signed in.');

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    throw new Error(detail.detail || `Request failed (${res.status})`);
  }
  return res.json();
}

/**
 * Typed functions for every backend endpoint, each carrying the current
 * Clerk session token automatically.
 *
 * This is the important architectural difference from the artifacts: in
 * insight-ai-dashboard.jsx, AI insights and chat called
 * fetch('https://api.anthropic.com/v1/messages') directly from the browser
 * -- that only works inside an Artifact, which has a special, keyless
 * calling mechanism. A real deployed site has no such thing, and you don't
 * want your ANTHROPIC_API_KEY anywhere near client-side code. Every AI call
 * here goes through your own backend instead, which holds the real key.
 */
export function useInsightAIClient() {
  const { getToken } = useAuth();

  async function withToken<T>(path: string, options?: RequestInit): Promise<T> {
    const token = await getToken({
      template: "insight-ai",
    });

    console.log(token);
    return apiFetch<T>(token, path, options);
  }

  return {
    uploadDataset(file: File): Promise<UploadResponse> {
      const form = new FormData();
      form.append('file', file);
      return withToken('/api/datasets/upload', { method: 'POST', body: form });
    },

    listDatasets(): Promise<Dataset[]> {
      return withToken('/api/datasets');
    },

    getDataset(id: string): Promise<Dataset> {
      return withToken(`/api/datasets/${id}`);
    },

    getDatasetColumns(id: string): Promise<ColumnProfile[]> {
      return withToken(`/api/datasets/${id}/columns`);
    },

    getCleaningReport(id: string): Promise<CleaningReport> {
      return withToken(`/api/datasets/${id}/cleaning/report`);
    },

    applyCleaning(id: string, actions?: string[]): Promise<unknown> {
      return withToken(`/api/datasets/${id}/cleaning/apply`, {
        method: 'POST',
        body: JSON.stringify({ actions: actions ?? null }),
      });
    },

    getCorrelation(id: string): Promise<CorrelationMatrix> {
      return withToken(`/api/datasets/${id}/eda/correlation`);
    },

    getEdaSummary(id: string): Promise<import('./types').DatasetSummary> {
      return withToken(`/api/datasets/${id}/eda/summary`);
    },

    getDistribution(id: string, column: string, bins = 10): Promise<{ column: string; bins: { range: string; count: number }[] }> {
      return withToken(`/api/datasets/${id}/eda/distribution/${encodeURIComponent(column)}?bins=${bins}`);
    },

    getCategoricalBreakdown(id: string, column: string): Promise<{ column: string; values: { label: string; count: number }[] }> {
      return withToken(`/api/datasets/${id}/eda/categorical/${encodeURIComponent(column)}`);
    },

    getInsights(id: string, refresh = false): Promise<InsightsResponse> {
      return withToken(`/api/datasets/${id}/insights?refresh=${refresh}`);
    },

    sendChatMessage(id: string, messages: ChatMessage[]): Promise<{ reply: string }> {
      return withToken(`/api/datasets/${id}/chat`, {
        method: 'POST',
        body: JSON.stringify({ messages }),
      });
    },

    getMlSuggestions(id: string, target?: string): Promise<MLSuggestionsResponse> {
      const query = target ? `?target=${encodeURIComponent(target)}` : '';
      return withToken(`/api/datasets/${id}/ml/suggestions${query}`);
    },

    getBoxplot(id: string, column: string): Promise<{ column: string; min: number | null; q1: number | null; median: number | null; q3: number | null; max: number | null; outliers: number[] }> {
      return withToken(`/api/datasets/${id}/eda/boxplot/${encodeURIComponent(column)}`);
    },

    getScatter(id: string, x: string, y: string, maxPoints = 500): Promise<{ x_column: string; y_column: string; points: { x: number; y: number }[] }> {
      return withToken(`/api/datasets/${id}/eda/scatter?x=${encodeURIComponent(x)}&y=${encodeURIComponent(y)}&max_points=${maxPoints}`);
    },

    getViolin(id: string, column: string, groupBy?: string): Promise<{ column: string; group_by: string | null; groups: { group: string; min: number; max: number; x: number[]; density: number[] }[] }> {
      const query = groupBy ? `?group_by=${encodeURIComponent(groupBy)}` : '';
      return withToken(`/api/datasets/${id}/eda/violin/${encodeURIComponent(column)}${query}`);
    },

    /** Downloads the report PDF via an authenticated fetch + blob, since the
     * endpoint requires a Bearer token a plain <a href> can't attach. */
    async downloadReport(id: string, filename: string): Promise<void> {
      const token = await getToken({
        template: "insight-ai",
      });

      console.log(token);
      const res = await fetch(`${API_BASE}/api/datasets/${id}/report`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`Report generation failed (${res.status})`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    },

    deleteAccount(): Promise<{ status: string; datasets_removed: number }> {
      return withToken('/api/users/me', { method: 'DELETE' });
    },
  };
}
