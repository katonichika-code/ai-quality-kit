# 公開画面と操作資料からの業務比較

左側は資料で確認したこと、右側は本件への適用仮説。製品を契約しての実機試験、デモ動画の視聴、銀行での効果測定は行っていない。版が異なる製品の現行契約での提供範囲も未確認。

|対象・根拠と観察|対象業務への含意・採否|
|---|---|
|[Moodle 問題バンク 4.0](https://docs.moodle.org/400/en/Question_bank) は問題のプレビュー、草稿、タグ、コメント、編集版と利用先を扱う。|作問中の草稿と実施時の版を区別。問題の再利用には事例企業・金額・模範解答の整合確認が必要。|
|[Google ドキュメント比較](https://support.google.com/docs/answer/18512262?hl=en) は差を編集提案にした第三の文書を作る。|二つの原文を残し、同一答案での配点差と合否影響も比較。表現の変更だけでは許容別解の漏れを判定できない。|
|[採点ナビ資料2頁](https://www.kyoikusw.co.jp/wp-content/uploads/2025/04/saiten-navi-and-cloud_202502.pdf#page=2) の画面例でスキャン、設定、短答の格子表示、観点別集計を確認。[YouMark](https://www.yu-jin.co.jp/service/youmark/) も同一設問を並べる。[和泉総合高校の百問繚乱研修記録](https://www2.osaka-c.ed.jp/blog/izumi-t/blog/316633) に教員側の同様の所感あり。|短答の多数同時表示は長文だと前後関係を失いやすい。設問を固定して一件を精読し、前後は番号で選ぶ。研修段階の所感や宣伝の効率化率を期待値に使わない。|
|[Gradescope 採点ガイド](https://guides.gradescope.com/hc/en-us/articles/22249389005709-Grading-submissions-with-rubrics) は数字キー等で観点を選択し、基準編集が採点画面に反映される。[Johns Hopkins 大学の教員向け説明](https://ctei.jhu.edu/tools-and-tech/gradescope/) は答案に対し点と説明を再利用する流れを示す。|評価項目と部分点を隣接させる。資格判定では基準変更を即時反映すると既確定分が混在するため、影響確認・再採点の単位を揃える。|
|[Inspera 採点工程](https://support.inspera.com/hc/en-us/articles/39569919888541-What-is-Grading-Workflows) は先行採点の可視性等を設定。[従来方式の不一致処理](https://support.inspera.com/hc/en-us/articles/360033034992-Resolve-conflicting-marks-Classic-marking) では合意必須の場合、総合評価が同じでも設問別の不一致で確定できない。|多数の担当者に委ねる際は差戻し担当、独立判断の保存、裁定権が必要。少人数の検証はまず原文・項目別の差の確認を優先。|
|[Excel フィルター](https://support.microsoft.com/ja-jp/excel/get-started/filter-data-in-a-range-or-table-in-excel) は条件で行を非表示にし再適用・解除できる。|大量データでは現在の絞り込み件数と全件数を区別。一括処理前に対象を再表示し、非表示行への誤適用を調べる。|
|[Moodle 旧版集計解説](https://docs.moodle.org/test/Quiz_reports) は総点の上位・下位群の項目得点率の差を紹介。|単一試験の低得点を本人の弱点と決めつけず、採点の修正集中、設問条件、母数を先に確認。群の小さい試験で順位付けしない。|
|[SAP SuccessFactors Growth Portfolio](https://help.sap.com/docs/SAP_SUCCESSFACTORS_PLATFORM/e15477b0414b4b25b224a97ad52c12ec/ca73369db57b492198a71e53800d88c0.html?locale=en-US&q=skills&state=PRODUCTION&version=2611) で従業員が属性ごとに熟達度を評価。[Viva Learning](https://learn.microsoft.com/viva/learning/manage-people-skills) はスキル選択から学習コンテンツを提示。|本人の自己評価・実務の観察・試験での行動例は別の証拠。人事評価への自動転記を避け、指導者に演習案と対象観点を渡す。|
|[Khan Academy Writing Coach](https://support.khanacademy.org/hc/en-us/articles/47750153633165-How-do-I-use-Writing-Coach) は下書きを確認し、根拠・説明など観点単位で修正に進める。|再演習では「その返済原資が失われる条件を一つ示す」など一行動を促す。機密の模範解答の開示や試験中の支援は対象外。|

## 日本語での比較用シナリオ（設計検討、ユーザーテスト未実施）

「売上は伸びたが在庫が増え、仕入の先払いも重なった。短期枠を提案する前に在庫の滞留と回収予定を確認する。」に対して「資金需要の特定」「原因を裏付ける確認」「提案の条件」を検討する。

- 作問を全問横長表にすると短い配点の照合が容易だが、「回収予定だけでは満点にしない」という留保を見落とす。設問ごとの本文と基準のまとまりを優先。
- 採点を受験者一人ずつの縦長帳票にすると総点確認に便利だが、直前の設問の印象が残る。多数の答案を格子で並べると「前に」の有無が見づらい。単一答案に対し観点と原文を併読し、対象を明示して次へ進む案を優先。
- 結果の円グラフだけでは、例えば「確認」を 0→2 点に直した理由が別解承認か基準の不備か分からない。分母・修正頻度を併記した表から、該当答案を再確認して研修か基準改訂か決める案を優先。

検証課題は採点時間の中央値だけでなく、割込後の再開位置、未処理の見落とし、異なる版の混在、原文を読まずに確定した割合。現場の端末幅、習熟度、実際の答案長は訪問時に確認する。
