import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { LogIn, UserPlus, AlertCircle, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { renderGoogleSignInButton } from '../../lib/googleAuth';

type FieldName = 'prn' | 'password' | 'confirmPassword';
type FieldErrors = Partial<Record<FieldName, string>>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PRN_REGEX = /^[a-zA-Z0-9_.-]+$/;

function validateIdentifier(value: string, { live = false } = {}): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) {
    return live ? undefined : 'Please enter your PRN, Roll Number, or email address.';
  }
  if (trimmed.length > 100) {
    return 'PRN or email must not exceed 100 characters.';
  }
  if (trimmed.includes('@')) {
    if (!EMAIL_REGEX.test(trimmed)) {
      return 'Please enter a valid email address.';
    }
    return undefined;
  }
  if (/\s/.test(trimmed)) {
    return 'PRN / Roll Number cannot contain spaces.';
  }
  if (!PRN_REGEX.test(trimmed)) {
    return 'PRN / Roll Number can only contain letters, numbers, dots (.), hyphens (-), or underscores (_).';
  }
  if (trimmed.length < 2) {
    return 'PRN / Roll Number must be at least 2 characters.';
  }
  return undefined;
}

function validatePassword(value: string, { live = false } = {}): string | undefined {
  if (!value) {
    return live ? undefined : 'Please enter your password.';
  }
  if (value.trim().length === 0) {
    return 'Password cannot be only spaces.';
  }
  if (value.length < 6) {
    return 'Password must be at least 6 characters long.';
  }
  if (value.length > 128) {
    return 'Password must not exceed 128 characters.';
  }
  return undefined;
}

function validateConfirmPassword(
  value: string,
  passwordValue: string,
  mode: 'signin' | 'signup',
  { live = false } = {}
): string | undefined {
  if (mode !== 'signup') {
    return undefined;
  }
  if (!value) {
    return live ? undefined : 'Please confirm your password.';
  }
  if (value !== passwordValue) {
    return 'Passwords do not match.';
  }
  return undefined;
}

