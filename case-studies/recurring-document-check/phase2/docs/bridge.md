# AI・OCR接続と独立試験

## 起動する範囲

合成資料による単独検証を想定。Python 3.12.16 で確認。展開先で `python bridge.py` を実行し、ブラウザで `http://127.0.0.1:8765/` を開く。別のポートを使う場合は `--port 8766` のように指定する。HTTP と AI 接続は Python 標準ライブラリのみ。静的配信先は app/。この2つの API はファイル直開きや静的配信単独では利用できない。

- OCR は実行端末の Tesseract を利用。実行パスと `tesseract --list-langs` で辞書を確認する。既定は英語 eng。日本語では jpn と eng の辞書を導入し、起動前に環境変数 `TESSERACT_LANG=jpn+eng` を指定する。この環境の辞書は eng と osd のみ。英字・数字の試験結果を日本語に外挿しない。
- AI はサーバーの環境変数 OPENAI_API_KEY が未設定なら HTTP 503 で停止する。承認された合成データだけで接続試験を行う場合に限り、実行環境の秘密管理機能から設定する。モデルは OPENAI_MODEL で切替、既定 gpt-5.4。応答を固定したい比較実験では利用可能なスナップショットを明示する。Responses API、構造化出力、画像を送る場合は画像入力に対応したモデルが必要。別事業者への変更は openai_responses の実装と契約試験を更新する。
- HTTP サーバーは 127.0.0.1 のみにバインドし、API の Host、Origin、Content-Type を検査する。外部への接続は AI 処理で api.openai.com の /v1/responses に限り、リダイレクトに追従しない。OCR は subprocess の標準入力でローカル処理する。本文や URL のアクセスログは出力しない。API キーは OCR プロセスに渡さない。
- AI が送信するのは渡された本文、任意の1画像、指示と出力形式。モデル側での結果保存は store=false を指定。事業者側の不正利用監視・保持条件は別で、ゼロ保持を保証しない。認証、利用者別権限、予算管理、原本の安全な保管、監査ログ、ファイル隔離は本番仕様未実装。プロキシ公開・共有端末での利用・実顧客資料の投入は想定外。

## 入出力と判断者

両 API は同じローカルサーバーから HTTP POST、application/json。全体8 MiB 以下。画像は data:image/png;base64,... または JPEG の data URL を1枚。外部 URL は受け付けない。失敗時は HTTP エラーと JSON の error 文字列。業務上の適合や不備のステータスは返さない。

|処理|入力|成功時の出力|確認方法|
|---|---|---|---|
|/api/ocr|image|text、language、boxes の配列。各単語の text、左上からの x,y、幅 w、高さ h、confidence|画素は渡した画像の座標。原本と照合する。文字認識スコアから業務上の正しさは推定できない。ページ ID と変換比率は呼出側の責務。画像に対する固定の単一ブロック処理で、表・縦書き・手書き・取消線の構造理解は未実装|
|/api/ai|purpose に rule または review、text に1〜60,000字、任意の image|suggestion、quote、model。短い提案と引用と応答モデル名だけ|rule は照合対象候補、review は疑問点や要確認箇所の提案。入力本文に無い非空引用は拒否。空引用は画像のみの根拠や根拠不足を想定し、原本確認が必要。引用対象の正しさ、規程版、会社、時点、意味は人が確かめる|

Tesseract の文字なしや辞書不整合は 422、未導入は 503、30秒超は 504。AI の入力違反は 400。拒否や捏造引用は 422、上限は 429、応答形式違反・未完了は 502、通信タイムアウトは 504（ソケット設定45秒）。自動再送しない。必要時は担当者が送信内容を確認し再試行する。画面での採用、正式な基準の版管理、手動判断の保存はこれらの関数から独立させた。

## 検証したこと

テスト用に Pillow 13.0.0、Tesseract 5.5.0 と eng 辞書を用いた。`python -B tests/test_bridge.py` は一時ポートで HTTP サーバーを起動し、5試験を実行する。テスト内で API 通信を模擬し、実キーや外部通信なしで動く。Tesseract 未導入なら実 OCR 試験はスキップされる。

1. 実 OCR は白地に青い印字 Total: 12345（650×130、Pillow 同梱フォント64px）を読み、数字12345と範囲内座標の存在を受入条件とした。初回の取得結果は「Total 12345」。数字は x=234、y=40、幅141、高さ46、スコア95.060921。元のコロンが消えた。記号依存の抽出や欄名認識の危険を示す。白紙は422。意味判定、取消線、実際の青字手書き、日本語の精度は測定していない。
2. キーなしで外部呼出がなく、503 を返すことを確認した。
3. 不正画像、目的違反、任意の接続先、長すぎる本文、異なる送信元を拒否した。
4. テスト応答で2つの用途と画像のリクエスト生成、モデル変更、厳格な出力形式指定を確認した。
5. 未完了、空応答、拒否、存在しない引用、余計な判定フィールド、型不正、タイムアウトを検出した。

この試験はブラウザの一連操作と別。実モデルの応答品質、費用、待ち時間、実モデルでの形式互換は未測定。モデル更新時は同じ原本と基準版、個別の専門家裁定を用い、正しい対象の引用率と誤適合・不要保留を帳票別に比較する。

## 公式資料と採用箇所

- [GPT-5.4](https://developers.openai.com/api/docs/models/gpt-5.4) の画像入力、Responses API、モデル ID → bridge.ai の既定値と環境変数。
- [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs) の JSON Schema と拒否・不完全応答の扱い → SCHEMA、bridge.ai、test_reject_simulated_failures。
- [Images and vision](https://developers.openai.com/api/docs/guides/images-vision) の画像データ入力 → image_data、input_image。
- [Data controls](https://developers.openai.com/api/docs/guides/your-data) の保存設定と監視ログの区別 → store=false と実データ利用の制約。
- [Tesseract Command Line Usage](https://tesseract-ocr.github.io/tessdoc/Command-Line-Usage.html) の言語指定、TSV 出力 → bridge.ocr の単語座標と辞書指定。
