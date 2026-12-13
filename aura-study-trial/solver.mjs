const textLimit=40000,maxRows=60;
const clean=s=>s.normalize("NFC").replace(/\s+/g," ").trim();
const uniq=a=>new Set(a).size===a.length;
const tableOrFigure=/(?:hình dưới|hình bên|hình vẽ|hình sau|biểu đồ|bảng sau|bảng dưới|đoạn văn (?:trên|dưới|sau)|nghe (?:đoạn|bài)|see the (?:figure|picture)|look at the (?:picture|table))/iu;
function parse(raw){
 const input=raw.normalize("NFC").replace(/\r\n?/g,"\n").trim();
 if(!input||input.length>textLimit)return{rows:[],issue:"Nhập đề dạng chữ, tối đa 40.000 ký tự."};
 // Preserve the printed label and reject skipped/duplicate numbers rather than compressing the key.
 const marks=[...input.matchAll(/^[ \t]*(?:Câu(?:[ \t]+số)?[ \t]+(\d{1,3})(?:[ \t]*[.):–-][ \t]*|[ \t]+)|(\d{1,3})[.)][ \t]+)/gimu)];
 if(!marks.length||marks.length>maxRows)return{rows:[],issue:"Cần đề đánh số từ Câu 1, tối đa 60 câu."};
 const leading=input.slice(0,marks[0].index).trim();
 let issue=leading?"Còn chữ trước Câu 1. Bỏ phần đầu đề để kiểm tra đúng số câu.":"";
 const answerKeyHeading=/(?:^|\n)[ \t]*(?:bảng đáp án|đáp án(?:[ \t]+tham khảo)?|hướng dẫn chấm|lời giải)[ \t]*[.:]?[ \t]*(?=\n|$)/iu;
 if(!issue&&answerKeyHeading.test(input))issue="Có phần đáp án hoặc hướng dẫn chấm lẫn trong đề. Tách phần đó khỏi văn bản câu hỏi trước khi giao.";
 if(!issue&&input.includes("\uFFFD"))issue="Có ký tự PDF đọc lỗi. Sửa phần chữ trước khi giao.";
 const rows=marks.map((mark,i)=>{
  const number=Number(mark[1]??mark[2]);
  if(number!==i+1&&!issue)issue="Số câu phải liên tục từ 1, không trùng hoặc bị thiếu.";
  const tail=i+1<marks.length?marks[i+1].index:input.length;
  const rawBlock=input.slice(mark.index+mark[0].length,tail).trim()
   .replace(/(?:\n|^)[ \t]*(?:-+\s*)?HẾT(?:\s*-+)?[ \t]*$/iu,"");
  const choices=[...rawBlock.matchAll(/(^[ \t]*|[ \t])([A-D])[.):]([ \t]*)/gm)]
   .filter(m=>m[3]||m.index===0||rawBlock[m.index-1]==="\n");
  const prompt=clean(rawBlock.slice(0,choices[0]?.index??rawBlock.length));
  const options=choices.map((m,j)=>clean(rawBlock.slice(m.index+m[0].length,choices[j+1]?.index??rawBlock.length)));
  const ok=!!prompt&&["ABC","ABCD"].includes(choices.map(m=>m[2]).join(""))&&options.every(Boolean)&&uniq(options);
  if(!ok&&!issue)issue="Có câu thiếu lựa chọn, lựa chọn không theo thứ tự, hoặc bị trùng.";
  return {number,prompt,options,ok};
 });
 return {rows,issue};
}
const abs=n=>n<0n?-n:n;
function gcd(a,b){
 a=abs(a);b=abs(b);
 while(b)[a,b]=[b,a%b];
 return a;
}
function fraction(n,d=1n){
 if(!d||abs(n)>10n**45n||abs(d)>10n**45n)throw Error("invalid rational");
 const k=gcd(n,d);return d<0n?[-n/k,-d/k]:[n/k,d/k];
}
const display=([n,d])=>d===1n?String(n):n+"/"+d;
function exact(value,steps){
 if(!value.trim()||value.length>110)throw Error("unsupported");
 // A compact a/b is one literal; ":" and "÷" are operators (never fraction bars).
 const numeric=value.replace(/[−–]/g,"-").replace(/[×·]/g,"*")
  .replace(/(?<=[0-9)\s])x(?=[\s(0-9])/g,"*").trim();
 const tokens=numeric.match(/\d+\/\d+|\d+(?:[,.]\d+)?|[()+*/%:÷-]|\s+/g)??[];
 if(tokens.join("")!==numeric||/\d\/\d+\//.test(numeric))throw Error("unsupported");
 const t=tokens.filter(s=>s.trim()).map(s=>s===":"||s==="÷"?"/":s),join=(a,b,op)=>{
  const result=op==="+"?fraction(a[0]*b[1]+b[0]*a[1],a[1]*b[1])
   :op==="-"?fraction(a[0]*b[1]-b[0]*a[1],a[1]*b[1])
   :op==="*"?fraction(a[0]*b[0],a[1]*b[1]):fraction(a[0]*b[1],a[1]*b[0]);
  const f=v=>display(v).startsWith("-")?"("+display(v)+")":display(v);
  steps?.push(f(a)+" "+({"+":"+","-":"−","*":"×","/":":"}[op])+" "+f(b)+" = "+display(result)+".");
  return result;
 };
 if(t.length>55)throw Error("too long");
 let i=0;
 function factor(){
  const token=t[i++];let r;
  if(token==="("){r=sum();if(t[i++]!==")")throw Error("mismatched");}
  else if(token==="-"||token==="+"){
   if(t[i]==="-"||t[i]==="+")throw Error("unsupported");
   r=factor();if(token==="-")r=[-r[0],r[1]];
  }else{
   if(/^\d{1,9}\/\d{1,9}$/.test(token??"")){
    const [a,b]=token.split("/");r=fraction(BigInt(a),BigInt(b));
   }else{
    if(!token||!/^\d{1,9}(?:[,.]\d{1,7})?$/.test(token)||/^\d{1,3}\.\d{3}$/.test(token))throw Error("unsupported");
    const [a,b=""]=token.split(/[,.]/);r=fraction(BigInt(a+b),10n**BigInt(b.length));
   }
  }
  if(t[i]==="%"){i++;const next=fraction(r[0],r[1]*100n);steps?.push(display(r)+"% = ("+display(r)+") : 100 = "+display(next)+".");return next;}
  return r;
 }
 function product(){let a=factor();while(t[i]==="*"||t[i]==="/"){const op=t[i++];a=join(a,factor(),op);}return a;}
 function sum(){let a=product();while(t[i]==="+"||t[i]==="-"){const op=t[i++];a=join(a,product(),op);}return a;}
 const r=sum();if(i!==t.length)throw Error("unsupported");return r;
}
const labelQ=/[?]\s*$/;
function findX(question){
 const m=question.match(/^Tìm\s+x(?:\s+biết)?\s*:?\s*x\s*([+−–-])\s*([+−-]?\d{1,6}(?:\/\d{1,6}|[,.]\d{1,6})?)\s*=\s*([+−-]?\d{1,6}(?:\/\d{1,6}|[,.]\d{1,6})?)$/iu);
 if(!m)return null;
 const [,op,a,b]=m;
 const value=exact("(" + b + ")" + (op==="+"?"-":"+") + "(" + a + ")");
 const answer=value[1]===1n?String(value[0]):value[0]+"/"+value[1];
 const inverse=op==="+"?"−":"+";
 return {value,reason:"Dùng phép tính ngược để tìm x.",steps:["Thực hiện cùng phép "+(op==="+"?"trừ":"cộng")+" ("+a+") ở hai vế.","x = "+b+" "+inverse+" ("+a+") = "+answer+"."]};
}
function mathAnswer(prompt){
 const question=prompt.replace(labelQ,"").trim();
 const x=findX(question);
 if(x)return x;
 const named=question.match(/^(ƯCLN|UCLN|BCNN)\s*(?:\(\s*(\d{1,6})\s*[,;]\s*(\d{1,6})\s*\)|của\s+(\d{1,6})\s+và\s+(\d{1,6}))(?:\s+là)?\s*[.:]?$/iu);
 if(named){
  const a=BigInt(named[2]??named[4]),b=BigInt(named[3]??named[5]);
  if(!a||!b)return null;
  const g=gcd(a,b),lcm=/^BCNN$/iu.test(named[1]);
  return {value:fraction(lcm?a/g*b:g),reason:lcm?"ƯCLN("+a+", "+b+") = "+g+". Lấy "+a+" chia "+g+" rồi nhân "+b+" để được BCNN.":"Theo thuật toán chia có dư, ước chung lớn nhất của "+a+" và "+b+" là "+g+"."};
 }
 const expr=question.match(/^(?:Tính(?:\s+giá\s+trị(?:\s+của)?\s+biểu\s+thức)?\s*:?\s*|Giá\s+trị\s+của\s+biểu\s+thức\s+)(.+?)(?:\s+là)?[\s.=]*$/iu);
 if(!expr||!/[+*/×÷:x−–%-]/.test(expr[1]))return null;
 const steps=[],r=exact(expr[1],steps),answer=display(r);
 const addParts=expr[1].match(/^(\d{1,6})\/(\d{1,6})\s*([+-])\s*(\d{1,6})\/(\d{1,6})$/);
 if(addParts){
  const [,a,b,op,c,d]=addParts,m=BigInt(b)/gcd(BigInt(b),BigInt(d))*BigInt(d);
  const x=BigInt(a)*m/BigInt(b),y=BigInt(c)*m/BigInt(d);
  return {value:r,reason:"Quy đồng mẫu số "+m+".",steps:[a+"/"+b+" = "+x+"/"+m+"; "+c+"/"+d+" = "+y+"/"+m+".",
   "Giữ mẫu số "+m+", tính tử số: ("+x+" "+op+" "+y+")/"+m+".","Rút gọn, được "+answer+"."]};
 }
 return {value:r,reason:"Tính trong ngoặc trước, rồi nhân/chia trước cộng/trừ. Kết quả là "+answer+".",steps:steps.length<=12?steps:[]};
}

function uploadedOptions(row){
 // Four options and three options are supported, but only compare literal answer values.
 if(!row.options.every(s=>/^[+\u2212-]?(?:\d{1,9}\/\d{1,9}|\d{1,9}(?:[,.]\d{1,7})?)%?$/u.test(s)))return null;
 return row.options.map(exact);
}
function askBank(prompt,options,byPrompt){
 const matched=new Map();
 for(const q of byPrompt.get(prompt)??[]){
  if(!Array.isArray(q.options)||q.options.length!==options.length||
   !q.options.every(v=>typeof v==="string")||!Number.isInteger(q.answer)||
   typeof q.options[q.answer]!=="string")continue;
  const sorted=q.options.map(clean);
  if(!uniq(sorted)||!options.every(v=>sorted.includes(v)))continue;
  const pos=options.indexOf(sorted[q.answer]);
  if(pos<0)continue;
  matched.set(pos,typeof q.note==="string"?q.note:"");
 }
 if(matched.size>1)return{answer:null,reason:"Ngân hàng có đáp án mâu thuẫn. Cần kiểm tra."};
 if(matched.size!==1)return null;
 const [[answer,note]]=matched;
 return {answer,reason:"Khớp nguyên câu và lựa chọn trong ngân hàng AURA."+ (note?" "+note:"")};
}
export function suggestGrade6(text,{subject="",pool=[]}={}){
 if(typeof text!=="string")return{rows:[],complete:false,issue:"Đề phải ở dạng chữ."};
 if(text.length>textLimit)return{rows:[],complete:false,issue:"Đề dài hơn 40.000 ký tự."};
 const parsed=parse(text),byPrompt=new Map();
 if(Array.isArray(pool)){
  for(const q of pool.slice(0,10000)){
   if(typeof q?.prompt!=="string")continue;
   const p=clean(q.prompt),a=byPrompt.get(p)??[];
   a.push(q);byPrompt.set(p,a);
  }
 }
 const rows=parsed.rows.map(({number,prompt,options,ok})=>{
  const row={number,prompt,options,answer:null,reason:"Chưa có căn cứ đủ chắc để đề xuất đáp án."};
  if(!ok){row.reason="Câu hoặc lựa chọn bị thiếu, trùng hoặc sai thứ tự.";return row;}
  if(tableOrFigure.test(prompt)){row.reason="Cần đối chiếu hình, bảng hoặc ngữ liệu chưa có.";return row;}
  const bank=askBank(prompt,options,byPrompt);
  if(bank)return {...row,...bank};
  if(subject!=="toan")return row;
  try{
   const solved=mathAnswer(prompt),values=solved?uploadedOptions(row):null;
   if(!values)return row;
   const same=values.map(([n,d],i)=>n===solved.value[0]&&d===solved.value[1]?i:-1).filter(i=>i>=0);
   if(same.length===1)return {...row,answer:same[0],reason:solved.reason,steps:solved.steps??[]};
   row.reason=same.length?"Có hơn một lựa chọn cùng giá trị. Cần kiểm tra.":"Không có lựa chọn khớp với kết quả tính. Cần kiểm tra.";
  }catch{row.reason="Biểu thức hoặc lựa chọn không thuộc dạng tính được an toàn.";}
  return row;
 });
 const complete=!!rows.length&&!parsed.issue;
 return {rows,complete,issue:parsed.issue};
}
