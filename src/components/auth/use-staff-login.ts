'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { createBrowserSupabaseClient } from '@/lib/supabase-browser';
import { AREA_HOME, cmsInternalPath, cmsPublicHref, type AccessArea } from '@/lib/access';
import { useUserStore } from '@/store/user-store';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type LoginStep = 'email' | 'password';

export function useStaffLogin(area: AccessArea, noAccessMessage: string) {
  const router = useRouter();
  const [step, setStep] = useState<LoginStep>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isCheckingEmail, setIsCheckingEmail] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSendingReset, setIsSendingReset] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const [supabase] = useState(() => createBrowserSupabaseClient());

  useEffect(() => {
    if (step === 'password') passwordRef.current?.focus();
    else emailRef.current?.focus();
  }, [step]);

  const verifyEmail = async (): Promise<boolean> => {
    const trimmed = email.trim();

    if (!trimmed) {
      setEmailError('Please enter your email address.');
      return false;
    }
    if (!EMAIL_RE.test(trimmed)) {
      setEmailError('That doesn’t look like a valid email address.');
      return false;
    }

    setIsCheckingEmail(true);
    try {
      const res = await fetch('/api/auth/check-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed, area }),
      });
      const result = await res.json();

      if (!res.ok) {
        setEmailError(result.error || 'Could not verify email. Please try again.');
        return false;
      }
      if (!result.exists) {
        setEmailError('No account found with this email. Check the address or contact your admin.');
        return false;
      }
      if (result.access === false) {
        setEmailError(noAccessMessage);
        return false;
      }
      return true;
    } catch {
      setEmailError('Could not verify email. Check your connection and try again.');
      return false;
    } finally {
      setIsCheckingEmail(false);
    }
  };

  const handleEmailSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setEmailError(null);
    setResetNotice(null);

    if (await verifyEmail()) {
      setEmail(email.trim());
      setStep('password');
    }
  };

  const handleChangeEmail = () => {
    setStep('email');
    setPassword('');
    setPasswordError(null);
    setResetNotice(null);
  };

  const submitLogin = async (emailValue: string, wrongCredentials: string) => {
    setIsLoading(true);

    try {
      const requested = new URLSearchParams(window.location.search).get('redirect');
      const redirectTo = requested ? cmsInternalPath(requested) : AREA_HOME[area];

      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailValue, password, redirectTo, area }),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || 'Login failed');
      }

      useUserStore.getState().clearUser();

      toast.success('Logged in successfully!');
      router.refresh();
      router.push(cmsPublicHref(result.redirectTo));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Login failed.';
      setPasswordError(/invalid login credentials/i.test(message) ? wrongCredentials : message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPasswordError(null);
    setResetNotice(null);

    if (!password) {
      setPasswordError('Please enter your password.');
      return;
    }

    await submitLogin(email, 'Incorrect password. Please try again.');
  };

  const handleSignIn = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setEmailError(null);
    setPasswordError(null);
    setResetNotice(null);

    const trimmed = email.trim();
    if (!trimmed) {
      setEmailError('Please enter your email address.');
      return;
    }
    if (!EMAIL_RE.test(trimmed)) {
      setEmailError('That doesn’t look like a valid email address.');
      return;
    }
    if (!password) {
      setPasswordError('Please enter your password.');
      return;
    }

    setEmail(trimmed);
    await submitLogin(trimmed, 'Incorrect email or password. Please try again.');
  };

  const handleUpdatePassword = async () => {
    setResetNotice(null);

    if (step === 'email') {
      setEmailError(null);
      if (!(await verifyEmail())) return;
    }

    const target = email.trim();
    setIsSendingReset(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(target, {
        redirectTo: `${window.location.origin}/auth/updatepassword`,
      });

      if (error) {
        const message = error.message || 'Could not send the link. Please try again.';
        if (step === 'email') setEmailError(message);
        else setPasswordError(message);
        return;
      }

      setPasswordError(null);
      setResetNotice(`We’ve emailed a password update link to ${target}.`);
    } catch {
      const message = 'Could not send the link. Check your connection and try again.';
      if (step === 'email') setEmailError(message);
      else setPasswordError(message);
    } finally {
      setIsSendingReset(false);
    }
  };

  const updateEmail = (value: string) => {
    setEmail(value);
    if (emailError) setEmailError(null);
  };

  const updatePassword = (value: string) => {
    setPassword(value);
    if (passwordError) setPasswordError(null);
  };

  return {
    step,
    email,
    password,
    showPassword,
    toggleShowPassword: () => setShowPassword((v) => !v),
    updateEmail,
    updatePassword,
    emailError,
    passwordError,
    resetNotice,
    isCheckingEmail,
    isLoading,
    isSendingReset,
    isBusy: isCheckingEmail || isLoading || isSendingReset,
    emailRef,
    passwordRef,
    handleEmailSubmit,
    handleChangeEmail,
    handleSubmit,
    handleSignIn,
    handleUpdatePassword,
  };
}
