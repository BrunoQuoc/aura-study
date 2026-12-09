import assert from "node:assert/strict";
import outline from "../classic-20261028/classic-grade6-outline.js";
import {content,subjects} from "../classic-20261028/classic-grade6-subjects-data.js";
import {numbers,chapters,byNumber} from "../classic-20261028/classic-math6-curriculum.js";
import {sgkReference} from "../classic-20261028/classic-math6-sgk.js";

const expected={van:10,anh:12,khtn:55,lsdl:50,gdcd:12,tin:17,cong:14};
assert.equal(subjects.length,7);
const numbered=x=>/(?:Bài |Unit )\d+/.test(x.number);
const keys=new Map();
const allQuestions=new Set();
for(const row of content){
 const key=row.subject+"|"+row.number;
 assert.ok(!keys.has(key),"Không trùng môn/bài: "+key);
 keys.set(key,row);
 const normalize=x=>x.normalize("NFC").trim().toLowerCase().replace(/\s/g," ");
 assert.ok(row.goal.length>18&&row.method.length>35,key);
 assert.equal(new Set(row.examples.map(normalize)).size,2,key);
 assert.ok(row.examples.every(s=>s.length>28),key);
 assert.equal(row.quiz.length,2,key);
 for(const q of row.quiz){
  const qid=row.subject+"|"+normalize(q.prompt);
  assert.ok(!allQuestions.has(qid),"Không lặp câu cùng môn: "+qid);allQuestions.add(qid);
  assert.ok(q.note.length>8&&q.prompt.length>10,key);
  assert.equal(new Set(q.options.map(normalize)).size,3,key);
  assert.ok(Number.isInteger(q.answer)&&q.answer>=0&&q.answer<3,key);
 }
}
for(const [subject,groups] of Object.entries(outline)){
 const refs=groups.flatMap(g=>g.entries.filter(numbered));
 assert.equal(refs.length,expected[subject],subject);
 assert.equal(refs.length,new Set(refs.map(e=>e.number)).size,subject);
 for(const ref of refs){
  const row=keys.get(subject+"|"+ref.number);
  assert.ok(row,"Thiếu bài "+subject+" "+ref.number);
  assert.equal(row.page,ref.page,subject+" "+ref.number);
 }
 assert.equal(content.filter(r=>r.subject===subject).length,expected[subject],subject);
}
assert.equal(keys.size,170);
assert.equal(content.filter(r=>r.subject==="lsdl"&&r.number.startsWith("Lịch sử")).length,20);
assert.equal(content.filter(r=>r.subject==="lsdl"&&r.number.startsWith("Địa lí")).length,30);
const math=chapters.flatMap(numbers);
assert.deepEqual(math,Array.from({length:43},(_,i)=>i+1));
for(const n of math){
 assert.equal(sgkReference(n).number,n);
 if(n!==23)assert.ok(byNumber(n)?.quiz.length>=2);
}
console.log("PASS: 213 numbered lessons match the verified outline across 8 subjects, no duplicate IDs.");
