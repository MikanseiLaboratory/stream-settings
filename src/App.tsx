import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./App.css";
import { invoke } from "@tauri-apps/api/core";
import { toast } from "sonner";
import SearchX from "lucide-react/dist/esm/icons/search-x";
import { Toaster } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { AdminWarning } from "@/components/admin-warning";
import { StartupUpdateCheck } from "@/components/startup-update-check";
import { ThemeProvider } from "@/components/theme-provider";
import { AboutDialog, SettingsDialog } from "@/components/console/AppDialogs";
import { ActionCard } from "@/components/console/ActionCard";
import { ActionTray } from "@/components/console/ActionTray";
import { AppPickerDialog } from "@/components/console/AppPickerDialog";
import { CategoryRail } from "@/components/console/CategoryRail";
import { DhcpAdapterPanel } from "@/components/console/DhcpAdapterPanel";
import { ProgressDialog } from "@/components/console/ProgressDialog";
import { ReviewDialog } from "@/components/console/ReviewDialog";
import { TopBar } from "@/components/console/TopBar";
import {
  ACTION_BY_ID,
  ACTION_CATALOG,
  APP_PICKER_ACTION_ID,
  buildAdapterActions,
} from "@/data/catalog";
import { CATEGORY_BY_ID } from "@/data/categories";
import {
  createRunState,
  executeRun,
  resolveTargets,
  type RunTarget,
} from "@/lib/executor";
import { formatActionError, formatInvokeError, showErrorToast } from "@/lib/invoke";
import { filterActions, groupActionsByCategory, normalizeSearchText } from "@/lib/search";
import {
  addAction,
  createStandardSelection,
  fillDefaultAppIds,
  readSavedSelection,
  removeAction,
  resolvePickerAppIds,
  sanitizeEntries,
  setAppPickerSelection,
  writeSavedSelection,
} from "@/lib/selection";
import type {
  ActionDefinition,
  CategoryId,
  DebloatAppInfo,
  NetworkAdapter,
  RunState,
  SelectionEntry,
} from "@/types/actions";

const DHCP_CONNECTED_ID = "network.dhcp.connected";

function isDhcpAction(action: ActionDefinition): boolean {
  return action.id === DHCP_CONNECTED_ID || action.id.startsWith("network.dhcp.adapter:");
}

function LoadErrorBanner({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 rounded-md border border-amber-600/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
      <span className="min-w-0 flex-1 select-text">{message}</span>
      <Button type="button" size="sm" variant="outline" className="h-7 px-2.5 text-xs" onClick={onRetry}>
        再読み込み
      </Button>
    </div>
  );
}

function ActionGroupSection({
  id,
  heading,
  count,
  children,
}: {
  id: string;
  heading: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id}>
      <div className="mb-1.5 flex items-center justify-between px-0.5">
        <h2 id={id} className="text-xs font-semibold text-muted-foreground">
          {heading}
        </h2>
        <span className="text-[11px] tabular-nums text-muted-foreground">{count}件</span>
      </div>
      <ul className="divide-y rounded-lg border bg-card">{children}</ul>
    </section>
  );
}

