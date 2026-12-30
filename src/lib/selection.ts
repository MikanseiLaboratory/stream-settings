import { APP_PICKER_ACTION_ID } from "@/data/catalog";
import type { ActionDefinition, SelectionEntry } from "@/types/actions";

export const SELECTION_STORAGE_KEY = "stream-settings-selection-v1";
export type ActionMap = Record<string, ActionDefinition>;

function sortEntries(entries: SelectionEntry[], actionsById: ActionMap): SelectionEntry[] {
  return [...entries].sort((left, right) => {
    const a = actionsById[left.id];
    const b = actionsById[right.id];
    return (
      (a?.order ?? Number.MAX_SAFE_INTEGER) - (b?.order ?? Number.MAX_SAFE_INTEGER) ||
      (a?.label ?? left.id).localeCompare(b?.label ?? right.id, "ja")
    );
  });
}

export function createStandardSelection(actions: ActionDefinition[]): SelectionEntry[] {
  return actions.filter((action) => action.defaultSelected).map((action) => ({ id: action.id }));
}

export function actionsConflict(left: ActionDefinition, right: ActionDefinition): boolean {
  if (left.id === right.id) return false;
  if (left.exclusiveGroup && left.exclusiveGroup === right.exclusiveGroup) return true;
  return Boolean(left.conflictsWith?.includes(right.id) || right.conflictsWith?.includes(left.id));
}

export function removeAction(entries: SelectionEntry[], actionId: string): SelectionEntry[] {
  return entries.filter((entry) => entry.id !== actionId);
}

export function addAction(
  entries: SelectionEntry[],
  action: ActionDefinition,
  actionsById: ActionMap,
): SelectionEntry[] {
  const retained = entries.filter((entry) => {
    if (entry.id === action.id) return false;
    const selected = actionsById[entry.id];
    return !selected || !actionsConflict(action, selected);
  });
  return sortEntries([...retained, { id: action.id }], actionsById);
}

export function setAppPickerSelection(
  entries: SelectionEntry[],
  appIds: string[],
  actionsById: ActionMap,
): SelectionEntry[] {
  const retained = removeAction(entries, APP_PICKER_ACTION_ID);
  if (appIds.length === 0) return retained;
  return sortEntries([...retained, { id: APP_PICKER_ACTION_ID, appIds: [...new Set(appIds)] }], actionsById);
}

export function fillDefaultAppIds(entries: SelectionEntry[], defaultAppIds: string[]): SelectionEntry[] {
  return entries.map((entry) =>
    entry.id === APP_PICKER_ACTION_ID && entry.appIds === undefined
      ? { ...entry, appIds: [...defaultAppIds] }
      : entry,
  );
}

export function resolvePickerAppIds(entries: SelectionEntry[], defaultAppIds: string[]): string[] {
  return entries.find((entry) => entry.id === APP_PICKER_ACTION_ID)?.appIds ?? defaultAppIds;
}

export function sanitizeEntries(
  rawEntries: unknown,
  actionsById: ActionMap,
  knownAppIds?: ReadonlySet<string>,
): { entries: SelectionEntry[]; dropped: number } {
  if (!Array.isArray(rawEntries)) return { entries: [], dropped: 0 };

  const seen = new Set<string>();
  const entries: SelectionEntry[] = [];
  let dropped = 0;

  for (const raw of rawEntries) {
    const candidate = raw && typeof raw === "object" ? (raw as { id?: unknown; appIds?: unknown }) : null;
    if (!candidate || typeof candidate.id !== "string" || !actionsById[candidate.id]) {
      dropped += 1;
      continue;
    }
    if (seen.has(candidate.id)) continue;

    if (candidate.id === APP_PICKER_ACTION_ID) {
      if (!Array.isArray(candidate.appIds)) {
        dropped += 1;
        continue;
      }
      const appIds = [
        ...new Set(
          candidate.appIds.filter(
            (id): id is string => typeof id === "string" && (!knownAppIds || knownAppIds.has(id)),
          ),
        ),
      ];
      if (appIds.length === 0) {
        dropped += 1;
        continue;
      }
      seen.add(candidate.id);
      entries.push({ id: candidate.id, appIds });
      continue;
    }

    seen.add(candidate.id);
    entries.push({ id: candidate.id });
  }

  return { entries: sortEntries(entries, actionsById), dropped };
}

export function readSavedSelection(
  storage: Pick<Storage, "getItem">,
  actionsById: ActionMap,
  knownAppIds?: ReadonlySet<string>,
): { entries: SelectionEntry[]; dropped: number } | null {
  try {
    const raw = storage.getItem(SELECTION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { version?: unknown; entries?: unknown };
    return parsed.version === 1 ? sanitizeEntries(parsed.entries, actionsById, knownAppIds) : null;
  } catch {
    return null;
  }
}

export function writeSavedSelection(storage: Pick<Storage, "setItem">, entries: SelectionEntry[]): void {
  try {
    storage.setItem(SELECTION_STORAGE_KEY, JSON.stringify({ version: 1, entries }));
  } catch {
    // WebView storage may be restricted.
  }
}
