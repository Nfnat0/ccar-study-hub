---
trigger: glob
globs: app/**
---

# モバイルファースト PWA UI 規約

## 1. アーキテクチャ・オフライン制約
- **バックエンド禁止**：問題 JSON と講義 Markdown はビルド時に `import.meta.glob` で静的バンドルし、実行時の外部 API 呼び出しを行わない。
- **完全オフライン動作**：PWA（`vite-plugin-pwa`）で全アセットをプリキャッシュし、学習状態は `localStorage` に永続化する。
- **GitHub Pages 対応**：`vite.config.ts` の `base` は本番ビルド時に `/ccar-study-hub/`（または環境変数 `VITE_BASE_PATH`）を使用する。相対パスやハードコードされたルートパス（`/icons/...` 等）は `import.meta.env.BASE_URL` を使う。

## 2. モバイルファースト・操作性
- 親指操作を前提とし、下部固定の4タブナビゲーション（`演習` / `復習` / `講義` / `進捗`）を維持する。
- 主要なタップ対象（選択肢ボタン、タブ、フラグ、次へボタン）は最小高さ `48px` 以上を確保し、iOS のホームインジケーター領域向けに `env(safe-area-inset-bottom)` を考慮する。
- デスクトップ閲覧時でも読みやすい幅（`max-w-lg mx-auto`）に中央配置し、1行の文字数が長くなりすぎないようにする。

## 3. デザインシステム（Architectural Blueprint）
- **カラー**：
  - Ground `#F7F8FA` / Surface `#FFFFFF` / Subtle `#EEF1F6` / Border `#E2E6ED`
  - Primary Ink `#0F172A` / Secondary Ink `#475569`
  - Accent `#0D5C63`（ディープ・ブループリント・ティール）
  - Correct `#15803D`（`#F0FDF4`） / Incorrect・破綻理由 `#B91C1C`（`#FEF2F2`） / Review Flag `#B45309`（`#FFFBEB`）
- **禁止事項**：紫グラデーション、クリーム＋テラコッタ配色、過剰なドロップシャドウ、装飾的な ALL-CAPS ラベル乱用を避ける。
- **タイポグラフィ**：日本語本文は `Noto Sans JP`（`leading-relaxed`）、タイマーやスコア・正答率には `tabular-nums`、コードブロックや CLI フラグのみ等幅フォントを使用する。
- **回答フィードバック**：回答直後に全選択肢の `failureMechanism` を省略せず視認性高く表示し、1タップで関連ミニ講義へ遷移できるようにする。
