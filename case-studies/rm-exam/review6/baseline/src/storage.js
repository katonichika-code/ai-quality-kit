const Store=(()=>{
 let conn
 async function open(){if(conn)return conn
 return conn=await new Promise((resolve,reject)=>{let r=indexedDB.open('rm-office-v5'+location.search,1);r.onupgradeneeded=()=>r.result.createObjectStore('exams',{keyPath:'id'});r.onerror=()=>reject(r.error);r.onsuccess=()=>resolve(r.result)})}
 async function read(id){let db=await open();return new Promise((res,rej)=>{let s=db.transaction('exams').objectStore('exams'),r=id?s.get(id):s.getAll();r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
 async function put(candidate,version,guard=()=>true){
 let db=await open()
 return new Promise((res,rej)=>{let t=db.transaction('exams','readwrite'),s=t.objectStore('exams'),r=s.get(candidate.id),reason
 r.onsuccess=()=>{if(!guard()||(r.result?.rev??0)!==version){reason='保存先または版が変更されています。再読込してください';t.abort();return}
 candidate.rev=version+1;s.put(candidate)}
 t.oncomplete=()=>res(candidate);t.onabort=()=>rej(Error(reason||'保存できません。端末の空き容量を確認してください'))})
 }
 return {read,put}
})()
