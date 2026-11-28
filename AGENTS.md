# ccar-study-hub 開発規約

Anthropic 認定資格 **CCAR-F（Foundations）** および **CCAR-P（Professional：2026年12月7日改定版）** の合格を目指す、問題駆動型の学習リポジトリ兼モバイル PWA です。

## リポジトリ構成
- `schemas/question.schema.json` — 問題 JSON の厳密な JSON Schema
- `content/ccaf/` — CCAR-F 問題 JSON（`questions/`）と3分ミニ講義 Markdown（`lectures/`）
- `content/ccap/` — CCAR-P 問題 JSON（`questions/`）とミニ講義 Markdown（`lectures/`）
- `scripts/validate-content.ts` — Schema・ID重複・`multiSelect`整合性・講義リンク切れ検証
- `app/` — Vite + React + TypeScript + Tailwind CSS 製のオフライン対応モバイル PWA
- `docs/references/` — ローカル参照専用の公式試験ガイド PDF（`.gitignore` 除外・コミット禁止）

## コマンド
```bash
npm run validate      # 全問題 JSON と講義リンクを検証（エラー0必須）
npm run dev           # PWA 開発サーバー起動
npm run build         # validate 実行後に app/ を本番ビルド
```

## 作問・設計の一貫原則
1. **決定論 ＞ 確率論**：金銭・セキュリティ・必須順序の遵守はプロンプト強化ではなく、フック（`PostToolUse` / インターセプト）、前提条件ゲート、JSON Schema、`tool_use`、権限制御で決定論的に強制する。
2. **最小で的確な第一手**：過剰な分類器やインフラ追加の前に、ツール説明文の拡充、`nullable` フィールド追加、`.claude/rules/` の glob スコープ化、few-shot 例など低コストで根本原因に効く手を優先する。
3. **負荷と責務の切り分け**：取引上の確定事実（ケースファクト）の分離、サブエージェントへの委譲、大規模レビューのフォーカスパス分割（ローカル分析＋横断統合）、生成側と独立したレビューインスタンスの分離を重視する。

## カスタマイズ運用
- 問題 JSON 編集時は `.agents/rules/question-schema.md` に従う。
- `app/` 配下の UI 実装時は `.agents/rules/app-ui.md` に従う。
- 新規問題・弱点補強問題の追加は `/generate-questions`（`.agents/skills/generate-questions/SKILL.md`）を使用する。
