import {
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { IoAdd, IoCheckmark, IoClose, IoGridOutline } from 'react-icons/io5';

import { Container } from '@/components/container';
import { OPEN_TOOL } from '@/constants/events';
import { LocaleProvider, useT } from '@/contexts/locale';
import { SnackbarProvider, useSnackbar } from '@/contexts/snackbar';
import type { Locale } from '@/i18n';
import { subscribe } from '@/lib/event';
import {
  isToolId,
  sanitizeToolLayout,
  TOOL_IDS,
  type ToolId,
} from '@/lib/tools';
import { apiRequest } from '@/stores/api';
import { useAuthStore } from '@/stores/auth';
import { useToolLayoutStore } from '@/stores/tool-layout';

import { BinauralTool } from './tool-bodies/binaural-tool';
import { BreathingTool } from './tool-bodies/breathing-tool';
import { CountdownTool } from './tool-bodies/countdown-tool';
import { IsochronicTool } from './tool-bodies/isochronic-tool';
import { LofiTool } from './tool-bodies/lofi-tool';
import { NotepadTool } from './tool-bodies/notepad-tool';
import { RadioTool } from './tool-bodies/radio-tool';
import { SleepTimerTool } from './tool-bodies/sleep-timer-tool';
import { TodoTool } from './tool-bodies/todo-tool';
import { TOOL_META } from './tool-meta';

import styles from './tools.module.css';

/** Touch long-press duration before a card title picks up the drag. */
const LONG_PRESS_MS = 400;
/** Movement (px) allowed during the long-press before it turns into a scroll. */
const MOVE_CANCEL_PX = 8;
const RESET_ANIM_MS = 800;

function renderToolBody(id: ToolId) {
  switch (id) {
    case 'sleepTimer':
      return <SleepTimerTool />;
    case 'countdown':
      return <CountdownTool />;
    case 'notepad':
      return <NotepadTool />;
    case 'todo':
      return <TodoTool />;
    case 'breathing':
      return <BreathingTool />;
    case 'binaural':
      return <BinauralTool />;
    case 'isochronic':
      return <IsochronicTool />;
    case 'lofi':
      return <LofiTool />;
    case 'radio':
      return <RadioTool />;
    default:
      return null;
  }
}

interface DragState {
  height: number;
  id: ToolId;
  offsetX: number;
  offsetY: number;
  width: number;
  x: number;
  y: number;
}

interface PressState extends DragState {
  startX: number;
  startY: number;
}

function triggerHaptic() {
  try {
    navigator.vibrate?.(10);
  } catch {
    // Haptics are best-effort.
  }
}

function ToolsPanelInner() {
  const { t } = useT();
  const showSnackbar = useSnackbar();
  const layout = useToolLayoutStore(state => state.layout);
  const removeTool = useToolLayoutStore(state => state.removeTool);
  const toggleTool = useToolLayoutStore(state => state.toggleTool);
  const reset = useToolLayoutStore(state => state.reset);
  const user = useAuthStore(state => state.user);
  const userId = user?.id ?? null;

  const [ready, setReady] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [flashId, setFlashId] = useState<ToolId | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [pressingId, setPressingId] = useState<ToolId | null>(null);
  const [hoverId, setHoverId] = useState<ToolId | null>(null);
  const [resetting, setResetting] = useState(false);
  const dragRef = useRef<DragState | null>(null);
  const pendingRef = useRef<PressState | null>(null);
  const pendingCleanupRef = useRef<(() => void) | null>(null);
  const resetTimerRef = useRef<number | null>(null);
  const lastSyncedRef = useRef<string | null>(null);
  const dragging = drag !== null;

  // Wait for the persisted (or cloud) layout before painting cards: the tab is
  // hidden on first load, and this avoids SSR/client hydration mismatches.
  useEffect(() => {
    setReady(true);
  }, []);

  useEffect(
    () => () => {
      pendingCleanupRef.current?.();
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    },
    [],
  );

  // Cloud persistence: load the account layout once, then debounce-save edits.
  useEffect(() => {
    lastSyncedRef.current = null;
    if (!userId) return;

    let cancelled = false;

    const sync = async () => {
      try {
        const response = await apiRequest<{ layout: Array<string> | null }>(
          '/api/tools-layout',
        );
        if (cancelled) return;

        const remote = sanitizeToolLayout(response.layout);
        if (remote) {
          lastSyncedRef.current = JSON.stringify(remote);
          useToolLayoutStore.getState().setLayout(remote);
          return;
        }

        const local = useToolLayoutStore.getState().layout;
        await apiRequest('/api/tools-layout', {
          body: { layout: local },
          method: 'PUT',
        });
        if (cancelled) return;
        lastSyncedRef.current = JSON.stringify(local);
      } catch {
        // Keep the local layout when the network is unavailable.
      }
    };

    void sync();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    if (!userId || lastSyncedRef.current === null) return;

    const snapshot = JSON.stringify(layout);
    if (snapshot === lastSyncedRef.current) return;

    const timer = window.setTimeout(() => {
      apiRequest('/api/tools-layout', {
        body: { layout },
        method: 'PUT',
      })
        .then(() => {
          lastSyncedRef.current = snapshot;
        })
        .catch(() => {
          // Transient error: keep editing locally; the next change retries.
        });
    }, 450);

    return () => window.clearTimeout(timer);
  }, [layout, userId]);

  // Shortcuts / menu entries reveal a card, adding it back when it was hidden.
  useEffect(() => {
    const unsubscribe = subscribe<ToolId>(OPEN_TOOL, id => {
      if (!isToolId(id)) return;

      const store = useToolLayoutStore.getState();
      if (!store.layout.includes(id)) store.addTool(id);
      setManageOpen(false);

      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          const card = document.querySelector<HTMLElement>(
            `[data-tool-card="${id}"]`,
          );
          card?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          card?.focus({ preventScroll: true });
          setFlashId(id);
          window.setTimeout(() => {
            setFlashId(current => (current === id ? null : current));
          }, 1200);
        });
      });
    });

    return unsubscribe;
  }, []);

  const enterDrag = useCallback((base: DragState) => {
    triggerHaptic();
    const next: DragState = {
      height: base.height,
      id: base.id,
      offsetX: base.offsetX,
      offsetY: base.offsetY,
      width: base.width,
      x: base.x,
      y: base.y,
    };
    dragRef.current = next;
    setDrag(next);
    setHoverId(null);
    setPressingId(null);
  }, []);

  /**
   * Pointer down on a card header: mouse starts dragging right away; touch and
   * pen wait LONG_PRESS_MS (cancelled by movement or release so the page can
   * still scroll normally).
   */
  const beginPress = useCallback(
    (event: ReactPointerEvent<HTMLElement>, id: ToolId) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if ((event.target as HTMLElement).closest('[data-tool-remove]')) return;

      const card = event.currentTarget.closest<HTMLElement>('[data-tool-card]');
      const rect = card?.getBoundingClientRect();
      if (!card || !rect) return;

      setFlashId(null);

      const base: PressState = {
        height: rect.height,
        id,
        offsetX: event.clientX - rect.left,
        offsetY: event.clientY - rect.top,
        startX: event.clientX,
        startY: event.clientY,
        width: rect.width,
        x: event.clientX,
        y: event.clientY,
      };

      if (event.pointerType === 'mouse') {
        event.preventDefault();
        enterDrag(base);
        return;
      }

      pendingCleanupRef.current?.();
      pendingRef.current = base;
      setPressingId(id);

      const timer = window.setTimeout(() => {
        const active = pendingRef.current;
        if (!active) return;
        pendingCleanupRef.current?.();
        pendingRef.current = null;
        enterDrag(active);
      }, LONG_PRESS_MS);

      const cleanup = () => {
        window.clearTimeout(timer);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        pendingCleanupRef.current = null;
      };

      const cancel = () => {
        cleanup();
        if (pendingRef.current === base) {
          pendingRef.current = null;
          setPressingId(null);
        }
      };

      const onMove = (ev: PointerEvent) => {
        const active = pendingRef.current;
        if (!active) return;
        if (
          Math.hypot(ev.clientX - active.startX, ev.clientY - active.startY) >
          MOVE_CANCEL_PX
        ) {
          cancel();
          return;
        }
        active.x = ev.clientX;
        active.y = ev.clientY;
      };

      const onUp = () => cancel();

      pendingCleanupRef.current = cancel;
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    },
    [enterDrag],
  );

  useEffect(() => {
    if (!dragging) return;

    interface DropTarget {
      id: ToolId;
      placement: 'after' | 'before';
    }

    const findTarget = (x: number, y: number): DropTarget | null => {
      const element = document.elementFromPoint(x, y);
      const card = element?.closest<HTMLElement>('[data-tool-card]');
      const target = card?.dataset.toolCard;
      if (!card || !isToolId(target)) return null;

      const rect = card.getBoundingClientRect();
      const placement: 'after' | 'before' =
        y > rect.top + rect.height / 2 ? 'after' : 'before';
      return { id: target, placement };
    };

    const updateHover = (x: number, y: number, id: ToolId) => {
      const target = findTarget(x, y);
      setHoverId(target && target.id !== id ? target.id : null);
    };

    const handleMove = (event: PointerEvent) => {
      const current = dragRef.current;
      if (!current) return;

      const next = { ...current, x: event.clientX, y: event.clientY };
      dragRef.current = next;
      setDrag(next);
      updateHover(event.clientX, event.clientY, current.id);
    };

    const handleUp = (event: PointerEvent) => {
      const current = dragRef.current;
      if (!current) return;

      const target = findTarget(event.clientX, event.clientY);
      if (target && target.id !== current.id) {
        useToolLayoutStore
          .getState()
          .moveTool(current.id, target.id, target.placement);
      }

      dragRef.current = null;
      setDrag(null);
      setHoverId(null);
    };

    const handleCancel = () => {
      dragRef.current = null;
      setDrag(null);
      setHoverId(null);
    };

    // Block page scrolling while a touch drag is active.
    const preventTouchScroll = (event: TouchEvent) => {
      if (event.cancelable) event.preventDefault();
    };

    // Auto-scroll while a dragged card rests near the viewport edges, so a
    // touch drag can carry a card across the long single-column mobile list.
    const TOP_GUARD = 112;
    const BOTTOM_GUARD = 112;
    const EDGE = 84;
    const MAX_SPEED = 14;
    let frame = 0;

    const autoScroll = () => {
      frame = 0;
      const current = dragRef.current;
      if (!current) return;

      const topEdge = TOP_GUARD + EDGE;
      const bottomEdge = window.innerHeight - BOTTOM_GUARD - EDGE;
      let dy = 0;

      if (current.y < topEdge) {
        dy = -Math.min(MAX_SPEED, ((topEdge - current.y) / EDGE) * MAX_SPEED);
      } else if (current.y > bottomEdge) {
        dy = Math.min(MAX_SPEED, ((current.y - bottomEdge) / EDGE) * MAX_SPEED);
      }

      if (dy !== 0) {
        const before = window.scrollY;
        window.scrollBy(0, dy);
        if (window.scrollY !== before) {
          updateHover(current.x, current.y, current.id);
        }
      }

      frame = window.requestAnimationFrame(autoScroll);
    };
    frame = window.requestAnimationFrame(autoScroll);

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleCancel);
    window.addEventListener('touchmove', preventTouchScroll, {
      passive: false,
    });

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleCancel);
      window.removeEventListener('touchmove', preventTouchScroll);
    };
  }, [dragging]);

  const handleReset = useCallback(() => {
    reset();
    setResetting(false);
    window.requestAnimationFrame(() => setResetting(true));
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(() => {
      setResetting(false);
      resetTimerRef.current = null;
    }, RESET_ANIM_MS);
    showSnackbar(t('tools.resetDone'), 2200);
  }, [reset, showSnackbar, t]);

  const dragMeta = drag ? TOOL_META[drag.id] : null;

  if (!ready) {
    return <Container className={styles.panel}>{null}</Container>;
  }

  return (
    <Container className={styles.panel}>
      <div className={styles.head}>
        <div className={styles.titleRow}>
          <h2 className={styles.title}>{t('tools.title')}</h2>
          <div className={styles.actions}>
            <button
              aria-controls="tools-manage-panel"
              aria-expanded={manageOpen}
              className={styles.manageBtn}
              type="button"
              onClick={() => setManageOpen(open => !open)}
            >
              <IoGridOutline aria-hidden="true" />
              <span>{t('tools.manage')}</span>
            </button>
          </div>
        </div>
        <p className={styles.sub}>{t('tools.subtitle')}</p>
      </div>

      {manageOpen && (
        <section
          aria-label={t('tools.manage')}
          className={styles.managePanel}
          id="tools-manage-panel"
        >
          <div className={styles.manageHead}>
            <p className={styles.manageHint}>{t('tools.manageHint')}</p>
            <button
              className={styles.resetBtn}
              type="button"
              onClick={handleReset}
            >
              {t('tools.reset')}
            </button>
          </div>
          <div
            aria-label={t('tools.manage')}
            className={styles.manageGrid}
            role="group"
          >
            {TOOL_IDS.map(id => {
              const meta = TOOL_META[id];
              const active = layout.includes(id);

              return (
                <button
                  aria-pressed={active}
                  className={styles.manageChip}
                  data-tool-toggle={id}
                  key={id}
                  type="button"
                  onClick={() => toggleTool(id)}
                >
                  <span aria-hidden="true" className={styles.manageChipIcon}>
                    {meta.icon}
                  </span>
                  <span>{t(meta.nameKey)}</span>
                  {active ? (
                    <IoCheckmark aria-hidden="true" />
                  ) : (
                    <IoAdd aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {layout.length === 0 ? (
        <div className={styles.empty}>
          <div className={styles.emptyTitle}>{t('tools.emptyTitle')}</div>
          <p className={styles.emptyDesc}>{t('tools.emptyDesc')}</p>
          <button
            className={styles.emptyBtn}
            type="button"
            onClick={() => setManageOpen(true)}
          >
            <IoAdd aria-hidden="true" />
            <span>{t('tools.manage')}</span>
          </button>
        </div>
      ) : (
        <div className={styles.grid}>
          {layout.map((id, index) => {
            const meta = TOOL_META[id];
            const name = t(meta.nameKey);

            return (
              <article
                className={styles.card}
                data-drag-source={drag?.id === id ? 'true' : 'false'}
                data-drop-target={
                  hoverId === id && drag?.id !== id ? 'true' : 'false'
                }
                data-enter={resetting ? 'true' : 'false'}
                data-flash={flashId === id ? 'true' : 'false'}
                data-pressing={pressingId === id ? 'true' : 'false'}
                data-tool-card={id}
                key={id}
                style={{ '--enter-index': Math.min(index, 8) } as CSSProperties}
                tabIndex={-1}
              >
                {/* Drag handle: the whole title row is pointer-draggable; touch
                    long-presses, mouse drags immediately. Keyboard reordering
                    is intentionally not offered. */}
                {/* biome-ignore lint/a11y/noStaticElementInteractions: pointer-only drag surface */}
                <header
                  className={styles.cardHead}
                  onContextMenu={event => event.preventDefault()}
                  onPointerDown={event => beginPress(event, id)}
                  title={t('tools.dragTitle')}
                >
                  <span aria-hidden="true" className={styles.cardIcon}>
                    {meta.icon}
                  </span>
                  <span className={styles.cardTitleWrap}>
                    <h3 className={styles.cardTitle}>{name}</h3>
                  </span>
                  <button
                    aria-label={t('tools.removeAria', { name })}
                    className={styles.removeBtn}
                    data-tool-remove={id}
                    title={t('tools.remove')}
                    type="button"
                    onClick={() => removeTool(id)}
                  >
                    <IoClose aria-hidden="true" />
                  </button>
                </header>

                <p className={styles.cardDesc}>{t(meta.descKey)}</p>

                <div className={styles.cardBody}>{renderToolBody(id)}</div>
              </article>
            );
          })}
        </div>
      )}

      {drag &&
        dragMeta &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className={styles.ghost}
            style={{
              left: drag.x - drag.offsetX,
              top: drag.y - drag.offsetY,
              width: Math.min(drag.width, 320),
            }}
          >
            <span aria-hidden="true" className={styles.ghostIcon}>
              {dragMeta.icon}
            </span>
            <span>{t(dragMeta.nameKey)}</span>
          </div>,
          document.body,
        )}
    </Container>
  );
}

interface ToolsPanelProps {
  locale?: Locale;
}

export function ToolsPanel({ locale = 'zh-CN' }: ToolsPanelProps) {
  return (
    <LocaleProvider locale={locale}>
      <SnackbarProvider>
        <ToolsPanelInner />
      </SnackbarProvider>
    </LocaleProvider>
  );
}
