import { describe, expect, it } from "vitest";
import { ACTION_BY_ID, ACTION_CATALOG, APP_PICKER_ACTION_ID } from "@/data/catalog";
import { buildAdapterActions } from "@/data/networkActions";
import {
  addAction,
  createStandardSelection,
  fillDefaultAppIds,
  readSavedSelection,
  removeAction,
  sanitizeEntries,
  SELECTION_STORAGE_KEY,
  setAppPickerSelection,
  toggleAction,
  writeSavedSelection,
} from "@/lib/selection";
import type { NetworkAdapter } from "@/types/actions";

const adapters: NetworkAdapter[] = [
  {
    id: "adapter-1",
    name: "Ethernet 1",
    description: "USB LAN",
    dhcp_enabled: false,
    connected: true,
  },
  {
    id: "adapter-2",
    name: "Ethernet 2",
    description: "Onboard LAN",
    dhcp_enabled: false,
    connected: false,
  },
];
const adapterActions = buildAdapterActions(adapters);
const mapWithAdapters = {
  ...ACTION_BY_ID,
  ...Object.fromEntries(adapterActions.map((action) => [action.id, action])),
};

describe("selection", () => {
  it("builds the standard preset from default-selected actions only", () => {
    const standard = createStandardSelection(ACTION_CATALOG);
    const expected = ACTION_CATALOG.filter((action) => action.defaultSelected).map(
      (action) => action.id,
    );
    expect(standard.map((entry) => entry.id)).toEqual(expected);
    expect(standard.find((entry) => entry.id === APP_PICKER_ACTION_ID)?.appIds).toBeUndefined();
  });

  it("toggles static actions on and off", () => {
    const action = ACTION_BY_ID["input.sticky_keys"];
    const added = toggleAction([], action, ACTION_BY_ID);
    expect(added).toEqual([{ id: action.id }]);
    expect(toggleAction(added, action, ACTION_BY_ID)).toEqual([]);
    expect(removeAction(added, action.id)).toEqual([]);
  });

  it("replaces the other side of an exclusive pair", () => {
    const first = addAction([], ACTION_BY_ID["system.aero_disable"], ACTION_BY_ID);
    const replaced = addAction(first, ACTION_BY_ID["restore.aero"], ACTION_BY_ID);
    expect(replaced.map((entry) => entry.id)).toEqual(["restore.aero"]);

    const tweak = addAction(
      [],
      ACTION_BY_ID["tweak.disable_mouse_acceleration"],
      ACTION_BY_ID,
    );
    const reset = addAction(
      tweak,
      ACTION_BY_ID["tweak.disable_mouse_acceleration.reset"],
      ACTION_BY_ID,
    );
    expect(reset.map((entry) => entry.id)).toEqual([
      "tweak.disable_mouse_acceleration.reset",
    ]);
  });

  it("keeps individual DHCP adapters selectable while excluding the bulk action", () => {
    const bulk = addAction([], ACTION_BY_ID["network.dhcp.connected"], mapWithAdapters);
    const one = addAction(bulk, adapterActions[0], mapWithAdapters);
    expect(one.map((entry) => entry.id)).toEqual([adapterActions[0].id]);
    const two = addAction(one, adapterActions[1], mapWithAdapters);
    expect(two.map((entry) => entry.id)).toEqual([adapterActions[0].id, adapterActions[1].id]);
    const bulkAgain = addAction(two, ACTION_BY_ID["network.dhcp.connected"], mapWithAdapters);
    expect(bulkAgain.map((entry) => entry.id)).toEqual(["network.dhcp.connected"]);
  });

  it("updates or removes the app picker payload", () => {
    const picked = setAppPickerSelection([], ["a", "b", "a"], ACTION_BY_ID);
    expect(picked).toEqual([{ id: APP_PICKER_ACTION_ID, appIds: ["a", "b"] }]);
    const updated = setAppPickerSelection(picked, ["b"], ACTION_BY_ID);
    expect(updated).toEqual([{ id: APP_PICKER_ACTION_ID, appIds: ["b"] }]);
    expect(setAppPickerSelection(updated, [], ACTION_BY_ID)).toEqual([]);
  });

  it("fills only an unresolved app picker payload", () => {
    const filled = fillDefaultAppIds(
      [{ id: APP_PICKER_ACTION_ID }, { id: "input.sticky_keys" }],
      ["a", "b"],
    );
    expect(filled[0]).toEqual({ id: APP_PICKER_ACTION_ID, appIds: ["a", "b"] });
    const custom = [{ id: APP_PICKER_ACTION_ID, appIds: ["b"] }];
    expect(fillDefaultAppIds(custom, ["a", "b"])).toEqual(custom);
  });

  it("drops unknown, duplicate, and malformed saved entries", () => {
    const result = sanitizeEntries(
      [
        { id: "input.sticky_keys" },
        { id: "input.sticky_keys" },
        { id: "removed.in.old.version" },
        { id: APP_PICKER_ACTION_ID, appIds: ["known", "unknown", "known"] },
        { id: APP_PICKER_ACTION_ID, appIds: [] },
        "broken",
      ],
      ACTION_BY_ID,
      new Set(["known"]),
    );
    expect(result.entries).toEqual([
      { id: "input.sticky_keys" },
      { id: APP_PICKER_ACTION_ID, appIds: ["known"] },
    ]);
    expect(result.dropped).toBe(2);
  });

  it("round-trips a versioned saved selection and tolerates corrupt storage", () => {
    const entries = [
      { id: APP_PICKER_ACTION_ID, appIds: ["a"] },
      { id: "input.sticky_keys" },
    ];
    writeSavedSelection(window.localStorage, entries);
    expect(JSON.parse(window.localStorage.getItem(SELECTION_STORAGE_KEY) ?? "{}")).toMatchObject({
      version: 1,
    });
    expect(readSavedSelection(window.localStorage, ACTION_BY_ID)?.entries).toEqual([
      { id: "input.sticky_keys" },
      { id: APP_PICKER_ACTION_ID, appIds: ["a"] },
    ]);

    window.localStorage.setItem(SELECTION_STORAGE_KEY, "{not-json");
    expect(readSavedSelection(window.localStorage, ACTION_BY_ID)).toBeNull();
    window.localStorage.setItem(SELECTION_STORAGE_KEY, JSON.stringify({ version: 2, entries }));
    expect(readSavedSelection(window.localStorage, ACTION_BY_ID)).toBeNull();
  });
});
