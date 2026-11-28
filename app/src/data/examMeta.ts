import type { ExamId, ExamMeta } from '../types';

export const EXAM_META: Record<ExamId, ExamMeta> = {
  'CCAR-F': {
    id: 'CCAR-F',
    title: 'CCAR-F',
    subtitle: 'Foundations（60問 / 120分 / 合格720）',
    officialQuestionCount: 60,
    officialDurationMinutes: 120,
    passingScore: 720,
    domains: [
      {
        code: 'D1',
        name: 'エージェント型アーキテクチャとオーケストレーション',
        weight: 27,
        tasksRange: '1.1〜1.7',
      },
      {
        code: 'D2',
        name: 'ツール設計とMCP統合',
        weight: 18,
        tasksRange: '2.1〜2.5',
      },
      {
        code: 'D3',
        name: 'Claude Codeの設定とワークフロー',
        weight: 20,
        tasksRange: '3.1〜3.6',
      },
      {
        code: 'D4',
        name: 'プロンプトエンジニアリングと構造化出力',
        weight: 20,
        tasksRange: '4.1〜4.6',
      },
      {
        code: 'D5',
        name: 'コンテキスト管理と信頼性',
        weight: 15,
        tasksRange: '5.1〜5.6',
      },
    ],
    scenarios: [
      'カスタマーサポート解決エージェント',
      'Claude Codeによるコード生成',
      'マルチエージェントリサーチシステム',
      'Claudeによる開発者の生産性向上',
      '継続的インテグレーションのためのClaude Code',
      '構造化データ抽出',
    ],
  },
  'CCAR-P': {
    id: 'CCAR-P',
    title: 'CCAR-P',
    subtitle: 'Professional 12/7改定版（70問 / 120分 / 合格720）',
    officialQuestionCount: 70,
    officialDurationMinutes: 120,
    passingScore: 720,
    domains: [
      { code: 'P1', name: 'Integration', weight: 21 },
      { code: 'P2', name: 'Solution Design & Architecture', weight: 18 },
      { code: 'P3', name: 'Evaluation, Testing & Optimization', weight: 17 },
      { code: 'P4', name: 'Governance, Safety & Risk Management', weight: 16 },
      { code: 'P5', name: 'Claude Models, Prompting & Context Engineering', weight: 13 },
      { code: 'P6', name: 'Developer Productivity & Operational Enablement', weight: 8 },
      { code: 'P7', name: 'Stakeholder Communication & Lifecycle Management', weight: 7 },
    ],
    scenarios: [],
  },
};

export function getDomainMeta(exam: ExamId, domainCode: string) {
  return EXAM_META[exam].domains.find((d) => d.code === domainCode);
}
