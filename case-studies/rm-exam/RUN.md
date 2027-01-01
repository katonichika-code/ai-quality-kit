# 取得と実行
GitHubのHTMLプレビュー上では動作しない。実ブラウザと分離した一時プロファイルで、合成データだけを使う。

```sh
git clone https://github.com/katonichika-code/ai-quality-kit.git
cd ai-quality-kit/case-studies/rm-exam
python3 -m http.server 8000 --bind 127.0.0.1
```

[最新版](http://127.0.0.1:8000/review6/RM-Review6.html) →「採点案を確認する」→原文・水準・引用を照合→保留→再開→修正理由と点を入力して確定→結果と分析→採点案の修正理由→対象答案。新しい試験では先に問題と基準を作成、試行、答案用Excelを生成して取り込む。全員の全問確定前に出力できないことも確認。過去版は [版ごとの入口](README.md) にある相対パスを同じサーバーで開く。端末とオリジン別に保存。別版間でデータを移行しない。

## 機械検査
Linux、Node 24、Python 3.12、bash、sha256sum で実施。依存導入以外は外部通信不要。仮想環境はリポジトリ外に置く。
```sh
python3 -m venv /tmp/rm-exam-venv
. /tmp/rm-exam-venv/bin/activate
python3 -m pip install -r review6/requirements.txt
python3 verify.py
sh verify.sh
```
[verify.sh](verify.sh) は一時コピーに出力する。旧版の失敗表示は [再現表](FAILURES.md) と照合する。全コマンドの終了と不具合の不在は別。新規IDと時刻を含むExcelはバイト比較せず、原文、版、点、対象者を照合。単独で check.sh を実行すると既存出力が変わるため作業コピーで行う。

[ブラウザ受入](http://127.0.0.1:8000/review6/tests/suite.html) の末尾 DONE、[経路比較](http://127.0.0.1:8000/review6/tests/routes.html) の PASS、[旧PPT抽出](http://127.0.0.1:8000/review6/tests/legacy.html) の運賃5点を確認。過去に取得した [受入結果](review6/proof/rm6-suite.txt) と区別する。verify.sh はブラウザを起動しない。HTML版の再生成は review6 内で python3 build.py。評価用スクリプトの --send は実行不要。

初期版の tests/qa.html は dist に同梱して動かす当時の検査用テンプレート。作業コピーの dist に qa.html と qa.js をコピーして使う。exam/baseline.html は before/dist の開始スクリプトを差し替えて比較する。初期版の画面内の配布ZIPリンクは配信時限定。ソースは各版のディレクトリで閲覧できる。検査はMarkdownの相対リンクと引用符付きの静的参照を対象とし、動的に組み立てるURLは網羅しない。
