import {courses,subjectName,questionsFor,listExams,addExam,hideExam,showExam} from "./hoc-moi-data.js?v=1";
import {suggestGrade6} from "./classic-grade6-solver.js?v=4";
import {readExamPdf} from "./classic-pdf-text.js?v=1";

const app=document.querySelector("#workspace"), alphabet="ABCD";
let view=0;
const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node;};
function link(text,href,cls){const a=el("a",text,cls);a.href=href;return a;}
function button(text,handler,cls){const b=el("button",text,cls);b.type="button";b.addEventListener("click",handler);return b;}
function area(cls,...children){const n=el("div",null,cls);n.append(...children);return n;}
function field(text,control){const l=el("label",null,"field");l.append(el("span",text),control);return l;}
function opt(text,value){const o=el("option",text);o.value=value;return o;}
function detail(text,...nodes){const d=el("details");d.append(el("summary",text),...nodes);return d;}
function status(){const p=el("p","","status");p.setAttribute("role","status");return p;}
function tile(title,sub,url){const a=link(null,url,"tile");a.append(el("strong",title));if(sub)a.append(el("span",sub));return a;}
function screen(title,subtitle,back){
 const root=el("section"),h=el("h1",title);h.tabIndex=-1;
 if(back)root.append(link(back[0],back[1],"back"));
 root.append(h);if(subtitle)root.append(el("p",subtitle,"hint"));
 app.replaceChildren(root);document.title=title+" · AURA Study";window.scrollTo(0,0);h.focus({preventScroll:true});return root;
}
const urlCourse=id=>"#hoc/"+id;
const urlGroup=(id,i)=>urlCourse(id)+"/"+i;
const urlLesson=(id,i,n)=>"#bai/"+id+"/"+i+"/"+n;
const localRead=key=>{try{return localStorage.getItem("aura-hoc-moi:"+key);}catch{return null;}};
const localWrite=(key,value)=>{try{localStorage.setItem("aura-hoc-moi:"+key,value);return true;}catch{return false;}};
const asIndex=n=>/^\d{1,3}$/.test(n??"")?Number(n):-1;
function lessonAt(id,i,n){const c=courses.find(c=>c.id===id),g=c?.groups[asIndex(i)];return {c,g,l:g?.lessons[asIndex(n)]};}
function readResume(){
 const raw=localRead("resume");
 if(raw){const [id,i,n]=raw.split("/");const {l}=lessonAt(id,i,n);if(l?.title)return {path:urlLesson(id,i,n),label:l.number+" · "+l.title};}
 return null;
}
function home(){
 const root=screen("Học lớp 6",""),hero=el("section",null,"hero");
 const h=root.querySelector("h1");
 hero.append(el("p","Ôn theo sách giáo khoa","badge"),h,el("p","Chọn một bài để ôn, hoặc làm đề và xem lời giải sau khi nộp."));
 root.prepend(hero);
 root.append(area("grid actions",tile("Học theo SGK","Chọn môn, chương và bài học.","#hoc"),tile("Làm đề","Chọn đề, nộp bài và xem điểm.","#de")));
 const resume=readResume();
 if(resume)root.append(area("card",el("h2","Học tiếp"),link(resume.label,resume.path)));
}
function curriculum(id,g){
 if(!id){
  const root=screen("Học theo SGK","Chọn môn học.",["Về trang chủ","#trang-chu"]);
  root.append(area("grid",...courses.map(c=>tile(c.title,c.groups.length+" chương hoặc chủ đề",urlCourse(c.id)))));
  return;
 }
 const c=courses.find(x=>x.id===id);if(!c){location.hash="hoc";return;}
 if(g==null){
  const root=screen(c.title+" 6","Chọn chương hoặc chủ đề.",["Tất cả môn","#hoc"]);
  root.append(area("rows",...c.groups.map((r,i)=>tile(r.title,r.lessons.length+" mục",urlGroup(id,i)))));return;
 }
 const group=c.groups[asIndex(g)];if(!group){location.hash=urlCourse(id);return;}
 const root=screen(group.title,"Chọn bài muốn học.",[c.title+" 6",urlCourse(id)]);
 root.append(area("rows",...group.lessons.map((r,i)=>tile(r.number+(r.title?" · "+r.title:""),r.title?null:"Đọc từ nguồn SGK",urlLesson(id,g,i)))));
}
function lesson(id,i,n){
 const {c,g,l}=lessonAt(id,i,n);if(!l){location.hash="hoc";return;}
 const title=l.number+(l.title?" · "+l.title:"");
 const root=screen(title,c.title+" 6 · "+g.title,["Về danh sách bài",urlGroup(id,i)]);
 if(l.title){
  localWrite("resume",[id,i,n].join("/"));
  root.append(area("card",el("h2","Điều cần nhớ"),el("p",l.goal),el("p",l.method)));
  if(l.examples?.length){
   const examples=el("ol");for(const example of l.examples)examples.append(el("li",example));
   root.append(area("card",el("h2","Ví dụ"),examples));
  }
  if(l.quiz?.length)root.append(detail("Luyện nhanh · "+l.quiz.length+" câu",quiz(l.quiz,{practice:false})));
 }else root.append(el("p","Mục này chưa có bài giảng riêng. Em có thể đọc ở nguồn SGK."));
 const reference=detail("Nguồn SGK và bài trên Classic");
 if(l.source){const a=link("Mở sách ở nhà xuất bản",l.source);a.target="_blank";a.rel="noopener noreferrer";reference.append(area("controls",a));}
 reference.append(area("controls",link("Mở bài đầy đủ trên Classic",l.classic)));
 root.append(reference);
}
function quiz(questions,{practice=true,key=null}={}){
 const box=area(""),form=el("form"),notice=status(),submit=button(practice?"Nộp bài":"Kiểm tra đáp án",()=>{});
 submit.type="submit";
 questions.forEach((q,i)=>{
  const fs=el("fieldset",null,"question"),legend=el("legend",practice&&/^Câu\s+\d+/iu.test(q.prompt)?q.prompt:"Câu "+(i+1)+". "+q.prompt);
  fs.append(legend);
  q.options.forEach((option,j)=>{
   const radio=el("input");radio.type="radio";radio.name="q"+i;radio.value=String(j);
   const label=el("label",null,"choice");label.append(radio,el("span",alphabet[j]+". "+option));fs.append(label);
  });
  form.append(fs);
 });
 form.append(submit,notice);
 form.onsubmit=e=>{
  e.preventDefault();
  const selected=Array.from({length:questions.length},(_,i)=>form.querySelector('input[name="q'+i+'"]:checked'));
  const missed=selected.findIndex(v=>!v);
  if(missed>=0){notice.textContent="Em chưa trả lời câu "+(missed+1)+".";form.querySelector('input[name="q'+missed+'"]').focus();return;}
  const values=selected.map(r=>Number(r.value)),correct=questions.filter((q,i)=>values[i]===q.answer).length;
  const score=Math.round(correct*100/questions.length)/10,saved=key&&localWrite("score:"+key,JSON.stringify({score,correct,total:questions.length}));
  const result=el("h2",practice?"Điểm: "+score+"/10":"Đúng "+correct+"/"+questions.length+" câu");result.tabIndex=-1;
  const panel=area("section result",result,el("p",practice?correct+"/"+questions.length+" câu đúng.":"Xem lại đáp án ở dưới."));
  if(key&&!saved)panel.append(el("p","Trình duyệt không lưu được lượt làm này.","hint"));
  const rows=el("ol");
  questions.forEach((q,i)=>{
   const row=el("li",null,"question");
   row.append(el("h3",q.prompt),el("p","Em chọn: "+alphabet[values[i]]+". "+q.options[values[i]]),el("p","Đáp án đúng: "+alphabet[q.answer]+". "+q.options[q.answer]));
   if(typeof q.note==="string"&&q.note)row.append(el("p",q.note));
   if(Array.isArray(q.steps)&&q.steps.length){const steps=el("ol");for(const s of q.steps)if(typeof s==="string")steps.append(el("li",s));row.append(steps);}
   rows.append(row);
  });
  box.replaceChildren(panel,el("h3","Xem lại đáp án"),rows,area("controls",button("Làm lại",()=>{
   box.replaceWith(quiz(questions,{practice,key}));document.querySelector('input[name="q0"]')?.focus();
  },"secondary"),...(practice?[link("Chọn đề khác","#de","cta secondary")]:[])));
  result.focus();
 };
 box.append(form);return box;
}
function lastScore(key){
 try{const r=JSON.parse(localRead("score:"+key));return Number.isFinite(r?.score)?" · Lần gần nhất: "+r.score+"/10":"";}catch{return "";}
}
async function practice(key,token){
 const pending=screen(key?"Mở đề":"Làm đề","Đang đọc kho đề trên trình duyệt này…",["Về trang chủ","#trang-chu"]);
 const {exams,warning}=await listExams();if(token!==view||!pending.isConnected)return;
 const visible=exams.filter(x=>!x.hidden);
 if(key){
  const exam=visible.find(e=>e.key===key);
  if(!exam){pending.replaceChildren(link("Về danh sách đề","#de","back"),el("h1","Không thấy đề"),el("p",warning||"Đề chưa có trên trình duyệt này hoặc đã được ẩn."));return;}
  const root=screen(exam.title,subjectName(exam.subject)+" · "+exam.questions.length+" câu",["Về danh sách đề","#de"]);
  if(exam.legacy&&exam.pdf instanceof Blob&&exam.questions.some(q=>/^Câu \d+ trong PDF$/iu.test(q.prompt))){
   root.append(area("card",el("p","Đề Classic này dùng câu hỏi trong PDF gốc. Mở PDF rồi chọn đáp án trên web."),button("Tải PDF đề gốc",()=>{
    const blobUrl=URL.createObjectURL(exam.pdf),a=link("",blobUrl);a.download=exam.fileName||"de-goc.pdf";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(blobUrl),60000);
   },"secondary")));
  }
  root.append(quiz(exam.questions,{key}));return;
 }
 const root=screen("Làm đề","Chọn một đề để làm. Nộp bài xong mới hiện đáp án.",["Về trang chủ","#trang-chu"]);
 if(warning)root.append(el("p",warning,"status"));
 if(!visible.length)root.append(area("card",el("h2","Chưa có đề luyện"),el("p","Sau khi phụ huynh đăng đề trên trình duyệt này, đề sẽ hiện ở đây.")));
 else root.append(area("rows",...visible.map(e=>tile(e.title,subjectName(e.subject)+" · "+e.questions.length+" câu"+lastScore(e.key),"#lam/"+encodeURIComponent(e.key)))));
 root.append(detail("Bài đã giao trên Classic",link("Mở bài đã giao và điểm cũ","student-direct.html#bai-duoc-giao")));
}

