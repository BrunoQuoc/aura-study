import first from "./classic-math6-tap1.js";
import second from "./classic-math6-tap2.js";
export const books=[
 "https://sachdientu.nxbgd.vn/thu-vien-so/doc-sach/shs-toan-tap-1.4491546839",
 "https://sachdientu.nxbgd.vn/thu-vien-so/doc-sach/shs-toan-tap-2.4491552782",
];
// Chapter/lesson numbers correspond to the publisher's contents. Text and exercises are original AURA.
export const chapters=[
 ["I","Số tự nhiên và các phép tính",1,7],
 ["II","Chia hết, ước và bội",8,12],
 ["III","Số nguyên",13,17],
 ["IV","Các hình phẳng quanh em",18,20],
 ["V","Đối xứng của hình phẳng",21,22],
 ["VI","Phân số",23,27],
 ["VII","Số thập phân",28,31],
 ["VIII","Điểm, đoạn thẳng và góc",32,37],
 ["IX","Dữ liệu và xác suất thực nghiệm",38,43],
].map(([roman,title,start,end])=>({roman,title,start,end,volume:start<=22?1:2}));
const lessons=new Map();
for(const row of (first+second).trim().split("\n").filter(Boolean)){
 const [id,title,goal,method,exampleA,exampleB,...questions]=row.split("|");
 const number=Number(id);
 if(!number||!title||!goal||!method||!exampleA||!exampleB||questions.length!==3||lessons.has(number))throw Error("Invalid lesson "+id);
 const quiz=questions.map(q=>{
  const [prompt,a,b,c,answer,note]=q.split("~");
  if(!prompt||!a||!b||!c||!/^[012]$/.test(answer)||!note||new Set([a,b,c]).size!==3)throw Error("Invalid quiz "+id);
  return {prompt,options:[a,b,c],answer:Number(answer),note};
 });
 lessons.set(number,{number,title,goal,method,examples:[exampleA,exampleB],quiz});
}
export function byNumber(number){return lessons.get(number)}
export function chapterAt(index){return chapters[index]??null}
export function numbers(chapter){return Array.from({length:chapter.end-chapter.start+1},(_,i)=>chapter.start+i)}
