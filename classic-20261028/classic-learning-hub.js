import {subjects,content} from "./classic-grade6-subjects-data.js?v=3";
import outline from "./classic-grade6-outline.js";
import {chapters,numbers,byNumber} from "./classic-math6-curriculum.js";

import {quiz as fractionQuiz} from "./classic-guided-math6.js?v=10";

import {makeHomework,deadlineText} from "./classic-homework.js?v=2";

const subjects6=[{id:"toan",title:"Toán"},...subjects];
const subjectName=id=>subjects6.find(s=>s.id===id)?.title??"Môn khác";
const byUnit=new Map(content.map(l=>[l.subject+":"+l.number,l]));
const units=id=>id==="toan"
 ?chapters.map(c=>({title:"Chương "+c.roman+" · "+c.title,items:numbers(c).map(n=>{const l=byNumber(n);return {number:"Bài "+n,title:n===23?"Mở rộng phân số. Phân số bằng nhau":l?.title??"",questions:(n===23?fractionQuiz:l?.quiz??[]).map(q=>({...q,study:"#toan6-bai-"+n}))}})}))
 :(outline[id]??[]).map(g=>({title:g.title,items:g.entries.filter(e=>/(?:Bài |Unit )\d+/.test(e.number)).map(e=>{
   const l=byUnit.get(id+":"+e.number);
   return {number:e.number,title:l?.title??"",questions:(l?.quiz??[]).map(q=>({...q,study:pathFor(lessonRef(id,e.number))}))};
 })}));
