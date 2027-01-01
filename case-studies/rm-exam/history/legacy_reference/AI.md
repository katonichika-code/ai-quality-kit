# 人が確認するための実モデル連携

Web画面は通信を伴わない語句判定を使う。ai.py は別プロセスで動かす1設問・1答案単位の比較検証用CLI。ブラウザにAPIキーを保存せず、採点記録や合否を更新しない。標準出力は成功時に限り、画面の grade と同順の [{score, quote, reason, flag}, …] 形式のJSONを返す。--request のみ送信予定の本文を返す。以下はPython 3.10以上、標準ライブラリのみ。rm直下で実行する。

## 通信せずに試す

```sh
python3 ai.py --request < tests/input.json
python3 ai.py --response tests/response.json < tests/input.json
python3 -B tests/check_ai.py
```

input.json はUTF-8の {"q":設問,"text":"答案"}。設問には prompt、criteria が必須。title、info（事例資料）、model（解答例）は任意。criteria は label、full、partial、max の配列。max は正の偶数。受験者の氏名やIDは含めない。外側の余分なキーは拒否し、設問内は指定項目だけを転送する。自由記述欄の機密情報は自動除去されない。

response.json は実応答と同じ形に手書きした架空データ。--response 実測は4点と1点。自動検査では正常データと異常16条件を確認し、全件で期待通りの受付・拒否を確認した。非通信の試験でありモデル性能やAPIとの相互運用を実証するものではない。

## 明示的に外部接続する場合のみ

モデル、接続先、入力範囲、利用料、送信と保存に関する組織の承認がある環境でのみ実施する。実答案の使用は想定していない。環境変数 RM_API_KEY は承認済みシークレット管理機構から注入する。ソース、ブラウザ、コマンド履歴には書かない。RM_CHAT_URL は既定で https://api.openai.com/v1/chat/completions 。変更する場合は専用の資格情報と承認済みのHTTPS完全URLを対にして確認する。転送先へのリダイレクトは拒否する。RM_MODEL は既定で gpt-5.4。Bearer 認証、Chat Completions、strictなJSON Schemaと store=false に対応するモデル・接続先が必要。store=false だけでは契約上の非保持を保証しない。

```sh
python3 ai.py --send < tests/input.json
```

--send は実際にネットワーク送信し、料金が発生し得る。この開発検証では実行していない。タイムアウト設定は90秒、応答読込上限は100万バイト。接続失敗時に自動再送しない。エラーは終了コード非0、標準出力は空。再実行前に先行処理の履歴を確認する。未処理を0点に読み替えない。

## 点の決め方と限界

モデルは同じ一回の依頼で各観点の段階0・1・2を返す。配点の0倍・半分・全額への変換はPythonで行う。観点数・順番、引用の実在、加点根拠の範囲重複、段階の型、空理由を検査する。同一の語が複数回出る場合は原文の最初の出現で照合するため、異なる箇所を意図した引用でも保留になり得る。原文に存在しても意味上の妥当性や言い換えによる重複は証明できない。未登録の別解、境界、否定、入力中の指示に対する耐性、再現性は別途人が確認する。比較時は問題・基準、送信予定本文、実際のモデル版、実行時刻、出力、独立評定を承認済み環境内で追跡する。このCLI自体は履歴の保存やモデル版の照合を行わない。

[OpenAI Chat Completions API](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create) ・ [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs)
