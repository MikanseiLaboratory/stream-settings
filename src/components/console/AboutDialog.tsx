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
      className="font-medium text-primary underline underline-offset-2 hover:opacity-80"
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
          <div className="font-semibold text-foreground">
            サードパーティ帰属（Win11Debloat）
          </div>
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
