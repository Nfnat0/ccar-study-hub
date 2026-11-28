import {
  AlertTriangle,
  BookOpen,
  Check,
  FileCode2,
  FolderGit2,
  GitBranch,
  KeyRound,
  Layers,
  Lock,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';

/**
 * D1-1: Agent Loop (stop_reason traffic switch) + Deterministic PreToolUse/PostToolUse Gatekeeper
 */
export function D1AgentLoopAndHooks() {
  return (
    <div className="space-y-4 text-xs">
      {/* Top: stop_reason Loop Anatomy */}
      <div className="rounded-xl bg-[var(--bg-ground)]/70 border border-[var(--border-subtle)] p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-bold text-[var(--ink-primary)]">
            ① stop_reason で制御する自律ループ
          </span>
          <span className="font-num text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-ink)] shrink-0 whitespace-nowrap">
            Task 1.1
          </span>
        </div>

        {/* Visual Track */}
        <div className="grid grid-cols-1 gap-2">
          <div className="flex items-center gap-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2">
            <span className="w-6 h-6 rounded-full bg-[var(--ink-primary)] text-[var(--bg-surface)] font-num text-[11px] font-bold flex items-center justify-center shrink-0">
              1
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-[var(--ink-primary)]">Claude へメッセージ送信</p>
              <p className="text-[11px] text-[var(--ink-secondary)]">
                レスポンスの <code className="font-semibold">stop_reason</code> を毎回チェック
              </p>
            </div>
          </div>

          {/* Two Branches side-by-side */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] p-2.5 space-y-1.5">
              <div className="flex items-center gap-1 font-bold text-[var(--accent-ink)]">
                <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                <code>&quot;tool_use&quot;</code>
              </div>
              <p className="text-[11px] leading-snug text-[var(--ink-primary)]">
                ツールを実行し <code>tool_result</code> を履歴に追加 → <strong>ループ継続</strong>
              </p>
            </div>

            <div className="rounded-xl bg-[var(--correct-bg)] border border-[var(--correct-border)] p-2.5 space-y-1.5">
              <div className="flex items-center gap-1 font-bold text-[var(--correct-ink)]">
                <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={3} />
                <code>&quot;end_turn&quot;</code>
              </div>
              <p className="text-[11px] leading-snug text-[var(--ink-primary)]">
                推論完了 → <strong>安全にループ終了</strong>して最終回答を返却
              </p>
            </div>
          </div>

          {/* Red Anti-pattern Strip */}
          <div className="rounded-lg bg-[var(--wrong-bg)] border border-[var(--wrong-border)] px-3 py-2 flex items-start gap-2">
            <X className="w-4 h-4 text-[var(--wrong)] shrink-0 mt-0.5" strokeWidth={2.5} />
            <p className="text-[11px] text-[var(--wrong-ink)] leading-snug">
              <strong>破綻例：</strong>「テキストが含まれたら終了」「&quot;完了&quot;を正規表現検出」は、中間説明＋<code>tool_use</code> 同時返却で途中終了する
            </p>
          </div>
        </div>
      </div>

      {/* Bottom: Physical Gatekeeper Shield */}
      <div className="rounded-xl bg-[var(--bg-ground)]/70 border border-[var(--border-subtle)] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="font-bold text-[var(--ink-primary)] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 shrink-0 text-[var(--accent)]" />
            ② フックによる決定論的ゲート（確率論に頼らない）
          </span>
          <span className="font-num text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-ink)] shrink-0 whitespace-nowrap">
            Task 1.4–1.5
          </span>
        </div>

        <div className="space-y-2">
          {/* Case 1: Safe */}
          <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-2.5 flex items-center justify-between gap-2">
            <code className="text-[11px] font-semibold text-[var(--ink-primary)]">
              refund($120)
            </code>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--correct-bg)] text-[var(--correct-ink)] font-bold border border-[var(--correct-border)]">
              Hook 通過 ✓ → 返金API実行
            </span>
          </div>

          {/* Case 2: Blocked */}
          <div className="rounded-lg bg-[var(--wrong-bg)] border border-[var(--wrong-border)] p-2.5 flex items-center justify-between gap-2 flex-wrap">
            <code className="text-[11px] font-semibold text-[var(--wrong-ink)]">
              refund($850) &gt; $500
            </code>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--wrong)] text-white font-bold inline-flex items-center gap-1">
              <ShieldAlert className="w-3 h-3" />
              実行前ブロック → 人間承認へ
            </span>
          </div>

          {/* Case 3: PostToolUse normalization */}
          <div className="rounded-lg bg-[var(--bg-subtle)]/70 border border-[var(--border-subtle)] px-3 py-2 flex items-center justify-between gap-2 flex-wrap text-[11px]">
            <span className="font-semibold text-[var(--ink-secondary)]">
              <code>PostToolUse</code> 正規化
            </span>
            <span className="font-num text-[var(--ink-primary)]">
              <code>1732780800</code> → <code>2024-11-28T08:00Z</code>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * D1-2: Hub-and-Spoke Multi-Agent Context Capsules (Isolation + Explicit Payload Passing)
 */
