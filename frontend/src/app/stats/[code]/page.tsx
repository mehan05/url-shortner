import { StatsView } from '@/components/StatsView';

export default async function StatsCodePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <StatsView initialCode={decodeURIComponent(code)} />;
}
