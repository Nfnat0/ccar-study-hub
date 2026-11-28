import {
  AlertCircle,
  Check,
  Clock,
  FileSearch,
  Filter,
  Lock,
  Scale,
  Scissors,
  ShieldCheck,
  Sparkles,
  Split,
  X,
  Zap,
} from 'lucide-react';

/**
 * D4-1: 2-Layer Defense (Layer 1: tool_use JSON Schema Syntax vs Layer 2: Semantic Validation & Smart Retry)
 */
export function D4SchemaVsSemantic() {
  return (
    <div className="space-y-3 text-xs">
      {/* Layer 1: Syntax Gate */}
      <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-[var(--ink-primary)] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[var(--correct)]" />
            第1層：tool_use + JSON Schema（構文保証）
          </span>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--correct-bg)] text-[var(--correct-ink)]">
            構文エラー 0%
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="rounded-lg bg-[var(--bg-subtle)]/70 px-2.5 py-2">
            <code className="font-bold text-[var(--accent-ink)]">nullable</code>
            <p className="text-[10px] text-[var(--ink-secondary)] mt-0.5">
              原文にない項目は <code>null</code> を許容し捏造を防止
            </p>
          </div>
          <div className="rounded-lg bg-[var(--bg-subtle)]/70 px-2.5 py-2">
            <code className="font-bold text-[var(--accent-ink)]">&quot;other&quot; + detail</code>
            <p className="text-[10px] text-[var(--ink-secondary)] mt-0.5">
              未知カテゴリを既存 enum へ無理押ししない
            </p>
          </div>
        </div>
      </div>

      {/* Layer 2: Semantic Validator */}
      <div className="rounded-xl bg-[var(--bg-ground)]/70 border border-[var(--border-subtle)] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-[var(--ink-primary)] flex items-center gap-1.5">
            <FileSearch className="w-4 h-4 text-[var(--accent)]" />
            第2層：意味的検証（Schema だけでは防げない矛盾）
          </span>
        </div>

        <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 font-num text-[11px] flex items-center justify-between gap-2 flex-wrap">
          <span>
            <code>stated_total: ¥12,000</code> ≠ <code>calculated: ¥10,500</code>
          </span>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--flag-bg)] text-[var(--flag-ink)]">
            conflict_detected: true
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="rounded-lg bg-[var(--correct-bg)] border border-[var(--correct-border)] p-2.5 space-y-1">
            <span className="font-bold text-[var(--correct-ink)] flex items-center gap-1">
              <Check className="w-3.5 h-3.5" strokeWidth={3} />
              リトライ有効
            </span>
            <p className="text-[10px] text-[var(--ink-primary)] leading-snug">
              計算・形式ミス → <strong>元文書＋失敗JSON＋具体エラー</strong>を添えて再実行
            </p>
          </div>
          <div className="rounded-lg bg-[var(--wrong-bg)] border border-[var(--wrong-border)] p-2.5 space-y-1">
            <span className="font-bold text-[var(--wrong-ink)] flex items-center gap-1">
              <X className="w-3.5 h-3.5" strokeWidth={2.5} />
              リトライ無効
            </span>
            <p className="text-[10px] text-[var(--ink-primary)] leading-snug">
              別紙未提供など<strong>原文に情報が存在しない</strong>場合は <code>null</code> のまま終了
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * D4-2: Sync vs Message Batches API & Multi-Pass PR Review
 */
