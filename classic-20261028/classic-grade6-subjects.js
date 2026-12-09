import {subjects,content} from "./classic-grade6-subjects-data.js?v=3";
import outline from "./classic-grade6-outline.js?v=2";
import {reviewLessons} from "./classic-grade6-reviews.js?v=1";
const teacherBook="https://sachdientu.nxbgd.vn/thu-vien-so/doc-sach/";
const authored=new Map([...content,...reviewLessons].map(lesson=>[lesson.subject+":"+lesson.number,lesson]));
const notes={
 khtn:"||||Độ dài|Khối lượng|Thời gian|Nhiệt độ|Sự đa dạng của chất|Chuyển thể|Oxygen và không khí|Vật liệu|Nguyên liệu|Nhiên liệu|Lương thực và thực phẩm|Hỗn hợp|Tách chất|Tế bào|Thành phần của tế bào|Tế bào lớn lên và sinh sản|Thực hành về tế bào|Cơ thể sinh vật|Cơ thể đa bào|Thực hành về cơ thể|Phân loại sinh vật|Khóa lưỡng phân|Vi khuẩn|Thực hành theo SGK về vi khuẩn|Virus|Nguyên sinh vật|Thực hành quan sát nguyên sinh vật|Nấm|Thực hành nhận biết nấm|Thực vật|Thực hành phân nhóm thực vật|Động vật|Thực hành nhận biết động vật|Đa dạng sinh học|Quan sát sinh vật ngoài lớp|Khái niệm lực|Biểu diễn lực|Lò xo biến dạng|Trọng lượng và hấp dẫn|Ma sát|Lực cản của nước|Sự truyền năng lượng|Các dạng năng lượng|Năng lượng chuyển hóa|Năng lượng hao phí|Nguồn tái tạo|Tiết kiệm năng lượng|Mặt Trời và thiên thể|Mặt Trăng|Hệ Mặt Trời|Ngân Hà",
 su:"||Thời gian lịch sử|Nguồn gốc loài người|Thời nguyên thủy|Xã hội phân hóa|Ai Cập và Lưỡng Hà|Ấn Độ cổ đại|Trung Quốc thời cổ|Hy Lạp và La Mã|Quốc gia sơ kì ở Đông Nam Á|Vương quốc Đông Nam Á|Giao lưu văn hóa Đông Nam Á|Văn Lang và Âu Lạc|Thời Bắc thuộc|Khởi nghĩa giành độc lập|Giữ bản sắc văn hóa|Bước ngoặt đầu thế kỉ X|Chăm-pa|Phù Nam",
 dia:"||Tỉ lệ bản đồ|Kí hiệu và tìm đường|Lược đồ trí nhớ|Trái Đất trong hệ Mặt Trời|Trái Đất tự quay|Trái Đất quay quanh Mặt Trời|Phương hướng ngoài thực địa|Cấu tạo Trái Đất|Nội sinh và ngoại sinh|Núi lửa và động đất|Địa hình và khoáng sản|Đọc lược đồ địa hình|Khí quyển, khí áp và gió|Nhiệt độ, mây và mưa|Thời tiết và khí hậu|Đọc biểu đồ khí hậu|Vòng tuần hoàn nước|Sông, hồ và nước ngầm|Biển và đại dương|Lớp đất|Sinh vật trên Trái Đất|Rừng nhiệt đới|Các đới thiên nhiên|Tìm hiểu môi trường địa phương|Phân bố dân cư|Con người và thiên nhiên|Sử dụng tài nguyên bền vững|Tìm hiểu quan hệ với thiên nhiên địa phương",
};
function topic(subject,ref){
 const n=Number(ref.number.match(/Bài (\d+)/)?.[1]);
 const key=subject.id==="lsdl"?(ref.number.startsWith("Lịch sử")?"su":"dia"):subject.id;
 return notes[key]?.split("|")[n-1]??"";
}
function isNumbered(value){return /(?:Bài |Unit )\d+/.test(value);}
function countRows(groups){return groups.reduce((n,g)=>n+g.entries.filter(e=>isNumbered(e.number)).length,0)}
export function createOtherSubjects({node,button,openPage,runQuiz,previous,curriculum}){
 function card(list,label,detail,click){
  const item=node("div",undefined,"guided-chapter-card");
  const control=button(label,click,false),caption=node("p",detail,"meta");
  caption.id="aura-nav-caption-"+(list.children.length+1);control.setAttribute("aria-describedby",caption.id);
  item.append(control,caption);list.append(item);
 }
 function meter(s,entries){
  const numbered=entries.filter(e=>isNumbered(e.number));
  const n=numbered.filter(e=>authored.has(s.id+":"+e.number)).length;
  return n+"/"+numbered.length+" bài có bài giảng AURA";
 }
 function index(){
  const root=openPage("Bài học lớp 6 theo môn","Chọn môn để mở chương, bài giảng, ví dụ và câu luyện.","Về Tổng quan",previous);
  if(!root)return;
  const list=node("div",undefined,"guided-chapter-grid");root.append(list);
  card(list,"Toán","2 tập · 9 chương · 43 bài",curriculum);
  for(const s of subjects)card(list,s.title,meter(s,outline[s.id].flatMap(g=>g.entries)),()=>openSubject(s.id));
 }
 function openSubject(id){
  const subject=subjects.find(s=>s.id===id);if(!subject)return index();
  const groups=outline[id];
  const root=openPage(subject.title+" 6",countRows(groups)+" bài hoặc đơn vị có thứ tự theo sách · Có liên kết nguồn NXB","Về danh sách môn",index,"BÀI HỌC / "+subject.title.toLocaleUpperCase("vi"));
  if(!root)return;
  const list=node("div",undefined,"guided-chapter-grid");root.append(list);
  groups.forEach((group,i)=>card(list,group.title,meter(subject,group.entries),()=>openGroup(id,i)));
 }
 function openGroup(id,i){
  const subject=subjects.find(s=>s.id===id),group=outline[id]?.[i];if(!subject||!group)return index();
  const root=openPage(group.title,subject.title+" 6 · "+meter(subject,group.entries),"Về "+subject.title,()=>openSubject(id),subject.title.toLocaleUpperCase("vi")+" 6 / CHỦ ĐỀ");
  if(!root)return;
  const list=node("div",undefined,"guided-chapter-grid aura-lesson-list");root.append(list);
  for(const ref of group.entries){
   const data=authored.get(id+":"+ref.number);
   const title=data?.title||topic(subject,ref);
   card(list,ref.number+(title?" · "+title:""),data?"Có bài giảng, ví dụ và câu luyện":"Nguồn NXB, chưa có bài giảng AURA",()=>openLesson(subject,group,ref,data,i));
  }
 }
 function sourceLink(label,group,page){
  const a=node("a",label);
  a.href=teacherBook+group.slug+"#page="+page;a.target="_blank";a.rel="noopener noreferrer";
  return a;
 }
 function openLesson(subject,group,ref,item,i){
  const title=item?.title||topic(subject,ref);
  const root=openPage(ref.number+(title?" · "+title:""),subject.title+" 6 · "+group.title,"Về chủ đề",()=>openGroup(subject.id,i),subject.title.toLocaleUpperCase("vi")+" 6 / BÀI HỌC");
  if(!root)return;
  const source=node("aside",undefined,"guided-sgk-source");
  source.append(node("strong","Nguồn đối chiếu"),node("p",group.note+" · "+ref.number+". NXB có thể yêu cầu quyền đọc.","meta"),
   sourceLink("Mở mục này ở nhà xuất bản",group,ref.page));
  if(ref.links?.length){
   const links=node("details");links.append(node("summary","Mở các phần đọc, luyện tập và thực hành ở NXB"));
   ref.links.forEach(([name,page],j)=>{
    const line=node("p");line.append(sourceLink("Phần "+(j+1)+" · "+name,group,page));links.append(line);
   });
   source.append(links);
  }
  root.append(source);
  if(!item){
   root.append(node("p","AURA chưa có bài giảng riêng cho mục này. Em có thể mở nguồn trên để đọc và luyện theo sách."));
   window.AURA_LESSON_RESOURCES?.mount(root,subject.id+"|"+ref.number);return;
  }
  root.append(node("h3","1. Học xong em làm được gì?"),node("p",item.goal),node("h3","2. Cách làm và điều cần nhớ"),node("p",item.method),node("h3","3. Hai ví dụ"));
  item.examples.forEach((example,j)=>{
   const details=node("details");
   details.append(node("summary","Ví dụ "+(j+1)),node("p",example));root.append(details);
  });
  root.append(node("h3","4. Kiểm tra nhanh · "+item.quiz.length+" câu"),node("p","Trả lời rồi xem giải thích. Đây là luyện tập, không tính điểm chính thức.","meta"));
  const slot=node("div",undefined,"guided-quiz");root.append(slot);runQuiz(slot,item.quiz);
  root.append(node("p","Giải thích, ví dụ và câu hỏi do AURA biên soạn, không chép nguyên văn tài liệu.","meta"));
  window.AURA_LESSON_RESOURCES?.mount(root,subject.id+"|"+ref.number);
 }
 function openRef(id,number){
  if(id==="cong"&&number==="Ôn tập 1")number="Ôn tập · Chương I";
  const subject=subjects.find(s=>s.id===id),groups=outline[id];
  if(!subject||!groups)return;
  const i=groups.findIndex(g=>g.entries.some(r=>r.number===number));
  if(i<0)return;
  openLesson(subject,groups[i],groups[i].entries.find(r=>r.number===number),authored.get(id+":"+number),i);
 }
 return {index,openRef,openSubject};
}
