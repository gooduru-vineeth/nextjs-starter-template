'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuthStore } from '@/store/auth-store';

export default function ProfileViewPage() {
  const { user } = useAuthStore();

  return (
    <div className='flex w-full flex-col p-4'>
      <Card className='mx-auto w-full max-w-2xl'>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
        </CardHeader>
        <CardContent className='space-y-4'>
          <div>
            <label className='text-sm font-medium'>Name</label>
            <p className='text-muted-foreground'>{user?.name}</p>
          </div>
          <div>
            <label className='text-sm font-medium'>Email</label>
            <p className='text-muted-foreground'>{user?.email}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
