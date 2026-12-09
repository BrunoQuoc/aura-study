import {subjects,content} from "./classic-grade6-subjects-data.js?v=2";
import outline from "./classic-grade6-outline.js";
import {chapters,numbers,byNumber} from "./classic-math6-curriculum.js";

import {quiz as fractionQuiz} from "./classic-guided-math6.js?v=7";

import {makeHomework,deadlineText} from "./classic-homework.js";

const subjects6=[{id:"toan",title:"Toán"},...subjects];
const subjectName=id=>subjects6.find(s=>s.id===id)?.title??"Môn khác";
const byUnit=new Map(content.map(l=>[l.subject+":"+l.number,l]));
const units=id=>id==="toan"
 ?chapters.map(c=>({title:"Chương "+c.roman+" · "+c.title,items:numbers(c).map(n=>{const l=byNumber(n);return {number:"Bài "+n,title:n===23?"Mở rộng phân số. Phân số bằng nhau":l?.title??"",questions:(n===23?fractionQuiz:l?.quiz??[]).map(q=>({...q,study:"#toan6-bai-"+n}))}})}))
 :(outline[id]??[]).map(g=>({title:g.title,items:g.entries.filter(e=>/(?:Bài |Unit )\d+/.test(e.number)).map(e=>{
   const l=byUnit.get(id+":"+e.number);
   return {number:e.number,title:l?.title??"",questions:l?.quiz??[]};
 })}));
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
const set=(s,v)=>run(s,"readwrite",os=>os.put(v));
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
 const hw=makeHomework({isAdmin,db:database,all,add,get,el,select,field,button,controls,page,download,subjectName,labels,showQuiz:take});
 function page(title,notice=""){
  const root=el("section",null,"card classic-workspace hub");root.dataset.hubPage="";
  const h=el("h2",title);h.tabIndex=-1;
  const msg=el("p",notice,"meta");msg.setAttribute("role","status");
  root.append(h,msg);app.replaceChildren(root);h.focus({preventScroll:true});root.scrollIntoView({block:"start"});
  return {root,msg};
 }
 function mount(){
  if(app.querySelector("#classic-learning-hub-entry"))return;
  const entry=el("section",null,"card hub");entry.id="classic-learning-hub-entry";entry.dataset.hubPage="";
  const title=el("h2",isAdmin?"Đề kiểm tra & tài liệu ngoài":"Học và luyện đề");
  const p=el("p","Dùng trên trình duyệt này, không đăng nhập và không đồng bộ.","meta");
  const status=el("p","","meta");status.setAttribute("role","status");
  const links=isAdmin
   ?[button("Tự tạo đề lớp 6",()=>adminPage("auto"),true),button("Thêm đề hoặc bài giảng PDF",()=>adminPage("import")),button("Giao bài & xem kết quả",()=>hw.admin())]
   :[button("Học theo SGK",()=>{if(location.hash==="#lop6-cac-mon")window.dispatchEvent(new Event("hashchange"));else location.hash="lop6-cac-mon"},true),button("Mở đề và học liệu đã thêm",()=>studentPage()),button("Bài được giao",()=>hw.student()),button("Bài Phân số cũ",()=>app.querySelector("#classic-assignment-entry button")?.click())];
  entry.append(title,p,controls(...links),status);app.prepend(entry);
  if(!isAdmin){
   const today=el("div",null,"hub-today");today.append(el("h3","Cần làm hôm nay"));
   entry.prepend(today);hw.spotlight(today).catch(e=>{if(status.isConnected)status.textContent=e.message});
  }
 }
 const original=window.home;window.home=function(...args){view++;const r=original.apply(this,args);mount();return r};
 mount();
 const route=()=>{
  const task=location.hash==="#bai-duoc-giao"?(isAdmin?hw.admin():hw.student()):location.hash==="#de-va-hoc-lieu"?(isAdmin?adminPage():studentPage()):null;
  task?.catch(e=>{const {msg}=page("Đề và học liệu");msg.textContent=e.message});
 };
 addEventListener("hashchange",route);
 if(document.readyState==="complete")requestAnimationFrame(route);
 else addEventListener("load",()=>requestAnimationFrame(route),{once:true});
 async function adminPage(mode="auto",notice=""){
  const token=++view;
  const {root,msg}=page("Kho đề & học liệu lớp 6",notice);
  root.append(controls(button("Về trang chủ",()=>window.home()),button("Tự tạo đề",()=>adminPage("auto"),mode==="auto"),
   button("Nhập PDF bên ngoài",()=>adminPage("import"),mode==="import"),button("Giao bài & xem kết quả",()=>hw.admin())));
  if(mode==="auto")autoEditor(root);
  else importEditor(root);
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
    await set("items",{...row,published:!published});
    await adminPage(mode,published?"Đã thu về bản nháp.":"Đã hiện cho học sinh trên trình duyệt này.");
   },!published));
   if(published&&kind!=="lesson")details.append(button("Giao đề này",()=>hw.admin("",row.id)),
    el("p","Thu về bản nháp chỉ ẩn khỏi kho tự luyện; không hủy bài đã giao.","meta"));
   const last=attempts.filter(a=>a.forId===row.id).sort((a,b)=>b.at-a.at)[0];
   if(last)details.append(el("p","Lượt làm gần nhất trên máy: "+last.correct+"/"+last.total+" · "+localDate(last.at),"meta"));
   root.append(details);
  }
  msg.textContent=notice;
 }
 function pickers(forLesson){
  const subj=select(subjects6.map(s=>[s.id,s.title])),group=select([]),lesson=select([]);
  function listLessons(){
   const current=units(subj.value)[Number(group.value)];
   lesson.replaceChildren(option("Cả chương/chủ đề",""),...(current?.items??[]).map(x=>option(x.number+(x.title?" · "+x.title:""),x.number)));
  }
  function listGroups(){
   group.replaceChildren(option("Cả môn",""),...units(subj.value).map((u,i)=>option(u.title,String(i))));
   listLessons();if(!group.value)lesson.replaceChildren(option("Không chọn riêng bài",""));
   lesson.disabled=!group.value;
  }
  group.onchange=()=>{listLessons();if(!group.value)lesson.replaceChildren(option("Không chọn riêng bài",""));lesson.disabled=!group.value};
  subj.onchange=listGroups;listGroups();
  function selection(){
   const groups=units(subj.value);
   if(!group.value)return {subject:subj.value,scope:"Cả môn",pool:groups.flatMap(u=>u.items.flatMap(x=>x.questions))};
   const u=groups[Number(group.value)];
   const item=u.items.find(x=>x.number===lesson.value);
   return {subject:subj.value,scope:item?item.number+(item.title?" · "+item.title:""):u.title,pool:(item?[item]:u.items).flatMap(x=>x.questions)};
  }
  return {container:controls(field("Môn học",subj),field("Chương hoặc chủ đề",group),field(forLesson?"Bài gắn với tài liệu":"Phạm vi bài học",lesson)),selection,inputs:[subj,group,lesson]};
 }
 function autoEditor(root){
  const p=pickers(false);
  const n=el("input");n.type="number";n.min="1";n.max="60";n.value="10";
  const title=el("input");title.maxLength=120;title.placeholder="Ví dụ: Ôn chương Phân số";
  const stock=el("p","","meta");
  const stat=()=>{const max=unique(p.selection().pool).length;stock.textContent=max+" câu có sẵn ở phạm vi này. "+(!max?"Chưa thể tự tạo; có thể nhập đề PDF.":"Không tự bịa câu để đủ số lượng.")};
  p.inputs.forEach(i=>i.addEventListener("change",stat));stat();
  root.append(el("h3","Tạo đề từ ngân hàng câu hỏi AURA"),p.container,stock,controls(field("Tên đề tự tạo",title),field("Số câu",n)),
   button("Tạo đề nháp",async()=>{
    const count=Number(n.value),{subject,scope,pool}=p.selection(),available=unique(pool);
    if(!Number.isInteger(count)||count<1||count>60)throw Error("Chọn từ 1 đến 60 câu.");
    if(count>available.length)throw Error("Phạm vi này chỉ có "+available.length+" câu. Giảm số câu hoặc chọn phạm vi rộng hơn.");
    const questions=shuffle(available).slice(0,count).map(varied);
    await add("items",{id:crypto.randomUUID(),at:Date.now(),kind:"auto",subject,scope,
     title:title.value.trim()||subjectName(subject)+" 6 · "+scope,questions,published:false});
    await adminPage("auto","Đã tạo đề nháp. Anh có thể mở đề để xem đáp án trước khi hiện cho học sinh.");
   },true));
 }
 function importEditor(root){
  const p=pickers(true);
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
  root.append(el("h3","Thêm đề thi, bài kiểm tra hoặc bài giảng PDF"),controls(field("Loại tài liệu",kind),field("Tên tài liệu",title)),
   p.container,field("Tệp PDF bên ngoài (tối đa 15 MiB)",file),desc,keyLabel,
   button("Lưu PDF làm bản nháp",async()=>{
    const f=file.files?.[0];
    if(!f||f.size<5||f.size>15*1024*1024||!f.name.toLowerCase().endsWith(".pdf")||await f.slice(0,5).text()!=="%PDF-")
     throw Error("Chọn tệp PDF hợp lệ, tối đa 15 MiB.");
    const questions=kind.value==="lesson"?[]:keyQuestions(key.value);
    const {subject,scope}=p.selection();
    await add("items",{id:crypto.randomUUID(),at:Date.now(),kind:kind.value,subject,scope,title:title.value.trim()||f.name,
     questions,pdf:new Blob([f],{type:"application/pdf"}),fileName:f.name,published:false});
    await adminPage("import","Đã lưu PDF làm bản nháp. Tệp vẫn nằm trên máy này.");
   },true));
 }
 async function studentPage(){
  const token=++view;const {root}=page("Luyện đề & học liệu bổ sung");
  root.append(controls(button("Về trang chủ",()=>window.home()),button("Làm mới danh sách",studentPage)));
  const items=(await all("items")).filter(r=>r.published).sort((a,b)=>b.at-a.at);
  if(token!==view||!root.isConnected)return;
  const subject=select([["","Tất cả các môn"],...subjects6.map(s=>[s.id,s.title])]);
  const kind=select([["","Tất cả"],...Object.entries(labels)]);
  const shelf=el("div");
  root.append(controls(field("Lọc theo môn",subject),field("Lọc theo loại",kind)),shelf);
  const draw=()=>{
   shelf.replaceChildren();
   for(const r of items.filter(x=>(!subject.value||x.subject===subject.value)&&(!kind.value||x.kind===kind.value))){
    const article=el("article",null,"hub-item");
    article.append(el("h3",r.title),el("p",labels[r.kind]+" · "+subjectName(r.subject)+" · "+r.scope,"meta"));
    if(r.pdf)article.append(button("Tải PDF · "+r.title,()=>download(r)));
    if(r.questions.length)article.append(button("Làm bài · "+r.title,()=>take(r),true));
    shelf.append(article);
   }
   if(!shelf.childElementCount)shelf.append(el("p","Chưa có đề hoặc tài liệu phù hợp trên trình duyệt này.","meta"));
  };
  subject.onchange=kind.onchange=draw;draw();
 }
 function reviewFor(root,row,selected){
  const review=el("ol");
  row.questions.forEach((q,i)=>{
   const correct=selected[i]===q.answer;
   const li=el("li",(correct?"Đúng":"Chưa đúng")+" · Đáp án "+alphabet[q.answer]+(q.note?". "+q.note:""));
   if(!correct){
    const href=/^#toan6-bai-\d{1,2}$/.test(q.study||"")?q.study:"#lop6-cac-mon";
    const link=el("a",href==="#lop6-cac-mon"?"Mở bài học theo môn":"Ôn lại bài này");link.href=href;li.append(document.createTextNode(" · "),link);
   }
   review.append(li);
  });root.append(el("h3","Xem lại đáp án"),review);
 }
 function take(row,assignment){
  view++;const {root,msg}=page(row.title);
  root.append(controls(assignment?button("Về bài được giao",assignment.back):button("Về kho đề",studentPage)));
  if(assignment)root.append(el("p","Hạn nộp: "+deadlineText(assignment.row.due),"meta"));
  if(row.pdf)root.append(el("p","Đọc đề trong PDF rồi chọn đáp án dưới đây.","meta"),button("Tải PDF đề gốc",()=>download(row)));
  const result=assignment?.row.result;
  if(result){
   root.append(el("p","Đã chấm · "+result.score+"/10 · "+result.correct+"/"+result.total+" câu đúng"));
   reviewFor(root,row,result.selected);return;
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
   if(!current?.published)throw Error("Đề đã được thu về. Em quay lại kho đề để chọn bài khác.");
   await add("attempts",{id:crypto.randomUUID(),forId:row.id,at:Date.now(),correct,total:selected.length});
   n.remove();fields.flat().forEach(i=>i.disabled=true);
   reviewFor(root,row,selected);
   root.append(button("Làm lại bài này",()=>take(row)));
   msg.textContent="Kết quả: "+correct+"/"+selected.length+" câu đúng.";
   msg.tabIndex=-1;msg.focus();
  },true));
 }
}
