import { NewConversationView } from '@/features/conversations/components/NewConversationView';

export default function NewConversationPage() {
  return (
    <div className='mx-auto max-w-2xl space-y-6 p-6'>
      <div>
        <h1 className='text-2xl font-bold tracking-tight'>Add New Content</h1>
        <p className='text-muted-foreground'>
          Paste text, import a URL, or upload a document to start listening.
        </p>
      </div>

      <NewConversationView />
    </div>
  );
}
