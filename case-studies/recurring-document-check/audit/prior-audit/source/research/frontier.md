# 既存ツールを使い切ったあとに、何を買う理由が残るか

調査基準日 2026年12月31日。公開された操作手順、料金、事例、利用者レビューを照合した。競合の契約環境で処理時間や精度を実測していない。仕様、ベンダー掲載の実績、以下で提案する設計仮説を区別する。金額は米国等の公開USD表示で、日本の銀行向け契約の見積もりではない。

## 1　投資判断

最初に検証すべき損失は、同じ顧客や営業店に何度も問い合わせ、回答を受けても再び確認する負担。理由は、原文の検査、申請前の予防、項目別の差戻し、担当者の引継ぎ、差異の監視のいずれにも既製品があるためだ。契約中の製品と一枚の共通様式で解消するなら、導入支援だけを提案する。

購入候補は、複数の情報源を使う反復業務で、資料の発行元や形式を自社が変えられず、責任者や期限をまたぐ案件。事務企画・審査事務の責任者に「顧客へ聞く前に、行内で解決できる不足を何件消せたか。新しい資料で、既に承認したどの判断を開き直す必要があるか」を実案件の匿名集計で示す。画面の数やAIの実行回数に対して支払ってくれるという証拠はない。

### まず代替案を決める

|観察した原因|最初に試す手段|追加購入を考える条件|
|---|---|---|
|入力漏れや同じ項目の転記が中心|元データから帳票生成、入力時の制約、既存申請製品の設定|外部発行資料の意味や対象期間を識別できず、差戻しがなお多い|
|キーが一意で項目・形式が固定|Power Query等で突合し、検算用合計と未突合キーを表示|例外ごとの追加証拠、回答履歴、基準変更の追跡が別台帳に残る|
|単発の書類理解・非定型調査|既契約の汎用AIで引用付き回答を作り担当者が検証|繰り返し受ける案件で母集団と再確認範囲の証明が求められる|
|Microsoft 365内の受領と承認で完結|Listsに案件・論点・担当者を分けて持ち、Power Automateで受付と通知を構成|例外分類や依存関係の内製保守が専用品より高い|
|住宅ローン、法務、経費、監査が単独で完結|下記の業務特化製品を先に比較|複数部門で同じ資料を重複取得し、製品間に手戻りが残る|
|そもそも同じ誤りを同じ担当が毎回修正|様式・上流システム・教育・通知の改善|改善後の残余に対しても採算が取れる|

## 2　AIを前提に、業務のどこを変えた事例か

