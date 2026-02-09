import { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { ttsService } from '@/features/tts/services/tts.service';
import * as z from 'zod';

const synthesizeSchema = z.object({
  text: z.string().min(1).max(4096),
  voiceId: z.string().optional().default('alloy'),
  speed: z.number().min(0.5).max(4.0).optional().default(1.0)
});

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validated = synthesizeSchema.parse(body);

    const audioBuffer = await ttsService.synthesize(
      validated.text,
      validated.voiceId,
      validated.speed
    );

    return new Response(audioBuffer, {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'public, max-age=3600'
      }
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
