/* Original AURA teaching content aligned to the publisher's Toán 6, Tập 2, Bài 23. */
const source="https://sachdientu.nxbgd.vn/thu-vien-so/doc-sach/shs-toan-tap-2.4491552782";
const examples=[
 ["Ví dụ 1 · Chia thanh gỗ", "Đánh dấu 2 trong 3 phần bằng nhau của một thanh gỗ. Chia đôi mỗi phần: thanh gỗ có 6 phần, trong đó 4 phần được đánh dấu. Vùng đánh dấu vẫn như cũ: 2/3 = 4/6."],
 ["Ví dụ 2 · Rút gọn 18/30", "18 và 30 cùng chia hết cho 6. Tử mới: 18 ÷ 6 = 3. Mẫu mới: 30 ÷ 6 = 5. Vậy 18/30 = 3/5. Vì 3 và 5 không còn ước chung lớn hơn 1, ta dừng."],
 ["Ví dụ 3 · Phân số có dấu âm", "Với 15/(−35), đưa dấu âm lên tử để mẫu dương: (−15)/35. Chia cả tử và mẫu cho 5, được (−3)/7. Dấu âm vẫn còn vì chỉ có một dấu âm ban đầu."],
];
const quiz=[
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
function lesson(){
 const app=document.getElementById("app");if(!app)return;
 const root=node("section",undefined,"card classic-workspace guided-lesson");
 const heading=node("h2","Phân số bằng nhau và rút gọn");heading.tabIndex=-1;
 const lead=node("p","Học xong, em có thể nhận ra hai phân số bằng nhau, rút gọn và giải thích vì sao giá trị không đổi.");
 const cite=node("a","Xem SGK Toán 6, Tập 2 tại nhà xuất bản");cite.href=source;cite.target="_blank";cite.rel="noopener noreferrer";
 root.append(
  button("Về danh sách bài học",()=>window.AURA_ADMIN_LESSONS?window.AURA_ADMIN_LESSONS():window.lessons(),false),
  node("p","TOÁN 6 · CHƯƠNG PHÂN SỐ · BÀI GIẢNG AURA BIÊN SOẠN","meta"),
  heading,lead,
  node("h3","1. Nhìn hình trước"),
  bars(),node("p","Hai thanh dài bằng nhau. Phần tô ở cả hai thanh cũng dài bằng nhau dù số miếng khác nhau."),
  node("h3","2. Nhớ quy tắc"),
  node("p","Nhân cả tử và mẫu với cùng một số khác 0 thì giá trị phân số không đổi. Khi rút gọn, chia cả tử và mẫu cho cùng một ước chung lớn hơn 1. Chỉ chia tử hoặc chỉ chia mẫu sẽ làm đổi giá trị."),
  node("h3","3. Xem ví dụ từng bước")
 );
 for(const [title,text] of examples){const d=node("details");d.append(node("summary",title),node("p",text));root.append(d)}
 root.append(node("h3","4. Kiểm tra nhanh · 5 câu"),node("p","Chọn đáp án rồi bấm kiểm tra để xem lời giải. Đây là luyện tập, không tính điểm chính thức.","meta"));
 const slot=node("div",undefined,"guided-quiz");root.append(slot, node("p","Tham chiếu chương Phân số, trọng tâm Bài 23. Ví dụ và câu hỏi do AURA biên soạn, không chép bài SGK.","meta"),cite);
 app.replaceChildren(root);heading.focus();
 let index=0, correct=0;
 const draw=(focus=false)=>{
  slot.replaceChildren();
  if(index===quiz.length){
   const score=node("h4","Em làm đúng "+correct+"/"+quiz.length+" câu");score.tabIndex=-1;
   slot.append(score,node("p",correct===quiz.length?"Em đã nắm được các bước rút gọn.":"Nếu còn nhầm, hãy xem Ví dụ 2 lại rồi làm thử lần nữa."),button("Làm lại 5 câu",()=>{index=0;correct=0;draw(true)}));score.focus();return;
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
function mount(target){
 if(!target||target.querySelector("#guided-math6-entry"))return;
 const entry=node("section",undefined,"card classic-workspace guided-entry");entry.id="guided-math6-entry";
 entry.append(node("h3","Bài giảng AURA · Toán 6"),node("p","Phân số bằng nhau và rút gọn · Ba ví dụ, năm câu luyện.","meta"),button("Học bài Phân số",lesson));
 target.prepend(entry);
}
if(window.AURA_CLASSIC_READY){
 window.AURA_GUIDED_MATH6={mount};
 if(document.body.classList.contains("student-shell")&&typeof window.lessons==="function"){
  const base=window.lessons;window.lessons=function(...args){const result=base.apply(this,args);mount(document.getElementById("app"));return result};
  if(location.hash==="#bai-giang-phan-so")lesson();
 }
}
