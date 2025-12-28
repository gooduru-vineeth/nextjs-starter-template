import { getSession } from '@/lib/auth/session';
import { redirect } from 'next/navigation';

export default async function Dashboard() {
  const session = await getSession();

  if (!session) {
    return redirect('/auth/sign-in');
  }

  return (
    <main className='flex flex-1 flex-col gap-4 p-4 pt-0'>
      <div className='flex flex-col gap-4'>
        <h1 className='text-2xl font-bold'>Welcome!</h1>
        <p className='text-muted-foreground'>
          This is your dashboard. Start building your application from here.
        </p>
      </div>
      <div className='bg-muted/50 min-h-[50vh] flex-1 rounded-xl p-6 md:min-h-min'>
        <p className='text-muted-foreground text-sm'>
          Add your content here. Check out the sidebar for navigation.
        </p>
      </div>
    </main>
  );
}
