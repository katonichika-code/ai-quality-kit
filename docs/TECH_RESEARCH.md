# 技術調査と初版の採否（2026-12-24）
公開一次資料の閲覧に基づく整理。公式資料記載の機能が社用プラン、バージョン、組織設定で動くかは未確認。以下はこのPJの初版への提案であり製品の保証ではない。

## 結論
初版は既存Claude Codeの機能を優先して、短い開始指示、1〜2個の必要時ロード型Skill、必要時に独立した反証担当（読取専用の候補）、ローカルで実行できる検証、評価用の独立した合成資料に限定する。専用オーケストレーター、常時稼働Hook、外部MCP、Plugin marketplace、自律学習は初版の必要条件にしない。

|調査対象・根拠|確認できた内容|本PJでの採否・理由|
|---|---|---|
|[Skills](https://code.claude.com/docs/en/skills)|SKILL.mdから必要に応じて詳細資料を参照できる。起動制御も可能。|採用候補。初期指示を短くし、分析・改修・検証の具体的な資料を必要時だけ読む。実行系は明示起動で試す。既存の社内ルールとの重複を確認。|
|[Custom subagents](https://code.claude.com/docs/en/sub-agents)|プロジェクト単位の定義、別コンテキスト、ツール指定が可能。|試験採用。成果物の根拠・重大な失敗・テストの妥当性をRead/Grep/Globで独立再検討。単一モデルの相関誤りは残る。起動できなければ別セッションとして明示。|
|[Hooks](https://code.claude.com/docs/en/hooks-guide)|イベントに応じコマンド等を実行できる。エージェント型Hookは実験的と説明。|初版では保留。再現できるコマンドによるテストを手動起動し、頻発する失敗と自動化効果に根拠が得られてから、外部通信しない限定的Hookを検討する。|
|[Plugins](https://code.claude.com/docs/en/plugins/overview)|複数のSkill、agent、Hook、MCP等をまとめて読み込む配布単位。|初版は通常のGit資産と明示導入で足りる。複数案件への展開や更新負担が顕在化してから比較する。|
|[Permissions](https://code.claude.com/docs/en/permissions)・[Security](https://code.claude.com/docs/en/security)|ツール・パス・コマンドによる制御やユーザー確認がある。ただし特定のshell規則から迂回できるコマンドもある。|社内の管理設定を優先。承認不要モード・権限緩和・未知スクリプトの実行をしない。情報持出防止はMarkdown指示や簡易denyだけで保証しない。ネットワークとOSの制御も必要。|
|[Advanced setup](https://code.claude.com/docs/en/setup)|公開仕様上、Bash sandbox対応は実行環境差がある（WSL2対応・ネイティブWindows非対応）。|社用Windowsの実態を確認。WSL2導入を必須化せず、利用できない場合は組織の隔離環境・権限制御を使う。|
|[Playwright best practices](https://playwright.dev/docs/best-practices)・[Trace Viewer](https://playwright.dev/docs/trace-viewer)|操作に近いロケータ、待機を伴うassertion、DOMや操作・ネットワーク・console記録。|採用候補。既存E2Eを優先し、ローカルブラウザで業務タスクを正常/異常の双方から再現。合成データ。証跡を社内に留める。|
|[Visual comparisons](https://playwright.dev/docs/test-snapshots)・[Accessibility testing](https://playwright.dev/docs/accessibility-testing)|スクリーンショットによる回帰比較、自動アクセシビリティ検査。ただし人による検査が必要な問題もある。|部分採用。画像差分を良いUIの証明とせず、同条件で比較し、業務タスク完遂・認知負荷・日本語・アクセシビリティを別評価する。|
|[exaBase Studio 製品情報](https://exawizards.com/exabase/studio/)・[みんなで開発](https://exawizards.com/archives/31901/)・[Claude Code併用の公開事例](https://exawizards.com/column/ai-case/aidrivendays_0010/)|段階的な開発、GUIによるデータ/処理フロー設計、テンプレート提供、ローカル開発とStudioデプロイの併用事例。|既存機能・テンプレート・拡張箇所をまず調査する。テナント固有の実行・API・依存・認証・デプロイ条件までは推論しない。|

## 比較評価の設計判断
- [Anthropic: Demystifying evals for AI agents](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) はコードによる評価、LLM評価、人間評価を組み合わせ、手順の遵守に偏らず成果を測る考え方を示す。今回のA/Bでは共通の調査範囲・権限・依頼・時間・評価基準を揃え、実際のファイル変更、期待結果、証拠を先に採点する。評価問題や隠しテストを被験側に見せない。評価者のモデル依存と不一致を記録する。
- [Anthropic: Harness design for long-running apps](https://www.anthropic.com/research/harness-design-long-running-apps) は生成側と評価側を分け、ブラウザで実際の操作を試す改善ループを報告する。一方で反復に時間がかかり、複雑化や評価指標に引きずられる現象も報告している。モデル性能が変化すると評価側の追加価値も変化する。PJでは短い指示だけの標準ケースと比較し、改善1〜2周を暫定上限にして、結果が悪化したら追加の自動化を止めて原因を分類する。
- 過去の v1.2 の記載充足率95%は既知の手順・評価条件の重複や調査範囲差がある。今回の実験に再利用する場合は回帰テスト扱いにする。別業務・正常ケース・例外ケースを含む未見タスクの結果に基づき採否を決める。
- 初回の小規模比較は候補の絞り込み。個人側のモデルで良いスコアが出てもClaude Codeや契約LLMでの性能と同一視しない。

## 社用側の事前確認
1. Claude Code VS Code拡張とCLIの導入有無・バージョン、組織管理の優先設定・Skill起動・Subagent利用可否を、既存社内規程の範囲で確認。既存設定に上書きしない。
2. 開発用リポジトリの読み取り権限、ローカルの実行コマンド、既存テスト、承認済みブラウザ、依存取得可否、Studioのローカル実行境界と検証用環境を確認する。
3. 合成データのみで機能の試行を行う。社内データ・コード・画面・スクリーンショット・トレース・ログ・依存設定などの外向き転送は別の承認なしに行わない。公開情報由来の共有知識と社内学習は物理・論理的に分離する。
4. 作業前後の差分、起動・操作・テスト証跡、未検証項目、実行時間、利用したモデル・ツール・配布資産バージョンを社内限定で保存する。
5. 新規Plugin・MCP・API契約・CI/CD追加は承認と効果測定が必要。現段階では必要条件としない。共有資産の取り込みもサプライチェーン検査を経て、必要なものだけを既存環境に適応させる。
