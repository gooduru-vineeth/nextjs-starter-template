'use client';

import { useCallback } from 'react';
import {
  useReadingSettingsStore,
  type ThemeMode,
  type FontFamily
} from '@/store/reading-settings-store';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { IconSettings } from '@tabler/icons-react';
import { cn } from '@/lib/utils';

const THEME_OPTIONS: { value: ThemeMode; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'sepia', label: 'Sepia' }
];

const FONT_OPTIONS: { value: FontFamily; label: string }[] = [
  { value: 'default', label: 'System' },
  { value: 'serif', label: 'Serif' },
  { value: 'mono', label: 'Mono' },
  { value: 'dyslexia', label: 'Dyslexia' }
];

export function ReadingSettings(): React.ReactNode {
  const fontSize = useReadingSettingsStore((s) => s.fontSize);
  const lineSpacing = useReadingSettingsStore((s) => s.lineSpacing);
  const theme = useReadingSettingsStore((s) => s.theme);
  const fontFamily = useReadingSettingsStore((s) => s.fontFamily);
  const setFontSize = useReadingSettingsStore((s) => s.setFontSize);
  const setLineSpacing = useReadingSettingsStore((s) => s.setLineSpacing);
  const setTheme = useReadingSettingsStore((s) => s.setTheme);
  const setFontFamily = useReadingSettingsStore((s) => s.setFontFamily);

  const handleFontSizeChange = useCallback(
    (values: number[]) => {
      setFontSize(values[0]);
    },
    [setFontSize]
  );

  const handleLineSpacingChange = useCallback(
    (values: number[]) => {
      setLineSpacing(values[0]);
    },
    [setLineSpacing]
  );

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant='ghost' size='icon' aria-label='Reading settings'>
          <IconSettings className='size-4' />
        </Button>
      </PopoverTrigger>
      <PopoverContent align='end' className='w-80' side='top'>
        <div className='space-y-5'>
          <h4 className='text-sm font-semibold'>Reading Settings</h4>

          {/* Font Size */}
          <div className='space-y-2'>
            <div className='flex items-center justify-between'>
              <Label className='text-xs'>Font Size</Label>
              <span className='text-muted-foreground text-xs'>
                {fontSize}px
              </span>
            </div>
            <Slider
              value={[fontSize]}
              min={12}
              max={28}
              step={1}
              onValueChange={handleFontSizeChange}
            />
          </div>

          {/* Line Spacing */}
          <div className='space-y-2'>
            <div className='flex items-center justify-between'>
              <Label className='text-xs'>Line Spacing</Label>
              <span className='text-muted-foreground text-xs'>
                {lineSpacing.toFixed(1)}
              </span>
            </div>
            <Slider
              value={[lineSpacing]}
              min={1.2}
              max={2.4}
              step={0.1}
              onValueChange={handleLineSpacingChange}
            />
          </div>

          {/* Theme */}
          <div className='space-y-2'>
            <Label className='text-xs'>Theme</Label>
            <div className='flex gap-2'>
              {THEME_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  className={cn(
                    'flex-1 rounded-md border px-3 py-1.5 text-xs transition-colors',
                    theme === option.value
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border hover:bg-accent'
                  )}
                  onClick={() => setTheme(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Font Family */}
          <div className='space-y-2'>
            <Label className='text-xs'>Font Family</Label>
            <div className='grid grid-cols-2 gap-2'>
              {FONT_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  className={cn(
                    'rounded-md border px-3 py-1.5 text-xs transition-colors',
                    fontFamily === option.value
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border hover:bg-accent'
                  )}
                  onClick={() => setFontFamily(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
