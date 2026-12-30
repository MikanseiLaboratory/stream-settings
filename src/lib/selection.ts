import { APP_PICKER_ACTION_ID, actionDisplayLabel, isRecommended } from "@/data/catalog";
import type { ActionDefinition, SelectionEntry } from "@/types/actions";

export const SELECTION_STORAGE_KEY = "stream-settings-selection-v1";

export type ActionMap = Record<string, ActionDefinition>;

function sortEntries(entries: SelectionEntry[], actionsById: ActionMap): SelectionEntry[] {
  return [...entries].sort((left, right) => {
    const leftAction = actionsById[left.id];
    const rightAction = actionsById[right.id];
    const leftOrder = leftAction?.order ?? Number.MAX_SAFE_INTEGER;
    const rightOrder = rightAction?.order ?? Number.MAX_SAFE_INTEGER;
    return (
      leftOrder - rightOrder ||
      (leftAction?.label ?? left.id).localeCompare(rightAction?.label ?? right.id, "ja")
    );
  });
}

export function createStandardSelection(actions: ActionDefinition[]): SelectionEntry[] {
  return actions
    .filter((action) => action.defaultSelected)
    .map((action) => ({ id: action.id }));
}

export function actionsConflict(left: ActionDefinition, right: ActionDefinition): boolean {
  if (left.id === right.id) {
    return false;
  }
  if (left.exclusiveGroup && left.exclusiveGroup === right.exclusiveGroup) {
    return true;
  }
  return Boolean(
    left.conflictsWith?.includes(right.id) || right.conflictsWith?.includes(left.id),
  );
}

export function addAction(
  entries: SelectionEntry[],
  action: ActionDefinition,
  actionsById: ActionMap,
): SelectionEntry[] {
  const retained = entries.filter((entry) => {
    if (entry.id === action.id) {
      return false;
    }
    const selectedAction = actionsById[entry.id];
    return !selectedAction || !actionsConflict(action, selectedAction);
  });
  return sortEntries([...retained, { id: action.id }], actionsById);
}

export function removeAction(entries: SelectionEntry[], actionId: string): SelectionEntry[] {
  return entries.filter((entry) => entry.id !== actionId);
}

export function toggleAction(
  entries: SelectionEntry[],
  action: ActionDefinition,
  actionsById: ActionMap,
): SelectionEntry[] {
  if (entries.some((entry) => entry.id === action.id)) {
    return removeAction(entries, action.id);
  }
  return addAction(entries, action, actionsById);
}

export function setAppPickerSelection(
  entries: SelectionEntry[],
  appIds: string[],
  actionsById: ActionMap,
): SelectionEntry[] {
  const retained = entries.filter((entry) => entry.id !== APP_PICKER_ACTION_ID);
  if (appIds.length === 0) {
    return retained;
  }
  return sortEntries(
    [
      ...retained,
      {
        id: APP_PICKER_ACTION_ID,
        appIds: [...new Set(appIds)],
      },
    ],
    actionsById,
  );
}

export function fillDefaultAppIds(
  entries: SelectionEntry[],
  defaultAppIds: string[],
): SelectionEntry[] {
  return entries.map((entry) =>
    entry.id === APP_PICKER_ACTION_ID && entry.appIds === undefined
      ? { ...entry, appIds: [...defaultAppIds] }
      : entry,
  );
}

export function resolvePickerAppIds(
  entries: SelectionEntry[],
  defaultAppIds: string[],
): string[] {
  const entry = entries.find((candidate) => candidate.id === APP_PICKER_ACTION_ID);
  return entry?.appIds ?? defaultAppIds;
}

export interface SanitizeResult {
  entries: SelectionEntry[];
  dropped: number;
}

export function sanitizeEntries(
  rawEntries: unknown,
  actionsById: ActionMap,
  knownAppIds?: ReadonlySet<string>,
): SanitizeResult {
  if (!Array.isArray(rawEntries)) {
    return { entries: [], dropped: 0 };
  }
  const seen = new Set<string>();
  const entries: SelectionEntry[] = [];
  let dropped = 0;

  for (const raw of rawEntries) {
    if (!raw || typeof raw !== "object") {
      dropped += 1;
      continue;
    }
    const candidate = raw as { id?: unknown; appIds?: unknown };
    if (typeof candidate.id !== "string" || !actionsById[candidate.id]) {
      dropped += 1;
      continue;
    }
    if (seen.has(candidate.id)) {
      continue;
    }

    if (candidate.id === APP_PICKER_ACTION_ID) {
      if (!Array.isArray(candidate.appIds)) {
        dropped += 1;
        continue;
      }
      const appIds = [
        ...new Set(
          candidate.appIds.filter(
            (id): id is string =>
              typeof id === "string" && (!knownAppIds || knownAppIds.has(id)),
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
): SanitizeResult | null {
  try {
    const text = storage.getItem(SELECTION_STORAGE_KEY);
    if (!text) {
      return null;
    }
    const parsed = JSON.parse(text) as { version?: unknown; entries?: unknown };
    if (parsed.version !== 1) {
      return null;
    }
    return sanitizeEntries(parsed.entries, actionsById, knownAppIds);
  } catch {
    return null;
  }
}

export function writeSavedSelection(
  storage: Pick<Storage, "setItem">,
  entries: SelectionEntry[],
): void {
  try {
    storage.setItem(
      SELECTION_STORAGE_KEY,
      JSON.stringify({ version: 1, entries }),
    );
  } catch {
    // Storage may be unavailable in a locked-down WebView. The session still works.
  }
}

export function selectedCountsByCategory(
  entries: SelectionEntry[],
  actionsById: ActionMap,
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const entry of entries) {
    const action = actionsById[entry.id];
    if (!action) {
      continue;
    }
    counts[action.category] = (counts[action.category] ?? 0) + 1;
    if (isRecommended(action)) {
      counts.recommended = (counts.recommended ?? 0) + 1;
    }
  }
  return counts;
}

export function selectionLabel(entry: SelectionEntry, actionsById: ActionMap): string {
  const action = actionsById[entry.id];
  return action ? actionDisplayLabel(action, entry) : entry.id;
}
