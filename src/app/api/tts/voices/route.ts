import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { ttsService } from '@/features/tts/services/tts.service';

export async function GET(): Promise<NextResponse> {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const voices = ttsService.listAllVoices();
    return NextResponse.json(voices);
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
