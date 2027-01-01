# 実際の経過
時刻は保存されたJSTの記録。短縮識別子は当時の配信履歴。今回作った公開コミットとは別系統。[履歴断片](audit/prior-audit/historical/git-log.txt)・[当時の復元](audit/prior-audit/02_TIMELINE.md)。

|時点|何が起きたか|追試材料|
|---|---|---|
|2026-12-31 02:34 b3d8656|4合成例、例外優先、HTML完結。調査と構築が並行し、購入理由の先行検証を立証できない|[初版進捗](v1/STATUS.md)・[判定](v1/engine.js)|
|02:49 abd99fc → 02:51 47cffc5|モック先行への疑問から受付質問と代替資料を試した。詳細確認との接続が残った|[受付](v2/planner.js)・[配信間の実差分](v2/early-to-release.patch)・[判断](v2/STATUS.md)|
|中断から13:45 a1c0dda|汎用性の疑問から列対応、台帳、14例を統合。中断瞬間の未追跡状態は完全復元不可|[v3進捗](audit/prior-audit/source/STATUS.md)・[台帳](audit/prior-audit/source/rows.js)|
|同日自己監査|コード、配信物、資料を突合。証拠の欠落と価値検証の遅れを記録|[プロセス点検](audit/prior-audit/10_PROCESS_AUDIT.md)・[評価](audit/prior-audit/17_quality.csv)|
|2027-01-01 追加監査|新規の観測所と測定台帳。閲覧競合・単位抜けを確認。画像投入中断後は関数試験で補った|[操作記録](audit/additional-tests.md)・[証拠](audit/evidence/)|
|独立監査の指摘を受領|旧版の誤継承を含む9論点。依頼文で引き継いだ指摘と、自ら再現した項目を区別|[旧関数試験](phase2/tests/old.cjs)・[当時の結果](phase2/proof/old.log)|
|第2フェーズ中間|依存範囲の再設計後にも美術館で6件失敗。照合を厳しくすると別項目に波及|[途中の関数](phase2/proof/core-first.txt)・[初回202](phase2/proof/check-first.log)|
|第2フェーズ 305ee9d|案件別保存、引用検査、識別欄、様式別比較。操作記録の一部は途中版|[最新判定](phase2/app/core.js)・[確認範囲](phase2/docs/validation.md)|
|公開整理|取得済みファイルを展開し、三世代のビルドと初回失敗まで再実行|[再現器](replay.py)・[今回のログ](replay.txt)|
