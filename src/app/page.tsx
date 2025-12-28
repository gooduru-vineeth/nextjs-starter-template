import { getSession } from '@/lib/auth/session';
import { redirect } from 'next/navigation';

export default async function Page() {
  const session = await getSession();

  if (!session) {
    return redirect('/auth/sign-in');
  } else {
    redirect('/dashboard/overview');
  }
}
