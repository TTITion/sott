export type ToolId =
  | 'sleepTimer'
  | 'countdown'
  | 'notepad'
  | 'todo'
  | 'breathing'
  | 'binaural'
  | 'isochronic'
  | 'lofi'
  | 'radio';

export const TOOL_IDS: ReadonlyArray<ToolId> = [
  'sleepTimer',
  'countdown',
  'notepad',
  'todo',
  'breathing',
  'binaural',
  'isochronic',
  'lofi',
  'radio',
];

export const DEFAULT_TOOL_LAYOUT: ReadonlyArray<ToolId> = [...TOOL_IDS];

export function isToolId(value: unknown): value is ToolId {
  return (
    typeof value === 'string' &&
    (TOOL_IDS as ReadonlyArray<string>).includes(value)
  );
}

/**
 * Validates a persisted or submitted tool layout: an ordered list of unique
 * known tool ids. An empty list (all cards removed) is valid.
 */
export function sanitizeToolLayout(value: unknown): Array<ToolId> | null {
  if (!Array.isArray(value) || value.length > TOOL_IDS.length) return null;

  const seen = new Set<ToolId>();
  const layout: Array<ToolId> = [];

  for (const entry of value) {
    if (!isToolId(entry) || seen.has(entry)) return null;
    seen.add(entry);
    layout.push(entry);
  }

  return layout;
}
