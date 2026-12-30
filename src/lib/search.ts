import { ACTION_CATEGORY_ORDER, CATEGORY_BY_ID } from "@/data/categories";
import { isRecommended } from "@/data/catalog";
import type { ActionCategoryId, ActionDefinition, CategoryId } from "@/types/actions";

export function normalizeSearchText(value: string): string {
  return value.normalize("NFKC").toLocaleLowerCase("ja-JP").trim();
}

function searchHaystack(action: ActionDefinition): string {
  return normalizeSearchText(
    [
      action.label,
      action.description,
      action.warning ?? "",
      ...(action.keywords ?? []),
      CATEGORY_BY_ID[action.category].label,
    ].join(" "),
  );
}

export function matchesQuery(action: ActionDefinition, query: string): boolean {
  const normalized = normalizeSearchText(query);
  if (!normalized) {
    return true;
  }
  const tokens = normalized.split(/\s+/).filter(Boolean);
  const haystack = searchHaystack(action);
  return tokens.every((token) => haystack.includes(token));
}

export function filterActions(
  actions: ActionDefinition[],
  category: CategoryId,
  query: string,
): ActionDefinition[] {
  const normalized = normalizeSearchText(query);
  if (normalized) {
    return actions.filter((action) => matchesQuery(action, normalized));
  }
  if (category === "recommended") {
    return actions.filter(isRecommended);
  }
  return actions.filter((action) => action.category === category);
}

export interface ActionGroup {
  category: ActionCategoryId;
  label: string;
  actions: ActionDefinition[];
}

export function groupActionsByCategory(actions: ActionDefinition[]): ActionGroup[] {
  return ACTION_CATEGORY_ORDER.flatMap((category) => {
    const grouped = actions.filter((action) => action.category === category);
    return grouped.length > 0
      ? [{ category, label: CATEGORY_BY_ID[category].label, actions: grouped }]
      : [];
  });
}
