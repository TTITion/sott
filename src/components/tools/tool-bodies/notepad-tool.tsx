import { useMemo } from 'react';
import { BiTrash } from 'react-icons/bi';
import { FaUndo } from 'react-icons/fa';
import { FaCheck } from 'react-icons/fa6';
import { LuCopy, LuDownload } from 'react-icons/lu';

import { useT } from '@/contexts/locale';
import { count } from '@/helpers/counter';
import { download } from '@/helpers/download';
import { useCopy } from '@/hooks/use-copy';
import { useNoteStore } from '@/stores/note';

import styles from '../tools.module.css';

export function NotepadTool() {
  const { t } = useT();
  const note = useNoteStore(state => state.note);
  const history = useNoteStore(state => state.history);
  const write = useNoteStore(state => state.write);
  const { characters, words } = useMemo(() => count(note), [note]);
  const clear = useNoteStore(state => state.clear);
  const restore = useNoteStore(state => state.restore);
  const { copy, copying } = useCopy();

  return (
    <div className={styles.stack}>
      <textarea
        className={styles.noteArea}
        dir="auto"
        id="notepad-note"
        name="note"
        placeholder={t('notepad.placeholder')}
        spellCheck={false}
        value={note}
        onChange={event => write(event.target.value)}
      />

      <div className={styles.noteFoot}>
        <span className={styles.noteCount}>
          {t('notepad.counter', { characters, words })}
        </span>
        <div className={styles.noteActions}>
          <button
            aria-label={t('notepad.copy')}
            className={styles.miniBtn}
            title={t('notepad.copy')}
            type="button"
            onClick={() => copy(note)}
          >
            {copying ? (
              <FaCheck aria-hidden="true" />
            ) : (
              <LuCopy aria-hidden="true" />
            )}
          </button>
          <button
            aria-label={t('notepad.download')}
            className={styles.miniBtn}
            title={t('notepad.download')}
            type="button"
            onClick={() => download(t('notepad.filename'), note)}
          >
            <LuDownload aria-hidden="true" />
          </button>
          <button
            aria-label={history ? t('notepad.restore') : t('notepad.clear')}
            className={`${styles.miniBtn} ${!history ? styles.btnDanger : ''}`}
            disabled={!note && !history}
            title={history ? t('notepad.restore') : t('notepad.clear')}
            type="button"
            onClick={() => (history ? restore() : clear())}
          >
            {history ? (
              <FaUndo aria-hidden="true" />
            ) : (
              <BiTrash aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