export function D1HubAndSpokeIsolation() {
  return (
    <div className="space-y-3 text-xs">
      {/* Coordinator Capsule */}
      <div className="rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] p-3 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="font-bold text-[var(--accent-ink)] flex items-center gap-1.5">
            <GitBranch className="w-4 h-4" />
            コーディネーター（司令塔）
          </span>
          <code className="text-[10px] px-2 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--ink-primary)] border border-[var(--border-subtle)]">
            allowedTools: [&quot;Task&quot;]
          </code>
        </div>
        <p className="text-[11px] text-[var(--ink-primary)] leading-snug">
          1回の応答で複数の <code>Task</code> を<strong>並列起動</strong>し、全通信・エラー処理を一元管理
        </p>
      </div>

      {/* Isolation Barrier */}
      <div className="flex items-center gap-2 px-1">
        <div className="flex-1 border-t border-dashed border-[var(--wrong)]/60" />
        <span className="text-[10px] font-bold text-[var(--wrong-ink)] bg-[var(--wrong-bg)] border border-[var(--wrong-border)] px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
          <Lock className="w-3 h-3" />
          会話履歴は自動継承されない（明示的に渡す）
        </span>
        <div className="flex-1 border-t border-dashed border-[var(--wrong)]/60" />
      </div>

      {/* Isolated Parallel Subagent Capsules */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-3 space-y-1.5">
          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--ink-primary)]">
            独立カプセル A
          </span>
          <p className="font-bold text-[var(--ink-primary)]">Web 検索担当</p>
          <p className="text-[11px] text-[var(--ink-secondary)] leading-snug">
            大量の検索ノイズを隔離し、構造化要約のみ返却
          </p>
        </div>

        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-3 space-y-1.5">
          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--ink-primary)]">
            独立カプセル B
          </span>
          <p className="font-bold text-[var(--ink-primary)]">文書分析担当</p>
          <p className="text-[11px] text-[var(--ink-secondary)] leading-snug">
            PDF 読込ログを隔離し、抜粋＋ページ番号を返却
          </p>
        </div>
      </div>

      {/* Structured Payload returned to Synthesis */}
      <div className="rounded-xl bg-[var(--correct-bg)] border border-[var(--correct-border)] p-3 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="font-bold text-[var(--correct-ink)]">
            統合サブエージェントへ渡す構造化ペイロード
          </span>
          <span className="text-[10px] font-bold text-[var(--correct-ink)]">出典保持 ✓</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 text-[10px] font-num">
          <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--correct-border)] px-2 py-1.5 text-center">
            <span className="block font-bold text-[var(--ink-primary)]">本文主張</span>
            <span className="text-[var(--ink-secondary)]">claim</span>
          </div>
          <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--correct-border)] px-2 py-1.5 text-center">
            <span className="block font-bold text-[var(--ink-primary)]">URL / 文書名</span>
            <span className="text-[var(--ink-secondary)]">source</span>
          </div>
          <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--correct-border)] px-2 py-1.5 text-center">
            <span className="block font-bold text-[var(--ink-primary)]">ページ / 日付</span>
            <span className="text-[var(--ink-secondary)]">metadata</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * D2-1: Tool Confusion (25 tools) vs Scoped Tray (4-5 tools) + Structured Error Decision Tree
 */
