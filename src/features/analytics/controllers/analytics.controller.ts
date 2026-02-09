import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { analyticsService } from '../services/analytics.service';

export const analyticsController = {
  async getOverview(_request: NextRequest): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const overview = await analyticsService.getUserOverview(session.userId);
      return NextResponse.json({ data: overview });
    } catch (error) {
      if (error instanceof Error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  },

  async getHeatmap(request: NextRequest): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { searchParams } = new URL(request.url);
      const daysParam = searchParams.get('days');
      const days = daysParam
        ? Math.min(365, Math.max(1, parseInt(daysParam, 10)))
        : 90;

      if (isNaN(days)) {
        return NextResponse.json(
          { error: 'Invalid days parameter' },
          { status: 400 }
        );
      }

      const heatmap = await analyticsService.getActivityHeatmap(
        session.userId,
        days
      );
      return NextResponse.json({ data: heatmap });
    } catch (error) {
      if (error instanceof Error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  },

  async getConversationStats(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id } = await params;
      const stats = await analyticsService.getConversationStats(
        id,
        session.userId
      );
      return NextResponse.json({ data: stats });
    } catch (error) {
      if (error instanceof Error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  }
};
