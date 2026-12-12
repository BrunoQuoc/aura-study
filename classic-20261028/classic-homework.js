import {isMixed,canAssign,scoreMixed,mixedNote} from "./classic-mixed-exam.js?v=1";
import {openPilotDb,listLocal,profileCreate} from "./classic-assignment-store.js";

const VN="Asia/Ho_Chi_Minh";
const dt=new Intl.DateTimeFormat("vi-VN",{timeZone:VN,dateStyle:"short",timeStyle:"short"});
const day=new Intl.DateTimeFormat("en-CA",{timeZone:VN,year:"numeric",month:"2-digit",day:"2-digit"});
export const deadlineText=ms=>dt.format(ms);
const choiceKey="homework-active-profile";
const titles={todo:"Chưa làm",late:"Quá hạn",submitted:"Đã nộp",graded:"Đã chấm"};
function status(row,now=Date.now()){
 return row.result?.score!=null?"graded":row.result?"submitted":now>=row.due?"late":"todo";
}
export function makeHomework({db,all,add,get,el,select,field,button,controls,page,download,subjectName,subjects6,labels,showQuiz,openTimetable,lessonFor,study,showLesson}){
 let profilesDb;
 const profiles=async()=>listLocal(await (profilesDb??=openPilotDb().catch(e=>{profilesDb=null;throw e})), "profiles");
 function active(people){
  const saved=localStorage.getItem(choiceKey);
  return people.some(p=>p.id===saved)?saved:people.length===1?people[0].id:"";
 }
 async function currentProfile(){return active(await profiles())}
 function remember(id){try{localStorage.setItem(choiceKey,id)}catch{}}
 function pick(people,title,initial=""){
  const s=select([["","Chọn học sinh"],...people.map(p=>[p.id,p.name])]);s.value=initial;
  return [s,field(title,s)];
 }
 function dateInput(){
  const input=el("input");input.type="datetime-local";
  input.value=day.format(Date.now()+86400000)+"T20:00";
  return input;
 }
 async function update(id,fn){
  const conn=await db();
  return new Promise((resolve,reject)=>{
   const tx=conn.transaction("work","readwrite"),os=tx.objectStore("work"),r=os.get(id);
   let failure,value;
   r.onsuccess=()=>{try{value=fn(r.result);os.put(value)}catch(e){failure=e;tx.abort()}};
   tx.oncomplete=()=>resolve(value);
   tx.onabort=()=>reject(failure??Error("Không lưu được bài. Hãy thử lại."));
  });
 }
 function summary(root,rows){
  const counts=Object.keys(titles).map(id=>el("span",titles[id]+" "+rows.filter(a=>status(a)===id).length,"hub-pill"));
  root.append(controls(...counts));
 }
 async function createProfile(raw){
  if(raw.trim().length<2)throw Error("Nhập tên có ít nhất 2 ký tự.");
  return profileCreate(await (profilesDb??=openPilotDb().catch(e=>{profilesDb=null;throw e})),raw);
 }
 async function prepareAssignment(item,profileId,dueValue){
  if(!canAssign(item))throw Error("Chuyên đề chỉ dùng để tự luyện.");
  const learner=(await profiles()).find(p=>p.id===profileId);
  if(!learner)throw Error("Chọn học sinh nhận đề.");
  const now=Date.now(),due=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(dueValue)?Date.parse(dueValue+"+07:00"):NaN;
  if(!Number.isFinite(due)||due<=now)throw Error("Hạn nộp phải sau thời điểm hiện tại.");
  return {learner,work:{id:crypto.randomUUID(),learnerId:learner.id,itemId:item.id,title:item.title,subject:item.subject,kind:item.kind,scope:item.scope,lessonRef:lessonFor(item.lessonRef,item.subject),at:now,due,result:null}};
 }
 function create(root,itemId=""){
  const name=el("input");name.maxLength=40;name.placeholder="Ví dụ: Học sinh thử";
  root.append(controls(field("Tên hồ sơ học sinh",name),button("Tạo hồ sơ",async()=>{
   await createProfile(name.value);
   return admin("Đã tạo hồ sơ trên trình duyệt này.",itemId);
  })));
 }
 async function admin(notice="",itemId=""){
  window.setActive?.("assignments");
  const {root}=page("Giao bài có hạn nộp",notice);
  const go=(id)=>{const target=root.querySelector("#"+id);target?.scrollIntoView({block:"start"});target?.focus({preventScroll:true});};
  const heading=(text,id)=>{const title=el("h3",text);title.id=id;title.tabIndex=-1;title.style.scrollMarginTop="80px";return title;};
  root.append(controls(button("Tạo hồ sơ học sinh",()=>go("hw-profile")),button("Đến mục giao bài",()=>go("hw-assign")),button("Đến mục chấm điểm",()=>go("hw-grade")),button("Xếp thời khóa biểu",openTimetable)));
  const [items,people,rows]=await Promise.all([all("items"),profiles(),all("work")]);
  if(!root.isConnected)return;
  const exams=items.filter(x=>x.kind!=="lesson"&&x.published&&canAssign(x)).sort((a,b)=>b.at-a.at);
  root.append(el("p","Chọn đề đã hiện cho học sinh, chọn hồ sơ, rồi đặt hạn theo giờ Việt Nam. Chỉ lưu trên trình duyệt này.","meta"));
  root.append(heading("Hồ sơ học sinh","hw-profile"));
  create(root,itemId);
  if(people.length){
   const roster=el("details"),names=el("ul");
   for(const person of people)names.append(el("li",person.name));
   roster.append(el("summary",people.length+" hồ sơ trên máy này"),names);root.append(roster);
  }
  root.append(heading("Giao đề từ kho","hw-assign"));
  if(!exams.length)root.append(el("p","Chưa có đề đã hiện để giao. Anh có thể tạo đề hoặc nhập đề PDF trong Kho đề.","meta"));
  else if(itemId&&!exams.some(x=>x.id===itemId))root.append(el("p","Đề này không còn sẵn sàng để giao. Anh quay lại Đề & kiểm tra để chọn đề khác.","meta"));
  else if(!people.length)root.append(el("p","Tạo một hồ sơ trước khi giao bài.","meta"));
  else {
   const [person,personField]=pick(people,"Học sinh nhận đề",people.length===1?people[0].id:"");
   const exam=select(exams.map(x=>[x.id,x.title+" · "+labels[x.kind]]));if(exams.some(x=>x.id===itemId))exam.value=itemId;
   const due=dateInput();
   const destination=el("p","","meta");
   const describe=()=>{
    const item=exams.find(x=>x.id===exam.value);
    const ref=lessonFor(item?.lessonRef,item?.subject);
    destination.textContent=ref?"Nút Bắt đầu học sẽ mở "+subjectName(item.subject)+" · "+ref.split("|")[1]+"."
     :"Đề chưa gắn bài SGK. Nút Bắt đầu học sẽ mở mục lục môn "+subjectName(item?.subject)+".";
   };
   describe();exam.addEventListener("change",describe);
   root.append(controls(field("Đề cần giao",exam),personField,field("Hạn nộp (giờ Việt Nam)",due)),destination,
    button("Giao đề",async()=>{
     const p=people.find(x=>x.id===person.value);
     if(!p)throw Error("Chọn học sinh nhận đề.");
     const item=await get("items",exam.value);
     if(!item?.published||item.kind==="lesson"||!canAssign(item))throw Error("Đề không còn sẵn sàng để giao.");
     const now=Date.now(),until=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(due.value)?Date.parse(due.value+"+07:00"):NaN;
     if(!Number.isFinite(until)||until<=now)throw Error("Hạn nộp phải sau thời điểm hiện tại.");
     await add("work",{id:crypto.randomUUID(),learnerId:p.id,itemId:item.id,title:item.title,subject:item.subject,kind:item.kind,scope:item.scope,lessonRef:lessonFor(item.lessonRef,item.subject),at:now,due:until,result:null});
     return admin("Đã giao đề cho "+p.name+".");
    },true));
  }
  root.append(heading("Theo dõi bài đã giao","hw-grade"));summary(root,rows);
  const toGrade=el("input");toGrade.type="checkbox";
  const filtered=el("p","Không có bài chờ chấm.","meta");filtered.hidden=true;
  if(rows.length)root.append(field("Chỉ hiện bài chờ chấm",toGrade),filtered);
  const cards=[];
  toGrade.onchange=()=>{
   let shown=0;
   for(const [node,pending] of cards){node.hidden=toGrade.checked&&!pending;if(!node.hidden)shown++}
   filtered.hidden=!toGrade.checked||shown>0;
  };
  if(!rows.length)root.append(el("p","Chưa có bài được giao.","meta"));
  for(const row of rows.sort((a,b)=>b.at-a.at)){
   const n=el("article",null,"hub-item");
   n.append(el("h4",row.title),el("p",(people.find(p=>p.id===row.learnerId)?.name??"Hồ sơ trên máy")+" · "+subjectName(row.subject)+" · Hạn "+deadlineText(row.due),"meta"),el("strong",titles[status(row)]));
   if(row.result?.score!=null)n.append(el("p",row.result.score+"/10"+(row.result.total?" · "+row.result.correct+"/"+row.result.total+" câu đúng":"")));
   if(row.result?.feedback)n.append(el("p","Nhận xét: "+row.result.feedback,"meta"));
   if(row.result?.submittedNote!=null){
    const answer=el("details");const note=el("p",row.result.submittedNote,"hub-answer");
    answer.append(el("summary","Xem bài nộp"),note);n.append(answer);
    if(row.result.score==null){
     const score=el("input");score.type="number";score.min=String(row.result.mixed?.earned??0);score.max=String(row.result.mixed?row.result.mixed.earned+row.result.mixed.manualMax:10);score.step=row.result.mixed?"0.25":"0.1";
     const feedback=el("textarea");feedback.maxLength=500;feedback.rows=2;
     n.append(controls(field("Điểm /10 · "+row.title,score),field("Nhận xét · "+row.title,feedback),button("Lưu điểm · "+row.title,async()=>{
      const value=Number(score.value);
      if(score.value===""||!Number.isFinite(value)||value<Number(score.min)||value>Number(score.max))throw Error("Nhập tổng điểm từ "+score.min+" đến "+score.max+".");
      await update(row.id,live=>{
       if(!live?.result||live.result.score!=null)throw Error("Bài này đã được chấm hoặc chưa nộp.");
       return {...live,result:{...live.result,score:live.result.mixed?Math.round(value*100)/100:Math.round(value*10)/10,feedback:feedback.value.trim().slice(0,500)}};
      });
      return admin("Đã chấm bài.");
     })));
    }
   }
   cards.push([n,!!row.result&&row.result.score==null]);root.append(n);
  }
  if(itemId)go(people.length?"hw-assign":"hw-profile");
 }
 async function student(selected="",filter="all",subject=""){
  window.setActive?.("assignments");
  const {root}=page("Bài được giao");
  root.append(controls(button("Về trang chủ",()=>window.home())));
  const {people,id,rows}=await context(selected);
  if(!root.isConnected)return;
  if(!people.length){root.append(el("p","Chưa có hồ sơ. Vào Admin để tạo hồ sơ trên trình duyệt này.","meta"));return}
  if(id)remember(id);
  const [person,personField]=pick(people,"Hồ sơ xem bài",id);
  person.addEventListener("change",()=>{remember(person.value);student(person.value).catch(e=>{const p=document.querySelector("[data-hub-page] [role=status]");if(p)p.textContent=e.message})});
  const subjectPick=select([["","Tất cả các môn"],...subjects6.map(s=>[s.id,s.title])]);subjectPick.value=subject;
  subjectPick.onchange=()=>student(id,filter,subjectPick.value);
  root.append(controls(personField,...(id?[field("Lọc bài theo môn",subjectPick)]:[])));
  if(!id){root.append(el("p","Chọn tên hồ sơ để xem bài của mình.","meta"));return}
  const mine=rows.filter(r=>!subject||r.subject===subject);
  const nav=controls(button("Tất cả",()=>student(id,"all",subject),filter==="all"),
   ...Object.entries(titles).map(([k,t])=>button(t+" ("+mine.filter(x=>status(x)===k).length+")",()=>student(id,k,subject),filter===k)));
  nav.classList.add("aura-view-tabs");nav.setAttribute("role","group");nav.setAttribute("aria-label","Trạng thái bài được giao");
  [...nav.children].forEach((tab,i)=>tab.setAttribute("aria-pressed",String(filter===(i===0?"all":Object.keys(titles)[i-1]))));
  root.append(nav);
  const shown=mine.filter(x=>filter==="all"||status(x)===filter);
  if(!shown.length)root.append(el("p","Không có bài nào ở mục này.","meta"));
  shown.forEach(row=>addCard(root,row));
 }
 async function results(selected=""){
  window.setActive?.("history");
  const {root,msg}=page("Kết quả học tập");
  root.append(controls(button("Về trang chủ",()=>window.home()),button("Lịch sử từ bản cũ",()=>window.history())));
  const {people,id,rows}=await context(selected);
  if(!root.isConnected)return;
  if(!people.length){root.append(el("p","Chưa có hồ sơ hoặc kết quả bài được giao trên trình duyệt này.","meta"));return}
  const [person,personField]=pick(people,"Hồ sơ xem kết quả",id);
  person.onchange=()=>{remember(person.value);results(person.value).catch(e=>{if(msg.isConnected)msg.textContent=e.message})};
  root.append(personField);
  if(!id){root.append(el("p","Chọn hồ sơ để xem kết quả của em.","meta"));return}
  const submitted=rows.filter(r=>r.result).sort((a,b)=>b.result.at-a.result.at);
  if(!submitted.length){root.append(el("p","Hồ sơ này chưa nộp bài nào.","meta"));return}
  const graded=submitted.filter(r=>status(r)==="graded");
  root.append(el("p",graded.length+" bài đã chấm · "+(submitted.length-graded.length)+" bài chờ chấm"
   +(graded.length?" · Trung bình "+(graded.reduce((n,r)=>n+r.result.score,0)/graded.length).toFixed(1)+"/10":""),"meta aura-result-summary"));
  submitted.forEach(r=>addCard(root,r));
 }
 function addCard(root,row,{inLesson=false}={}){
  const state=status(row),n=el("article",null,"hub-item");
  n.dataset.workState=state;
  n.append(el("h3",row.title),el("p",subjectName(row.subject)+" · "+labels[row.kind]+" · Hạn "+deadlineText(row.due),"meta"),el("strong",titles[state],"aura-work-state"));
  if(row.result?.score!=null)n.append(el("p",row.result.score+"/10"));
  if(row.result?.feedback)n.append(el("p","Nhận xét: "+row.result.feedback,"meta"));
  if(!inLesson&&(row.ref||state==="todo"))n.append(button("Mở bài học · "+subjectName(row.subject),()=>study(row)));
  if(state!=="late")n.append(button((state==="todo"?"Làm bài · ":"Xem bài đã nộp · ")+row.title,()=>open(row.id,row.learnerId),state==="todo"));
  root.append(n);
 }
 async function context(selected=""){
  const [people,work]=await Promise.all([profiles(),all("work")]);
  const id=people.some(p=>p.id===selected)?selected:active(people);
  const mine=id?work.filter(r=>r.learnerId===id).sort((a,b)=>a.due-b.due||a.at-b.at):[];
  const refs=new Map();
  const rows=await Promise.all(mine.map(async r=>{
   if(r.lessonRef===undefined&&!refs.has(r.itemId))refs.set(r.itemId,get("items",r.itemId));
   const ref=lessonFor(r.lessonRef??(await refs.get(r.itemId))?.lessonRef,r.subject);
   return {...r,ref};
  }));
  return {people,id,rows};
 }
 async function spotlight(root,onStart){
  const data=await context();
  const {people,id,rows}=data;
  if(!root.isConnected)return;
  const now=Date.now();
  const due=rows.filter(r=>status(r,now)==="todo");
  const late=rows.filter(r=>status(r,now)==="late").length;
  onStart(due[0],data);
  if(!id){root.append(el("p",people.length?"Chọn hồ sơ trong mục Bài được giao để xem đúng môn của em.":"Chưa có hồ sơ trên máy này. Em vẫn có thể tự học theo môn.","meta"));return}
  const grid=el("div",null,"study-pending-grid");
  for(const row of due.slice(0,4)){
   const n=el("article",null,"study-pending-item"),copy=el("div");
   copy.append(el("h3",row.title),el("p","Hạn nộp: "+deadlineText(row.due),"meta"),el("p",subjectName(row.subject),"meta"));
   const go=button("Làm bài",()=>open(row.id,row.learnerId),true);go.setAttribute("aria-label","Làm bài · "+row.title);
   n.append(copy,go);grid.append(n);
  }
  if(due.length)root.append(grid);else root.append(el("p","Không có bài nào đang chờ làm.","meta"));
  if(late)root.append(controls(el("span",late+" bài quá hạn.","meta"),button("Xem bài quá hạn",()=>student(id,"late"))));
  if(due.length>4)root.append(el("p","Còn "+(due.length-4)+" bài trong danh sách đầy đủ.","meta"));
 }
 async function open(id,learnerId){
  const row=await get("work",id);
  if(!row||row.learnerId!==learnerId||learnerId!==active(await profiles()))throw Error("Hãy chọn lại đúng hồ sơ để xem bài.");
  const item=await get("items",row.itemId);
  if(!item)throw Error("Không tìm thấy đề trên máy này.");
  const ref=lessonFor(row.lessonRef===undefined?item.lessonRef:row.lessonRef,row.subject);
  const back=()=>student(learnerId);
  async function submit(selected,note){
   await update(id,live=>{
    if(!live||live.learnerId!==learnerId)throw Error("Không tìm thấy bài của hồ sơ này.");
    if(live.result)throw Error("Bài này đã nộp. Quay lại danh sách để xem kết quả.");
    const at=Date.now();
    if(at>=live.due)throw Error("Đã hết hạn nộp bài.");
    const result={at};
    if(isMixed(item)){const r=scoreMixed(item,selected);result.mixed=r;result.correct=r.correct;result.total=r.total;result.submittedNote=mixedNote(item,r);if(!r.manualMax)result.score=r.earned;}else if(item.questions.length){
     if(!Array.isArray(selected)||selected.length!==item.questions.length||selected.some((v,i)=>!Number.isInteger(v)||v<0||v>=item.questions[i].options.length))throw Error("Cần trả lời hết các câu.");
     result.selected=selected;
     result.correct=item.questions.filter((q,i)=>q.answer===selected[i]).length;
     result.total=selected.length;
     result.score=Math.round(100*result.correct/result.total)/10;
    }else{
     if(!note?.trim()||note.trim().length>10000)throw Error("Nhập nội dung bài làm trước khi nộp.");
     result.submittedNote=note.trim();
    }
    return {...live,result};
   });
   return open(id,learnerId);
  }
  if(!row.result&&status(row)==="late")throw Error("Đã hết hạn nộp bài.");
  if(item.questions.length||isMixed(item))return showQuiz(item,{row,back,submit},ref);
  const {root}=page(row.title);
  root.append(controls(button("Về bài được giao",back),button("Tải PDF đề gốc",()=>download(item))));
  if(ref)root.append(button("Về bài SGK",()=>showLesson(ref)));
  root.append(el("p","Hạn nộp: "+deadlineText(row.due),"meta"));
  if(row.result){
   root.append(el("strong",titles[status(row)]+(row.result.score!=null?" · "+row.result.score+"/10":" · Chờ Admin chấm")),
    el("p",row.result.submittedNote,"hub-answer"));
   if(row.result.feedback)root.append(el("p","Nhận xét: "+row.result.feedback,"meta"));
  }else{
   const answer=el("textarea");answer.rows=8;answer.maxLength=10000;
   root.append(field("Bài làm của em",answer),button("Nộp bài được giao",()=>submit(null,answer.value),true));
  }
 }
 function openRow(row){return status(row)==="late"?student(row.learnerId,"late",row.subject):open(row.id,row.learnerId)}
 return {admin,student,spotlight,context,addCard,currentProfile,results,openRow,profiles,dateInput,createProfile,prepareAssignment,statusText:row=>titles[status(row)]};
}
