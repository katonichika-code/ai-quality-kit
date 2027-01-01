# 同一答案での接続後評価

rm6 直下で Python 3.9 以上を使う。live.py 自体は通信しない。次の操作は鍵不要。job.json は新規名を使う。

```sh
python lab/live.py selftest
python lab/live.py build job.json
python ai/run.py job.json --model dry-run
```

q.json の段階を順に0・1・2点に変換し、設問名「青葉観光の増車判断」と固定IDを付ける。answers.json の順で a01〜a12。入力のハッシュを依頼IDにする。A.json は比較専用で依頼に含めない。3ファイルを一組で固定する。proof/live.txt は B.json の答案単位の疑義を各項目に転記した模擬応答の再生と故障注入、送信予定件数の確認。実APIの結果や速度・費用を表さない。

## 接続が承認された場合のみ

次の最初の2行は有料通信を伴う。接続先とデータの扱いを確認し、環境変数 OPENAI_API_KEY と MODEL を安全に設定した後に限り、同じ依頼と同じ版の ai/run.py で実施する。各回12件。実行時に生成される .metrics.json も結果と同じ場所に残す。終了値2の部分結果も比較可能。

```sh
python ai/run.py job.json --model "$MODEL" --send --out first.json
python ai/run.py job.json --model "$MODEL" --send --out repeat.json
python lab/live.py score first.json repeat.json
```

依頼・設問・版不一致、未知・重複答案IDは停止。missing は未返却、invalid はエラーや項目・引用等の検査不合格。どちらも0点扱いせず分母から外し、終了値2とする。valid が12未満なら完全な比較とは扱わない。配列の比は分子、分母の順。分母0は評価不能。

- agreement はAとの項目一致、over と under は過大・過小の項目数、major は絶対差2点以上。totalMAE は答案合計点の平均絶対差。differences は不一致答案の出力点。
- detected は項目点に差がある答案のうち疑義が1項目以上付いた数と差のある答案数。missed は見逃し、extraFlags は点が一致した疑義あり答案。Aは比較基準であり、疑義の妥当性は別途人が確認する。
- quotes は検査時に読めた非空引用と加点時の空引用のうち原文に連続一致する非空引用の数と検査対象数。応答自体がエラーなら引用は検査不能。引用の意味は評価しない。
- vsFirst は初回と双方有効な答案での変動。changed は項目点が変化した答案、itemChanges は変化項目数と比較項目数。metrics は呼出時間合計msとトークン総数等。欠測は null。依頼モデル、実応答モデル、プロンプト版、呼出件数を照合してから再現性を判断する。
