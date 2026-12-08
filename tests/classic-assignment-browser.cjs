const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--disable-background-networking','--no-proxy-server']});
 try{
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errs=[];
  await ctx.route('**/*',async r=>{
   const u=new URL(r.request().url()); assert.equal(u.origin,'https://classic-flow.test');
   const f=path.resolve(__dirname,'..','.'+u.pathname);
   if(!f.startsWith(path.resolve(__dirname,'../classic-20261028')+'/')||!fs.existsSync(f))return r.fulfill({status:404});
   return r.fulfill(f.endsWith('.mjs')?{path:f,contentType:'text/javascript'}:{path:f});
  });
  const [admin,student,second]=await Promise.all([ctx.newPage(),ctx.newPage(),ctx.newPage()]);
  for(const p of [admin,student,second])p.on('pageerror',e=>errs.push(e.message));
  const base='https://classic-flow.test/classic-20261028/';
  await admin.goto(base+'admin-direct.html');
  await admin.getByRole('button',{name:'Mở mục Giao bài'}).click();
  await admin.getByLabel('Tên học sinh').fill('Học sinh A');
  await admin.getByRole('button',{name:'Tạo học sinh',exact:true}).click();
  await admin.getByLabel('Học sinh nhận bài').waitFor();
  await admin.getByLabel('Tên học sinh').fill('Học sinh B');
  await admin.getByRole('button',{name:'Tạo học sinh',exact:true}).click();
  await admin.getByLabel('Học sinh nhận bài').getByText('Học sinh B').waitFor({state:'attached'});
  await admin.getByLabel('Học sinh nhận bài').selectOption({label:'Học sinh A'});
  await admin.getByRole('button',{name:'Giao bài',exact:true}).click();
  await admin.getByText('Đã giao bài.',{exact:true}).waitFor();
  async function open(p,label){
   await p.goto(base+'student-direct.html');
   await p.getByRole('button',{name:'Mở bài được giao'}).click();
   await p.getByLabel('Hồ sơ học sinh').selectOption({label});
   await p.getByRole('button',{name:'Xem bài của em'}).click();
  }
  await open(second,'Học sinh B');
  await second.getByText('Chưa có bài được giao.',{exact:true}).waitFor();
  await open(student,'Học sinh A');
  await student.getByRole('button',{name:'Rút gọn phân số · Bài 1'}).click();
  const values=['3/4','2/3','2/3','2/5','3/4','3/5','3/4','3/5','4/11','2/3'];
  await student.getByText('Đã điền 0/10 câu',{exact:true}).waitFor();
  await student.getByText('Cần gợi ý cách làm?',{exact:true}).click();
  await student.getByText(/Ví dụ: chia cả tử/).waitFor();
  await student.getByLabel('Câu 1',{exact:true}).fill(values[0]);
  await student.getByText('Đã điền 1/10 câu',{exact:true}).waitFor();
  await student.getByText('Đã lưu nháp trên trình duyệt này.',{exact:true}).waitFor();
  await student.waitForTimeout(160);
  await open(student,'Học sinh A');
  await student.getByRole('button',{name:'Rút gọn phân số · Bài 1'}).click();
  await student.getByLabel('Câu 1',{exact:true}).waitFor();
  assert.equal(await student.getByLabel('Câu 1',{exact:true}).inputValue(),values[0]);
  await student.getByRole('button',{name:'Nộp bài'}).click();
  await student.getByText('Nhập đủ 10 câu dưới dạng phân số, ví dụ 2/3.').waitFor();
  for(let i=1;i<10;i++)await student.getByLabel('Câu '+(i+1),{exact:true}).fill(values[i]);
  await student.getByRole('button',{name:'Nộp bài'}).click();
  await student.getByText('Đã nộp · 10/10',{exact:true}).waitFor();
  await open(student,'Học sinh A');
  await student.getByRole('button',{name:'Rút gọn phân số · Bài 1'}).click();
  await student.getByText('Đã nộp · 10/10',{exact:true}).waitFor();
  assert.equal(await student.getByRole('button',{name:'Nộp bài'}).count(),0);
  await admin.goto(base+'admin-direct.html');
  await admin.getByRole('button',{name:'Mở mục Giao bài'}).click();
  await admin.getByText('Học sinh A · Rút gọn phân số · 10/10',{exact:true}).waitFor();
  assert.equal(await admin.getByText('Học sinh A · Rút gọn phân số · 10/10',{exact:true}).count(),1);
  assert.equal(await student.locator('input[type=password]').count(),0);
  assert.equal(await admin.locator('input[type=password]').count(),0);
  assert.deepEqual(errs,[]);
  console.log('PASS: classic mobile UI, two local profiles, one assignment, wrong profile sees no assignment, draft survives reload, incomplete submission blocked, one 10/10 receipt, no login.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
