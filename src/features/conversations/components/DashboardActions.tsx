'use client';

import { useState } from 'react';

import { IconClipboardText, IconLink, IconUpload } from '@tabler/icons-react';

import { Button } from '@/components/ui/button';

import { IngestTextDialog } from './IngestTextDialog';
import { IngestUrlDialog } from './IngestUrlDialog';
import { UploadDocumentDialog } from './UploadDocumentDialog';

export function DashboardActions(): React.ReactElement {
  const [textDialogOpen, setTextDialogOpen] = useState(false);
  const [urlDialogOpen, setUrlDialogOpen] = useState(false);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);

  const handleSuccess = (): void => {
    // Could trigger a refresh of conversations list here
  };

  return (
    <>
      <div className='flex flex-wrap gap-3'>
        <Button
          variant='outline'
          className='gap-2'
          onClick={() => setTextDialogOpen(true)}
        >
          <IconClipboardText className='size-4' />
          Paste Text
        </Button>
        <Button
          variant='outline'
          className='gap-2'
          onClick={() => setUrlDialogOpen(true)}
        >
          <IconLink className='size-4' />
          Paste URL
        </Button>
        <Button
          variant='outline'
          className='gap-2'
          onClick={() => setUploadDialogOpen(true)}
        >
          <IconUpload className='size-4' />
          Upload Document
        </Button>
      </div>

      <IngestTextDialog
        open={textDialogOpen}
        onOpenChange={setTextDialogOpen}
        onSuccess={handleSuccess}
      />
      <IngestUrlDialog
        open={urlDialogOpen}
        onOpenChange={setUrlDialogOpen}
        onSuccess={handleSuccess}
      />
      <UploadDocumentDialog
        open={uploadDialogOpen}
        onOpenChange={setUploadDialogOpen}
        onSuccess={handleSuccess}
      />
    </>
  );
}
