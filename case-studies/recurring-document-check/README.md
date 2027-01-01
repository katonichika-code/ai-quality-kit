# Sashie ｜ 反復書類チェックの開発記録

同じ数量でも単位が変わったら、前の担当者の確認を引き継げるか。旧版の実行結果と、その後の二度の修正を追える。合成データ専用。顧客資料や鍵を入れないこと。

1. 初見で評価する場合は [課題](TASK.md) だけを別の評価環境へ渡す。以下には正解が含まれる。
2. 開発再開は [現在地](CURRENT.md) と [設計・ER図](DESIGN.md)。操作は [実行手順](RUN.md)。
3. 判断の検証は [依頼の変遷](BRIEF.md) → [時系列](HISTORY.md) → [選択肢と撤回条件](DECISIONS.md) → [反例](FAILURES.md)。
4. 出所は [公開範囲](PUBLICATION.md)、ファイル一覧は [SHA256SUMS](SHA256SUMS)。

|世代|実物|検証・調査|
|---|---|---|
|初版|[Sashie](v1/Sashie.html)・[ソース](v1/)|[業務](v1/FIELD.md)・[試験](v1/EVALUATION.md)|
|受付を再設計|[Flow](v2/SashieFlow.html)・[ソース](v2/)|[受付実験](v2/experiment.md)・[購買判断](v2/buyer.md)|
|汎用化した旧版|[Flow v3](audit/prior-audit/source/)・[実行HTML](audit/prior-audit/source/SashieFlow.html)|[自己監査](audit/prior-audit/00_README.md)・[追加監査](audit/README.md)・[要求CSV](audit/requirements.csv)|
|第2フェーズ|[アプリ](phase2/app/)・[接続](phase2/bridge.py)・[試験](phase2/tests/)|[仕様](phase2/docs/acceptance.md)・[評価](phase2/docs/validation.md)・[出典と反映](phase2/docs/references.md)|

![合成案件での原文確認](phase2/proof/p2-release.jpg)
