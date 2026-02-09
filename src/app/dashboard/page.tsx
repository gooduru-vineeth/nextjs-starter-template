import { getSession } from '@/lib/auth/session';
import { redirect } from 'next/navigation';
import { ResumeSection } from '@/features/conversations/components/ResumeSection';
import { RecentConversations } from '@/features/conversations/components/RecentConversations';
import { QuickAddCard } from '@/features/conversations/components/QuickAddCard';

export default async function Dashboard() {
  const session = await getSession();

  if (!session) {
    return redirect('/auth/sign-in');
  }

  return (
    <main className='flex flex-1 flex-col gap-6 p-4 pt-0'>
      <div className='flex items-center justify-between'>
        <h1 className='text-2xl font-bold'>Dashboard</h1>
      </div>

      <QuickAddCard />
      <ResumeSection />
      <RecentConversations />
    </main>
  );
}
