# CCAR-P（2026年12月7日改定版）試験ブループリント概要

> Claude Certified Architect – Professional（CCAR-P）2026年12月7日改定版の試験構造と7ドメイン配点一覧です。問題は `/generate-questions` で随時追加できます。

## 試験概要

| 項目 | 仕様 |
|---|---|
| 問題数 | 70問（採点対象 60問 ＋ 非採点プリテスト 10問） |
| 試験時間 | 120分 |
| 合格基準 | スケールスコア 720（100〜1,000） |

## 改定後 7ドメインと配点比率

```diagram
ccap-domain-weight-map
```

| コード | ドメイン名 | 配点 |
|---|---|---|
| `P1` | Integration | 21% |
| `P2` | Solution Design & Architecture | 18% |
| `P3` | Evaluation, Testing & Optimization | 17% |
| `P4` | Governance, Safety & Risk Management | 16% |
| `P5` | Claude Models, Prompting & Context Engineering | 13% |
| `P6` | Developer Productivity & Operational Enablement | 8% |
| `P7` | Stakeholder Communication & Lifecycle Management | 7% |

## 問題の追加方法

チャットで `/generate-questions` を実行し、対象ドメイン（例：`P1` Integration）と問題数を指定することで、`content/ccap/questions/p1.json` 〜 `p7.json` へスキーマ検証済みの問題を追加できます。
