import { describe, expect, it } from "vitest";
import {
  ACTION_BY_ID,
  ACTION_CATALOG,
  APP_PICKER_ACTION_ID,
  getRegistryTweakCount,
  isRecommended,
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
    expect(CATEGORIES.map((category) => category.id)).toContain("updates");
  });

  it("imports nine registry tweaks and their reset actions from the pinned source", () => {
    expect(getRegistryTweakCount()).toBe(9);
    expect(WIN11DEBLOAT_SOURCE.commit).toBe("8015777d729d02bc698c287143033eed781c436a");
    const applies = ACTION_CATALOG.filter(
      (action) => action.id.startsWith("tweak.") && !action.id.endsWith(".reset"),
    );
    const resets = ACTION_CATALOG.filter((action) => action.id.endsWith(".reset"));
    expect(applies).toHaveLength(9);
    expect(resets).toHaveLength(9);
    for (const apply of applies) {
      const reset = ACTION_BY_ID[`${apply.id}.reset`];
      expect(reset).toBeDefined();
      expect(reset.category).toBe("restore");
      expect(reset.exclusiveGroup).toBe(apply.exclusiveGroup);
      expect(apply.defaultSelected).toBe(false);
      expect(apply.exclusiveGroup).toBe(`tweak:${apply.id.slice("tweak.".length)}`);
    }
  });

  it("keeps the post-pull installers and cleanup actions in the single catalog", () => {
    expect(ACTION_BY_ID["install.tailscale"].invocation).toMatchObject({
      command: "install_winget_package",
      args: { packageId: "Tailscale.Tailscale" },
    });
    expect(ACTION_BY_ID["install.omt_community_tools"].invocation).toMatchObject({
      command: "install_github_app",
      args: { appId: "omt-community-tools" },
    });
    expect(ACTION_BY_ID["install.vmix_utility"].invocation).toMatchObject({
      command: "install_github_app",
      args: { appId: "vmix-utility" },
    });
    expect(ACTION_BY_ID["cleanup.delete_downloads"].impact).toBe("destructive");
    expect(ACTION_BY_ID["cleanup.purge_obs"].impact).toBe("destructive");
    expect(ACTION_BY_ID["cleanup.reset_vmix_key"].impact).toBe("destructive");
  });

  it("keeps the standard preset behavior while adding recommended opt-ins", () => {
    const standard = ACTION_CATALOG.filter((action) => action.defaultSelected);
    expect(standard.length).toBeGreaterThan(20);
    expect(standard.map((action) => action.id)).toContain(APP_PICKER_ACTION_ID);
    expect(standard.map((action) => action.id)).toContain("system.power");
    expect(standard.map((action) => action.id)).toContain("install.localsend");
    expect(standard.map((action) => action.id)).not.toContain("apps.optimize_vmix");
    expect(standard.map((action) => action.id)).not.toContain("tweak.enable_end_task");
    expect(standard.map((action) => action.id)).not.toContain("cleanup.delete_downloads");
    expect(ACTION_BY_ID["apps.optimize_vmix"].recommended).toBe(true);
    expect(isRecommended(ACTION_BY_ID["apps.optimize_vmix"])).toBe(true);
    expect(isRecommended(ACTION_BY_ID["tweak.prevent_update_auto_reboot"])).toBe(true);
  });

  it("defines both sides of every mutually exclusive existing pair", () => {
    expect(ACTION_BY_ID["system.aero_disable"].exclusiveGroup).toBe(
      ACTION_BY_ID["restore.aero"].exclusiveGroup,
    );
    expect(ACTION_BY_ID["system.desktop_hide"].exclusiveGroup).toBe(
      ACTION_BY_ID["restore.desktop"].exclusiveGroup,
    );
  });
});
