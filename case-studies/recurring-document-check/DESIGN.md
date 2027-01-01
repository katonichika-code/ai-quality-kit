# 最新構造の読み方
実装から復元した論理ER。IndexedDBの物理テーブルは data 一つ。子要素は埋め込みで、外部キー制約はない。
```mermaid
erDiagram
  BOOK ||--|{ RULE : defines
  CASE ||--|| BOOK : snapshots
  CASE ||--o{ DOCUMENT : receives
  CASE ||--o{ RUN : records
  RUN ||--|{ ROW : snapshots
  RULE ||--o{ ROW : evaluates
  ROW ||--o{ CITATION : uses
  DOCUMENT ||--o{ CITATION : supplies
  ROW ||--o| REVIEW : records
  CASE ||--o| EXPORT : freezes
  BOOK { string id int v }
  CASE { string id int rev string phase }
  RULE { string id string type string unit string identity }
  DOCUMENT { string id int v string text }
  ROW { string dep }
  REVIEW { string by string note string source string quote }
```
実行時点の行と現在の人の修正は別に読む。実行写しから原本バイトを除く。引用の関連性や判断者の権限をDBが保証するわけではない。

|操作|責務と確認箇所|
|---|---|
|基準作成|[editor.js](phase2/app/editor.js) の suggest、fields、applyGrid → testDraft → publish。候補を明示保存。品質比較は assess。|
|受領と抽出|[io.js](phase2/app/io.js) と [接続](phase2/bridge.py)。原本と抽出を分ける。原本付きの自動適合は人へ戻す。|
|判断|[core.js](phase2/app/core.js) の decide、dependency、run、citation。基準版・条件・依存資料・自動結果と人の引用を検査。|
|再提出・再鑑|[actions.js](phase2/app/actions.js) 受付→確認中→再鑑待ち→確定。資料変更は受付、差戻しは確認中。verify と matrix が出口。|
|保存|[store.js](phase2/app/store.js) の put がキー別に rev を照合。閲覧状態をタブに分離。|
|表示|[ui.js](phase2/app/ui.js)・[CSS](phase2/app/style.css)・[部品表](phase2/docs/architecture.md)。同一題材の [例外](phase2/proof/p2-exception.jpg)・[表](phase2/proof/p2-table.jpg)・[原本](phase2/proof/p2-source.jpg)。|

例として「重量をkgに換算して照合」を加える場合、現状の単位指定だけでは換算不可。精度・丸め・不明時の保留を先に仕様化。coreの方式と依存、editorの設定、ioの取込、matrixの出力、旧版比較の互換性を点検。1kgと1000g、同数異単位、欠落、負数、旧基準の再実行を追加する。これは未実装の例。
