'use client';

import { useCallback, useEffect, useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

// --- Schemas ---

const profileSchema = z.object({
  name: z.string().min(2, { message: 'Name must be at least 2 characters' }),
  email: z.string().email({ message: 'Enter a valid email address' })
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const preferencesSchema = z.object({
  defaultVoiceId: z.string().nullable().optional(),
  defaultSpeed: z.number().min(0.5).max(3.0),
  theme: z.enum(['light', 'dark', 'system']),
  fontSize: z.number().int().min(12).max(32),
  fontFamily: z.enum(['system', 'serif', 'sans-serif', 'monospace']),
  lineSpacing: z.number().min(1.0).max(3.0),
  dailyGoalMinutes: z.number().int().min(1).max(480).nullable()
});

type PreferencesFormValues = z.infer<typeof preferencesSchema>;

// --- Interfaces ---

interface PreferencesResponse {
  preferences: {
    id: string;
    userId: string;
    defaultVoiceId: string | null;
    defaultSpeed: number;
    theme: string;
    fontSize: number;
    fontFamily: string;
    lineSpacing: number;
    dailyGoalMinutes: number | null;
    updatedAt: string;
  };
}

interface ProfileResponse {
  profile: {
    id: string;
    email: string;
    name: string;
    createdAt: string;
  };
}

// --- Sub-components ---

function ProfileTab() {
  const [isPending, startTransition] = useTransition();

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: '', email: '' }
  });

  useEffect(() => {
    const fetchProfile = async (): Promise<void> => {
      try {
        const res = await fetch('/api/settings/profile');
        if (!res.ok) return;
        const data: ProfileResponse = await res.json();
        form.reset({
          name: data.profile.name,
          email: data.profile.email
        });
      } catch {
        toast.error('Failed to load profile');
      }
    };
    fetchProfile();
  }, [form]);

  const onSubmit = (values: ProfileFormValues): void => {
    startTransition(async () => {
      try {
        const res = await fetch('/api/settings/profile', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(values)
        });
        if (!res.ok) {
          const err = await res.json();
          toast.error(err.error || 'Failed to update profile');
          return;
        }
        toast.success('Profile updated');
      } catch {
        toast.error('Something went wrong');
      }
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>Update your name and email address.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form
          form={form}
          onSubmit={form.handleSubmit(onSubmit)}
          className='space-y-4'
        >
          <FormField
            control={form.control}
            name='name'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input
                    placeholder='Your name'
                    disabled={isPending}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name='email'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input
                    type='email'
                    placeholder='your@email.com'
                    disabled={isPending}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type='submit' disabled={isPending}>
            {isPending ? 'Saving...' : 'Save Profile'}
          </Button>
        </Form>
      </CardContent>
    </Card>
  );
}

function PreferencesTab() {
  const [isPending, startTransition] = useTransition();
  const [isLoaded, setIsLoaded] = useState(false);

  const form = useForm<PreferencesFormValues>({
    resolver: zodResolver(preferencesSchema),
    defaultValues: {
      defaultVoiceId: null,
      defaultSpeed: 1.0,
      theme: 'system',
      fontSize: 16,
      fontFamily: 'system',
      lineSpacing: 1.5,
      dailyGoalMinutes: null
    }
  });

  const watchSpeed = form.watch('defaultSpeed');
  const watchFontSize = form.watch('fontSize');
  const watchLineSpacing = form.watch('lineSpacing');
  const watchDailyGoal = form.watch('dailyGoalMinutes');

  useEffect(() => {
    const fetchPreferences = async (): Promise<void> => {
      try {
        const res = await fetch('/api/settings/preferences');
        if (!res.ok) return;
        const data: PreferencesResponse = await res.json();
        const prefs = data.preferences;
        form.reset({
          defaultVoiceId: prefs.defaultVoiceId,
          defaultSpeed: prefs.defaultSpeed,
          theme: prefs.theme as 'light' | 'dark' | 'system',
          fontSize: prefs.fontSize,
          fontFamily: prefs.fontFamily as
            | 'system'
            | 'serif'
            | 'sans-serif'
            | 'monospace',
          lineSpacing: prefs.lineSpacing,
          dailyGoalMinutes: prefs.dailyGoalMinutes
        });
        setIsLoaded(true);
      } catch {
        toast.error('Failed to load preferences');
      }
    };
    fetchPreferences();
  }, [form]);

  const onSubmit = useCallback((values: PreferencesFormValues): void => {
    startTransition(async () => {
      try {
        const res = await fetch('/api/settings/preferences', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(values)
        });
        if (!res.ok) {
          const err = await res.json();
          toast.error(err.error || 'Failed to update preferences');
          return;
        }
        toast.success('Preferences updated');
      } catch {
        toast.error('Something went wrong');
      }
    });
  }, []);

  if (!isLoaded) {
    return (
      <Card>
        <CardContent className='py-8 text-center'>
          <p className='text-muted-foreground'>Loading preferences...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Preferences</CardTitle>
        <CardDescription>
          Customize your reading and listening experience.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form
          form={form}
          onSubmit={form.handleSubmit(onSubmit)}
          className='space-y-6'
        >
          {/* Voice ID */}
          <FormField
            control={form.control}
            name='defaultVoiceId'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Default Voice</FormLabel>
                <FormControl>
                  <Input
                    placeholder='Voice ID (optional)'
                    disabled={isPending}
                    value={field.value ?? ''}
                    onChange={(e) => field.onChange(e.target.value || null)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Speed Slider */}
          <div className='space-y-2'>
            <Label>Playback Speed: {watchSpeed.toFixed(1)}x</Label>
            <Slider
              min={0.5}
              max={3.0}
              step={0.1}
              value={[watchSpeed]}
              onValueChange={(vals) => form.setValue('defaultSpeed', vals[0])}
              disabled={isPending}
            />
          </div>

          {/* Theme Select */}
          <FormField
            control={form.control}
            name='theme'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Theme</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  value={field.value}
                  disabled={isPending}
                >
                  <FormControl>
                    <SelectTrigger className='w-full'>
                      <SelectValue placeholder='Select theme' />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value='system'>System</SelectItem>
                    <SelectItem value='light'>Light</SelectItem>
                    <SelectItem value='dark'>Dark</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Font Size Slider */}
          <div className='space-y-2'>
            <Label>Font Size: {watchFontSize}px</Label>
            <Slider
              min={12}
              max={32}
              step={1}
              value={[watchFontSize]}
              onValueChange={(vals) => form.setValue('fontSize', vals[0])}
              disabled={isPending}
            />
          </div>

          {/* Font Family Select */}
          <FormField
            control={form.control}
            name='fontFamily'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Font Family</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  value={field.value}
                  disabled={isPending}
                >
                  <FormControl>
                    <SelectTrigger className='w-full'>
                      <SelectValue placeholder='Select font' />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value='system'>System Default</SelectItem>
                    <SelectItem value='serif'>Serif</SelectItem>
                    <SelectItem value='sans-serif'>Sans Serif</SelectItem>
                    <SelectItem value='monospace'>Monospace</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Line Spacing Select */}
          <FormField
            control={form.control}
            name='lineSpacing'
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Line Spacing: {watchLineSpacing.toFixed(1)}
                </FormLabel>
                <Select
                  onValueChange={(val) => field.onChange(parseFloat(val))}
                  value={String(field.value)}
                  disabled={isPending}
                >
                  <FormControl>
                    <SelectTrigger className='w-full'>
                      <SelectValue placeholder='Select spacing' />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value='1'>Compact (1.0)</SelectItem>
                    <SelectItem value='1.5'>Normal (1.5)</SelectItem>
                    <SelectItem value='2'>Relaxed (2.0)</SelectItem>
                    <SelectItem value='2.5'>Loose (2.5)</SelectItem>
                    <SelectItem value='3'>Extra Loose (3.0)</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Daily Goal */}
          <div className='space-y-2'>
            <Label>
              Daily Goal:{' '}
              {watchDailyGoal ? `${watchDailyGoal} minutes` : 'Not set'}
            </Label>
            <Slider
              min={0}
              max={480}
              step={5}
              value={[watchDailyGoal ?? 0]}
              onValueChange={(vals) =>
                form.setValue(
                  'dailyGoalMinutes',
                  vals[0] === 0 ? null : vals[0]
                )
              }
              disabled={isPending}
            />
          </div>

          <Button type='submit' disabled={isPending}>
            {isPending ? 'Saving...' : 'Save Preferences'}
          </Button>
        </Form>
      </CardContent>
    </Card>
  );
}

