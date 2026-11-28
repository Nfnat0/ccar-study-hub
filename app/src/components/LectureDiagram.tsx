import {
  D1AgentLoopAndHooks,
  D1HubAndSpokeIsolation,
  D2McpConfigAndResources,
  D2ToolScopingAndErrors,
  D3ConfigHierarchyAndRules,
  D3PlanVsCiIndependent,
} from './diagrams/DomainDiagramsA';
import {
  CcapDomainWeightMap,
  D4BatchVsMultipass,
  D4SchemaVsSemantic,
  D5CalibrationAndProvenance,
  D5CaseFactsAndLostMiddle,
} from './diagrams/DomainDiagramsB';

export type DiagramId =
  | 'd1-agent-loop-vs-hooks'
  | 'd1-hub-and-spoke-isolation'
  | 'd2-tool-scoping-and-errors'
  | 'd2-mcp-config-and-resources'
  | 'd3-config-hierarchy-and-rules'
  | 'd3-plan-vs-ci-independent'
  | 'd4-schema-vs-semantic'
  | 'd4-batch-vs-multipass'
  | 'd5-case-facts-and-lost-middle'
  | 'd5-calibration-and-provenance'
  | 'ccap-domain-weight-map';

const DIAGRAM_META: Record<
  DiagramId,
  { title: string; subtitle: string; render: () => React.ReactNode }
> = {
  'd1-agent-loop-vs-hooks': {
    title: '図解：エージェントループ & 決定論的フック',
    subtitle: 'stop_reason 分岐と実行前インターセプトの全体像',
    render: () => <D1AgentLoopAndHooks />,
  },
  'd1-hub-and-spoke-isolation': {
    title: '図解：マルチエージェントのコンテキスト隔離',
    subtitle: 'ハブ＆スポーク型と構造化ペイロード受け渡し',
    render: () => <D1HubAndSpokeIsolation />,
  },
  'd2-tool-scoping-and-errors': {
    title: '図解：ツール配分と構造化エラー設計',
    subtitle: 'ツール混乱の回避と MCP エラー3分岐',
    render: () => <D2ToolScopingAndErrors />,
  },
  'd2-mcp-config-and-resources': {
    title: '図解：MCP 設定スコープと Resources / Tools',
    subtitle: '.mcp.json vs ~/.claude.json の安全な切り分け',
    render: () => <D2McpConfigAndResources />,
  },
  'd3-config-hierarchy-and-rules': {
    title: '図解：CLAUDE.md 3階層と Glob ルール注入',
    subtitle: '設定の適用範囲と .claude/rules/ の条件付き読み込み',
    render: () => <D3ConfigHierarchyAndRules />,
  },
  'd3-plan-vs-ci-independent': {
    title: '図解：Plan Mode 判断と CI 独立レビュー',
    subtitle: '探索の隔離と生成バイアスを断つインスタンス分離',
    render: () => <D3PlanVsCiIndependent />,
  },
  'd4-schema-vs-semantic': {
    title: '図解：構文保証と意味検証の2層防御',
    subtitle: 'nullable / enum 設計とリトライ有効・無効の見極め',
    render: () => <D4SchemaVsSemantic />,
  },
  'd4-batch-vs-multipass': {
    title: '図解：Batch API 選定とマルチパス分割レビュー',
    subtitle: '同期 vs 非同期バッチと大規模PRの注意希釈対策',
    render: () => <D4BatchVsMultipass />,
  },
  'd5-case-facts-and-lost-middle': {
    title: '図解：ケースファクト分離と Lost in the Middle',
    subtitle: '確定事実の固定・U字注意力対策・ツール出力トリミング',
    render: () => <D5CaseFactsAndLostMiddle />,
  },
  'd5-calibration-and-provenance': {
    title: '図解：確信度キャリブレーションと出典保持',
    subtitle: '層化無作為抽出による監査と情報源矛盾の並記',
    render: () => <D5CalibrationAndProvenance />,
  },
  'ccap-domain-weight-map': {
    title: '図解：CCAR-P 7ドメイン配点マップ（12/7改定版）',
    subtitle: '学習優先度が一目でわかる配点ウェイト構成',
    render: () => <CcapDomainWeightMap />,
  },
};

export function getDiagramIdForQuestion(domain: string, taskStatement: string): DiagramId | null {
  if (domain === 'D1') {
    return ['1.2', '1.3', '1.7'].includes(taskStatement)
      ? 'd1-hub-and-spoke-isolation'
      : 'd1-agent-loop-vs-hooks';
  }
  if (domain === 'D2') {
    return ['2.4', '2.5'].includes(taskStatement)
      ? 'd2-mcp-config-and-resources'
      : 'd2-tool-scoping-and-errors';
  }
  if (domain === 'D3') {
    return ['3.4', '3.5', '3.6'].includes(taskStatement)
      ? 'd3-plan-vs-ci-independent'
      : 'd3-config-hierarchy-and-rules';
  }
  if (domain === 'D4') {
    return ['4.5', '4.6'].includes(taskStatement)
      ? 'd4-batch-vs-multipass'
      : 'd4-schema-vs-semantic';
  }
  if (domain === 'D5') {
    return ['5.5', '5.6'].includes(taskStatement)
      ? 'd5-calibration-and-provenance'
      : 'd5-case-facts-and-lost-middle';
  }
  if (domain.startsWith('P')) {
    return 'ccap-domain-weight-map';
  }
  return null;
}

interface LectureDiagramProps {
  id: string;
  compact?: boolean;
}

export function LectureDiagram({ id, compact = false }: LectureDiagramProps) {
  const key = id.trim() as DiagramId;
  const meta = DIAGRAM_META[key];
  if (!meta) return null;

  return (
    <figure
      className={`rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] overflow-hidden ${
        compact ? 'my-2' : 'my-5'
      }`}
    >
      <figcaption className="px-4 py-2.5 bg-[var(--bg-subtle)]/70 border-b border-[var(--border-subtle)]">
        <div className="text-xs font-bold text-[var(--ink-primary)]">{meta.title}</div>
        <div className="text-[11px] text-[var(--ink-secondary)] mt-0.5">{meta.subtitle}</div>
      </figcaption>
      <div className="p-3.5">{meta.render()}</div>
    </figure>
  );
}
