import {subjects,content,publisherUrl} from "./classic-grade6-subjects-data.js";

export function createOtherSubjects({node,button,openPage,runQuiz,previous,curriculum}){
 function card(list,label,detail,click){
  const item=node("div",undefined,"guided-chapter-card");
  item.append(button(label,click,false),node("p",detail,"meta"));list.append(item);
 }
 function index(){
  const root=openPage("Bài học lớp 6 theo môn","Chọn môn, mở chủ đề và học từng bài. Bảy môn mới có bốn bài mở đầu mỗi môn; chưa phải toàn bộ SGK.","Về mục Bài học",previous);
  if(!root)return;
  const list=node("div",undefined,"guided-chapter-grid");root.append(list);
  card(list,"Toán","2 tập · 9 chương · 43 bài",curriculum);
  for(const s of subjects){
   const n=content.filter(x=>x.subject===s.id).length;
   card(list,s.title,n+" bài đã có",()=>openSubject(s.id));
  }
 }
 function openSubject(id){
  const subject=subjects.find(s=>s.id===id);
  if(!subject)return index();
  const root=openPage(subject.title+" 6",subject.book+" · Chỉ hiện những bài AURA đã biên soạn.","Về danh sách môn",index);
  if(!root)return;
  for(const [key,label] of subject.groups){
   const n=content.filter(x=>x.subject===id&&x.group===key).length;
   card(root,label,n+" bài đã có",()=>openGroup(id,key));
  }
 }
 function openGroup(id,key){
  const subject=subjects.find(s=>s.id===id);
  const group=subject?.groups.find(g=>g[0]===key);
  if(!group)return openSubject(id);
  const root=openPage(group[1],subject.title+" 6 · "+subject.book,"Về "+subject.title,()=>openSubject(id));
  if(!root)return;
  const list=node("div",undefined,"guided-chapter-grid");root.append(list);
  const items=content.filter(x=>x.subject===id&&x.group===key);
  for(const item of items)card(list,item.number+" · "+item.title,"Giải thích · Ví dụ · Bài luyện",()=>openLesson(subject,item));
 }
 function openLesson(subject,item){
  const label=subject.groups.find(g=>g[0]===item.group)[1];
  const root=openPage(item.number+" · "+item.title,subject.title+" 6 · "+label,"Về chủ đề",()=>openGroup(subject.id,item.group));
  if(!root)return;
  const source=node("aside",undefined,"guided-sgk-source");
  source.append(node("strong","Nguồn đối chiếu"),node("p",subject.book+" · "+item.number+". NXB có thể yêu cầu quyền đọc.","meta"));
  const external=node("a","Mở nguồn ở nhà xuất bản");external.href=publisherUrl(subject,item);external.target="_blank";external.rel="noopener noreferrer";source.append(external);
  root.append(source,node("h3","1. Học xong em làm được gì?"),node("p",item.goal),node("h3","2. Cách làm và điều cần nhớ"),node("p",item.method),node("h3","3. Hai ví dụ"));
  item.examples.forEach((example,i)=>{
   const details=node("details");
   details.append(node("summary","Ví dụ "+(i+1)),node("p",example));root.append(details);
  });
  root.append(node("h3","4. Kiểm tra nhanh · "+item.quiz.length+" câu"),node("p","Trả lời rồi xem giải thích. Đây là luyện tập, không tính điểm chính thức.","meta"));
  const slot=node("div",undefined,"guided-quiz");root.append(slot);
  runQuiz(slot,item.quiz);
  root.append(node("p","Giải thích, ví dụ và câu hỏi do AURA biên soạn, không chép nguyên văn tài liệu.","meta"));
 }
 return {index};
}
