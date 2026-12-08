import {chapters,numbers,byNumber} from "./classic-math6-curriculum.js";
const dbName="aura-classic-20261028-illustrations-v1",maxBytes=4*1024*1024;
let dbPromise;
function db(){
 return dbPromise??=new Promise((resolve,reject)=>{
  const r=indexedDB.open(dbName,1);
  r.onupgradeneeded=()=>r.result.createObjectStore("pages",{keyPath:"id"}).createIndex("lesson","lesson");
  r.onsuccess=()=>resolve(r.result);
  r.onerror=()=>reject(Error("Không mở được kho ảnh trên trình duyệt."));
 }).catch(e=>{dbPromise=null;throw e});
}
async function list(lesson){
 const base=await db();
 return new Promise((resolve,reject)=>{
  const r=base.transaction("pages").objectStore("pages").index("lesson").getAll(lesson);
  r.onsuccess=()=>resolve(r.result.sort((a,b)=>a.timestamp-b.timestamp));
  r.onerror=()=>reject(r.error);
 });
}
async function add(data){
 const base=await db();
 return new Promise((resolve,reject)=>{
  const tx=base.transaction("pages","readwrite"),pages=tx.objectStore("pages");
  let reason;
  tx.oncomplete=()=>resolve();
  tx.onabort=()=>reject(Error(reason??"Không lưu được ảnh. Kiểm tra dung lượng trình duyệt."));
  const r=pages.index("lesson").getAll(data.lesson);
  r.onsuccess=()=>{
   if(r.result.some(x=>x.source.toLowerCase()===data.source.toLowerCase()&&x.page===data.page)){reason="Trang này đã được gắn vào bài.";tx.abort();return}
   if(r.result.length>=2){reason="Mỗi bài gắn tối đa 2 trang. Gỡ một trang cũ để thêm trang mới.";tx.abort();return}
   pages.add(data);
  };
 });
}
async function remove(id){
 const base=await db();
 return new Promise((resolve,reject)=>{
  const tx=base.transaction("pages","readwrite");
  tx.oncomplete=()=>resolve();
  tx.onabort=()=>reject(Error("Chưa gỡ được ảnh."));
  tx.objectStore("pages").delete(id);
 });
}
async function raster(file){
 if(!file||!file.size||file.size>maxBytes)throw Error("Chọn ảnh JPG, PNG hoặc WebP không quá 4 MB.");
 const b=new Uint8Array(await file.slice(0,12).arrayBuffer());
 const type=b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71&&b[4]===13&&b[5]===10&&b[6]===26&&b[7]===10?"image/png":
  b[0]===255&&b[1]===216&&b[2]===255?"image/jpeg":
  b[0]===82&&b[1]===73&&b[2]===70&&b[3]===70&&b[8]===87&&b[9]===69&&b[10]===66&&b[11]===80?"image/webp":"";
 if(!type)throw Error("Tệp này không phải ảnh JPG, PNG hoặc WebP.");
 const blob=new Blob([file],{type}),url=URL.createObjectURL(blob);
 try{
  const img=new Image();
  await new Promise((ok,fail)=>{img.onload=ok;img.onerror=()=>fail(Error("Không đọc được ảnh."));img.src=url;});
  if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth>6400||img.naturalHeight>6400||img.naturalWidth*img.naturalHeight>16000000)
   throw Error("Ảnh quá lớn. Anh cắt hoặc giảm kích thước rồi thử lại.");
 }finally{URL.revokeObjectURL(url)}
 return blob;
}

