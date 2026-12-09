/* Classic only. The account-based app and the legacy score export are untouched. */
const schema="aura-study-classic-local";
const maxBytes=80*1024*1024, ns="aura_classic_20261028:";
const specs=[
 ["aura-study-classic-20261028-assignments-v1",1,{assignments:"id",results:"assignmentId",profiles:"id",drafts:"assignmentId"}],
 ["aura-study-classic-20261028-learning-hub",2,{items:"id",attempts:"id",work:"id"}],
 ["aura-study-classic-20261028-sources-v1",1,{sources:"id",drafts:"id"}],
 ["aura-classic-20261028-illustrations-v1",1,{pages:"id"}],
];
const allowedKey=k=>k==="homework-active-profile"||/^aura-timetable-v1:[\w-]+$/.test(k)||/^classic-resume-v1:(guest|profile:[\w-]+)$/.test(k);
const reserved=k=>["__proto__","constructor","prototype"].includes(k);
const obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
function storage(){
 // Access this page's native storage, not the app's fallback in-memory map.
 const s=window.localStorage;
 const get=k=>s.getItem(ns+k);
 return {snapshot(){return Object.fromEntries(Array.from({length:s.length},(_,i)=>s.key(i))
  .filter(k=>k?.startsWith(ns)&&allowedKey(k.slice(ns.length))).map(k=>[k.slice(ns.length),s.getItem(k)]));},
  get,set:(k,v)=>s.setItem(ns+k,v),del:k=>s.removeItem(ns+k)};
}
function open([name,version,stores]){
 return new Promise((resolve,reject)=>{
  const r=indexedDB.open(name,version);let blocked=false;
  r.onblocked=()=>{blocked=true;reject(Error("Đóng các tab AURA Study khác rồi thử lại."))};
  r.onupgradeneeded=()=>{
   if(blocked){r.transaction.abort();return}
   for(const [id,keyPath] of Object.entries(stores))if(!r.result.objectStoreNames.contains(id)){
    const store=r.result.createObjectStore(id,{keyPath});
    if(id==="pages")store.createIndex("lesson","lesson");
   }
  };
  r.onerror=()=>reject(r.error);r.onsuccess=()=>{if(blocked){r.result.close();return}resolve(r.result)};
 });
}
function transact(db,stores,mode,act){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(stores,mode);let result;
  tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error??Error("Không ghi được bản khôi phục."));
  try{result=act(tx)}catch(error){tx.abort();reject(error)}
 });
}
async function readStores(db,stores){
 const result=Object.create(null);
 await transact(db,Object.keys(stores),"readonly",tx=>{
  for(const name of Object.keys(stores)){const r=tx.objectStore(name).getAll();r.onsuccess=()=>{result[name]=r.result};}
 });
 return result;
}
async function withDatabases(run){
 const dbs=[];
 try{for(const spec of specs)dbs.push(await open(spec));return await run(dbs)}
 finally{for(const db of dbs)db.close()}
}
function bytes64(bytes){
 let text="";
 for(let i=0;i<bytes.length;i+=0x6000)text+=btoa(String.fromCharCode(...bytes.subarray(i,i+0x6000)));
 return text;
}
function objectFields(objValue){
 if(Object.keys(objValue).some(reserved))throw Error("Tệp có trường dữ liệu không hợp lệ.");
 return Object.entries(objValue);
}
async function encode(value,depth=0){
 if(depth>25)throw Error("Dữ liệu lồng quá sâu.");
 if(value===null||["string","boolean"].includes(typeof value)||Number.isFinite(value))return value;
 if(value===undefined)return null;
 if(value instanceof Blob){
  if(value.size>15*1024*1024)throw Error("Tệp đính kèm vượt giới hạn sao lưu.");
  return {$auraBlob:bytes64(new Uint8Array(await value.arrayBuffer())),type:value.type,
   ...(value instanceof File?{name:value.name,lastModified:value.lastModified}:{})};
 }
 if(Array.isArray(value))return Promise.all(value.map(x=>encode(x,depth+1)));
 if(obj(value)&&!Object.hasOwn(value,"$auraBlob"))
  return Object.fromEntries(await Promise.all(objectFields(value).map(async([k,x])=>[k,await encode(x,depth+1)])));
 throw Error("Dữ liệu không được hỗ trợ trong bản sao lưu.");
}
function binary(value){
 const {type,name,lastModified,$auraBlob:data}=value;
 if(typeof data!=="string"||data.length>21*1024*1024||typeof type!=="string"||
  name!==undefined&&(typeof name!=="string"||name.length>255))throw Error("Tệp đính kèm không hợp lệ.");
 const b=Uint8Array.from(atob(data),char=>char.charCodeAt(0));
 const pdf=b[0]===37&&b[1]===80&&b[2]===68&&b[3]===70&&b[4]===45;
 const image=type==="image/png"&&b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71||
  type==="image/jpeg"&&b[0]===255&&b[1]===216&&b[2]===255||
  type==="image/webp"&&b[0]===82&&b[1]===73&&b[2]===70&&b[3]===70&&b[8]===87&&b[9]===69&&b[10]===66&&b[11]===80;
 if(!(pdf&&b.length<=15*1024*1024)&&!(image&&b.length<=4*1024*1024))throw Error("Chỉ khôi phục PDF, PNG, JPG hoặc WebP đã lưu.");
 const opts={type:pdf?"application/pdf":type,lastModified:Number.isFinite(lastModified)?lastModified:0};
 return name===undefined?new Blob([b],opts):new File([b],name,opts);
}
function decode(value,depth=0){
 if(depth>25)throw Error("Tệp có dữ liệu lồng quá sâu.");
 if(value===null||["string","boolean"].includes(typeof value)||Number.isFinite(value))return value;
 if(Array.isArray(value))return value.map(x=>decode(x,depth+1));
 if(obj(value)){
  const entries=objectFields(value);
  if(Object.hasOwn(value,"$auraBlob"))return binary(value);
  return Object.fromEntries(entries.map(([k,x])=>[k,decode(x,depth+1)]));
 }
 throw Error("Bản sao lưu không hợp lệ.");
}
const hex=buf=>Array.from(new Uint8Array(buf),b=>b.toString(16).padStart(2,"0")).join("");
const digest=async string=>hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(string)));
function lock(action){
 if(!navigator.locks||!crypto.subtle)throw Error("Cần trình duyệt có Web Locks và chạy qua HTTPS hoặc localhost.");
 return navigator.locks.request("aura-classic-local-backup",{ifAvailable:true},lease=>{
  if(!lease)throw Error("Đang có một lần sao lưu hoặc khôi phục khác.");
  return action();
 });
}
export function exportBackup(){
 return lock(()=>withDatabases(async dbs=>{
  const contents=await Promise.all(dbs.map((db,i)=>readStores(db,specs[i][2])));
  const payload={exportedAt:new Date().toISOString(),local:storage().snapshot(),databases:await Promise.all(contents.map(async stores=>
   Object.fromEntries(await Promise.all(Object.entries(stores).map(async([name,rows])=>[name,await encode(rows)])))))};
  const json=JSON.stringify(payload),blob=new Blob([JSON.stringify({schema,version:1,checksum:await digest(json),payload})],{type:"application/json"});
  if(blob.size>maxBytes)throw Error("Bản sao lưu vượt 80 MiB. Chưa tạo tệp.");
  return blob;
 }));
}
export async function inspectBackup(file){
 if(!file||file.size<1||file.size>maxBytes)throw Error("Chọn file sao lưu AURA không quá 80 MiB.");
 let envelope;
 try{envelope=JSON.parse(await file.text())}catch{throw Error("Tệp không đọc được dưới dạng bản sao lưu AURA.");}
 if(!obj(envelope)||envelope.schema!==schema||envelope.version!==1||!obj(envelope.payload))throw Error("Không phải bản sao lưu AURA Study Classic mới.");
 const p=envelope.payload;
 if(!crypto.subtle||envelope.checksum!==await digest(JSON.stringify(p)))throw Error("Tệp bị thay đổi hoặc tải xuống không đầy đủ.");
 if(!obj(p.local)||!Array.isArray(p.databases)||p.databases.length!==specs.length||typeof p.exportedAt!=="string")
  throw Error("Thiếu nhóm dữ liệu trong bản sao lưu.");
 let records=0;
 for(const [k,v] of objectFields(p.local)){
  if(!allowedKey(k)||typeof v!=="string"||v.length>200000)throw Error("Không nhận dạng được dữ liệu trình duyệt trong tệp.");
  if(k.startsWith("aura-timetable-v1:")){
   const periods=JSON.parse(v);
   if(!Array.isArray(periods)||!periods.every(period=>obj(period)))throw Error("Thời khóa biểu trong tệp không hợp lệ.");
  }
 }
 const databases=specs.map(([, ,expected],i)=>{
  const set=p.databases[i];
  if(!obj(set)||Object.keys(set).length!==Object.keys(expected).length)throw Error("Không đúng cấu trúc kho dữ liệu.");
  return Object.fromEntries(Object.entries(expected).map(([name,key])=>{
   const rows=set[name];
   if(!Array.isArray(rows)||(records+=rows.length)>50000)throw Error("Không đúng cấu trúc danh sách hoặc quá nhiều dữ liệu.");
   const keys=new Set();
   const values=rows.map(raw=>{
    const row=decode(raw);
    if(!obj(row)||typeof row[key]!=="string"||!row[key]||row[key].length>200||keys.has(row[key]))
     throw Error("Có dữ liệu thiếu mã hoặc trùng mã.");
    keys.add(row[key]);return row;
   });
   return [name,values];
  }));
 });
 return {exportedAt:p.exportedAt,local:p.local,databases,records};
}
export function restoreBackup(file){
 return lock(async()=>{
  const payload=await inspectBackup(file);
  return withDatabases(async dbs=>{
   const local=storage(),journal=[],localJournal=[];
   if(Object.keys(local.snapshot()).length)throw Error("Trình duyệt đã có dữ liệu AURA mới. Chỉ khôi phục vào hồ sơ trình duyệt sạch.");
   for(const [i,db] of dbs.entries()){
    const current=await readStores(db,specs[i][2]);
    if(Object.values(current).some(rows=>rows.length))throw Error("Trình duyệt đã có dữ liệu AURA mới. Không ghi đè; dùng hồ sơ trình duyệt sạch.");
   }
   try{
    for(const [i,db] of dbs.entries()){
     const rows=payload.databases[i],storeNames=Object.keys(rows);
     await transact(db,storeNames,"readwrite",tx=>{
      // Guard the same transaction against writes that appeared after preview.
      const counts=storeNames.map(name=>tx.objectStore(name).count());let done=0;
      for(const r of counts)r.onsuccess=()=>{
       if(r.result){tx.abort();return;}
       if(++done===counts.length)for(const name of storeNames)for(const row of rows[name])tx.objectStore(name).add(row);
      };
     });
     journal.push(i);
    }
    for(const [key,value] of Object.entries(payload.local)){
     if(local.get(key)!==null)throw Error("Có tab khác vừa ghi dữ liệu. Đóng các tab AURA Study rồi thử lại.");
     local.set(key,value);localJournal.push([key,value]);
    }
    return payload.records;
   }catch(error){
    try{
     for(const [key,value] of localJournal)if(local.get(key)===value)local.del(key);
     for(const i of journal.reverse()){
      const rows=payload.databases[i];
      await transact(dbs[i],Object.keys(rows),"readwrite",tx=>{
       for(const [name,list] of Object.entries(rows))for(const row of list)tx.objectStore(name).delete(row[specs[i][2][name]]);
      });
     }
    }catch{throw Error("Khôi phục bị gián đoạn và chưa dọn hết hồ sơ thử. Không dùng hồ sơ này; tạo hồ sơ trình duyệt sạch khác.")}
    throw error;
   }
  });
 });
}
