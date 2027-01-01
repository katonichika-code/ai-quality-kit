# 起動・反証
リポジトリ直下から。合成データ専用。過去の依存ライブラリは当時の挙動を再現するため固定。信頼できない入力を開かない。各版で新規ブラウザプロファイルを使用。

```sh
cd case-studies/recurring-document-check
python -m http.server 8000 --bind 127.0.0.1
```
ブラウザで http://127.0.0.1:8000/ に続けて v1/Sashie.html、v2/SashieFlow.html、audit/prior-audit/source/SashieFlow.html、phase2/app/ のいずれかを開く。GitHubのHTML表示では実行されない。[最新デモ](phase2/README.md) の希望額差→Q091→品質比較の順。接続版のみ phase2 で python bridge.py を起動し http://127.0.0.1:8765/ を使う。外部送信は不要。[条件](phase2/docs/bridge.md)。

## 一括再現
Python 3.12、Node 24、openpyxl、Pillow、Tesseractと英語辞書。必要なら仮想環境で python -m pip install openpyxl Pillow。TesseractはOSで用意。鍵不要。上記の事例ディレクトリで実行。
```sh
python replay.py
```
旧3版HTMLの再生成一致、旧判定試験、Excelの読戻し、旧失敗の関数再現、異種202、接続試験、同じ美術館入力で現在版と中間版のログ照合。中間版の終了値1と既知6失敗が再現できた場合だけ再現成功。OCRは環境によりスキップがあり得る。検査時は python -O を使わない。旧ブラウザ操作の再自動化は含まない。[実測](replay.txt)。

## 切り分け
- [旧入力](audit/inputs/) と [旧出力](audit/outputs/) を参照。audit で python tests/verify.py。
- phase2 で node tests/old.cjs、node tests/check.cjs、node tests/blind.cjs。試験による上書きを避けるためコピーで実行。
- 最新の操作記録は [冷蔵便の説明](phase2/docs/validation.md)、[原記録](phase2/proof/p2-record.json)、[Excel](phase2/proof/p2-result.xlsx)。上限5に8を投入した後、4へ差し替える。
- v2 で git apply -R --check early-to-release.patch を確認し、コピーで -R 適用後 python build.py で受付の一つ前の状態を調べられる。
