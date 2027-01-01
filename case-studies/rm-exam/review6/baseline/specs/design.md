# 操作設計と比較の読み方

## 今回の参照と反映
[共通リポジトリ](https://github.com/katonichika-code/ai-quality-kit) は今回の作業で既定ブランチから再取得。表示版0.3。対象ファイルの識別子は research/references.tsv。リポジトリ本体の転載はしない。

|参照|判断に使ったこと|反映|
|---|---|---|
|README、START_HERE|合成環境と実導入を分離|旧版保存、外部通信を既定で無効化、check.sh|
|app-quality、discovery|事務局が確認する対象と既存手段から価値を検討|名簿照合、作問経路、value の改善Excel対照|
|quality-review|不変であるべきデータ、反例と証拠を先に決める|tests/independent.cjs、recheck.cjs の変更前後|
|ux-playbook、reference-review-workspace のREADMEとindex|一覧・原文・判断を近接。作業状態と機械の出力を分ける|review の一覧、paper、criterion、decide。原本未処理の手動評価も必要なので機械の案は必須にしない|
|design-system|既存製品名を品質基準にせず役割を定義|style.css、ui.js、author.css、幅の検査|
|engineering-playbook|出力の成立条件からデータを決める|domain.release、exchange.resultBook、export.py|
|worked-case|例外時の移動先と責任区分を具体化|保留・再確認・原文差替。郵送先変更の規程は移植しない|
|trace-study|受付母集団から対象と結果を照合|job.ids、report、原文と確認版の検算。recheckで旧ひな型を拒否|

[Spec Kit](https://github.com/github/spec-kit) の仕様と計画、作業の切り分けを参考に、実装前の条件と後から加えた反例を分離した。専用CLIの導入はしていない。以下は今回の公式資料の調査と適用判断。製品の実操作・契約機能の比較と区別する。

- [Carbon Data table](https://www.carbondesignsystem.com/building-blocks/core/components/data-table/guidelines) の表全体に対する操作と行操作の分離を採用。Excel出力を分析表の上に置き、各人数セルから対象だけ開く。
- [Primer Action list](https://primer.style/product/components/action-list/accessibility/) を参考に絞込を文字で示し件数と検索フォーカスを保持。[Fluent 2 Toolbar](https://fluent2.microsoft.design/components/web/react/core/toolbar/usage/) から関連操作をまとめた。狭い幅では一覧を隠して検索・前後移動を残す。独自のツールバーキー体系は導入しない。
- [デジタル庁のテキストエリア](https://design.digital.go.jp/dads/components/textarea/) を参照し、事例・解答の長文用と得点別の短文用を分けた。長い引用では拡張できる。
- [Gradescopeの再採点](https://guides.gradescope.com/hc/en-us/articles/22237994239885-Managing-Regrade-Requests) と [GitHubの変更レビュー](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/reviewing-proposed-changes-in-a-pull-request) から対象と判断の単位を限定し、改訂前後を並べる方針。業務規程を同じと仮定しない。旧調査の国内採点例や他業種は research/products.md。

## 実装した部品と原則
基盤は独自の日本語業務UI。白い作業面、紺の見出し、青の主操作・選択、黄の確認、赤の停止、緑の確定を文字と併用。本文14px/1.6、答案16px/1.95、補足13px、主見出し22px。列間16px、パネル20pxを狭幅で10/14pxに縮小。選択・フォーカスを区別。空状態では登録先、保存中は操作抑止、失敗時は上部に理由、未完なら出力不可。読込進捗の連続表示やスクリーンリーダー適合は未検証。

|部品|入出力・状態所有者|検証|
|---|---|---|
|ui の btn / select / table / pill / upload|ラベルと選択肢からHTML。イベントは呼出元へ渡す。業務保存なし|suite・routesで複数ページを操作|
|author の view / criterion|Dを編集、編集方式・参照項目は下書きごとのWeakMap。保存をapplicationへ渡す|extended・routes|
|review の paper / criterion / decide|答案と項目から引用強調・配点・理由を描画、選択はV、変更はtemp、保存はsaveMark|suite・routes・extended|
|pages の difference / trial / analysis / jump|原案・改訂・試行・確定結果を読み、比較と答案選択へ。集計は確定のみ|custom・extended・routes|

## 操作比較
旧版の自動試験も再実行。3人2問の連続12クリック、横断15クリックだが個別へ戻る手順を含む。新版の単一タスクとは直接差し引かない。新規比較は同じ第1問、R-001、同じ訂正と完了条件。モード選択後から計測。DOMイベント数でスクロールや探索、目線の測定は含まない。tests/routes.html と evidence/office5-routes.txt を参照。

|作業|実測|判断|
|---|---|---|
|3項目目の1点条件を直し保存|並列2クリックと入力1、項目別3クリックと入力1|作問時は問題と条件を同時編集。基準レビューでは解答を固定して項目を選ぶ|
|2点を1点にして理由記録・確定|答案別、2名、要確認優先はいずれも2クリックと入力1|連続を初期値にし、対比したい時だけ2名。要確認優先は順序変更。精度の保証はない|
|同じ修正を項目別で完了|3クリック、選択1、入力1。別画面への移動なし。全4方式で他の23答案は不変|項目の横断照合には使える。1人を完了するには全項目確認が必要で追加操作がある|
|確定済みR-001へ戻る|項目別2クリック、明細1クリック|番号既知なら明細。原因探索は分母、得点別条件、訂正理由のある項目別を先に示す|

画像は evidence/old.jpg（前回の記録）、rmo-first.jpg（初回）、office5-final.jpg（最終）、office5-split / focus / diff / pair / item / results / detail の各jpg。作問・比較・分析画像は最終の再採点メニュー追加前。試験中に見つけた重複表示を除き、各水準参照と要確認の対象名を表示。7幅の比較は500名2問で4方式を切り替え、答案表示と文書幅を確認。1920×1080、1366×768、1024・951・950・768・640幅。500名全員を人手操作したわけではない。実ブラウザの拡大率変更はショートカットで確認できず、640幅は表示領域を狭めた代替のみ。

## 次の検証判断
実担当者でExcel・改善Excel・汎用AI併用・アプリ手動・案先行・別採点後照合を同じ記録要件で比較する。開始前に合議済みの独立評定と別解、境界、見逃せない誤りを固定し、未知の誤案位置と順序を入れ替える。準備、読解、修正、転記、再提出、AI待機を別計測。重大誤確定、対象漏れ、出力不一致があれば効率と相殺しない。実務時間や再作業が減らなければ、差分確認と基準変換に絞ったExcel併用案に戻る。
