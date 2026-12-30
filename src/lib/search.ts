import { ACTION_CATEGORY_ORDER, CATEGORY_BY_ID } from "@/data/categories";
import type { ActionCategoryId, ActionDefinition, CategoryId } from "@/types/actions";

export function normalizeSearchText(value: string): string {
  return value.normalize("NFKC").toLocaleLowerCase("ja-JP").trim();
}

export function filterActions(
  actions: ActionDefinition[],
  category: CategoryId,
  query: string,
): ActionDefinition[] {
  const normalized = normalizeSearchText(query);
  if (!normalized) {
    return category === "recommended"
      ? actions.filter((action) => action.recommended)
      : actions.filter((action) => action.category === category);
  }
  const tokens = normalized.split(/\s+/).filter(Boolean);
  return actions.filter((action) => {
    const haystack = normalizeSearchText(
      [
        action.label,
        action.description,
        action.warning ?? "",
        ...(action.keywords ?? []),
        CATEGORY_BY_ID[action.category].label,
      ].join(" "),
    );
    return tokens.every((token) => haystack.includes(token));
  });
}

export function groupActionsByCategory(
  actions: ActionDefinition[],
): { category: ActionCategoryId; label: string; actions: ActionDefinition[] }[] {
  return ACTION_CATEGORY_ORDER.flatMap((category) => {
    const grouped = actions.filter((action) => action.category === category);
    return grouped.length > 0
      ? [{ category, label: CATEGORY_BY_ID[category].label, actions: grouped }]
      : [];
  });
}
