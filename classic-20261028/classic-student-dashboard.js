const dayMs=86400000;
const vnOffset=7*3600000;
const shortDay=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Ho_Chi_Minh",day:"2-digit",month:"2-digit"});
const time=new Intl.DateTimeFormat("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",hour:"2-digit",minute:"2-digit"});
const weekday=["Thứ Hai","Thứ Ba","Thứ Tư","Thứ Năm","Thứ Sáu","Thứ Bảy","Chủ nhật"];

export function mondayInVietnam(now){
 const localMidnight=Math.floor((now+vnOffset)/dayMs)*dayMs;
 const offset=(new Date(localMidnight).getUTCDay()+6)%7;
 return localMidnight-offset*dayMs-vnOffset;
}

export function showAssignmentWeek(root,{id,rows},{el,button,controls,subjectName,openRow,statusText}){
 const title=el("h3","Lịch tuần");
 const range=el("p",null,"study-week-range");
 const details=el("div",null,"study-week-list");
 const now=Date.now();
 let offset=0;
 const heading=controls(button("Tuần trước",()=>{offset--;draw()}),button("Tuần này",()=>{offset=0;draw()}),button("Tuần sau",()=>{offset++;draw()}));
 root.append(title,el("p","Hạn nộp các bài Admin giao trên AURA Study, theo giờ Việt Nam.","meta"),heading,range,details);
 function draw(){
  const start=mondayInVietnam(now)+offset*7*dayMs,end=start+7*dayMs;
  range.textContent=shortDay.format(start)+" – "+shortDay.format(end-dayMs);
  range.setAttribute("aria-live","polite");
  details.replaceChildren();
  if(!id){details.append(el("p","Chọn hồ sơ để xem hạn nộp trong tuần.","meta"));return}
  const due=rows.filter(r=>r.due>=start&&r.due<end);
  if(!due.length){details.append(el("p","Không có bài đến hạn trong tuần này.","meta"));return}
  for(let i=0;i<7;i++){
   const from=start+i*dayMs,items=due.filter(r=>r.due>=from&&r.due<from+dayMs);
   if(!items.length)continue;
   const day=el("section",null,"study-week-day"),title=el("h4",weekday[i]+" · "+shortDay.format(from)+(now>=from&&now<from+dayMs?" · Hôm nay":""));
   day.append(title);
   for(const row of items){
    const item=el("article",null,"study-week-item");
    item.append(el("p",time.format(row.due)+" · "+subjectName(row.subject)+" · "+statusText(row),"meta"),
     button("Mở · "+row.title,()=>openRow(row)));
    day.append(item);
   }
   details.append(day);
  }
 }
 draw();
}
