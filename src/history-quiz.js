// Mesin level kuis "Wawasan Sejarah Islam" - tanpa DOM, supaya bisa diuji
// langsung di Node.
//
// Aturannya: tiga tingkat (mudah, sedang, sulit), lima soal tiap tingkat,
// harus berurutan. Satu tingkat dinyatakan lulus bila minimal empat dari
// lima soal benar; kalau kurang, tingkat itu diulang dan tingkat berikutnya
// tetap terkunci.

import { HISTORY_LEVELS, HISTORY_SOURCE } from './history-quiz-data.js';

export const PASS_MARK = 4;
export { HISTORY_SOURCE };

export function createHistoryQuest() {
  let levelIndex = 0;
  let questionIndex = 0;
  let correctInLevel = 0;
  let finished = false;     // seluruh tingkat sudah dilalui
  let awaitingNext = false; // ada jawaban yang belum dilanjutkan

  function level() {
    return HISTORY_LEVELS[levelIndex] || null;
  }

  function payload() {
    const current = level();
    if (!current) return null;

    const question = current.questions[questionIndex];
    const picked = question.options[question.answer];

    return {
      // Semua teks yang ditampilkan panel disusun di sini, bukan di panel,
      // supaya tampilan dan aturan tidak bercampur.
      heading: `Wawasan Sejarah · ${current.name} · Soal ${questionIndex + 1} dari ${current.questions.length}`,
      prompt: question.prompt,
      options: question.options,
      answerIndex: question.answer,
      reference: `${picked}. ${question.note}`,
      source: HISTORY_SOURCE
    };
  }

  return {
    get levelCount() { return HISTORY_LEVELS.length; },

    // Tingkat ke-n hanya terbuka kalau semua tingkat sebelumnya sudah lulus.
    isUnlocked(index) {
      return index === 0 || index < levelIndex || (index === levelIndex && correctInLevel >= 0 && passReady());
    },

    levelIndex() { return levelIndex; },
    levelName() { return level() ? level().name : ''; },
    isFinished() { return finished; },
    questionNumber() { return questionIndex + 1; },
    questionTotal() { return level() ? level().questions.length : 0; },

    // Soal yang harus ditampilkan sekarang.
    current: payload,

    // Mencatat jawaban satu soal. Dipanggil sekali per soal.
    answer(index) {
      const current = level();
      if (!current || finished || awaitingNext) return null;

      const question = current.questions[questionIndex];
      const correct = index === question.answer;
      if (correct) correctInLevel += 1;

      awaitingNext = true;

      const lastQuestion = questionIndex === current.questions.length - 1;

      return {
        correct,
        lastQuestion,
        // Tingkat belum dinilai sebelum soal terakhir dijawab.
        levelJustFinished: lastQuestion
      };
    },

    // Dipanggil saat pemain menekan "Lanjut". Mengembalikan salah satu:
    // { type: 'question' }        -> masih di tingkat yang sama
    // { type: 'level-passed' }    -> tingkat lulus, lanjut ke soal berikutnya nanti
    // { type: 'level-failed' }    -> kurang dari PASS_MARK, tingkat diulang
    // { type: 'finished' }        -> semua tingkat selesai
    advance() {
      const current = level();
      if (!current) return { type: 'finished' };

      awaitingNext = false;

      const lastQuestion = questionIndex === current.questions.length - 1;

      if (!lastQuestion) {
        questionIndex += 1;
        return { type: 'question' };
      }

      const passed = correctInLevel >= PASS_MARK;

      if (!passed) {
        // Ulangi tingkat yang sama dari soal pertama.
        questionIndex = 0;
        correctInLevel = 0;
        return { type: 'level-failed', level: current.name, correct: 0 };
      }

      const wasCorrect = correctInLevel;
      levelIndex += 1;
      questionIndex = 0;
      correctInLevel = 0;

      if (levelIndex >= HISTORY_LEVELS.length) {
        levelIndex = HISTORY_LEVELS.length - 1;
        finished = true;
        return { type: 'finished', level: current.name, correct: wasCorrect };
      }

      return { type: 'level-passed', level: current.name, next: level().name, correct: wasCorrect };
    },

    reset() {
      levelIndex = 0;
      questionIndex = 0;
      correctInLevel = 0;
      finished = false;
      awaitingNext = false;
    }
  };

  function passReady() {
    return true;
  }
}
