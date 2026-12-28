import { useEffect, useMemo, useState, type SubmitEvent } from 'react';
import {
  FaCheck,
  FaPen,
  FaPlay,
  FaRegTrashAlt,
  FaSyncAlt,
  FaTimes,
} from 'react-icons/fa';

import {
  Modal,
  ModalActions,
  ModalButton,
  ModalDescription,
  ModalHeader,
  ModalTitle,
} from '@/components/modal';
import { useT } from '@/contexts/locale';
import { useSnackbar } from '@/contexts/snackbar';
import { OPEN_ACCOUNT_EVENT } from '@/constants/events';
import { getErrorCode } from '@/stores/api';
import { useAuthStore } from '@/stores/auth';
import { useCloudMixesStore, type CloudMix } from '@/stores/cloud-mixes';
import { usePresetStore } from '@/stores/preset';
import { useSoundStore } from '@/stores/sound';
import { snapshotFromSoundState } from '@/lib/mix';

import styles from './cloud-mixes.module.css';

const IMPORTED_PRESETS_KEY = 'rainzen-imported-presets';

function readImportedPresets(): Array<string> {
  try {
    const raw = localStorage.getItem(IMPORTED_PRESETS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

function saveImportedPresets(ids: Array<string>): void {
  try {
    localStorage.setItem(IMPORTED_PRESETS_KEY, JSON.stringify(ids));
  } catch {
    // Import tracking is best-effort; the import itself already succeeded.
  }
}

export function CloudMixes({ close }: { close?: () => void }) {
  const { t, translate } = useT();
  const showSnackbar = useSnackbar();

  const user = useAuthStore(state => state.user);
  const items = useCloudMixesStore(state => state.items);
  const status = useCloudMixesStore(state => state.status);
  const loadError = useCloudMixesStore(state => state.error);
  const load = useCloudMixesStore(state => state.load);
  const add = useCloudMixesStore(state => state.add);
  const rename = useCloudMixesStore(state => state.rename);
  const remove = useCloudMixesStore(state => state.remove);

  const presets = usePresetStore(state => state.presets);
  const sounds = useSoundStore(state => state.sounds);
  const noSelected = useMemo(
    () => Object.values(sounds).every(sound => !sound.isSelected),
    [sounds],
  );
  const applyMix = useSoundStore(state => state.applyMix);
  const play = useSoundStore(state => state.play);
  const locked = useSoundStore(state => state.locked);

  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [importedIds, setImportedIds] = useState<Array<string>>([]);
  const [confirmDeleteMix, setConfirmDeleteMix] = useState<CloudMix | null>(
    null,
  );

  useEffect(() => {
    setImportedIds(readImportedPresets());
  }, []);

  useEffect(() => {
    if (user) void load(user.id);
  }, [load, user]);

  const pendingImports = useMemo(
    () => presets.filter(preset => !importedIds.includes(preset.id)),
    [importedIds, presets],
  );

  const errorText = (code: string) => translate(`errors.${code}`);

  const openAccount = () => {
    window.dispatchEvent(new CustomEvent(OPEN_ACCOUNT_EVENT));
  };

  const handleSave = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || !user) return;

    const label = name.trim();
    const length = Array.from(label).length;

    if (length === 0) {
      setFormError(t('cloud.nameRequired'));
      return;
    }
    if (length > 60) {
      setFormError(t('cloud.nameTooLong'));
      return;
    }

    setBusy(true);
    setFormError(null);

    try {
      await add(label, snapshotFromSoundState(sounds));
      setName('');
      showSnackbar(t('cloud.saved'));
    } catch (error) {
      setFormError(errorText(getErrorCode(error)));
    } finally {
      setBusy(false);
    }
  };

  const handleImport = async () => {
    if (busy || pendingImports.length === 0) return;

    setBusy(true);
    setFormError(null);

    const nextImported = [...importedIds];
    let importedCount = 0;
    let failure: string | null = null;

    for (const preset of pendingImports) {
      const label =
        Array.from(preset.label.trim() || t('presets.untitled'))
          .slice(0, 60)
          .join('') || t('presets.untitled');

      try {
        await add(label, preset.snapshot);
        nextImported.push(preset.id);
        importedCount += 1;
      } catch (error) {
        failure = getErrorCode(error);
        break;
      }
    }

    if (importedCount > 0) {
      setImportedIds(nextImported);
      saveImportedPresets(nextImported);
      showSnackbar(t('cloud.imported', { count: importedCount }));
    }

    if (failure) {
      setFormError(errorText(failure));
    }

    setBusy(false);
  };

  const startRename = (mix: CloudMix) => {
    setEditingId(mix.id);
    setEditValue(mix.name);
    setFormError(null);
  };

  const commitRename = async (mix: CloudMix) => {
    const label = editValue.trim();
    const length = Array.from(label).length;

    if (length === 0) {
      showSnackbar(t('cloud.nameRequired'));
      return;
    }
    if (length > 60) {
      showSnackbar(t('cloud.nameTooLong'));
      return;
    }
    if (label === mix.name) {
      setEditingId(null);
      return;
    }

    try {
      await rename(mix.id, label);
      setEditingId(null);
      showSnackbar(t('cloud.renamed'));
    } catch (error) {
      showSnackbar(errorText(getErrorCode(error)));
    }
  };

  const handleDelete = (mix: CloudMix) => {
    setConfirmDeleteMix(mix);
  };

  const confirmDelete = async () => {
    if (!confirmDeleteMix) return;
    const mix = confirmDeleteMix;
    setConfirmDeleteMix(null);

    try {
      await remove(mix.id);
      showSnackbar(t('cloud.deleted'));
    } catch (error) {
      showSnackbar(errorText(getErrorCode(error)));
    }
  };

  const handlePlay = (mix: CloudMix) => {
    if (locked) return;
    applyMix(mix.snapshot, true);
    play();
    close?.();
  };

  return (
    <section aria-labelledby="cloud-mixes-title" className={styles.section}>
      <div className={styles.header}>
        <h3 className={styles.title} id="cloud-mixes-title">
          {t('presets.cloudSection')}
        </h3>
        {user && (
          <button
            aria-label={t('cloud.refresh')}
            className={styles.iconButton}
            disabled={status === 'loading'}
            title={t('cloud.refresh')}
            type="button"
            onClick={() => void load(user.id, true)}
          >
            <FaSyncAlt
              aria-hidden="true"
              className={status === 'loading' ? styles.spinning : undefined}
            />
          </button>
        )}
      </div>

      {!user ? (
        <div className={styles.loginPrompt}>
          <p>{t('cloud.loginToSave')}</p>
          <button
            className={styles.secondaryButton}
            type="button"
            onClick={openAccount}
          >
            {t('cloud.loginCta')}
          </button>
        </div>
      ) : (
        <>
          <form className={styles.saveForm} onSubmit={handleSave}>
            <input
              aria-label={t('presets.namePlaceholder')}
              disabled={busy}
              id="cloud-mix-name"
              maxLength={60}
              name="mixName"
              placeholder={t('presets.namePlaceholder')}
              type="text"
              value={name}
              onChange={event => {
                setName(event.target.value);
                if (formError) setFormError(null);
              }}
            />
            <button
              className={styles.primaryButton}
              disabled={busy || noSelected}
              type="submit"
            >
              {busy ? t('cloud.saving') : t('cloud.saveToCloud')}
            </button>
          </form>

          {noSelected && (
            <p className={styles.hint}>{t('presets.noSelection')}</p>
          )}

          {formError && (
            <p className={styles.error} role="alert">
              {formError}
            </p>
          )}

          {pendingImports.length > 0 && (
            <button
              className={styles.importButton}
              disabled={busy}
              type="button"
              onClick={handleImport}
            >
              {t('cloud.importLocal', { count: pendingImports.length })}
            </button>
          )}

          {status === 'loading' && items.length === 0 ? (
            <p className={styles.hint}>{t('cloud.loading')}</p>
          ) : status === 'error' ? (
            <div className={styles.errorRow} role="alert">
              <p>{loadError ? errorText(loadError) : t('cloud.loadFailed')}</p>
              <button
                className={styles.secondaryButton}
                type="button"
                onClick={() => void load(user.id, true)}
              >
                {t('radio.retry')}
              </button>
            </div>
          ) : items.length === 0 ? (
            <p className={styles.empty}>{t('cloud.empty')}</p>
          ) : (
            <ul className={styles.list}>
              {items.map(mix => (
                <li className={styles.item} key={mix.id}>
                  {editingId === mix.id ? (
                    <div className={styles.editRow}>
                      <input
                        aria-label={t('cloud.rename', { name: mix.name })}
                        // biome-ignore lint/a11y/noAutofocus: the rename field is revealed by an explicit user action
                        autoFocus
                        id={`cloud-mix-rename-${mix.id}`}
                        maxLength={60}
                        name="mixName"
                        type="text"
                        value={editValue}
                        onChange={event => setEditValue(event.target.value)}
                        onKeyDown={event => {
                          if (event.key === 'Enter') {
                            event.preventDefault();
                            void commitRename(mix);
                          } else if (event.key === 'Escape') {
                            setEditingId(null);
                          }
                        }}
                      />
                      <button
                        aria-label={t('common.save')}
                        title={t('common.save')}
                        type="button"
                        onClick={() => void commitRename(mix)}
                      >
                        <FaCheck aria-hidden="true" />
                      </button>
                      <button
                        aria-label={t('common.cancel')}
                        title={t('common.cancel')}
                        type="button"
                        onClick={() => setEditingId(null)}
                      >
                        <FaTimes aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className={styles.name} title={mix.name}>
                        {mix.name}
                      </span>
                      <div className={styles.actions}>
                        <button
                          aria-label={t('cloud.play', { name: mix.name })}
                          className={styles.playButton}
                          disabled={locked}
                          title={t('cloud.play', { name: mix.name })}
                          type="button"
                          onClick={() => handlePlay(mix)}
                        >
                          <FaPlay aria-hidden="true" />
                        </button>
                        <button
                          aria-label={t('cloud.rename', { name: mix.name })}
                          title={t('cloud.rename', { name: mix.name })}
                          type="button"
                          onClick={() => startRename(mix)}
                        >
                          <FaPen aria-hidden="true" />
                        </button>
                        <button
                          aria-label={t('cloud.delete', { name: mix.name })}
                          title={t('cloud.delete', { name: mix.name })}
                          type="button"
                          onClick={() => void handleDelete(mix)}
                        >
                          <FaRegTrashAlt aria-hidden="true" />
                        </button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <Modal
        show={Boolean(confirmDeleteMix)}
        onClose={() => setConfirmDeleteMix(null)}
      >
        <ModalHeader>
          <div>
            <ModalTitle>
              {t('cloud.delete', { name: confirmDeleteMix?.name ?? '' })}
            </ModalTitle>
            <ModalDescription>
              {t('cloud.deleteConfirm', { name: confirmDeleteMix?.name ?? '' })}
            </ModalDescription>
          </div>
        </ModalHeader>
        <ModalActions>
          <ModalButton type="button" onClick={() => setConfirmDeleteMix(null)}>
            {t('common.cancel')}
          </ModalButton>
          <ModalButton
            type="button"
            variant="primary"
            onClick={() => void confirmDelete()}
          >
            {t('common.delete')}
          </ModalButton>
        </ModalActions>
      </Modal>
    </section>
  );
}
