import { getSession } from '@/lib/auth/session';
import { redirect } from 'next/navigation';

import { DashboardActions } from '@/features/conversations/components/DashboardActions';

export default async function Dashboard() {
  const session = await getSession();

  if (!session) {
    return redirect('/auth/sign-in');
  }

  return (
    <main className='flex flex-1 flex-col gap-6 p-4 pt-0'>
      <div className='flex flex-col gap-4'>
        <h1 className='text-2xl font-bold'>Welcome!</h1>
        <p className='text-muted-foreground'>
          Get started by adding content to your projects. Paste text, import
          from a URL, or upload a document.
        </p>
      </div>

      <div className='flex flex-col gap-4'>
        <h2 className='text-lg font-semibold'>Quick Actions</h2>
        <DashboardActions />
      </div>

      <div className='bg-muted/50 min-h-[30vh] flex-1 rounded-xl p-6 md:min-h-min'>
        <h2 className='text-lg font-semibold'>Recent Conversations</h2>
        <p className='text-muted-foreground mt-2 text-sm'>
          Your recent conversations will appear here. Use the quick actions
          above to add content.
        </p>
      </div>
    </main>
  );
}
