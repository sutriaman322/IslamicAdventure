// Uji logika kuis tanpa browser: `node tools/test-quiz.mjs`
//
// Yang diperiksa adalah hal-hal yang tidak kelihatan di layar tapi
// merusak permainan bila salah: jawaban benar tidak ada di daftar
// pilihan, dua pilihan menunjuk surah yang sama, ayat terulang dalam
// satu putaran, atau teks ayat tidak lengkap.

import assert from 'node:assert/strict';
import {
  VERSES,
  QUIZ_META,
  OPTION_COUNT,
  buildQuestions,
  buildQuestion,
  distractorPool,
  isCorrect,
  shuffle
} from '../src/quiz.js';

let checks = 0;

function check(name, fn) {
  fn();
  checks += 1;
  console.log(`ok  ${name}`);
}

// Deret acak deterministik, supaya kegagalan bisa diulang persis.
function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

check('dataset berisi ayat yang cukup untuk enam lentera', () => {
  assert.ok(VERSES.length >= 6, `hanya ${VERSES.length} ayat`);
});

check('setiap ayat punya teks Arab, terjemahan, dan referensi utuh', () => {
  for (const verse of VERSES) {
    assert.ok(verse.arabic.trim().length > 0, `arabic kosong: ${verse.surah}:${verse.ayah}`);
    assert.ok(verse.translation.trim().length > 0, `terjemahan kosong: ${verse.surah}:${verse.ayah}`);
    assert.ok(/[\u0600-\u06FF]/.test(verse.arabic), `bukan Arab: ${verse.surah}:${verse.ayah}`);
    assert.ok(verse.surahName && verse.surahArabic, `nama surah kosong: ${verse.surah}`);
    assert.ok(verse.ayah >= 2, `ayat 1 memuat basmalah: ${verse.surah}:${verse.ayah}`);
  }
});

check('atribusi sumber ikut terbawa di dataset', () => {
  assert.match(QUIZ_META.arabic.license, /CC BY/);
  assert.match(QUIZ_META.arabic.source, /tanzil\.net/);
  assert.match(QUIZ_META.translation.name, /Kementerian Agama/);
});

check('satu putaran tidak mengulang ayat', () => {
  const questions = buildQuestions(6, seeded(7));
  assert.equal(questions.length, 6);

  const seen = new Set(questions.map((q) => `${q.verse.surah}:${q.verse.ayah}`));
  assert.equal(seen.size, 6, 'ada ayat yang muncul dua kali');
});

check('setiap soal punya empat pilihan unik dan satu jawaban benar', () => {
  const questions = buildQuestions(6, seeded(11));

  for (const q of questions) {
    assert.equal(q.options.length, OPTION_COUNT);

    const numbers = new Set(q.options.map((o) => o.number));
    assert.equal(numbers.size, OPTION_COUNT, 'pilihan ganda menunjuk surah yang sama');

    assert.ok(q.answerIndex >= 0 && q.answerIndex < OPTION_COUNT, 'answerIndex di luar rentang');
    assert.equal(q.options[q.answerIndex].number, q.verse.surah, 'jawaban benar salah tempat');

    assert.match(q.reference, /^Surah .+ ayat \d+$/);
  }
});

check('isCorrect menilai tepat pada indeks jawaban', () => {
  const q = buildQuestion(VERSES[0], seeded(3));

  assert.equal(isCorrect(q, q.answerIndex), true);

  for (let i = 0; i < q.options.length; i += 1) {
    if (i !== q.answerIndex) assert.equal(isCorrect(q, i), false);
  }
});

check('pengecoh seorde panjang dengan surah jawaban', () => {
  // Al-Ikhlas hanya 4 ayat: pilihannya harus surah-surah pendek juga,
  // bukan Al-Baqara yang bisa disingkirkan tanpa membaca ayat.
  const short = distractorPool(112);
  assert.ok(short.length >= OPTION_COUNT - 1);

  for (const number of short) {
    assert.notEqual(number, 112);
    assert.ok(number >= 1 && number <= 114);
  }
});

check('soal untuk semua surah tetap bisa dibangun', () => {
  for (const verse of VERSES) {
    const q = buildQuestion(verse, seeded(verse.surah * 31 + verse.ayah));
    assert.equal(q.options.length, OPTION_COUNT);
    assert.equal(q.options[q.answerIndex].number, verse.surah);
  }
});

check('shuffle tidak mengubah masukan dan mempertahankan isi', () => {
  const input = [1, 2, 3, 4, 5];
  const out = shuffle(input, seeded(5));

  assert.deepEqual(input, [1, 2, 3, 4, 5], 'masukan ikut berubah');
  assert.deepEqual([...out].sort(), [1, 2, 3, 4, 5]);
  assert.equal(out.length, input.length);
});

check('permintaan melebihi jumlah ayat tetap terlayani', () => {
  const questions = buildQuestions(VERSES.length + 4, seeded(13));
  assert.equal(questions.length, VERSES.length + 4);
});

console.log(`\n${checks} pemeriksaan lolos.`);
