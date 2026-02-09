'use client';

import { useReaderStore } from '@/store/reader-store';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { IconSettings } from '@tabler/icons-react';

export function TextSettings() {
  const textSettings = useReaderStore((s) => s.textSettings);
  const updateTextSettings = useReaderStore((s) => s.updateTextSettings);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant='ghost' size='icon' title='Text Settings'>
          <IconSettings className='h-4 w-4' />
        </Button>
      </PopoverTrigger>
      <PopoverContent className='w-72' align='end'>
        <div className='space-y-4'>
          <h4 className='text-sm font-medium'>Reading Settings</h4>

          <div className='space-y-2'>
            <div className='flex items-center justify-between'>
              <Label className='text-xs'>Font Size</Label>
              <span className='text-muted-foreground text-xs'>
                {textSettings.fontSize}px
              </span>
            </div>
            <Slider
              value={[textSettings.fontSize]}
              onValueChange={([value]) =>
                updateTextSettings({ fontSize: value })
              }
              min={12}
              max={32}
              step={1}
            />
          </div>

          <div className='space-y-2'>
            <Label className='text-xs'>Font Family</Label>
            <Select
              value={textSettings.fontFamily}
              onValueChange={(value) =>
                updateTextSettings({ fontFamily: value })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='system'>System Default</SelectItem>
                <SelectItem value='serif'>Serif</SelectItem>
                <SelectItem value='sans-serif'>Sans Serif</SelectItem>
                <SelectItem value='mono'>Monospace</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className='space-y-2'>
            <div className='flex items-center justify-between'>
              <Label className='text-xs'>Line Spacing</Label>
              <span className='text-muted-foreground text-xs'>
                {textSettings.lineSpacing.toFixed(2)}
              </span>
            </div>
            <Slider
              value={[textSettings.lineSpacing]}
              onValueChange={([value]) =>
                updateTextSettings({ lineSpacing: value })
              }
              min={1.0}
              max={2.0}
              step={0.25}
            />
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
