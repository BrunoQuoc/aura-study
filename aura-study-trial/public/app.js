const app=document.querySelector('#app'),out=document.querySelector('#out');
const e=(tag,value='',cls='')=>{const x=document.createElement(tag);if(value)x.textContent=value;if(cls)x.className=cls;return x;};
const el=(tag,...kids)=>{const x=e(tag);x.append(...kids);return x;};
const card=(...kids)=>{const x=el('section',...kids);x.className='card';return x;};
const row=(...kids)=>{const x=el('div',...kids);x.className='line';return x;};
const hero=(title,sub)=>{const x=el('section',e('h1',title),e('p',sub));x.className='hero';return x;};
function note(value=''){const x=e('p',value,'status');x.setAttribute('role','status');return x;}
function report(x,v,isErr=false){x.textContent=v;x.className='status '+(isErr?'bad':'ok');}
function button(label,fn,cls=''){const x=e('button',label,cls);x.type='button';x.onclick=fn;return x;}
function field(name,input){return el('label',e('span',name),input);}
function input(type='text',value=''){const x=e('input');x.type=type;x.value=value;return x;}
function textarea(v=''){const x=e('textarea');x.value=v;return x;}
function select(values){const x=e('select');for(const [k,label] of values){const y=e('option',label);y.value=k;x.append(y);}return x;}
function link(label,url){const a=e('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
const fmt=n=>Number(n).toLocaleString('vi-VN',{maximumFractionDigits:2});
const labels={exam:'Đề thi',lesson:'Bài học',sample:'Bài mẫu',mcq:'Trắc nghiệm',short:'Đáp số ngắn',essay:'Gõ tự luận',photo:'Chụp bài làm',new:'Chưa thi',open:'Đang thi',pending:'Chờ chấm',graded:'Đã chấm'};
let me=null, home=null, page='home', clock=0, generation=0, sync=0;
function stop(){clearInterval(clock);clearInterval(sync);clock=sync=0;}
const h=()=>location.hash.slice(1)||'home';
async function api(path,data){const r=await fetch('/api/'+path,{...(data!==undefined?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})});const o=await r.json();if(!r.ok)throw Error(o.error||'Không kết nối được.');return o;}
function nav(s){if(h()===s)render();else location.hash=s;}
function back(s='home',label='Về tổng quan'){return button(label,()=>nav(s),'light');}
function busy(b,n,fn){b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{await fn();}catch(err){report(n,err.message,true);}finally{b.disabled=false;}};return b;}
function login(){
 const user=input(),pass=input('password');user.autocomplete='username';pass.autocomplete='current-password';user.placeholder='ADMIN hoặc mã HS-…';
 const msg=note(),b=e('button','Đăng nhập'),form=el('form',field('Mã đăng nhập',user),field('Mật khẩu hoặc PIN',pass),b,msg);form.className='form';
 form.onsubmit=async ev=>{ev.preventDefault();b.disabled=true;try{await api('login',{user:user.value,pass:pass.value});if(location.hash)history.replaceState(null,'','/');render();}catch(err){report(msg,err.message,true);}finally{b.disabled=false;}};
 app.append(hero('Học đúng bài. Thi đúng giờ.','Đăng nhập với tài khoản Quản trị hoặc mã học sinh để vào đúng khu vực.'),card(form));
}
const tabs=(items)=>{const x=row(...items.map(([k,v])=>button(v,()=>nav(k),page===k?'tab-on':'light')));x.classList.add('tabs');return x;};
async function refresh(){home=await api('home');}
function adminHome(){
 app.append(hero('Quản trị','Chuẩn bị nội dung, giao bài và xem kết quả.'),tabs([['home','Học sinh'],['content','Bài & đề'],['schedule','Lịch học']]));
 if(page==='content')return content();
 if(page==='schedule')return schedule(true);
 const name=input(),n=note(),b=button('Tạo học sinh');name.placeholder='Ví dụ: Học sinh Mẫu';
 const list=e('div');app.append(card(e('h2','Tạo hồ sơ'),field('Tên hiển thị',name),row(b),n),list);
 const draw=()=>{list.replaceChildren();for(const s of home.students){const msg=note(),rename=input('text',s.name),confirm=input();
 const actions=el('details',e('summary','Quản lý hồ sơ '+s.name),field('Tên hiển thị',rename),
 row(busy(button('Lưu tên',null,'light'),msg,async()=>{await api('students/'+s.id+'/rename',{name:rename.value});await refresh();draw();}),
 busy(button('Đặt lại PIN',null,'light'),msg,async()=>{const v=await api('students/'+s.id+'/reset',{});report(msg,'PIN mới: '+v.pin+' · Mã '+v.code);}),
 busy(button('Đăng xuất các thiết bị',null,'light'),msg,async()=>{await api('students/'+s.id+'/signout-all',{});report(msg,'Đã đăng xuất các thiết bị của học sinh.');})),
 e('p','Xóa sẽ xóa hồ sơ, bài giao, bài nộp, điểm và tiến độ trên bản thử. Không thể lấy lại.','sub'),field('Nhập chính xác mã '+s.code+' để xóa',confirm),
 busy(button('Xóa hồ sơ thử',null,'danger'),msg,async()=>{await api('students/'+s.id+'/delete',{confirm:confirm.value});await refresh();draw();}),msg);
 const tasks=home.tasks.filter(t=>t.student===s.id);
 list.append(card(e('h3',s.name),e('p',s.code+(s.resume?' · Học tiếp: Bài '+s.resume:''),'sub'),row(button('Giao bài',()=>nav('assign/'+s.id))),actions,...tasks.map(t=>taskCard(t,true))));}
 if(!home.students.length)list.append(card(e('p','Chưa có hồ sơ. Anh có thể tạo một hồ sơ mẫu để chạy thử.','sub')));
 };
 draw();busy(b,n,async()=>{const s=await api('students',{name:name.value});name.value='';await refresh();draw();report(n,'Đã tạo '+s.name+' · Mã '+s.code+' · PIN '+s.pin+' (lưu lại để đăng nhập).');});
}
function taskCard(t,admin=false){
 const s=home.students?.find(p=>p.id===t.student);
 const info=[labels[t.kind],s?.name,t.on&&'Ngày học '+t.on,t.due&&'Hạn '+t.due,t.done&&'Đã học',t.state&&labels[t.state],t.score!==null&&t.score!==undefined&&fmt(t.score)+'/10'].filter(Boolean).join(' · ');
 return card(e('h3',t.title),e('p',info,'sub'),row(button(admin?(t.state==='pending'?'Chấm bài':'Mở bài giao'):(t.state==='graded'?'Xem kết quả':t.kind==='exam'?'Mở phòng thi':'Mở bài học'),()=>nav('task/'+t.id),'light')));
}
function schedule(admin=false){
 const l=[...home.tasks].sort((a,b)=>(a.on||a.due||'9999').localeCompare(b.on||b.due||'9999'));
 const today=new Date(Date.now()+7*3600000).toISOString().slice(0,10);
 const groups=[['Hôm nay',l.filter(x=>x.on===today||!x.on&&x.due===today)],['Sắp tới',l.filter(x=>(x.on||x.due)>today)],['Đã qua / Chưa đặt ngày',l.filter(x=>!(x.on||x.due)||(x.on||x.due)<today)]];
 for(const [title,rs] of groups)app.append(card(e('h2',title),...rs.map(t=>taskCard(t,admin)),...(rs.length?[]:[e('p','Không có bài.','sub')])));
}
function studentHome(){
 app.append(hero('Chào '+me.name,'Chọn bài cần học, xem đề được giao hoặc quay lại chỗ đang học.'),tabs([['home','Bài được giao'],['study','Học theo SGK'],['schedule','Lịch học']]));
 if(page==='schedule')return schedule();
 if(page==='study'){app.append(card(e('h2','Toán 6 · Chương I'),e('p','Số tự nhiên và các phép tính','sub'),...home.chapter.map(l=>card(e('h3','Bài '+l.id+' · '+l.title),button('Mở bài',()=>nav('lesson/'+l.id),'light')))));
 if(home.docs.length)app.append(card(e('h2','Ôn thêm'),...home.docs.map(d=>button(d.title,()=>nav('supp/'+d.id),'light'))));return;}
 if(home.resume)app.append(card(e('h2','Học tiếp'),button('Mở bài đang học',()=>nav('lesson/'+home.resume))));
 app.append(...home.tasks.map(t=>taskCard(t)));if(!home.tasks.length)app.append(card(e('p','Chưa có bài được giao.','sub'),button('Tự ôn Toán 6',()=>nav('study'))));
}
function fileInput(accept='.pdf'){const x=input('file');x.accept=accept;return x;}
function read64(f,limit){if(!f)return Promise.resolve(undefined);if(f.size>limit)return Promise.reject(Error('Tệp vượt giới hạn bản thử.'));return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=()=>reject(Error('Không đọc được tệp.'));r.readAsDataURL(f);});}
function content(){
 const kind=select([['exam','Đề thi'],['lesson','Bài học'],['sample','Bài mẫu']]),title=input(),src=fileInput(),keyFile=fileInput(),raw=textarea(),keys=textarea(),n=note(),b=button('Tạo bản nháp');
 title.placeholder='Ví dụ: Kiểm tra Toán 6';raw.placeholder='Thử dán đề dạng Câu 1. … / A. … B. … C. …';keys.placeholder='Ví dụ: 1 A, 2 C';
 const keyPanel=el('details',e('summary','Kèm đáp án gốc (không bắt buộc)'),field('File đáp án PDF có chữ',keyFile),field('Hoặc dán đáp án',keys));
 kind.onchange=()=>keyPanel.hidden=kind.value!=='exam';
 app.append(card(e('h2','Tải file'),e('p','Bản thử nhận PDF có chữ tối đa 4 MiB và 12 trang. Không nhập tài liệu thật.','sub'),field('Phân loại',kind),field('Tên nội dung',title),field('PDF nguồn',src),el('details',e('summary','Hoặc dán nội dung'),field('Văn bản nguồn',raw)),keyPanel,row(b),n),
 card(e('h2','Kho nội dung'),...home.docs.map(d=>card(e('h3',d.title),e('p',labels[d.kind]+' · '+(d.status==='published'?'Đã xuất bản':'Bản nháp'),'sub'),row(button('Xem và rà',()=>nav('doc/'+d.id),'light'),...(d.status==='published'?[button('Giao bài',()=>nav('assign//'+d.id))]:[]))))));
 busy(b,n,async()=>{if(!src.files[0]&&!raw.value.trim())throw Error('Chọn PDF hoặc dán văn bản nguồn.');const p=await api('docs',{kind:kind.value,title:title.value,text:raw.value,pdf:await read64(src.files[0],4194304),keys:keys.value,keyPdf:await read64(keyFile.files[0],4194304)});nav('doc/'+p.id);});
}
async function docPage(id){
 const d=await api('docs/'+id);
 app.append(back('content','Về Bài & đề'),hero('Rà '+labels[d.kind].toLowerCase(),d.status==='published'?'Đã xuất bản':'Bản nháp · Học sinh chưa thấy'));const n=note();
 if(id==='demo'){app.append(card(e('h2',d.title),...d.questions.map(q=>e('p','Câu '+q.num+' · '+q.prompt+' · '+labels[q.type])),button('Giao đề mẫu',()=>nav('assign//demo'))));return;}
 const title=input('text',d.title),box=e('div'),b=button('Lưu bản nháp',null,'light'),publish=button('Duyệt và xuất bản');
 let editors=[],parts={};
 const add=(q={type:'mcq',prompt:'',options:[],key:null,points:1,why:''})=>{
 const kind=select([['mcq','Trắc nghiệm'],['short','Đáp số ngắn'],['essay','Gõ tự luận'],['photo','Chụp bài làm']]);kind.value=q.type;
 const prompt=textarea(q.prompt),opts=textarea(q.options.join('\n')),points=input('number',q.points),why=textarea(q.why),key=input('text',q.key===null?'':q.type==='mcq'?String.fromCharCode(65+q.key):q.key);
 points.min='0.01';points.max='10';points.step='0.01';key.placeholder='A/B/C/D hoặc phân số';
 const of=field('Các lựa chọn, mỗi dòng một lựa chọn',opts),kf=field('Đáp án chấm',key);
 const change=()=>{of.hidden=kind.value!=='mcq';kf.hidden=!['mcq','short'].includes(kind.value);};kind.onchange=change;change();
 const heading=e('h3'),x=card(heading,field('Dạng câu',kind),field('Nội dung câu',prompt),of,kf,field('Điểm câu',points),field('Lời giải / hướng dẫn',why));
 const entry={heading,x,read:(i)=>({num:i+1,type:kind.value,prompt:prompt.value,options:opts.value.split('\n').map(x=>x.trim()).filter(Boolean),points:points.value,key:kind.value==='mcq'?(/^[A-D]$/i.test(key.value.trim())?key.value.trim().toUpperCase().charCodeAt()-65:null):key.value,why:why.value})};
 const renumber=()=>editors.forEach((a,i)=>a.heading.textContent='Câu '+(i+1));
 x.append(button('Bỏ câu',()=>{editors=editors.filter(a=>a!==entry);x.remove();renumber();},'light'));editors.push(entry);box.append(x);renumber();};
 if(d.kind==='exam'){d.questions.forEach(add);app.append(card(e('p','Tổng điểm phải là 10. Anh có thể thêm câu tự luận gõ hoặc chụp.','sub'),field('Tên đề',title),box,button('Thêm câu',()=>add(),'light')));}
 else {const pair=[['intro','Mục tiêu / đề yêu cầu gì'],['main','Lời giảng theo từng ý'],['example','Ví dụ / cách làm từng bước'],['practice','Bài luyện hoặc tự soát']];
 for(const [k] of pair)parts[k]=textarea(d.body[k]);
 app.append(card(field('Tên nội dung',title),el('details',e('summary','Xem văn bản nguồn để đối chiếu'),e('p',d.source,'pre')),e('p','Bản thử chỉ chia nội dung nguồn thành nháp theo mục; anh biên tập lời giảng, ví dụ và bài luyện trước khi duyệt.','sub'),...pair.map(([k,v])=>field(v,parts[k]))));}
 const pub=async(mode)=>{const p=await api('docs/'+id+'/'+mode,{title:title.value,questions:editors.map((x,i)=>x.read(i)),content:Object.fromEntries(Object.entries(parts).map(([k,x])=>[k,x.value]))});if(mode==='publish'){nav('content');return;}report(n,'Đã lưu bản nháp: '+p.title);};
 busy(b,n,()=>pub('save'));busy(publish,n,()=>pub('publish'));app.append(card(row(b,publish),n));
}
async function assignPage(pre,doc){
 const students=select([['','Chọn hồ sơ'],...home.students.map(s=>[s.id,s.name])]);students.value=pre;
 const opts=[['','Chọn nội dung'],...home.docs.filter(d=>d.status==='published').map(d=>[d.id,d.title]),...home.chapter.map(l=>['lesson:'+l.id,'Toán 6 · Bài '+l.id+' · '+l.title])];
 const d=select(opts);d.value=doc;const mins=input('number','20'),on=input('date'),due=input('date'),n=note(),b=button('Giao bài');mins.min='1';mins.max='240';
 const mf=field('Thời lượng thi (phút)',mins);
 const change=()=>{mf.hidden=home.docs.find(x=>x.id===d.value)?.kind!=='exam';};d.onchange=change;change();
 app.append(back(),hero('Giao bài','Học sinh nhận đúng bài trong hồ sơ của mình.'),card(field('Học sinh',students),field('Bài hoặc đề',d),mf,field('Ngày dự kiến học',on),field('Hạn nộp',due),row(b),n));
 busy(b,n,async()=>{const t=await api('assign',{student:students.value,doc:d.value,minutes:+mins.value,on:on.value,due:due.value});nav('task/'+t.id);});
}
function supplement(d){app.append(hero(d.title,labels[d.kind]),card(...[['Mục tiêu','intro'],['Lời giảng','main'],['Ví dụ','example'],['Bài luyện','practice']].filter(([,k])=>d.body?.[k]).flatMap(([name,k])=>[e('h2',name),e('p',d.body[k],'pre')])));}
async function lessonPage(id){
 const l=home.chapter.find(x=>x.id===id);if(!l)throw Error('Không tìm thấy bài.');
 if(me.role==='student')await api('study/'+id+'/resume',{});
 const book=link('Mở nguồn SGK · vị trí '+l.readerPage,l.sgk);
 app.append(back('study','Về Toán 6 · Chương I'),hero('Bài '+l.id+' · '+l.title,l.goal),card(e('h2','SGK của bài này'),book,e('p','Trình đọc NXB có thể yêu cầu quyền truy cập. Bản thử chưa nhúng ảnh trang.','sub')),card(e('h2','Hiểu bài'),e('p',l.blurb)),card(e('h2','Xem ví dụ'),...l.examples.map(v=>e('p',v))),card(e('h2','Tự luyện'),...l.qs.map((q,i)=>{
 const n=note();let tried=0;return card(e('h3',q.prompt),...q.options.map((v,j)=>busy(button(v,null,'light'),n,async()=>{const a=await api('study/'+id+'/check',{index:i,choice:j});tried++;report(n,a.correct?'Đúng. '+a.why:tried===1?'Chưa đúng. Xem lại ví dụ và thử thêm một lần.':a.why,!a.correct);})),n);
 })));
}
function radio(q,i,val,save){return q.options.map((o,j)=>{const r=input('radio');r.name='q'+i;r.checked=val===j;r.onchange=()=>save(j);const label=el('label',r,document.createTextNode(String.fromCharCode(65+j)+'. '+o));label.className='choice';return label;});}
const localDate=v=>v||'';
async function taskPage(id,g){
 let t=await api('task/'+id);if(g!==generation)return;const admin=me.role==='admin';
 app.append(back(),hero(t.title,(labels[t.kind]||'Bài giao')+(t.minutes?' · '+t.minutes+' phút':'')));
 if(admin){
 const on=input('date',localDate(t.on)),due=input('date',localDate(t.due)),msg=note(),save=button('Lưu lịch',null,'light');busy(save,msg,async()=>{await api('task/'+id+'/schedule',{on:on.value,due:due.value});report(msg,'Đã cập nhật lịch.');});
 app.append(card(e('h2','Lịch bài giao'),field('Ngày học',on),field('Hạn nộp',due),row(save),msg));
 }
 if(t.kind!=='exam'){
 if(t.lesson&& !admin)app.append(card(button('Mở bài giảng và luyện',()=>nav('lesson/'+t.lesson))));
 supplement(t);if(!admin){const n=note(),b=button(t.done?'Đã hoàn thành':'Đánh dấu đã học');b.disabled=t.done;busy(b,n,async()=>{await api('task/'+id+'/done',{});report(n,'Đã đánh dấu hoàn thành.');b.textContent='Đã hoàn thành';});app.append(card(b,n));}return;
 }
 if(t.state==='new'&&!admin){const n=note();app.append(card(e('h2','Sẵn sàng vào phòng thi?'),e('p','Đồng hồ bắt đầu khi bé bấm nút. Đáp án chỉ hiện khi nộp và chấm xong.'),
 busy(button('Bắt đầu thi'),n,async()=>{await api('task/'+id+'/start',{});render();}),n));return;}
 if(t.state==='open'&&!admin){
 const time=e('strong'),text=e('span','Thời gian còn lại'),timer=row(text,time),msg=note();timer.className='timer';time.setAttribute('aria-label','Thời gian còn lại');app.append(timer,msg);
 let base=performance.now(),remaining=t.deadline-t.now,queue=Promise.resolve(),pending=0,fail=false,ending=false;
 const drafts=new Map(),statuses=[];
 const save=(i,v,n)=>{pending++;report(n,'Đang lưu…');queue=queue.then(async()=>{try{const a=await api('task/'+id+'/save',{index:i,value:v});if(a.state&&a.state!=='open'){render();return;}fail=false;report(n,'Đã lưu');}catch(err){fail=true;report(n,'Chưa lưu: '+err.message,true);}finally{pending--;}});return queue;};
 for(const [i,q] of t.questions.entries()){
 const n=note(t.answers[i]!==undefined?'Đã lưu':'Chưa làm'),parts=[],ans=t.answers[i];statuses[i]=n;
 if(q.type==='mcq')parts.push(...radio(q,i,ans,v=>save(i,v,n)));
 if(q.type==='short'||q.type==='essay'){
 const v=q.type==='short'?input('text',typeof ans==='string'?ans:''):textarea(typeof ans==='string'?ans:'');
 let debounce;const flush=()=>{clearTimeout(debounce);if(drafts.has(i)){drafts.delete(i);save(i,v.value,n);}};
 v.oninput=()=>{drafts.set(i,flush);clearTimeout(debounce);debounce=setTimeout(flush,450);report(n,'Đang soạn…');};v.onchange=flush;
 parts.push(field(q.type==='short'?'Nhập đáp số':'Nhập bài tự luận',v));}
 if(q.type==='photo'){
 const f=fileInput('image/jpeg,image/png');f.setAttribute('capture','environment');const img=e('img','','photo');img.alt='Ảnh bài làm câu '+q.num;img.hidden=!ans?.image;if(ans?.image)img.src='/api/task/'+id+'/image?i='+i;
 let objectUrl;f.onchange=async()=>{const file=f.files[0];if(!file)return;report(n,'Đang đọc ảnh…');try{const v=await read64(file,3145728);if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=URL.createObjectURL(file);img.src=objectUrl;img.hidden=false;save(i,v,n);}catch(err){report(n,err.message,true);}};parts.push(field('Chụp hoặc chọn ảnh JPG/PNG',f),img);}
 app.append(card(e('h3','Câu '+q.num+' · '+fmt(q.points)+' điểm'),e('p',q.prompt),...parts,n));
 }
 const b=button('Nộp bài');app.append(card(b,e('p','Hết giờ, hệ thống nộp phần đã lưu.', 'sub')));
 const left=()=>Math.max(0,Math.ceil((remaining-(performance.now()-base))/1000));
 const done=async(automatic)=>{if(ending)return;ending=true;b.disabled=true;try{
 if(!automatic){if(!window.confirm('Nộp bài và kết thúc lượt thi?'))return;for(const cb of [...drafts.values()])cb();await queue;if(fail||statuses.some(s=>s?.classList.contains('bad')||s?.textContent==='Đang đọc ảnh…'))throw Error('Có câu chưa lưu. Rà lại trước khi nộp.');}
 await api('task/'+id+'/submit',{});render();
 }catch(err){report(msg,err.message,true);}finally{ending=false;b.disabled=false;}};
 b.onclick=()=>done(false);const tick=()=>{const s=left();time.textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');if(s===0)done(true);};tick();clock=setInterval(tick,500);return;
 }
 if((t.state==='new'||t.state==='open')&&admin){app.append(card(e('h2',t.state==='new'?'Chưa bắt đầu':'Đang thi'),e('p','Chờ học sinh nộp bài để xem bài làm.')));return;}
 if(t.state==='pending'&&!admin){app.append(card(e('h2','Chờ chấm tự luận'),e('p','Bài đã nộp. Điểm, đáp án và lời giải sẽ hiện sau khi chấm xong.'),button('Kiểm tra kết quả',()=>render(),'light')));sync=setInterval(async()=>{try{const r=await api('task/'+id);if(r.state==='graded'&&g===generation)render();}catch{}},8000);return;}
 const grading=t.state==='pending'&&admin,marks={},notes={};if(t.state==='graded')app.append(card(e('div',fmt(t.score)+'/10','score'),e('p','Đã chấm và công bố.')));
 for(const [i,q] of t.questions.entries()){
 const v=t.answers[i];const x=card(e('h3','Câu '+q.num+' · '+fmt(q.points)+' điểm'),e('p',q.prompt));
 if(v?.image){const img=e('img','','photo');img.alt='Bài làm câu '+q.num;img.src='/api/task/'+id+'/image?i='+i;x.append(img);}
 else x.append(e('p',v===undefined||v===''?'Chưa trả lời':'Bài làm: '+(q.type==='mcq'?q.options[v]:v),'pre'));
 if(q.key!==null&&q.key!==undefined)x.append(e('p','Đáp án: '+(q.type==='mcq'?q.options[q.key]:q.key)));
 if(q.why)x.append(e('p','Cách giải: '+q.why,'pre'));
 if(q.mark!==undefined)x.append(e('p','Điểm câu: '+fmt(q.mark)));
 if(q.note)x.append(e('p','Nhận xét: '+q.note));
 if(grading&&['essay','photo'].includes(q.type)&&v){const m=input('number'),n=textarea();m.min='0';m.max=q.points;m.step='0.01';marks[i]=m;notes[i]=n;x.append(field('Điểm (tối đa '+q.points+')',m),field('Nhận xét',n));}
 app.append(x);
 }
 if(grading){const n=note(),b=button('Chốt điểm và trả kết quả');busy(b,n,async()=>{await api('task/'+id+'/grade',{marks:Object.fromEntries(Object.entries(marks).map(([i,v])=>[i,v.value])),notes:Object.fromEntries(Object.entries(notes).map(([i,v])=>[i,v.value]))});render();});app.append(card(b,n));}
}
async function render(){
 stop();const gen=++generation;app.replaceChildren(e('p','Đang mở…','sub'));
 try{const p=await api('me');if(gen!==generation)return;me=p.user;out.hidden=!me;app.replaceChildren();if(!me){login();return;}
 await refresh();if(gen!==generation)return;const [r,id,extra]=h().split('/');page=r;
 if(r==='task')return await taskPage(id,gen);
 if(me.role==='admin'&&r==='doc')return await docPage(id);
 if(me.role==='admin'&&r==='assign')return await assignPage(id,extra);
 if(me.role==='student'&&r==='lesson')return await lessonPage(id);
 if(me.role==='student'&&r==='supp'){const d=home.docs.find(x=>x.id===id);if(!d)throw Error('Không tìm thấy nội dung.');app.append(back('study','Về bài học'));supplement(d);return;}
 if(me.role==='admin')adminHome();else studentHome();
 }catch(err){if(gen!==generation)return;app.replaceChildren(card(e('p',err.message,'bad'),back()));}
}
out.onclick=async()=>{try{await api('logout',{});history.replaceState(null,'','/');render();}catch{}};
addEventListener('hashchange',render);render();
