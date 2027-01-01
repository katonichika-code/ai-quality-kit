# 開発事例
[目的別の索引](INDEX.md) ・ [機械可読の入口](manifest.json) ・ [法人RM試験](rm-exam/README.md)

実装前の仮説、問題のある版、当時の判断、反例、現在の限界を含む事例集。特定の結論を正解として再利用しない。実験と本番の境界は [情報管理](../docs/SECURITY.md) を優先する。

- [examples](../examples/README.md) は小さな参照実装・評価用の出発点。
- [docs](../docs) は共通の運用・評価、[skills](../.claude/skills) は作業手順。本事例を自動的に手順化しない。
- case-studies は各案件の変遷と原物、[cross-case](cross-case) は転用候補。案件追加時は専用フォルダを作り、索引とmanifestに追記する。他案件の内容を置換しない。

## [汎用チェックAI](recurring-document-check/README.md)
書類の数量が同じでも単位が変わったら、前の担当者の判断を引き継げるか。[初見課題](recurring-document-check/TASK.md) または [失敗と改善](recurring-document-check/FAILURES.md) から始める。