export function D2ToolScopingAndErrors() {
  return (
    <div className="space-y-4 text-xs">
      {/* Top: Cluttered vs Scoped Tool Tray */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl bg-[var(--wrong-bg)] border border-[var(--wrong-border)] p-3 space-y-2">
          <div className="flex items-center gap-1 font-bold text-[var(--wrong-ink)]">
            <X className="w-3.5 h-3.5" strokeWidth={2.5} />
            <span>ツール混乱（20個超）</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {['get_user', 'lookup_cust', 'analyze_all', 'fetch_data', 'check_v2', '+18個'].map(
              (t) => (
                <span
                  key={t}
                  className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-surface)]/80 text-[var(--wrong-ink)] border border-[var(--wrong-border)]"
                >
                  {t}
                </span>
              )
            )}
          </div>
          <p className="text-[11px] text-[var(--wrong-ink)] leading-snug">
            説明が曖昧＆重複 → 誤選択・コンテキスト圧迫
          </p>
        </div>

        <div className="rounded-xl bg-[var(--correct-bg)] border border-[var(--correct-border)] p-3 space-y-2">
          <div className="flex items-center gap-1 font-bold text-[var(--correct-ink)]">
            <Check className="w-3.5 h-3.5" strokeWidth={3} />
            <span>役割特化（4〜5個）</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {['get_customer', 'lookup_order', 'verify_fact', 'process_refund'].map((t) => (
              <span
                key={t}
                className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--correct-ink)] border border-[var(--correct-border)] font-medium"
              >
                {t}
              </span>
            ))}
          </div>
          <p className="text-[11px] text-[var(--correct-ink)] leading-snug">
            境界条件を <code>description</code> に明記 → 高精度
          </p>
        </div>
      </div>

      {/* Bottom: Structured Error Branching */}
      <div className="rounded-xl bg-[var(--bg-ground)]/70 border border-[var(--border-subtle)] p-3.5 space-y-2.5">
        <span className="font-bold text-[var(--ink-primary)] flex items-center gap-1.5">
          <AlertTriangle className="w-4 h-4 text-[var(--accent)]" />
          MCP レスポンスの正しい3分岐（一律 &quot;Operation failed&quot; はNG）
        </span>

        <div className="space-y-1.5 text-[11px]">
          <div className="rounded-lg bg-[var(--flag-bg)] border border-[var(--flag-border)] px-3 py-2 flex items-center justify-between gap-2 flex-wrap">
            <span>
              <code>isError: true</code> · <code>transient</code> · <code>isRetryable: true</code>
            </span>
            <strong className="text-[var(--flag-ink)]">↻ 自動リトライ可</strong>
          </div>
          <div className="rounded-lg bg-[var(--wrong-bg)] border border-[var(--wrong-border)] px-3 py-2 flex items-center justify-between gap-2 flex-wrap">
            <span>
              <code>isError: true</code> · <code>business</code> · <code>isRetryable: false</code>
            </span>
            <strong className="text-[var(--wrong-ink)]">✕ 再試行せず理由説明</strong>
          </div>
          <div className="rounded-lg bg-[var(--correct-bg)] border border-[var(--correct-border)] px-3 py-2 flex items-center justify-between gap-2 flex-wrap">
            <span>
              <code>isError: false</code> · <code>results: []</code>（0件ヒット）
            </span>
            <strong className="text-[var(--correct-ink)]">✓ 正常な空結果（障害ではない）</strong>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * D2-2: .mcp.json (Team Git) vs ~/.claude.json (Personal) & MCP Resources vs Tools
 */
