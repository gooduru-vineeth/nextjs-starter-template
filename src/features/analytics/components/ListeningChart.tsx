'use client';

import { Bar, BarChart, XAxis, YAxis } from 'recharts';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig
} from '@/components/ui/chart';
import type { HeatmapEntry } from '../types';

interface ListeningChartProps {
  data: HeatmapEntry[];
  isLoading: boolean;
}

const chartConfig = {
  minutes: {
    label: 'Minutes',
    color: 'var(--chart-1)'
  }
} satisfies ChartConfig;

function formatDayLabel(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function ListeningChart({
  data,
  isLoading
}: ListeningChartProps): React.ReactNode {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Daily Listening</CardTitle>
          <CardDescription>Last 30 days</CardDescription>
        </CardHeader>
        <CardContent>
          <Skeleton className='h-[300px] w-full' />
        </CardContent>
      </Card>
    );
  }

  // Take last 30 entries for the bar chart
  const last30 = data.slice(-30).map((entry) => ({
    ...entry,
    label: formatDayLabel(entry.date)
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Daily Listening</CardTitle>
        <CardDescription>
          Minutes listened per day (last 30 days)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className='h-[300px] w-full'>
          <BarChart data={last30} accessibilityLayer>
            <XAxis
              dataKey='label'
              tickLine={false}
              axisLine={false}
              fontSize={12}
              interval='preserveStartEnd'
              tickMargin={8}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              fontSize={12}
              tickFormatter={(value: number) => `${value}m`}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar
              dataKey='minutes'
              fill='var(--color-minutes)'
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
