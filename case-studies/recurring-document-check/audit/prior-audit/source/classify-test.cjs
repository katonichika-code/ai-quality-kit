const {models,rankKinds,propose}=require('./logic.js')
let kinds=[...new Set(models().flatMap(m=>m.needs.flatMap(n=>n.options)))]
let examples=[
['給与明細','毎月の給与明細 給与収入：3万円'],
['本人確認票','本人確認票 申込者名：青井'],
['登記事項証明書','登記事項証明書 商号：テスト株式会社'],
['売買契約書','土地の売買契約書 金額：200円'],
['検収票','納品検収票 商品名：装置'],
['年収証明','年間支給額 500万円'],
['本人確認票','氏名：青井 住所：見本市'],
['委任状','手続を代理人に委任する'],
['比較表','相見積比較表'],
['請求書','納品兼請求書'],
[null,'添付資料には請求書を含みません'],
[null,'給与明細は不要です'],
[null,'連絡票'],
[null,'ご案内に従ってください'],
[null,'本人確認票または委任状が不足'],
[null,'売買契約書の提出依頼']
]
let ok=0,held=0,wrong=0
for(let [expected,text] of examples){
 let [a,b]=rankKinds(text,kinds)
 let pred=process.argv.includes("--before")?a.score>=.3&&a.score-b.score>=.08?a.kind:null:propose(text,kinds)
 if(!pred)held++;else if(pred===expected)ok++;else wrong++
 console.log(text,expected,pred)
}
console.log({ok,held,wrong})
