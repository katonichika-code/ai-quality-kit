# 失敗から再現する
コマンドは各行の作業ディレクトリから実行。実データを使わない。テストが通った理由が「欠陥を再現できた」場合と「欠陥が出なくなった」場合を分ける。

|版・入力|期待と実際|追跡先|
|---|---|---|
|history/legacy_reference で node tests/limits.cjs|語句の反復、否定、同義別解を変えて点の方向を見る。文意の理解を伴わない|[固定入力と比較](history/legacy_reference/tests/limits.cjs)|
|exam で node reproduce.cjs|beforeの「粗」1字×4で満点を受理、3＋2項目を拒否。1人の再審査で複数人計画・AI結果も消えた。既に二次採点24件|[旧結果](exam/proof/before.txt) と [設計を戻した理由](exam/gates.md)|
|review6/baseline で node tests/before.cjs|下記5件をold/appのVMで実行。手順5はExcel展開済み配列で再現|[旧コードでの実測](review6/baseline/evidence/before.txt)、[改善版の検査](review6/tests/suite.js)|
|review6 で node tests/ab.cjs --old → node tests/ab.cjs|AはR-001を資料名だけで8点、疑義なしにする。旧版は確定可、新版は満点条件の該当箇所がなく拒否。案自体が7点になるわけではない。Bは依頼後の改善メモ保存で旧応答拒否→新版24件取込|[試験](review6/tests/ab.cjs)・[旧ログ](review6/proof/old.txt)・[新旧の実行](replay.txt)|
|review6 で node tests/scope.cjs|メモ、順序は24、設問改訂は12、答案変更は23有効。再送による二重反映を拒否|[失効範囲の検査](review6/tests/scope.cjs)|
|review6 で node tests/work6.cjs|答案1の同じ引用を根拠に転記。理由なしでは拒否、形式的な理由を足すと誤案を維持できる。未解決|[対照条件](review6/proof/work6/README.md)・[入力](review6/controls/input.json)|
|review6 で python3 lab/metrics.py|疑義のみの確認は人工的な誤案を見逃す。別評定も共通の誤った基準には弱い|[数値](review6/proof/metrics.txt)・[設問の弱点](review6/lab/defects.md)・[改訂した問題](review6/lab/revised.json)|

## RM-Examでの5件と期待
1. 試験Aの問題名を変更し確認画面から一覧、試験Bへ移動して保存。BにAの変更が入る。新版では試験と変更元版を照合。
2. 同じ保存領域の別タブで閲覧し、元のタブで採点案を表示。閲覧だけで競合。新版では業務更新時だけ保存版を進める。
3. 教材の答案本文を1件変更して一括実行。1件が未採点で例外通知なし。新版は対象集合と結果を別に管理。
4. 増加が正しい答案で加点。教材固有の増減警告が出る。新版は一律の語句警告を外した。誤った増減を自動判別する機能ではない。
5. 改行とタブを含むセル。旧版は拒否。新版は行を直接扱い [往復検査](review6/tests/export.py) で原文を確認。

各処置の存在は全入力での安全性の証明ではない。公開時に再実行した範囲は [スクリプト](verify.sh) に限定。旧ログ中の絶対パスは再現に不要。