export const LoginScreen: React.FC = () => {
  const {
    signInWithPrn,
    signUpWithPrn,
    signInWithGoogle,
    signInWithGoogleCredential,
    error,
    clearError,
  } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [prn, setPrn] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const [localError, setLocalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [gisReady, setGisReady] = useState(false);
  const googleBtnContainerRef = useRef<HTMLDivElement>(null);
  const prnInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const confirmPasswordInputRef = useRef<HTMLInputElement>(null);

  // Check URL query parameters for callback error messages
  useEffect(() => {
    const errorParam = searchParams.get('error');
    if (errorParam) {
      setLocalError(decodeURIComponent(errorParam));
    }
  }, [searchParams]);

  // Attempt to render the official Google Identity Services button
  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval> | null = null;
    let attempts = 0;

    const tryRender = () => {
      attempts++;
      if (googleBtnContainerRef.current) {
        const rendered = renderGoogleSignInButton(
          googleBtnContainerRef.current,
          async (credential) => {
            clearError();
            setLocalError(null);
            setGoogleLoading(true);
            try {
              await signInWithGoogleCredential(credential);
              navigate('/');
            } catch (err: unknown) {
              setLocalError(err instanceof Error ? err.message : 'Google sign-in failed.');
            } finally {
              setGoogleLoading(false);
            }
          }
        );
        if (rendered) {
          setGisReady(true);
          if (intervalId) {
            clearInterval(intervalId);
            intervalId = null;
          }
        }
      }
      if (attempts > 20 && intervalId) {
        clearInterval(intervalId);
      }
    };

    tryRender();
    if (typeof window !== 'undefined' && !window.google?.accounts?.id) {
      intervalId = setInterval(tryRender, 300);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [clearError, navigate, signInWithGoogleCredential]);

  const getValidationErrors = (
    nextPrn = prn,
    nextPassword = password,
    nextConfirmPassword = confirmPassword,
    nextMode = mode
  ): FieldErrors => {
    const nextErrors: FieldErrors = {};
    const prnError = validateIdentifier(nextPrn);
    const passwordError = validatePassword(nextPassword);
    const confirmError = validateConfirmPassword(nextConfirmPassword, nextPassword, nextMode);
    if (prnError) nextErrors.prn = prnError;
    if (passwordError) nextErrors.password = passwordError;
    if (confirmError) nextErrors.confirmPassword = confirmError;
    return nextErrors;
  };

  const handleFieldBlur = (field: FieldName) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const allErrors = getValidationErrors();
    setFieldErrors((prev) => ({
      ...prev,
      [field]: allErrors[field],
    }));
  };

  const handleModeChange = (nextMode: 'signin' | 'signup') => {
    setMode(nextMode);
    clearError();
    setLocalError(null);
    setFieldErrors({});
    setTouched({});
    if (nextMode === 'signin') {
      setConfirmPassword('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setLocalError(null);

    const validationErrors = getValidationErrors();
    setTouched({
      prn: true,
      password: true,
      ...(mode === 'signup' ? { confirmPassword: true } : {}),
    });
    setFieldErrors(validationErrors);

    if (validationErrors.prn) {
      setLocalError(validationErrors.prn);
      prnInputRef.current?.focus();
      return;
    }
    if (validationErrors.password) {
      setLocalError(validationErrors.password);
      passwordInputRef.current?.focus();
      return;
    }
    if (validationErrors.confirmPassword) {
      setLocalError(validationErrors.confirmPassword);
      confirmPasswordInputRef.current?.focus();
      return;
    }

    const trimmedPrn = prn.trim();

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await signInWithPrn(trimmedPrn, password);
      } else {
        await signUpWithPrn(trimmedPrn, password);
      }
      navigate('/');
    } catch (err: unknown) {
      setLocalError(
        err instanceof Error ? err.message : 'Authentication failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    clearError();
    setLocalError(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
      // On web OAuth flow, supabase may redirect immediately
    } catch (err: unknown) {
      setLocalError(err instanceof Error ? err.message : 'Google sign-in initiation failed.');
      setGoogleLoading(false);
    }
  };

  const displayedError = localError || error;

  return (
    <div className="min-h-[82vh] flex items-center justify-center py-6 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-5 sm:space-y-6 bg-white dark:bg-[#221810] p-6 sm:p-8 rounded-2xl sm:rounded-3xl shadow-xl border border-slate-200 dark:border-[#443224] transition-colors">
        {/* Header Branding */}
        <div className="text-center space-y-1 sm:space-y-1.5">
          <div className="inline-flex p-3 rounded-2xl bg-peach-50 dark:bg-[#332014] text-peach-600 dark:text-peach-400 mb-2 border border-peach-200 dark:border-[#523321]">
            <LogIn className="w-7 h-7 sm:w-8 sm:h-8" />
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-[#fde8d7] tracking-tight">
            {t('institute_name')}
          </h2>
          <p className="text-xs sm:text-sm text-peach-600 dark:text-peach-400 font-medium">
            {t('course_name')}
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-[#2c2016] text-xs font-semibold border border-slate-200/50 dark:border-[#443224]">
          <button
            type="button"
            onClick={() => handleModeChange('signin')}
            className={`py-2 rounded-lg transition-all cursor-pointer ${
              mode === 'signin'
                ? 'bg-white dark:bg-[#19120c] text-peach-700 dark:text-[#fde8d7] shadow-xs'
                : 'text-slate-600 dark:text-[#a8876e] hover:text-slate-900 dark:hover:text-[#fde8d7]'
            }`}
          >
            {t('btn_sign_in')}
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('signup')}
            className={`py-2 rounded-lg transition-all cursor-pointer ${
              mode === 'signup'
                ? 'bg-white dark:bg-[#19120c] text-peach-700 dark:text-[#fde8d7] shadow-xs'
                : 'text-slate-600 dark:text-[#a8876e] hover:text-slate-900 dark:hover:text-[#fde8d7]'
            }`}
          >
            {t('create_account')}
          </button>
        </div>

        {/* Error Notification */}
        {displayedError && (
          <div role="alert" className="p-3 rounded-xl bg-red-50 dark:bg-[#3d171b] border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
            <div className="flex-1 leading-relaxed">{displayedError}</div>
          </div>
        )}

        {/* Credentials Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-3.5 sm:space-y-4">
          <div>
            <label htmlFor="login-prn" className="block text-xs font-semibold text-slate-700 dark:text-[#d9b89f] mb-1">
              {t('input_prn')}
            </label>
            <div className="relative">
              <input
                ref={prnInputRef}
                id="login-prn"
                type="text"
                autoComplete="username"
                value={prn}
                onChange={(e) => {
                  const nextValue = e.target.value;
                  setPrn(nextValue);
                  if (localError) setLocalError(null);
                  setFieldErrors((prev) => ({
                    ...prev,
                    prn: validateIdentifier(nextValue, { live: !touched.prn }),
                  }));
                }}
                onBlur={() => handleFieldBlur('prn')}
                placeholder="e.g. 20260101 or student@gmail.com"
                maxLength={100}
                aria-invalid={Boolean(fieldErrors.prn)}
                aria-describedby={fieldErrors.prn ? 'login-prn-error' : undefined}
                className={`w-full px-3.5 py-2.5 rounded-xl border bg-white dark:bg-[#19120c] text-slate-900 dark:text-[#fde8d7] text-sm placeholder-slate-400 dark:placeholder-[#a8876e] focus:outline-none focus:ring-2 transition-colors ${
                  fieldErrors.prn
                    ? 'border-red-500 dark:border-red-500 focus:border-red-500 focus:ring-red-500'
                    : 'border-slate-300 dark:border-[#443224] focus:ring-peach-500'
                }`}
              />
            </div>
            {fieldErrors.prn && (
              <p id="login-prn-error" className="mt-1 text-xs text-red-600 dark:text-red-400">
                {fieldErrors.prn}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 dark:text-[#d9b89f] mb-1">
              {t('input_password')}
            </label>
            <div className="relative">
              <input
                ref={passwordInputRef}
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => {
                  const nextValue = e.target.value;
                  setPassword(nextValue);
                  if (localError) setLocalError(null);
                  setFieldErrors((prev) => ({
                    ...prev,
                    password: validatePassword(nextValue, { live: !touched.password }),
                    ...(mode === 'signup' && (confirmPassword.length > 0 || touched.confirmPassword || prev.confirmPassword)
                      ? { confirmPassword: validateConfirmPassword(confirmPassword, nextValue, mode, { live: !touched.confirmPassword }) }
                      : {}),
                  }));
                }}
                onBlur={() => handleFieldBlur('password')}
                placeholder="••••••••"
                minLength={6}
                maxLength={128}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                className={`w-full pl-3.5 pr-10 py-2.5 rounded-xl border bg-white dark:bg-[#19120c] text-slate-900 dark:text-[#fde8d7] text-sm placeholder-slate-400 dark:placeholder-[#a8876e] focus:outline-none focus:ring-2 transition-colors ${
                  fieldErrors.password
                    ? 'border-red-500 dark:border-red-500 focus:border-red-500 focus:ring-red-500'
                    : 'border-slate-300 dark:border-[#443224] focus:ring-peach-500'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-slate-600 dark:text-[#a8876e] dark:hover:text-[#fde8d7] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {fieldErrors.password && (
              <p id="login-password-error" className="mt-1 text-xs text-red-600 dark:text-red-400">
                {fieldErrors.password}
              </p>
            )}
          </div>

          {mode === 'signup' && (
            <div>
              <label htmlFor="login-confirm-password" className="block text-xs font-semibold text-slate-700 dark:text-[#d9b89f] mb-1">
                Confirm Password
              </label>
              <div className="relative">
                <input
                  ref={confirmPasswordInputRef}
                  id="login-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    const nextValue = e.target.value;
                    setConfirmPassword(nextValue);
                    if (localError) setLocalError(null);
                    setFieldErrors((prev) => ({
                      ...prev,
                      confirmPassword: validateConfirmPassword(nextValue, password, mode, { live: !touched.confirmPassword }),
                    }));
                  }}
                  onBlur={() => handleFieldBlur('confirmPassword')}
                  placeholder="••••••••"
                  minLength={6}
                  maxLength={128}
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  aria-describedby={fieldErrors.confirmPassword ? 'login-confirm-password-error' : undefined}
                  className={`w-full pl-3.5 pr-10 py-2.5 rounded-xl border bg-white dark:bg-[#19120c] text-slate-900 dark:text-[#fde8d7] text-sm placeholder-slate-400 dark:placeholder-[#a8876e] focus:outline-none focus:ring-2 transition-colors ${
                    fieldErrors.confirmPassword
                      ? 'border-red-500 dark:border-red-500 focus:border-red-500 focus:ring-red-500'
                      : 'border-slate-300 dark:border-[#443224] focus:ring-peach-500'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-slate-600 dark:text-[#a8876e] dark:hover:text-[#fde8d7] cursor-pointer"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p id="login-confirm-password-error" className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-xl bg-peach-600 hover:bg-peach-700 disabled:bg-peach-400 text-white font-semibold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
          >
            {submitting ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : mode === 'signin' ? (
              <>
                <LogIn className="w-4 h-4" />
                <span>{t('btn_sign_in')}</span>
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                <span>Set Password & Sign In</span>
              </>
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="relative my-4 sm:my-5">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200 dark:border-[#38281d]" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white dark:bg-[#221810] px-3 text-slate-400 dark:text-[#a8876e] font-medium">Or continue with</span>
          </div>
        </div>

        {/* Google Sign-In Container */}
        <div className="space-y-3">
          <div
            ref={googleBtnContainerRef}
            className={gisReady ? 'flex justify-center w-full min-h-[40px] [&>div]:w-full' : 'hidden'}
          />

          {!gisReady && (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={googleLoading}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-300 dark:border-[#443224] bg-white dark:bg-[#2c2016] hover:bg-slate-50 dark:hover:bg-[#35271d] text-slate-700 dark:text-[#fde8d7] font-semibold text-sm shadow-xs transition-all flex items-center justify-center gap-3 cursor-pointer disabled:opacity-50 active:scale-98"
            >
              {googleLoading ? (
                <div className="w-5 h-5 border-2 border-peach-600 border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>{t('btn_sign_in_google')}</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Footer info & link */}
        <div className="pt-2 text-center">
          <Link
            to="/unauthorized"
            className="text-xs text-peach-600 dark:text-peach-400 hover:underline inline-flex items-center gap-1 font-medium"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Admission pending? Request Access here</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
