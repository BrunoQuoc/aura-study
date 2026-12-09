const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const host='https://classic-reviews.test',base=host+'/classic-20261028/';
const cases=[
 ['van','Ôn tập học kỳ I','4503123652',131],['van','Ôn tập học kỳ II','4503132277',108],
 ['anh','Ôn tập 1','4974020823',36],['anh','Ôn tập 2','4974020823',68],
 ['anh','Ôn tập 3','4974021874',36],['anh','Ôn tập 4','4974021874',68],
 ['cong','Ôn tập · Chương I','4493300100',20],['cong','Ôn tập · Chương II','4493300100',38],
 ['cong','Ôn tập · Chương III','4493300100',53],['cong','Ôn tập · Chương IV','4493300100',74],
];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--disable-background-networking','--no-proxy-server']});
 try{
  const c=await browser.newContext({viewport:{width:390,height:900},isMobile:true,hasTouch:true});
  await c.route('**/*',r=>{
   const u=new URL(r.request().url());assert.equal(u.origin,host);
   const file=path.resolve(__dirname,'../classic-20261028',path.basename(u.pathname));
   return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.fulfill({status:404});
  });
  const p=await c.newPage(),a=await c.newPage(),errors=[];
  for(const tab of [p,a]){tab.setDefaultTimeout(8000);tab.on('pageerror',e=>errors.push(e.message))}
  const dest=(subject,id)=>base+'student-direct.html#bai-sgk/'+encodeURIComponent(subject+'|'+id);
  for(const [subject,id,slug,page] of cases){
   await p.goto(dest(subject,id));
   const heading=p.getByRole('heading',{level:2});
   await heading.filter({hasText:id+' · '}).waitFor();
   const source=new URL(await p.getByRole('link',{name:'Mở mục này ở nhà xuất bản',exact:true}).getAttribute('href'));
   assert.equal(source.hostname,'sachdientu.nxbgd.vn');
   assert.ok(source.pathname.endsWith(slug));assert.equal(source.hash,'#page='+page);
   await p.getByRole('heading',{name:'4. Kiểm tra nhanh · 2 câu',exact:true}).waitFor();
   assert.equal(await p.getByText('Ví dụ 1',{exact:true}).count(),1);
   assert.equal(await p.getByText('Ví dụ 2',{exact:true}).count(),1);
   await p.getByRole('heading',{name:'Tài liệu và đề luyện của bài',exact:true}).waitFor();
  }
  await p.goto(dest('cong','Ôn tập 1'));
  await p.getByRole('heading',{name:'Ôn tập · Chương I · Nhà ở, vật liệu và tiện ích thông minh',exact:true}).waitFor();
  await p.goto(dest('cong','Ôn tập · Chương IV'));
  await p.getByRole('radio',{name:'Thiết bị 15 W so với thiết bị 20 W.',exact:true}).check();
  await p.getByRole('button',{name:'Kiểm tra đáp án',exact:true}).click();
  await p.getByText(/Đúng rồi/).waitFor();
  await p.getByRole('button',{name:'Câu tiếp theo',exact:true}).click();
  await p.getByRole('radio',{name:'Không chạm và báo người lớn.',exact:true}).check();
  await p.getByRole('button',{name:'Kiểm tra đáp án',exact:true}).click();
  await p.getByRole('button',{name:'Xem kết quả luyện tập',exact:true}).click();
  await p.getByRole('heading',{name:'Em làm đúng 2/2 câu',exact:true}).waitFor();
  await p.getByRole('button',{name:'Về chủ đề',exact:true}).click();
  await p.getByRole('button',{name:/^Ôn tập · Chương IV ·/}).click();
  await p.getByRole('heading',{name:/^Ôn tập · Chương IV ·/}).waitFor();
  await a.goto(base+'admin-direct.html#de-va-hoc-lieu');
  await a.getByLabel('Môn học',{exact:true}).selectOption('cong');
  await a.getByLabel('Chương hoặc chủ đề',{exact:true}).selectOption({label:'Thiết bị điện trong nhà'});
  await a.getByLabel('Phạm vi bài học',{exact:true}).selectOption('Ôn tập · Chương IV');
  await a.getByText(/2 câu có sẵn ở phạm vi này/).waitFor();
  await p.goto(base+'student-direct.html#thu-vien');
  const library=p.locator('.library-shelf');
  await library.getByRole('heading',{name:'Môn bổ sung · Nguồn NXB',exact:true}).waitFor();
  const newSources=library.getByRole('link',{name:/^Mở nguồn NXB · /});
  assert.equal(await newSources.count(),4);
  for(const href of await newSources.evaluateAll(nodes=>nodes.map(a=>a.href))) assert.ok(['sachdientu.nxbgd.vn','taphuan.olm.vn'].includes(new URL(href).hostname));
  await library.getByRole('link',{name:'Xem thông báo SGK 2026–2027 của NXB',exact:true}).waitFor();
  await p.getByLabel('Tìm trong thư viện').fill('mĩ thuật');
  assert.equal(await newSources.count(),1);
  assert.deepEqual(errors,[]);
  console.log('PASS: 10 authored reviews, verified reader anchors, distinct Công nghệ refs, legacy URL, 2/2 learning quiz, Admin review question bank.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