export function D4BatchVsMultipass() {
  return (
    <div className="space-y-3.5 text-xs">
      {/* Sync vs Batch */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-3 space-y-1.5">
          <span className="font-bold text-[var(--ink-primary)] flex items-center gap-1">
            <Zap className="w-3.5 h-3.5 text-[var(--flag)]" />
            同期 Messages API
          </span>
          <p className="text-[11px] text-[var(--ink-secondary)] leading-snug">
            即時応答必須：PR マージ前チェック・対話・ツールループ
          </p>
        </div>

        <div className="rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] p-3 space-y-1.5">
          <div className="flex items-center justify-between gap-1">
            <span className="font-bold text-[var(--accent-ink)] flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Batches API
            </span>
            <span className="font-num text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--accent)] text-white">
              -50%
            </span>
          </div>
          <p className="text-[11px] text-[var(--ink-primary)] leading-snug">
            最大24h非同期・<code>custom_id</code> 突合。夜間監査・大量抽出向け
          </p>
        </div>
      </div>

      {/* Multi-Pass PR Review */}
      <div className="rounded-xl bg-[var(--bg-ground)]/70 border border-[var(--border-subtle)] p-3.5 space-y-2.5">
        <span className="font-bold text-[var(--ink-primary)] flex items-center gap-1.5">
          <Split className="w-4 h-4 text-[var(--accent)]" />
          大規模 PR（14ファイル）の注意希釈を防ぐマルチパス分割
        </span>

        <div className="rounded-lg bg-[var(--wrong-bg)] border border-[var(--wrong-border)] px-3 py-2 text-[11px] text-[var(--wrong-ink)]">
          <strong>✕ 1パス丸投げ：</strong>ファイルが増えるほど注意力が希釈し、中盤の明白なバグを見落とす
        </div>

        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--correct-border)] p-2.5 space-y-1">
            <span className="font-num text-[10px] font-bold text-[var(--correct-ink)]">
              PASS 1 · ローカル分析
            </span>
            <p className="text-[var(--ink-primary)] leading-snug">
              ファイル単位でバグ・エッジケースを精査（高解像度）
            </p>
          </div>
          <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--correct-border)] p-2.5 space-y-1">
            <span className="font-num text-[10px] font-bold text-[var(--correct-ink)]">
              PASS 2 · 横断統合
            </span>
            <p className="text-[var(--ink-primary)] leading-snug">
              ファイル間のデータフロー・API契約の整合性を検証
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * D5-1: Lost in the Middle U-Curve + Pinned Case Facts Lock Card + Tool Output Trimming
 */
