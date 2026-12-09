export const weekdays=["Thứ Hai","Thứ Ba","Thứ Tư","Thứ Năm","Thứ Sáu","Thứ Bảy","Chủ nhật"];
export const sessions={am:"Buổi sáng",pm:"Buổi chiều"};
export function timetableKey(id){return "aura-timetable-v1:"+id}
export function readPeriods(id){
 if(!id)return [];
 try{
  const value=JSON.parse(localStorage.getItem(timetableKey(id))||"[]");
  return Array.isArray(value)?value.filter(r=>r&&typeof r.id==="string"&&Number.isInteger(r.day)&&r.day>=0&&r.day<7&&
   Object.hasOwn(sessions,r.session)&&Number.isInteger(r.period)&&r.period>=1&&r.period<=10&&typeof r.title==="string"):[];
 }catch{return []}
}
const sort=(a,b)=>a.day-b.day||a.session.localeCompare(b.session)||a.period-b.period;
function write(id,edit){
 if(!id)throw Error("Chọn hồ sơ học sinh trước khi lưu.");
 localStorage.setItem(timetableKey(id),JSON.stringify(edit(readPeriods(id)).sort(sort)));
}
export function timetableEditor(root,people,id,{el,button,controls,field,select,subjects,units,subjectName,onSelect}){
 const person=select([["","Chọn học sinh"],...people.map(x=>[x.id,x.name])]);person.value=id;
 person.onchange=()=>onSelect(person.value);
 root.append(field("Hồ sơ xếp thời khóa biểu",person));
 if(!id){root.append(el("p",people.length?"Chọn học sinh để xếp tiết.":"Chưa có hồ sơ. Tạo hồ sơ trong mục Hồ sơ & giao bài.","meta"));return;}
 root.append(el("p","Lịch riêng của hồ sơ này, lặp theo tuần. Học sinh xem trên cùng trình duyệt. Không cần gắn bài SGK nếu chỉ muốn ghi tên tiết.","meta"));
 const editor=el("section"),list=el("section");
 const day=select(weekdays.map((d,i)=>[String(i),d])),session=select(Object.entries(sessions));
 const period=select(Array.from({length:10},(_,i)=>[String(i+1),String(i+1)]));
 const subject=select([...subjects.map(s=>[s.id,s.title]),["other","Môn khác"]]);
 const lesson=select([]),label=el("input"),teacher=el("input");
 label.maxLength=90;teacher.maxLength=80;
 const labelField=field("Tên môn khác",label),lessonField=field("Bài SGK đi kèm",lesson);
 const removeBox=el("div");let editing=null;
 function options(){
  const pairs=subject.value==="other"?[]:units(subject.value).flatMap(u=>u.items).map(r=>[r.number,r.number+(r.title?" · "+r.title:"")]);
  lesson.replaceChildren(...[["","Không gắn bài"],...pairs].map(([value,title])=>{const n=el("option",title);n.value=value;return n}));
  lessonField.hidden=subject.value==="other";labelField.hidden=subject.value!=="other";
 }
 subject.onchange=options;
 function edit(row=null){
  editing=row;day.value=String(row?.day??0);session.value=row?.session??"am";period.value=String(row?.period??1);
  subject.value=row?.subject??subjects[0].id;options();
  lesson.value=row?.ref?.split("|")[1]??"";label.value=row?.subject==="other"?row.title:"";teacher.value=row?.teacher??"";
  heading.textContent=row?"Sửa tiết học":"Thêm tiết học";save.textContent=row?"Lưu thay đổi":"Thêm tiết";
  reset.hidden=!row;reset.style.display=row?"":"none";removeBox.replaceChildren();
 }
 const heading=el("h3","Thêm tiết học");heading.tabIndex=-1;
 const save=button("Thêm tiết",()=>{
  const title=subject.value==="other"?label.value.trim():subjectName(subject.value);
  if(!title)throw Error("Nhập tên môn.");
  const next={id:editing?.id??crypto.randomUUID(),day:Number(day.value),session:session.value,period:Number(period.value),
   subject:subject.value,title,teacher:teacher.value.trim(),ref:lesson.value?subject.value+"|"+lesson.value:null};
  write(id,rows=>{
   if(rows.some(r=>r.id!==next.id&&r.day===next.day&&r.session===next.session&&r.period===next.period))throw Error("Tiết này đã có môn. Chọn tiết khác hoặc sửa tiết đã xếp.");
   return [...rows.filter(r=>r.id!==next.id),next];
  });
  edit();render();say("Đã lưu thời khóa biểu.");
 },true);
 const reset=button("Hủy sửa",()=>edit());
 function say(text){const out=root.querySelector("[role=status]");if(out)out.textContent=text}
 function render(){
  list.replaceChildren(el("h3","Các tiết đã xếp"));
  const rows=readPeriods(id);
  if(!rows.length)list.append(el("p","Chưa có tiết nào trong lịch.","meta"));
  for(const r of rows){
   const text=`${weekdays[r.day]} · ${sessions[r.session]} · Tiết ${r.period} · ${r.title}`;
   const card=el("article",null,"hub-item");
   card.append(el("h4",text),el("p",[r.teacher,r.ref?.split("|")[1]].filter(Boolean).join(" · "),"meta"),
    button("Sửa · "+text,()=>{edit(r);heading.focus();heading.scrollIntoView({block:"start"})}),
    button("Xóa · "+text,()=>{
     removeBox.replaceChildren(el("p","Xóa tiết “"+text+"” khỏi lịch hằng tuần?","meta"),controls(
      button("Giữ tiết",()=>removeBox.replaceChildren()),
      button("Xác nhận xóa tiết",()=>{
       write(id,old=>old.filter(x=>x.id!==r.id));if(editing?.id===r.id)edit();
       removeBox.replaceChildren();render();say("Đã xóa tiết học.");
      })));
     removeBox.querySelector("button")?.focus();
    }));
   list.append(card);
  }
 }
 editor.append(heading,controls(field("Thứ",day),field("Buổi",session),field("Tiết",period),field("Môn học",subject),labelField,lessonField,field("Giáo viên (không bắt buộc)",teacher)),
  controls(save,reset));
 root.append(editor,removeBox,list);edit();render();
}
