import { AnalyticsDashboard } from '@/features/analytics/components/AnalyticsDashboard';

export default function AnalyticsPage() {
  return (
    <div className='space-y-6 p-6'>
      <div>
        <h1 className='text-3xl font-bold tracking-tight'>Analytics</h1>
        <p className='text-muted-foreground'>
          Overview of your reading activity and progress.
        </p>
      </div>
      <AnalyticsDashboard />
    </div>
  );
}
