import {pageHeader} from "./classic-page-theme.js?v=1";
import {createOtherSubjects} from "./classic-grade6-subjects.js?v=8";
import {sgkReference} from "./classic-math6-sgk.js";
import {books,chapters,byNumber,chapterAt,numbers} from "./classic-math6-curriculum.js";
/* Original AURA teaching content aligned to the publisher's Toán 6, Tập 2, Bài 23. */
const examples=[
 ["Ví dụ 1 · Chia thanh gỗ", "Đánh dấu 2 trong 3 phần bằng nhau của một thanh gỗ. Chia đôi mỗi phần: thanh gỗ có 6 phần, trong đó 4 phần được đánh dấu. Vùng đánh dấu vẫn như cũ: 2/3 = 4/6."],
 ["Ví dụ 2 · Rút gọn 18/30", "18 và 30 cùng chia hết cho 6. Tử mới: 18 ÷ 6 = 3. Mẫu mới: 30 ÷ 6 = 5. Vậy 18/30 = 3/5. Vì 3 và 5 không còn ước chung lớn hơn 1, ta dừng."],
 ["Ví dụ 3 · Phân số có dấu âm", "Với 15/(−35), đưa dấu âm lên tử để mẫu dương: (−15)/35. Chia cả tử và mẫu cho 5, được (−3)/7. Dấu âm vẫn còn vì chỉ có một dấu âm ban đầu."],
 ["Ví dụ 4 · Kiểm tra hai phân số bằng nhân chéo", "Xét 7/12 và 14/24. Tính 7 × 24 = 168 và 12 × 14 = 168. Hai tích bằng nhau, vậy hai phân số bằng nhau. Nếu hai tích khác nhau thì hai phân số không bằng nhau."],
];
export const quiz=[
 {prompt:"Phân số nào bằng 3/5?",options:["6/10","6/5","3/10"],answer:0,note:"Nhân cả tử và mẫu của 3/5 với 2 thì được 6/10."},
 {prompt:"Rút gọn 14/49 đến tối giản được gì?",options:["7/49","2/7","1/7"],answer:1,note:"14 và 49 cùng chia hết cho 7: 14 ÷ 7 = 2 và 49 ÷ 7 = 7."},
 {prompt:"Rút gọn (−24)/36 đến tối giản được gì?",options:["2/3","(−4)/9","(−2)/3"],answer:2,note:"Chia cả tử và mẫu cho 12. Tử âm vẫn âm, mẫu vẫn dương, nên kết quả là (−2)/3."},
 {prompt:"Một bạn viết 8/12 = 4/12. Bạn đó sai ở đâu?",options:["Chỉ chia tử, không chia mẫu","Chia tử và mẫu cho cùng một số","Mẫu số mới lớn hơn mẫu số cũ"],answer:0,note:"Bạn ấy chia tử cho 2 nhưng giữ nguyên mẫu. Nếu chia cả hai cho 2 thì được 4/6, rồi rút gọn tiếp thành 2/3."},
 {prompt:"Một túi có 28 viên bi, trong đó 12 viên xanh. Phân số tối giản chỉ phần bi xanh là gì?",options:["3/4","3/7","7/3"],answer:1,note:"Lấy số bi xanh chia cho tổng số bi: 12/28. Chia cả hai cho 4, được 3/7."},
];
const node=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n};
function button(txt,click,primary=true){const b=node("button",txt,primary?"btn primary":"btn soft");b.type="button";b.addEventListener("click",click);return b}
function bars(){
 const out=node("div",undefined,"guided-bars");
 for(const [top,bottom,description] of [[2,3,"Tô 2 trong 3 phần"],[4,6,"Tô 4 trong 6 phần"]]){
  const label=node("p",description+" ("+top+"/"+bottom+")","meta");
  const line=node("div",undefined,"guided-bar");line.setAttribute("aria-hidden","true");
  for(let i=0;i<bottom;i++)line.append(node("span",undefined,i<top?"filled":""));
  out.append(label,line);
 }return out;
}
function previous(){return window.home()}
function lesson(back=previous){
 const app=document.getElementById("app");if(!app)return;
 if(document.body.classList.contains("student-shell"))window.setActive?.("lessons");
 const root=node("section",undefined,"card classic-workspace guided-lesson");
 const heading=node("h2","Phân số bằng nhau và rút gọn");heading.tabIndex=-1;
 const lead=node("p","Học xong, em có thể nhận ra hai phân số bằng nhau, rút gọn và giải thích vì sao giá trị không đổi.");

 root.append(
  button("Về danh sách bài học",back,false)
 );
 pageHeader(root,heading,{label:"TOÁN 6 / CHƯƠNG VI",description:"Bài 23 · Bài giảng AURA biên soạn"});
 root.append(
  sourceCard(23),lead,
  node("h3","1. Nhìn hình trước"),
  bars(),node("p","Hai thanh dài bằng nhau. Phần tô ở cả hai thanh cũng dài bằng nhau dù số miếng khác nhau."),
  node("h3","2. Nhớ quy tắc"),
  node("p","Phân số a/b có tử a và mẫu b là các số nguyên, mẫu b không được bằng 0. Với hai mẫu khác 0, hai phân số bằng nhau khi hai tích chéo bằng nhau. Nhân cả tử và mẫu với cùng một số khác 0 thì giá trị phân số không đổi. Khi rút gọn, chia cả tử và mẫu cho cùng một ước chung lớn hơn 1. Chỉ chia tử hoặc chỉ chia mẫu sẽ làm đổi giá trị."),
  node("h3","3. Xem ví dụ từng bước")
 );
 for(const [title,text] of examples){const d=node("details");d.append(node("summary",title),node("p",text));root.append(d)}
 root.append(node("h3","4. Kiểm tra nhanh · 5 câu"),node("p","Chọn đáp án rồi bấm kiểm tra để xem lời giải. Đây là luyện tập, không tính điểm chính thức.","meta"));
 const slot=node("div",undefined,"guided-quiz");root.append(slot, node("p","Tham chiếu chương Phân số, trọng tâm Bài 23. Ví dụ và câu hỏi do AURA biên soạn, không chép bài SGK.","meta"));
 app.replaceChildren(root);heading.focus();
 window.AURA_CLASSIC_PAGE_ILLUSTRATIONS?.mountLesson(root,23,root.querySelectorAll("h3")[3]);
 runQuiz(slot,quiz);
 window.AURA_LESSON_RESOURCES?.mount(root,"toan|Bài 23");
}
function runQuiz(slot,quiz){
 let index=0, correct=0;
 const draw=(focus=false)=>{
  slot.replaceChildren();
  if(index===quiz.length){
   const score=node("h4","Em làm đúng "+correct+"/"+quiz.length+" câu");score.tabIndex=-1;
   slot.append(score,node("p",correct===quiz.length?"Em đã trả lời đúng tất cả câu luyện.":"Em có thể xem lại phần giải thích rồi làm thử lần nữa."),button("Làm lại "+quiz.length+" câu",()=>{index=0;correct=0;draw(true)}));score.focus();return;
  }
  const q=quiz[index],title=node("p","Câu "+(index+1)+"/"+quiz.length,"meta");title.tabIndex=-1;
  const set=node("fieldset");set.append(node("legend",q.prompt));
  for(const [i,option] of q.options.entries()){
   const label=node("label",undefined,"guided-choice");const input=node("input");input.type="radio";input.name="guided-answer";input.value=String(i);label.append(input,document.createTextNode(option));set.append(label);
  }
  const feedback=node("p");feedback.setAttribute("role","status");
  let checked=false;
  const check=button("Kiểm tra đáp án",()=>{
   if(checked)return;
   const picked=set.querySelector("input:checked");
   if(!picked){feedback.textContent="Em chọn một đáp án trước nhé.";return;}
   checked=true;const ok=Number(picked.value)===q.answer;if(ok)correct++;
   feedback.textContent=(ok?"Đúng rồi. ":"Chưa đúng. Đáp án: "+q.options[q.answer]+". ")+q.note;
   for(const el of set.querySelectorAll("input"))el.disabled=true;
   check.disabled=true;const next=button(index+1===quiz.length?"Xem kết quả luyện tập":"Câu tiếp theo",()=>{index++;draw(true)});slot.append(next);next.focus();
  });
  slot.append(title,set,check,feedback);if(focus)title.focus();
 };
 draw();
}
function openPage(title,subtitle,backLabel,back,label="BÀI HỌC / LỚP 6"){
 const app=document.getElementById("app");if(!app)return null;
 if(document.body.classList.contains("student-shell"))window.setActive?.("lessons");
 const root=node("section",undefined,"card classic-workspace guided-lesson");
 const h=node("h2",title);h.tabIndex=-1;
 root.append(button(backLabel,back,false));
 pageHeader(root,h,{label,description:subtitle});
 app.replaceChildren(root);h.focus();return root;
}
function sourceCard(number){
 const ref=sgkReference(number), card=node("aside",undefined,"guided-sgk-source");
 card.append(node("strong","SGK gốc · Tập "+ref.volume+" · Chương "+ref.chapter+" · Bài "+ref.number),
  node("p","Vị trí "+ref.readerPage+" trong sách điện tử. Nếu sách mở ở bìa, chọn Bài "+ref.number+" trong mục lục. NXB có thể yêu cầu quyền đọc.","meta"));
 const a=node("a","Mở đúng Bài "+ref.number+" trong SGK");a.href=ref.url;a.target="_blank";a.rel="noopener noreferrer";card.append(a);
 return card;
}
function sourceLink(root,volume){
 const a=node("a","Đối chiếu SGK Toán 6, Tập "+volume+" tại NXB");a.href=books[volume-1];a.target="_blank";a.rel="noopener noreferrer";
 root.append(node("p","AURA biên soạn ví dụ và bài luyện theo chủ đề, không chép bài tập nguyên văn từ SGK.","meta"),a);
}
function mathNav(title,eyebrow,subtitle,backLabel,back,details=[]){
 const app=document.getElementById("app");if(!app)return null;
 if(document.body.classList.contains("student-shell"))window.setActive?.("lessons");
 const root=node("section",undefined,"classic-workspace math-nav");
 const backButton=button(backLabel,back,false);backButton.className="math-nav-back";
 const backIcon=node("span","←");backIcon.setAttribute("aria-hidden","true");backButton.prepend(backIcon);
 const hero=node("header",undefined,"math-nav-hero"),intro=node("div",undefined,"math-nav-intro");
 const h=node("h2",title);h.tabIndex=-1;
 intro.append(node("p",eyebrow,"math-nav-kicker"),h,node("p",subtitle,"math-nav-subtitle"));
 if(details.length){
  const stats=node("dl",undefined,"math-nav-stats");
  for(const [value,label] of details){
   const stat=node("div");stat.append(node("dt",label),node("dd",String(value)));stats.append(stat);
  }
  intro.append(stats);
 }
 const mark=node("div",undefined,"math-nav-mark");mark.setAttribute("aria-hidden","true");
 for(const symbol of ["+","×","÷","−"])mark.append(node("span",symbol));
 hero.append(intro,mark);root.append(backButton,hero);
 app.replaceChildren(root);h.focus();return root;
}
function mathNavArrow(){
 const arrow=node("span","›","math-nav-arrow");arrow.setAttribute("aria-hidden","true");return arrow;
}
function volumeSource(v){
 const a=node("a","Xem SGK tại NXB","math-nav-source");a.href=books[v-1];a.target="_blank";a.rel="noopener noreferrer";
 a.setAttribute("aria-label","Xem SGK Toán 6, Tập "+v+" tại NXB (mở thẻ mới)");
 const external=node("span","↗︎");external.setAttribute("aria-hidden","true");a.append(external);return a;
}
function curriculum(){
 const root=mathNav("Toán 6 theo chương","BÀI HỌC / TOÁN 6","Bộ sách Kết nối tri thức với cuộc sống. Chọn một chương để bắt đầu học.","Về danh sách môn",()=>otherSubjects.index(),[
  [books.length,"Tập"],[chapters.length,"Chương"],[chapters.reduce((total,c)=>total+numbers(c).length,0),"Bài học"]
 ]);
 if(!root)return;
 for(let v=1;v<=books.length;v++){
  const entries=chapters.map((c,i)=>({c,i})).filter(({c})=>c.volume===v);
  const block=node("section",undefined,"math-nav-volume");block.dataset.volume=String(v);
  const head=node("div",undefined,"math-nav-volume-head"),label=node("div");
  const title=node("h3","Tập "+v);title.id="math-nav-volume-"+v;block.setAttribute("aria-labelledby",title.id);
  label.append(title,node("p",entries.length+" chương · "+entries.reduce((total,{c})=>total+numbers(c).length,0)+" bài học"));
  head.append(label,volumeSource(v));block.append(head);
  const list=node("ul",undefined,"math-nav-grid");
  for(const {c,i} of entries){
   const item=node("li"),card=button("",()=>openChapter(i));card.className="math-nav-tile";
   card.setAttribute("aria-label","Chương "+c.roman+" · "+c.title);
   const caption=node("span",numbers(c).length+" bài · Bài "+c.start+"–"+c.end,"math-nav-caption");
   caption.id="math-nav-caption-"+i;card.setAttribute("aria-describedby",caption.id);
   card.append(node("span","Chương "+c.roman,"math-nav-number"),node("strong",c.title),caption,mathNavArrow());
   item.append(card);list.append(item);
  }
  block.append(list);root.append(block);
 }
 root.append(node("p","Ví dụ và câu luyện do AURA biên soạn theo chủ đề SGK.","math-nav-note"));
}
function openChapter(index){
 const c=chapterAt(index);if(!c)return curriculum();
 const root=mathNav("Chương "+c.roman+" · "+c.title,"TOÁN 6 / TẬP "+c.volume,numbers(c).length+" bài học · Bài "+c.start+"–"+c.end,"Về danh sách chương",curriculum);
 if(!root)return;
 const block=node("section",undefined,"math-nav-volume");block.dataset.volume=String(c.volume);
 const head=node("div",undefined,"math-nav-volume-head"),label=node("div");
 const title=node("h3","Danh sách bài học");title.id="math-nav-chapter-lessons";block.setAttribute("aria-labelledby",title.id);
 label.append(title,node("p","Chọn bài để xem bài giảng, ví dụ và luyện nhanh."));
 const reviewButton=button("Ôn chương "+c.roman,()=>review(index));reviewButton.className="math-nav-review";
 head.append(label,reviewButton);
 const list=node("ul",undefined,"math-nav-list");
 for(const n of numbers(c)){
  const title=n===23?"Phân số bằng nhau và rút gọn":byNumber(n).title;
  const item=node("li"),row=button("",()=>openLesson(n,index));row.className="math-nav-row";row.setAttribute("aria-label","Bài "+n+" · "+title);
  row.append(node("span","Bài "+n,"math-nav-number"),node("strong",title),mathNavArrow());item.append(row);list.append(item);
 }
 block.append(head,list);root.append(block,volumeSource(c.volume));
}
function openLesson(n,index){
 if(n===23)return lesson(()=>openChapter(index));
 const data=byNumber(n),c=chapterAt(index);if(!data||!c)return curriculum();
 const root=openPage("Bài "+n+" · "+data.title,"Chương "+c.roman+" · "+c.title,"Về Chương "+c.roman,()=>openChapter(index));
 if(!root)return;
 root.append(sourceCard(n),node("h3","1. Học xong em làm được gì?"),node("p",data.goal),node("h3","2. Cách làm và điều cần nhớ"),node("p",data.method),node("h3","3. Hai ví dụ giải từng bước"));
 data.examples.forEach((example,i)=>{
  const d=node("details");d.append(node("summary","Ví dụ "+(i+1)),node("p",example));root.append(d);
 });
 root.append(node("h3","4. Kiểm tra nhanh · "+data.quiz.length+" câu"),node("p","Chọn đáp án và xem giải thích ngay. Không tính điểm chính thức.","meta"));
 const slot=node("div",undefined,"guided-quiz");root.append(slot);
 window.AURA_CLASSIC_PAGE_ILLUSTRATIONS?.mountLesson(root,n,root.querySelectorAll("h3")[3]);
 runQuiz(slot,data.quiz);root.append(node("p","Phần giải thích, ví dụ và câu luyện do AURA biên soạn, không phải nguyên văn SGK.","meta"));
 window.AURA_LESSON_RESOURCES?.mount(root,"toan|Bài "+n);
 if(n<c.end)root.append(button("Sang Bài "+(n+1),()=>openLesson(n+1,index),false));
}
function review(index){
 const c=chapterAt(index);if(!c)return;
 const root=openPage("Ôn chương "+c.roman,"Mỗi bài trong chương góp một câu luyện. Đây là bộ câu hỏi do AURA biên soạn.","Về Chương "+c.roman,()=>openChapter(index));
 if(!root)return;
 const slot=node("div",undefined,"guided-quiz");
 root.append(slot);
 runQuiz(slot,numbers(c).map(n=>n===23?quiz[0]:byNumber(n).quiz[0]));
 sourceLink(root,c.volume);
}
const otherSubjects=createOtherSubjects({node,button,openPage,runQuiz,previous,curriculum});
if(window.AURA_CLASSIC_READY){
 function openRef(ref){
  const [subject,number]=ref.split("|");
  if(subject!=="toan")return otherSubjects.openRef(subject,number);
  const n=Number(number?.match(/^Bài (\d+)$/)?.[1]);
  const i=chapters.findIndex(c=>n>=c.start&&n<=c.end);
  if(i>=0)openLesson(n,i);
 }
 window.AURA_GUIDED_MATH6={openRef,index:otherSubjects.index,openSubject:id=>id==="toan"?curriculum():otherSubjects.openSubject(id)};
 if(document.body.classList.contains("student-shell")&&typeof window.lessons==="function"){
  window.lessons=()=>otherSubjects.index();
  const openHash=()=>{
   const mSubject=location.hash.match(/^#mon-sgk\/([a-z]+)$/);
   if(mSubject)return window.AURA_GUIDED_MATH6.openSubject(mSubject[1]);
   if(location.hash==="#bai-giang-phan-so")openRef("toan|Bài 23");
   else if(location.hash==="#toan6-theo-chuong")curriculum();
   else if(location.hash.startsWith("#bai-sgk/")){
    try{openRef(decodeURIComponent(location.hash.slice("#bai-sgk/".length)))}catch{}
   }
  else if(location.hash==="#lop6-cac-mon")otherSubjects.index();
   else{
    const m=location.hash.match(/^#toan6-bai-(\d+)$/);
    if(m){const n=Number(m[1]);const i=chapters.findIndex(c=>n>=c.start&&n<=c.end);if(i>=0)openLesson(n,i)}
   }
  };
  const afterLoad=()=>requestAnimationFrame(openHash);
  if(document.readyState==="complete")afterLoad();else window.addEventListener("load",afterLoad,{once:true});
  window.addEventListener("hashchange",openHash);
 }
}
