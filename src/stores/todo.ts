import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { addConfetti } from '@/lib/confetti';

const TODO_MAX_LENGTH = 500;
const TODO_MAX_ITEMS = 500;

interface TodoItem {
  createdAt: number;
  done: boolean;
  id: string;
  todo: string;
}

interface TodoStore {
  addTodo: (todo: string) => void;
  deleteTodo: (id: string) => void;
  doneCount: () => number;
  editTodo: (id: string, newTodo: string) => void;
  todos: Array<TodoItem>;
  toggleTodo: (id: string) => void;
}

function makeId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function sanitizeTodos(value: unknown): Array<TodoItem> {
  if (!Array.isArray(value)) return [];

  const seen = new Set<string>();
  const result: Array<TodoItem> = [];

  for (const item of value) {
    if (result.length >= TODO_MAX_ITEMS) break;
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;

    const record = item as Record<string, unknown>;
    if (typeof record.id !== 'string' || !record.id.trim()) continue;
    if (seen.has(record.id)) continue;
    if (typeof record.todo !== 'string') continue;

    const todo = Array.from(record.todo).slice(0, TODO_MAX_LENGTH).join('');
    const done = typeof record.done === 'boolean' ? record.done : false;
    const createdAt =
      typeof record.createdAt === 'number' && Number.isFinite(record.createdAt)
        ? record.createdAt
        : Date.now();

    seen.add(record.id);
    result.push({ createdAt, done, id: record.id, todo });
  }

  return result;
}

export const useTodoStore = create<TodoStore>()(
  persist(
    (set, get) => ({
      addTodo(todo) {
        const trimmed = Array.from(todo).slice(0, TODO_MAX_LENGTH).join('');
        set({
          todos: [
            {
              createdAt: Date.now(),
              done: false,
              id: makeId(),
              todo: trimmed,
            },
            ...get().todos,
          ],
        });
      },
      deleteTodo(id) {
        set({
          todos: get().todos.filter(todo => todo.id !== id),
        });
      },

      doneCount() {
        const { todos } = get();

        return todos.filter(todo => todo.done).length;
      },

      editTodo(id, newTodo) {
        const trimmed = Array.from(newTodo).slice(0, TODO_MAX_LENGTH).join('');
        set({
          todos: get().todos.map(todo => {
            if (todo.id !== id) return todo;

            return {
              ...todo,
              todo: trimmed,
            };
          }),
        });
      },

      todos: [],

      toggleTodo(id) {
        set({
          todos: get().todos.map(todo => {
            if (todo.id !== id) return todo;

            return {
              ...todo,
              done: !todo.done,
            };
          }),
        });

        const total = get().todos.length;
        if (total > 0 && get().doneCount() === total) {
          void addConfetti();
        }
      },
    }),
    {
      merge: (persisted, current) => {
        if (!persisted || typeof persisted !== 'object') return current;
        const saved = (persisted as Record<string, unknown>).todos;
        return {
          ...current,
          todos: sanitizeTodos(saved),
        };
      },

      name: 'moodist-todos',
      partialize: state => ({ todos: state.todos }),
      skipHydration: true,
      storage: createJSONStorage(() => localStorage),
      version: 0,
    },
  ),
);
