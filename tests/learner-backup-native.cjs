const {chromium}=require('playwright-core');
const fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const network=fs.readFileSync('/proc/net/dev','utf8').split('\n').slice(2).filter(x=>x.includes(':')).map(x=>x.split(':')[0].trim());
 if(network.length!==1||network[0]!=='lo')throw Error('Run in a network namespace with loopback only');
 const executablePath=process.env.CHROMIUM_BIN;
 if(!executablePath)throw Error('Set CHROMIUM_BIN to an installed Chromium executable');
 const browser=await chromium.launch({executablePath,args:['--disable-background-networking','--disable-sync','--no-proxy-server'],headless:true});
 try {
  const context=await browser.newContext({offline:true});
  const attempted=[];
  await context.route(/^https?:/i,async r=>{attempted.push(new URL(r.request().url()).protocol);await r.abort()});
  const file=pathToFileURL(__dirname+'/fixtures/aura-b0-offline.html').href;
  const [a,b]=await Promise.all([context.newPage(),context.newPage()]);
  await Promise.all([a.goto(file),b.goto(file)]);
  const f=await a.evaluate(()=>({secure:isSecureContext,idb:!!indexedDB,locks:!!navigator.locks,protocol:location.protocol}));
  assert.equal(f.secure,true);assert.equal(f.idb,true);assert.equal(f.locks,true);
  await a.evaluate(()=>navigator.locks.request('aura-b0-native',()=>{localStorage.setItem('aura-b0-check','from-a')}));
  const shared=await b.evaluate(()=>navigator.locks.request('aura-b0-native',()=>localStorage.getItem('aura-b0-check')));
  assert.equal(shared,'from-a');
  const write=await a.evaluate(()=>new Promise((resolve,reject)=>{
    const r=indexedDB.open('aura-b0-fixture',1);
    r.onerror=()=>reject(r.error);
    r.onupgradeneeded=()=>r.result.createObjectStore('snapshots');
    r.onsuccess=()=>{const db=r.result;const tx=db.transaction('snapshots','readwrite');tx.objectStore('snapshots').put({draft:'synthetic'},'learner-test');tx.oncomplete=()=>{db.close();resolve(true)};tx.onerror=()=>reject(tx.error)};
  }));
  assert.equal(write,true);
  await b.reload();
  const read=await b.evaluate(()=>new Promise((resolve,reject)=>{
    const r=indexedDB.open('aura-b0-fixture',1);
    r.onerror=()=>reject(r.error);
    r.onsuccess=()=>{const db=r.result;const x=db.transaction('snapshots','readonly').objectStore('snapshots').get('learner-test');x.onsuccess=()=>{db.close();resolve(x.result)};x.onerror=()=>reject(x.error)};
  }));
  assert.deepEqual(read,{draft:'synthetic'});
  const module=fs.readFileSync(__dirname+'/../recovery/learner-backup.mjs','utf8')
    .replace(/^export function /gm,'function ');
  for(const page of [a,b])await page.addScriptTag({content:module+'\nwindow.recovery={extractScopedBackup,previewScopedRestore};'});
  const archive=await a.evaluate(()=> {
    const A='00000000-0000-4000-8000-000000000001', B='00000000-0000-4000-8000-000000000002';
    const prefix='aura_cloud_learning_v5:';
    return recovery.extractScopedBackup({schema:'aura-study-backup',storage:{
      [prefix+A]:JSON.stringify({data:{aura_generated_draft:'{"exercise":"sample-a"}',aura_attempts:'[{"mark":8}]',exam_access_token:'FAKE_TEST_ONLY'}}),
      [prefix+B]:JSON.stringify({data:{aura_attempts:'[{"mark":2}]'}})
    }},A);
  });
  assert.deepEqual(archive.storage,{aura_generated_draft:'{"exercise":"sample-a"}',aura_attempts:'[{"mark":8}]'});
  const restore=await b.evaluate(archive=>{
    let wrongLearnerBlocked=false;
    try{recovery.previewScopedRestore(archive,'00000000-0000-4000-8000-000000000002')}catch{wrongLearnerBlocked=true}
    return {wrongLearnerBlocked,actual:recovery.previewScopedRestore(archive,archive.learner)};
  },archive);
  assert.equal(restore.wrongLearnerBlocked,true);
  assert.deepEqual(restore.actual.content.data,archive.storage);
  const learner='00000000-0000-4000-8000-000000000007';
  await a.evaluate(learner=>{
    document.body.classList.add('student-shell');
    window.AURA_LEGACY_CLOUD_STUDENT={getToken:async()=> 'synthetic-token'};
    window.fetch=async()=>({ok:true,status:200,
      json:async()=>({role:'STUDENT',paired:true,staging_only:true,learner_id:learner,name:'Synthetic'})});
  },learner);
  await a.addScriptTag({content:fs.readFileSync(__dirname+'/../student_cloud_access_v5.js','utf8')});
  const afterLogout=await a.evaluate(async learner=>{
    if(!await AURA_STUDENT_ONE_LOGIN_V5.verify())throw Error('Synthetic learner failed sign-in');
    localStorage.setItem('aura_generated_draft','fixture-draft');
    AURA_STUDENT_ONE_LOGIN_V5.lock('Offline test');
    return {draft:JSON.parse(localStorage.getItem('aura_cloud_learning_v5:'+learner)).data.aura_generated_draft,
            cleared:localStorage.getItem('aura_generated_draft')===null,ready:AURA_STUDENT_ONE_LOGIN_V5.isReady()};
  },learner);
  assert.deepEqual(afterLogout,{draft:'fixture-draft',cleared:true,ready:false});
  const second='00000000-0000-4000-8000-000000000008';
  const runtime=fs.readFileSync(__dirname+'/../student_cloud_access_v5.js','utf8');
  await a.evaluate(async()=>{
    await AURA_STUDENT_ONE_LOGIN_V5.verify(true);
    localStorage.setItem('aura_generated_draft','draft-a');
  });
  await b.evaluate(second=>{
    document.body.classList.add('student-shell');
    window.AURA_LEGACY_CLOUD_STUDENT={getToken:async()=> 'synthetic-token-b'};
    window.fetch=async()=>({ok:true,status:200,
      json:async()=>({role:'STUDENT',paired:true,staging_only:true,learner_id:second,name:'Synthetic B'})});
  },second);
  await b.addScriptTag({content:runtime});
  await b.evaluate(async()=>{
    if(!await AURA_STUDENT_ONE_LOGIN_V5.verify())throw Error('Missing B');
    localStorage.setItem('aura_generated_draft','draft-b');
  });
  const staleA=await a.evaluate(()=>{
    const ready=AURA_STUDENT_ONE_LOGIN_V5.isReady();
    localStorage.setItem('aura_generated_draft','delayed-a');
    AURA_STUDENT_ONE_LOGIN_V5.lock('Old tab tries to log out');
    return ready;
  });
  const check=await b.evaluate(([learner,second])=>{
    const read=id=>JSON.parse(localStorage.getItem('aura_cloud_learning_v5:'+id))?.data.aura_generated_draft;
    return {visible:localStorage.getItem('aura_generated_draft'),owner:localStorage.getItem('aura_cloud_active_learner_v5'),a:read(learner),b:read(second)};
  },[learner,second]);
  assert.deepEqual({staleA,...check},{staleA:false,visible:'draft-b',owner:second,a:'draft-a',b:'draft-b'});
  const resumed=await a.evaluate(async()=>{
    if(!await AURA_STUDENT_ONE_LOGIN_V5.verify(true))throw Error('Could not resume A');
    return localStorage.getItem('aura_generated_draft');
  });
  assert.equal(resumed,'draft-a');
  assert.equal(await b.evaluate(()=>AURA_STUDENT_ONE_LOGIN_V5.isReady()),false);
  const pilot=fs.readFileSync(__dirname+'/../pilot/assignment-flow.mjs','utf8')
    .replace(/^export function /gm,'function ');
  for(const page of [a,b]) {
   await page.addScriptTag({content:pilot+'\nwindow.pilot={openPilotDb,assign,readAssignment,submit,readAdminResult};'});
   await page.evaluate(async()=>{window.pilotDB=await pilot.openPilotDb()});
  }
  const admin={role:'ADMIN',id:'admin-fixture'}, student={role:'STUDENT',id:'learner-fixture-a'};
  const unrelated={role:'STUDENT',id:'learner-fixture-b'}, outsideAdmin={role:'ADMIN',id:'admin-other'};
  const assignmentId='fraction-pilot-1';
  await a.evaluate(([admin,assignmentId,student])=>pilot.assign(pilotDB,admin,assignmentId,student.id),[admin,assignmentId,student]);
  const exercise=await b.evaluate(([student,assignmentId])=>pilot.readAssignment(pilotDB,student,assignmentId),[student,assignmentId]);
  assert.equal(exercise.questions.length,10);
  await assert.rejects(b.evaluate(([unrelated,assignmentId])=>pilot.readAssignment(pilotDB,unrelated,assignmentId),[unrelated,assignmentId]),/NOT_ASSIGNED/);
  assert.equal(await a.evaluate(([admin,assignmentId])=>pilot.readAdminResult(pilotDB,admin,assignmentId),[admin,assignmentId]),null);
  const answers=Object.fromEntries(['3/4','2/3','2/3','2/5','3/4','3/5','3/4','3/5','4/11','1/2'].map((v,i)=>['frac-'+(i+1),v]));
  await assert.rejects(b.evaluate(([student,assignmentId])=>pilot.submit(pilotDB,student,assignmentId,{}),[student,assignmentId]),/INCOMPLETE_ANSWERS/);
  const submitted=await Promise.all([a,b].map(page=>page.evaluate(([student,assignmentId,answers])=>pilot.submit(pilotDB,student,assignmentId,answers),[student,assignmentId,answers])));
  assert.equal(submitted.filter(x=>!x.replayed).length,1);
  assert.equal(submitted.filter(x=>x.replayed).length,1);
  for(const x of submitted){assert.equal(x.correct,9);assert.equal(x.total,10);assert.equal(x.learnerId,student.id)}
  await assert.rejects(b.evaluate(([student,assignmentId,answers])=>pilot.submit(pilotDB,student,assignmentId,{...answers,'frac-10':'2/3'}),[student,assignmentId,answers]),/SUBMISSION_CONFLICT/);
  await assert.rejects(a.evaluate(([outsideAdmin,assignmentId])=>pilot.readAdminResult(pilotDB,outsideAdmin,assignmentId),[outsideAdmin,assignmentId]),/NOT_OWNER/);
  await a.reload();
  await a.addScriptTag({content:pilot+'\nwindow.pilot={openPilotDb,readAdminResult};'});
  const report=await a.evaluate(async([admin,assignmentId])=>{
   const db=await pilot.openPilotDb();
   try{return await pilot.readAdminResult(db,admin,assignmentId)}finally{db.close()}
  },[admin,assignmentId]);
  assert.deepEqual(report,{assignmentId,learnerId:student.id,correct:9,total:10});
  assert.deepEqual(attempted,[]);
  console.log(JSON.stringify({browser:browser.version(),run:'native-capability-preflight',ns:fs.readlinkSync('/proc/self/ns/net'),network:fs.readFileSync('/proc/net/dev','utf8').split('\n').slice(2).filter(x=>x.includes(':')).map(x=>x.split(':')[0].trim()),...f,tabCount:2,lockRequests:'PASS',indexedDBAcrossTabsAndReload:'PASS',httpAttempts:attempted.length,scopedBackupAndDryRun:'PASS',wrongLearnerBlocked:restore.wrongLearnerBlocked,logoutPreservesDraft:'PASS',separateLearnersAcrossTwoTabs:'PASS',pilotAssignmentResult:'PASS',parallelSubmitReceipts:submitted.filter(x=>!x.replayed).length}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
