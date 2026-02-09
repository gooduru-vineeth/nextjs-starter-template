import { collaborationService } from '@/features/collaboration/services/collaboration.service';
import { PasswordForm } from '@/features/collaboration/components/PasswordForm';
import { ReadOnlyView } from '@/features/collaboration/components/ReadOnlyView';

interface SharedPageProps {
  params: Promise<{ token: string }>;
}

export default async function SharedPage({ params }: SharedPageProps) {
  const { token } = await params;

  try {
    const info = await collaborationService.getShareLinkInfo(token);

    if (!info.isActive) {
      return (
        <div className='flex min-h-screen items-center justify-center'>
          <div className='max-w-md text-center'>
            <h1 className='mb-2 text-2xl font-bold'>Link Revoked</h1>
            <p className='text-muted-foreground'>
              This shared link has been revoked and is no longer accessible.
            </p>
          </div>
        </div>
      );
    }

    if (info.isExpired) {
      return (
        <div className='flex min-h-screen items-center justify-center'>
          <div className='max-w-md text-center'>
            <h1 className='mb-2 text-2xl font-bold'>Link Expired</h1>
            <p className='text-muted-foreground'>
              This shared link has expired and is no longer accessible.
            </p>
          </div>
        </div>
      );
    }

    if (info.isMaxViewsReached) {
      return (
        <div className='flex min-h-screen items-center justify-center'>
          <div className='max-w-md text-center'>
            <h1 className='mb-2 text-2xl font-bold'>View Limit Reached</h1>
            <p className='text-muted-foreground'>
              This shared link has reached its maximum number of views.
            </p>
          </div>
        </div>
      );
    }

    if (info.isPasswordProtected) {
      return (
        <div className='flex min-h-screen items-center justify-center'>
          <PasswordForm token={token} />
        </div>
      );
    }

    const { conversation } = await collaborationService.accessShareLink(token);

    return (
      <div className='min-h-screen overflow-auto'>
        <ReadOnlyView
          title={conversation.title}
          extractedContent={conversation.extractedContent}
          sourceType={conversation.sourceType}
          language={conversation.language}
          createdAt={conversation.createdAt.toISOString()}
        />
      </div>
    );
  } catch {
    return (
      <div className='flex min-h-screen items-center justify-center'>
        <div className='max-w-md text-center'>
          <h1 className='mb-2 text-2xl font-bold'>Not Found</h1>
          <p className='text-muted-foreground'>
            This shared link could not be found. It may have been removed or the
            URL may be incorrect.
          </p>
        </div>
      </div>
    );
  }
}
