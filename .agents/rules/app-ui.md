---
trigger: glob
globs: app/**
---

# モバイルファースト PWA UI 規約

## 1. アーキテクチャ・オフライン制約
- **バックエンド禁止**：問題 JSON と講義 Markdown はビルド時に `import.meta.glob` で静的バンドルし、実行時の外部 API 呼び出しを行わない。
- **完全オフライン動作**：PWA（`vite-plugin-pwa`）で全アセットをプリキャッシュし、学習状態とテーマ設定は `localStorage` に永続化する。
- **GitHub Pages 対応**：`vite.config.ts` の `base` は本番ビルド時に `/ccar-study-hub/`（または環境変数 `VITE_BASE_PATH`）を使用する。相対パスやハードコードされたルートパス（`/icons/...` 等）は `import.meta.env.BASE_URL` を使う。

## 2. モバイルファースト・操作性
- モバイルでは親指操作を前提とした下部フローティング・ピル型の4タブナビゲーション（`演習` / `復習` / `講義` / `進捗`）を維持し、PC（`md:` 以上）では上部ヘッダー中央にナビゲーションを配置する。
- 主要なタップ対象（選択肢ボタン、タブ、フラグ、次へボタン）は最小高さ `48px` 以上を確保し、iOS のホームインジケーター領域向けに `env(safe-area-inset-bottom)` を考慮する。
- モバイルは `max-w-lg`、タブレット・PC 閲覧時は `md:max-w-3xl lg:max-w-4xl` に中央配置して見やすい余白と文字サイズを確保する。
- タップ時は即座の触覚フィードバック（`.pressable:active`）を返し、`prefers-reduced-motion` および `prefers-reduced-transparency` を尊重する。

## 3. デザインシステム（Warm Editorial Studio — Light / Dark 両対応）
- **トークン駆動**：コンポーネント内に生の 16 進カラーを直書きせず、`app/src/index.css` の CSS カスタムプロパティ（`var(--bg-ground)`, `var(--bg-surface)`, `var(--accent)`, `var(--correct)`, `var(--wrong)`, `var(--flag)` 等）を使用する。
- **Light Mode（Daylight Studio）**：
  - Ground `#F4EFE6` / Surface `#FFFDF9` / Subtle `#ECE5D8` / Border `#E2D9C9`
  - Ink `#181614` / `#5C554C` / Accent `#C85A32`（バーント・テラコッタ）
  - Correct `#1B6B4A` / Failure Mechanism `#B83227` / Review Flag `#B4690E`
- **Dark Mode（Evening Studio）**：`html[data-theme="dark"]`
  - Ground `#13110F` / Surface `#1E1B18` / Subtle `#282420` / Border `#332E29`
  - Ink `#F3EDE2` / `#A9A094` / Accent `#E07248`（ルミナス・テラコッタ）
  - Correct `#34A874` / Failure Mechanism `#E55B4E` / Review Flag `#E5A93C`
- **タイポグラフィ**：大型 KPI や見出し・ブランドタイトルに `Newsreader`（`.font-editorial`）、日本語本文に `Noto Sans JP`、数値に `tabular-nums`（`.font-num`）、インラインコード（`` `...` ``）に `JetBrains Mono` を使用する。
- **回答フィードバック**：回答直後に全選択肢の `failureMechanism` を赤ペン添削スタイルのアノテーションで省略せず表示し、1タップで関連ミニ講義へ遷移できるようにする。
