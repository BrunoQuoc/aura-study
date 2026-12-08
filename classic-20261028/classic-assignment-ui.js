import {openPilotDb,assign,readAssignment,submit,readAdminResult,profileCreate,listLocal,readStudentState,writeDraftAnswer} from "./classic-assignment-store.js";
if(window.AURA_CLASSIC_READY && typeof window.home==="function") setup();
function setup(){
 const app=document.getElementById("app");
 const isAdmin=document.body.classList.contains("admin-shell");
 const admin={id:"local-admin",role:"ADMIN"};
 const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n};
 const button=(txt,handler)=>{
  const b=el("button",txt,"btn primary");b.type="button";
  b.addEventListener("click",async()=>{
   b.disabled=true;const target=b.closest("section")?.querySelector("[role=status]");
   try{await handler()}catch(e){if(target)target.textContent=String(e.message||"Chưa thực hiện được.");}
   finally{b.disabled=false}
  });return b;
 };
 const status=()=>{const s=el("p","","meta");s.setAttribute("role","status");return s};
 const select=(profiles,label)=>{
  const n=el("select");n.setAttribute("aria-label",label);
  for(const p of profiles){const option=el("option",p.name);option.value=p.id;n.append(option)}return n;
 };
 let dbPromise;
 const database=()=>dbPromise??=openPilotDb().catch(e=>{dbPromise=null;throw e});
 const card=(title)=>{
  const n=el("section",null,"card");n.append(el("h2",title));return n;
 };
 const start=window.home;
 function mount(){
  if(app.querySelector("#classic-assignment-entry"))return;
  const c=card(isAdmin?"Giao bài cho học sinh":"Bài được giao");
  c.id="classic-assignment-entry";
  c.append(el("p","Toán 6 · 10 câu rút gọn phân số. Lưu trên trình duyệt này.","meta"),
   button(isAdmin?"Mở mục Giao bài":"Mở bài được giao",()=>show()),status());
  app.prepend(c);
 }
 window.home=function(...args){const value=start.apply(this,args);mount();return value};
 mount();
 async function show(){
  const db=await database();
  const root=card(isAdmin?"Giao bài cho học sinh":"Bài được giao");
  const msg=status();root.append(el("p","Dùng chung một trình duyệt để giao và nhận bài. Không đăng nhập, không đồng bộ thiết bị.","meta"),msg);
  app.replaceChildren(root);
  app.prepend(button("Về trang chủ",()=>window.home()));
  if(isAdmin)await adminPage(root,db,msg);else await studentPage(root,db,msg);
 }
 async function adminPage(root,db,msg){
  const profiles=await listLocal(db,"profiles");
  const name=el("input");name.maxLength=40;name.placeholder="Ví dụ: Bé A";name.setAttribute("aria-label","Tên học sinh");
  root.append(el("h3","Tạo hồ sơ trên máy"),name,button("Tạo học sinh",async()=>{
   if(root.dataset.creating)return;
   root.dataset.creating="1";try{await profileCreate(db,name.value);await show()}finally{delete root.dataset.creating}
  }));
  root.append(el("h3","Giao bài Toán 6"));
  if(profiles.length){
   const pick=select(profiles,"Học sinh nhận bài");
   root.append(pick,el("p","Rút gọn phân số · 10 câu","meta"),button("Giao bài",async()=>{
    await assign(db,admin,"assign-"+crypto.randomUUID(),pick.value);
    await show();
    app.querySelector("section [role=status]").textContent="Đã giao bài.";
   }));
  }else root.append(el("p","Tạo một hồ sơ học sinh trước.","meta"));
  root.append(el("h3","Kết quả bài đã giao"));
  const assignments=await listLocal(db,"assignments",admin);
  if(!assignments.length)root.append(el("p","Chưa có bài được giao.","meta"));
  for(const a of assignments.reverse()){
   const result=await readAdminResult(db,admin,a.id);
   const who=profiles.find(p=>p.id===a.learnerId)?.name??"Học sinh";
   root.append(el("p",who+" · Rút gọn phân số · "+(result?result.correct+"/"+result.total:"Chưa nộp")));
  }
 }
 async function studentPage(root,db,msg){
  const profiles=await listLocal(db,"profiles");
  if(!profiles.length){msg.textContent="Chưa có hồ sơ trên trình duyệt này.";return}
  const pick=select(profiles,"Hồ sơ học sinh");
  const out=el("div");
  root.append(pick,button("Xem bài của em",async()=>{
   out.replaceChildren();
   const actor={id:pick.value,role:"STUDENT"};
   const assignments=await listLocal(db,"assignments",actor);
   if(!assignments.length){out.append(el("p","Chưa có bài được giao.","meta"));return}
   assignments.reverse().forEach((a,i)=>out.append(button("Rút gọn phân số · Bài "+(assignments.length-i),()=>exercise(db,actor,a.id))));
  }),out);
  pick.addEventListener("change",()=>out.replaceChildren());
 }
 async function exercise(db,actor,id){
  const [task,state]=await Promise.all([readAssignment(db,actor,id),readStudentState(db,actor,id)]);
  const root=card("Toán 6 · Rút gọn phân số");
  const msg=status();root.append(el("p","Rút gọn từng phân số. Nhập theo mẫu 2/3.","meta"),msg);
  const back=button("Về Bài được giao",show);
  app.replaceChildren(back,root);
  if(state.score){msg.textContent="Đã nộp · "+state.score.correct+"/"+state.score.total;return}
  const fields=task.questions.map((q,i)=>{
   const row=el("p"),l=el("label",(i+1)+". "+q.numerator+"/"+q.denominator+" = ");
   const input=el("input");input.maxLength=20;input.value=state.answers[q.id]??"";
   input.setAttribute("aria-label","Câu "+(i+1));input.autocomplete="off";
   input.addEventListener("input",()=>{writeDraftAnswer(db,actor,id,q.id,input.value).catch(()=>{msg.textContent="Chưa lưu được nháp."})});
   l.append(input);row.append(l);root.append(row);return [q.id,input];
  });
  root.append(button("Nộp bài",async()=>{
   const answers=Object.fromEntries(fields.map(([k,input])=>[k,input.value.trim()]));
   if(Object.values(answers).some(v=>!/^([1-9][0-9]{0,2})\s*\/\s*([1-9][0-9]{0,2})$/.test(v))){
    msg.textContent="Nhập đủ 10 câu dưới dạng phân số, ví dụ 2/3.";return;
   }
   try{await submit(db,actor,id,answers);}
   catch(e){if(e.message!=="SUBMISSION_CONFLICT")throw e;}
   await exercise(db,actor,id);
  }));
 }
}
