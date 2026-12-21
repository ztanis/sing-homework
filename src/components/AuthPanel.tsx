import { useState, type FormEvent } from 'react';
import { useAuth } from '../auth/AuthContext';
import { formatSupabaseError } from '../lib/errors';
import { useI18n } from '../i18n';

export function AuthPanel() {
  const { t } = useI18n();
  const { configured, loading, user, signIn, signUp, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (!configured) {
    return (
      <span className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1">
        {t('auth.notConfigured')}
      </span>
    );
  }

  if (loading) {
    return <span className="text-sm text-gray-500">{t('auth.loading')}</span>;
  }

  if (user) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-gray-700 max-w-[12rem] truncate" title={user.email ?? undefined}>
          {user.email}
        </span>
        <button
          type="button"
          onClick={() => void signOut()}
          className="px-3 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300 text-sm"
        >
          {t('auth.signOut')}
        </button>
      </div>
    );
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      if (mode === 'signin') {
        await signIn(email.trim(), password);
        setOpen(false);
      } else {
        const result = await signUp(email.trim(), password);
        if (result.needsEmailConfirmation) {
          setInfo(t('auth.checkEmail'));
        } else {
          setOpen(false);
        }
      }
    } catch (err) {
      setError(formatSupabaseError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setError(null);
          setInfo(null);
        }}
        className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
      >
        {t('auth.signIn')}
      </button>

      {open && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-full overflow-y-auto space-y-4">
            <h3 className="text-lg font-semibold">
              {mode === 'signin' ? t('auth.signInTitle') : t('auth.signUpTitle')}
            </h3>

            <form className="space-y-4" onSubmit={onSubmit}>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('auth.email')}</label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 border rounded"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('auth.password')}</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 border rounded"
                />
              </div>

              {error && <p className="text-sm text-red-600">{error}</p>}
              {info && <p className="text-sm text-green-700">{info}</p>}

              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded"
                  disabled={busy}
                >
                  {t('modal.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-60"
                >
                  {busy
                    ? t('auth.working')
                    : mode === 'signin'
                      ? t('auth.signIn')
                      : t('auth.signUp')}
                </button>
              </div>
            </form>

            <button
              type="button"
              className="text-sm text-indigo-700 hover:underline"
              onClick={() => {
                setMode(mode === 'signin' ? 'signup' : 'signin');
                setError(null);
                setInfo(null);
              }}
            >
              {mode === 'signin' ? t('auth.needAccount') : t('auth.haveAccount')}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
