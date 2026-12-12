// Local-only data import; never execute content from a pack.
const int=Number.isSafeInteger, str=(s,n=8000)=>typeof s==="string"&&s.length>0&&s.length<=n;
const imgOK=s=>typeof s==="string"&&s.length<=250000&&/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(s);
export const isMixed=r=>Array.isArray(r?.mixedQuestions)&&r.mixedQuestions.length>0;
export const canAssign=r=>!isMixed(r)||r.mixedMode==="exam";
export function rowsFromPack(p,at=Date.now()){
 const fail=()=>{throw Error("Gói Toán 6 HKI không hợp lệ.")};
 if(p?.schema!=="aura-classic-math6-hk1-v1"||!Array.isArray(p.questions)||p.questions.length!==171||!Array.isArray(p.topics)||p.topics.length!==7||!p.topics.every(t=>Array.isArray(t)&&t.length===4&&t.every(s=>str(s))))fail();
 const ids=new Set(), qs=p.questions.map(q=>{
  if(!q||!str(q.id,100)||ids.has(q.id)||!int(q.exam)||q.exam<0||q.exam>7||!int(q.topic)||q.topic<0||q.topic>6||!str(q.label,100)||!str(q.q)||!str(q.explain)||!["mc","num","set","list","manual"].includes(q.kind)||!Number.isFinite(q.points)||q.points<0||q.points>2||q.points*4%1!==0||q.img!=null&&!imgOK(q.img))fail();
  if(q.kind==="mc"){if(!Array.isArray(q.options)||q.options.length!==4||!q.options.every(s=>str(s,500))||!(int(q.answer)&&q.answer>=0&&q.answer<4||q.answer===null&&q.points===0))fail()}
  else if(q.kind==="num"){if(!int(q.answer))fail()}
  else if(q.kind==="manual"){if(q.answer!==null)fail()}
  else if(!Array.isArray(q.answer)||!q.answer.length||q.answer.length>100||!q.answer.every(int))fail();
  ids.add(q.id);return {id:q.id,exam:q.exam,topic:q.topic,label:q.label,q:q.q,explain:q.explain,kind:q.kind,points:q.points,answer:q.answer,...(q.kind==="mc"?{options:q.options}:{}),...(q.img?{img:q.img}:{})};
 });
 const row=(key,title,mode,a,notes)=>({id:"math6-hk1-20261212-"+key,title:"Toán 6 HKI · "+title,at,kind:mode==="exam"?"exam":"test",subject:"toan",scope:"Cuối học kỳ I · "+(mode==="exam"?"7 đề thi":mode==="topic"?"Chuyên đề":"Bài bổ sung"),lessonRef:null,questions:[],mixedQuestions:a,mixedMode:mode,published:false,...(notes?{mixedNotes:notes}:{})});
 const out=[];
 for(let i=1;i<=7;i++){const a=qs.filter(q=>q.exam===i);if(a.length!==24||a.filter(q=>q.kind==="mc").length!==10||a.reduce((n,q)=>n+q.points,0)!==(i===2?9.75:10))fail();out.push(row("exam-"+i,"Đề "+i,"exam",a))}
 const extra=qs.filter(q=>q.exam===0);if(extra.length!==3||extra.some(q=>q.points!==0))fail();
 for(let i=0;i<7;i++)out.push(row("topic-"+(i+1),p.topics[i][0],"topic",qs.filter(q=>q.topic===i),p.topics[i].slice(1)));
 out.push(row("extra","3 bài bổ sung","extra",extra));return out;
}
export async function importMixed(file,db){
 if(!file||file.size<1||file.size>3*1024*1024)throw Error("Chọn gói JSON tối đa 3 MiB.");
 const rows=rowsFromPack(JSON.parse(await file.text())), conn=await db();
 return new Promise((resolve,reject)=>{const tx=conn.transaction("items","readwrite"),os=tx.objectStore("items");let added=0,skipped=0;
 tx.oncomplete=()=>resolve({added,skipped});tx.onabort=()=>reject(Error("Không nhập được gói; giao dịch đã hủy."));
 for(const row of rows){const r=os.get(row.id);r.onsuccess=()=>{if(r.result){skipped++;return}os.add(row);added++}}});
}
function ints(v){const s=String(v??"").trim().replace(/[−–]/g,"-").replace(/^[{\[(]|[}\])]$/g,"").trim();if(!/^-?\d+(?:[\s;,]+-?\d+)*$/.test(s))return null;const a=s.split(/[\s;,]+/).map(Number);return a.every(int)?a:null}
export function scoreMixed(row,values){
 if(!isMixed(row)||!Array.isArray(values)||values.length!==row.mixedQuestions.length)throw Error("Thiếu câu trả lời.");
 let earned=0,autoMax=0,manualMax=0,correct=0,total=0;
 const statuses=row.mixedQuestions.map((q,i)=>{const v=values[i];
 if(q.kind==="manual"){if(typeof v!=="string"||!v.trim()||v.length>2000)throw Error("Nhập phần tự luận hoặc ghi làm trên giấy: "+q.label);manualMax+=q.points;return "manual"}
 if(q.answer===null)return "excluded";
 let ok=false;
 if(q.kind==="mc"){if(!int(v)||v<0||v>=q.options.length)throw Error("Chọn đáp án: "+q.label);ok=v===q.answer}
 else{if(typeof v!=="string"||!v.trim()||v.length>1000)throw Error("Nhập đáp án: "+q.label);let a=ints(v),b=Array.isArray(q.answer)?q.answer:[q.answer];if(a){if(q.kind==="set"){a=[...a].sort((a,b)=>a-b);b=[...b].sort((a,b)=>a-b)}ok=a.length===b.length&&a.every((n,j)=>n===b[j])}}
 total++;autoMax+=q.points;if(ok){correct++;earned+=q.points}return ok?"correct":"wrong"});
 return {earned,autoMax,manualMax,maximum:autoMax+manualMax,correct,total,statuses,values};
}
const answer=q=>q.kind==="manual"?"Chấm tay":q.answer===null?"Chưa xác minh, không tính điểm":q.kind==="mc"?q.options[q.answer]:Array.isArray(q.answer)?q.answer.join("; "):String(q.answer);
const given=(q,v)=>q.kind==="mc"?q.options[v]??"Bỏ qua":String(v??"");
export function mixedNote(row,r){return ["Điểm tự động: "+r.earned+"/"+r.autoMax+"; chờ chấm "+r.manualMax+" điểm; tối đa "+r.maximum+".",...row.mixedQuestions.map((q,i)=>q.label+" · "+q.q+"\nBài làm: "+given(q,r.values[i])+"\nĐáp án: "+answer(q)+" · "+q.explain)].join("\n\n")}
function pic(q,el){if(!imgOK(q.img))return null;const n=el("img");n.src=q.img;n.alt="Hình câu "+q.label;n.style.cssText="max-width:100%;height:auto;display:block;margin:8px 0";return n}
function questionText(q,el){const n=el("div");n.append(el("p",q.label+" · "+q.q));const im=pic(q,el);if(im)n.append(im);return n}
export function mixedPreview(row,el){const d=el("details");d.append(el("summary","Xem câu hỏi, đáp án và lời giải ("+row.mixedQuestions.length+")"));for(const q of row.mixedQuestions){const n=questionText(q,el);if(q.options)n.append(el("p",q.options.join(" · ")));n.append(el("p",answer(q)+" · "+q.explain,"hub-answer"));d.append(n)}return d}
export function renderMixed({root,row,assignment,el,button,controls,msg,save,back,restart}){
 function review(r,final){
  root.append(el("h3","Kết quả và lời giải"),el("p",(final!=null?"Điểm Admin: "+final+"/10 · ":"")+"Đúng "+r.correct+"/"+r.total+" câu tự động · Điểm tự động "+r.earned+"/"+r.autoMax+" · Phần tự luận "+r.manualMax+" điểm · Tối đa "+r.maximum,"meta"));
  for(const [i,q] of row.mixedQuestions.entries()){const n=el("article",null,"hub-item");n.append(el("h4",({correct:"Đúng",wrong:"Chưa đúng",manual:"Chấm tay",excluded:"Không tính điểm"}[r.statuses[i]])),questionText(q,el),el("p","Bài làm: "+given(q,r.values[i])),el("p",answer(q)+" · "+q.explain,"hub-answer"));root.append(n)}
  if(!assignment){const wrong=row.mixedQuestions.filter((q,i)=>r.statuses[i]==="wrong");root.append(controls(button("Làm lại",()=>restart(row)),...(wrong.length?[button("Luyện lại "+wrong.length+" câu sai",()=>restart({...row,mixedQuestions:wrong,mixedMode:"retry"}),true)]:[]),button("Về kho đề",back)))}
 }
 if(assignment?.row.result?.mixed){review(assignment.row.result.mixed,assignment.row.result.score);if(assignment.row.result.feedback)root.append(el("p","Nhận xét: "+assignment.row.result.feedback,"meta"));return}
 if(row.mixedNotes)for(const s of row.mixedNotes)root.append(el("p",s,"hub-answer"));
 root.append(el("p","Nhập số hoặc dãy số cách nhau bằng dấu chấm phẩy; vẽ hình trên giấy. Phần trình bày cần người chấm.","meta"));
 const inputs=row.mixedQuestions.map((q,i)=>{
 const box=el("fieldset",null,"hub-question");box.append(el("legend",q.label+" · "+q.q+" ("+q.points+" điểm)"));const im=pic(q,el);if(im)box.append(im);
 if(q.kind==="mc"&&q.answer===null){box.append(el("p","Ảnh nguồn chưa rõ; không tính điểm."),el("p",q.options.join(" · ")));root.append(box);return ()=>null}
 if(q.kind==="mc"){const radios=q.options.map((s,j)=>{const input=el("input");input.type="radio";input.name="mixed-"+i;const label=el("label");label.append(input,document.createTextNode(" "+String.fromCharCode(65+j)+". "+s));box.append(label);return input});root.append(box);return ()=>radios.findIndex(r=>r.checked)}
 const input=el(q.kind==="manual"?"textarea":"input");if(q.kind==="manual")input.rows=4;else input.type="text";input.maxLength=q.kind==="manual"?2000:1000;input.setAttribute("aria-label",q.label+" · Bài làm");box.append(input);root.append(box);return ()=>input.value});
 root.append(button(assignment?"Nộp bài được giao":"Nộp bài luyện",async n=>{const values=inputs.map(f=>f()),r=scoreMixed(row,values);if(assignment)return assignment.submit(values);await save(r);n.remove();root.querySelectorAll("fieldset input,fieldset textarea").forEach(i=>i.disabled=true);review(r,null);msg.textContent="Đã lưu lượt luyện trên máy.";msg.tabIndex=-1;msg.focus()},true));
}
