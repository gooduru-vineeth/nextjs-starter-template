'use client';

import { FormInput } from '@/components/forms/form-input';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { useAuthStore } from '@/store/auth-store';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import * as z from 'zod';

const loginSchema = z.object({
  email: z.string().email({ message: 'Enter a valid email address' }),
  password: z.string().min(1, { message: 'Password is required' })
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginForm() {
  const router = useRouter();
  const { setUser } = useAuthStore();
  const [isPending, startTransition] = useTransition();

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: ''
    }
  });

  const onSubmit = async (data: LoginFormValues) => {
    startTransition(async () => {
      try {
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });

        if (!response.ok) {
          const error = await response.json();
          toast.error(error.error || 'Login failed');
          return;
        }

        const { user } = await response.json();
        setUser(user);
        toast.success('Signed in successfully!');
        router.push('/dashboard/overview');
      } catch {
        toast.error('Something went wrong');
      }
    });
  };

  return (
    <Form
      form={form}
      onSubmit={form.handleSubmit(onSubmit)}
      className='w-full space-y-4'
    >
      <FormInput
        control={form.control}
        name='email'
        label='Email'
        type='email'
        placeholder='Enter your email'
        disabled={isPending}
        required
      />
      <FormInput
        control={form.control}
        name='password'
        label='Password'
        type='password'
        placeholder='Enter your password'
        disabled={isPending}
        required
      />
      <Button disabled={isPending} className='w-full' type='submit'>
        {isPending ? 'Signing in...' : 'Sign In'}
      </Button>
    </Form>
  );
}
