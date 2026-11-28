---
name: generate-questions
description: >-
  Generate new CCAR-F or CCAR-P scenario-based study questions and matching mini-lectures
  from the official exam guide PDF and optional exported study logs, then validate all content.
  Use when the user runs /generate-questions or asks to add practice questions, reinforce weak domains,
  or expand lectures.
---

# /generate-questions — 問題＆ミニ講義生成ワークフロー

公式試験ガイドとユーザーの弱点データ（任意）に基づき、スキーマ準拠の新規問題 JSON と対応ミニ講義 Markdown を作成・検証します。

## 手順

1. **要件と入力の確認**
   - 対象試験（`CCAR-F` または `CCAR-P`）、対象ドメイン／タスクステートメント、生成問題数を確認する。
   - ユーザーからアプリでエクスポートした学習ログ JSON が提示された場合、正答率の低いドメイン・タスクステートメント・弱点タグ TOP5 を特定し、それらを重点補強する構成にする。

2. **公式ガイドと既存コンテンツの確認**
   - CCAR-F の場合、`docs/references/Claude_Certified_Architect_-_Foundations_Exam_Guide_Japanese.pdf` の「6. 分野別の詳細な出題目標」と「17. 付録（出題範囲内／出題範囲外のトピック）」を必ず確認する。
   - 既存の `content/<exam>/questions/*.json` を確認し、既存の `id`・出題済みの切り口と重複しないことを確認する。
   - `.agents/rules/question-schema.md` の規約（特に出題範囲外トピックの禁止と `failureMechanism` 必須）を厳守する。

3. **問題 JSON の作成・追記**
   - 対象ドメインのファイル（例：`content/ccaf/questions/d1.json`）に新規問題を追加する。
   - `id` は既存と重複しない連番（例：`ccaf-d1-004`）を採番し、`source` は `"generated"` に設定する。
   - 実務シナリオ（公式6シナリオのいずれか）に基づく設計判断問題とし、**全選択肢**に本番環境での破綻理由または最適理由（`failureMechanism`）を記述する。
   - 複数選択式（`multiSelect: true`）を含める場合は、`isCorrect: true` を2つ以上にし、設問文に選択数を明記する。

4. **対応ミニ講義の作成または補強**
   - 新規問題の `relatedLectureId` が既存の `content/<exam>/lectures/*.md` に存在することを確認する。
   - 新しいトピックで独立した講義が必要な場合は、`content/<exam>/lectures/<id>.md` を3分で読める分量（要点・比較表・コード例付き）で新規作成する。

5. **厳密バリデーションの実行（必須）**
   - ルートディレクトリで以下を実行し、**エラー 0** を確認する：
     ```bash
     npm run validate
     ```
   - エラーが出た場合は修正して再実行し、パスするまで完了としない。

6. **結果の報告**
   - 追加した問題 ID・対象ドメイン・タスクステートメント・関連講義 ID、`npm run validate` の結果を簡潔に報告する。
