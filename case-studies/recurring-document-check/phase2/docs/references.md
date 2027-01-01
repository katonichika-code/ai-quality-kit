# 外部設計資料を受入条件に変換した記録

2027年1月1日、追加開発のための新規調査。旧版開発時の参照を遡って認定しない。対応先 R は [事前受入契約](acceptance.md) の番号。以下の採用は設計上の選択を指す。実装の有無・合否は本アプリのコード、テストと証跡で別に判定する。

## 外部参照版の固定

[Quality Kit](https://github.com/katonichika-code/ai-quality-kit) 公開 main の [配布物](https://codeload.github.com/katonichika-code/ai-quality-kit/zip/refs/heads/main) を取得し ZIP 内のコミット注記 [92c93bb1d694ea53cc3672272d96fe39a773872f](https://github.com/katonichika-code/ai-quality-kit/tree/92c93bb1d694ea53cc3672272d96fe39a773872f) と README の版 0.3（試験導入版）を確認した。取得時点の main が対象。Web の個別ページは一部取得できず、公式配布物を展開して確認した。ZIP SHA-256 は 6423691108bffd045bdb3ac762c376d8d7724fb34c75a7eef210f1fa6c4f4e9a。[46ファイルの全パス・ハッシュ・実行結果](../proof/quality-kit.log)。直下に .claude、docs、examples、tests、tools と .gitignore、CLAUDE.md、README.md、START_HERE.md。スキルは2つ、app-quality/references 下には指定6本のほか design.md、learning.md、output-examples.md。参照物のコピーや社内向け設定のインストールは行っていない。

下表の 1〜10 は本文を展開して確認した。11、12 は両 README、画面 HTML、ドメインと画面の JS、試験を読み、12 の業務仕様・現場メモ・データも確認した。例の両画面はこの調査ではブラウザ操作していない。追加で docs/SECURITY.md、docs/INTEGRATION.md と .claude/agents/app-quality-reviewer.md を確認した。全46ファイルを通読したという意味ではない。

|参照箇所|採用する判断と適用範囲|反証・採用しない点|
|---|---|---|
|1 README.md|評価用の合成案件と設計例の役割を分ける。旧版保存、試験名で新旧を区別|キット自体の効果・社内環境での動作は未測定|
|2 START_HERE.md|先に失敗を再現し、仕様、データ、結果を対応させる。R1〜10|Claude Code・Studio 固有の自動設定を導入しない|
|3 .claude/skills/app-quality/SKILL.md §§1–4|根本の誤りを判断対象・処理・受渡し範囲に分解する。単位違いと意味を別検査にする R1–3|画面だけの注意書きで誤適合を防げると仮定しない|
|4 .claude/skills/quality-review/SKILL.md §§2–5|母集団、実際の実行、出力、人的裁定を独立に確認。R4、R7、R9|合成操作で現場負荷を代弁しない。今回の参照担当も依頼文と既存会話を共有しており盲検者に該当しない|
|5 discovery.md|受領から再提出、内部確認、引渡しを別作業として測る。R6、R10|AI待ち時間短縮を総実働短縮に換算しない|
|6 ux-playbook.md §§2–4、7–8|一覧・詳細、原文、例外抽出の用途を分け、通常・不明・訂正の同条件で比較。R5、R10|未処理と判断待ちを一つの件数にしない|
|7 design-system.md §§1–5|多件比較を軸に一つの主参照を選び、表見出し・文字・余白・フォーカスは画面間で共通化する。R8、R10|固定行高や配色の全面移植はしない|
|8 engineering-playbook.md §§3–7|取得した原本と抽出物、実行入力、結果、出力を区別。確定時に ID の一対一対応と版を検査。R4、R5、R7|AIの有効なJSONも文脈の妥当性は保証しない|
|9 worked-case.md §§2、4、5|訂正時に参照版が変わった確認を解除、依存不明時は広く再検査。R2、R7|教材の法人向け郵送先変更に関する手続・承認条件は移植しない|
|10 trace-study.md|入力・設定・実行・出力を一組で確認し、数値不変で判断が変わる対を置く。R1、R2、R9|全体の差分件数だけで回帰判定しない|
|11 examples/reference-review-workspace|判断対象の値と提出原文の位置を近づけ、保留と人手確認を別記録。R3、R6、R10|確認済みの一部CSVだけを出す仕様は本アプリの全件検算に採用しない|
|12 examples/synthetic-doccheck|仕様と実装、表面的な試験成功と誤出力を照合。R4、R5、R8|数値化したID突合、全頁を連結した根拠検査、確認フラグ単独での確定を避ける|

5〜10 は .claude/skills/app-quality/references/ 配下。今回の本アプリへの反映確認は tests/criteria.txt の対応する R 行と proof の実行証跡を読む。未収録の操作・条件は未検証のまま残す。

### 参照例の独自反証

取得コミットを展開し、ルートから Node.js v24.24.0 で以下を実行。付属試験は4件＋2件通過。さらに下の追加操作で **教材用 synthetic-doccheck** の3つの不整合を確認した。今回開発したアプリの試験成績には算入しない。

```sh
node --test examples/reference-review-workspace/domain.test.mjs examples/synthetic-doccheck/test/smoke.test.mjs
node --input-type=module <<'JS'
import fs from 'node:fs'
import * as demo from './examples/synthetic-doccheck/src/domain.mjs'
const x = JSON.parse(fs.readFileSync('examples/synthetic-doccheck/data/cases.json'))
const rows = demo.getRows(x)
console.log(rows.find(r=>r.id==='1').rule)
const five=rows.find(r=>r.id==='005')
console.log(x.documents[five.id][0].includes(five.evidence.quote),demo.evidenceMatches(five,x))
const three=rows.find(r=>r.id==='003')
demo.confirm(three,x)
console.log(demo.canExport(three))
console.log(demo.createCsv(rows))
JS
```

|期待|実測|本アプリの反証条件|
|---|---|---|
|ID 1 は旧版 R1。001 は R2|両方 R2|ゼロ埋めを保った文字列で突合。異なるIDの同一視を拒否|
|005の引用は指定1頁にない|全頁検索で真|根拠を原本・版・頁またはシートの範囲に限定|
|003のタイムアウトは人の確認だけでは出力不可|確認後、出力可|項目の完了と最終判断を別条件にする|

## 公式デザイン・業務画面調査

下記は公開資料の読取・掲載画面の観察。製品にログインした比較操作や顧客の時間実測は行っていない。画像は出典へリンクし、製品画面を転載しない。

|一次情報と確認深度|プロジェクトへの設計判断|
|---|---|
|[IBM Carbon Data table](https://carbondesignsystem.com/components/data-table/usage/) 文書、表のサイズと展開・行操作|多件属性比較の主参照。対象、状態、差異の列に絞り、長文を詳細側へ。情報を隠す場合は元項目に戻れることをR10で検査|
|[デジタル庁 テーブル](https://design.digital.go.jp/dads/components/table/accessibility/) 解説と[結合を解消した日本語の表画像](https://design.digital.go.jp/dads/images/components/table/accessibility/table_accessibility_1_ok.png)を目視|見出しを表内の結合行にしない。入力の結合セルの意味と表示上の見出しを混同せず、欠落を勝手に補わない。R5、R8|
|[Fluent 2 Layout](https://fluent2.microsoft.design/layout) 関連要素の距離、余白体系の解説|原文・単位・版を近接させ、案件の確定と項目判断の操作を視覚的に分離。4px系は基本案、すべての寸法に強制しない|
|[Primer DataTable](https://primer.style/product/components/data-table/) 公開の表と列幅設定例|ID・金額等の短い固定値と日本語の説明の幅を分ける。ライブラリ追加は不要|
|[GitHub Spec Kit](https://github.com/github/spec-kit) README|要求、実装計画、試験、差異の再検査を分ける。CLIを導入せずR番号で追跡|
|[LegalOn 契約審査](https://www.legalontech.com/jp/products/review) の[画面](https://www.legalontech.com/jp/_astro/cta_demo._Pxc2ybq_2dH5di.webp)と[リスク提案例](https://www.legalontech.com/jp/_astro/ui1.DUAepJey_2vSjBz.webp)を目視|条文と右側の指摘、重要度、解決件数が隣接。中央の案内が原文を一部覆う例もある。審査中の文章を隠さず、専門判断を外部修正依頼に直結させない。R3、R6|
|[UiPath Classic Validation Station](https://docs.uipath.com/activities/other/latest/document-understanding/classic-validation-station) および[フィールド選択](https://docs.uipath.com/action-center/automation-cloud/latest/user-guide/validation-station-field-filters) 操作マニュアル|画像と抽出テキストを区別、対象絞り込み時も母数を把握できるようにする。別途の設定・文書分類が必要なことも競合評価に含める。R5、R10|
|[Power Query](https://support.microsoft.com/ja-jp/excel/get-started/import-from-an-excel-table) 操作手順|入力表を保持したまま変換後の結果を試す考え方。基準候補と採用版の間に実データ試行を置く。R8、R9|
|[GitHub Pull Request Review](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/reviewing-proposed-changes-in-a-pull-request) の[差分設定画面](https://docs.github.com/assets/cb-109516/images/help/pull_requests/diff-settings-menu.png)を目視|統合差分と左右比較の切替、既読件数とレビュー確定が別。レビューの有無だけで業務適合にせず、更新の影響と実際の判定を見せる。R2、R9|

## R10の比較手順と反証条件

同一版・同じ異種202項目を使い、表示方法を変えるたびに同じ開始状態へ復帰。課題は①一致して見える異単位の項目を探す ②両資料の版と該当記載を確認 ③内部保留または要修正を記録 ④次項目へ移動 ⑤一覧に戻り誤った対象の更新がないことを照合。追加課題は、例外一覧に表示されない通常適合の抜き取り、改訂後の但し書きの判読、未処理件数の識別。

|候補|支持される状況|撤回判断|
|---|---|---|
|全項目表|同じ列で一括見比べ、通常適合の抜取|長い原文で表が崩れる、対象の選び違いが出る|
|原本中心|長い但し書きや脚注・青字の前後関係を追える|複数書類の往復や頁移動が増え、未処理を見失う|
|例外中心|少数の失敗・不備・内部判断から着手|自動適合の抜取経路がない、重大な偽適合を発見できない|

クリック、スクロール、画面遷移、誤対象、復帰可否、原本までの操作、未処理の残数を別々に記録。操作スクリプトが目的のIDを知るなら測れるのは到達操作の費用。発見力や理解度は、未知案件の正解を隠して担当者に操作を依頼し、順序を入れ替えて測る。安全違反のある案を少ない操作数で優位にしない。これは比較基準であり操作結果ではない。
