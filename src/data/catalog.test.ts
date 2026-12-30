import { describe, expect, it } from "bun:test";
import {
  ACTION_BY_ID,
  ACTION_CATALOG,
  APP_PICKER_ACTION_ID,
  WIN11DEBLOAT_SOURCE,
} from "@/data/catalog";
import { CATEGORIES, CATEGORY_BY_ID } from "@/data/categories";

describe("action catalog", () => {
  it("has unique IDs, valid categories, and finite order values", () => {
    const ids = ACTION_CATALOG.map((action) => action.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const action of ACTION_CATALOG) {
      expect(CATEGORY_BY_ID[action.category]).toBeDefined();
      expect(action.label.trim()).not.toBe("");
      expect(action.description.trim()).not.toBe("");
      expect(Number.isFinite(action.order)).toBe(true);
      expect(ACTION_BY_ID[action.id]).toBe(action);
    }
    expect(CATEGORIES.map((category) => category.id)).toContain("recommended");
  });

  it("pairs every registry tweak with a matching reset action", () => {
    expect(WIN11DEBLOAT_SOURCE.commit).toBe("8015777d729d02bc698c287143033eed781c436a");
    const applies = ACTION_CATALOG.filter(
      (action) => action.id.startsWith("tweak.") && !action.id.endsWith(".reset"),
    );
    expect(applies.length).toBeGreaterThan(0);
    for (const apply of applies) {
      const reset = ACTION_BY_ID[`${apply.id}.reset`];
      expect(reset).toBeDefined();
      expect(reset.category).toBe("restore");
      expect(reset.exclusiveGroup).toBe(apply.exclusiveGroup);
      expect(apply.defaultSelected).toBe(false);
    }
  });

  it("keeps standard preset and mutually exclusive pairs valid", () => {
    const standard = ACTION_CATALOG.filter((action) => action.defaultSelected);
    const standardIds = standard.map((action) => action.id);
    expect(standardIds).toContain("system.power");
    expect(standardIds).not.toContain(APP_PICKER_ACTION_ID);
    expect(standardIds).not.toContain("cleanup.delete_downloads");
    expect(ACTION_BY_ID[APP_PICKER_ACTION_ID].recommended).toBe(false);
    expect(standard.every((action) => action.recommended)).toBe(true);
    expect(ACTION_BY_ID["system.aero_disable"].exclusiveGroup).toBe(
      ACTION_BY_ID["restore.aero"].exclusiveGroup,
    );
    expect(ACTION_BY_ID["system.desktop_hide"].exclusiveGroup).toBe(
      ACTION_BY_ID["restore.desktop"].exclusiveGroup,
    );
  });
});
