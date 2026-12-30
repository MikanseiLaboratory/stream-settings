import { describe, expect, it } from "vitest";
import { ACTION_CATALOG } from "@/data/catalog";
import { filterActions, groupActionsByCategory, normalizeSearchText } from "@/lib/search";

describe("action search", () => {
  it("normalizes full-width characters and case", () => {
    expect(normalizeSearchText("  Ｗｉｎｄｏｗｓ　ＵＰＤＡＴＥ  ")).toBe("windows update");
    expect(filterActions(ACTION_CATALOG, "recommended", "ｗｉｎｄｏｗｓ　ｕｐｄａｔｅ").length).toBeGreaterThan(0);
  });

  it("searches every category when a query is present", () => {
    const results = filterActions(ACTION_CATALOG, "updates", "マウス");
    expect(results.map((action) => action.id)).toContain("tweak.disable_mouse_acceleration");
    expect(results.map((action) => action.id)).toContain("tweak.disable_mouse_acceleration.reset");
  });

  it("requires all whitespace-separated tokens", () => {
    const results = filterActions(ACTION_CATALOG, "recommended", "Edge AI");
    expect(results.map((action) => action.id)).toContain("tweak.disable_edge_ai");
    expect(
      results.every((action) => action.category === "browsers" || action.category === "restore"),
    ).toBe(true);
  });

  it("uses recommended/default-selected view only without a query", () => {
    const recommended = filterActions(ACTION_CATALOG, "recommended", "");
    expect(recommended.every((action) => action.recommended || action.defaultSelected)).toBe(true);
    expect(recommended.map((action) => action.id)).toContain("apps.optimize_vmix");
    expect(recommended.map((action) => action.id)).toContain("tweak.disable_edge_startup");
    expect(recommended.map((action) => action.id)).not.toContain("cleanup.delete_downloads");
  });

  it("filters a normal category without searching other categories", () => {
    const cleanup = filterActions(ACTION_CATALOG, "cleanup", "");
    expect(cleanup).toHaveLength(6);
    expect(cleanup.every((action) => action.category === "cleanup")).toBe(true);
  });

  it("groups search results in rail order", () => {
    const results = filterActions(ACTION_CATALOG, "recommended", "再起動");
    const groups = groupActionsByCategory(results);
    const categories = groups.map((group) => group.category);
    expect(categories.indexOf("updates")).toBeLessThan(categories.indexOf("restore"));
    expect(groups.flatMap((group) => group.actions)).toHaveLength(results.length);
  });
});
