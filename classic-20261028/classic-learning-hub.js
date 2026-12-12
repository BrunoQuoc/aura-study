import {examSuggestions} from "./classic-exam-suggestions.js?v=7";
import {pageHeader} from "./classic-page-theme.js?v=1";
import {subjects,content} from "./classic-grade6-subjects-data.js?v=3";
import outline from "./classic-grade6-outline.js?v=2";
import {reviewLessons} from "./classic-grade6-reviews.js?v=1";
import {books,chapters,numbers,byNumber} from "./classic-math6-curriculum.js";

import {quiz as fractionQuiz} from "./classic-guided-math6.js?v=15";

import {showAssignmentWeek} from "./classic-student-dashboard.js?v=2";
import {timetableEditor} from "./classic-timetable.js";
import {makeHomework,deadlineText} from "./classic-homework.js?v=10";

const subjects6=[{id:"toan",title:"Toán"},...subjects];
const subjectName=id=>subjects6.find(s=>s.id===id)?.title??"Môn khác";
const reader="https://sachdientu.nxbgd.vn/thu-vien-so/doc-sach/";
const bookCatalog=subjects6.flatMap(s=>{
 const urls=s.id==="toan"?books:[...new Set(outline[s.id].map(g=>reader+g.slug))];
 return urls.map((url,i)=>({subject:s.id,url,title:s.title+" 6"+(urls.length>1?" · Tập "+(i+1):"")}));
});
const supplementaryBooks=[
 ["Mĩ thuật 6","https://sachdientu.nxbgd.vn/thu-vien-so/doc-sach/shs-mi-thuat.4492301600"],
 ["Giáo dục thể chất 6","https://taphuan.olm.vn/tap-huan/doc-sach/sgk-giao-duc-the-chat-6.4699941149"],
 ["Âm nhạc 6","https://taphuan.olm.vn/tap-huan/doc-sach/sgk-am-nhac-6.4699901728"],
 ["Hoạt động trải nghiệm, hướng nghiệp 6","https://taphuan.olm.vn/tap-huan/doc-sach/sgk-hoat-dong-trai-nghiem-huong-nghiep-6.4699925658"],
];
const publisherCommunique="https://nxbgd.vn/bai-viet/nha-xuat-ban-giao-duc-viet-nam-thong-bao-ve-viec-su-dung-sach-giao-khoa-nam-hoc-2026-2027";
const libraryTabs={books:"Sách giáo khoa",materials:"Tài liệu ôn tập",exams:"Đề luyện"};
const searchKey=s=>String(s??"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/đ/g,"d").trim();
const byUnit=new Map([...content,...reviewLessons].map(l=>[l.subject+":"+l.number,l]));
const units=id=>id==="toan"
 ?chapters.map(c=>({title:"Chương "+c.roman+" · "+c.title,items:numbers(c).map(n=>{const l=byNumber(n);return {number:"Bài "+n,title:n===23?"Mở rộng phân số. Phân số bằng nhau":l?.title??"",questions:(n===23?fractionQuiz:l?.quiz??[]).map(q=>({...q,study:"#toan6-bai-"+n}))}})}))
 :(outline[id]??[]).map(g=>({title:g.title,items:g.entries.filter(e=>byUnit.has(id+":"+e.number)).map(e=>{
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
async function addExamWithAssignment(item,work){
 const db=await database();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(["items","work"],"readwrite");
  tx.oncomplete=()=>resolve();
  tx.onabort=()=>reject(Error("Không lưu được đề và bài giao. Chưa giao bài."));
  tx.objectStore("items").add(item);
  tx.objectStore("work").add(work);
 });
}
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
function isWebExam(row){
 return !!row.pdf&&row.questions.length>0&&(row.webExam===true||row.questions.some(q=>!q.options.every((o,i)=>o===alphabet[i])));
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
 if(isAdmin){
  window.AURA_ADMIN_LIBRARY=()=>openLibrary("books");
  window.AURA_ADMIN_EXAMS=()=>openStudentRoute("#de-kiem-tra",()=>adminPage("import","",null,true));
  window.AURA_ADMIN_WORKSPACE={compose:()=>openStudentRoute("#soan-bai",()=>window.AURA_ADMIN_LESSONS()),assign:()=>openStudentRoute("#bai-duoc-giao",()=>hw.admin())};
  window.AURA_ADMIN_HUB_PDFS=async()=> (await all("items")).filter(r=>r.pdf).map(r=>({id:"aura-hub-"+r.id,title:r.title,pdf:r.pdf}));
 }
 const hw=makeHomework({isAdmin,db:database,all,add,get,el,select,field,button,controls,page,download,subjectName,subjects6,labels,showQuiz:take,openTimetable,lessonFor,study,showLesson});
 const screens={
  "Kho đề & học liệu lớp 6":["THƯ VIỆN","library","Lưu PDF, quản lý nguồn học liệu và gắn tài liệu vào bài học."],
  "Đề & kiểm tra":["ĐỀ & KIỂM TRA","edit","Tải PDF, rà đáp án rồi đăng để bé làm trực tiếp trên web."],
  "Thư viện lớp 6":["THƯ VIỆN","library","Tìm sách giáo khoa và tài liệu ôn theo môn hoặc tên bài."],
  "Luyện đề":["LUYỆN TẬP","edit","Đề tự luyện không có hạn nộp. Bài cần nộp nằm ở mục Bài được giao."],
  "Bài được giao":["BÀI ĐƯỢC GIAO","tasks","Mở bài cần làm, xem hạn nộp hoặc xem lại bài đã nộp."],
  "Kết quả học tập":["KẾT QUẢ","score","Xem điểm, phản hồi và trạng thái chấm của từng bài."],
  "Giao bài có hạn nộp":["HỒ SƠ & GIAO BÀI","tasks","Tạo hồ sơ học sinh, giao đề từ kho và theo dõi bài nộp."],
  "Xếp thời khóa biểu":["THỜI KHÓA BIỂU","calendar","Xếp tiết theo buổi, theo hồ sơ và gắn bài học khi cần."],
 };
 function page(title,notice=""){
  const root=el("section",null,"card classic-workspace hub");root.dataset.hubPage="";
  const h=el("h2",title);h.tabIndex=-1;
  const msg=el("p",notice,"meta");msg.setAttribute("role","status");
  const [name,icon,description]=Object.hasOwn(screens,title)?screens[title]:["AURA STUDY","book"];
  pageHeader(root,h,{label:(isAdmin?"QUẢN TRỊ":"HỌC SINH")+" / "+name,icon,description});
  root.append(msg);app.replaceChildren(root);h.focus({preventScroll:true});root.scrollIntoView({block:"start"});
  return {root,msg};
 }
 function openTimetable(){return openStudentRoute("#thoi-khoa-bieu",()=>schedulePage())}
 async function schedulePage(selected){
  window.setActive?.("assignments");
  const {root}=page("Xếp thời khóa biểu");
  root.append(controls(button("Về Hồ sơ & giao bài",()=>window.AURA_ADMIN_WORKSPACE.assign())));
  const {people,id}=await hw.context(selected||"");
  if(!root.isConnected)return;
  timetableEditor(root,people,selected===undefined?id:selected,{el,button,controls,field,select,subjects:subjects6,units,subjectName,onSelect:schedulePage});
 }
 function openCatalog(){
  window.setActive?.("lessons");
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
 function openLibrary(tab){
  const hash=tab==="exams"?"#thu-vien-de-luyen":"#thu-vien";
  if(location.hash===hash)return isAdmin?adminPage("shelf"):studentPage("",tab,tab==="exams");
  location.hash=hash;
 }
 function openStudentRoute(hash,action){
  if(location.hash===hash)return action();
  location.hash=hash;
 }
 const assignments=()=>openStudentRoute("#bai-duoc-giao",()=>hw.student());
 const results=()=>openStudentRoute("#ket-qua-hoc-tap",()=>hw.results());
 if(!isAdmin)window.AURA_STUDENT_HUB={catalog:openCatalog,library:()=>openLibrary("books"),practice:()=>openLibrary("exams"),assignments,results};
 const resumeKey=id=>"classic-resume-v1:"+(id?"profile:"+id:"guest");
 let visitSequence=0;
 async function rememberLesson(ref){
  const seq=++visitSequence;
  try{
   const id=await hw.currentProfile();
   if(seq===visitSequence)localStorage.setItem(resumeKey(id),ref);
  }catch{}
 }
 async function mountResume(root,empty){
  try{
   const id=await hw.currentProfile();
   await lastVisit;
   if(!root.isConnected)return;
   const ref=localStorage.getItem(resumeKey(id)),lesson=matchRef(ref);
   if(!lesson)return;
   const {subject,group,item}=lesson,info=el("div");
   info.append(el("h3","Bài học gần nhất"),el("p",subjectName(subject)+" · "+units(subject)[group].title,"meta"),
    el("p",item.number+(item.title?" · "+item.title:""),"study-resume-lesson"));
   const link=el("a","Học tiếp","btn primary");
   link.href=pathFor(ref);
   link.addEventListener("click",e=>{
    if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();showLesson(ref);
   });
   root.append(info,link);root.hidden=false;empty.hidden=true;
  }catch{}
 }
 let lastVisit=Promise.resolve();
 function mount(){
  if(app.querySelector("#classic-learning-hub-entry"))return;
  const entry=el("section",null,"card hub");entry.id="classic-learning-hub-entry";entry.dataset.hubPage="";
  const status=el("p","","meta");status.setAttribute("role","status");
  if(isAdmin){
   entry.className="hub aura-admin-overview";
   const banner=el("header",null,"aura-home-banner");
   const intro=el("div",null,"aura-home-intro");
   intro.append(el("p","AURA STUDY  /  LỚP 6","aura-home-eyebrow"),el("h1","Chuẩn bị đề cho bé"),
    el("p","Đăng đề vào Luyện đề để bé làm ngay. Không cần tạo hồ sơ hay đặt hạn nộp nếu chỉ tự luyện.","study-start-hint"));
   const panel=el("aside",null,"aura-home-recent");
   panel.append(el("p","ĐỀ KIỂM TRA","inside-card-label"),el("h2","Thêm đề luyện"),
    el("p","Tải PDF trắc nghiệm có chữ, kiểm tra đáp án rồi đăng."),
    button("Nhập đề PDF",()=>window.AURA_ADMIN_EXAMS(),true));
   banner.append(intro,panel);entry.append(banner,status);
   function step(n,title,description,label,go){
    const card=el("article",null,"admin-workstep");
    card.append(el("span",n,"admin-step-num"),el("h2",title),el("p",description,"meta"),button(label,go,true));return card;
   }
   const steps=el("div",null,"admin-worksteps");
   steps.append(
    step("01","Học liệu & SGK","Lưu tài liệu nguồn, mở danh mục SGK và gắn tài liệu đúng môn, chương hoặc bài.","Mở Thư viện",()=>openLibrary("books")),
    step("02","Soạn bài giảng","Viết, sửa và phát hành bài học từ học liệu đã lưu.","Mở Soạn bài",()=>window.AURA_ADMIN_WORKSPACE.compose()),
    step("03","Học sinh & kết quả","Tạo hồ sơ, theo dõi bài đã nộp, điểm và nhận xét.","Mở Hồ sơ & giao bài",()=>window.AURA_ADMIN_WORKSPACE.assign()));
   const backupLink=el("a","Sao lưu và khôi phục","btn soft");backupLink.href="./local-backup.html";
   entry.append(controls(button("Hồ sơ & kết quả",()=>window.AURA_ADMIN_WORKSPACE.assign())));
   const advanced=el("details",null,"study-more");
   advanced.append(el("summary","Công cụ khác"),steps,controls(button("Xếp thời khóa biểu",openTimetable),backupLink));
   entry.append(advanced);
   const legacy=app.querySelector("#classic-assignment-entry button");
   const tools=el("details",null,"study-more");
   tools.append(el("summary","Công cụ cũ và hướng dẫn"),controls(
    ...(legacy?[button("Giao bài Phân số từ bản cũ",()=>legacy.click())]:[]),
    button("Tạo đề từ bản cũ",()=>window.generator()),
    button("Kết quả từ bản cũ",()=>window.history()),
    button("Hướng dẫn",()=>window.guide()),button("Sao lưu điểm bản cũ",()=>window.backup()),button("Khôi phục điểm bản cũ",()=>window.restoreBackup())));
   advanced.append(tools);app.replaceChildren(entry);return;
  }
  entry.className="hub aura-overview";
  let next;
  const banner=el("header",null,"aura-home-banner");
  const intro=el("div",null,"aura-home-intro");
  const start=button("Chọn môn học",()=>next?study(next):openCatalog());
  start.className="btn white";start.dataset.studyStart="";start.disabled=true;
  const extra=button("Xem tất cả môn",openCatalog);extra.hidden=true;
  const exams=button("Làm đề thi",()=>openLibrary("exams"));exams.className="btn white";
  const hint=el("p","Chọn môn, mở bài và luyện ngay sau khi học.","study-start-hint");
  intro.append(el("p","AURA STUDY  /  LỚP 6","aura-home-eyebrow"),el("h1","Hôm nay mình học gì?"),
   hint,controls(start,exams,extra));
  const aside=el("div",null,"aura-home-recent");
  const empty=el("div",null,"aura-home-no-recent");
  empty.append(el("h2","Học tiếp"),el("p","Bài em vừa mở sẽ hiện ở đây để lần sau quay lại nhanh."));
  const resume=el("section",null,"study-resume");resume.hidden=true;resume.setAttribute("aria-label","Học tiếp");
  aside.append(empty,resume);banner.append(intro,aside);
  function metric(title,note){
   const box=el("article",null,"aura-home-metric"),value=el("strong","—");
   box.append(el("h2",title),value,el("p",note,"meta"));return {box,value};
  }
  const pending=metric("Chưa làm","Bài được giao còn hạn");
  const handed=metric("Đã nộp","Gồm cả bài đã chấm");
  const average=metric("Điểm trung bình","Chỉ tính bài đã chấm");
  const metrics=el("section",null,"aura-home-metrics");metrics.setAttribute("aria-label","Tóm tắt bài được giao");
  metrics.append(pending.box,handed.box,average.box);
  const today=el("section",null,"hub-today study-pending");today.hidden=true;today.append(el("h2","Bài tập cần làm"));
  const week=el("section",null,"study-week");
  const courses=el("section",null,"aura-home-section");
  const courseGrid=el("div",null,"aura-course-grid");
  const glyph=["∑","V","EN","✧","◎","⚖","⌘","⚙"];
  for(const [i,subject] of subjects6.entries()){
   const tile=button(subject.title,()=>study({subject:subject.id}));
   tile.className="btn aura-course-tile";
   const mark=el("span",glyph[i],"aura-course-mark");mark.setAttribute("aria-hidden","true");
   const arrow=el("span","›","aura-course-arrow");arrow.setAttribute("aria-hidden","true");
   tile.replaceChildren(mark,el("strong",subject.title),arrow);courseGrid.append(tile);
  }
  courses.append(el("h2","Môn học lớp 6"),el("p","Chọn môn để mở các chương và bài học.","meta"),courseGrid);
  const more=el("details",null,"study-more");
  more.append(el("summary","Lịch học, kết quả và thư viện"),metrics,week,controls(
   button("Xem kết quả",results),button("Mở Thư viện",()=>openLibrary("books"))),courses);
  entry.append(banner,today,more,status);app.replaceChildren(entry);
  mountResume(resume,empty);
  hw.spotlight(today,(row,data)=>{
   today.hidden=!data.people.length;
   if(data.id){
    const graded=data.rows.filter(r=>Number.isFinite(r.result?.score));
    pending.value.textContent=String(data.rows.filter(r=>hw.statusText(r)==="Chưa làm").length);
    handed.value.textContent=String(data.rows.filter(r=>r.result).length);
    average.value.textContent=graded.length?(graded.reduce((n,r)=>n+r.result.score,0)/graded.length).toFixed(1)+"/10":"—";
   }
   showAssignmentWeek(week,data,{el,button,controls,subjectName,openRow:hw.openRow,statusText:hw.statusText,study,validRef:lessonFor});
   if(!row)return;
   next=row;extra.hidden=false;
   start.textContent="Bắt đầu học "+subjectName(row.subject);
   const lesson=matchRef(row.ref);
   hint.textContent=lesson?lesson.item.number+" · "+(lesson.item.title||row.title):"Môn được giao · "+row.title;
  }).catch(e=>{if(status.isConnected)status.textContent=e.message}).finally(()=>{
   start.disabled=false;if(today.isConnected)today.append(button("Xem tất cả bài được giao",assignments));
  });
 }
 const original=window.home;
 function drawHome(){view++;const r=original.call(window);mount();return r}
 let routingReady=false;
 window.home=()=>routingReady?openStudentRoute("#tong-quan",drawHome):drawHome();
 mount();
 const route=()=>{
  const key=location.hash;
  if(key==="#tong-quan"||!key){
   if(!app.querySelector("#classic-learning-hub-entry"))drawHome();
   return;
  }
  const task=key==="#thu-vien"?(isAdmin?adminPage("shelf"):studentPage("","books"))
   :isAdmin&&key==="#de-kiem-tra"?adminPage("import","",null,true)
   :isAdmin&&/^#giao-de\/[a-f0-9-]{36}$/i.test(key)?hw.admin("",key.slice(9))
   :isAdmin&&key==="#thoi-khoa-bieu"?schedulePage()
   :isAdmin&&key==="#soan-bai"?window.AURA_ADMIN_LESSONS()
   :!isAdmin&&key==="#ket-qua-hoc-tap"?hw.results()
   :!isAdmin&&key==="#thu-vien-de-luyen"?studentPage("","exams",true):isAdmin&&location.hash==="#gan-bai-23"?adminPage("import","",sampleRef):location.hash==="#bai-duoc-giao"?(isAdmin?hw.admin():hw.student()):location.hash==="#de-va-hoc-lieu"?(isAdmin?adminPage():studentPage()):null;
  task?.catch(e=>{const {msg}=page("Đề và học liệu");msg.textContent=e.message});
 };
 addEventListener("hashchange",route);
 const initialRoute=()=>requestAnimationFrame(()=>{routingReady=true;route()});
 if(document.readyState==="complete")initialRoute();
 else addEventListener("load",initialRoute,{once:true});
 function goAssign(id){return openStudentRoute("#giao-de/"+id,()=>hw.admin("",id));}
 function adminTabs(mode,ref,examOnly){
  const tabs=controls();
  tabs.classList.add("aura-view-tabs");
  tabs.setAttribute("role","group");tabs.setAttribute("aria-label","Các mục kho học liệu");
  const options=examOnly?[["import","Nhập đề PDF"],["auto","Tạo từ ngân hàng"],["shelf","Đề đã lưu"]]
   :[["shelf","Kho đã lưu"],["import","Nhập PDF bên ngoài"],["auto","Tự tạo đề"]];
  for(const [key,label] of options){
   const tab=button(label,()=>adminPage(key,"",ref,examOnly),key===mode);
   tab.setAttribute("aria-pressed",String(key===mode));tabs.append(tab);
  }
  return tabs;
 }
 async function adminPage(mode="auto",notice="",ref=null,examOnly=false,justPublished=null){
  const token=++view;
  const {root,msg}=page(examOnly?"Đề & kiểm tra":"Kho đề & học liệu lớp 6",notice);
  window.setActive?.(examOnly?"exams":"library");
  if(justPublished){
   const next=el("section",null,"hub-item");
   const studentLink=el("a","Mở Luyện đề bên Học sinh","btn primary");studentLink.href="student-direct.html#thu-vien-de-luyen";
   next.append(el("strong",justPublished.title),el("p","Bé có thể làm ngay trong Luyện đề trên trình duyệt này.","meta"),
    controls(studentLink,button("Giao ngay đề vừa đăng",()=>goAssign(justPublished.id))));
   root.append(next);
  }
  if(examOnly&&mode==="import"){
   const other=el("details",null,"study-more");other.append(el("summary","Đề đã lưu và tạo đề từ ngân hàng"),
    controls(button("Đề đã lưu",()=>adminPage("shelf","",ref,true)),button("Tạo từ ngân hàng",()=>adminPage("auto","",ref,true))));
   root.append(other);
  }else root.append(adminTabs(mode,ref,examOnly));
  if(mode==="shelf"&&!examOnly&&window.AURA_CLASSIC_SOURCES){
   const old=el("details");old.append(el("summary","Nguồn đã lưu và soạn bài"),controls(
    button("Kho PDF nguồn cũ",()=>window.AURA_CLASSIC_SOURCES.openSourceShelf()),
    button("Soạn hoặc sửa bài giảng",()=>window.AURA_ADMIN_WORKSPACE.compose())));
   root.append(old);
  }
  if(mode==="auto")autoEditor(root,ref,examOnly);
  if(mode==="import")importEditor(root,ref,examOnly);
  const [saved,attempts]=await Promise.all([all("items"),all("attempts")]);
  const items=examOnly?saved.filter(x=>x.kind!=="lesson"):saved;
  if(token!==view||!root.isConnected)return;
  const savedList=examOnly&&mode==="import"?el("details",null,"study-more"):root;
  if(savedList!==root){savedList.open=!!justPublished;savedList.append(el("summary","Đề trên trình duyệt này ("+items.length+")"));root.append(savedList);}
  else root.append(el("h3","Đã lưu trên máy này"));
  if(!items.length)savedList.append(el("p","Chưa có đề hoặc tài liệu.","meta"));
  for(const row of items.sort((a,b)=>b.at-a.at)){
   const {title,published,kind,subject}=row;
   const details=el("details");details.append(el("summary",title+" · "+(published?"Đang hiện cho học sinh":row.assignedOnly?"Chỉ bài được giao":"Bản nháp")),
    el("p",subjectName(subject)+" · "+row.scope+" · "+labels[kind],"meta"));
   if(row.pdf)details.append(controls(button("Tải PDF gốc",()=>download(row)),
    button("Soạn bài từ PDF này",()=>window.AURA_CLASSIC_SOURCES?.composeFrom("aura-hub-"+row.id))));
   if(isWebExam(row))details.append(el("p","Làm trực tiếp trên web · "+row.questions.length+" câu","meta"));
   if(row.questions.length){
    const check=el("details");check.append(el("summary","Xem câu hỏi và đáp án"));
    const ol=el("ol");
    for(const q of row.questions){
     const li=el("li",q.prompt+" · Đáp án: "+alphabet[q.answer]+" ("+q.options[q.answer]+")");
     if(kind==="auto"||!q.options.every((o,i)=>o===alphabet[i]))li.append(el("p",q.options.map((o,i)=>alphabet[i]+". "+o).join(" · "),"meta"));
     if(q.note)li.append(el("p",q.note,"meta"));
     if(q.steps?.length){const steps=el("ol");q.steps.forEach(step=>steps.append(el("li",step)));li.append(steps);}
     ol.append(li);
    }check.append(ol);details.append(check);
   }
   details.append(button(published?"Thu về bản nháp":"Hiện cho học sinh",async()=>{
    const updated=await changeItem(row.id,live=>({...live,published:!published}));
    await adminPage(mode,updated.published?"Đã hiện cho học sinh trên trình duyệt này.":"Đã thu về bản nháp.",ref,examOnly,updated.published&&kind!=="lesson"?updated:null);
   },!published));
   if(published&&kind!=="lesson")details.append(button("Giao đề này",()=>goAssign(row.id)),
    el("p","Thu về bản nháp chỉ ẩn khỏi kho tự luyện; không hủy bài đã giao.","meta"));
   attachmentEditor(details,row,mode,ref,examOnly);
   const last=attempts.filter(a=>a.forId===row.id).sort((a,b)=>b.at-a.at)[0];
   if(last)details.append(el("p","Lượt làm gần nhất trên máy: "+last.correct+"/"+last.total+" · "+localDate(last.at),"meta"));
   savedList.append(details);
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
 function attachmentEditor(details,row,mode,entryRef,examOnly){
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
     await adminPage(mode,"Đã gắn học liệu vào đúng bài SGK.",selected,examOnly);
    },true));
   if(chosen)editor.append(button("Gỡ khỏi bài SGK",async()=>{
    await changeItem(row.id,live=>({...live,lessonRef:null}));
    await adminPage(mode,"Đã gỡ khỏi trang bài học. Học liệu vẫn còn trong kho.",entryRef,examOnly);
   }));
  });
 }
 function autoEditor(root,preselect,examOnly){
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
    await adminPage("auto","Đã tạo đề nháp. Anh có thể mở đề để xem đáp án trước khi hiện cho học sinh.",ref,examOnly);
   },true));
 }
 function importEditor(root,preselect,examOnly){
  const p=pickers(true,preselect);
  const kind=select([...(examOnly?[]:[["lesson",labels.lesson]]),["exam",labels.exam],["test",labels.test]]);
  const file=el("input");file.type="file";file.accept=".pdf,application/pdf";
  const title=el("input");title.maxLength=120;title.placeholder="Ví dụ: Đề giữa kỳ từ trường";
  const reuse=select([["","Dùng tệp mới"]]);
  let older=[];
  const reuseLabel=field("Hoặc chọn PDF nguồn đã lưu",reuse);reuseLabel.hidden=true;
  window.AURA_CLASSIC_SOURCES?.sourcePdfs().then(rows=>{
   older=rows;for(const r of older)reuse.append(option(r.title,r.id));reuseLabel.hidden=!older.length;
  }).catch(()=>{});
  reuse.onchange=()=>{
   file.disabled=!!reuse.value;
   const entry=older.find(r=>r.id===reuse.value);
   if(entry&&!title.value.trim())title.value=entry.title;
  };
  const key=el("textarea");key.rows=2;key.maxLength=240;key.placeholder="A C B D";
  const keyLabel=field("Đáp án trắc nghiệm theo thứ tự (không bắt buộc)",key);
  const selectedFile=()=>older.find(r=>r.id===reuse.value)?.pdf??file.files?.[0];
  let assignedProfile="",assignedDue="";
  function assignControls(confirm){
   const panel=el("section",null,"hub-item"),profile=select([["","Đang tải hồ sơ…"]]),due=hw.dateInput();
   if(assignedDue)due.value=assignedDue;
   profile.addEventListener("change",()=>{assignedProfile=profile.value;});
   due.addEventListener("change",()=>{assignedDue=due.value;});
   const inline=el("details"),name=el("input");name.maxLength=40;
   const profileHint=el("p","","meta");
   async function listProfiles(prefer){
    const people=await hw.profiles();
    if(!panel.isConnected)return;
    profile.replaceChildren(option("Chọn học sinh",""),...people.map(q=>option(q.name,q.id)));
    profile.value=people.some(q=>q.id===prefer)?prefer:people.length===1?people[0].id:"";
    profileHint.textContent=people.length?"":"Chưa có hồ sơ. Anh có thể tạo ngay bên dưới, không mất đề đang nhập.";
    if(!people.length)inline.open=true;
   }
   inline.append(el("summary","Tạo hồ sơ mới tại đây"),field("Tên học sinh mới",name),button("Tạo hồ sơ tại chỗ",async()=>{
    const person=await hw.createProfile(name.value);
    assignedProfile=person.id;await listProfiles(assignedProfile);name.value="";inline.open=false;
   }));
   panel.append(el("h4","Giao thẳng cho học sinh"),el("p","Sau khi soát đáp án, chọn hồ sơ và hạn nộp. Đề này chỉ vào Bài được giao, không vào Luyện đề.","meta"),
    controls(field("Học sinh nhận đề ngay",profile),field("Hạn nộp đề này (giờ Việt Nam)",due)),
    profileHint,inline,button("Xác nhận đáp án và giao bài",async()=>{
     if(confirm())await save(true,false,{profileId:profile.value,dueValue:due.value});
    },true));
   void listProfiles(assignedProfile).catch(e=>{if(panel.isConnected)profileHint.textContent=e.message;});
   return panel;
  }
  const assistant=examSuggestions({el,button,field,controls,key,selection:p.selection,source:selectedFile,publish:()=>save(true,true),assignControls:examOnly?assignControls:null});
  const desc=el("p","","meta"),ready=el("p",null,"meta");
  const saveWeb=button("Lưu đề làm trên web",()=>save(true));
  const saveOriginal=button("Lưu PDF làm bản nháp",()=>save(false));
  let saving=false;
  assistant.box.addEventListener("exam-conversion",e=>{
   ready.textContent=e.detail?"Đáp án đã được xác nhận.":examOnly?"Rà đáp án, rồi đăng vào Luyện đề. Chỉ chọn hồ sơ nếu muốn giao riêng.":"Soát câu hỏi và đáp án; bấm Xác nhận và đăng đề hoặc lưu bản nháp.";
  });
  function refresh(clearText){
   assistant.reset(clearText);
   if(kind.value!=="lesson"&&selectedFile())void assistant.readPdf();
  }
  p.inputs.forEach(input=>input.addEventListener("change",()=>{if(kind.value!=="lesson")assistant.rescope();}));
  file.addEventListener("change",()=>refresh(true));reuse.addEventListener("change",()=>refresh(true));
  function explain(){
   const lesson=kind.value==="lesson";
   assistant.box.hidden=keyLabel.hidden=ready.hidden=saveWeb.hidden=lesson;
   desc.textContent=lesson?"Bài giảng được lưu như tài liệu PDF."
    :"AURA tự đọc phần chữ của PDF trắc nghiệm và tạo câu hỏi để học sinh làm ngay trên web. PDF gốc được giữ để đối chiếu.";
   refresh(true);
  }
  kind.onchange=explain;explain();
  const pdfLabel=field("Tệp PDF bên ngoài (tối đa 15 MiB)",file);
  if(examOnly){
   const subjectField=p.container.firstElementChild;
   const details=el("details",null,"study-more");
   details.append(el("summary","Tùy chọn đề: tên, chương, PDF đã lưu và bản nháp"),
    controls(field("Loại tài liệu",kind),field("Tên tài liệu",title)),p.container,reuseLabel,keyLabel,controls(saveWeb,saveOriginal));
   root.append(el("h3","1. Tải đề PDF"),pdfLabel,controls(subjectField),desc,details,el("h3","2. Rà đáp án và đăng"),assistant.box,ready);
  }else root.append(el("h3","Thêm đề thi, bài kiểm tra hoặc bài giảng PDF"),
   el("p","Chọn môn, chương và một bài cụ thể để PDF hiện trong đúng bài SGK, ở bất kỳ môn nào đang có.","meta"),controls(field("Loại tài liệu",kind),field("Tên tài liệu",title)),
   p.container,pdfLabel,reuseLabel,desc,assistant.box,ready,saveWeb,keyLabel,saveOriginal);
  async function save(webOnly,publish=false,assign=null){
   if(saving)return;
   saving=true;
   try{
    const previous=older.find(r=>r.id===reuse.value),f=selectedFile(),type=kind.value,approved=assistant.approved();
    if(!f||f.size<5||f.size>15*1024*1024||(!previous&&!f.name.toLowerCase().endsWith(".pdf"))||await f.slice(0,5).text()!=="%PDF-")
     throw Error("Chọn tệp PDF hợp lệ, tối đa 15 MiB.");
    if(f!==selectedFile()||type!==kind.value||approved!==assistant.approved())throw Error("Thông tin đề vừa thay đổi. Hãy kiểm tra và bấm lưu lại.");
    if(webOnly&&(!approved||type==="lesson"))throw Error("Chưa có bộ câu hỏi đã kiểm tra. Hãy đối chiếu nội dung và xác nhận đáp án trước khi lưu đề làm trên web.");
    const questions=type==="lesson"?[]:approved??keyQuestions(key.value);
    const {subject,scope,ref}=p.selection();
    const row={id:crypto.randomUUID(),at:Date.now(),kind:type,subject,scope,lessonRef:ref,title:title.value.trim()||previous?.title||f.name||"Tài liệu PDF",
     questions,...(approved&&type!=="lesson"?{webExam:true,examFormat:1}:{}),pdf:new Blob([f],{type:"application/pdf"}),fileName:f.name||"tai-lieu.pdf",published:publish,...(assign?{assignedOnly:true}:{})};
    if(assign){
     const {learner,work}=await hw.prepareAssignment(row,assign.profileId,assign.dueValue);
     if(!root.isConnected||approved!==assistant.approved()||f!==selectedFile()||type!==kind.value)throw Error("Đề đã thay đổi. Hãy soát lại trước khi giao.");
     await addExamWithAssignment(row,work);
     return await adminPage("shelf","Đã giao đề cho "+learner.name+". Học sinh mở Bài được giao để làm; kết quả sẽ lưu theo hồ sơ.",ref,examOnly);
    }
    await add("items",row);
    await adminPage("import",publish?"Đã đăng đề. Học sinh có thể làm ngay trong Luyện đề trên trình duyệt này.":approved&&type!=="lesson"?"Đã lưu đề làm trên web ở bản nháp. Mở đề vừa lưu và chọn Hiện cho học sinh.":"Đã lưu PDF làm bản nháp. Tệp vẫn nằm trên máy này.",ref,examOnly,publish?row:null);
   }finally{saving=false;}
  }
 }
 async function studentPage(initialSubject="",initialTab="all",practice=false){
  const token=++view;const {root,msg}=page(practice?"Luyện đề":"Thư viện lớp 6");
  window.setActive?.(practice?"study-practice":"library");
  const filters=el("div",null,"aura-filter-card");
  const shelf=el("div",null,"library-shelf");
  const navigation=el("nav",null,"hub-controls library-tabs");navigation.setAttribute("aria-label","Các nhóm trong Thư viện");
  const subject=select([["","Tất cả các môn"],...subjects6.map(s=>[s.id,s.title])]);subject.value=initialSubject;
  const query=el("input");query.type="search";query.placeholder="Tên, chương hoặc bài…";
  let tab=initialTab,items=[],published=[],pending=true;
  root.append(...(practice?[controls(button("Mở bài được giao",assignments))]:[navigation]),filters,shelf);
  const tabs=Object.entries(libraryTabs).map(([value,name])=>{
   const control=button(name,()=>{
    if(value==="exams")return openLibrary("exams");
    tab=value;paintTabs();draw();
   });
   navigation.append(control);return [value,control];
  });
  function paintTabs(){
   for(const [value,control] of tabs){const on=value===tab;control.setAttribute("aria-pressed",String(on));control.classList.toggle("primary",on);control.classList.toggle("soft",!on)}
  }
  filters.append(controls(field("Lọc theo môn",subject),field("Tìm trong thư viện",query),button("Làm mới danh sách",()=>studentPage(subject.value,tab,practice))));
  function renderHeading(label){
   const group=el("section",null,"library-group");group.append(el("h3",label));shelf.append(group);return group;
  }
  function hit(id,terms){return (!subject.value||id===subject.value)&&searchKey(terms).includes(searchKey(query.value))}
  function draw(){
   shelf.replaceChildren();
   if(tab==="books"){
    const group=renderHeading("Sách giáo khoa điện tử");
    group.append(el("p","Đường dẫn chính thức của Nhà xuất bản Giáo dục Việt Nam; một số sách có thể yêu cầu quyền đọc.","meta"));
    const grid=el("div",null,"library-grid");
    for(const book of bookCatalog.filter(b=>hit(b.subject,b.title))){
     const article=el("article",null,"hub-item");
     const link=el("a","Mở sách tại nhà xuất bản");link.href=book.url;link.target="_blank";link.rel="noopener noreferrer";
     article.append(el("h4",book.title),link,button("Mở bài học · "+subjectName(book.subject),()=>study({subject:book.subject})));
     grid.append(article);
    }
    group.append(grid);
    const extra=!subject.value?supplementaryBooks.filter(([name])=>searchKey(name).includes(searchKey(query.value))):[];
    if(extra.length){
     const shelf=renderHeading("Môn bổ sung · Nguồn NXB");
     shelf.append(el("p","Đây là nguồn chính thức để tham khảo. Các môn này chưa có bài giảng AURA.","meta"));
     const books=el("div",null,"library-grid");
     for(const [name,url] of extra){
      const card=el("article",null,"hub-item"),link=el("a","Mở nguồn NXB · "+name);
      link.href=url;link.target="_blank";link.rel="noopener noreferrer";
      card.append(el("h4",name),link);books.append(card);
     }
     shelf.append(books);
    }
    if(!grid.childElementCount&&!extra.length)group.append(el("p","Không tìm thấy sách phù hợp.","meta"));
    if((!subject.value||subject.value==="lsdl")&&!query.value.trim()){
     const update=el("aside",null,"hub-item"),link=el("a","Xem thông báo SGK 2026–2027 của NXB");
     link.href=publisherCommunique;link.target="_blank";link.rel="noopener noreferrer";
     const reader=el("a","Xem Lịch sử và Địa lí 6 trên cổng tập huấn NXB");
     reader.href="https://taphuan.olm.vn/tap-huan/doc-sach/sgk-lich-su-va-dia-li-6.4830326427";reader.target="_blank";reader.rel="noopener noreferrer";
     update.append(el("h4","Đối chiếu ấn bản mới"),el("p","NXB có thông báo chỉnh lý Lịch sử và Địa lí 6. AURA chưa xác nhận các số trang hiện tại khớp bản đọc trên cổng tập huấn.","meta"),controls(link,reader));
     group.append(update);
    }
    return;
   }
   if(pending){shelf.append(el("p","Đang tải tài liệu trên trình duyệt này…","meta"));return}
   const groups=tab==="all"?["materials","exams"]:[tab];
   for(const section of groups){
    const group=renderHeading(libraryTabs[section]);
    let count=0;
    for(const r of items){
     if((section==="materials")!==(r.kind==="lesson"))continue;
     const ref=lessonFor(r.lessonRef,r.subject);
     const target=matchRef(ref);
     const where=[subjectName(r.subject),target?units(target.subject)[target.group].title:null,target?.item.number,target?.item.title||(!target?r.scope:null)].filter(Boolean).join(" · ");
     if(!hit(r.subject,r.title+" "+where+" "+labels[r.kind]))continue;
     const article=el("article",null,"hub-item");
     article.append(el("h4",r.title),el("p",where+" · "+labels[r.kind],"meta"));
     const actions=controls();
     if(r.pdf)actions.append(button("Tải PDF · "+r.title,()=>download(r)));
     if(ref)actions.append(button("Mở bài học liên quan",()=>showLesson(ref)));
     if(r.questions.length)actions.append(button("Làm bài · "+r.title,()=>take(r,null,ref),true));
     article.append(actions);group.append(article);count++;
    }
    if(section==="materials"&&!subject.value)for(const r of published){
     if(!hit("",r.title+" "+r.sourceTitle))continue;
     const details=el("details"),body=el("p",r.body,"hub-answer");
     details.append(el("summary",r.title),el("p","Bài giảng Admin đã xuất bản · Nguồn: "+r.sourceTitle,"meta"),body);
     group.append(details);count++;
    }
    if(!count){
     const empty=section==="exams"&&!query.value.trim()&&!subject.value
      ?"Chưa có đề luyện. Đề mới sẽ hiện ở đây sau khi Quản trị xuất bản."
      :"Chưa có mục phù hợp trên trình duyệt này.";
     group.append(el("p",empty,"meta"));
    }
   }
  }
  subject.onchange=query.oninput=draw;paintTabs();draw();
  try{
   const [list,notes]=await Promise.all([all("items"),window.AURA_CLASSIC_SOURCES?.publishedLessons()??[]]);
   if(token!==view||!root.isConnected)return;
   items=list.filter(r=>r.published).sort((a,b)=>b.at-a.at);published=notes;
  }catch(e){if(root.isConnected)msg.textContent=e.message||"Chưa đọc được tài liệu trên máy này."}
  finally{pending=false;if(token===view&&root.isConnected)draw()}
 }
 function showLesson(ref){
  window.setActive?.("lessons");
  const path=pathFor(ref);
  if(location.hash===path)window.AURA_GUIDED_MATH6?.openRef(ref);
  else location.hash=path;
 }
 async function mountResources(root,ref){
  if(!matchRef(ref)||root.querySelector(".lesson-resources"))return;
  lastVisit=rememberLesson(ref);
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
   const li=el("li");
   li.append(el("strong","Câu "+(i+1)+" · "+(correct?"Đúng":"Chưa đúng")),
    el("p","Em chọn "+alphabet[selected[i]]+" · Đáp án đúng "+alphabet[q.answer]+". "+q.options[q.answer]));
   if(q.note)li.append(el("p",q.note));
   if(q.steps?.length){
    const steps=el("ol");q.steps.forEach(step=>steps.append(el("li",step)));
    li.append(el("strong","Cách giải"),steps);
   }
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
   assignment?button("Về bài được giao",assignment.back):button("Về kho đề",()=>studentPage(row.subject,"exams",true)),
   ...(returnRef?[button("Về bài SGK",()=>showLesson(returnRef),true)]:[])));
  if(assignment)root.append(el("p","Hạn nộp: "+deadlineText(assignment.row.due),"meta"));
  if(isWebExam(row)){
   root.append(el("p",subjectName(row.subject)+" · "+row.questions.length+" câu trắc nghiệm · Thang điểm 10","meta"),
    el("p","Chọn một đáp án mỗi câu. Các câu bằng điểm nhau. Làm xong, bấm Nộp bài.","meta"));
   const original=el("details");original.append(el("summary","PDF gốc để đối chiếu (nếu cần)"),button("Tải PDF đề gốc",()=>download(row)));
   root.append(original);
  }else if(row.pdf)root.append(el("p","Đọc đề trong PDF rồi chọn đáp án dưới đây.","meta"),button("Tải PDF đề gốc",()=>download(row)));
  const result=assignment?.row.result;
  if(result){
   root.append(el("p","Đã chấm · "+result.score+"/10 · "+result.correct+"/"+result.total+" câu đúng"));
   reviewFor(root,row,result.selected,returnRef);return;
  }
  const fieldsets=[],marks=[];
  const progress=isWebExam(row)?el("section",null,"hub-item"):null;
  const count=el("p","","meta");count.setAttribute("aria-live","polite");
  if(progress){
   const nav=controls();nav.setAttribute("aria-label","Chuyển đến câu");
   row.questions.forEach((_,i)=>{
    const jump=button(String(i+1),()=>{
     fieldsets[i].scrollIntoView({block:"start"});fieldsets[i].focus({preventScroll:true});
    });
    marks.push(jump);nav.append(jump);
   });
   progress.append(el("h3","Phiếu làm bài"),count,nav);root.append(progress);
  }
  const fields=row.questions.map((q,i)=>{
   const box=el("fieldset",null,"hub-question");box.tabIndex=-1;box.style.scrollMarginTop="90px";
   fieldsets.push(box);box.append(el("legend",(row.kind==="auto"?(i+1)+". ":"")+q.prompt));
   const labelChoices=row.kind==="auto"||isWebExam(row)||!q.options.every((value,j)=>value===alphabet[j]);
   const radios=q.options.map((choice,j)=>{
    const input=el("input");input.type="radio";input.name="q"+i;input.value=String(j);
    const label=el("label");label.append(input,document.createTextNode(" "+(labelChoices?alphabet[j]+". ":"")+choice));box.append(label);return input;
   });
   root.append(box);return radios;
  });
  function updateProgress(){
   if(!progress)return;
   const done=fields.map(inputs=>inputs.some(i=>i.checked));
   count.textContent="Đã trả lời "+done.filter(Boolean).length+"/"+done.length+" câu";
   marks.forEach((b,i)=>{
    b.setAttribute("aria-label","Đến câu "+(i+1)+" · "+(done[i]?"đã trả lời":"chưa trả lời"));
    b.classList.toggle("primary",done[i]);b.classList.toggle("soft",!done[i]);
   });
  }
  if(progress){fields.flat().forEach(r=>r.addEventListener("change",updateProgress));updateProgress();}
  root.append(button(assignment?"Nộp bài được giao":"Nộp bài luyện",async n=>{
   const selected=fields.map(inputs=>inputs.findIndex(i=>i.checked));
   if(selected.includes(-1)){
    const target=fieldsets[selected.indexOf(-1)];
    target.scrollIntoView({block:"start"});target.focus({preventScroll:true});
    throw Error("Em còn "+selected.filter(a=>a<0).length+" câu chưa trả lời.");
   }
   if(assignment)return assignment.submit(selected);
   const correct=row.questions.filter((q,i)=>q.answer===selected[i]).length;
   const current=await run("items","readonly",os=>os.get(row.id));
   if(!current?.published||(returnRef&&current.lessonRef!==returnRef))throw Error("Đề đã được thu về. Em quay lại kho đề để chọn bài khác.");
   await add("attempts",{id:crypto.randomUUID(),forId:row.id,at:Date.now(),correct,total:selected.length});
   n.remove();fields.flat().forEach(i=>i.disabled=true);
   root.append(el("p","Điểm: "+Math.round(correct/selected.length*100)/10+"/10","hub-result-score"));
   reviewFor(root,row,selected,returnRef);
   root.append(button("Làm lại bài này",()=>take(row,null,returnRef)));
   msg.textContent="Kết quả: "+correct+"/"+selected.length+" câu đúng.";
   msg.tabIndex=-1;msg.focus();
  },true));
 }
}
