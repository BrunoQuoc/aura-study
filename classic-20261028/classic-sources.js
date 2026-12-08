const catalog=[
 {id:"m6-kntt-1",title:"Toán 6 · Tập 1",url:"https://taphuan.nxbgd.vn/tap-huan/doc-sach/sgk-toan-6-tap-mot.4699854777"},
 {id:"m6-kntt-2",title:"Toán 6 · Tập 2",url:"https://taphuan.nxbgd.vn/tap-huan/doc-sach/sgk-toan-6-tap-hai.4699864675"},
];
const publisher="https://www.nxbgd.vn/bai-viet/gioi-thieu-sach-giao-khoa-lop-6-bo-sach-ket-noi-tri-thuc-voi-cuoc-song";
const templates={
 lesson:"Mục tiêu bài học\n\nKiến thức cần nhớ\n\nVí dụ có giải thích\n\nBài luyện tự biên soạn",
 teaching:"Mục tiêu\n\nKhởi động\n\nHướng dẫn từng bước\n\nLuyện tập\n\nCủng cố",
 exam:"Ma trận nội dung\n\nCâu hỏi và hình minh họa\n\nĐáp án và thang điểm (giữ riêng)\n\nKiểm tra nguồn, hình và đáp án",
};
const types={lesson:"Bài học",teaching:"Bài dạy",exam:"Đề kiểm tra"};
if(window.AURA_CLASSIC_READY&&typeof window.home==="function")boot();
function boot(){
 const isAdmin=document.body.classList.contains("admin-shell");
 const app=document.getElementById("app");
 const make=(tag,text,cls)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node};
 const action=(text,fn)=>{
  const node=make("button",text,"btn soft");node.type="button";
  node.addEventListener("click",async()=>{
   node.disabled=true;
   const info=node.closest("section")?.querySelector("[role=status]");
   try{await fn()}catch(e){if(info)info.textContent=e.message||"Không thực hiện được."}
   finally{node.disabled=false}
  });return node;
 };
 function field(node,name){node.setAttribute("aria-label",name);return node}
 function link(name,url){
  const node=make("a",name);node.href=url;node.target="_blank";node.rel="noopener noreferrer";return node;
 }
 let pending;
 function db(){
  return pending??=new Promise((resolve,reject)=>{
   const r=indexedDB.open("aura-study-classic-20261028-sources-v1",1);
   r.onupgradeneeded=()=>{r.result.createObjectStore("sources",{keyPath:"id"});r.result.createObjectStore("drafts",{keyPath:"id"})};
   r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(Error("Không mở được kho cục bộ."));
  }).catch(e=>{pending=null;throw e});
 }
 async function read(store){
  const database=await db();
  return new Promise((resolve,reject)=>{
   const r=database.transaction(store).objectStore(store).getAll();
   r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
  });
 }
 async function save(store,row,replace=false){
  const database=await db();
  return new Promise((resolve,reject)=>{
   const tx=database.transaction(store,"readwrite");
   const list=tx.objectStore(store);
   if(replace)list.put(row);else list.add(row);
   tx.oncomplete=()=>resolve();
   tx.onabort=()=>reject(Error(tx.error?.name==="ConstraintError"?"Tài liệu này đã có trong kho.":"Không lưu được dữ liệu."));
  });
 }
 function shelf(panel){
  panel.append(make("h3","SGK lớp 6 · Kết nối tri thức"),make("p","Danh mục nguồn NXB đã đăng ký. Nếu trang đọc không mở, xem trang giới thiệu chính thức phía dưới.","meta"));
  for(const s of catalog){const row=make("p");row.append(link(s.title+" · NXB Giáo dục Việt Nam",s.url));panel.append(row)}
  panel.append(link("Trang giới thiệu chính thức của NXB",publisher));
 }
 async function show(notice=""){
  const panel=make("section",null,"card");const info=make("p",notice,"meta");info.setAttribute("role","status");
  panel.append(make("h2",isAdmin?"Kho dữ liệu & Soạn học liệu":"SGK lớp 6 và Học liệu"),action("Về trang chủ",()=>window.home()),info);
  shelf(panel);app.replaceChildren(panel);
  if(isAdmin)await inbox(panel,info);else{
   const rows=(await read("drafts")).filter(r=>r.state==="PUBLISHED"&&r.kind!=="exam");
   panel.append(make("h3","Học liệu đã xuất bản trên máy này"));
   if(!rows.length)panel.append(make("p","Chưa có bài nào được xuất bản.","meta"));
   for(const row of rows){const details=make("details");const body=make("p",row.body);body.style.whiteSpace="pre-wrap";details.append(make("summary",row.title),make("p","Nguồn tham chiếu: "+row.sourceTitle,"meta"),body);panel.append(details)}
  }
 }
 async function inbox(panel,info){
  panel.append(make("h3","1. Nhận tài liệu"),make("p","Tệp PDF tối đa 15 MB, lưu riêng trên trình duyệt này. Chưa đọc chữ hoặc hình để tự soạn bài.","meta"));
  const file=field(make("input"),"Tệp PDF đầu vào");file.type="file";file.accept=".pdf,application/pdf";
  const title=field(make("input"),"Tên tài liệu");title.placeholder="Tên tài liệu (không bắt buộc)";title.maxLength=120;
  panel.append(file,title,action("Lưu PDF vào kho",async()=>{
   const f=file.files?.[0];if(!f||f.size===0||f.size>15*1024*1024)throw Error("Chọn tệp PDF dưới 15 MB.");
   if(await f.slice(0,5).text()!=="%PDF-")throw Error("Tệp không có định dạng PDF hợp lệ.");
   const raw=await crypto.subtle.digest("SHA-256",await f.arrayBuffer());
   const hash=Array.from(new Uint8Array(raw),x=>x.toString(16).padStart(2,"0")).join("");
   await save("sources",{id:"pdf-"+hash,title:title.value.trim()||f.name,bytes:f.size,pdf:f});
   await show("Đã lưu PDF; chưa đưa cho học sinh.");
  }));
  const localSources=await read("sources");
  for(const entry of localSources){
   const row=make("p",entry.title+" · ");
   row.append(action("Tải lại PDF gốc",()=>{
    const url=URL.createObjectURL(entry.pdf);const a=make("a");a.href=url;a.download=entry.pdf.name||"tai-lieu.pdf";a.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
   }));panel.append(row);
  }
  const sources=catalog.concat(localSources);
  const source=field(make("select"),"Nguồn soạn bài");
  for(const s of sources){const entry=make("option",s.title);entry.value=s.id;source.append(entry)}
  const type=field(make("select"),"Loại học liệu");
  for(const [id,label] of Object.entries(types)){const entry=make("option",label);entry.value=id;type.append(entry)}
  const name=field(make("input"),"Tên bản nháp");name.placeholder="Ví dụ: Rút gọn phân số";name.maxLength=120;
  panel.append(make("h3","2. Tạo bản nháp từ nguồn"),source,type,name,action("Tạo khung bản nháp",async()=>{
   const s=sources.find(x=>x.id===source.value);
   if(!s||name.value.trim().length<2)throw Error("Nhập tên bản nháp.");
   await save("drafts",{id:crypto.randomUUID(),sourceId:s.id,sourceTitle:s.title,kind:type.value,title:name.value.trim(),body:templates[type.value],state:"DRAFT"});
   await show("Đã tạo khung có nguồn tham chiếu, chưa sinh nội dung tự động.");
  }));
  panel.append(make("h3","3. Soạn và phát hành"));
  for(const row of await read("drafts")){
   const detail=make("details");const summary=make("summary",types[row.kind]+" · "+row.title+(row.state==="PUBLISHED"?" · Đã xuất bản":" · Bản nháp"));
   const body=field(make("textarea"),"Nội dung "+row.title);body.rows=7;body.maxLength=12000;body.style.width="100%";body.value=row.body;
   detail.append(summary,make("p","Nguồn: "+row.sourceTitle,"meta"),body);
   if(row.state==="PUBLISHED"){
    body.readOnly=true;
    detail.append(action("Thu hồi về bản nháp",async()=>{
     await save("drafts",{...row,state:"DRAFT"},true);await show("Đã gỡ bài khỏi Student.");
    }));
    panel.append(detail);continue;
   }
   detail.append(action("Lưu bản nháp",async()=>{await save("drafts",{...row,body:body.value},true);await show("Đã lưu bản nháp.");}));
   if(row.kind!=="exam")detail.append(action("Xuất bản cho Student",async()=>{
    if(body.value.trim().length<30||body.value.trim()===templates[row.kind])throw Error("Cần soạn nội dung trước khi xuất bản.");
    await save("drafts",{...row,body:body.value.trim(),state:"PUBLISHED"},true);await show("Đã xuất bản trên trình duyệt này.");
   }));
   else detail.append(make("p","Đề kiểm tra giữ ở bản nháp. Chưa mở kiểm định câu hỏi, đáp án và xuất bản.","meta"));
   panel.append(detail);
  }
 }
 function mount(){
  if(app.querySelector("#classic-source-entry"))return;
  const box=make("section",null,"card");box.id="classic-source-entry";
  const info=make("p","","meta");info.setAttribute("role","status");
  box.append(action(isAdmin?"Kho dữ liệu & Soạn học liệu":"Mở SGK lớp 6",()=>show()),info);app.append(box);
 }
 const base=window.home;
 window.home=function(...args){const result=base.apply(this,args);mount();return result};
 mount();
}
