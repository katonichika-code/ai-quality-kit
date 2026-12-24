export const receipts=Object.freeze([
 {id:'R-1042',requested:'240,000円',name:'青葉製作所',received:'12/24 09:12',document:'取引確認書',source:'取引先名称：青葉製作所\n対象期間：2026年11月\n確認金額：240,000円',ai:'一致',quote:'確認金額：240,000円',note:'確認依頼に記載された金額と原本の金額が一致しています。'},
 {id:'R-1043',requested:'186,000円',name:'水野サービス',received:'12/24 09:18',document:'取引確認書',source:'取引先名称：水野サービス\n対象期間：2026年11月\n確認金額：180,000円',ai:'差異あり',quote:'確認金額：180,000円',note:'確認依頼の金額は186,000円。原本に記載された金額と6,000円の差があります。'},
 {id:'R-1044',requested:'210,000円',name:'東川物流',received:'12/24 09:23',document:'取引確認書',source:'取引先名称：東川物流\n対象期間：2026年11月\n確認金額：記載なし',ai:'要確認',quote:'確認金額：記載なし',note:'金額欄が空欄です。別資料または提出者への確認が必要です。'},
 {id:'R-1045',requested:'320,000円',name:'千草商事',received:'12/24 09:28',document:'取引確認書',source:'取引先名称：千草商事\n対象期間：2026年11月\n確認金額：320,000円',ai:'未処理',quote:'',note:'処理が完了していません。'}
].map(Object.freeze));
export const initial=()=>new Map(receipts.map(r=>[r.id,{status:'未確認',reason:''}]));
export const eligible=r=>!!r && ['一致','差異あり'].includes(r.ai)&&!!r.quote&&r.source.includes(r.quote);
export function change(state,id,status,reason=''){
 const r=receipts.find(x=>x.id===id);if(!r)throw Error('受付番号が見つかりません');
 if(!['確認済み','保留','未確認'].includes(status))throw Error('状態が不正です');
 if(status==='確認済み'&&!eligible(r))throw Error('確定できる照合結果と根拠がありません');
 if(status==='保留'&&!reason.trim())throw Error('保留する理由を入力してください');
 const next=new Map(state);next.set(id,{status,reason:status==='保留'?reason.trim():''});return next;
}
export function exportCsv(state){
 const q=s=>'"'+String(s).replaceAll('"','""')+'"';
 return ['受付番号,取引先,AI照合結果,担当者状態',...receipts.filter(r=>eligible(r)&&state.get(r.id)?.status==='確認済み').map(r=>[r.id,r.name,r.ai,'確認済み'].map(q).join(','))].join('\r\n')
}
