'use client';

import { AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useStaffLogin } from '@/components/auth/use-staff-login';
import './cms-login.css';

function FieldError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p className='cms-login__error' role='alert'>
      <AlertCircle size={15} aria-hidden />
      <span>{message}</span>
    </p>
  );
}

export function CmsLoginScreen() {
  const login = useStaffLogin('cms', 'This account doesn’t have CMS access. Please contact your admin.');
  const { email, password, showPassword, emailError, passwordError, resetNotice, isBusy } = login;

  return (
    <div className='desert-ember cms-login'>
      <aside className='cms-login__showcase'>
        <img src='/images/stock/story-dhow.jpg' alt='' className='cms-login__photo' />
        <figure className='cms-login__quote'>
          <blockquote>
            <p>“The world is a book, and those who do not travel read only one page.”</p>
          </blockquote>
          <figcaption>Saint Augustine</figcaption>
        </figure>
      </aside>

      <main className='cms-login__panel'>
        <div className='cms-login__form-wrap'>
          <img
            src='/aapka-tourism-logo-light.png'
            alt='Aapka Tourism'
            width={404}
            height={322}
            className='cms-login__logo'
          />
          <h1 className='cms-login__title'>Log in to the CMS</h1>
          <p className='cms-login__subtitle'>Use your Aapka Tourism team account.</p>

          <form onSubmit={login.handleSignIn} className='cms-login__form' noValidate>
            <div className={`cms-login__field${emailError ? ' has-error' : ''}`}>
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
            <FieldError message={emailError} />

            <div className={`cms-login__field${passwordError ? ' has-error' : ''}`}>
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
                className='cms-login__eye'
                onClick={login.toggleShowPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <FieldError message={passwordError} />

            <button
              type='button'
              className='cms-login__forgot'
              onClick={login.handleUpdatePassword}
              disabled={isBusy}
            >
              {login.isSendingReset ? 'Sending link…' : 'Forgot your password?'}
            </button>

            {resetNotice && (
              <p className='cms-login__notice' role='status'>
                <CheckCircle2 size={15} aria-hidden />
                <span>{resetNotice}</span>
              </p>
            )}

            <button type='submit' className='cms-login__primary' disabled={isBusy}>
              {login.isLoading ? 'Signing in…' : 'Continue'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