function el(tag,text,classes){
 const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(classes)n.className=classes;return n;
}
function field(title){
 const l=el("label",title,"classic-page-field");return l;
}
function attachField(parent,title,control){
 const label=field(title);control.setAttribute("aria-label",title);label.append(control);parent.append(label);
}
function note(parent,text){parent.append(el("p",text,"meta"))}
function btn(title,fn,style="soft"){
 const b=el("button",title,"btn "+style);b.type="button";b.addEventListener("click",fn);return b;
}
function displayEditor(parent){
 if(!parent||!document.body.classList.contains("admin-shell")||parent.querySelector("#classic-page-editor"))return;
 const box=el("details",undefined,"classic-page-box"),info=el("p",undefined,"meta");
 box.id="classic-page-editor";info.setAttribute("role","status");
 box.append(el("summary","Trang tài liệu minh họa"),info);
 note(box,"Chụp hoặc xuất riêng trang được phép sử dụng thành ảnh JPG, PNG hay WebP. Tối đa 2 trang mỗi bài, 4 MB mỗi ảnh. PDF gốc vẫn ở Thư viện.");
 const selector=el("select");
 for(const c of chapters){
  const g=el("optgroup");g.label="Chương "+c.roman+" · "+c.title;
  for(const n of numbers(c)){
   const opt=el("option","Bài "+n+" · "+(n===23?"Phân số bằng nhau và rút gọn":byNumber(n).title));opt.value=n;g.append(opt);
  }selector.append(g);
 }
 const file=el("input");file.type="file";file.accept="image/jpeg,image/png,image/webp";
 const source=el("input");source.maxLength=120;source.placeholder="Ví dụ: Phiếu ôn tập cô gửi";
 const page=el("input");page.type="number";page.min="1";page.max="9999";page.step="1";page.placeholder="Ví dụ: 12";
 const hint=el("input");hint.maxLength=200;hint.placeholder="Ví dụ: Nhìn cách hai phần được chia bằng nhau.";
 for(const [label,input] of [["Bài học nhận ảnh",selector],["Ảnh trang sách",file],["Tên sách hoặc tài liệu",source],["Số trang",page],["Gợi ý bé cần quan sát",hint]])attachField(box,label,input);
 const controls=el("div"), entries=el("div");box.append(controls,entries);
 let view=0;
 async function refresh(){
  const pageView=++view,rows=await list(Number(selector.value));
  if(pageView!==view||!box.isConnected)return;
  entries.replaceChildren(el("h4","Trang đã gắn · "+rows.length+"/2"));
  for(const row of rows){
   const line=el("div",undefined,"classic-page-entry");
   line.append(el("span",row.source+" · Trang "+row.page),btn("Gỡ trang "+row.page,async()=>{
    if(!window.confirm("Gỡ trang "+row.page+" khỏi bài? Tệp gốc trong Thư viện không bị xóa."))return;
    try{await remove(row.id);await refresh();info.textContent="Đã gỡ trang khỏi bài."}catch(e){info.textContent=e.message}
   }));
   entries.append(line);
  }
 }
 selector.addEventListener("change",()=>{info.textContent="";refresh().catch(e=>{info.textContent=e.message})});
 const save=btn("Gắn trang vào bài",async()=>{
  const lesson=Number(selector.value), title=source.value.trim(), num=Number(page.value), guide=hint.value.trim();
  if(!title||!Number.isInteger(num)||num<1||num>9999){info.textContent="Anh nhập tên tài liệu và số trang trước nhé.";return}
  save.disabled=true;info.textContent="Đang lưu ảnh…";
  try{
   const blob=await raster(file.files?.[0]);
   await add({id:crypto.randomUUID(),lesson,source:title,page:num,hint:guide,blob,timestamp:Date.now()});
   file.value="";page.value="";hint.value="";
   await refresh();info.textContent="Đã gắn vào Bài "+lesson+" trên trình duyệt này.";
  }catch(e){info.textContent=e.message}finally{save.disabled=false}
 },"primary");
 controls.append(save);
 note(box,"Học sinh thấy ảnh trong bài tương ứng khi mở trên cùng trình duyệt và thiết bị.");
 parent.append(box);refresh().catch(e=>info.textContent=e.message);
}
async function mountLesson(parent,lesson,anchor){
 let rows;
 try{rows=await list(lesson)}catch(_){return}
 if(!rows.length||!parent.isConnected||parent.querySelector(".guided-reading-pages"))return;
 const box=el("section",undefined,"guided-reading-pages");
 box.append(el("h3","Trang tài liệu minh họa"));
 for(const row of rows){
  const d=el("details");
  d.append(el("summary",row.source+" · Trang "+row.page));
  if(row.hint)note(d,"Bé thử quan sát: "+row.hint);
  let url="";
  const image=el("img");image.className="guided-page-image";image.alt="Trang "+row.page+" · "+row.source;image.decoding="async";
  const a=el("a","Mở ảnh cỡ đầy đủ");a.hidden=true;a.target="_blank";a.rel="noopener noreferrer";
  d.addEventListener("toggle",()=>{
   if(d.open&&!url){
    url=URL.createObjectURL(row.blob);image.src=url;a.href=url;a.hidden=false;
   }else if(!d.open&&url){URL.revokeObjectURL(url);url="";image.removeAttribute("src");a.removeAttribute("href");a.hidden=true}
  });
  const observer=new MutationObserver(()=>{
   if(d.isConnected)return;
   if(url)URL.revokeObjectURL(url);
   observer.disconnect();
  });
  observer.observe(document.getElementById("app"),{childList:true,subtree:true});
  d.append(image,a);box.append(d);
 }
 if(anchor?.parentNode===parent)parent.insertBefore(box,anchor);else parent.append(box);
}
if(window.AURA_CLASSIC_READY)window.AURA_CLASSIC_PAGE_ILLUSTRATIONS={displayEditor,mountLesson};
