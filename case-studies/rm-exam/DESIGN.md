# 基本設計　実装から復元したReview6の境界
事後の構造説明。保存単位は試験のオブジェクト一つで、以下は論理関係。関係DB、ユーザー管理、分散ジョブ、ロール別権限を実装した図ではない。

```mermaid
erDiagram
 EXAM ||--o{ QUESTION : qs
 EXAM ||--o{ PERSON : people
 QUESTION ||--|{ CRITERION : criteria
 CRITERION ||--|{ LEVEL : levels
 PERSON ||--o{ ANSWER : submits
 QUESTION ||--o{ ANSWER : qid
 ANSWER ||--o{ MARK : marks
 CRITERION ||--o{ MARK : cid
 ANSWER ||--o{ PROPOSAL : proposal
 ANSWER ||--o| CONFIRMATION : confirmed
 EXAM ||--o| JOB : pending
 JOB }o--o{ ANSWER : targetIds
 EXAM ||--o{ RUN : runs
 EXAM ||--o{ REVISION : history
 EXAM ||--o{ NOTE : notes
```

|所有者・実装|何を保持し、いつ更新するか|
|---|---|
|[storage](review6/src/storage.js)・[application](review6/src/application.js)|試験IDと rev。ブラウザのIndexedDB。画面 V を sessionStorage、問題下書き D と採点編集 temp をメモリに分離。閲覧で業務版を更新しない。操作開始時のepoch・対象・版・編集参照を確認し複製を保存。保存済みの保留と未保存の入力は別物|
|[domain](review6/src/domain.js)|設問id・v、資料info、問題prompt、解答例model、採点項目id、得点別levels、任意の満点要件proof。答案id・v・person・qid・qv・text。表示順から識別しない。受付後の設問本文変更は複製へ誘導。改訂時は旧設問・答案をhistoryに残し、水準とproofが同じ項目の評点だけ維持し再確認|
|[exchange](review6/src/exchange.js)・[外部処理](review6/ai/run.py)|依頼jobId、examId、依頼時rev、対象ids。ローカルに設問全体と答案入力のスナップショットを保有。応答は採点案proposalへ。項目別points・quote・reason・uncertainから人の編集用marksを別作成。AIに追加確認欄を代筆させない|
|[review](review6/src/review.js)・[decision](review6/src/decision.js)|承認時は水準内の点・加点引用・必須箇所support・必要な判断memoを確認。confirmedに原文・対象・版・採点内容を固定。追加根拠の意味や記録者の真正性は保証しない|
|[insights](review6/src/insights.js)・[pages](review6/src/pages.js)|確定済みかつ案のある集合を対象に項目ID別の上方・下方修正を数える。母集団全体の成績とは異なる。次回メモは採点依頼の入力に含めない|

## 評定と出力
```mermaid
stateDiagram-v2
 [*] --> 未採点
 未採点 --> 確認待ち : 有効な案
 未採点 --> 編集中 : 手動
 確認待ち --> 編集中 : 修正
 編集中 --> 保留
 保留 --> 編集中
 確認待ち --> 確定 : 人が確認
 編集中 --> 確定 : 人が確認
 確定 --> 未採点 : 個別再採点
 確定 --> 再確認 : 基準改訂で評点維持
 再確認 --> 編集中
 再確認 --> 確定
```
主要経路の抜粋。未処理・失敗・対象外・変更済みは処理報告であり0点を意味しない。採点依頼の照合は [scope](review6/tests/scope.cjs)、出力の破損反例は [recheck](review6/tests/recheck.cjs)。全件の名簿×設問、重複、版、原文、評点、メモと確定記録を照合してから得点と明細を生成。前版の一部を明細末尾に付すが全履歴の代替ではない。

## 画面を比べる
|目的|比較用の画面・コード|読む際の注意|
|---|---|---|
|作問|[左右](review6/baseline/evidence/office5-split.jpg)・[集中](review6/baseline/evidence/office5-focus.jpg)・[差分](review6/baseline/evidence/office5-diff.jpg)・[編集](review6/src/author.js)|資料と基準を往復。PPTは表を候補化し、図と注記は出典から人が確認。数値整合や妥当な別解の完全検出は未実装|
|採点|[個別](review6/baseline/evidence/office5-review.jpg)・[2名](review6/baseline/evidence/office5-pair.jpg)・[項目](review6/baseline/evidence/office5-item.jpg)・[満点根拠](review6/proof/RM6.jpg)|個別・2名・項目・要確認優先の比較は [操作ログ](review6/proof/rm6-routes.txt)。基準との照合は [別検査](review6/tests/v6.js)。表示位置と速度・理解度を混同しない|
|分析|[集計](review6/baseline/evidence/office5-results.jpg)・[明細](review6/baseline/evidence/office5-detail.jpg)・[方向別の戻り先](review6/src/insights.js)|修正理由を開き、該当答案・元の引用・確定条件から問題または基準の修正候補を選ぶ。少数例から人材の能力を断定しない|

過去画面はその版の画像。最新CSSは [共通](review6/src/style.css)・[作問](review6/src/author.css)。 [試行処理](review6/src/rubric.js)、[教材](review6/src/demo.js)、[演習](review6/src/pilot.js)、[外部接続の契約](review6/ai/contract.md) を分けて読む。
