# Stream Settings

## 概要

Stream Settingsは、配信現場や貸与PCのセットアップ・返却作業をまとめて行うWindows向けデスクトップアプリです。
多くの項目で管理者権限が必要なため、管理者として実行して使用します。

## 主な機能

- **一括選択と確認実行**: カテゴリ選択・全項目検索・実行予定の管理を1画面で行い、実行前に変更内容を確認できます。取り消しできない操作には追加確認を求め、失敗した項目だけを再試行できます。
- **電源・更新・システム設定**: 高パフォーマンス電源プラン、スリープ・電源ボタンの無効化、Windows Update延期・自動再起動防止、ウィジェット・通知・効果音の無効化など。
- **ブラウザ・入力・AI設定**: Edge/Chromeの常駐・AI機能停止、マウス加速の無効化、タスクバーへの「タスクの終了」追加など。変更したレジストリ設定は「復元」から既定値へ戻せます。
- **不要アプリの選択削除**: 標準の削除候補から対象を検索・選択して削除できます。Xbox/Game BarやHPプリインストールアプリの一括削除にも対応しています。
- **ネットワーク・配信最適化**: ネットワークのプライベート化、DHCP切替、NDI/OMT・vMix・NVIDIA向け最適化。
- **ツール導入と端末返却**: LocalSend・Chrome・FFmpeg・Tailscale・OMT Community Tools・vMix Utilityの導入、Discord/Chromeログアウト、ダウンロードフォルダ・OBS/vMix設定の初期化。

不要アプリの削除定義・日本語表記および一部レジストリ設定（復元定義を含む）は、[Raphire/Win11Debloat](https://github.com/Raphire/Win11Debloat)（MIT License、commit `8015777d729d02bc698c287143033eed781c436a`）を基にしています。「復元」は変更前のバックアップ復元ではなく、既定値の書き込み・削除を行う操作です。取り消しできない操作の前には、必要なデータを事前にバックアップしてください。

## 開発情報

このアプリは Mikansei Laboratory（未完成成果物研究所）が開発・保守しているオープンソースソフトウェアです。
MIT License のもとで公開されており、無償で利用・改変・再配布できます。詳細は[ライセンス](./LICENSE)をご確認ください。

## ダウンロード

最新リリースは[Releases](https://github.com/MikanseiLaboratory/stream-settings/releases)から入手できます。

## 技術スタック

- **バックエンド**: Rust
- **フロントエンド**: React + TypeScript
- **フレームワーク**: Tauri
- **UI**: Tailwind CSS + Radix UI

## 貢献方法

バグ報告、機能要望、プルリクエストはGitHubリポジトリから受け付けています。

## ライセンス

MIT License
