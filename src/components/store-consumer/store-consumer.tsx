import { useEffect } from 'react';

import { useSoundStore } from '@/stores/sound';
import { useSettingsStore } from '@/stores/settings';
import { useNoteStore } from '@/stores/note';
import { usePresetStore } from '@/stores/preset';
import { useTodoStore } from '@/stores/todo';
import { useToolLayoutStore } from '@/stores/tool-layout';

interface StoreConsumerProps {
  children: React.ReactNode;
}

// 多个 Island（顶栏与播放条）可能同时挂载 StoreConsumer，保证持久化状态仅水合一次。
let hasHydrated = false;

export function StoreConsumer({ children }: StoreConsumerProps) {
  useEffect(() => {
    if (hasHydrated) return;
    hasHydrated = true;

    useSoundStore.persist.rehydrate();
    useSettingsStore.persist.rehydrate();
    useNoteStore.persist.rehydrate();
    usePresetStore.persist.rehydrate();
    useTodoStore.persist.rehydrate();
    useToolLayoutStore.persist.rehydrate();
  }, []);

  return <>{children}</>;
}
