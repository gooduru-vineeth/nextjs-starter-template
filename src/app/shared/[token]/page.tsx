import Link from 'next/link';
import { sharingService } from '@/features/sharing/services/sharing.service';
import { sharedLinkRepository } from '@/features/sharing/repositories/shared-link.repository';

interface SharedPageProps {
  params: Promise<{ token: string }>;
}

export default async function SharedPage({ params }: SharedPageProps) {
  const { token } = await params;

  const link = await sharedLinkRepository.findByToken(token);

  if (!link || !link.isActive) {
    return (
      <main className='flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-950'>
        <div className='text-center'>
          <h1 className='text-2xl font-bold text-gray-900 dark:text-gray-100'>
            Content Not Found
          </h1>
          <p className='text-muted-foreground mt-2'>
            This shared link is invalid or has been revoked.
          </p>
          <Link
            href='/auth/sign-up'
            className='mt-4 inline-block text-sm text-blue-600 underline hover:text-blue-700 dark:text-blue-400'
          >
            Sign up to create your own content
          </Link>
        </div>
      </main>
    );
  }

  if (link.expiresAt && new Date() > link.expiresAt) {
    return (
      <main className='flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-950'>
        <div className='text-center'>
          <h1 className='text-2xl font-bold text-gray-900 dark:text-gray-100'>
            Link Expired
          </h1>
          <p className='text-muted-foreground mt-2'>
            This shared link has expired.
          </p>
          <Link
            href='/auth/sign-up'
            className='mt-4 inline-block text-sm text-blue-600 underline hover:text-blue-700 dark:text-blue-400'
          >
            Sign up to create your own content
          </Link>
        </div>
      </main>
    );
  }

  const conversation = await sharingService.getSharedConversation(token);

  if (!conversation) {
    return (
      <main className='flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-950'>
        <div className='text-center'>
          <h1 className='text-2xl font-bold text-gray-900 dark:text-gray-100'>
            Content Not Found
          </h1>
          <p className='text-muted-foreground mt-2'>
            The shared content could not be found.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className='min-h-screen bg-gray-50 dark:bg-gray-950'>
      <header className='border-b bg-white dark:bg-gray-900'>
        <div className='mx-auto flex max-w-3xl items-center justify-between px-6 py-4'>
          <span className='text-muted-foreground text-sm'>
            Shared via VoiceReader
          </span>
          <Link
            href='/auth/sign-up'
            className='text-sm text-blue-600 underline hover:text-blue-700 dark:text-blue-400'
          >
            Sign up to save
          </Link>
        </div>
      </header>
      <article className='mx-auto max-w-3xl px-6 py-8'>
        <h1 className='mb-6 text-3xl font-bold text-gray-900 dark:text-gray-100'>
          {conversation.title}
        </h1>
        <div className='prose prose-gray dark:prose-invert max-w-none whitespace-pre-wrap text-gray-700 dark:text-gray-300'>
          {conversation.extractedContent}
        </div>
      </article>
    </main>
  );
}
