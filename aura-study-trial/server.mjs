import {createServer} from 'node:http';
import {readFileSync,writeFileSync,renameSync,mkdirSync,rmSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes,randomInt,scryptSync,timingSafeEqual} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {suggestGrade6} from './solver.mjs';
const root=dirname(fileURLToPath(import.meta.url)), run=promisify(execFile);
const dir=resolve(process.env.AURA_DATA||join(root,'.private'));mkdirSync(dir,{recursive:true,mode:0o700});
const file=join(dir,'state.json'), token=()=>randomBytes(24).toString('hex'), id=()=>randomBytes(8).toString('hex');
const chapter=JSON.parse(readFileSync(join(root,'chapter.json')));
const data=(()=>{try{return JSON.parse(readFileSync(file));}catch(e){if(e.code!=='ENOENT')throw e;return {students:{},sessions:{},docs:{},tasks:{},attempts:{},resume:{},admin:null};}})();
const save=()=>{writeFileSync(file+'.tmp',JSON.stringify(data),{mode:0o600});renameSync(file+'.tmp',file);};
const hash=(p,salt=randomBytes(16).toString('hex'))=>salt+':'+scryptSync(p,salt,32).toString('hex');
const match=(p,h)=>h&&typeof p==='string'&&p.length<128&&timingSafeEqual(Buffer.from(h),Buffer.from(hash(p,h.split(':')[0])));
if(!data.admin){const p=process.env.AURA_ADMIN_PASSWORD||token().slice(0,20);if(p.length<12)throw Error('Admin password needs at least 12 characters');data.admin=hash(p);save();if(!process.env.AURA_ADMIN_PASSWORD)console.log('Mật khẩu Quản trị bản thử: '+p);}
const demo=[
 {type:'mcq',num:1,prompt:'7 + 3 × 4 bằng bao nhiêu?',options:['40','19','28'],key:1,points:2,why:'Nhân 3 × 4 = 12, rồi cộng 7.'},
 {type:'short',num:2,prompt:'Viết kết quả 1/2 + 1/3 dưới dạng phân số.',key:'5/6',points:2,why:'Quy đồng: 3/6 + 2/6 = 5/6.'},
 {type:'essay',num:3,prompt:'Vì sao trong 7 + 3 × 4 ta làm phép nhân trước?',points:3,why:'Khi không có ngoặc, nhân chia thực hiện trước cộng trừ.'},
 {type:'photo',num:4,prompt:'Tính 16 − 2 × (3 + 4) và trình bày từng bước trên giấy.',points:3,why:'Ngoặc bằng 7, tích bằng 14, hiệu bằng 2.'}
];
const LIMIT=7*1024*1024, sessionAge=30*864e5, attempts=new Map();
const err=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const str=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
const owns=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
const now=()=>Date.now();
function session(req){const m=(req.headers.cookie||'').match(/(?:^|; )aura_trial=([a-f0-9]{48})(?:;|$)/);return m&&owns(data.sessions,m[1])?[m[1],data.sessions[m[1]]]:[];}
function getPrincipal(req){const [,s]=session(req);if(!s||s.expires<now()||s.role==='student'&&!owns(data.students,s.id))return null;return {role:s.role,id:s.id,name:s.role==='admin'?'Quản trị':data.students[s.id].name};}
function cookie(t){return 'aura_trial='+t+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+(t?2592000:0)+(process.env.AURA_SECURE==='1'?'; Secure':'');}
function profile(x){return {id:x.id,name:x.name,code:x.code,resume:data.resume[x.id]||null};}
function send(res,obj,status=200){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(obj));}
async function body(req){let n=0;const chunks=[];for await(const chunk of req){n+=chunk.length;if(n>LIMIT)err('Tệp quá lớn cho bản thử.',413);chunks.push(chunk);}try{const o=JSON.parse(Buffer.concat(chunks));if(!o||Array.isArray(o)||typeof o!=='object')throw 0;return o;}catch{err('Dữ liệu gửi không hợp lệ.');}}
function role(p,r){if(!p||p.role!==r)err('Không có quyền thực hiện.',403);}
function day(v){if(!v)return '';if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)err('Ngày không hợp lệ.');return v;}
function base64(v,max){if(typeof v!=='string'||v.length>Math.ceil(max*4/3)+8||!/^[A-Za-z0-9+/]+={0,2}$/.test(v))err('Tệp không hợp lệ hoặc quá lớn.');return Buffer.from(v,'base64');}
function numKey(v){const s=String(v??'').trim().replaceAll(',', '.');if(!/^[+-]?\d{1,10}(?:\.\d{1,8}|\/[+-]?\d{1,8})?$/.test(s))return null;if(s.includes('/')){const [a,b]=s.split('/').map(BigInt);return b?[a,b]:null;}const d=s.includes('.')?10**s.split('.')[1].length:1;return [BigInt(s.replace('.','')),BigInt(d)];}
function validateQs(qs,final){if(!Array.isArray(qs)||!qs.length||qs.length>60)err('Đề cần từ 1 đến 60 câu.');
 const out=qs.map((q,i)=>{if(!q||!['mcq','short','essay','photo'].includes(q.type))err('Câu '+(i+1)+' không có dạng hợp lệ.');const num=Number(q.num),points=Number(q.points),prompt=str(q.prompt,2500),why=str(q.why,3000);
 if(!Number.isInteger(num)||num<1||num>999||!prompt||!Number.isFinite(points)||points<=0||points>10)err('Kiểm tra nội dung và số điểm câu '+(i+1)+'.');
 const options=q.type==='mcq'&&Array.isArray(q.options)?q.options.map(x=>str(x,600)):[];let key=null;
 if(q.type==='mcq'){
 if(options.length<3||options.length>4||options.some(x=>!x)||new Set(options.map(x=>x.toLowerCase())).size!==options.length)err('Câu '+num+' cần 3–4 lựa chọn khác nhau.');
 if(q.key!==null&&q.key!==''&&q.key!==undefined&&Number.isInteger(Number(q.key))&&Number(q.key)>=0&&Number(q.key)<options.length)key=Number(q.key);
 }else if(q.type==='short'){key=str(q.key,100)||null;if(key&&!numKey(key))err('Câu '+num+' cần đáp án dạng số hoặc phân số.');}
 if(final&&['mcq','short'].includes(q.type)&&key===null)err('Câu '+num+' chưa có đáp án để chấm.');
 return {type:q.type,num,prompt,options,key,points,why};});
 if(out.some((q,i)=>q.num!==i+1))err('Số câu phải liên tục, bắt đầu từ 1.');
 if(final&&Math.abs(out.reduce((s,q)=>s+q.points,0)-10)>0.00001)err('Tổng điểm phải bằng 10.');return out;
}
function task(p,k){if(!owns(data.tasks,k))err('Không tìm thấy bài.',404);const t=data.tasks[k];if(p.role!=='admin'&&t.student!==p.id)err('Không tìm thấy bài.',404);return t;}
function at(t){return data.attempts[t.id]||null;}
function score(t,a){return Math.round(t.questions.reduce((s,_,i)=>s+(a.marks[i]??0),0)*100)/100;}
function finish(t,a){
 if(a.state!=='open')return;
 t.questions.forEach((q,i)=>{const v=a.answers[i];if(q.type==='mcq')a.marks[i]=Number.isInteger(v)&&v===q.key?q.points:0;
 else if(q.type==='short'){const x=numKey(v),y=numKey(q.key);a.marks[i]=x&&y&&BigInt(x[0])*BigInt(y[1])===BigInt(y[0])*BigInt(x[1])?q.points:0;}
 else if(!v)a.marks[i]=0;});a.state=t.questions.every((_,i)=>Object.hasOwn(a.marks,i))?'graded':'pending';a.submitted=now();}
