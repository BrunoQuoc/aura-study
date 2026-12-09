/* Local PDF.js 6.5.438 (Mozilla; Apache-2.0). No PDF bytes are sent over the network. */
let decoder;
function load(){
 return decoder??=import("./vendor/pdfjs-6.5.438/pdf.min.mjs").then(lib=>{
  if(lib.version!=="6.5.438")throw Error("Không đúng phiên bản bộ đọc PDF.");
  lib.GlobalWorkerOptions.workerSrc=new URL("./vendor/pdfjs-6.5.438/pdf.worker.min.mjs",import.meta.url).href;
  return lib;
 }).catch(()=>{
  decoder=null;
  throw Error("Chưa tải được bộ đọc PDF. Anh có thể dán phần chữ của đề vào ô bên dưới.");
 });
}
function pageLines(items){
 const lines=[];
 let line="",rowY=null,lastEnd=null;
 function push(){if(line.trim())lines.push(line.trim());line="";rowY=null;lastEnd=null;}
 for(const item of items){
  if(typeof item.str!=="string")continue;
  const t=item.transform??[],y=t[5],x=t[4];
  if(line&&Number.isFinite(y)&&rowY!==null&&Math.abs(y-rowY)>3)push();
  if(line&&Number.isFinite(x)&&lastEnd!==null&&x-lastEnd>1&&!line.endsWith(" ")&&!item.str.startsWith(" "))line+=" ";
  if(Number.isFinite(y))rowY=y;
  if(Number.isFinite(x)&&Number.isFinite(item.width))lastEnd=x+item.width;
  line+=item.str;
  if(item.hasEOL)push();
 }
 push();return lines.join("\n");
}
export async function readExamPdf(file){
 if(!file||file.size<5||file.size>15*1024*1024||await file.slice(0,5).text()!=="%PDF-")
  throw Error("Chọn tệp PDF hợp lệ, tối đa 15 MiB.");
 const pdfjs=await load(),data=new Uint8Array(await file.arrayBuffer());
 const task=pdfjs.getDocument({data,isEvalSupported:false,enableXfa:false,useWasm:false,useWorkerFetch:false,
  disableFontFace:true,disableAutoFetch:true,disableRange:true,disableStream:true,stopAtErrors:true});
 let timer;
 try{
  const read=async()=>{
   const doc=await task.promise;
   if(doc.numPages>30)throw Error("PDF dài hơn 30 trang. Anh dán phần câu hỏi cần giải để kiểm tra từng phần.");
   let text="",missingPages=0;
   for(let i=1;i<=doc.numPages;i++){
    const page=await doc.getPage(i);const section=pageLines((await page.getTextContent()).items);page.cleanup();
    if(!section.trim())missingPages++;
    text+=(text?"\n":"")+section;
    if(text.length>40000)throw Error("Văn bản vượt 40.000 ký tự. Anh dán phần câu hỏi cần xử lý.");
   }
   if(!text.trim()||missingPages)throw Error("PDF có trang không đọc được chữ (có thể là bản scan). Anh dán phần chữ đã nhận dạng; AURA không đoán từ ảnh.");
   return text;
  };
  return await Promise.race([read(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("Đọc PDF quá lâu. Anh thử dán phần chữ của đề.")),22000);})]);
 }finally{clearTimeout(timer);await task.destroy().catch(()=>{});}
}
