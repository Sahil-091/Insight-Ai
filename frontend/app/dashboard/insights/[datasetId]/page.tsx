import { InsightsDetailClient } from './insights-detail-client';

export default async function InsightsDetailPage({ params }: { params: Promise<{ datasetId: string }> }) {
  const { datasetId } = await params;
  return <InsightsDetailClient datasetId={datasetId} />;
}