function expire(t,a){if(a?.state==='open'&&now()>=a.deadline){finish(t,a);save();}}
setInterval(()=>{for(const t of Object.values(data.tasks))expire(t,at(t));},1000).unref();
function answer(p,t,a){expire(t,a);const safe={id:t.id,title:t.title,kind:t.kind,minutes:t.minutes,on:t.on,due:t.due};if(t.kind!=='exam')return {...safe,body:t.body,done:t.done===true};
 const admin=p.role==='admin';const reveal=a?.state==='graded'||admin&&['pending','graded'].includes(a?.state);
 return {...safe,now:now(),state:a?.state||'new',deadline:a?.deadline??null,questions:a||admin?t.questions.map((q,i)=>({num:q.num,prompt:q.prompt,type:q.type,options:q.options,points:q.points,...(reveal?{key:q.key,why:q.why,mark:a?.marks[i],note:a?.notes[i]}:{})})):[],answers:(admin&&a?.state==='open')?{}:Object.fromEntries(Object.entries(a?.answers||{}).map(([i,v])=>[i,typeof v==='object'&&v?.image?{image:true,mime:v.mime}:v])),score:a?.state==='graded'?score(t,a):null};
}
const chapterForBrowser=chapter.map(l=>({...l,qs:l.qs.map(({prompt,options})=>({prompt,options}))}));
async function pdf(b){
 const buf=base64(b,4*1024*1024);if(buf.subarray(0,5).toString()!=='%PDF-')err('Chỉ hỗ trợ PDF có chữ trong bản thử.');
 const tmp=mkdtempSync(join(tmpdir(),'aura-pdf-'));try{const f=join(tmp,'in.pdf');writeFileSync(f,buf,{mode:0o600});
 const {stdout:info}=await run('pdfinfo',[f],{timeout:3500,maxBuffer:30000});const pages=Number(info.match(/^Pages:\s+(\d+)/m)?.[1]);if(!pages||pages>12)err('PDF bản thử tối đa 12 trang.');
 const {stdout}=await run('pdftotext',['-layout','-enc','UTF-8',f,'-'],{timeout:6000,maxBuffer:200000});
 if(str(stdout,60000).length<12)err('Không đọc được chữ; có thể là bản scan.');return stdout.replaceAll('\f','\n');
 }catch(e){if(e.status)throw e;err(e.code==='ENOENT'?'Máy chủ chưa có công cụ đọc PDF; anh có thể dán văn bản.':'Không đọc được PDF này.');}finally{rmSync(tmp,{force:true,recursive:true});}
}
function parseExam(raw,keys){
 const p=suggestGrade6(raw,{subject:'toan',pool:chapter.flatMap(x=>x.qs.map(q=>({...q,answer:q.key,note:q.why})))});
 if(!p.rows.length||p.issue)err(p.issue||'Có câu, hình hoặc lựa chọn chưa tách được. Rà đề trước khi nhập lại.');
 if(p.rows.some(q=>q.reason?.startsWith('Cần đối chiếu hình')))err('Đề có câu phụ thuộc hình, bảng hoặc ngữ liệu. Bản thử chưa nhập được dạng này từ PDF.');
 const map=new Map();
 if(keys.trim()){
 const normalized=keys.trim().toUpperCase();const fixed=normalized.replace(/CÂU\s+/gu,'');const matches=[...fixed.matchAll(/(?:^|[\s,;])([1-9]\d{0,2})\s*[.):-]?\s*([A-D])(?=$|[\s,;])/g)];
 if(!matches.length)err('Không nhận ra đáp án. Dùng dạng 1 A, 2 B.');
 for(const [,n,k] of matches){const row=p.rows.find(q=>q.number===+n),val=k.charCodeAt()-65;if(!row||val>=row.options.length||map.has(+n))err('Đáp án gốc bị trùng hoặc lệch ở câu '+n+'.');map.set(+n,val);}
 }
 const base=Math.floor(1000/p.rows.length);
 return p.rows.map((q,i)=>({type:'mcq',num:q.number,prompt:q.prompt,options:q.options,points:(i===p.rows.length-1?1000-base*i:base)/100,key:map.has(q.number)?map.get(q.number):keys.trim()?null:(q.answer??null),why:map.has(q.number)&&q.answer!==map.get(q.number)?'':[q.reason,...(q.steps||[])].filter(Boolean).join(' ')}));
}
const staticFiles={'/':['index.html','text/html'],'/app.js':['app.js','text/javascript'],'/style.css':['style.css','text/css']};
const server=createServer(async(req,res)=>{
 try{
 const u=new URL(req.url,'http://aura.local'),path=u.pathname,method=req.method;
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob:; connect-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'");
 if(method==='GET'&&owns(staticFiles,path)){const [name,type]=staticFiles[path];res.writeHead(200,{'Content-Type':type+'; charset=utf-8'});return res.end(readFileSync(join(root,'public',name)));}
 const parts=path.split('/').slice(2),[section,key,action]=parts;
 if(!path.startsWith('/api/'))err('Không tìm thấy.',404);
 if(method==='POST'&&(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin'||req.headers.origin&&new URL(req.headers.origin).host!==(process.env.AURA_ORIGIN_HOST||req.headers.host)))err('Yêu cầu ngoài trang không hợp lệ.',403);
 if(method!=='GET'&&method!=='POST')err('Không hỗ trợ thao tác này.',405);
 const b=method==='POST'?await body(req):{}, p=getPrincipal(req);
 if(section==='login'&&method==='POST'){
 const user=str(b.user,60).toUpperCase(),pass=b.pass;
 const ip=req.socket.remoteAddress||'local';const past=(attempts.get(ip)||[]).filter(t=>now()-t<300000);
 if(past.length>=10)err('Thử lại sau vài phút.',429);
 const st=Object.values(data.students).find(s=>s.code===user);
 const ok=user==='ADMIN'?match(pass,data.admin):st&&match(pass,st.pin);
 if(!ok){attempts.set(ip,[...past,now()]);err('Sai mã đăng nhập hoặc mật khẩu/PIN.',401);}
 attempts.delete(ip);const t=token();for(const [k,s] of Object.entries(data.sessions))if(s.expires<now())delete data.sessions[k];
 data.sessions[t]={role:st?'student':'admin',id:st?.id||'admin',expires:now()+sessionAge};save();res.setHeader('Set-Cookie',cookie(t));return send(res,{ok:true});
 }
 if(section==='me'&&method==='GET')return send(res,{user:p});
 if(!p)err('Vui lòng đăng nhập.',401);
 if(section==='logout'&&method==='POST'){delete data.sessions[session(req)[0]];save();res.setHeader('Set-Cookie',cookie(''));return send(res,{ok:true});}
 if(section==='home'&&method==='GET'){
 const ts=Object.values(data.tasks).filter(t=>p.role==='admin'||t.student===p.id).map(t=>({...answer(p,t,at(t)),student:t.student,questions:undefined,answers:undefined,body:undefined}));
 return send(res,{chapter:chapterForBrowser,resume:data.resume[p.id]||null,tasks:ts,students:p.role==='admin'?Object.values(data.students).map(profile):null,docs:p.role==='admin'?[{id:'demo',kind:'exam',title:'Đề mẫu · Toán 6 · Chương I',status:'published'},...Object.values(data.docs).map(({id,kind,title,status})=>({id,kind,title,status}))]:Object.values(data.docs).filter(d=>d.status==='published'&&d.kind!=='exam').map(({id,kind,title,body})=>({id,kind,title,body}))});
 }
 if(section==='study'){
 const l=chapter.find(l=>l.id===key);if(!l)err('Không tìm thấy bài học.',404);
 if(method==='POST'&&action==='resume'){role(p,'student');data.resume[p.id]=key;save();return send(res,{ok:true});}
 if(method==='POST'&&action==='check'){role(p,'student');const q=l.qs[b.index];if(!q||!Number.isInteger(b.choice)||b.choice<0||b.choice>=q.options.length)err('Chưa chọn đáp án.');return send(res,{correct:q.key===b.choice,why:q.why,key:q.key});}
 }
 if(section==='students'&&method==='POST'){
 role(p,'admin');
 if(!key){const name=str(b.name,60);if(!name)err('Nhập tên hiển thị.');const sid=id(),code='HS-'+randomBytes(4).toString('hex').toUpperCase(),pin=String(randomInt(100000,1000000));data.students[sid]={id:sid,name,code,pin:hash(pin)};save();return send(res,{...profile(data.students[sid]),pin},201);}
 if(!owns(data.students,key))err('Không tìm thấy hồ sơ.',404);const st=data.students[key];
 if(action==='rename'){const name=str(b.name,60);if(!name)err('Nhập tên hiển thị.');st.name=name;save();return send(res,profile(st));}
 if(action==='delete'){if(b.confirm!==st.code)err('Nhập mã học sinh để xác nhận.');for(const [tid,t] of Object.entries(data.tasks))if(t.student===key){delete data.tasks[tid];delete data.attempts[tid];}delete data.resume[key];delete data.students[key];}
 if(action==='reset'||action==='delete'||action==='signout-all'){for(const [k,s] of Object.entries(data.sessions))if(s.role==='student'&&s.id===key)delete data.sessions[k];if(action==='reset'){const pin=String(randomInt(100000,1000000));st.pin=hash(pin);save();return send(res,{...profile(st),pin});}save();return send(res,{ok:true});}
 }
 if(section==='docs'){
 role(p,'admin');
 if(method==='POST'&&!key){
 const kind=b.kind,title=str(b.title,120);if(!['exam','lesson','sample'].includes(kind)||!title)err('Chọn loại và nhập tên.');
 let raw=str(b.text,40000),keys=str(b.keys,10000);if(b.pdf)raw=await pdf(b.pdf);if(b.keyPdf)keys=await pdf(b.keyPdf);
 const doc={id:id(),kind,title,status:'draft'};
 if(kind==='exam')doc.questions=raw?parseExam(raw,keys):structuredClone(demo);
 else {if(!raw)err('Tải PDF có chữ hoặc dán nội dung.');doc.source=raw;const chunks=raw.split(/\n\s*\n/).map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean).slice(0,10);
 doc.body=kind==='lesson'?{intro:chunks[0]?.slice(0,500)||'',main:chunks.slice(0,4).join('\n\n').slice(0,3800),example:'',practice:''}:{intro:chunks[0]?.slice(0,500)||'',main:chunks.map((x,i)=>(i+1)+'. '+x).join('\n\n').slice(0,3800),example:'',practice:''};}
 data.docs[doc.id]=doc;save();return send(res,doc,201);
 }
 if(key==='demo'&&method==='GET')return send(res,{id:key,kind:'exam',title:'Đề mẫu · Toán 6 · Chương I',status:'published',questions:demo});
 if(!owns(data.docs,key))err('Không tìm thấy nội dung.',404);
 const d=data.docs[key];if(method==='GET')return send(res,d);
 if(method==='POST'&&['save','publish'].includes(action)){
 const title=str(b.title,120);if(!title)err('Nhập tên.');const final=action==='publish';
 let update;
 if(d.kind==='exam')update={questions:validateQs(b.questions,final)};
 else {
 const x=b.content||{};const intro=str(x.intro,1600),main=str(x.main,6000),example=str(x.example,4000),practice=str(x.practice,3000);
 if(final&&(!intro||!main||!example||d.kind==='lesson'&&!practice))err('Bổ sung mục tiêu, nội dung, ví dụ và bài luyện (với bài học) trước khi duyệt.');
 update={body:{intro,main,example,practice}};
 }
 Object.assign(d,{title,...update,status:final?'published':'draft'});save();return send(res,d);
 }
 }
 if(section==='assign'&&method==='POST'){
 role(p,'admin');if(!owns(data.students,b.student))err('Hãy chọn học sinh.');
 const l=typeof b.doc==='string'&&b.doc.startsWith('lesson:')?chapter.find(x=>x.id===b.doc.slice(7)):null;
 const d=l?{title:l.title,kind:'lesson',status:'published',body:{intro:l.goal,main:l.blurb,example:l.examples.join('\n\n'),practice:''},lesson:l.id}:b.doc==='demo'?{title:'Đề mẫu · Toán 6 · Chương I',kind:'exam',status:'published',questions:demo}:owns(data.docs,b.doc)?data.docs[b.doc]:null;
 if(!d||d.status!=='published')err('Chỉ giao nội dung đã xuất bản.');
 const mins=Number(b.minutes),on=day(b.on),due=day(b.due);if(on&&due&&on>due)err('Ngày học không thể sau hạn nộp.');
 if(d.kind==='exam'&&(!Number.isInteger(mins)||mins<1||mins>240))err('Thời lượng từ 1 đến 240 phút.');
 const t={id:id(),student:b.student,title:d.title,kind:d.kind,minutes:d.kind==='exam'?mins:null,on,due,...(d.kind==='exam'?{questions:structuredClone(d.questions)}:{body:d.body,lesson:d.lesson||null})};
 data.tasks[t.id]=t;save();return send(res,{id:t.id},201);
 }
 if(section==='task'){
 const t=task(p,key);let a=at(t);expire(t,a);
 if(method==='GET'&&!action)return send(res,{...answer(p,t,a),lesson:t.lesson||null,done:t.done===true});
 if(method==='POST'&&action==='schedule'){
 role(p,'admin');const on=day(b.on),due=day(b.due);if(on&&due&&on>due)err('Ngày học không thể sau hạn nộp.');Object.assign(t,{on,due});save();return send(res,{ok:true});
 }
 if(method==='POST'&&action==='done'&&t.kind!=='exam'){role(p,'student');t.done=true;save();return send(res,{ok:true});}
 if(t.kind!=='exam')err('Đây không phải đề thi.');
 if(method==='POST'&&action==='start'){
 role(p,'student');if(!a){const local= new Date(now()+7*3600000).toISOString().slice(0,10);if(t.due&&local>t.due)err('Đề đã quá hạn.');a=data.attempts[key]={deadline:now()+t.minutes*60000,state:'open',answers:{},marks:{},notes:{}};save();}return send(res,answer(p,t,a));
 }
 if(method==='GET'&&action==='image'){
 const i=u.searchParams.get('i'),v=a?.answers[i];if(!/^\d{1,2}$/.test(i||'')||!v?.image||p.role==='admin'&&a.state==='open')err('Không tìm thấy ảnh.',404);
 const bytes=Buffer.from(v.image,'base64');res.writeHead(200,{'Content-Type':v.mime});return res.end(bytes);
 }
 if(method==='POST'&&['save','submit'].includes(action)){
 role(p,'student');if(!a)err('Bấm Bắt đầu thi trước.');
 if(a.state!=='open')return send(res,answer(p,t,a));
 if(action==='submit'){finish(t,a);save();return send(res,answer(p,t,a));}
 const i=Number(b.index),q=t.questions[i];if(!Number.isInteger(i)||!q)err('Không có câu hỏi.');
 let v=b.value;
 if(q.type==='mcq'){if(!Number.isInteger(v)||v<0||v>=q.options.length)err('Lựa chọn không hợp lệ.');}
 else if(q.type==='photo'){const bytes=base64(v,3*1024*1024);const jpeg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255;const png=bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));if(!jpeg&&!png)err('Chỉ hỗ trợ ảnh JPG hoặc PNG.');v={image:v,mime:jpeg?'image/jpeg':'image/png'};}
 else v=str(v,4500);
 a.answers[i]=v;save();return send(res,{ok:true,now:now(),deadline:a.deadline});
 }
 if(method==='POST'&&action==='grade'){
 role(p,'admin');if(a?.state!=='pending')err('Bài không ở trạng thái chờ chấm.');const m={},notes={};
 for(const [i,q] of t.questions.entries())if(['essay','photo'].includes(q.type)&&a.answers[i]){
 const val=b.marks?.[i];if(val===''||val===undefined||val===null||!Number.isFinite(+val)||+val<0||+val>q.points)err('Điểm câu '+q.num+' phải từ 0 đến '+q.points+'.');
 m[i]=Math.round(+val*100)/100;notes[i]=str(b.notes?.[i],1000);
 }
 Object.assign(a.marks,m);Object.assign(a.notes,notes);a.state='graded';save();return send(res,answer(p,t,a));
 }
 }
 err('Không tìm thấy thao tác.',404);
 }catch(e){if(e.status)send(res,{error:e.message},e.status);else{console.error(e);send(res,{error:'Bản thử gặp lỗi, vui lòng thử lại.'},500);}}
});
server.requestTimeout=20000;server.headersTimeout=15000;
server.listen(Number(process.env.PORT||3066),process.env.AURA_HOST||'127.0.0.1',()=>console.log('AURA Study thử nghiệm · '+server.address().port));
