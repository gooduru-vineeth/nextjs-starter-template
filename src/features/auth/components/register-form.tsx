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

const registerSchema = z
  .object({
    name: z.string().min(2, { message: 'Name must be at least 2 characters' }),
    email: z.string().email({ message: 'Enter a valid email address' }),
    password: z
      .string()
      .min(8, { message: 'Password must be at least 8 characters' }),
    confirmPassword: z.string()
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword']
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterForm() {
  const router = useRouter();
  const { setUser } = useAuthStore();
  const [isPending, startTransition] = useTransition();

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: ''
    }
  });

  const onSubmit = async (data: RegisterFormValues) => {
    startTransition(async () => {
      try {
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: data.name,
            email: data.email,
            password: data.password
          })
        });

        if (!response.ok) {
          const error = await response.json();
          toast.error(error.error || 'Registration failed');
          return;
        }

        const { user } = await response.json();
        setUser(user);
        toast.success('Account created successfully!');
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
        name='name'
        label='Name'
        placeholder='Enter your name'
        disabled={isPending}
        required
      />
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
        placeholder='Create a password'
        disabled={isPending}
        required
      />
      <FormInput
        control={form.control}
        name='confirmPassword'
        label='Confirm Password'
        type='password'
        placeholder='Confirm your password'
        disabled={isPending}
        required
      />
      <Button disabled={isPending} className='w-full' type='submit'>
        {isPending ? 'Creating account...' : 'Create Account'}
      </Button>
    </Form>
  );
}
