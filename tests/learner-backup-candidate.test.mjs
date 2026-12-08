import assert from 'node:assert/strict';
import test from 'node:test';
import {extractScopedBackup, previewScopedRestore} from '../recovery/learner-backup.mjs';
const idA='00000000-0000-4000-8000-000000000001',idB='00000000-0000-4000-8000-000000000002';
const prefix='aura_cloud_learning_v5:';
const historic={schema:'aura-study-backup',storage:{
 [prefix+idA]:JSON.stringify({data:{aura_attempts:'[{"score":8}]',exam_draft_01:'{"q1":0}',aura_report_reset_at:'0',exam_access_token:'FAKE_TEST_ONLY'}}),
 [prefix+idB]:JSON.stringify({data:{aura_attempts:'[{"score":2}]'}}),
 aura_cloud_active_learner_v5:idB,aura_attempts:'WRONG_DEVICE_GLOBAL',
 aura_admin_auth_session:'FAKE_TEST_ONLY',
}};
test('exports only the chosen learner with the original draft and attempts',()=>{
 const b=extractScopedBackup(historic,idA);
 assert.deepEqual(b.storage,{aura_attempts:'[{"score":8}]',exam_draft_01:'{"q1":0}',aura_report_reset_at:'0'});
 assert.equal(b.skipped,1);
 assert.doesNotMatch(JSON.stringify(b),/FAKE_TEST_ONLY|WRONG_DEVICE_GLOBAL|score\\":2/);
});
test('preview restores byte-exact payload to the same learner only, without mutating the source',()=>{
 const before=JSON.stringify(historic);
 const b=extractScopedBackup(historic,idA), draft=previewScopedRestore(b,idA);
 assert.equal(draft.destinationKey,prefix+idA);
 assert.deepEqual(draft.content.data,b.storage);
 assert.equal(JSON.stringify(historic),before);
});
test('wrong learner cannot restore this snapshot',()=>{
 assert.throws(()=>previewScopedRestore(extractScopedBackup(historic,idA),idB),/does not belong/);
});
test('unscoped legacy and invalid learner IDs fail closed',()=>{
 assert.throws(()=>extractScopedBackup({schema:'aura-study-backup',storage:{aura_attempts:'[]'}},idA),/not found/);
 assert.throws(()=>extractScopedBackup(historic,'__proto__'),/Invalid learner ID/);
});
test('unknown or credential-like keys in a restore candidate are rejected',()=>{
 const b=extractScopedBackup(historic,idA);
 assert.throws(()=>previewScopedRestore({...b,storage:{...b.storage,exam_session:'FAKE_TEST_ONLY'}},idA),/Unexpected keys/);
});
test('invalid source JSON is rejected with no fallback to a different learner',()=>{
 assert.throws(()=>extractScopedBackup({...historic,storage:{...historic.storage,[prefix+idA]:'broken'}},idA),SyntaxError);
});
