import { useState } from "react";
import LoaderCircle from "lucide-react/dist/esm/icons/loader-circle";
import Monitor from "lucide-react/dist/esm/icons/monitor";
import Moon from "lucide-react/dist/esm/icons/moon";
import Sun from "lucide-react/dist/esm/icons/sun";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { useTheme } from "@/components/theme-provider";
import { checkAndApplyUpdate } from "@/lib/updater";
import { cn } from "@/lib/utils";

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const themeOptions = [
  { value: "system", label: "システム", description: "Windowsの設定に合わせる", icon: Monitor },
  { value: "light", label: "ライト", description: "明るい背景", icon: Sun },
  { value: "dark", label: "ダーク", description: "暗い背景", icon: Moon },
] as const;

export function SettingsDialog({ open, onOpenChange }: SettingsDialogProps) {
  const { theme, setTheme } = useTheme();
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  const checkForUpdates = async () => {
    setCheckingUpdate(true);
    try {
      await checkAndApplyUpdate({
        notifyWhenLatest: true,
        notifyOnError: true,
      });
    } finally {
      setCheckingUpdate(false);
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="設定"
      description="このアプリの見た目と更新を確認します。"
      footer={
        <Button type="button" onClick={() => onOpenChange(false)}>
          閉じる
        </Button>
      }
    >
      <section aria-labelledby="theme-heading">
        <h3 id="theme-heading" className="text-sm font-semibold">
          テーマ
        </h3>
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          {themeOptions.map((option) => {
            const Icon = option.icon;
            const selected = theme === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => setTheme(option.value)}
                className={cn(
                  "flex flex-col items-start rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selected
                    ? "border-primary bg-accent/60 ring-1 ring-primary/25"
                    : "hover:bg-accent/40",
                )}
              >
                <Icon className="size-4" />
                <span className="mt-2 text-sm font-medium">{option.label}</span>
                <span className="mt-0.5 text-[11px] leading-4 text-muted-foreground">
                  {option.description}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="update-heading" className="mt-6 border-t pt-5">
        <h3 id="update-heading" className="text-sm font-semibold">
          アップデート
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          新しい版があるか確認します。インストール前にもう一度確認します。
        </p>
        <Button
          type="button"
          className="mt-3"
          variant="outline"
          disabled={checkingUpdate}
          onClick={() => {
            void checkForUpdates();
          }}
        >
          {checkingUpdate ? <LoaderCircle className="size-4 animate-spin" /> : null}
          更新を確認
        </Button>
      </section>
    </Modal>
  );
}
