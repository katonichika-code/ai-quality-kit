# 作問・採点用の任意のコマンド

Python 3.10 以上の標準ライブラリで動作します。ブラウザから自動実行されません。画面から出力した作問依頼または採点依頼の JSON を手元に保存し、adapter の親ディレクトリから実行します。ファイル名は例です。

## 送信前の確認

```sh
python3 adapter/rm_ai.py author.json
python3 adapter/rm_ai.py grade.json
python3 -B -m unittest discover -s adapter -v
```

既定では外部送信も採点もしません。plannedCalls は予定リクエスト数、retained は前回から引き継ぐ件数、missing は空文字または空白だけの答案数です。この確認結果は画面に取り込めません。テストは通信を模擬します。

## 合成データでの実行

公開可能な架空のデータだけを使います。本文・解答例・作問指示に紛れた氏名や取引情報は検出できません。実在の答案、未公開試験、個人情報は使用しないでください。利用権限と費用を確認し、手元の実行環境に OPENAI_API_KEY を設定してください。鍵を画面、JSON、リポジトリに書き込まないでください。

```sh
python3 adapter/rm_ai.py author.json --live --model gpt-4.1-mini -o draft.json
python3 adapter/rm_ai.py grade.json --live --model gpt-4.1-mini -o result.json
```

--live のときだけ OpenAI Responses API に送信します。利用できる構造化出力対応モデルを指定してください。既定モデルは gpt-4.1-mini です。作問は依頼文を1回送ります。採点は設問・与件・科目・題名・解答例・基準と答案1件を順次送ります。ジョブ、版番号、設問・項目・答案のIDは手元で照合します。store は false です。これだけでデータの保存期間ゼロを保証するものではありません。

「［白紙］」だけの答案は送信せず各項目を0点とします。空文字はエラーです。出力先には新しいファイル名を指定します。省略時は標準出力に UTF-8 JSON を返します。作問は下書き、採点は候補です。担当者が事実、配点、別解、引用と理由の整合を確認してから採用します。

## 一部が失敗した場合

終了コード 0 は処理完了、1 はエラーを含む結果を出力済み、2 は入力・設定・作問・ファイル等のエラーです。タイムアウトは通信の待ち時間90秒です。拒否・出力途中・点数範囲外・原文にない引用等も失敗として記録し、0点に置き換えません。自動再送はしません。

```sh
python3 adapter/rm_ai.py grade.json --retry result.json
python3 adapter/rm_ai.py grade.json --retry result.json --live --model gpt-4.1-mini -o retry.json
```

元の採点依頼と同じモデルを使います。成功分を引き継ぎ、エラー分だけ再処理して全件を出力します。ジョブ、モデル名、答案ID集合と既存の点・引用を確認しますが、元の入力の完全一致は保証できません。答案・設問・基準の変更時は新規ジョブでやり直します。結果は全件の処理後に書き出すため、途中で強制終了するとその実行の結果は残りません。再送には追加費用が発生し得ます。

[構造化出力](https://developers.openai.com/api/docs/guides/structured-outputs) ・ [Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create)
