import assert from 'node:assert/strict';
import { HISTORY_LEVELS } from '../src/history-quiz-data.js';
import { createHistoryQuest, PASS_MARK } from '../src/history-quiz.js';

// 1. Bentuk data: tiga tingkat, lima soal, jawaban valid, tanpa soal kembar.
assert.equal(HISTORY_LEVELS.length, 3, 'harus tiga tingkat');
const seen = new Set();
for (const lv of HISTORY_LEVELS) {
  assert.equal(lv.questions.length, 5, `${lv.id}: harus lima soal`);
  for (const q of lv.questions) {
    assert.equal(q.options.length, 4, 'empat pilihan');
    assert.ok(q.answer >= 0 && q.answer < 4, `${lv.id}: indeks jawaban di luar rentang`);
    assert.ok(!seen.has(q.prompt), `soal kembar: ${q.prompt}`);
    seen.add(q.prompt);
    assert.ok(q.note && q.note.length > 10, 'setiap soal perlu catatan');
  }
}

// 2. Jalan penuh: semua benar -> melewati tiga tingkat lalu selesai.
let quest = createHistoryQuest();
let steps = 0;
while (!quest.isFinished() && steps < 100) {
  const payload = quest.current();
  assert.ok(payload, 'masih ada soal');
  const res = quest.answer(payload.answerIndex);
  assert.equal(res.correct, true);
  const adv = quest.advance();
  steps += 1;
  assert.ok(['question', 'level-passed', 'finished'].includes(adv.type), adv.type);
}
assert.ok(quest.isFinished(), 'harus selesai');
assert.equal(steps, 15, `15 soal total, dapat ${steps}`);

// 3. Semua salah -> tingkat pertama diulang, tidak pernah terbuka.
quest = createHistoryQuest();
for (let i = 0; i < 5; i += 1) {
  const payload = quest.current();
  quest.answer((payload.answerIndex + 1) % 4);
  const adv = quest.advance();
  if (i < 4) assert.equal(adv.type, 'question');
  else {
    assert.equal(adv.type, 'level-failed', 'harus gagal');
    assert.equal(quest.levelIndex(), 0, 'tetap di tingkat pertama');
    assert.equal(quest.questionNumber(), 1, 'kembali ke soal pertama');
  }
}

// 4. Batas lulus: PASS_MARK benar dari 5 -> lulus; PASS_MARK-1 -> gagal.
function playLevel(correctCount) {
  const q = createHistoryQuest();
  let res = null;
  for (let i = 0; i < 5; i += 1) {
    const payload = q.current();
    const pick = i < correctCount ? payload.answerIndex : (payload.answerIndex + 1) % 4;
    q.answer(pick);
    res = q.advance();
  }
  return { res, level: q.levelIndex() };
}
assert.equal(playLevel(PASS_MARK).res.type, 'level-passed', 'tepat di batas harus lulus');
assert.equal(playLevel(PASS_MARK).level, 1, 'naik ke tingkat kedua');
assert.equal(playLevel(PASS_MARK - 1).res.type, 'level-failed', 'kurang satu harus gagal');
assert.equal(playLevel(PASS_MARK - 1).level, 0, 'tidak naik tingkat');

// 5. Judul soal memuat nama tingkat dan nomor soal.
quest = createHistoryQuest();
const head = quest.current().heading;
assert.ok(head.includes('Tingkat Mudah') || head.includes(HISTORY_LEVELS[0].name), head);
assert.ok(head.includes('Soal 1 dari 5'), head);

console.log('LULUS: data 3 tingkat x 5 soal, alur 15 soal, batas lulus', PASS_MARK, 'dari 5');