function AccountTab() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Account</CardTitle>
        <CardDescription>Manage your account settings.</CardDescription>
      </CardHeader>
      <CardContent className='space-y-6'>
        <div className='space-y-2'>
          <h3 className='text-sm font-medium'>Change Password</h3>
          <p className='text-muted-foreground text-sm'>
            Update your password to keep your account secure.
          </p>
          <Button variant='outline' disabled>
            Change Password
          </Button>
        </div>
        <div className='space-y-2 border-t pt-6'>
          <h3 className='text-destructive text-sm font-medium'>
            Delete Account
          </h3>
          <p className='text-muted-foreground text-sm'>
            Permanently delete your account and all associated data. This action
            cannot be undone.
          </p>
          <Button variant='destructive' disabled>
            Delete Account
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// --- Main Component ---

export default function SettingsView() {
  return (
    <div className='mx-auto w-full max-w-2xl space-y-6'>
      <div>
        <h2 className='text-2xl font-bold tracking-tight'>Settings</h2>
        <p className='text-muted-foreground'>
          Manage your profile, preferences, and account settings.
        </p>
      </div>

      <Tabs defaultValue='profile'>
        <TabsList>
          <TabsTrigger value='profile'>Profile</TabsTrigger>
          <TabsTrigger value='preferences'>Preferences</TabsTrigger>
          <TabsTrigger value='account'>Account</TabsTrigger>
        </TabsList>

        <TabsContent value='profile'>
          <ProfileTab />
        </TabsContent>

        <TabsContent value='preferences'>
          <PreferencesTab />
        </TabsContent>

        <TabsContent value='account'>
          <AccountTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
