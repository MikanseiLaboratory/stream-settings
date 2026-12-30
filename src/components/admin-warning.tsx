import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { formatActionError, showErrorToast } from "@/lib/invoke";

interface AdminWarningProps {
  elevated: boolean | null;
}

export function AdminWarning({ elevated }: AdminWarningProps) {
  const [dismissed, setDismissed] = useState(false);
  const [relaunching, setRelaunching] = useState(false);

  const relaunch = async () => {
    setRelaunching(true);
    try {
      await invoke("relaunch_as_admin");
    } catch (error) {
      showErrorToast(formatActionError("管理者としての再起動に失敗しました", error));
      setRelaunching(false);
    }
  };

  const open = elevated === false && !dismissed;

  return (
    <Modal
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          setDismissed(true);
        }
      }}
      title="管理者権限がありません"
      className="max-w-md"
      footer={
        <>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setDismissed(true)}
          >
            一般権限で続ける
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={relaunching}
            onClick={() => void relaunch()}
          >
            {relaunching ? "再起動中..." : "管理者として再起動"}
          </Button>
        </>
      }
    >
      <p className="text-[13px] leading-relaxed text-muted-foreground">
        電源設定やWindows Updateなどの変更には管理者権限が必要です。一般権限のまま続けると、一部の項目が失敗します。
      </p>
    </Modal>
  );
}
