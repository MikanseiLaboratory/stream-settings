import {
  Bell,
  Download,
  Globe,
  LogOut,
  Monitor,
  MousePointer2,
  Network,
  Package,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Star,
  type LucideIcon,
} from "lucide-react";
import type { ActionCategoryId, CategoryId } from "@/types/actions";

export interface CategoryDefinition {
  id: CategoryId;
  label: string;
  description: string;
  icon: LucideIcon;
}

export const CATEGORIES: CategoryDefinition[] = [
  {
    id: "recommended",
    label: "おすすめ",
    description: "配信PCに追加でおすすめする設定です。「配信PC標準」の項目は実行予定から確認できます。",
    icon: Star,
  },
  {
    id: "updates",
    label: "更新と再起動",
    description: "配信中の再起動や、勝手なソフトの導入を抑えます。",
    icon: RefreshCw,
  },
  {
    id: "system",
    label: "電源とシステム",
    description: "電源、ストレージ、デスクトップの見え方を整えます。",
    icon: Monitor,
  },
  {
    id: "background",
    label: "通知とバックグラウンド",
    description: "配信に割り込む通知や、裏で動き続けるものを減らします。",
    icon: Bell,
  },
  {
    id: "privacy",
    label: "プライバシーとAI",
    description: "テレメトリや提案、AI機能を止めます。",
    icon: ShieldCheck,
  },
  {
    id: "input",
    label: "入力と操作",
    description: "キーボードやマウスの誤操作を防ぎ、アプリを復旧しやすくします。",
    icon: MousePointer2,
  },
  {
    id: "browsers",
    label: "ブラウザ",
    description: "EdgeとChromeの常駐やAI機能を抑えます。",
    icon: Globe,
  },
  {
    id: "apps",
    label: "アプリ",
    description: "不要なアプリの削除と、配信アプリ向けの最適化です。",
    icon: Package,
  },
  {
    id: "network",
    label: "ネットワーク",
    description: "会場のネットワークになじむ設定と、映像向けの最適化です。",
    icon: Network,
  },
  {
    id: "install",
    label: "インストール",
    description: "配信現場で使うツールを導入します。",
    icon: Download,
  },
  {
    id: "cleanup",
    label: "端末返却",
    description: "貸与PCを返す前に、アカウントや配信設定を片付けます。",
    icon: LogOut,
  },
  {
    id: "restore",
    label: "復元",
    description: "変更した設定を既定に戻します。",
    icon: RotateCcw,
  },
];

export const ACTION_CATEGORIES = CATEGORIES.filter(
  (category): category is CategoryDefinition & { id: ActionCategoryId } =>
    category.id !== "recommended",
);

export const CATEGORY_BY_ID = Object.fromEntries(
  CATEGORIES.map((category) => [category.id, category]),
) as Record<CategoryId, CategoryDefinition>;

export const ACTION_CATEGORY_ORDER: ActionCategoryId[] = ACTION_CATEGORIES.map(
  (category) => category.id,
);