export function D5CaseFactsAndLostMiddle() {
  return (
    <div className="space-y-3.5 text-xs">
      {/* Pinned Case Facts Lock Card */}
      <div className="rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-bold text-[var(--accent-ink)] flex items-center gap-1.5">
            <Lock className="w-4 h-4" />
            永続「ケースファクト」ブロック（要約の外に固定）
          </span>
          <span className="text-[10px] font-bold text-[var(--accent-ink)] shrink-0 whitespace-nowrap">劣化ゼロ ✓</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 font-num text-[10px]">
          <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--accent-border)] px-2 py-1.5">
            <span className="block text-[var(--ink-muted)]">注文ID</span>
            <strong className="text-[var(--ink-primary)]">#ORD-8842</strong>
          </div>
          <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--accent-border)] px-2 py-1.5">
            <span className="block text-[var(--ink-muted)]">確定返金額</span>
            <strong className="text-[var(--ink-primary)]">¥4,800</strong>
          </div>
          <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--accent-border)] px-2 py-1.5">
            <span className="block text-[var(--ink-muted)]">顧客希望期限</span>
            <strong className="text-[var(--ink-primary)]">12/05</strong>
          </div>
        </div>
      </div>

      {/* Lost in the Middle Visual U-Curve + Trimming */}
      <div className="rounded-xl bg-[var(--bg-ground)]/70 border border-[var(--border-subtle)] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-[var(--ink-primary)]">
            コンテキスト注意力の U 字カーブ（Lost in the Middle）
          </span>
        </div>

        {/* Visual attention bar curve */}
        <div className="grid grid-cols-7 gap-1 items-end h-14 px-1 pt-1">
          {[95, 72, 38, 22, 35, 68, 92].map((h, i) => (
            <div key={i} className="flex flex-col items-center gap-1 h-full justify-end">
              <div
                className="w-full rounded-t-md"
                style={{
                  height: `${h}%`,
                  backgroundColor: h < 45 ? 'var(--wrong)' : 'var(--correct)',
                  opacity: h < 45 ? 0.75 : 0.85,
                }}
              />
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between text-[10px] text-[var(--ink-secondary)] px-1">
          <span className="font-bold text-[var(--correct-ink)]">先頭（要約配置 ✓）</span>
          <span className="font-bold text-[var(--wrong-ink)]">中間（見落とし多発！）</span>
          <span className="font-bold text-[var(--correct-ink)]">末尾（直近）</span>
        </div>

        {/* Tool Output Trimming */}
        <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 flex items-center justify-between gap-2 flex-wrap text-[11px]">
          <span className="font-semibold text-[var(--ink-primary)] inline-flex items-center gap-1.5">
            <Scissors className="w-3.5 h-3.5 text-[var(--accent)]" />
            蓄積前トリミング
          </span>
          <span className="font-num text-[var(--ink-secondary)]">
            API生JSON <strong className="text-[var(--wrong)]">40項目</strong> → 必要{' '}
            <strong className="text-[var(--correct)]">5項目</strong> のみ保持
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * D5-2: Calibrated HITL Funnel + Stratified Sampling & Conflicting Source Provenance
 */
export function D5CalibrationAndProvenance() {
  return (
    <div className="space-y-3.5 text-xs">
      {/* HITL Calibration Funnel */}
      <div className="rounded-xl bg-[var(--bg-ground)]/70 border border-[var(--border-subtle)] p-3.5 space-y-2.5">
        <span className="font-bold text-[var(--ink-primary)] flex items-center gap-1.5">
          <Filter className="w-4 h-4 text-[var(--accent)]" />
          確信度キャリブレーション × 層化無作為抽出
        </span>

        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="rounded-lg bg-[var(--flag-bg)] border border-[var(--flag-border)] p-2.5 space-y-1">
            <span className="font-bold text-[var(--flag-ink)]">低確信・矛盾あり</span>
            <p className="text-[10px] text-[var(--ink-primary)] leading-snug">
              人間レビューキューへ優先ルーティング
            </p>
          </div>
          <div className="rounded-lg bg-[var(--correct-bg)] border border-[var(--correct-border)] p-2.5 space-y-1">
            <span className="font-bold text-[var(--correct-ink)]">高確信（自動承認）</span>
            <p className="text-[10px] text-[var(--ink-primary)] leading-snug">
              <strong>層化無作為抽出</strong>で継続監査しドリフト検知
            </p>
          </div>
        </div>
      </div>

      {/* Conflicting Authoritative Sources */}
      <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-3.5 space-y-2">
        <span className="font-bold text-[var(--ink-primary)] flex items-center gap-1.5">
          <Scale className="w-4 h-4 text-[var(--accent)]" />
          複数ソースの数値矛盾：平均・黙殺せず両論並記
        </span>

        <div className="grid grid-cols-2 gap-2 font-num text-[11px]">
          <div className="rounded-lg bg-[var(--bg-subtle)]/70 border border-[var(--border-subtle)] p-2.5">
            <span className="text-[10px] text-[var(--ink-muted)]">Source A · 2025/08</span>
            <p className="font-bold text-[var(--ink-primary)] text-sm mt-0.5">採用率 42%</p>
          </div>
          <div className="rounded-lg bg-[var(--bg-subtle)]/70 border border-[var(--border-subtle)] p-2.5">
            <span className="text-[10px] text-[var(--ink-muted)]">Source B · 2026/02</span>
            <p className="font-bold text-[var(--ink-primary)] text-sm mt-0.5">採用率 38%</p>
          </div>
        </div>

        <div className="rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] px-3 py-2 text-[11px] text-[var(--accent-ink)] flex items-start gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>
            「確立された発見」と「異論のある発見」を分離し、両値＋出典URL＋公開日を明記
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * CCAR-P: 2026-12-07 Revision 7-Domain Proportional Weight Map
 */
export function CcapDomainWeightMap() {
  const domains = [
    { code: 'P1', name: 'Integration', weight: 21, tier: 'high' },
    { code: 'P2', name: 'Solution Design & Architecture', weight: 18, tier: 'high' },
    { code: 'P3', name: 'Evaluation, Testing & Optimization', weight: 17, tier: 'high' },
    { code: 'P4', name: 'Governance, Safety & Risk', weight: 16, tier: 'mid' },
    { code: 'P5', name: 'Claude Models, Prompting & Context', weight: 13, tier: 'mid' },
    { code: 'P6', name: 'Developer Productivity & Enablement', weight: 8, tier: 'low' },
    { code: 'P7', name: 'Stakeholder Comm & Lifecycle', weight: 7, tier: 'low' },
  ];

  return (
    <div className="space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="font-bold text-[var(--ink-primary)] flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-[var(--accent)]" />
          上位3ドメイン（P1–P3）だけで配点の 56%
        </span>
        <span className="font-num text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-ink)]">
          70問 / 120分 / 合格720
        </span>
      </div>

      <div className="space-y-2">
        {domains.map((d) => (
          <div key={d.code} className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-[var(--ink-primary)] truncate">
                <strong className="font-num mr-1.5">{d.code}</strong>
                {d.name}
              </span>
              <span className="font-num font-bold text-[var(--ink-primary)] shrink-0 ml-2">
                {d.weight}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.round((d.weight / 21) * 100)}%`,
                  backgroundColor:
                    d.tier === 'high'
                      ? 'var(--accent)'
                      : d.tier === 'mid'
                      ? 'var(--correct)'
                      : 'var(--ink-muted)',
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
