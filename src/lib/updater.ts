import { invoke } from '@tauri-apps/api/core';
import { check } from '@tauri-apps/plugin-updater';
import { relaunch } from '@tauri-apps/plugin-process';
import { toast } from 'sonner';
import { formatInvokeError, showErrorToast, showSuccessToast } from '@/lib/invoke';

export type CheckAndApplyUpdateOptions = {
  notifyWhenLatest?: boolean;
  notifyOnError?: boolean;
  /**
   * インストール前に確認ダイアログを出すか。
   * 既定は true。バックグラウンドで勝手に再起動させないため、通常は有効のまま使う。
   */
  confirmBeforeInstall?: boolean;
};

export type CheckAndApplyUpdateResult =
  | { status: 'latest' }
  | { status: 'declined' }
  | { status: 'installed' }
  | { status: 'error'; error: unknown };

export function formatProgress(downloaded: number, total: number): string {
  if (total <= 0) {
    return '更新をダウンロードしています...';
  }
  const percent = Math.min(100, Math.round((downloaded / total) * 100));
  return `更新をダウンロードしています... ${percent}%`;
}

export async function checkAndApplyUpdate(
  options: CheckAndApplyUpdateOptions = {},
): Promise<CheckAndApplyUpdateResult> {
  const {
    notifyWhenLatest = false,
    notifyOnError = true,
    confirmBeforeInstall = true,
  } = options;

  try {
    const update = await check();
    if (!update) {
      if (notifyWhenLatest) {
        showSuccessToast('最新バージョンです');
      }
      return { status: 'latest' };
    }

    if (confirmBeforeInstall) {
      const confirmed = await invoke<boolean>('confirm_update', {
        version: update.version,
        notes: update.body ?? null,
      });
      if (!confirmed) {
        if (notifyWhenLatest) {
          showSuccessToast('更新を見送りました（次回起動時に再確認します）');
        }
        return { status: 'declined' };
      }
    }

    const toastId = 'update-progress';
    let total = 0;
    let downloaded = 0;
    toast.loading('更新をダウンロードしています...', { id: toastId });

    await update.downloadAndInstall((event) => {
      if (event.event === 'Started') {
        total = event.data.contentLength ?? 0;
        toast.loading(formatProgress(downloaded, total), { id: toastId });
      } else if (event.event === 'Progress') {
        downloaded += event.data.chunkLength;
        toast.loading(formatProgress(downloaded, total), { id: toastId });
      }
    });

    toast.success('更新をインストールしました。アプリを再起動します...', { id: toastId });
    await relaunch();
    return { status: 'installed' };
  } catch (error) {
    if (notifyOnError) {
      showErrorToast(`更新に失敗しました: ${formatInvokeError(error)}`);
    }
    return { status: 'error', error };
  }
}
