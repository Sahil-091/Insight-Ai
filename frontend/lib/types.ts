// Mirrors app/schemas/*.py in the backend. Keeping these in one file makes
// backend schema changes easy to track down on the frontend side.

export interface Dataset {
  id: string;
  filename: string;
  file_type: string;
  size_bytes: number;
  row_count: number | null;
  column_count: number | null;
  quality_score: number | null;
  status: 'ready' | 'processing' | 'failed';
  uploaded_at: string;
}

export interface ColumnProfile {
  name: string;
  dtype: string;
  type: 'numerical' | 'categorical' | 'datetime' | 'constant' | 'id_like';
  missing_count: number;
  missing_pct: number;
  unique_count: number;
  min?: number | null;
  max?: number | null;
  mean?: number | null;
  median?: number | null;
  std?: number | null;
  top_values?: { value: string; count: number }[];
}

export interface DatasetSummary {
  row_count: number;
  column_count: number;
  duplicate_rows: number;
  duplicate_pct: number;
  missing_cells: number;
  missing_pct: number;
  memory_usage_bytes: number;
  numerical_columns: number;
  categorical_columns: number;
  datetime_columns: number;
  constant_columns: number;
}

export interface UploadResponse {
  dataset: Dataset;
  summary: DatasetSummary;
  columns: ColumnProfile[];
  quality_score: number;
}

export interface CleaningIssue {
  id: string;
  severity: 'high' | 'medium' | 'low';
  title: string;
  recommendation: string;
  affected_columns: string[];
}

export interface CleaningReport {
  dataset_id: string;
  issue_count: number;
  issues: CleaningIssue[];
}

export interface CorrelationMatrix {
  columns: string[];
  matrix: number[][];
  strong_pairs: { column_a: string; column_b: string; correlation: number }[];
}

export interface AIInsights {
  executive_summary: string;
  dataset_overview: string;
  trends: string[];
  business_insights: string[];
  risk_factors: string[];
  anomalies: string[];
  patterns: string[];
  correlation_explanation: string;
  recommendations: string[];
  quality_explanation: string;
  prediction_opportunities: string[];
}

export interface InsightsResponse {
  dataset_id: string;
  insights: AIInsights;
  generated_at: string;
  cached: boolean;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface MLSuggestion {
  task: string;
  confidence: 'high' | 'medium' | 'low';
  target: string | null;
  reason: string;
  algorithms: string[];
}

export interface MLSuggestionsResponse {
  dataset_id: string;
  target: string | null;
  suggestions: MLSuggestion[];
}
