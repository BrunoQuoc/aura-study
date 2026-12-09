import {weekdays,sessions,readPeriods} from "./classic-timetable.js";
const dayMs=86400000;
const vnOffset=7*3600000;
const shortDay=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Ho_Chi_Minh",day:"2-digit",month:"2-digit"});
const time=new Intl.DateTimeFormat("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",hour:"2-digit",minute:"2-digit"});
export function mondayInVietnam(now){
 const localMidnight=Math.floor((now+vnOffset)/dayMs)*dayMs;
 const offset=(new Date(localMidnight).getUTCDay()+6)%7;
 return localMidnight-offset*dayMs-vnOffset;
}
export function showAssignmentWeek(root,{id,rows},{el,button,controls,subjectName,openRow,statusText,study,validRef}){
 const header=el("div",null,"weekly-header"),title=el("h3","Thời khóa biểu");
 const range=el("p",null,"study-week-range"),days=el("div",null,"weekly-days"),details=el("div",null,"study-week-list");
 days.setAttribute("role","group");days.setAttribute("aria-label","Ngày trong tuần");
 const now=Date.now(),week=mondayInVietnam(now),today=Math.floor((now-week)/dayMs);
 let offset=0,selected=today;
 const prev=button("‹",()=>{offset--;draw()}),next=button("›",()=>{offset++;draw()});
 prev.setAttribute("aria-label","Tuần trước");next.setAttribute("aria-label","Tuần sau");
 const nav=controls(prev,range,next,button("Tuần này",()=>{offset=0;selected=today;draw()}));
 header.append(title,nav);
 root.append(header,el("p","Tiết học do Quản trị xếp, lặp theo tuần. Hạn nộp hiển thị riêng theo từng ngày.","meta"),days,details);
 function draw(restoreFocus=false){
  const start=week+offset*7*dayMs,end=start+7*dayMs;
  range.textContent=shortDay.format(start)+" – "+shortDay.format(end-dayMs);range.setAttribute("aria-live","polite");
  days.replaceChildren();details.replaceChildren();
  const periods=readPeriods(id),due=rows.filter(r=>r.due>=start&&r.due<end);
  for(let i=0;i<7;i++){
   const day=start+i*dayMs,highlight=i===selected,onToday=offset===0&&i===today;
   const tab=button("",()=>{selected=i;draw(true)},highlight);tab.classList.add("weekly-day");
   tab.setAttribute("aria-pressed",String(highlight));
   tab.setAttribute("aria-label",weekdays[i]+" · "+shortDay.format(day)+(onToday?" · Hôm nay":""));
   const n=periods.filter(r=>r.day===i).length;
   tab.append(el("strong",i===6?"CN":"T"+(i+2)),el("span",onToday?"Hôm nay":shortDay.format(day)),el("small",n?n+" tiết":"Không có tiết"));
   days.append(tab);if(restoreFocus&&highlight)tab.focus();
  }
  if(!id){details.append(el("p","Chọn hồ sơ trong Bài được giao để xem lịch học.","meta"));return}
  const from=start+selected*dayMs;
  details.append(el("h4",weekdays[selected]+" · "+shortDay.format(from)+(selected===today&&offset===0?" · Hôm nay":"")));
  for(const [key,title] of Object.entries(sessions)){
   const dayPeriods=periods.filter(r=>r.day===selected&&r.session===key).sort((a,b)=>a.period-b.period);
   const group=el("details",null,"weekly-session");group.open=dayPeriods.length>0;
   group.append(el("summary",title+" · "+dayPeriods.length+" tiết"));
   if(!dayPeriods.length)group.append(el("p","Không có tiết trong buổi này.","meta"));
   for(const row of dayPeriods){
    const period=el("article",null,"weekly-period"),title=el("div",null,"weekly-period-name");
    title.append(el("strong",row.title),...(row.teacher?[el("small",row.teacher,"meta")]:[]));
    const ref=validRef(row.ref,row.subject);
    period.append(el("span","Tiết "+row.period,"weekly-period-number"),title,
     ref?button("Mở bài học",()=>study({ref,subject:row.subject})):el("span","Chưa gắn bài","meta weekly-period-empty"));
    group.append(period);
   }
   details.append(group);
  }
  const deadlines=due.filter(r=>r.due>=from&&r.due<from+dayMs);
  const deadline=el("section",null,"weekly-deadlines");deadline.append(el("h4","Hạn nộp trong ngày"));
  if(!deadlines.length)deadline.append(el("p",due.length?"Không có bài đến hạn trong ngày này.":"Không có bài đến hạn trong tuần này.","meta"));
  for(const r of deadlines){
   const item=el("div",null,"study-week-item");
   item.append(el("p",time.format(r.due)+" · "+subjectName(r.subject)+" · "+statusText(r),"meta"),
    button("Mở · "+r.title,()=>openRow(r)));deadline.append(item);
  }
  details.append(deadline);
 }
 draw();
}
