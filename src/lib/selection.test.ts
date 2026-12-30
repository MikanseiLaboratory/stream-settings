import { describe, expect, it } from "bun:test";
import {
  ACTION_BY_ID,
  ACTION_CATALOG,
  APP_PICKER_ACTION_ID,
  buildAdapterActions,
} from "@/data/catalog";
import {
  addAction,
  createStandardSelection,
  fillDefaultAppIds,
  readSavedSelection,
  removeAction,
  sanitizeEntries,
  SELECTION_STORAGE_KEY,
  setAppPickerSelection,
  writeSavedSelection,
} from "@/lib/selection";
import type { NetworkAdapter } from "@/types/actions";

const adapters: NetworkAdapter[] = [
  { id: "adapter-1", name: "Ethernet 1", description: "USB LAN", dhcp_enabled: false, connected: true },
  { id: "adapter-2", name: "Ethernet 2", description: "Onboard LAN", dhcp_enabled: false, connected: false },
];
const adapterActions = buildAdapterActions(adapters);
const mapWithAdapters = {
  ...ACTION_BY_ID,
  ...Object.fromEntries(adapterActions.map((action) => [action.id, action])),
};

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}

describe("selection", () => {
  it("builds standard preset and resolves exclusive conflicts", () => {
    const standard = createStandardSelection(ACTION_CATALOG);
    expect(standard.map((entry) => entry.id)).toEqual(
      ACTION_CATALOG.filter((action) => action.defaultSelected).map((action) => action.id),
    );

    const aero = addAction([], ACTION_BY_ID["system.aero_disable"], ACTION_BY_ID);
    expect(addAction(aero, ACTION_BY_ID["restore.aero"], ACTION_BY_ID).map((e) => e.id)).toEqual([
      "restore.aero",
    ]);

    const bulk = addAction([], ACTION_BY_ID["network.dhcp.connected"], mapWithAdapters);
    const one = addAction(bulk, adapterActions[0], mapWithAdapters);
    const two = addAction(one, adapterActions[1], mapWithAdapters);
    expect(two.map((e) => e.id)).toEqual([adapterActions[0].id, adapterActions[1].id]);
    expect(
      addAction(two, ACTION_BY_ID["network.dhcp.connected"], mapWithAdapters).map((e) => e.id),
    ).toEqual(["network.dhcp.connected"]);
  });

  it("manages app picker payloads and removes entries cleanly", () => {
    const picked = setAppPickerSelection([], ["a", "b", "a"], ACTION_BY_ID);
    expect(picked).toEqual([{ id: APP_PICKER_ACTION_ID, appIds: ["a", "b"] }]);
    expect(setAppPickerSelection(picked, [], ACTION_BY_ID)).toEqual([]);
    expect(removeAction(picked, APP_PICKER_ACTION_ID)).toEqual([]);

    expect(fillDefaultAppIds([{ id: APP_PICKER_ACTION_ID }], ["a", "b"])).toEqual([
      { id: APP_PICKER_ACTION_ID, appIds: ["a", "b"] },
    ]);
  });

  it("sanitizes and round-trips versioned storage", () => {
    const result = sanitizeEntries(
      [
        { id: "input.sticky_keys" },
        { id: "input.sticky_keys" },
        { id: "removed.id" },
        { id: APP_PICKER_ACTION_ID, appIds: ["known", "unknown"] },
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

    const storage = memoryStorage();
    writeSavedSelection(storage, result.entries);
    expect(JSON.parse(storage.getItem(SELECTION_STORAGE_KEY) ?? "{}")).toMatchObject({ version: 1 });
    expect(readSavedSelection(storage, ACTION_BY_ID)?.entries).toEqual(result.entries);

    storage.setItem(SELECTION_STORAGE_KEY, "{bad-json");
    expect(readSavedSelection(storage, ACTION_BY_ID)).toBeNull();
  });
});
