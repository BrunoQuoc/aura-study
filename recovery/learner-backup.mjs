// B0 candidate. Pure functions; never reads or writes browser/device storage.
const prefix = 'aura_cloud_learning_v5:';
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const exact = new Set([
  'aura_attempts', 'aura_recent_questions', 'aura_generated_exam',
  'aura_generated_draft', 'aura_exam_period', 'aura_lesson_state',
  'aura_last_subject', 'aura_report_reset_at',
  'aura_wrong_book_v1', 'aura_smart_stats', 'aura_smart_graded_ids',
]);
const namespace = /^(exam_|review_)[a-z0-9_:.-]{1,144}$/i;
const credentials = /(?:token|credential|password|pin_hash|refresh|auth|secret|session)/i;
const ownObject = x => x != null && Object.getPrototypeOf(x) === Object.prototype;
const accepted = k => exact.has(k) || (namespace.test(k) && !credentials.test(k));

function clean(data) {
  if (!ownObject(data)) throw new TypeError('Invalid learner data format');
  const pairs = Object.entries(data);
  const storage = {};
  let skipped = 0;
  for (const [k,v] of pairs) {
    if (!accepted(k) || typeof v !== 'string') { skipped++; continue; }
    if (k.length > 160 || v.length > 2_000_000) throw new TypeError('Oversize backup entry');
    storage[k] = v;
  }
  if (!Object.keys(storage).length) throw new TypeError('No accepted learner data');
  return {storage, skipped};
}
function id(value) {
  if (typeof value !== 'string' || !uuid.test(value)) throw new TypeError('Invalid learner ID');
  return value.toLowerCase();
}
export function extractScopedBackup(legacy, sourceLearner) {
  const learner = id(sourceLearner);
  if (!ownObject(legacy?.storage) || legacy.schema !== 'aura-study-backup') throw new TypeError('Invalid backup format');
  const raw = legacy.storage[prefix + learner];
  if (typeof raw !== 'string' || raw.length > 8_000_000) throw new TypeError('Learner snapshot not found or too large');
  const source = JSON.parse(raw);
  const {storage, skipped} = clean(source?.data);
  return {schema:'aura-study-learner-backup-v1', learner, storage, skipped};
}
export function previewScopedRestore(backup, targetLearner) {
  const learner = id(targetLearner);
  if (backup?.schema !== 'aura-study-learner-backup-v1' || id(backup.learner) !== learner)
    throw new TypeError('Backup does not belong to target learner');
  const {storage, skipped} = clean(backup.storage);
  if (skipped) throw new TypeError('Unexpected keys in scoped backup');
  return {destinationKey:prefix+learner, content:{data:storage}, keyCount:Object.keys(storage).length};
}
