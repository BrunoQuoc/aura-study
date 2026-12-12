import {suggestGrade6} from "./classic-grade6-solver.js?v=4";
const alphabet="ABCD";
export function examSuggestions({el,button,field,controls,key,selection,source,publish,assignControls}){
 const box=el("details",null,"exam-suggestions"),summary=el("summary","Gợi ý giải theo chương trình lớp 6");
 const text=el("textarea");text.rows=5;text.maxLength=40000;text.placeholder="Câu 1. Tính 3/4 + 1/2\nA. 1   B. 5/4   C. 7/4   D. 1/4";
 const status=el("p",null,"meta");status.setAttribute("role","status");
 const list=el("div",null,"exam-suggestion-list");
 function indicate(ready){box.dispatchEvent(new CustomEvent("exam-conversion",{detail:ready}));}
 let stored=null,revision=0;
 function clear(){
  revision++;
  if(stored&&key.value===stored.letters)key.value="";
  stored=null;list.replaceChildren();status.textContent="";indicate(false);
 }
 function render(){
  if(stored&&key.value===stored.letters)key.value="";
  stored=null;list.replaceChildren();indicate(false);
  const {subject,pool}=selection(),out=suggestGrade6(text.value,{subject,pool});
  if(!out.rows.length){status.textContent=out.issue||"Chưa đọc được câu trắc nghiệm. Giữ số câu và mỗi lựa chọn A/B/C/D.";return;}
  const pickers=[];
  const format=el("section",null,"hub-item");
  format.append(el("h4","Bản đề chuẩn hóa"),el("p",out.rows.length+" câu trắc nghiệm · một lựa chọn đúng mỗi câu · thang điểm 10, các câu bằng điểm nhau.","meta"));
  if(!out.complete)format.append(el("p","Chưa đạt kiểm tra định dạng. Chưa thể dùng làm đề trên web.","meta"));
  list.append(format);
  for(const row of out.rows){
   const card=el("article",null,"hub-item"),choice=el("select"),blank=el("option","Chưa xác định");blank.value="";choice.append(blank);
   row.options.forEach((option,i)=>{const o=el("option",alphabet[i]+". "+option);o.value=String(i);choice.append(o)});
   choice.value=row.answer==null?"":String(row.answer);
   const choices=el("ul");row.options.forEach((o,i)=>choices.append(el("li",alphabet[i]+". "+o)));
   card.append(el("h4","Câu "+row.number+" · "+row.prompt),choices,el("p",row.reason||"Chưa đủ căn cứ. Anh đối chiếu đề trước khi chọn đáp án.","meta"),field("Đáp án câu "+row.number,choice));
   if(row.steps?.length){
    const steps=el("ol");row.steps.forEach(step=>steps.append(el("li",step)));
    card.append(el("strong","Cách giải AURA gợi ý"),steps);
   }
   const note=el("textarea");note.maxLength=1000;note.rows=2;
   const edit=el("details");edit.append(el("summary","Thêm hoặc sửa cách giải"),field("Cách giải câu "+row.number,note));card.append(edit);
   pickers.push([row,choice,note]);list.append(card);
  }
  const count=out.rows.filter(r=>r.answer!=null).length;
  status.textContent=count+"/"+out.rows.length+" câu có gợi ý. "+(out.issue||"Đọc lại cùng đề gốc trước khi dùng đáp án.");
  if(!out.complete)return;
  function confirmAnswers(){
   if(pickers.some(([,pick])=>pick.value==="")){status.textContent="Còn câu chưa có đáp án. Điền đủ hoặc giữ đề ở chế độ chấm tay.";return false;}
   const questions=pickers.map(([r,p,n])=>{
    const answer=Number(p.value),custom=n.value.trim(),accepted=r.answer===answer;
    return {prompt:"Câu "+r.number+" · "+r.prompt,options:r.options,answer,
     note:custom||(accepted&&r.reason?r.reason:"Đáp án do Quản trị xác nhận."),
     ...(!custom&&accepted&&r.steps?.length?{steps:r.steps}:{})};
   });
   const letters=questions.map(r=>alphabet[r.answer]).join(" ");
   key.value=letters;stored={letters,questions,source:source()};indicate(true);
   status.textContent="Đã xác nhận "+questions.length+" câu. Chưa hiện cho học sinh.";
   return true;
  }
  const apply=button("Dùng bộ đáp án đã kiểm tra",confirmAnswers);
  const publishButton=button("Xác nhận và đăng đề",async()=>{
   if(confirmAnswers())await publish();
  },true);
  for(const [,pick,note] of pickers){
   const invalidate=()=>{
    if(stored&&key.value===stored.letters)key.value="";stored=null;indicate(false);status.textContent="Đã chỉnh đáp án hoặc cách giải. Kiểm tra lại trước khi giao.";
   };
   pick.addEventListener("change",invalidate);note.addEventListener("input",invalidate);
  }
  if(assignControls){
   list.append(el("p","Đăng để bé làm ngay trong Luyện đề. Không cần hồ sơ hoặc hạn nộp.","meta"),controls(publishButton));
   const other=el("details");other.append(el("summary","Giao riêng cho học sinh hoặc lưu nháp"),assignControls(confirmAnswers),controls(apply));
   list.append(other);
  }else{
   list.append(el("p","Đã kiểm tra từng câu? Đăng để học sinh làm trong Luyện đề, hoặc lưu nháp để xem lại sau.","meta"),controls(publishButton,apply));
  }
 }
 async function readPdf(){
  const file=source();if(!file){status.textContent="Chọn tệp PDF trước, hoặc dán câu hỏi ở dưới.";return;}
  clear();box.open=true;const token=revision;status.textContent="Đang đọc phần chữ của PDF trên trình duyệt…";
  try{
   const {readExamPdf}=await import("./classic-pdf-text.js?v=1");
   const result=await readExamPdf(file);
   if(!box.isConnected||token!==revision)return;
   text.value=result;render();
  }catch(error){if(box.isConnected&&token===revision)status.textContent=error.message+" Anh có thể dán hoặc gõ câu hỏi để tạo đề làm trên web.";}
 }
 const read=button("Đọc PDF và gợi ý đáp án",readPdf,true);
 const removeHeader=button("Bỏ phần trước Câu 1",()=>{
  const start=text.value.match(/^[ \t]*(?:Câu(?:[ \t]+số)?[ \t]+1(?:[ \t]*[.):–-][ \t]*|[ \t]+)|1[.)][ \t]+)/imu);
  if(!start||!text.value.slice(0,start.index).trim()){status.textContent="Không thấy phần đầu đề cần bỏ.";return;}
  text.value=text.value.slice(start.index);clear();render();
 });
 text.addEventListener("input",clear);
 key.addEventListener("input",()=>{stored=null;indicate(false)});
 const raw=field("Văn bản câu hỏi để đối chiếu",text),manual=controls(button("Gợi ý từ phần chữ",render),...(assignControls?[removeHeader]:[]));
 const guide=el("p","AURA gợi ý từ ngân hàng câu hỏi và một số dạng Toán 6. Câu chưa chắc để trống để anh kiểm tra. PDF đọc trên trình duyệt, không gửi đi.","meta");
 if(assignControls){
  const tools=el("details");tools.append(el("summary","Sửa văn bản hoặc đọc lại PDF"),controls(read),raw,manual);
  box.append(summary,guide,status,list,tools);
 }else box.append(summary,guide,controls(read),raw,manual,status,list);
 return {box,readPdf,rescope(){if(text.value.trim()){clear();render();}else if(source())void readPdf();},reset(clearText=false){clear();if(clearText)text.value="";},
  approved(){return stored&&stored.source===source()&&stored.letters===key.value?stored.questions:null;}};
}
