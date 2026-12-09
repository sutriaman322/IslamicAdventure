// Logika kuis "Tebak Ayat" - tanpa DOM, supaya bisa diuji langsung di Node.
//
// Soal: satu ayat utuh (Arab + terjemahan) ditampilkan, pemain memilih
// surah asalnya dari empat pilihan. Seluruh teks berasal dari
// quiz-data.js, yang dihasilkan tools/build-quiz-data.py dari dataset
// Tanzil (teks Uthmani 1.1) dan terjemahan Kemenag RI.

import { QUIZ_DATA } from './quiz-data.js';

const SURAH_NUMBERS = Object.keys(QUIZ_DATA.surahNames).map(Number).sort((a, b) => a - b);

export const QUIZ_META = QUIZ_DATA.meta;
export const VERSES = QUIZ_DATA.verses;
export const OPTION_COUNT = 4;

/**
 * Fisher-Yates pada salinan array. rng disuntikkan supaya pengujian bisa
 * memakai deret acak yang deterministik.
 */
export function shuffle(items, rng = Math.random) {
  const out = items.slice();

  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const swap = out[i];
    out[i] = out[j];
    out[j] = swap;
  }

  return out;
}

export function surahOption(number) {
  return {
    number,
    name: QUIZ_DATA.surahNames[number],
    arabic: QUIZ_DATA.surahArabic[number]
  };
}

/**
 * Kandidat pengecoh untuk satu surah.
 *
 * Pengecoh diambil dari surah yang panjangnya seorde dengan jawaban
 * benar. Tanpa ini, ayat dari surah pendek selalu bisa dijawab dengan
 * menyingkirkan "Al-Baqara" lebih dulu - benar tanpa tahu isinya.
 */
export function distractorPool(correctNumber) {
  const size = QUIZ_DATA.surahAyatCount[correctNumber];
  const near = SURAH_NUMBERS.filter((n) => {
    if (n === correctNumber) return false;
    const other = QUIZ_DATA.surahAyatCount[n];
    return other <= size * 3 && other * 3 >= size;
  });

  if (near.length >= OPTION_COUNT - 1) return near;

  // Jaring pengaman: kumpulan surah terlalu sempit untuk versi ini.
  return SURAH_NUMBERS.filter((n) => n !== correctNumber);
}

export function buildQuestion(verse, rng = Math.random) {
  const pool = shuffle(distractorPool(verse.surah), rng).slice(0, OPTION_COUNT - 1);
  const options = shuffle([verse.surah, ...pool], rng).map(surahOption);

  return {
    verse,
    options,
    answerIndex: options.findIndex((option) => option.number === verse.surah),
    reference: `Surah ${verse.surahName} (${verse.surahArabic}) ayat ${verse.ayah}`
  };
}

/**
 * Satu set soal, satu soal per lentera. Ayat tidak diulang dalam satu
 * putaran; bila permintaan melebihi jumlah ayat, putaran berikutnya
 * memakai ayat yang sama lagi dengan urutan baru.
 */
export function buildQuestions(count, rng = Math.random) {
  const questions = [];
  let bag = [];

  for (let i = 0; i < count; i += 1) {
    if (bag.length === 0) bag = shuffle(VERSES, rng);

    const verse = bag.pop();
    questions.push(buildQuestion(verse, rng));
  }

  return questions;
}

export function isCorrect(question, index) {
  return index === question.answerIndex;
}