function admin(){
 const root=screen("Thêm đề","Tải PDF trắc nghiệm có chữ, rà đáp án rồi đăng để bé làm ngay.",["Về trang chủ","#trang-chu"]);
 const file=el("input");file.type="file";file.accept=".pdf,application/pdf";
 const subject=el("select");subject.append(opt("Chọn môn",""),...courses.map(c=>opt(c.title,c.id)));
 const title=el("input");title.maxLength=120;title.placeholder="Mặc định lấy tên tệp";
 const raw=el("textarea");raw.rows=6;raw.maxLength=40000;raw.placeholder="Câu 1. Tính 1 + 1\nA. 1\nB. 2\nC. 3";
 const notice=status(),preview=area("rows"),sourceDetails=detail("Sửa phần chữ hoặc dán câu hỏi",field("Văn bản đề",raw));
 let epoch=0,selected=null,review=null,reading=false,publishing=false;
 function clearReview(){review=null;preview.replaceChildren();}
 function inspect(){
  clearReview();
  if(reading){notice.textContent="Đang đọc PDF…";return;}
  if(!subject.value){notice.textContent="Chọn môn để AURA dùng đúng ngân hàng câu hỏi.";subject.focus();return;}
  if(!raw.value.trim()){notice.textContent="Tải PDF có chữ hoặc dán câu hỏi.";return;}
  const out=suggestGrade6(raw.value,{subject:subject.value,pool:questionsFor(subject.value)});
  const suggested=out.rows.filter(row=>row.answer!=null).length;
  notice.textContent=out.issue||out.rows.length+" câu · Có gợi ý "+suggested+" câu. Anh kiểm tra trước khi đăng.";
  if(!out.complete){
   sourceDetails.open=true;
   if(/^Còn chữ trước Câu 1/.test(out.issue??"")){
    preview.append(button("Bỏ phần đầu trước Câu 1",()=>{
     const first=raw.value.search(/^[ \t]*(?:Câu(?:[ \t]+số)?[ \t]+1(?:[ \t]*[.):–-]|[ \t]+)|1[.)][ \t]+)/imu);
     if(first>0){raw.value=raw.value.slice(first);inspect();}
    },"secondary"));
   }
   return;
  }
  review=out.rows.map(row=>{
   const choice=el("select");choice.append(opt("Chưa chọn đáp án",""),...row.options.map((o,i)=>opt(alphabet[i]+". "+o,String(i))));
   if(row.answer!=null)choice.value=String(row.answer);
   const note=el("textarea");note.rows=2;note.maxLength=1000;
   const card=el("article",null,"card"),opts=el("ul");
   row.options.forEach((o,i)=>opts.append(el("li",alphabet[i]+". "+o)));
   card.append(el("h3","Câu "+row.number+". "+row.prompt),opts,field("Đáp án câu "+row.number,choice));
   if(row.reason)card.append(el("p",row.reason,"hint"));
   if(row.steps?.length){const steps=el("ol");row.steps.forEach(s=>steps.append(el("li",s)));card.append(detail("Xem cách giải gợi ý",steps));}
   card.append(detail("Thêm hoặc sửa lời giải",field("Lời giải câu "+row.number,note)));
   preview.append(card);return {row,choice,note};
  });
  preview.append(button("Xác nhận và đăng đề",publish));
 }
 async function publish(e){
  if(publishing||!review)return;
  const missing=review.find(x=>x.choice.value==="");
  if(missing){notice.textContent="Còn thiếu đáp án câu "+missing.row.number+". Chọn đáp án rồi đăng.";missing.choice.focus();return;}
  const button=e.currentTarget;
  publishing=true;button.disabled=file.disabled=subject.disabled=true;
  try{
   const questions=review.map(({row,choice,note})=>{
    const answer=Number(choice.value),custom=note.value.trim(),same=answer===row.answer;
    return {prompt:"Câu "+row.number+". "+row.prompt,options:row.options,answer,note:custom||(same?row.reason??"":""),...(!custom&&same&&row.steps?.length?{steps:row.steps}:{})};
   });
   const record={id:crypto.randomUUID(),at:Date.now(),subject:subject.value,
    title:(title.value.trim()||selected?.name?.replace(/\.pdf$/iu,"")||"Đề luyện "+subjectName(subject.value)).slice(0,120),questions};
   await addExam(record);
   if(!root.isConnected)return;
   clearReview();raw.value=title.value=file.value="";selected=null;sourceDetails.open=false;
   notice.replaceChildren(document.createTextNode("Đã đăng “"+record.title+"”. "),link("Mở đề để làm","#lam/"+encodeURIComponent("new:"+record.id)));
   notice.tabIndex=-1;notice.focus();void updateShelf();
  }catch(err){notice.textContent=err.message||"Chưa lưu được đề.";}
  finally{publishing=false;button.disabled=file.disabled=subject.disabled=false;}
 }
 file.onchange=async()=>{
  const save=++epoch;
  clearReview();raw.value="";selected=file.files?.[0]??null;reading=!!selected;
  if(!selected){notice.textContent="";return;}
  notice.textContent="Đang đọc PDF trên trình duyệt…";
  try{
   const text=await readExamPdf(selected);
   if(save!==epoch||!root.isConnected)return;
   reading=false;raw.value=text;inspect();
  }catch(e){if(save===epoch&&root.isConnected){reading=false;notice.textContent=e.message;sourceDetails.open=true;}}
 };
 subject.onchange=()=>{if(raw.value.trim())inspect();};
 raw.oninput=()=>{if(reading){epoch++;reading=false;}clearReview();notice.textContent="Bấm Rà đáp án để tạo lại đề từ phần chữ đã sửa.";};
 sourceDetails.append(button("Rà đáp án",inspect,"secondary"));
 const card=area("card",field("Môn học",subject),field("Tải đề PDF",file),detail("Đổi tên đề",field("Tên đề",title)),sourceDetails);
 const shelf=area("rows"),note=el("p","Đề đăng tại đây nằm trên trình duyệt này, không thay đổi đề cũ.","hint");
 root.append(card,notice,preview,detail("Đề đã có",note,shelf),detail("Quản trị Classic",link("Mở hồ sơ, bài giao và các công cụ cũ","admin-direct.html")));
 async function updateShelf(){
  const {exams,warning}=await listExams();if(!shelf.isConnected)return;
  shelf.replaceChildren();
  if(warning)shelf.append(el("p",warning,"status"));
  if(!exams.length)shelf.append(el("p","Chưa có đề."));
  for(const exam of exams){
   const row=area("card",el("h3",exam.title),el("p",exam.legacy?"Từ Classic, chỉ đọc":exam.hidden?"Đã ẩn":"Đã đăng","hint"));
   if(!exam.legacy){
    const alert=status(),b=button(exam.hidden?"Hiện lại":"Ẩn khỏi danh sách",async()=>{
     b.disabled=true;
     try{await (exam.hidden?showExam:hideExam)(exam);await updateShelf();}catch(e){alert.textContent=e.message;b.disabled=false;}
    },"secondary");
    row.append(b,alert);
   }
   shelf.append(row);
  }
 }
 void updateShelf();
}
function route(){
 const token=++view;
 let parts;
 try{parts=location.hash.slice(1).split("/").map(decodeURIComponent);}catch{home();return;}
 const [page,id,i,n]=parts;
 if(page==="hoc")curriculum(id,i);
 else if(page==="bai")lesson(id,i,n);
 else if(page==="de"||page==="lam")void practice(page==="lam"?id:null,token).catch(e=>{if(token===view)screen("Chưa mở được đề",e.message,["Về trang chủ","#trang-chu"]);});
 else if(page==="them-de")admin();
 else home();
}
addEventListener("hashchange",route);
route();
