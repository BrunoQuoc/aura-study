import {subjects,content} from "./classic-grade6-subjects-data.js?v=3";
import outline from "./classic-grade6-outline.js?v=2";
import {reviewLessons} from "./classic-grade6-reviews.js?v=1";
import {chapters,numbers,byNumber} from "./classic-math6-curriculum.js";
import {sgkReference} from "./classic-math6-sgk.js";
import {quiz as fractionQuiz} from "./classic-guided-math6.js?v=15";

const base="https://sachdientu.nxbgd.vn/thu-vien-so/doc-sach/";
const authored=new Map([...content,...reviewLessons].map(r=>[r.subject+"|"+r.number,r]));
const fraction={
 title:"Mở rộng phân số. Phân số bằng nhau",
 goal:"Nhận ra hai phân số bằng nhau và biết rút gọn.",
 method:"Hai phân số có mẫu khác 0 bằng nhau nếu hai tích chéo bằng nhau. Khi rút gọn, chia cả tử và mẫu cho cùng ước chung lớn hơn 1. Nếu mẫu âm, có thể đổi dấu cả tử và mẫu để mẫu dương.",
 examples:["18/30 = 3/5 vì chia cả tử và mẫu cho 6.","7/12 = 14/24 vì 7 × 24 = 12 × 14 = 168."],
 quiz:fractionQuiz,
};
const math=chapters.map(c=>({
 title:"Chương "+c.roman+" · "+c.title+" (Tập "+c.volume+")",
 lessons:numbers(c).map(n=>({...((n===23?fraction:byNumber(n))??{}),number:"Bài "+n,source:sgkReference(n)?.url,
  classic:"student-direct.html#toan6-bai-"+n})),
}));
export const courses=[{id:"toan",title:"Toán",groups:math},...subjects.map(s=>({...s,groups:(outline[s.id]??[]).map(g=>({
 title:g.title,
 lessons:g.entries.map(r=>({...authored.get(s.id+"|"+r.number),number:r.number,source:base+g.slug+"#page="+r.page,
  classic:"student-direct.html#bai-sgk/"+encodeURIComponent(s.id+"|"+r.number)})),
}))}))];
export const subjectName=id=>courses.find(c=>c.id===id)?.title??"Môn khác";
export const questionsFor=id=>courses.find(c=>c.id===id)?.groups.flatMap(g=>g.lessons.flatMap(l=>l.quiz??[]))??[];

const classicDb="aura-study-classic-20261028-learning-hub";
const appDb="aura-study-hoc-moi-v1";
function useStore(dbName,store,mode,action,create){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open(dbName);
  let missing=false,seqDone=false;
  function finish(fn,value){if(!seqDone){seqDone=true;fn(value);}}
  req.onupgradeneeded=()=>{
   if(!create){missing=true;req.transaction.abort();return;}
   req.result.createObjectStore(store,{keyPath:"id"});
  };
  req.onblocked=()=>finish(reject,Error("Kho đề đang bận. Tải lại trang rồi thử lại."));
  req.onerror=()=>missing?finish(resolve,[]):finish(reject,Error("Không mở được kho đề trên trình duyệt này."));
  req.onsuccess=()=>{
   const db=req.result;if(seqDone){db.close();return;}
   if(!db.objectStoreNames.contains(store)){
    db.close();finish(reject,Error("Không tìm thấy kho đề trên trình duyệt này."));return;
   }
   db.onversionchange=()=>db.close();
   try{
    const tx=db.transaction(store,mode),record=action(tx.objectStore(store));
    tx.oncomplete=()=>{db.close();finish(resolve,record.result);};
    tx.onabort=()=>{db.close();finish(reject,Error("Không lưu hoặc đọc được đề. Kiểm tra dung lượng trình duyệt."));};
   }catch(e){db.close();finish(reject,e);}
  };
 });
}
const validQuestion=q=>q&&typeof q.prompt==="string"&&Array.isArray(q.options)&&q.options.length>=2&&q.options.length<=4&&q.options.every(v=>typeof v==="string")&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.options.length;
const validExam=r=>r&&typeof r.id==="string"&&typeof r.title==="string"&&Array.isArray(r.questions)&&r.questions.length>0&&r.questions.length<=100&&r.questions.every(validQuestion);
export async function listExams(){
 const [old,own]=await Promise.allSettled([
   useStore(classicDb,"items","readonly",os=>os.getAll(),false),
   useStore(appDb,"exams","readonly",os=>os.getAll(),true),
 ]);
 const legacy=(old.value??[]).filter(r=>r?.published===true&&!r.assignedOnly&&r.kind!=="lesson"&&validExam(r)).map(r=>({...r,key:"classic:"+r.id,legacy:true}));
 const fresh=(own.value??[]).filter(validExam).map(r=>({...r,key:"new:"+r.id}));
 return {exams:[...legacy,...fresh].sort((a,b)=>(b.at??0)-(a.at??0)),warning:[old.status==="rejected"?"Chưa đọc được đề từ Classic.":null,own.status==="rejected"?"Chưa đọc được đề mới.":null].filter(Boolean).join(" ")};
}
export const addExam=r=>useStore(appDb,"exams","readwrite",os=>os.add(r),true);
export const hideExam=r=>useStore(appDb,"exams","readwrite",os=>os.put({...r,hidden:true}),true);
export const showExam=r=>useStore(appDb,"exams","readwrite",os=>os.put({...r,hidden:false}),true);