**顧客に聞き返す前に明細の意味を特定する。** [Google Cloudが掲載したHarmoneyの事例](https://cloud.google.com/customers/harmoney)では、従来は明細の分類で行き詰まると顧客対応2名以上と審査担当が関与していた。既存プラットフォームにGeminiを組み込み、明細の抽出・分類・解釈を背後で実施した。平均判断時間を24時間から15分に短縮し、申込離脱が20～30％減少したと報告。融資実行まで全件が15分で済むという意味ではない。豪州・NZのデジタル融資、クラウド基盤が整った組織での事例。対照群や業務変更ごとの寄与は不明。学ぶべき点は、AIの処理秒数より、照会に参加した人数と待ち時間を計測したこと。

**審査前に不足を集める。** [Neighborhood Loansの事例](https://www.ocrolus.com/customer-stories/neighborhood-loans-doubles-volume-with-ocrolus-inspect/)では、手動リストでも残った識別情報の差異や明細不足を、米国の融資申込システムEncompass内で申込データと提出資料から検出し、不要な再依頼を削減したと報告。[操作解説動画の掲載ページ](https://www.ocrolus.com/video/smarter-discrepancy-detection-and-condition-creation-with-inspect-for-encompass/)も参照。日本の申込様式への適合は未確認。[G2の利用者レビュー](https://www.g2.com/products/ocrolus/reviews?qs=pros-and-cons)には処理の速さの評価と、2026年3月24日の投稿で最長丸一営業日かかるとの個別体験の両方がある。対象機能や原本条件が揃わないため平均所要時間には使わない。実証では中央値と90パーセンタイル、期限超過数を併記する。

**入力時に予防する。** [LayerXの開発記録](https://tech.layerx.co.jp/entry/2025/10/02/200000)は規程や過去の差戻し情報からルールを作り、経費・稟議の入力時にレビューする構造と評価データ整備を説明。[マネーフォワードの経費申請支援](https://biz.moneyforward.com/expense/ai/expense-claim-support/)も領収書からの科目提案、空欄補完、規程に基づく修正提案に対応する。後工程で「申請書の不備を探す」機能を追加する前に、申請画面を変えられる業務だけでも上流へ戻す。

**締め日を待たずに照合する。** [Canada Gooseの事例](https://www.microsoft.com/en/customers/story/27526-canada-goose-dynamics-365-finance)では、買掛・売掛・銀行取引を総勘定元帳に月中から突合する運用を紹介。月末の一括確認を減らす選択肢。投資報告なら、日々届く取引・訂正を受領時に照合し、月末には未解消差異と期末固有の判断を残す設計を比較する。期末の締め後にしか確定しない数値には適用しない。

## 3　競合の具体的な操作と費用構造

### 汎用AIと既存基盤

|選択肢|標準操作・拡張できる範囲|残る設計・運用|
|---|---|---|
|ChatGPT|単発はファイルと指示を渡す。[Workspace Agentsの公式手順](https://help.openai.com/en/articles/20001143-chatgpt-workspace-agents-for-enterprise-and-business)では、作成者が指示・資料・スキル・アプリを設定し、編集権を分担して改版できる。[公式事例](https://openai.com/index/introducing-workspace-agents-in-chatgpt/)では月次決算の突合・統制合計付きの調書作成、書込前の承認も紹介。|契約・管理設定に応じた接続権限が必要。共同編集の競合、実行時点の入力版、案件ごとの全件処理の照合を検証。定期処理や共有の可否だけでは差がつかない。|
|ExcelとMicrosoft 365 Copilot|[Excelの公式操作手順](https://support.microsoft.com/en-us/excel/copilot/get-started-with-copilot-in-excel)では、計画を確認してからシート結合、数式作成、入力規則追加、直接編集が可能。利用環境によって編集内容の確認・取消も可能。|元ブックの保護、再計算の検算、上書き前に保持すべき人の判断を分ける。利用者・端末でモードが異なる。|
|Copilot Studio、Power Automate|[請求例外処理の構成例](https://adoption.microsoft.com/en-us/scenario-library/finance/invoice-exception-agent/)は照合、重複や過払い検出、担当者への追加確認、推奨対応まで含む。設計例であり、全利用者が追加設定なしで使える機能とは扱わない。|元データ接続、権限、再実行時の二重通知防止、監視を構築する。既存の組織基盤があれば強い対抗案。|
|Claude|[金融業向けに公開されたテンプレート](https://www.anthropic.com/news/finance-agents)では法人資料収集・原文確認・専門担当への引継ぎをKYC向けに構成。Cowork等で担当者が利用する形と、Managed Agentsで長時間処理する構成がある。|プラグインとシステム連携開発の工数を分ける。金融データの利用権や行内規程の例外、対外提出前の確認は導入側が決める。|
|Google Cloud と Gemini|[住宅ローン向けDocument AI](https://cloud.google.com/solutions/lending-doc-ai)等で取り込みを自動化し、別途Geminiを既存サービスに統合できる。|抽出と案件処理は別機能。[Document AIの旧Human in the Loopは非推奨](https://docs.cloud.google.com/document-ai/docs/deprecation)。人が戻る場所、モデル更新時の回帰検証を独立に設計する。|

### 専門製品を選んだ方がよい場面

- **米国の住宅ローン審査**　[Ocrolus Inspectの実画面付き手順](https://docs.ocrolus.com/docs/inspect)では、人物の紐付けが不明なら担当者が原資料から割当てを直す。追加条件ごとに文書・根拠・担当コメントを開き、採用または除外する。想定実行日を一時変更して期限を再評価でき、新着資料の反映と操作履歴もある。閾値変更の追跡や根拠表示だけでは同等機能の再実装になる。
- **資料回収だけが問題**　[Content Snare](https://contentsnare.com/help/knowledge-base/approving-rejecting/)は項目単位で承認して編集を止め、必要時は取消、差戻し対象だけを再入力にする。[TaxDomeの顧客向け手順](https://client-help.taxdome.com/article/use-ai-assistants-with-your-portal)では、顧客自身もChatGPTやClaudeから不足資料を確認し提出できる。顧客に別アプリを覚えてもらう前提を外す。
- **OCRの修正・人への割当て**　[UiPath Validation Station](https://docs.uipath.com/document-understanding/automation-cloud/latest/classic-user-guide/validation-station)では抽出値を人が修正する。Action Centerで作業を待機させて再開できる。既にロボットがある場合は同じ導線を活用する。
- **監査・法務・規程**　[DataSnipper](https://www.datasnipper.com/product/verify)は多数の原資料から突合し出典を追う操作を提供。公称規模は実測速度と区別する。[LegalOn英語版](https://www.legalontech.com/review)は立場ごとの審査基準、代替文言、Word上の変更案に対応。[Workiva](https://www.workiva.com/uk/platform/whats-new)は規程の重複・曖昧さの抽出や統制テストを案内。日本版での提供範囲や料金は要確認。

### 価格を同じ単位に直す

|公開例|価格の意味と見積もりの注意点|
|---|---|
|[ChatGPT Business](https://help.openai.com/en/articles/8542115-chatgpt-business-general-faq) と [消費条件](https://help.openai.com/en/articles/12642688-chatgpt-rate-card-for-plus-pro-and-business)|標準席は月払い25ドル、年払いの月換算20ドル。既契約分は埋没費用とし、API起動による追加クレジットなどを見積もる。Enterpriseの価格へ転用しない。|
|[Copilot Studio米国料金](https://www.microsoft.com/en-us/microsoft-copilot/microsoft-copilot-studio#Pricing) と [ワークフロー課金](https://learn.microsoft.com/en-us/microsoft-copilot-studio/guidance/workflows-credit-consumption)|月25,000クレジットで200ドルのパック、または従量。既存ライセンスの対象部分を確認。対象ワークフローでは1アクション0.13クレジットにAI処理を加算。失敗に至るまでの処理や試験も計上する。[2026年12月3日の告知](https://www.microsoft.com/en-us/licensing/news/d365agents-copilot-credits)では一部Dynamics 365製品の複雑さに応じた課金は2027年以降の変更予定。|
|[Document AI料金](https://cloud.google.com/document-ai/pricing)|Custom Extractorの予測処理は標準料金の最初の100万ページまで1,000ページ30ドル。100案件×20ページなら予測だけで60ドル。ホスティング、再実行、保存、確認工数は別。|
|[Content Snare料金](https://contentsnare.com/pricing/)|Basicは月払い52ドル、同時進行20依頼。月間処理件数と同時滞留数を混同しない。|
|[Ocrolus販売単位](https://docs.ocrolus.com/docs/product-sku-mortgage)|Inspectは申込単位に融資実行時の追加料金、ページ上限は契約次第。金額は同ページで特定できない。稟議数と成約数の両方を見積もる。|

原価比較の分母は同じ期間に受け付けた案件で、未完了・放棄・再提出を含める。分子は追加利用料、構築・接続・審査費の月割、改訂・検証工数、全関係者の実働費。既存製品を熟練者が設定した最小コストを上限に、完了率と重大見逃しの条件を同時に満たせるか確認する。

## 4　最短で仮説を壊す実験

1. 匿名化した差戻し理由を複数回照会の有無で層別し、初回に存在した情報だけを使う。担当者の真の誤り、規程の曖昧さ、後発の事実変化を区別する。後発の変化を「防げたはずの照会」に入れない。
2. 同じデータに対し、上流の入力改善だけ、既契約AIと台帳を組み合わせた案、専用案を比較。必要な証拠・取引主体・基準日が違うものを同一論点に統合する誤りを試す。社内にある資料も、利用目的・対象期間・鮮度・参照権限が合わなければ再利用しない。
3. 追加照会を一括にしても、無関係な資料まで一度に要求すれば顧客負担が増える。案件ごとの再照会回数、不要な依頼数、社内担当者の合計実働、回答までの滞留、重大見逃し、期限超過、取下げを数える。同一案件で複数の照会を1通にまとめた効果と、質問自体を消した効果を分ける。
4. 行内で二重確認が必須の部分は残す。異なる役割の確認を代替できるかを業務責任者に確認し、権限のない自動承認や不適切な情報再利用を発見したら導入判断を止める。
5. 効果が入力改善だけで出る場合は上流改善を、基盤拡張で同等となる場合は既存製品への実装を提案する。追加製品に価値が残る場合も、既存の受付経路への組込みと独立画面を比較し、予算責任者が次の有償検証を発注するまで支払意思は未確認と扱う。
