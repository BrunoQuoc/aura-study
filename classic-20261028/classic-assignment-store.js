// Isolated Math 6 pilot: actor objects are synthetic. No network or production identity.
const validId = (s) => typeof s === "string" && /^[a-z0-9][a-z0-9_-]{2,63}$/.test(s);
const fractions = [[6,8],[12,18],[14,21],[10,25],[18,24],[9,15],[24,32],[21,35],[16,44],[22,33]];
const task = Object.freeze(fractions.map(([numerator,denominator],i)=>Object.freeze({
 id:"frac-"+(i+1),numerator,denominator
})));
function gcd(a,b){while(b)[a,b]=[b,a%b];return a}
function score(answers) {
 if(!answers || Object.getPrototypeOf(answers)!==Object.prototype || Object.keys(answers).length!==task.length)
  throw Error("INCOMPLETE_ANSWERS");
 let correct=0;
 const normalized=task.map(q=>{
  const raw=answers[q.id];
  if(typeof raw!=="string"||!/^([1-9][0-9]{0,2})\s*\/\s*([1-9][0-9]{0,2})$/.test(raw.trim()))
   throw Error("INVALID_ANSWER:"+q.id);
  const [n,d]=raw.split("/").map(Number);
  const div=gcd(q.numerator,q.denominator);
  if(n===q.numerator/div&&d===q.denominator/div)correct++;
  return n+"/"+d;
 });
 return {correct,total:task.length,fingerprint:JSON.stringify(normalized)};
}
function requireRole(actor,role){
 if(actor?.role!==role||!validId(actor.id))throw Error("WRONG_ROLE");
}
export function openPilotDb(){
 return new Promise((resolve,reject)=>{
  const r=indexedDB.open("aura-study-classic-20261028-assignments-v1",1);
  r.onupgradeneeded=()=>{
   r.result.createObjectStore("assignments",{keyPath:"id"});
   r.result.createObjectStore("results",{keyPath:"assignmentId"});
   r.result.createObjectStore("profiles",{keyPath:"id"});
   r.result.createObjectStore("drafts",{keyPath:"assignmentId"});
  };
  r.onsuccess=()=>resolve(r.result);
  r.onerror=()=>reject(r.error);
 });
}
export function assign(db,actor,id,learnerId){
 requireRole(actor,"ADMIN");
 if(!validId(id)||!validId(learnerId))throw Error("INVALID_ID");
 const item={id,learnerId,adminId:actor.id,version:"math6-fractions-v1"};
 return new Promise((resolve,reject)=>{
  const tx=db.transaction("assignments","readwrite");
  tx.oncomplete=()=>resolve(item);
  tx.onabort=()=>reject(tx.error??Error("ASSIGNMENT_WRITE_FAILED"));
  tx.objectStore("assignments").add(item);
 });
}
export function readAssignment(db,actor,id){
 requireRole(actor,"STUDENT");
 if(!validId(id))throw Error("INVALID_ID");
 return new Promise((resolve,reject)=>{
  const r=db.transaction("assignments").objectStore("assignments").get(id);
  r.onsuccess=()=>r.result?.learnerId===actor.id?resolve({...r.result,questions:task}):reject(Error("NOT_ASSIGNED"));
  r.onerror=()=>reject(r.error);
 });
}
export function submit(db,actor,id,answers){
 requireRole(actor,"STUDENT");
 if(!validId(id))throw Error("INVALID_ID");
 const scored=score(answers);
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(["assignments","results","drafts"],"readwrite");
  let rejection,result;
  const stop=why=>{rejection=why;tx.abort()};
  tx.oncomplete=()=>resolve(result);
  tx.onabort=()=>reject(Error(rejection??tx.error?.message??"SUBMIT_FAILED"));
  const a=tx.objectStore("assignments").get(id);
  a.onsuccess=()=>{
   if(a.result?.learnerId!==actor.id)return stop("NOT_ASSIGNED");
   const store=tx.objectStore("results"), row=store.get(id);
   row.onsuccess=()=>{
    if(row.result){
     if(row.result.learnerId!==actor.id||row.result.fingerprint!==scored.fingerprint)return stop("SUBMISSION_CONFLICT");
     const {fingerprint,...receipt}=row.result;
     result={...receipt,replayed:true};
    }else{
     const {fingerprint,...points}=scored;
     const receipt={assignmentId:id,learnerId:actor.id,...points};
     store.add({...receipt,fingerprint});
     tx.objectStore("drafts").delete(id);
     result={...receipt,replayed:false};
    }
   };
  };
 });
}
export function readAdminResult(db,actor,id){
 requireRole(actor,"ADMIN");
 if(!validId(id))throw Error("INVALID_ID");
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(["assignments","results"]);
  tx.onabort=()=>reject(tx.error??Error("REPORT_FAILED"));
  const a=tx.objectStore("assignments").get(id);
  a.onsuccess=()=>{
   if(a.result?.adminId!==actor.id)return reject(Error("NOT_OWNER"));
   const r=tx.objectStore("results").get(id);
   r.onsuccess=()=>{
    if(!r.result)return resolve(null);
    const {fingerprint,...receipt}=r.result;
    resolve(receipt);
   };
  };
 });
}

