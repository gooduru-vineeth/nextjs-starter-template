'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { useAuthStore } from '@/store/auth-store';
import { usePreferencesStore } from '@/store/preferences-store';

const THEME_OPTIONS = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'sepia', label: 'Sepia' },
  { value: 'system', label: 'System' }
] as const;

const FONT_FAMILY_OPTIONS = [
  { value: 'sans-serif', label: 'Sans Serif' },
  { value: 'serif', label: 'Serif' },
  { value: 'mono', label: 'Monospace' },
  { value: 'dyslexic', label: 'OpenDyslexic' }
] as const;

const LANGUAGE_OPTIONS = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Spanish' },
  { value: 'fr', label: 'French' },
  { value: 'de', label: 'German' },
  { value: 'ja', label: 'Japanese' },
  { value: 'zh', label: 'Chinese' },
  { value: 'ko', label: 'Korean' },
  { value: 'pt', label: 'Portuguese' }
] as const;

const VOICE_OPTIONS = [
  { value: 'default', label: 'Default Voice' },
  { value: 'alloy', label: 'Alloy' },
  { value: 'echo', label: 'Echo' },
  { value: 'fable', label: 'Fable' },
  { value: 'onyx', label: 'Onyx' },
  { value: 'nova', label: 'Nova' },
  { value: 'shimmer', label: 'Shimmer' }
] as const;

function ProfileTab() {
  const user = useAuthStore((state) => state.user);
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const setUser = useAuthStore((state) => state.setUser);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
    }
  }, [user]);

  const handleSave = async () => {
    setIsSaving(true);
    setMessage(null);
    try {
      const response = await fetch('/api/user/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email })
      });
      if (response.ok) {
        const updated = await response.json();
        setUser({ id: updated.id, email: updated.email, name: updated.name });
        setMessage('Profile updated successfully');
      } else {
        const data = await response.json();
        setMessage(data.error ?? 'Failed to update profile');
      }
    } catch {
      setMessage('Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>Manage your account information</CardDescription>
      </CardHeader>
      <CardContent className='space-y-4'>
        <div className='space-y-2'>
          <Label htmlFor='name'>Name</Label>
          <Input
            id='name'
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder='Your name'
          />
        </div>
        <div className='space-y-2'>
          <Label htmlFor='email'>Email</Label>
          <Input
            id='email'
            type='email'
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder='your@email.com'
          />
        </div>
        {message && <p className='text-muted-foreground text-sm'>{message}</p>}
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? 'Saving...' : 'Save Changes'}
        </Button>
      </CardContent>
    </Card>
  );
}

