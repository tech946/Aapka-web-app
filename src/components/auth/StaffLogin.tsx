'use client';

import Link from 'next/link';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, Globe, Lock, Mail } from 'lucide-react';
import { CMS_LOGIN } from '@/lib/access';
import { useStaffLogin } from './use-staff-login';
import '@/app/(auth)/auth/login/crm-login.css';

function InlineError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p className='crm-login-inline-error' role='alert'>
      <AlertCircle size={15} aria-hidden />
      <span>{message}</span>
    </p>
  );
}

function StepBar({ filled }: { filled: 1 | 2 }) {
  return (
    <div className='crm-login-steps' aria-label={`Step ${filled} of 2`}>
      <span className='crm-login-step is-filled' />
      <span className={`crm-login-step${filled === 2 ? ' is-filled' : ''}`} />
    </div>
  );
}

export function StaffLogin() {
  const login = useStaffLogin(
    'dashboard',
    'This account doesn’t have dashboard access. Blog and SEO team members sign in at the CMS login.'
  );
  const { step, email, password, showPassword, emailError, passwordError, resetNotice, isBusy } = login;

  return (
    <div className='crm-login-page'>
      <main className='crm-login-card'>
        <div className='crm-login-art'>
          <img src='/images/login-illustration.webp' alt='' width={1386} height={1136} />
        </div>

        <h1 className='crm-login-title'>Login to Aapka Tourism</h1>
        <p className='crm-login-subtitle'>Manage packages, bookings, enquiries and partners — all in one place.</p>
        <StepBar filled={step === 'password' ? 2 : 1} />

        {step === 'email' ? (
          <form onSubmit={login.handleEmailSubmit} className='crm-login-form' noValidate>
            <div className={`crm-login-field${emailError ? ' has-error' : ''}`}>
              <Mail size={18} className='crm-login-field-icon' aria-hidden />
              <input
                ref={login.emailRef}
                type='email'
                value={email}
                onChange={(e) => login.updateEmail(e.target.value)}
                placeholder='Email address'
                autoComplete='email'
                aria-label='Email address'
                aria-invalid={!!emailError}
                disabled={isBusy}
              />
            </div>
            <InlineError message={emailError} />

            <button type='submit' className='crm-login-primary' disabled={isBusy}>
              {login.isCheckingEmail ? 'Checking…' : 'Continue'}
            </button>
          </form>
        ) : (
          <form onSubmit={login.handleSubmit} className='crm-login-form crm-login-form-enter' noValidate>
            <div className='crm-login-email-chip'>
              <Mail size={16} aria-hidden />
              <span className='crm-login-email-chip-text'>{email}</span>
              <button type='button' onClick={login.handleChangeEmail} disabled={isBusy}>
                <ArrowLeft size={14} aria-hidden />
                Change
              </button>
            </div>

            <div className={`crm-login-field${passwordError ? ' has-error' : ''}`}>
              <Lock size={18} className='crm-login-field-icon' aria-hidden />
              <input
                ref={login.passwordRef}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => login.updatePassword(e.target.value)}
                placeholder='Password'
                autoComplete='current-password'
                aria-label='Password'
                aria-invalid={!!passwordError}
                disabled={isBusy}
              />
              <button
                type='button'
                className='crm-login-eye'
                onClick={login.toggleShowPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <InlineError message={passwordError} />

            <button type='submit' className='crm-login-primary' disabled={isBusy}>
              {login.isLoading ? 'Logging in…' : 'Login'}
            </button>
          </form>
        )}

        {resetNotice && (
          <p className='crm-login-notice' role='status'>
            <CheckCircle2 size={15} aria-hidden />
            <span>{resetNotice}</span>
          </p>
        )}

        <div className='crm-login-divider'>
          <span>or</span>
        </div>

        <Link href='/' className='crm-login-social'>
          <Globe size={18} aria-hidden />
          Back to the website
        </Link>

        <p className='crm-login-footer'>
          Forgot your password?{' '}
          <button type='button' onClick={login.handleUpdatePassword} disabled={isBusy}>
            {login.isSendingReset ? 'Sending link…' : 'Update password'}
          </button>
        </p>

        <p className='crm-login-footer'>
          Blog or SEO team? <a href={CMS_LOGIN}>Go to the CMS login</a>
        </p>
      </main>
    </div>
  );
}
