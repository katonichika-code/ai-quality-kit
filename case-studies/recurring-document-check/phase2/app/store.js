function database(){return new Promise((ok,no)=>{let r=indexedDB.open('sashie.check.p2.release',1);r.onupgradeneeded=()=>r.result.createObjectStore('data');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function records(kind){
 let db=await database();return new Promise((ok,no)=>{let r=db.transaction('data').objectStore('data').getAll(IDBKeyRange.bound(kind+':',kind+':\uffff'));r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function put(kind,obj){
 let db=await database(),k=kind+':'+obj.id,item=copy(obj)
 return new Promise((ok,no)=>{
 let tx=db.transaction('data','readwrite'),s=tx.objectStore('data'),q=s.get(k)
 q.onsuccess=()=>{
 if((q.result?.rev||0)!==(item.rev||0)){tx.abort();return}
 item.rev=(item.rev||0)+1;s.put(item,k)
 }
 tx.oncomplete=()=>{obj.rev=item.rev;ok(obj)}
 tx.onabort=()=>no(Error('保存できません。同じ案件・基準の別タブ更新または容量を確認し、入力を控えてから再読込してください。'))
 })
}
