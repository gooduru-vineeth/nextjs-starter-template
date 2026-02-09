import { Heading } from '@/components/ui/heading';
import { AnalyticsDashboard } from '@/features/analytics/components/AnalyticsDashboard';

export const metadata = {
  title: 'Analytics'
};

export default function AnalyticsPage(): React.ReactNode {
  return (
    <div className='space-y-6 p-6'>
      <Heading
        title='Analytics'
        description='Your personal reading and listening statistics'
      />
      <AnalyticsDashboard />
    </div>
  );
}