export function D2McpConfigAndResources() {
  return (
    <div className="space-y-3 text-xs">
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-3 space-y-1.5">
          <div className="flex items-center gap-1.5 font-bold text-[var(--accent-ink)]">
            <FolderGit2 className="w-4 h-4 shrink-0" />
            <span>プロジェクト共有</span>
          </div>
          <code className="block text-[11px] font-bold text-[var(--ink-primary)]">.mcp.json</code>
          <p className="text-[11px] text-[var(--ink-secondary)] leading-snug">
            Git 管理。秘密鍵は直書きせず <code>${'{JIRA_TOKEN}'}</code> で展開
          </p>
        </div>

        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-3 space-y-1.5">
          <div className="flex items-center gap-1.5 font-bold text-[var(--ink-primary)]">
            <KeyRound className="w-4 h-4 shrink-0 text-[var(--flag)]" />
            <span>個人・実験用</span>
          </div>
          <code className="block text-[11px] font-bold text-[var(--ink-primary)]">
            ~/.claude.json
          </code>
          <p className="text-[11px] text-[var(--ink-secondary)] leading-snug">
            ローカル限定。個人トークンや試験サーバーを安全に分離
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl bg-[var(--bg-subtle)]/70 border border-[var(--border-subtle)] p-3 space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-[var(--ink-primary)]">
            <BookOpen className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>MCP Resources</span>
          </div>
          <p className="text-[11px] text-[var(--ink-secondary)] leading-snug">
            読み取り専用カタログ（DBスキーマ・文書一覧）。探索ターンを削減
          </p>
        </div>

        <div className="rounded-xl bg-[var(--bg-subtle)]/70 border border-[var(--border-subtle)] p-3 space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-[var(--ink-primary)]">
            <Wrench className="w-3.5 h-3.5 text-[var(--correct)]" />
            <span>MCP Tools</span>
          </div>
          <p className="text-[11px] text-[var(--ink-secondary)] leading-snug">
            副作用のある実行・動的クエリ（返金処理・チケット作成・検索）
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * D3-1: CLAUDE.md 3-Tier Scope + .claude/rules/ Glob Spotlight
 */
export function D3ConfigHierarchyAndRules() {
  return (
    <div className="space-y-3 text-xs">
      {/* 3-Layer Stack */}
      <div className="rounded-xl bg-[var(--bg-ground)]/70 border border-[var(--border-subtle)] p-3.5 space-y-2">
        <span className="font-bold text-[var(--ink-primary)] flex items-center gap-1.5">
          <Layers className="w-4 h-4 text-[var(--accent)]" />
          CLAUDE.md の3階層（範囲が狭いほど優先・詳細化）
        </span>

        <div className="space-y-1.5">
          <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 flex items-center justify-between gap-2">
            <div>
              <code className="font-bold text-[var(--ink-primary)]">~/.claude/CLAUDE.md</code>
              <span className="block text-[10px] text-[var(--wrong-ink)]">
                個人専用（Git 共有されない → 新人未適用の原因）
              </span>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--ink-secondary)] shrink-0">
              個人
            </span>
          </div>

          <div className="rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] px-3 py-2 flex items-center justify-between gap-2">
            <div>
              <code className="font-bold text-[var(--ink-primary)]">CLAUDE.md / @import</code>
              <span className="block text-[10px] text-[var(--accent-ink)]">
                チーム全員へ常時適用される共有規約
              </span>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--accent)] text-white font-bold shrink-0">
              チーム共有
            </span>
          </div>

          <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 flex items-center justify-between gap-2">
            <div>
              <code className="font-bold text-[var(--ink-primary)]">packages/api/CLAUDE.md</code>
              <span className="block text-[10px] text-[var(--ink-secondary)]">
                特定フォルダ配下でのみ追加読み込み
              </span>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--ink-secondary)] shrink-0">
              局所
            </span>
          </div>
        </div>
      </div>

      {/* Glob Spotlight */}
      <div className="rounded-xl bg-[var(--correct-bg)] border border-[var(--correct-border)] p-3 space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="font-bold text-[var(--correct-ink)] flex items-center gap-1.5">
            <FileCode2 className="w-4 h-4" />
            .claude/rules/ の Glob スポットライト注入
          </span>
          <code className="text-[10px] px-2 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--correct-ink)] border border-[var(--correct-border)]">
            paths: [&quot;**/*.test.tsx&quot;]
          </code>
        </div>
        <div className="grid grid-cols-3 gap-1.5 text-[10px] font-num">
          <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--correct)] px-2 py-1.5 text-center font-bold text-[var(--correct-ink)]">
            auth.test.tsx
            <span className="block text-[9px]">適用 ✓</span>
          </div>
          <div className="rounded-lg bg-[var(--bg-surface)]/50 border border-[var(--border-subtle)] px-2 py-1.5 text-center text-[var(--ink-muted)] opacity-60">
            Header.tsx
            <span className="block text-[9px]">読込スキップ</span>
          </div>
          <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--correct)] px-2 py-1.5 text-center font-bold text-[var(--correct-ink)]">
            cart.test.tsx
            <span className="block text-[9px]">適用 ✓</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * D3-2: Plan Mode + Explore Isolation & CI Independent Reviewer Wall
 */
export function D3PlanVsCiIndependent() {
  return (
    <div className="space-y-3 text-xs">
      {/* Plan Mode vs Direct */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] p-3 space-y-1.5">
          <span className="font-bold text-[var(--accent-ink)] flex items-center gap-1">
            <Search className="w-3.5 h-3.5" />
            プランモード＋Explore
          </span>
          <p className="text-[11px] text-[var(--ink-primary)] leading-snug">
            45ファイル移行・設計判断あり → 探索を隔離し計画合意後に編集
          </p>
        </div>
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-3 space-y-1.5">
          <span className="font-bold text-[var(--ink-primary)] flex items-center gap-1">
            <Terminal className="w-3.5 h-3.5 text-[var(--correct)]" />
            直接実行
          </span>
          <p className="text-[11px] text-[var(--ink-secondary)] leading-snug">
            スタックトレース明確な単一ファイル修正・1行追加は即編集
          </p>
        </div>
      </div>

      {/* CI Independent Review Wall */}
      <div className="rounded-xl bg-[var(--bg-ground)]/70 border border-[var(--border-subtle)] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between flex-wrap gap-1">
          <span className="font-bold text-[var(--ink-primary)]">
            CI 非対話レビュー：生成と審査のインスタンス分離
          </span>
          <code className="text-[10px] px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--accent-ink)]">
            claude -p --output-format json
          </code>
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div className="rounded-lg bg-[var(--wrong-bg)] border border-[var(--wrong-border)] p-2.5 text-center space-y-1">
            <span className="block font-bold text-[var(--wrong-ink)]">生成インスタンス</span>
            <span className="block text-[10px] text-[var(--wrong-ink)]">
              自分の仮定・バイアスが残留（自己審査NG）
            </span>
          </div>

          <div className="flex flex-col items-center gap-0.5 text-[var(--ink-muted)]">
            <Lock className="w-4 h-4 text-[var(--accent)]" />
            <span className="text-[9px] font-bold">分離</span>
          </div>

          <div className="rounded-lg bg-[var(--correct-bg)] border border-[var(--correct-border)] p-2.5 text-center space-y-1">
            <span className="block font-bold text-[var(--correct-ink)] flex items-center justify-center gap-1">
              <UserCheck className="w-3.5 h-3.5" />
              独立レビュー
            </span>
            <span className="block text-[10px] text-[var(--correct-ink)]">
              クリーン視点＋過去指摘で重複防止 ✓
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
