import { useEffect, useState } from "react";
import { getVersion } from "@tauri-apps/api/app";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { WIN11DEBLOAT_SOURCE } from "@/data/catalog";

interface AboutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function ExternalLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      className="font-medium text-blue-700 underline underline-offset-2 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300"
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
    </a>
  );
}

export function AboutDialog({ open, onOpenChange }: AboutDialogProps) {
  const [version, setVersion] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    void getVersion()
      .then(setVersion)
      .catch(() => {
        setVersion(null);
      });
  }, [open]);

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Stream Settings について"
      description={version ? `バージョン ${version}` : "アプリのバージョンとライセンス情報です。"}
      footer={
        <Button type="button" onClick={() => onOpenChange(false)}>
          閉じる
        </Button>
      }
    >
      <div className="space-y-4 text-sm leading-relaxed">
        <p>
          このソフトウェアは{" "}
          <ExternalLink href="https://github.com/MikanseiLaboratory/stream-settings">
            Mikansei Laboratory
          </ExternalLink>
          によって開発・保守されているフリーソフトウェアです。
        </p>
        <p className="text-muted-foreground">
          MIT Licenseの下で提供されており、無償で使用、複製、変更、配布することができます。詳細は
          <ExternalLink href="https://github.com/MikanseiLaboratory/stream-settings/blob/main/LICENSE">
            ライセンス
          </ExternalLink>
          をご確認ください。
        </p>
        <div className="rounded-lg border bg-muted/30 p-3.5 text-xs leading-relaxed text-muted-foreground">
          <div className="font-semibold text-foreground">Win11Debloatへの帰属</div>
          <p className="mt-1">
            不要アプリの削除、アプリの日本語名と説明、追加した設定項目と既定に戻す手順は、
            <ExternalLink href={WIN11DEBLOAT_SOURCE.repository}>
              Raphire/Win11Debloat
            </ExternalLink>
            （MIT License）を基にしています。参照先コミットは
            <code className="mx-1 rounded bg-background px-1 py-0.5 font-mono text-[11px]">
              {WIN11DEBLOAT_SOURCE.commit.slice(0, 12)}
            </code>
            です。
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          このアプリはWindowsの設定を変更します。実行内容を確認し、必要に応じてバックアップしてから使用してください。
        </p>
      </div>
    </Modal>
  );
}
