# 法人営業RM資格試験の記述式評価
架空の銀行・取引先による開発事例。2026年12月31日〜2027年1月1日の成果を整理した。目的は、銀行の人材開発部が既存資料を再利用し、作問・試行・採点・確定・分析・次回改訂までの総負担を、評価の妥当性と説明可能性を守りながら下げること。**試行版。Excel＋同一AIより優れるという実証はない。**

## 初めて読むとき
1. [現在地と再開条件](STATUS.md) から、実測と未検証を分ける。
2. [実行手順](RUN.md) で最新版を起動。独立評価では先に [入力のみ](review6/lab/paper.json) と [答案](review6/lab/answers.json) を渡し、以下の解説や期待値は見せない。
3. 関心のある行だけを掘り下げる。過去の「現行」「公開」「合格」はその時点の表現。正式な行内ルールは未入手。

|知りたいこと|読む場所|
|---|---|
|何を依頼され、なぜ逸れたか|[公開用依頼とプロンプト](BRIEFS.md)・[開発の時系列](TIMELINE.md)・[当時の自己監査](history/10_開発プロセス自己監査.md)|
|業務・研究・競合の根拠|[業務19工程](history/12_source/buyer.md)・[測定](history/legacy_reference/measure.md)・[製品](history/legacy_reference/products.md)・[追加調査](review6/research/field.md)・[参照実装とSHA](review6/research/tech.tsv)|
|過去の結論を反証する|[失敗の再現表](FAILURES.md)・[変更前後の差分](review6/proof/changes.patch)・[再実行記録](replay.txt)|
|設計と実装を照合する|[主要判断](DECISIONS.md)・[基本設計、ER、操作画面](DESIGN.md)・[先に固定した実験条件](review6/PRIOR.md)・[結果とテスト対応](review6/README.md)|
|自分の案件で使う|[共通化の候補](../cross-case/rm-exam.md)・[公開処理の範囲](PUBLICATION.md)|

## 版ごとの入口
|順|作業コピー|動く入口|コード・データ|
|---|---|---|---|
|1|RM-Studio・語句による仮採点|[index](history/legacy_reference/dist/index.html)|[旧実装](history/legacy_reference/dist)・[限界](history/legacy_reference/tests/RESULTS.md)|
|2|RM-Fieldwork・育成と認定|[index](history/12_source/dist/index.html)|[当時の実装](history/12_source/dist)・[評価の反例](history/12_source/tests)|
|3|RM-Exam・試験中心に復帰|[単体HTML](exam/RM-Exam.html)|[実装](exam/app)・[検証](exam/proof)|
|4|RM-Office・可変基準と版管理|[単体HTML](review6/baseline/RM-Office.html)|[実装](review6/baseline/src)・[仕様](review6/baseline/specs)|
|5|RM-Review6・独立根拠と再作業|[単体HTML](review6/RM-Review6.html)|[最新版](review6/src)・[テスト](review6/tests)・[実験データ](review6/lab)|

GitHub上のHTML表示はソース閲覧用。実行はPCに取得して行う。社内接続、APIキー、顧客データは不要。

![固定案を原文と水準で照合する演習](review6/proof/RM6.jpg)
