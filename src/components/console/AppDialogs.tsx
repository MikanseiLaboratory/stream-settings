import { useEffect, useState } from "react";
import { getVersion } from "@tauri-apps/api/app";
import LoaderCircle from "lucide-react/dist/esm/icons/loader-circle";
import Monitor from "lucide-react/dist/esm/icons/monitor";
import Moon from "lucide-react/dist/esm/icons/moon";
import Sun from "lucide-react/dist/esm/icons/sun";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { useTheme } from "@/components/theme-provider";
import { WIN11DEBLOAT_SOURCE } from "@/data/catalog";
import { checkAndApplyUpdate } from "@/lib/updater";
import { cn } from "@/lib/utils";

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const themeOptions = [
  { value: "system", label: "システム", icon: Monitor },
  { value: "light", label: "ライト", icon: Sun },
  { value: "dark", label: "ダーク", icon: Moon },
] as const;

export function SettingsDialog({ open, onOpenChange }: DialogProps) {
  const { theme, setTheme } = useTheme();
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  const checkForUpdates = async () => {
    setCheckingUpdate(true);
    try {
      await checkAndApplyUpdate({ notifyWhenLatest: true, notifyOnError: true });
    } finally {
      setCheckingUpdate(false);
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="設定"
      description="表示テーマとアプリの更新を管理します。"
      footer={
        <Button type="button" size="sm" onClick={() => onOpenChange(false)}>
          閉じる
        </Button>
      }
    >
      <section aria-labelledby="theme-heading">
        <h3 id="theme-heading" className="text-[13px] font-semibold">
          外観テーマ
        </h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          「システム」を選ぶとWindowsのテーマ設定に従います。
        </p>
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          {themeOptions.map(({ value, label, icon: Icon }) => {
            const selected = theme === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={selected}
                onClick={() => setTheme(value)}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selected
                    ? "border-primary bg-primary/10 text-foreground"
                    : "bg-background text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <Icon className="size-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="update-heading" className="mt-5 border-t pt-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 id="update-heading" className="text-[13px] font-semibold">
              アップデート
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              最新バージョンを確認します。更新が見つかった場合は、インストール前に確認ダイアログが表示されます。
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="shrink-0"
            disabled={checkingUpdate}
            onClick={() => void checkForUpdates()}
          >
            {checkingUpdate ? <LoaderCircle className="size-3.5 animate-spin" /> : null}
            {checkingUpdate ? "確認中..." : "更新を確認"}
          </Button>
        </div>
      </section>
    </Modal>
  );
}

function ExternalLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      className="font-medium text-primary underline underline-offset-2 hover:opacity-80"
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
    </a>
  );
}

export function AboutDialog({ open, onOpenChange }: DialogProps) {
  const [version, setVersion] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    void getVersion()
      .then(setVersion)
      .catch(() => setVersion(null));
  }, [open]);

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Stream Settings について"
      description={version ? `バージョン ${version}` : "バージョン・ライセンス情報"}
      footer={
        <Button type="button" size="sm" onClick={() => onOpenChange(false)}>
          閉じる
        </Button>
      }
    >
      <div className="space-y-3.5 text-[13px] leading-relaxed">
        <p>
          <ExternalLink href="https://github.com/MikanseiLaboratory/stream-settings">
            Mikansei Laboratory
          </ExternalLink>{" "}
          が開発・保守しているオープンソースソフトウェアです。MIT License
          のもとで公開されており、無償で利用・改変・再配布できます（
          <ExternalLink href="https://github.com/MikanseiLaboratory/stream-settings/blob/main/LICENSE">
            ライセンス全文
          </ExternalLink>
          ）。
        </p>

        <div className="rounded-md border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
          <div className="font-semibold text-foreground">サードパーティ帰属（Win11Debloat）</div>
          <p className="mt-1">
            不要アプリの削除定義・日本語表記および一部レジストリ設定（復元定義を含む）は、
            <ExternalLink href={WIN11DEBLOAT_SOURCE.repository}>
              Raphire/Win11Debloat
            </ExternalLink>
            （MIT License、コミット{" "}
            <code className="rounded bg-background px-1 py-0.5 font-mono text-[11px] text-foreground">
              {WIN11DEBLOAT_SOURCE.commit.slice(0, 12)}
            </code>
            ）を基にしています。
          </p>
        </div>

        <p className="text-xs text-muted-foreground">
          本アプリはWindowsのシステム設定を変更します。必要に応じて事前にバックアップを取ったうえでご利用ください。
        </p>
      </div>
    </Modal>
  );
}