function PlaybackTab() {
  const defaultVoiceId = usePreferencesStore((state) => state.defaultVoiceId);
  const defaultSpeed = usePreferencesStore((state) => state.defaultSpeed);
  const updatePreferences = usePreferencesStore(
    (state) => state.updatePreferences
  );

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const debouncedUpdate = useCallback(
    (data: Parameters<typeof updatePreferences>[0]) => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      debounceRef.current = setTimeout(() => {
        updatePreferences(data);
      }, 500);
    },
    [updatePreferences]
  );

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Playback</CardTitle>
        <CardDescription>
          Configure default voice and playback settings
        </CardDescription>
      </CardHeader>
      <CardContent className='space-y-6'>
        <div className='space-y-2'>
          <Label>Default Voice</Label>
          <Select
            value={defaultVoiceId ?? 'default'}
            onValueChange={(value) =>
              debouncedUpdate({
                defaultVoiceId: value === 'default' ? null : value
              })
            }
          >
            <SelectTrigger className='w-full'>
              <SelectValue placeholder='Select a voice' />
            </SelectTrigger>
            <SelectContent>
              {VOICE_OPTIONS.map((voice) => (
                <SelectItem key={voice.value} value={voice.value}>
                  {voice.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className='space-y-2'>
          <div className='flex items-center justify-between'>
            <Label>Default Speed</Label>
            <span className='text-muted-foreground text-sm'>
              {defaultSpeed.toFixed(1)}x
            </span>
          </div>
          <Slider
            value={[defaultSpeed]}
            min={0.5}
            max={4.0}
            step={0.1}
            onValueChange={([value]) =>
              debouncedUpdate({ defaultSpeed: value })
            }
          />
          <div className='text-muted-foreground flex justify-between text-xs'>
            <span>0.5x</span>
            <span>1.0x</span>
            <span>2.0x</span>
            <span>4.0x</span>
          </div>
        </div>

        <div className='space-y-2'>
          <Label>Skip Interval</Label>
          <Select
            defaultValue='10'
            onValueChange={() => {
              // Placeholder: skip interval not persisted in preferences schema yet
            }}
          >
            <SelectTrigger className='w-full'>
              <SelectValue placeholder='Select interval' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='5'>5 seconds</SelectItem>
              <SelectItem value='10'>10 seconds</SelectItem>
              <SelectItem value='15'>15 seconds</SelectItem>
              <SelectItem value='30'>30 seconds</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  );
}

function ReadingTab() {
  const theme = usePreferencesStore((state) => state.theme);
  const fontSize = usePreferencesStore((state) => state.fontSize);
  const lineSpacing = usePreferencesStore((state) => state.lineSpacing);
  const defaultLanguage = usePreferencesStore((state) => state.defaultLanguage);
  const updatePreferences = usePreferencesStore(
    (state) => state.updatePreferences
  );

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const debouncedUpdate = useCallback(
    (data: Parameters<typeof updatePreferences>[0]) => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      debounceRef.current = setTimeout(() => {
        updatePreferences(data);
      }, 500);
    },
    [updatePreferences]
  );

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Reading</CardTitle>
        <CardDescription>Customize your reading experience</CardDescription>
      </CardHeader>
      <CardContent className='space-y-6'>
        <div className='space-y-2'>
          <Label>Theme</Label>
          <Select
            value={theme}
            onValueChange={(value) => debouncedUpdate({ theme: value })}
          >
            <SelectTrigger className='w-full'>
              <SelectValue placeholder='Select theme' />
            </SelectTrigger>
            <SelectContent>
              {THEME_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className='space-y-2'>
          <div className='flex items-center justify-between'>
            <Label>Font Size</Label>
            <span className='text-muted-foreground text-sm'>{fontSize}px</span>
          </div>
          <Slider
            value={[fontSize]}
            min={12}
            max={28}
            step={1}
            onValueChange={([value]) => debouncedUpdate({ fontSize: value })}
          />
          <div className='text-muted-foreground flex justify-between text-xs'>
            <span>12px</span>
            <span>20px</span>
            <span>28px</span>
          </div>
        </div>

        <div className='space-y-2'>
          <div className='flex items-center justify-between'>
            <Label>Line Spacing</Label>
            <span className='text-muted-foreground text-sm'>
              {lineSpacing.toFixed(1)}
            </span>
          </div>
          <Slider
            value={[lineSpacing]}
            min={1.0}
            max={3.0}
            step={0.1}
            onValueChange={([value]) => debouncedUpdate({ lineSpacing: value })}
          />
          <div className='text-muted-foreground flex justify-between text-xs'>
            <span>1.0</span>
            <span>2.0</span>
            <span>3.0</span>
          </div>
        </div>

        <div className='space-y-2'>
          <Label>Font Family</Label>
          <Select
            defaultValue='sans-serif'
            onValueChange={() => {
              // Placeholder: font family not persisted in preferences schema yet
            }}
          >
            <SelectTrigger className='w-full'>
              <SelectValue placeholder='Select font' />
            </SelectTrigger>
            <SelectContent>
              {FONT_FAMILY_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className='space-y-2'>
          <Label>Default Language</Label>
          <Select
            value={defaultLanguage}
            onValueChange={(value) =>
              debouncedUpdate({ defaultLanguage: value })
            }
          >
            <SelectTrigger className='w-full'>
              <SelectValue placeholder='Select language' />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGE_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  );
}

function NotificationsTab() {
  const [dailyReminder, setDailyReminder] = useState(false);
  const [weeklyDigest, setWeeklyDigest] = useState(false);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Notifications</CardTitle>
        <CardDescription>
          Configure how and when you receive notifications
        </CardDescription>
      </CardHeader>
      <CardContent className='space-y-6'>
        <div className='flex items-center justify-between'>
          <div className='space-y-0.5'>
            <Label>Daily Reading Reminder</Label>
            <p className='text-muted-foreground text-sm'>
              Get a daily reminder to continue reading
            </p>
          </div>
          <Switch checked={dailyReminder} onCheckedChange={setDailyReminder} />
        </div>

        {dailyReminder && (
          <div className='space-y-2'>
            <Label>Reminder Time</Label>
            <Input type='time' defaultValue='09:00' />
          </div>
        )}

        <Separator />

        <div className='flex items-center justify-between'>
          <div className='space-y-0.5'>
            <Label>Weekly Digest</Label>
            <p className='text-muted-foreground text-sm'>
              Receive a weekly summary of your reading activity
            </p>
          </div>
          <Switch checked={weeklyDigest} onCheckedChange={setWeeklyDigest} />
        </div>
      </CardContent>
    </Card>
  );
}

function DataTab() {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');

  const handleExport = () => {
    // Placeholder: export functionality
  };

  const handleDeleteAccount = () => {
    if (confirmText !== 'DELETE') return;
    // Placeholder: delete account functionality
    setDeleteDialogOpen(false);
    setConfirmText('');
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Data Management</CardTitle>
        <CardDescription>
          Export your data or delete your account
        </CardDescription>
      </CardHeader>
      <CardContent className='space-y-6'>
        <div className='space-y-2'>
          <Label>Export Data</Label>
          <p className='text-muted-foreground text-sm'>
            Download a copy of all your data including projects, reading
            progress, and preferences.
          </p>
          <Button variant='outline' onClick={handleExport}>
            Export All Data
          </Button>
        </div>

        <Separator />

        <div className='space-y-2'>
          <Label className='text-destructive'>Danger Zone</Label>
          <p className='text-muted-foreground text-sm'>
            Permanently delete your account and all associated data. This action
            cannot be undone.
          </p>
          <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
            <DialogTrigger asChild>
              <Button variant='destructive'>Delete Account</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Are you absolutely sure?</DialogTitle>
                <DialogDescription>
                  This action cannot be undone. This will permanently delete
                  your account and remove all your data from our servers.
                </DialogDescription>
              </DialogHeader>
              <div className='space-y-2'>
                <Label htmlFor='confirm-delete'>
                  Type <span className='font-mono font-bold'>DELETE</span> to
                  confirm
                </Label>
                <Input
                  id='confirm-delete'
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder='Type DELETE to confirm'
                />
              </div>
              <DialogFooter>
                <Button
                  variant='outline'
                  onClick={() => {
                    setDeleteDialogOpen(false);
                    setConfirmText('');
                  }}
                >
                  Cancel
                </Button>
                <Button
                  variant='destructive'
                  onClick={handleDeleteAccount}
                  disabled={confirmText !== 'DELETE'}
                >
                  Delete Account
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardContent>
    </Card>
  );
}

export default function SettingsPage() {
  const isLoaded = usePreferencesStore((state) => state.isLoaded);
  const fetchPreferences = usePreferencesStore(
    (state) => state.fetchPreferences
  );

  useEffect(() => {
    if (!isLoaded) {
      fetchPreferences();
    }
  }, [isLoaded, fetchPreferences]);

  if (!isLoaded) {
    return (
      <div className='flex w-full items-center justify-center p-8'>
        <p className='text-muted-foreground'>Loading settings...</p>
      </div>
    );
  }

  return (
    <div className='flex w-full flex-col gap-4 p-4'>
      <div>
        <h2 className='text-2xl font-bold tracking-tight'>Settings</h2>
        <p className='text-muted-foreground'>
          Manage your account settings and preferences
        </p>
      </div>

      <Tabs defaultValue='profile' className='w-full'>
        <TabsList>
          <TabsTrigger value='profile'>Profile</TabsTrigger>
          <TabsTrigger value='playback'>Playback</TabsTrigger>
          <TabsTrigger value='reading'>Reading</TabsTrigger>
          <TabsTrigger value='notifications'>Notifications</TabsTrigger>
          <TabsTrigger value='data'>Data</TabsTrigger>
        </TabsList>

        <TabsContent value='profile'>
          <ProfileTab />
        </TabsContent>

        <TabsContent value='playback'>
          <PlaybackTab />
        </TabsContent>

        <TabsContent value='reading'>
          <ReadingTab />
        </TabsContent>

        <TabsContent value='notifications'>
          <NotificationsTab />
        </TabsContent>

        <TabsContent value='data'>
          <DataTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
