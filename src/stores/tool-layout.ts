import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  DEFAULT_TOOL_LAYOUT,
  sanitizeToolLayout,
  type ToolId,
} from '@/lib/tools';

function defaultLayout(): Array<ToolId> {
  return [...DEFAULT_TOOL_LAYOUT];
}

interface ToolLayoutStore {
  /** Adds a tool card at the end when it is not currently visible. */
  addTool: (id: ToolId) => void;
  /** Ordered visible tool cards. */
  layout: Array<ToolId>;
  /** Moves `id` next to `targetId` (before or after it in the grid order). */
  moveTool: (
    id: ToolId,
    targetId: ToolId,
    placement?: 'after' | 'before',
  ) => void;
  removeTool: (id: ToolId) => void;
  reset: () => void;
  setLayout: (layout: Array<ToolId>) => void;
  toggleTool: (id: ToolId) => void;
}

export const useToolLayoutStore = create<ToolLayoutStore>()(
  persist(
    (set, get) => ({
      addTool(id) {
        if (get().layout.includes(id)) return;
        set({ layout: [...get().layout, id] });
      },

      layout: defaultLayout(),

      moveTool(id, targetId, placement = 'before') {
        const current = get().layout;
        if (!current.includes(id) || id === targetId) return;

        const without = current.filter(item => item !== id);
        const targetIndex = without.indexOf(targetId);
        if (targetIndex < 0) return;

        const insertAt = placement === 'after' ? targetIndex + 1 : targetIndex;
        const next = [
          ...without.slice(0, insertAt),
          id,
          ...without.slice(insertAt),
        ];

        if (next.every((item, index) => item === current[index])) return;
        set({ layout: next });
      },

      removeTool(id) {
        const current = get().layout;
        if (!current.includes(id)) return;
        set({ layout: current.filter(item => item !== id) });
      },

      reset() {
        set({ layout: defaultLayout() });
      },

      setLayout(layout) {
        const sanitized = sanitizeToolLayout(layout);
        if (!sanitized) return;
        set({ layout: sanitized });
      },

      toggleTool(id) {
        if (get().layout.includes(id)) {
          get().removeTool(id);
        } else {
          get().addTool(id);
        }
      },
    }),
    {
      merge: (persisted, current) => {
        const layout = sanitizeToolLayout(
          (persisted as { layout?: unknown } | undefined)?.layout,
        );

        return layout ? { ...current, layout } : current;
      },
      name: 'rainzen-tools-layout',
      partialize: state => ({ layout: state.layout }),
      skipHydration: true,
      storage: createJSONStorage(() => localStorage),
      version: 0,
    },
  ),
);
