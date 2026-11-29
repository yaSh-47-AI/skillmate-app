import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { SocialLogin } from '@capgo/capacitor-social-login';
import { useAuth } from '../context/AuthContext.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Input } from '../components/ui/Input.jsx';
import { Button } from '../components/ui/Button.jsx';

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function AuthPage() {
  const { login, signup, googleLogin } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [errorToast, setErrorToast] = useState('');

  const isSignup = mode === 'signup';
  const busy = submitting || googleLoading;

  useEffect(() => {
    if (!errorToast) return;
    const timer = setTimeout(() => setErrorToast(''), 3500);
    return () => clearTimeout(timer);
  }, [errorToast]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrorMessage('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setSubmitting(true);

    try {
      const cleanUsername = username.trim().toLowerCase();
      if (isSignup && cleanUsername && !/^[a-z0-9_]{3,24}$/.test(cleanUsername)) {
        setErrorMessage(
          'Username must be 3–24 characters using only lowercase letters, numbers, and underscores.'
        );
        setSubmitting(false);
        return;
      }

      const user = isSignup
        ? await signup({
            fullName,
            ...(cleanUsername ? { username: cleanUsername } : {}),
            email,
            password,
          })
        : await login({ email, password });

      navigate(user.onboardingCompleted ? '/' : '/onboarding', { replace: true });
    } catch (err) {
      setErrorMessage(err.message || 'Unable to sign in right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (busy) return;
    setErrorMessage('');
    setErrorToast('');
    setGoogleLoading(true);

    try {
      const res = await SocialLogin.login({
        provider: 'google',
        options: {},
      });

      const idToken = res?.result?.idToken;
      if (!idToken) {
        throw new Error('Google Sign-In did not return an ID token.');
      }

      const user = await googleLogin(idToken);
      navigate(user?.onboardingCompleted ? '/feed' : '/onboarding', { replace: true });
    } catch (err) {
      const message =
        err?.message || 'Google Sign-In failed. Please try again.';
      setErrorMessage(message);
      setErrorToast(message);
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-dvh text-[#FAFAFA] flex flex-col justify-center px-4 pt-[calc(2rem+env(safe-area-inset-top))] pb-[calc(2rem+env(safe-area-inset-bottom))]">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-[#6366F1] text-white flex items-center justify-center font-bold text-sm select-none">
            SM
          </div>
          <span className="text-base font-semibold tracking-tight text-[#FAFAFA]">
            SkillMate
          </span>
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight text-[#FAFAFA]">
            {isSignup ? 'Join the peer studio.' : 'Welcome back.'}
          </h1>
          <p className="text-sm text-[#A1A1AA] leading-relaxed">
            {isSignup
              ? 'Trade what you know for what you want to learn, join topic circles, and message peers in real time.'
              : 'Sign in to check your skill-swap matches, active circles, and direct messages.'}
          </p>
        </div>

        <Card className="p-5">
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[#09090B] border border-white/[0.08] mb-6"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!isSignup}
              onClick={() => switchMode('login')}
              className={`min-h-[40px] rounded-full text-xs font-semibold transition duration-150 active:scale-[0.98] cursor-pointer ${
                !isSignup
                  ? 'bg-[#6366F1] text-white'
                  : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isSignup}
              onClick={() => switchMode('signup')}
              className={`min-h-[40px] rounded-full text-xs font-semibold transition duration-150 active:scale-[0.98] cursor-pointer ${
                isSignup
                  ? 'bg-[#6366F1] text-white'
                  : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              Create account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && (
              <>
                <Input
                  id="fullName"
                  name="fullName"
                  type="text"
                  label="Full name"
                  placeholder="Maya Lin"
                  autoComplete="name"
                  enterKeyHint="next"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
                <Input
                  id="username"
                  name="username"
                  type="text"
                  label="Username"
                  hint="3–24 chars: lowercase letters, numbers, underscores"
                  placeholder="maya_lin"
                  autoComplete="off"
                  spellCheck={false}
                  enterKeyHint="next"
                  required
                  minLength={3}
                  maxLength={24}
                  value={username}
                  onChange={(e) =>
                    setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))
                  }
                />
              </>
            )}

            <Input
              id="email"
              name="email"
              type="email"
              label="Email address"
              placeholder="maya@university.edu"
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <Input
              id={isSignup ? 'new-password' : 'current-password'}
              name="password"
              type="password"
              label="Password"
              hint={isSignup ? 'Minimum 8 characters' : undefined}
              placeholder="••••••••"
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              enterKeyHint="done"
              required
              minLength={isSignup ? 8 : 1}
              showPasswordToggle
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl bg-[#F87171]/10 border border-[#F87171]/25 px-3.5 py-2.5 text-xs text-[#F87171]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              disabled={busy}
              className="w-full mt-2"
            >
              <span>{isSignup ? 'Create account' : 'Sign in'}</span>
              {!submitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </Button>
          </form>

          <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/[0.08]" />
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#71717A]">
              or
            </span>
            <div className="h-px flex-1 bg-white/[0.08]" />
          </div>

          <Button
            type="button"
            variant="secondary"
            size="lg"
            loading={googleLoading}
            disabled={busy}
            onClick={handleGoogleSignIn}
            className="w-full"
          >
            {!googleLoading && <GoogleIcon />}
            <span>Continue with Google</span>
          </Button>
        </Card>
      </div>

      {errorToast && (
        <div
          role="status"
          aria-live="assertive"
          className="fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom))] inset-x-4 mx-auto max-w-md z-50 flex items-center gap-2 rounded-xl bg-[#18181B] border border-[#F87171]/40 px-4 py-3 text-xs font-medium text-[#F87171] shadow-2xl"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorToast}</span>
        </div>
      )}
    </div>
  );
}