function App() {
  const [category, setCategory] = useState<CategoryId>("recommended");
  const [query, setQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [elevated, setElevated] = useState<boolean | null>(null);

  const [initialSaved] = useState(() => readSavedSelection(window.localStorage, ACTION_BY_ID));
  const [previousSelection, setPreviousSelection] = useState<SelectionEntry[] | null>(() =>
    initialSaved?.entries.length ? initialSaved.entries : null,
  );
  const droppedNoticeShown = useRef(false);
  const [selected, setSelected] = useState<SelectionEntry[]>(() =>
    createStandardSelection(ACTION_CATALOG),
  );

  const [apps, setApps] = useState<DebloatAppInfo[]>([]);
  const [appsLoading, setAppsLoading] = useState(true);
  const [appsError, setAppsError] = useState<string | null>(null);

  const [adapters, setAdapters] = useState<NetworkAdapter[]>([]);
  const [adaptersLoading, setAdaptersLoading] = useState(true);
  const [adaptersError, setAdaptersError] = useState<string | null>(null);

  const [dialog, setDialog] = useState<"settings" | "about" | "review" | "picker" | null>(null);
  const [progressOpen, setProgressOpen] = useState(false);
  const [runState, setRunState] = useState<RunState | null>(null);
  const [runId, setRunId] = useState(0);
  const stopRequestedRef = useRef(false);

  const loadDebloatApps = useCallback(async () => {
    setAppsLoading(true);
    setAppsError(null);
    try {
      setApps(await invoke<DebloatAppInfo[]>("get_debloat_apps"));
    } catch (error) {
      setAppsError(formatInvokeError(error));
    } finally {
      setAppsLoading(false);
    }
  }, []);

  const loadAdapters = useCallback(async () => {
    setAdaptersLoading(true);
    setAdaptersError(null);
    try {
      setAdapters(await invoke<NetworkAdapter[]>("list_network_adapters"));
    } catch (error) {
      setAdaptersError(formatInvokeError(error));
    } finally {
      setAdaptersLoading(false);
    }
  }, []);

  const relaunchAsAdmin = useCallback(async () => {
    try {
      await invoke("relaunch_as_admin");
    } catch (error) {
      showErrorToast(formatActionError("管理者としての再起動に失敗しました", error));
    }
  }, []);

  useEffect(() => {
    void invoke<boolean>("is_elevated").then(setElevated).catch(() => setElevated(null));
    void loadDebloatApps();
    void loadAdapters();
  }, [loadAdapters, loadDebloatApps]);

  useEffect(() => {
    if (initialSaved && initialSaved.dropped > 0 && !droppedNoticeShown.current) {
      droppedNoticeShown.current = true;
      toast.message(`前回の選択から利用できない項目を${initialSaved.dropped}件除外しました。`);
    }
  }, [initialSaved]);

  const defaultApps = useMemo(() => apps.filter((app) => app.group === "default"), [apps]);
  const defaultAppIds = useMemo(() => defaultApps.map((app) => app.id), [defaultApps]);
  const appNamesById = useMemo(
    () => Object.fromEntries(apps.map((app) => [app.id, app.displayName])),
    [apps],
  );

  useEffect(() => {
    if (appsLoading || appsError) return;
    setSelected((current) => fillDefaultAppIds(current, defaultAppIds));
    const knownAppIds = new Set(defaultAppIds);
    setPreviousSelection((current) => {
      if (!current) return current;
      const sanitized = sanitizeEntries(current, ACTION_BY_ID, knownAppIds).entries;
      return sanitized.length > 0 ? sanitized : null;
    });
  }, [appsError, appsLoading, defaultAppIds]);

  const adapterActions = useMemo(() => buildAdapterActions(adapters), [adapters]);
  const adapterActionsById = useMemo(
    () => Object.fromEntries(adapterActions.map((action) => [action.id, action])),
    [adapterActions],
  );
  const actions = useMemo(
    () =>
      [...ACTION_CATALOG, ...adapterActions].sort(
        (left, right) => left.order - right.order || left.id.localeCompare(right.id),
      ),
    [adapterActions],
  );
  const actionsById = useMemo(
    () => Object.fromEntries(actions.map((action) => [action.id, action])),
    [actions],
  );

  const commitSelection = useCallback((next: SelectionEntry[]) => {
    setSelected(next);
    writeSavedSelection(window.localStorage, next);
  }, []);

  const handleToggle = (action: ActionDefinition, checked: boolean) => {
    if (action.id === APP_PICKER_ACTION_ID) {
      if (checked) setDialog("picker");
      else commitSelection(removeAction(selected, action.id));
      return;
    }
    commitSelection(
      checked ? addAction(selected, action, actionsById) : removeAction(selected, action.id),
    );
  };

  const filteredActions = useMemo(
    () => filterActions(actions, category, query),
    [actions, category, query],
  );
  const searching = normalizeSearchText(query).length > 0;
  const searchGroups = useMemo(
    () => (searching ? groupActionsByCategory(filteredActions) : []),
    [filteredActions, searching],
  );
  const recommendedStandard = useMemo(
    () => filteredActions.filter((action) => action.defaultSelected),
    [filteredActions],
  );
  const recommendedOptional = useMemo(
    () => filteredActions.filter((action) => !action.defaultSelected),
    [filteredActions],
  );
  const networkGeneralActions = useMemo(
    () => filteredActions.filter((action) => !isDhcpAction(action)),
    [filteredActions],
  );

  const reviewTargets = useMemo(
    () => resolveTargets(selected, actionsById),
    [actionsById, selected],
  );

  const startRun = async (targets: RunTarget[]) => {
    if (targets.length === 0) return;
    stopRequestedRef.current = false;
    setRunId((current) => current + 1);
    setRunState(createRunState(targets));
    setProgressOpen(true);
    const finalState = await executeRun(targets, {
      onUpdate: setRunState,
      shouldStop: () => stopRequestedRef.current,
    });
    setRunState(finalState);
    if (
      targets.some(
        ({ action }) =>
          action.invocation.kind === "command" &&
          (action.invocation.command === "enable_dhcp" ||
            action.invocation.command === "enable_dhcp_for_connected_adapters"),
      )
    ) {
      void loadAdapters();
    }
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;
      if (event.key === "/" && !typing && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const selectedIds = useMemo(() => new Set(selected.map((entry) => entry.id)), [selected]);
  const selectedCountByCategory = useMemo(() => {
    const counts: Partial<Record<CategoryId, number>> = {};
    for (const entry of selected) {
      const action = actionsById[entry.id];
      if (!action) continue;
      counts[action.category] = (counts[action.category] ?? 0) + 1;
      if (action.recommended) counts.recommended = (counts.recommended ?? 0) + 1;
    }
    return counts;
  }, [actionsById, selected]);

  const pickerCount = selected.find((entry) => entry.id === APP_PICKER_ACTION_ID)?.appIds?.length;
  const currentCategory = CATEGORY_BY_ID[category];

  const renderRow = (action: ActionDefinition) => {
    const unavailableReason =
      action.id === APP_PICKER_ACTION_ID
        ? appsLoading
          ? "読み込み中"
          : appsError
            ? "取得エラー"
            : action.unavailableReason
        : action.unavailableReason;
    const shownAction = unavailableReason ? { ...action, unavailableReason } : action;
    return (
      <ActionCard
        key={action.id}
        action={shownAction}
        selected={selectedIds.has(action.id)}
        appCount={action.id === APP_PICKER_ACTION_ID ? pickerCount : undefined}
        onToggle={(checked) => handleToggle(action, checked)}
        onEditApps={
          action.id === APP_PICKER_ACTION_ID && pickerCount
            ? () => setDialog("picker")
            : undefined
        }
      />
    );
  };

  return (
    <ThemeProvider defaultTheme="system" storageKey="stream-settings-theme">
      <div className="flex h-screen flex-col overflow-hidden bg-background text-foreground">
        <Toaster />
        <StartupUpdateCheck />
        <AdminWarning elevated={elevated} />
        <TopBar
          query={query}
          onQueryChange={setQuery}
          onOpenSettings={() => setDialog("settings")}
          onOpenAbout={() => setDialog("about")}
          onRelaunchAdmin={() => void relaunchAsAdmin()}
          elevated={elevated}
          searchInputRef={searchInputRef}
        />

        <div className="flex min-h-0 flex-1">
          <CategoryRail
            current={category}
            onSelect={(next) => {
              setCategory(next);
              setQuery("");
            }}
            selectedCountByCategory={selectedCountByCategory}
          />

          <main className="min-w-0 flex-1 overflow-y-auto px-5 py-4">
            <div className="mx-auto max-w-3xl">
              <div className="mb-3.5 flex items-baseline justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="text-base font-semibold tracking-tight">
                    {searching ? "検索結果" : currentCategory.label}
                  </h1>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {searching ? `「${query.trim()}」の一致項目（全カテゴリ）` : currentCategory.description}
                  </p>
                </div>
                {!searching && category === "network" ? null : (
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                    {filteredActions.length}件
                  </span>
                )}
              </div>

              {category === "apps" && appsError ? (
                <LoadErrorBanner
                  message={`アプリ一覧の取得に失敗しました: ${appsError}`}
                  onRetry={() => void loadDebloatApps()}
                />
              ) : null}
              {category === "apps" && appsLoading ? (
                <p className="mb-3 text-xs text-muted-foreground">アプリ一覧を読み込んでいます...</p>
              ) : null}

              {searching ? (
                filteredActions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-lg border border-dashed bg-card/50 px-6 py-12 text-center">
                    <SearchX className="size-6 text-muted-foreground" />
                    <h2 className="mt-2.5 text-sm font-medium">「{query.trim()}」に一致する項目がありません</h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      別のキーワードで探すか、カテゴリから選んでください。
                    </p>
                    <Button type="button" size="sm" variant="outline" className="mt-3 h-8 text-xs" onClick={() => setQuery("")}>
                      検索をクリア
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {searchGroups.map((group) => (
                      <ActionGroupSection
                        key={group.category}
                        id={`search-group-${group.category}`}
                        heading={group.label}
                        count={group.actions.length}
                      >
                        {group.actions.map(renderRow)}
                      </ActionGroupSection>
                    ))}
                  </div>
                )
              ) : category === "recommended" ? (
                <div className="space-y-4">
                  {recommendedStandard.length > 0 ? (
                    <ActionGroupSection
                      id="recommended-standard"
                      heading="配信PC標準（初期選択）"
                      count={recommendedStandard.length}
                    >
                      {recommendedStandard.map(renderRow)}
                    </ActionGroupSection>
                  ) : null}
                  {recommendedOptional.length > 0 ? (
                    <ActionGroupSection
                      id="recommended-optional"
                      heading="追加でおすすめ"
                      count={recommendedOptional.length}
                    >
                      {recommendedOptional.map(renderRow)}
                    </ActionGroupSection>
                  ) : null}
                </div>
              ) : category === "network" ? (
                <>
                  <ul className="divide-y rounded-lg border bg-card">
                    {networkGeneralActions.map(renderRow)}
                  </ul>
                  <DhcpAdapterPanel
                    adapters={adapters}
                    loading={adaptersLoading}
                    error={adaptersError}
                    bulkAction={ACTION_BY_ID[DHCP_CONNECTED_ID]}
                    adapterActionsById={adapterActionsById}
                    selectedIds={selectedIds}
                    onToggleAction={handleToggle}
                    onRefresh={() => void loadAdapters()}
                  />
                </>
              ) : (
                <ul className="divide-y rounded-lg border bg-card">
                  {filteredActions.map(renderRow)}
                </ul>
              )}
            </div>
          </main>

          <ActionTray
            entries={selected}
            actionsById={actionsById}
            hasPrevious={Boolean(previousSelection?.length)}
            onRemove={(id) => commitSelection(removeAction(selected, id))}
            onClear={() => commitSelection([])}
            onReview={() => setDialog("review")}
            onLoadStandard={() =>
              commitSelection(fillDefaultAppIds(createStandardSelection(ACTION_CATALOG), defaultAppIds))
            }
            onLoadPrevious={() => {
              if (previousSelection) commitSelection(previousSelection);
            }}
          />
        </div>

        <ReviewDialog
          open={dialog === "review"}
          onOpenChange={(open) => setDialog(open ? "review" : null)}
          targets={reviewTargets}
          appNamesById={appNamesById}
          onConfirm={() => {
            setDialog(null);
            void startRun(reviewTargets);
          }}
        />
        <ProgressDialog
          key={runId}
          open={progressOpen}
          state={runState}
          onStop={() => {
            stopRequestedRef.current = true;
          }}
          onRetry={(targets) => void startRun(targets)}
          onClose={() => setProgressOpen(false)}
        />
        <SettingsDialog
          open={dialog === "settings"}
          onOpenChange={(open) => setDialog(open ? "settings" : null)}
        />
        <AboutDialog
          open={dialog === "about"}
          onOpenChange={(open) => setDialog(open ? "about" : null)}
        />
        <AppPickerDialog
          open={dialog === "picker"}
          apps={defaultApps}
          selectedIds={resolvePickerAppIds(selected, defaultAppIds)}
          onOpenChange={(open) => setDialog(open ? "picker" : null)}
          onConfirm={(appIds) => {
            commitSelection(setAppPickerSelection(selected, appIds, actionsById));
            setDialog(null);
          }}
        />
      </div>
    </ThemeProvider>
  );
}

export default App;
