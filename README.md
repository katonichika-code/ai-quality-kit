# Quality Kit 0.3（試験導入版）
日本語業務アプリを対象とする試験導入版。合成案件で確かめ、承認済み社内環境で使う。顧客情報・社内コード・ログ・評価データは外部へ転送しない。共有側へ自動同期する機能はない。

## 最初に行うこと
1. 共有リポジトリとしてこのフォルダを開き、START_HERE.md と docs/SECURITY.md を読む。
2. 社用 Claude Code に利用可能な機能、既存設定、権限、Studio の制約を調査させる。機密情報の閲覧や送信、権限変更は不要。
3. 合成案件で通常の Claude Code と手順適用時を別セッションで比較する。評価用の正解は別パッケージ。具体的な手順は docs/INTERNAL_PILOT.md。
4. 既存プロジェクトに導入する場合、.claude/skills の対象ディレクトリをレビューしてから競合のない場合にディレクトリごとコピーする。競合する場合は名前と参照先を整合させるか、導入を見送る。既存ファイルを上書きしない。最初は /app-quality または /quality-review を明示する。その後、自動選択が適切に機能するか社用環境で確認する。導入方法は docs/INTEGRATION.md。
5. 実案件は許可済みの検証環境に限る。リポジトリを読み、起動・操作し、証拠を残す。最初の変更は小さな検証ブランチで実施する。

## 日本語の文書品質（追加の限定試行）
顧客提案・議事録・設計書・AIへの引継ぎや画面文言は、必要に応じて /japanese-writing-review を使用する。既存の業務設計や事実確認を置き換えない。単語禁止や常時Hookは導入しない。調査・差分・比較条件は [日本語文書品質の調査](docs/JAPANESE_WRITING_RESEARCH_20261231.md)。社用での改善効果は未測定。

## ローカル検査
Python 3.10+ 標準ライブラリで `python -m unittest discover -s tests -v`。
`python tools/repo_map.py <対象フォルダ>` はファイル構造の候補を表示する。ファイル本文は読まない。パス名に機密が含まれる場合もあるため出力は社内限定とし、秘密等の完全な除外やGit管理対象の網羅は保証しない。
Playwright Python と許可された Chromium がある場合のみ、`python tools/browser_probe.py http://127.0.0.1:8000 --output <社内保存先> --chromium <実行ファイル>`。隔離済み・破棄可能な合成アプリのみで実行。ローカル URL の GET/HEAD に限定し、WebSocketを拒否する。GETにも副作用があり、読み取り専用・通信遮断・安全性を保証しない。OSのネットワーク制御とサンドボックスを優先。スナップショットには画面内容が含まれるため社内限定。

## 設計・開発の参照資産（v0.3）
新規UI・共通部品改修・複数画面の不統一時に、必要なデザインシステムから案件固有の基準を選び、実装とレビューへつなぐ参照資料を追加。小修正は既存基準を優先する。社用Claude Codeでの改善効果は未測定。
必要なときにスキル内の業務分析、UX、開発・AI品質、架空の一貫した設計実例を参照。examples/reference-review-workspace は独立した動作型設計見本。評価対象 examples/synthetic-doccheck と用途を分ける。

## 開発過程を検証する
[開発事例の索引](case-studies/INDEX.md) から、[法人営業RM資格試験](case-studies/rm-exam/README.md) の旧版・改善版、失敗の再現、合成データによる比較、未解決事項を確認できます。

[汎用チェックAI](case-studies/recurring-document-check/README.md) では、差替え後の誤継承や異種202項目の確認を[旧版と改善版で再現](case-studies/recurring-document-check/RUN.md)できます。
