import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import {test} from "node:test";
const fixture={id:"fixture",subject:"TOAN",position:1,title:"Bài mẫu",chapter:"Tập hợp",image:"old.svg",nodes:[{id:"n",title:"Ý chính",points:["Nội dung cần giữ"],examples:["Ví dụ"]}],practice:[]};
for(const [file,modern] of [["lesson_maps_ui.js",true],["classic-20261028/lesson_maps_ui.js",false]]){
 test(file+" keeps lesson text without diagram navigation",()=>{
  const app={innerHTML:"",querySelector(){return null},prepend(){}};
  const link={append(){},insertAdjacentElement(){},set className(x){}};
  const window={AURA_LESSON_MAPS:[fixture]};
  const context={window,localStorage:{getItem:()=>null},setActive:()=>{},esc:s=>String(s??""),$:()=>app,document:{createElement:()=>link,getElementById:()=>app,querySelector:()=>null}};
  vm.runInNewContext(fs.readFileSync(new URL("../"+file,import.meta.url),"utf8"),context);
  if(modern){
   window.lessonSubject("TOAN");
   assert.doesNotMatch(app.innerHTML,/lesson-thumb|old\.svg/);
  }
  window.lessonMap("fixture","original");
  assert.doesNotMatch(app.innerHTML,/Sơ đồ gốc|map-canvas|old\.svg/);
  assert.match(app.innerHTML,/Nội dung cần giữ/);
  assert.match(app.innerHTML,/Luyện tập/);
 });
}
