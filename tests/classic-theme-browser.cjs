const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const host='https://classic-theme.test',base=host+'/classic-20261028/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--disable-background-networking','--no-proxy-server']});
 try{
  for(const width of [1440,390,320]){
   const errors=[];
   const c=await browser.newContext({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500});
   await c.route('**/*',r=>{
    const u=new URL(r.request().url());assert.equal(u.origin,host);
    const f=path.resolve(__dirname,'../classic-20261028',path.basename(u.pathname));
    return fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404});
   });
   const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message));
   const heading=name=>p.getByRole('heading',{name,exact:true});
   const button=name=>p.getByRole('button',{name,exact:true});
   const check=async(title,hero='.aura-screen-head')=>{
    await heading(title).waitFor();
    const style=await p.locator(hero).first().evaluate(n=>({background:getComputedStyle(n).backgroundImage,radius:getComputedStyle(n).borderTopLeftRadius}));
    assert.match(style.background,/gradient/);
    assert.ok(parseInt(style.radius,10)>=15);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No overflow at '+width+' in '+title);
   };
   const read=async(role,hash,title,hero)=>{
    await p.goto(base+role+'-direct.html'+hash);
    await check(title,hero);
   };
   const snapshot=async name=>{
    if(process.env.AURA_QA_SNAPSHOTS&&width!==320)await p.screenshot({path:process.env.AURA_QA_SNAPSHOTS+'/'+name+'-'+width+'.png',fullPage:true});
   };
   await read('student','','Hôm nay mình học gì?','.aura-home-banner');
   await read('student','#bai-duoc-giao','Bài được giao');
   await read('student','#lop6-cac-mon','Bài học lớp 6 theo môn');
   await p.locator('.side [data-page=lessons][aria-current=page]').waitFor({state:'attached',timeout:2500});
   assert.equal(await p.locator('.aura-screen .guided-chapter-card').count(),8);
   await snapshot('student-subjects');
   await button('Ngữ văn').focus();await p.keyboard.press('Enter');await check('Ngữ văn 6');
   const chapter=p.locator('.guided-chapter-card button').first();
   const chapterName=await chapter.textContent();await chapter.click();await check(chapterName);
   const lesson=p.locator('.guided-chapter-card button').first();
   const lessonName=await lesson.textContent();await lesson.click();await check(lessonName);
   await heading('Tài liệu và đề luyện của bài').waitFor();
   await read('student','#thu-vien','Thư viện lớp 6');await snapshot('student-library');
   await p.getByLabel('Lọc theo môn').selectOption('toan');
   await p.getByLabel('Tìm trong thư viện').fill('toán');
   assert.ok(await p.locator('.library-shelf .hub-item').count()>0);
   await read('student','#thu-vien-de-luyen','Luyện đề');
   await read('student','#ket-qua-hoc-tap','Kết quả học tập');
   await read('student','#toan6-theo-chuong','Toán 6 theo chương','.math-nav-hero');
   await read('admin','','Tải đề và giao bài','.aura-home-banner');
   await read('admin','#thu-vien','Kho đề & học liệu lớp 6');await snapshot('admin-library');
   await button('Nhập PDF bên ngoài').click();
   assert.equal(await button('Nhập PDF bên ngoài').getAttribute('aria-pressed'),'true');
   await p.getByLabel('Tệp PDF bên ngoài (tối đa 15 MiB)',{exact:true}).waitFor();
   await button('Tự tạo đề').click();await heading('Tạo đề từ ngân hàng câu hỏi AURA').waitFor();
   await read('admin','#de-kiem-tra','Đề & kiểm tra');
   await p.getByLabel('Tệp PDF bên ngoài (tối đa 15 MiB)',{exact:true}).waitFor();
   await snapshot('admin-exam');
   await read('admin','#soan-bai','Soạn bài');await p.getByLabel('Nguồn soạn bài').waitFor();
   await snapshot('admin-compose');
   await read('admin','#bai-duoc-giao','Giao bài có hạn nộp');
   await p.getByLabel('Tên hồ sơ học sinh').waitFor();await read('admin','#thoi-khoa-bieu','Xếp thời khóa biểu');
   assert.deepEqual(errors,[]);
   await c.close();
  }
  console.log('PASS: all 11 main tabs, nested curricula, lesson, Math style parity, admin editors, and no horizontal overflow at 320/390/1440px.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
