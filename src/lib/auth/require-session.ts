import { NextResponse } from 'next/server'

import { getSession } from './session'
import { TokenPayload } from './jwt'

interface SessionResult {
  session: TokenPayload
}

interface ErrorResult {
  error: NextResponse
}

export async function requireSession(): Promise<SessionResult | ErrorResult> {
  const session = await getSession()
  if (!session) {
    return {
      error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  }
  return { session }
}

export function isSessionError(
  result: SessionResult | ErrorResult
): result is ErrorResult {
  return 'error' in result
}
