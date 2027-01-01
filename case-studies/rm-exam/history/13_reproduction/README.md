# 再現手順
ZIP解凍後、12_source が現行。README.md の詳細を参照。旧版は legacy_reference、混在しない。
```sh
cd 12_source
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```
Chromeで http://127.0.0.1:8080/ を開く。架空データのみ。既存端末の保存状態と分離した新しいブラウザプロファイルで試す。試験作成から「未採点12名」などを選択、各問の試行・点検・固定→名簿/答案→一次→二次/裁定→Excel→育成。画面のソース再取得リンクの再帰ZIPを省いたため、ローカル版のそのリンク自体は配布ZIPを置かなければ動かない。
```sh
node tests/adversarial.cjs
node check-cases.cjs
node tests/compare-agents.cjs
python3 -B tests/check_compare.py
node tests/excel.cjs
```
Node24、Python3.10以上。Excel検査はopenpyxlとxlsxwriterが必要。他のコマンドはネットワーク不要。compare-agents は保存済み返却を再検算して observed.js を書き直すだけ。ブラウザQAは tests/qa.html,qa.js,mobile.html を一時的に dist にコピーし /qa.html 等で実行。専用DB・合成データ。
入力資産：dist/cases.js (12名×2問)、dist/probes.js (16件)、tests/blind-input.json (想定点を伏せたもの)、tests/order.json と gradeA/B.json (返却記録)、dist/Control.xlsx・対照業務.xlsx (比較)。AI.md の --send は承認・モデル接続・安全審査が揃うまで実施しない。公開URLは合成データ限定。過去の出典・調査内容の妥当性は第三者が個別に検証。