const lessonRef=(subject,number)=>number?subject+"|"+number:null;
function matchRef(ref){
 if(typeof ref!=="string")return null;
 const [subject,num]=ref.split("|");if(ref!==lessonRef(subject,num)||!num)return null;
 for(const [i,g] of units(subject).entries()){
  const item=g.items.find(x=>x.number===num);
  if(item)return {subject,group:i,item};
 }
 return null;
}
const lessonFor=(ref,subject)=>typeof ref==="string"&&ref.startsWith(subject+"|")&&matchRef(ref)?ref:null;
const sampleRef="toan|Bài 23";
const pathFor=ref=>ref.startsWith("toan|Bài ")?("#toan6-bai-"+ref.slice(9)):("#bai-sgk/"+encodeURIComponent(ref));
const labels={auto:"Đề tự tạo",exam:"Đề thi bên ngoài",test:"Bài kiểm tra bên ngoài",lesson:"Bài giảng bên ngoài"};
const alphabet="ABCD";
const normalize=s=>s.normalize("NFC").trim().replace(/\s+/g," ").toLowerCase();
const unique=questions=>[...new Map(questions.map(q=>[normalize(q.prompt),q])).values()];
const shuffle=items=>{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const varied=q=>{const options=shuffle(q.options.map((s,i)=>({s,correct:i===q.answer})));return {...q,options:options.map(x=>x.s),answer:options.findIndex(x=>x.correct)}};
const localDate=ms=>new Date(ms).toLocaleString("vi-VN");
let open;
function database(){
 return open??=new Promise((resolve,reject)=>{
  const r=indexedDB.open("aura-study-classic-20261028-learning-hub",2);
  r.onupgradeneeded=()=>{for(const name of ["items","attempts","work"])if(!r.result.objectStoreNames.contains(name))r.result.createObjectStore(name,{keyPath:"id"});};
  r.onblocked=()=>reject(Error("Hãy tải lại các tab AURA Study cũ rồi mở lại trang này."));
  r.onsuccess=()=>{const db=r.result;db.onversionchange=()=>{db.close();open=null};resolve(db)};
  r.onerror=()=>reject(Error("Không mở được kho học liệu của trình duyệt."));
 }).catch(e=>{open=null;throw e});
}
async function run(store,mode,fn){
 const db=await database();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(store,mode);const req=fn(tx.objectStore(store));
  tx.oncomplete=()=>resolve(req.result);
  tx.onabort=()=>reject(Error("Không lưu được trên trình duyệt này. Hãy kiểm tra dung lượng."));
 });
}
const all=s=>run(s,"readonly",os=>os.getAll());
const get=(s,id)=>run(s,"readonly",os=>os.get(id));
const add=(s,v)=>run(s,"readwrite",os=>os.add(v));
async function changeItem(id,edit){
 const db=await database();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction("items","readwrite"),os=tx.objectStore("items");
  const q=os.get(id);let problem,result;
  q.onsuccess=()=>{
   try{if(!q.result)throw Error("Không tìm thấy học liệu.");result=edit(q.result);os.put(result)}
   catch(e){problem=e;tx.abort()}
  };
  tx.oncomplete=()=>resolve(result);
  tx.onabort=()=>reject(problem??Error("Không lưu được học liệu."));
 });
}
const el=(tag,t,cls)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;if(cls)n.className=cls;return n};
const button=(t,fn,primary=false)=>{
 const n=el("button",t,"btn "+(primary?"primary":"soft"));n.type="button";
 n.addEventListener("click",async()=>{
  const msg=n.closest("[data-hub-page]")?.querySelector("[role=status]");
  n.disabled=true;if(msg)msg.textContent="";
  try{await fn(n)}catch(e){const status=msg?.isConnected?msg:document.querySelector("[data-hub-page] [role=status]");if(status)status.textContent=e.message||"Không thực hiện được.";}
  finally{n.disabled=false}
 });return n;
};
const option=(t,v)=>{const n=el("option",t);n.value=v;return n};
function select(values){const s=el("select");for(const [id,name] of values)s.append(option(name,id));return s}
function field(t,n){const l=el("label",null,"hub-field");n.setAttribute("aria-label",t);l.append(el("span",t),n);return l}
function controls(...items){const n=el("div",null,"hub-controls");n.append(...items);return n}
function download(row){
 if(!row.pdf)return;
 const url=URL.createObjectURL(row.pdf);const a=el("a");a.href=url;a.download=row.fileName;
 a.click();setTimeout(()=>URL.revokeObjectURL(url),4000);
}
function keyQuestions(raw){
 const s=raw.trim();
 if(!s)return [];
 const key=s.toUpperCase().split(/[\s,;]+/);
 if(key.length>60||key.some(a=>a.length!==1||!alphabet.includes(a)))throw Error("Nhập tối đa 60 đáp án A, B, C, D theo thứ tự. Ví dụ: A C B D.");
 return key.map((letter,i)=>({prompt:"Câu "+(i+1)+" trong PDF",options:[...alphabet],answer:alphabet.indexOf(letter),note:""}));
}
if(window.AURA_CLASSIC_READY&&typeof window.home==="function")setup();
function setup(){
 const isAdmin=document.body.classList.contains("admin-shell");
 const app=document.getElementById("app");
 let view=0;
 if(!isAdmin)window.AURA_LESSON_RESOURCES={mount:mountResources};
 const hw=makeHomework({isAdmin,db:database,all,add,get,el,select,field,button,controls,page,download,subjectName,labels,showQuiz:take,lessonFor,study,showLesson});
 function page(title,notice=""){
  const root=el("section",null,"card classic-workspace hub");root.dataset.hubPage="";
  const h=el("h2",title);h.tabIndex=-1;
  const msg=el("p",notice,"meta");msg.setAttribute("role","status");
  root.append(h,msg);app.replaceChildren(root);h.focus({preventScroll:true});root.scrollIntoView({block:"start"});
  return {root,msg};
 }
 function openCatalog(){
  if(location.hash==="#lop6-cac-mon")window.AURA_GUIDED_MATH6.index();
  else location.hash="lop6-cac-mon";
 }
 function study(row){
  if(row.ref)return showLesson(row.ref);
  if(!subjects6.some(s=>s.id===row.subject))return openCatalog();
  const hash="#mon-sgk/"+row.subject;
  if(location.hash===hash)window.AURA_GUIDED_MATH6.openSubject(row.subject);
  else location.hash=hash;
 }
 if(!isAdmin)window.AURA_STUDENT_HUB={catalog:openCatalog,practice:()=>studentPage()};
 function mount(){
  if(app.querySelector("#classic-learning-hub-entry"))return;
  const entry=el("section",null,"card hub");entry.id="classic-learning-hub-entry";entry.dataset.hubPage="";
  const status=el("p","","meta");status.setAttribute("role","status");
  if(isAdmin){
   entry.append(el("h2","Đề kiểm tra & tài liệu ngoài"),el("p","Dùng trên trình duyệt này, không đăng nhập và không đồng bộ.","meta"),
    controls(button("Tự tạo đề lớp 6",()=>adminPage("auto"),true),button("Thêm đề hoặc bài giảng PDF",()=>adminPage("import")),button("Giao bài & xem kết quả",()=>hw.admin())),status);
   app.prepend(entry);return;
  }
  const hero=app.querySelector(".hero"),old=hero?.querySelector(".btn");
  let next;
  const start=button("Chọn môn học",()=>next?study(next):openCatalog());
  start.className="btn white";start.dataset.studyStart="";start.disabled=true;
  const hint=el("div","Chọn môn, học từng bài và luyện ngay theo chủ đề.","study-start-hint");
  if(old){old.replaceWith(start);start.parentNode.append(hint)}
  else entry.append(start,hint);
  const previousTools=app.querySelector(".classic-tools");
  const source=previousTools?.querySelector("#classic-source-entry button");
  const oldFraction=previousTools?.querySelector("#classic-assignment-entry button");
  previousTools?.remove();
  app.querySelector(":scope > .sectionhead")?.remove();app.querySelector(":scope > .subjects")?.remove();
  const today=el("div",null,"hub-today");today.append(el("h3","Cần làm hôm nay"));
  entry.append(el("h2","Học và luyện đề"),el("p","Đọc bài giảng → làm câu luyện → làm đề được giao. Đề và tài liệu đúng chủ đề nằm ngay trong từng bài.","meta"),today,
   controls(button("Học theo SGK",openCatalog,true),button("Bài được giao",()=>hw.student()),button("Kho đề & học liệu",()=>studentPage())),status);
  const more=el("details",null,"study-more");
  more.append(el("summary","Tài liệu và công cụ khác"),controls(
   ...(source?[button("Sách giáo khoa & bài giảng đã gửi",()=>source.click())]:[]),
   ...(oldFraction?[button("Bài Phân số cũ",()=>oldFraction.click())]:[]),
   button("Công cụ tạo đề cũ",()=>window.generator())));
  entry.append(more);
  if(hero)hero.after(entry);else app.prepend(entry);
  hw.spotlight(today,row=>{
   if(!row)return;
   next=row;
   start.textContent="Bắt đầu học "+subjectName(row.subject);
   const lesson=matchRef(row.ref);
   hint.textContent=lesson?lesson.item.number+" · "+(lesson.item.title||row.title):"Môn được giao · "+row.title;
  }).catch(e=>{if(status.isConnected)status.textContent=e.message}).finally(()=>{start.disabled=false});
 }
 const original=window.home;window.home=function(...args){view++;const r=original.apply(this,args);mount();return r};
 mount();
 const route=()=>{
  const task=isAdmin&&location.hash==="#gan-bai-23"?adminPage("import","",sampleRef):location.hash==="#bai-duoc-giao"?(isAdmin?hw.admin():hw.student()):location.hash==="#de-va-hoc-lieu"?(isAdmin?adminPage():studentPage()):null;
  task?.catch(e=>{const {msg}=page("Đề và học liệu");msg.textContent=e.message});
 };
 addEventListener("hashchange",route);
 if(document.readyState==="complete")requestAnimationFrame(route);
 else addEventListener("load",()=>requestAnimationFrame(route),{once:true});
 async function adminPage(mode="auto",notice="",ref=null){
  const token=++view;
  const {root,msg}=page("Kho đề & học liệu lớp 6",notice);
  root.append(controls(button("Về trang chủ",()=>window.home()),button("Tự tạo đề",()=>adminPage("auto","",ref),mode==="auto"),
   button("Nhập PDF bên ngoài",()=>adminPage("import","",ref),mode==="import"),button("Giao bài & xem kết quả",()=>hw.admin())));
  if(mode==="auto")autoEditor(root,ref);
  else importEditor(root,ref);
  const [items,attempts]=await Promise.all([all("items"),all("attempts")]);
  if(token!==view||!root.isConnected)return;
  root.append(el("h3","Đã lưu trên máy này"));
  if(!items.length)root.append(el("p","Chưa có đề hoặc tài liệu.","meta"));
  for(const row of items.sort((a,b)=>b.at-a.at)){
   const {title,published,kind,subject}=row;
   const details=el("details");details.append(el("summary",title+" · "+(published?"Đang hiện cho học sinh":"Bản nháp")),
    el("p",subjectName(subject)+" · "+row.scope+" · "+labels[kind],"meta"));
   if(row.pdf)details.append(button("Tải PDF gốc",()=>download(row)));
   if(row.questions.length){
    const check=el("details");check.append(el("summary","Xem câu hỏi và đáp án"));
    const ol=el("ol");
    for(const q of row.questions){
     const li=el("li",q.prompt+" · Đáp án: "+alphabet[q.answer]+" ("+q.options[q.answer]+")");
     if(kind==="auto")li.append(el("p",q.options.map((o,i)=>alphabet[i]+". "+o).join(" · "),"meta"));
     ol.append(li);
    }check.append(ol);details.append(check);
   }
   details.append(button(published?"Thu về bản nháp":"Hiện cho học sinh",async()=>{
    const updated=await changeItem(row.id,live=>({...live,published:!published}));
    await adminPage(mode,updated.published?"Đã hiện cho học sinh trên trình duyệt này.":"Đã thu về bản nháp.",ref);
   },!published));
   if(published&&kind!=="lesson")details.append(button("Giao đề này",()=>hw.admin("",row.id)),
    el("p","Thu về bản nháp chỉ ẩn khỏi kho tự luyện; không hủy bài đã giao.","meta"));
   attachmentEditor(details,row,mode,ref);
   const last=attempts.filter(a=>a.forId===row.id).sort((a,b)=>b.at-a.at)[0];
   if(last)details.append(el("p","Lượt làm gần nhất trên máy: "+last.correct+"/"+last.total+" · "+localDate(last.at),"meta"));
   root.append(details);
  }
  msg.textContent=notice;
 }
 function pickers(forLesson,preselect=null){
  const subj=select(subjects6.map(s=>[s.id,s.title])),group=select([]),lesson=select([]);
  function listLessons(){
   const current=group.value?units(subj.value)[Number(group.value)]:null;
   lesson.replaceChildren(option("Cả chương/chủ đề",""),...(current?.items??[]).map(x=>option(x.number+(x.title?" · "+x.title:""),x.number)));
  }
  function listGroups(){
   group.replaceChildren(option("Cả môn",""),...units(subj.value).map((u,i)=>option(u.title,String(i))));
   listLessons();if(!group.value)lesson.replaceChildren(option("Không chọn riêng bài",""));
   lesson.disabled=!group.value;
  }
  group.onchange=()=>{listLessons();if(!group.value)lesson.replaceChildren(option("Không chọn riêng bài",""));lesson.disabled=!group.value};
  subj.onchange=listGroups;listGroups();
  const chosen=matchRef(preselect);
  if(chosen){subj.value=chosen.subject;listGroups();group.value=String(chosen.group);group.onchange();lesson.value=chosen.item.number}
  function selection(){
   const groups=units(subj.value);
   if(!group.value)return {subject:subj.value,scope:"Cả môn",ref:null,pool:groups.flatMap(u=>u.items.flatMap(x=>x.questions))};
   const u=groups[Number(group.value)];
   const item=u.items.find(x=>x.number===lesson.value);
   return {subject:subj.value,ref:lessonRef(subj.value,item?.number),scope:item?item.number+(item.title?" · "+item.title:""):u.title,pool:(item?[item]:u.items).flatMap(x=>x.questions)};
  }
  return {container:controls(field("Môn học",subj),field("Chương hoặc chủ đề",group),field(forLesson?"Bài gắn với tài liệu":"Phạm vi bài học",lesson)),selection,inputs:[subj,group,lesson]};
 }
 function attachmentEditor(details,row,mode,entryRef){
  const chosen=matchRef(row.lessonRef);
  const editor=el("details");editor.append(el("summary","Gắn hoặc đổi bài SGK"));
  const status=chosen
   ?"Đang gắn: "+subjectName(chosen.subject)+" 6 · "+chosen.item.number+(chosen.item.title?" · "+chosen.item.title:"")
   :"Chưa gắn vào bài SGK. Học liệu vẫn nằm trong kho.";
  details.append(el("p",status,"meta"),editor);
  if(chosen&&row.published){
   const preview=el("a","Mở bài bên Học sinh");
   preview.href="student-direct.html"+pathFor(row.lessonRef);
   preview.target="_blank";preview.rel="noopener noreferrer";
   details.append(preview);
  }
  editor.addEventListener("toggle",()=>{
   if(!editor.open||editor.dataset.ready)return;editor.dataset.ready="1";
   const pick=pickers(true,row.lessonRef||entryRef);
   editor.append(el("p","Chọn đúng bài. Chỉ bản đã hiện mới xuất hiện bên Học sinh.","meta"),pick.container,
    button("Lưu bài SGK",async()=>{
     const selected=pick.selection().ref;
     if(!selected)throw Error("Chọn cụ thể một bài SGK để gắn học liệu.");
     await changeItem(row.id,live=>({...live,lessonRef:selected}));
     await adminPage(mode,"Đã gắn học liệu vào đúng bài SGK.",selected);
    },true));
   if(chosen)editor.append(button("Gỡ khỏi bài SGK",async()=>{
    await changeItem(row.id,live=>({...live,lessonRef:null}));
    await adminPage(mode,"Đã gỡ khỏi trang bài học. Học liệu vẫn còn trong kho.",entryRef);
   }));
  });
 }
 function autoEditor(root,preselect){
  const p=pickers(false,preselect);
  const n=el("input");n.type="number";n.min="1";n.max="60";n.value="10";
  const title=el("input");title.maxLength=120;title.placeholder="Ví dụ: Ôn chương Phân số";
  const stock=el("p","","meta");
  const stat=()=>{const max=unique(p.selection().pool).length;stock.textContent=max+" câu có sẵn ở phạm vi này. "+(!max?"Chưa thể tự tạo; có thể nhập đề PDF.":"Không tự bịa câu để đủ số lượng.")};
  p.inputs.forEach(i=>i.addEventListener("change",stat));stat();
  root.append(el("h3","Tạo đề từ ngân hàng câu hỏi AURA"),p.container,stock,controls(field("Tên đề tự tạo",title),field("Số câu",n)),
   button("Tạo đề nháp",async()=>{
    const count=Number(n.value),{subject,scope,ref,pool}=p.selection(),available=unique(pool);
    if(!Number.isInteger(count)||count<1||count>60)throw Error("Chọn từ 1 đến 60 câu.");
    if(count>available.length)throw Error("Phạm vi này chỉ có "+available.length+" câu. Giảm số câu hoặc chọn phạm vi rộng hơn.");
    const questions=shuffle(available).slice(0,count).map(varied);
    await add("items",{id:crypto.randomUUID(),at:Date.now(),kind:"auto",subject,scope,lessonRef:ref,
     title:title.value.trim()||subjectName(subject)+" 6 · "+scope,questions,published:false});
    await adminPage("auto","Đã tạo đề nháp. Anh có thể mở đề để xem đáp án trước khi hiện cho học sinh.",ref);
   },true));
 }
 function importEditor(root,preselect){
  const p=pickers(true,preselect);
  const kind=select([["lesson",labels.lesson],["exam",labels.exam],["test",labels.test]]);
  const file=el("input");file.type="file";file.accept=".pdf,application/pdf";
  const title=el("input");title.maxLength=120;title.placeholder="Ví dụ: Đề giữa kỳ từ trường";
  const key=el("textarea");key.rows=2;key.maxLength=240;key.placeholder="A C B D";
  const keyLabel=field("Đáp án trắc nghiệm theo thứ tự (không bắt buộc)",key);
  const desc=el("p","","meta");
  function explain(){keyLabel.hidden=kind.value==="lesson";desc.textContent=kind.value==="lesson"
   ?"Bài giảng được lưu và tải về dưới dạng PDF."
   :"Có đáp án: học sinh xem PDF, chọn A/B/C/D trên web để chấm điểm. Không có đáp án: chỉ tải PDF, không chấm."}
  kind.onchange=explain;explain();
  root.append(el("h3","Thêm đề thi, bài kiểm tra hoặc bài giảng PDF"),
   el("p","Chọn môn, chương và một bài cụ thể để PDF hiện trong đúng bài SGK, ở bất kỳ môn nào đang có.","meta"),controls(field("Loại tài liệu",kind),field("Tên tài liệu",title)),
   p.container,field("Tệp PDF bên ngoài (tối đa 15 MiB)",file),desc,keyLabel,
   button("Lưu PDF làm bản nháp",async()=>{
    const f=file.files?.[0];
    if(!f||f.size<5||f.size>15*1024*1024||!f.name.toLowerCase().endsWith(".pdf")||await f.slice(0,5).text()!=="%PDF-")
     throw Error("Chọn tệp PDF hợp lệ, tối đa 15 MiB.");
    const questions=kind.value==="lesson"?[]:keyQuestions(key.value);
    const {subject,scope,ref}=p.selection();
    await add("items",{id:crypto.randomUUID(),at:Date.now(),kind:kind.value,subject,scope,lessonRef:ref,title:title.value.trim()||f.name,
     questions,pdf:new Blob([f],{type:"application/pdf"}),fileName:f.name,published:false});
    await adminPage("import","Đã lưu PDF làm bản nháp. Tệp vẫn nằm trên máy này.",ref);
   },true));
 }
 async function studentPage(initialSubject=""){
  const token=++view;const {root}=page("Luyện đề & học liệu bổ sung");
  root.append(controls(button("Về trang chủ",()=>window.home()),button("Học theo SGK",openCatalog),button("Làm mới danh sách",()=>studentPage(initialSubject))));
  const items=(await all("items")).filter(r=>r.published).sort((a,b)=>b.at-a.at);
  if(token!==view||!root.isConnected)return;
  const subject=select([["","Tất cả các môn"],...subjects6.map(s=>[s.id,s.title])]);
  subject.value=initialSubject;
  const kind=select([["","Tất cả"],...Object.entries(labels)]);
  const shelf=el("div");
  root.append(controls(field("Lọc theo môn",subject),field("Lọc theo loại",kind)),shelf);
  const draw=()=>{
   shelf.replaceChildren();
   for(const r of items.filter(x=>(!subject.value||x.subject===subject.value)&&(!kind.value||x.kind===kind.value))){
    const article=el("article",null,"hub-item");
    article.append(el("h3",r.title),el("p",labels[r.kind]+" · "+subjectName(r.subject)+" · "+r.scope,"meta"));
    if(r.pdf)article.append(button("Tải PDF · "+r.title,()=>download(r)));
    const ref=lessonFor(r.lessonRef,r.subject);
    if(ref)article.append(button("Mở bài học liên quan",()=>showLesson(ref)));
    if(r.questions.length)article.append(button("Làm bài · "+r.title,()=>take(r,null,ref),true));
    shelf.append(article);
   }
   if(!shelf.childElementCount)shelf.append(el("p","Chưa có đề hoặc tài liệu phù hợp trên trình duyệt này.","meta"));
  };
  subject.onchange=kind.onchange=draw;draw();
 }
 function showLesson(ref){
  const path=pathFor(ref);
  if(location.hash===path)window.AURA_GUIDED_MATH6?.openRef(ref);
  else location.hash=path;
 }
 async function mountResources(root,ref){
  if(!matchRef(ref)||root.querySelector(".lesson-resources"))return;
  const block=el("section",null,"hub lesson-resources");block.dataset.hubPage="";
  const status=el("p","","meta");status.setAttribute("role","status");
  const content=el("div");
  const assigned=el("div");
  block.append(el("h3","Tài liệu và đề luyện của bài"),status,assigned,content);root.append(block);
  const quiz=root.querySelector(".guided-quiz");
  if(quiz){
   const nav=el("nav",null,"hub lesson-flow");
   nav.setAttribute("aria-label","Các bước trong bài học");
   const jump=target=>{target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:"start"})};
   const quick=quiz.previousElementSibling?.previousElementSibling;
   nav.append(controls(button("1. Học bài",()=>jump(root.querySelector("h2")),true),
    button("2. Luyện nhanh",()=>jump(quick?.tagName==="H3"?quick:quiz)),
    button("3. Đề & tài liệu",()=>jump(block))));
   const heading=root.querySelector("h2");
   heading.after(nav);
  }
  async function fill(){
   status.textContent="";
   const [allItems,{rows}]=await Promise.all([all("items"),hw.context()]);
   const work=rows.filter(row=>row.ref===ref);
   const forCredit=new Set(work.filter(row=>!row.result&&row.due>Date.now()).map(row=>row.itemId));
   const items=allItems.filter(row=>row.lessonRef===ref&&row.published&&!forCredit.has(row.id)).sort((a,b)=>b.at-a.at);
   if(!block.isConnected)return;
   content.replaceChildren();assigned.replaceChildren();
   if(work.length){
    assigned.append(el("h4","Bài được giao cho bài này"));
    work.forEach(row=>hw.addCard(assigned,row,{inLesson:true}));
   }
   const papers=items.filter(x=>x.kind==="lesson"),exams=items.filter(x=>x.kind!=="lesson");
   if(!items.length&&!work.length)content.append(el("p","Chưa có PDF hoặc đề luyện bổ sung cho bài này. Em vẫn có thể làm phần kiểm tra nhanh ở trên.","meta"));
   for(const [label,rows] of [["Tài liệu Admin thêm",papers],["Đề luyện theo bài",exams]]){
    if(!rows.length)continue;
    content.append(el("h4",label));
    for(const row of rows){
     const item=el("article",null,"hub-item");
     item.append(el("strong",row.title),el("p",labels[row.kind]+(row.questions.length?" · "+row.questions.length+" câu":"")+(row.pdf&&!row.questions.length&&row.kind!=="lesson"?" · PDF, không tự chấm":""),"meta"));
     if(row.pdf)item.append(button("Tải PDF · "+row.title,()=>download(row)));
     if(row.questions.length)item.append(button("Làm đề · "+row.title,async()=>{
      const live=await get("items",row.id);
      if(!live?.published||live.lessonRef!==ref)throw Error("Đề đã được gỡ khỏi bài này.");
      take(live,null,ref);
     },true));
     content.append(item);
    }
   }
  }
  try{await fill()}catch(e){if(block.isConnected)status.textContent=e.message||"Chưa đọc được học liệu."}
 }
 function reviewFor(root,row,selected,returnRef){
  const review=el("ol");
  row.questions.forEach((q,i)=>{
   const correct=selected[i]===q.answer;
   const li=el("li",(correct?"Đúng":"Chưa đúng")+" · Đáp án "+alphabet[q.answer]+(q.note?". "+q.note:""));
   if(!correct){
    let href=returnRef?pathFor(returnRef):"#lop6-cac-mon";
    if(/^#toan6-bai-\d{1,2}$/.test(q.study||""))href=q.study;
    else if(q.study?.startsWith("#bai-sgk/")){
     try{const ref=decodeURIComponent(q.study.slice("#bai-sgk/".length));if(matchRef(ref))href=pathFor(ref)}catch{}
    }
    const link=el("a",href==="#lop6-cac-mon"?"Mở bài học theo môn":"Ôn lại bài này");link.href=href;if(href===location.hash)link.onclick=e=>{e.preventDefault();if(href==="#lop6-cac-mon")openCatalog();else if(href.startsWith("#toan6-bai-"))showLesson("toan|Bài "+href.slice("#toan6-bai-".length));else showLesson(decodeURIComponent(href.slice("#bai-sgk/".length)));};li.append(document.createTextNode(" · "),link);
   }
   review.append(li);
  });root.append(el("h3","Xem lại đáp án"),review);
 }
 function take(row,assignment,returnRef=null){
  view++;const {root,msg}=page(row.title);
  root.append(controls(
   assignment?button("Về bài được giao",assignment.back):button("Về kho đề",()=>studentPage(row.subject)),
   ...(returnRef?[button("Về bài SGK",()=>showLesson(returnRef),true)]:[])));
  if(assignment)root.append(el("p","Hạn nộp: "+deadlineText(assignment.row.due),"meta"));
  if(row.pdf)root.append(el("p","Đọc đề trong PDF rồi chọn đáp án dưới đây.","meta"),button("Tải PDF đề gốc",()=>download(row)));
  const result=assignment?.row.result;
  if(result){
   root.append(el("p","Đã chấm · "+result.score+"/10 · "+result.correct+"/"+result.total+" câu đúng"));
   reviewFor(root,row,result.selected,returnRef);return;
  }
  const fields=row.questions.map((q,i)=>{
   const box=el("fieldset",null,"hub-question");box.append(el("legend",(row.kind==="auto"?(i+1)+". ":"")+q.prompt));
   const radios=q.options.map((choice,j)=>{
    const input=el("input");input.type="radio";input.name="q"+i;input.value=String(j);
    const label=el("label");label.append(input,document.createTextNode(" "+(row.kind==="auto"?alphabet[j]+". ":"")+choice));box.append(label);return input;
   });
   root.append(box);return radios;
  });
  root.append(button(assignment?"Nộp bài được giao":"Nộp bài luyện",async n=>{
   const selected=fields.map(inputs=>inputs.findIndex(i=>i.checked));
   if(selected.includes(-1))throw Error("Em còn "+selected.filter(a=>a<0).length+" câu chưa trả lời.");
   if(assignment)return assignment.submit(selected);
   const correct=row.questions.filter((q,i)=>q.answer===selected[i]).length;
   const current=await run("items","readonly",os=>os.get(row.id));
   if(!current?.published||(returnRef&&current.lessonRef!==returnRef))throw Error("Đề đã được thu về. Em quay lại kho đề để chọn bài khác.");
   await add("attempts",{id:crypto.randomUUID(),forId:row.id,at:Date.now(),correct,total:selected.length});
   n.remove();fields.flat().forEach(i=>i.disabled=true);
   reviewFor(root,row,selected,returnRef);
   root.append(button("Làm lại bài này",()=>take(row,null,returnRef)));
   msg.textContent="Kết quả: "+correct+"/"+selected.length+" câu đúng.";
   msg.tabIndex=-1;msg.focus();
  },true));
 }
}
