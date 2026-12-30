import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { toast } from "sonner";
import SearchX from "lucide-react/dist/esm/icons/search-x";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AdminWarning } from "@/components/admin-warning";
import { StartupUpdateCheck } from "@/components/startup-update-check";
import { ThemeProvider } from "@/components/theme-provider";
import { AboutDialog } from "@/components/console/AboutDialog";
import { ActionCard } from "@/components/console/ActionCard";
import { ActionTray, MobileTrayBar } from "@/components/console/ActionTray";
import { AppPickerDialog } from "@/components/console/AppPickerDialog";
import { CategoryRail } from "@/components/console/CategoryRail";
import { ProgressDialog } from "@/components/console/ProgressDialog";
import { ReviewDialog } from "@/components/console/ReviewDialog";
import { SettingsDialog } from "@/components/console/SettingsDialog";
import { TopBar } from "@/components/console/TopBar";
import {
  ACTION_BY_ID,
  ACTION_CATALOG,
  APP_PICKER_ACTION_ID,
  getRegistryTweakCount,
} from "@/data/catalog";
import { CATEGORY_BY_ID } from "@/data/categories";
import { buildAdapterActions } from "@/data/networkActions";
import {
  createRunState,
  executeRun,
  resolveTargets,
  type RunTarget,
} from "@/lib/executor";
import { formatInvokeError } from "@/lib/invoke";
import {
  filterActions,
  groupActionsByCategory,
  normalizeSearchText,
} from "@/lib/search";
import {
  createStandardSelection,
  fillDefaultAppIds,
  readSavedSelection,
  removeAction,
  resolvePickerAppIds,
  sanitizeEntries,
  selectedCountsByCategory,
  setAppPickerSelection,
  toggleAction,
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

function App() {
  const [category, setCategory] = useState<CategoryId>("recommended");
  const [query, setQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [elevated, setElevated] = useState<boolean | null>(null);

  const [initialSaved] = useState(() =>
    readSavedSelection(window.localStorage, ACTION_BY_ID),
  );
  const [previousSelection, setPreviousSelection] = useState<SelectionEntry[] | null>(
    () => (initialSaved && initialSaved.entries.length > 0 ? initialSaved.entries : null),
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

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [progressOpen, setProgressOpen] = useState(false);
  const [appPickerOpen, setAppPickerOpen] = useState(false);
  const [runState, setRunState] = useState<RunState | null>(null);
  const [runId, setRunId] = useState(0);
  const stopRequestedRef = useRef(false);

  const loadDebloatApps = useCallback(async () => {
    setAppsLoading(true);
    setAppsError(null);
    try {
      const list = await invoke<DebloatAppInfo[]>("get_debloat_apps");
      setApps(list);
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
      const list = await invoke<NetworkAdapter[]>("list_network_adapters");
      setAdapters(list);
    } catch (error) {
      setAdaptersError(formatInvokeError(error));
    } finally {
      setAdaptersLoading(false);
    }
  }, []);

  useEffect(() => {
    void invoke<boolean>("is_elevated")
      .then(setElevated)
      .catch(() => setElevated(null));
    void loadDebloatApps();
    void loadAdapters();
  }, [loadAdapters, loadDebloatApps]);

  useEffect(() => {
    if (initialSaved && initialSaved.dropped > 0 && !droppedNoticeShown.current) {
      droppedNoticeShown.current = true;
      toast.message(`前回の選択から ${initialSaved.dropped} 件の項目を除外しました。`);
    }
  }, [initialSaved]);

  const defaultAppIds = useMemo(
    () => apps.filter((app) => app.group === "default").map((app) => app.id),
    [apps],
  );
  const defaultApps = useMemo(
    () => apps.filter((app) => app.group === "default"),
    [apps],
  );
  const appNamesById = useMemo(
    () => Object.fromEntries(apps.map((app) => [app.id, app.displayName])),
    [apps],
  );

  useEffect(() => {
    if (appsLoading || appsError) {
      return;
    }
    setSelected((current) => fillDefaultAppIds(current, defaultAppIds));
    const knownAppIds = new Set(defaultAppIds);
    setPreviousSelection((current) => {
      if (!current) {
        return current;
      }
      const sanitized = sanitizeEntries(current, ACTION_BY_ID, knownAppIds).entries;
      return sanitized.length > 0 ? sanitized : null;
    });
  }, [apps, appsError, appsLoading, defaultAppIds]);

  const actions = useMemo(
    () =>
      [...ACTION_CATALOG, ...buildAdapterActions(adapters)].sort(
        (left, right) => left.order - right.order || left.id.localeCompare(right.id),
      ),
    [adapters],
  );
  const actionsById = useMemo(
    () => Object.fromEntries(actions.map((action) => [action.id, action])),
    [actions],
  );

  const counts = useMemo(
    () => selectedCountsByCategory(selected, actionsById),
    [actionsById, selected],
  );

  const commitSelection = useCallback((next: SelectionEntry[]) => {
    setSelected(next);
    writeSavedSelection(window.localStorage, next);
  }, []);

  const loadStandard = () => {
    const standard = createStandardSelection(ACTION_CATALOG);
    commitSelection(fillDefaultAppIds(standard, defaultAppIds));
  };

  const loadPrevious = () => {
    if (previousSelection) {
      commitSelection(previousSelection);
    }
  };

  const handleToggle = (action: ActionDefinition, checked: boolean) => {
    if (action.id === APP_PICKER_ACTION_ID) {
      if (!checked) {
        commitSelection(removeAction(selected, action.id));
      } else {
        setAppPickerOpen(true);
      }
      return;
    }
    if (checked) {
      commitSelection(toggleAction(selected, action, actionsById));
    } else {
      commitSelection(removeAction(selected, action.id));
    }
  };

  const pickerAppIds = useMemo(
    () => resolvePickerAppIds(selected, defaultAppIds),
    [defaultAppIds, selected],
  );

  const handlePickerConfirm = (appIds: string[]) => {
    commitSelection(setAppPickerSelection(selected, appIds, actionsById));
    setAppPickerOpen(false);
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

  const reviewTargets = useMemo(
    () => resolveTargets(selected, actionsById).targets,
    [actionsById, selected],
  );

  const startRun = async (targets: RunTarget[]) => {
    if (targets.length === 0) {
      return;
    }
    stopRequestedRef.current = false;
    setRunId((current) => current + 1);
    setRunState(createRunState(targets));
    setProgressOpen(true);
    const finalState = await executeRun(targets, {
      onUpdate: setRunState,
      shouldStop: () => stopRequestedRef.current,
    });
    setRunState(finalState);
    const changedNetwork = targets.some(
      ({ action }) =>
        action.invocation.kind === "command" &&
        (action.invocation.command === "enable_dhcp" ||
          action.invocation.command === "enable_dhcp_for_connected_adapters"),
    );
    if (changedNetwork) {
      void loadAdapters();
    }
  };

  const handleReviewConfirm = () => {
    setReviewOpen(false);
    void startRun(reviewTargets);
  };

  const handleRetry = (targets: RunTarget[]) => {
    void startRun(targets);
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

  const displayAction = (action: ActionDefinition): ActionDefinition => {
    if (action.id !== APP_PICKER_ACTION_ID) {
      return action;
    }
    const reason = appsLoading
      ? "読み込み中"
      : appsError
        ? "一覧を取得できません"
        : action.unavailableReason;
    return reason ? { ...action, unavailableReason: reason } : action;
  };

  const selectedIds = useMemo(() => new Set(selected.map((entry) => entry.id)), [selected]);
  const currentCategory = CATEGORY_BY_ID[category];
  const pickerEntry = selected.find((entry) => entry.id === APP_PICKER_ACTION_ID);
  const pickerReady = Boolean(pickerEntry?.appIds && pickerEntry.appIds.length > 0);

  const renderCard = (action: ActionDefinition) => {
    const shownAction = displayAction(action);
    return (
      <ActionCard
        key={action.id}
        action={shownAction}
        selected={selectedIds.has(action.id)}
        appCount={
          action.id === APP_PICKER_ACTION_ID && pickerReady ? pickerEntry?.appIds?.length : undefined
        }
        onToggle={(checked) => handleToggle(action, checked)}
        onEditApps={
          action.id === APP_PICKER_ACTION_ID && pickerReady
            ? () => setAppPickerOpen(true)
            : undefined
        }
      />
    );
  };

  return (
    <ThemeProvider defaultTheme="system" storageKey="stream-settings-theme">
      <TooltipProvider>
        <div className="flex h-screen flex-col overflow-hidden bg-background text-foreground">
          <Toaster />
          <StartupUpdateCheck />
          <AdminWarning elevated={elevated} />
          <TopBar
            query={query}
            onQueryChange={setQuery}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenAbout={() => setAboutOpen(true)}
            elevated={elevated}
            searchInputRef={searchInputRef}
          />

          <div className="flex min-h-0 flex-1">
            <CategoryRail
              current={category}
              counts={counts}
              onSelect={(nextCategory) => {
                setCategory(nextCategory);
                setQuery("");
              }}
            />

            <main className="min-w-0 flex-1 overflow-y-auto p-5 pb-28 lg:p-7 lg:pb-8">
              <div className="mx-auto max-w-4xl">
                <div className="mb-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-bold tracking-tight">
                      {searching ? "検索結果" : currentCategory.label}
                    </h1>
                    <Badge tone="muted">{filteredActions.length}件</Badge>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {searching
                      ? `「${query.trim()}」に一致する項目を、すべてのカテゴリから探しています。`
                      : currentCategory.description}
                  </p>
                </div>

                {appsError ? (
                  <div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-3 text-xs text-amber-900 dark:text-amber-200">
                    <span className="min-w-0 flex-1">
                      アプリ一覧を取得できませんでした：{appsError}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void loadDebloatApps()}
                    >
                      再読み込み
                    </Button>
                  </div>
                ) : null}
                {adaptersError ? (
                  <div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-3 text-xs text-amber-900 dark:text-amber-200">
                    <span className="min-w-0 flex-1">
                      ネットワークアダプターを取得できませんでした：{adaptersError}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void loadAdapters()}
                    >
                      再読み込み
                    </Button>
                  </div>
                ) : null}
                {category === "apps" && appsLoading ? (
                  <p className="mb-4 text-xs text-muted-foreground">アプリ一覧を読み込んでいます…</p>
                ) : null}
                {category === "network" && adaptersLoading ? (
                  <p className="mb-4 text-xs text-muted-foreground">
                    ネットワークアダプターを確認しています…
                  </p>
                ) : null}

                {filteredActions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-16 text-center">
                    <SearchX className="size-8 text-muted-foreground" />
                    <h2 className="mt-3 text-base font-semibold">一致する項目がありません</h2>
                    <p className="mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">
                      {searching
                        ? "別の言葉で検索するか、検索を解除してカテゴリから選んでください。"
                        : "このカテゴリに表示できる項目はありません。"}
                    </p>
                    {searching ? (
                      <Button
                        type="button"
                        variant="outline"
                        className="mt-4"
                        onClick={() => setQuery("")}
                      >
                        検索を解除
                      </Button>
                    ) : null}
                  </div>
                ) : searching ? (
                  <div className="space-y-7">
                    {searchGroups.map((group) => (
                      <section key={group.category} aria-labelledby={`search-group-${group.category}`}>
                        <div className="mb-2.5 flex items-center gap-2">
                          <h2
                            id={`search-group-${group.category}`}
                            className="text-sm font-semibold text-muted-foreground"
                          >
                            {group.label}
                          </h2>
                          <span className="text-xs text-muted-foreground">{group.actions.length}件</span>
                        </div>
                        <ul className="space-y-3">{group.actions.map(renderCard)}</ul>
                      </section>
                    ))}
                  </div>
                ) : (
                  <ul className="space-y-3">{filteredActions.map(renderCard)}</ul>
                )}

                <p className="mt-7 text-center text-[11px] text-muted-foreground">
                  Win11Debloat由来の設定 {getRegistryTweakCount()}項目を追加しています。変更はすべて実行前の確認画面を通ります。
                </p>
              </div>
            </main>

            <ActionTray
              entries={selected}
              actionsById={actionsById}
              hasPrevious={Boolean(previousSelection && previousSelection.length > 0)}
              onRemove={(id) => commitSelection(removeAction(selected, id))}
              onClear={() => commitSelection([])}
              onReview={() => setReviewOpen(true)}
              onLoadStandard={loadStandard}
              onLoadPrevious={loadPrevious}
            />
          </div>

          <MobileTrayBar
            entries={selected}
            actionsById={actionsById}
            onReview={() => setReviewOpen(true)}
          />

          <ReviewDialog
            open={reviewOpen}
            onOpenChange={setReviewOpen}
            targets={reviewTargets}
            appNamesById={appNamesById}
            onConfirm={handleReviewConfirm}
          />
          <ProgressDialog
            key={runId}
            open={progressOpen}
            state={runState}
            onStop={() => {
              stopRequestedRef.current = true;
            }}
            onRetry={handleRetry}
            onClose={() => setProgressOpen(false)}
          />
          <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
          <AboutDialog open={aboutOpen} onOpenChange={setAboutOpen} />
          <AppPickerDialog
            open={appPickerOpen}
            apps={defaultApps}
            selectedIds={pickerAppIds}
            onOpenChange={setAppPickerOpen}
            onConfirm={handlePickerConfirm}
          />
        </div>
      </TooltipProvider>
    </ThemeProvider>
  );
}

export default App;
