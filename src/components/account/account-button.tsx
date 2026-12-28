import { useEffect, useState, type SubmitEvent } from 'react';
import { FaUser } from 'react-icons/fa';

import { cn } from '@/helpers/styles';

import {
  Modal,
  ModalDescription,
  ModalHeader,
  ModalTitle,
} from '@/components/modal';
import { OPEN_ACCOUNT_EVENT } from '@/constants/events';
import { useT } from '@/contexts/locale';
import { useSnackbar } from '@/contexts/snackbar';
import { useAuthStore } from '@/stores/auth';
import { useCloudMixesStore } from '@/stores/cloud-mixes';

import styles from './account-button.module.css';

type Mode = 'login' | 'register';

export function AccountButton() {
  const { t, translate } = useT();
  const showSnackbar = useSnackbar();

  const user = useAuthStore(state => state.user);
  const status = useAuthStore(state => state.status);
  const error = useAuthStore(state => state.error);
  const refresh = useAuthStore(state => state.refresh);
  const login = useAuthStore(state => state.login);
  const register = useAuthStore(state => state.register);
  const logout = useAuthStore(state => state.logout);
  const clearError = useAuthStore(state => state.clearError);

  const [show, setShow] = useState(false);
  const [mode, setMode] = useState<Mode>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (status === 'idle') void refresh();
  }, [refresh, status]);

  // Keep cloud mix names available outside the presets dialog so the hero
  // caption can show a saved custom scheme name as soon as it is loaded.
  useEffect(() => {
    if (user) void useCloudMixesStore.getState().load(user.id);
  }, [user]);

  useEffect(() => {
    const openAccount = () => setShow(true);
    window.addEventListener(OPEN_ACCOUNT_EVENT, openAccount);
    return () => window.removeEventListener(OPEN_ACCOUNT_EVENT, openAccount);
  }, []);

  useEffect(() => {
    if (!show) {
      setPassword('');
      clearError();
    }
  }, [clearError, show]);

  const close = () => setShow(false);

  const switchMode = () => {
    setMode(current => (current === 'login' ? 'register' : 'login'));
    clearError();
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    try {
      const nextUser =
        mode === 'login'
          ? await login(username, password)
          : await register(username, password);
      showSnackbar(t('account.loggedInAs', { username: nextUser.username }));
      setUsername('');
      setPassword('');
      setShow(false);
    } catch {
      // The store exposes the server error code; the form renders it below.
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    useCloudMixesStore.getState().clear();
    showSnackbar(t('account.loggedOut'));
    setShow(false);
  };

  const errorText = error ? translate(`errors.${error}`) : null;
  const busy = submitting || status === 'loading';
  const triggerLabel = user ? t('account.accountAria') : t('account.login');
  // Split "Signed in as {username}" so the username alone can be amber.
  const [signedInBefore, signedInAfter = ''] = user
    ? t('account.loggedInAs', { username: '\u0000' }).split('\u0000')
    : ['', ''];

  return (
    <>
      <button
        aria-label={triggerLabel}
        className={styles.trigger}
        title={
          user ? `${t('account.accountAria')}: ${user.username}` : triggerLabel
        }
        type="button"
        onClick={() => setShow(true)}
      >
        <FaUser aria-hidden="true" />
        {user && <span aria-hidden="true" className={styles.dot} />}
      </button>

      <Modal show={show} onClose={close}>
        {user ? (
          <>
            <ModalHeader>
              <div>
                <ModalTitle>{t('account.accountAria')}</ModalTitle>
                <ModalDescription>
                  {signedInBefore}
                  <span className={styles.userName}>{user.username}</span>
                  {signedInAfter}
                </ModalDescription>
              </div>
            </ModalHeader>
            <div className={styles.panel}>
              <p className={styles.hint}>{t('cloud.loginToSave')}</p>
              <button
                className={cn(styles.secondary, styles.logout)}
                type="button"
                onClick={handleLogout}
              >
                {t('account.logout')}
              </button>
            </div>
          </>
        ) : (
          <>
            <ModalHeader>
              <div>
                <ModalTitle>
                  {mode === 'login'
                    ? t('account.loginTitle')
                    : t('account.registerTitle')}
                </ModalTitle>
                <ModalDescription>
                  {mode === 'login'
                    ? t('account.loginDescription')
                    : t('account.registerDescription')}
                </ModalDescription>
              </div>
            </ModalHeader>

            <form className={styles.form} onSubmit={handleSubmit}>
              <label className={styles.field}>
                <span>{t('account.username')}</span>
                <input
                  autoComplete="username"
                  className={styles.input}
                  disabled={busy}
                  maxLength={32}
                  minLength={3}
                  name="username"
                  placeholder={t('account.usernamePlaceholder')}
                  required
                  type="text"
                  value={username}
                  onChange={event => {
                    setUsername(event.target.value);
                    if (error) clearError();
                  }}
                />
              </label>

              <label className={styles.field}>
                <span>{t('account.password')}</span>
                <input
                  autoComplete={
                    mode === 'login' ? 'current-password' : 'new-password'
                  }
                  className={styles.input}
                  disabled={busy}
                  maxLength={72}
                  minLength={8}
                  name="password"
                  placeholder={t('account.passwordPlaceholder')}
                  required
                  type="password"
                  value={password}
                  onChange={event => {
                    setPassword(event.target.value);
                    if (error) clearError();
                  }}
                />
              </label>

              <p className={styles.hint}>
                {mode === 'register'
                  ? t('account.passwordHint')
                  : t('account.optionalHint')}
              </p>

              {errorText && (
                <p className={styles.error} role="alert">
                  {errorText}
                </p>
              )}

              <button className={styles.primary} disabled={busy} type="submit">
                {busy
                  ? t('account.submitting')
                  : mode === 'login'
                    ? t('account.login')
                    : t('account.register')}
              </button>
            </form>

            <div className={styles.switchRow}>
              <span>
                {mode === 'login'
                  ? t('account.noAccount')
                  : t('account.haveAccount')}
              </span>
              <button
                className={styles.linkButton}
                type="button"
                onClick={switchMode}
              >
                {mode === 'login'
                  ? t('account.switchToRegister')
                  : t('account.switchToLogin')}
              </button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}