export function profileCreate(db,name){
 const value=String(name).trim().replace(/\s+/g," ");
 if(value.length<2||value.length>40)throw Error("Tên hiển thị cần 2–40 ký tự.");
 const row={id:"learner-"+crypto.randomUUID(),name:value};
 return new Promise((resolve,reject)=>{
  const tx=db.transaction("profiles","readwrite");
  tx.oncomplete=()=>resolve(row);
  tx.onabort=()=>reject(Error("Không lưu được hồ sơ."));
  tx.objectStore("profiles").add(row);
 });
}
export function listLocal(db,storeName,actor){
 if(!["profiles","assignments"].includes(storeName))throw Error("INVALID_STORE");
 if(storeName==="assignments")requireRole(actor,actor?.role==="ADMIN"?"ADMIN":"STUDENT");
 return new Promise((resolve,reject)=>{
  const r=db.transaction(storeName).objectStore(storeName).getAll();
  r.onsuccess=()=>resolve(storeName==="profiles"?r.result:r.result.filter(x=>actor.role==="ADMIN"?x.adminId===actor.id:x.learnerId===actor.id));
  r.onerror=()=>reject(r.error);
 });
}
export function readStudentState(db,actor,id){
 requireRole(actor,"STUDENT");
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(["assignments","drafts","results"]);
  tx.onabort=()=>reject(tx.error??Error("READ_FAILED"));
  const a=tx.objectStore("assignments").get(id);
  a.onsuccess=()=>{
   if(a.result?.learnerId!==actor.id)return reject(Error("NOT_ASSIGNED"));
   const draft=tx.objectStore("drafts").get(id), result=tx.objectStore("results").get(id);
   tx.oncomplete=()=>resolve({answers:draft.result?.answers??{},score:result.result?{correct:result.result.correct,total:result.result.total}:null});
  };
 });
}
export function writeDraftAnswer(db,actor,id,key,value){
 requireRole(actor,"STUDENT");
 if(!task.some(q=>q.id===key)||typeof value!=="string"||value.length>20)throw Error("INVALID_ANSWER");
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(["assignments","drafts","results"],"readwrite");
  let error;
  tx.oncomplete=()=>resolve();
  tx.onabort=()=>reject(error??tx.error??Error("DRAFT_WRITE_FAILED"));
  const a=tx.objectStore("assignments").get(id);
  a.onsuccess=()=>{
   if(a.result?.learnerId!==actor.id){error=Error("NOT_ASSIGNED");return tx.abort()}
   const r=tx.objectStore("results").get(id);
   r.onsuccess=()=>{
    if(r.result)return;
    const drafts=tx.objectStore("drafts"),draft=drafts.get(id);
    draft.onsuccess=()=>drafts.put({assignmentId:id,answers:{...draft.result?.answers,[key]:value}});
   };
  };
 });
}
