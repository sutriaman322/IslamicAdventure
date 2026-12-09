// Panel kuis "Tebak Ayat" - lapisan DOM di atas kanvas 3D.
//
// Dipisah dari main.js karena panel ini tidak tahu apa-apa soal Three.js:
// ia hanya menampilkan satu soal, menilai pilihan pemain, lalu melapor
// balik lewat callback. Teks ayat datang utuh dari quiz.js.

export const SOURCE_LINE =
  'Teks Arab: Tanzil Quran Text (Uthmani 1.1), CC BY 3.0 — tanzil.net. '
  + 'Terjemahan: Kementerian Agama RI (id.indonesian) via tanzil.net.';

/**
 * @param {(correct: boolean) => void} onAnswered  dipanggil sekali, saat pemain menjawab
 * @param {() => void} onNext                      dipanggil saat pemain menekan "Lanjut"
 * @param {() => void} onDismiss                   dipanggil bila soal ditutup tanpa dijawab
 */
export function createQuizPanel({ onAnswered, onNext, onDismiss }) {
  const root = document.createElement('div');
  root.className = 'quiz';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'quiz-question');
  root.hidden = true;

  const card = document.createElement('div');
  card.className = 'quiz-card';
  root.appendChild(card);

  const eyebrow = document.createElement('p');
  eyebrow.className = 'quiz-eyebrow';
  card.appendChild(eyebrow);

  const ayah = document.createElement('p');
  ayah.className = 'quiz-ayah';
  ayah.lang = 'ar';
  ayah.dir = 'rtl';
  card.appendChild(ayah);

  const translation = document.createElement('p');
  translation.className = 'quiz-translation';
  card.appendChild(translation);

  const question = document.createElement('p');
  question.className = 'quiz-question';
  question.id = 'quiz-question';
  question.textContent = 'Ayat ini dari surah apa?';
  card.appendChild(question);

  const options = document.createElement('div');
  options.className = 'quiz-options';
  card.appendChild(options);

  const feedback = document.createElement('div');
  feedback.className = 'quiz-feedback';
  feedback.setAttribute('role', 'status');
  card.appendChild(feedback);

  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'quiz-next';
  next.textContent = 'Lanjut';
  next.hidden = true;
  card.appendChild(next);

  const source = document.createElement('p');
  source.className = 'quiz-source';
  source.textContent = SOURCE_LINE;
  card.appendChild(source);

  let state = null;
  let answered = false;

  function clearFeedback() {
    feedback.textContent = '';
    feedback.className = 'quiz-feedback';
    next.hidden = true;
  }

  function paintOption(button, index, correctIndex) {
    if (index === correctIndex) {
      button.classList.add('is-correct');
    } else {
      button.classList.add('is-wrong');
    }
  }

  function answer(index) {
    if (!state || answered) return;

    answered = true;

    const correct = index === state.question.answerIndex;

    state.buttons.forEach((button, i) => {
      button.disabled = true;
      if (i === index || i === state.question.answerIndex) {
        paintOption(button, i, state.question.answerIndex);
      }
    });

    feedback.className = `quiz-feedback ${correct ? 'is-correct' : 'is-wrong'}`;
    feedback.textContent = correct
      ? `Benar. ${state.question.reference}.`
      : `Belum tepat. Jawabannya ${state.question.reference}.`;

    next.hidden = false;
    next.textContent = 'Lanjut';
    next.focus({ preventScroll: true });

    onAnswered(correct, index);
  }

  function open(nextQuestion, { index, total }) {
    state = { question: nextQuestion, buttons: [] };
    answered = false;

    // Panel ini dipakai dua jenis kuis: "Tebak Ayat" (ada teks Arab) dan
    // "Wawasan Sejarah" (teks biasa). Soal yang tidak punya verse, bagian
    // Arab dan terjemahannya disembunyikan, bukan dikosongkan.
    const hasVerse = Boolean(nextQuestion.verse);
    eyebrow.textContent = nextQuestion.heading
      || `Tebak Ayat · Lentera ${index} dari ${total}`;
    ayah.textContent = hasVerse ? nextQuestion.verse.arabic : '';
    ayah.hidden = !hasVerse;
    translation.textContent = hasVerse ? `\u201c${nextQuestion.verse.translation}\u201d` : '';
    translation.hidden = !hasVerse;
    question.textContent = nextQuestion.prompt || 'Ayat ini dari surah apa?';
    source.textContent = nextQuestion.source || SOURCE_LINE;

    options.replaceChildren();

    nextQuestion.options.forEach((option, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'quiz-option';

      // Pilihan boleh berupa teks biasa (kuis sejarah) atau objek
      // { name, arabic } (kuis ayat).
      const plain = typeof option === 'string';

      const name = document.createElement('span');
      name.className = 'quiz-option-name';
      name.textContent = plain ? option : option.name;

      button.appendChild(name);

      if (!plain) {
        const arabic = document.createElement('span');
        arabic.className = 'quiz-option-arabic';
        arabic.lang = 'ar';
        arabic.dir = 'rtl';
        arabic.textContent = option.arabic;
        button.appendChild(arabic);
      }
      button.addEventListener('click', () => answer(i));

      options.appendChild(button);
      state.buttons.push(button);
    });

    clearFeedback();
    root.hidden = false;
    requestAnimationFrame(() => root.classList.add('is-visible'));
  }

  function close() {
    root.classList.remove('is-visible');
    root.hidden = true;
    state = null;
    answered = false;
    options.replaceChildren();
    clearFeedback();
  }

  next.addEventListener('click', () => {
    close();
    onNext();
  });

  // Angka 1-4 memilih, Escape menutup tanpa menjawab. Panel ini satu-
  // satunya pemakai angka, jadi tidak bertabrakan dengan tombol WASD.
  window.addEventListener('keydown', (event) => {
    if (root.hidden) return;

    if (event.code === 'Escape') {
      event.preventDefault();
      close();
      onDismiss();
      return;
    }

    if (!answered && /^Digit[1-4]$/.test(event.code)) {
      const index = Number(event.code.slice(5)) - 1;
      if (index < (state?.buttons.length ?? 0)) {
        event.preventDefault();
        answer(index);
      }
      return;
    }

    if (answered && (event.code === 'Enter' || event.code === 'Space')) {
      event.preventDefault();
      close();
      onNext();
    }
  });

  return {
    element: root,
    open,
    close,
    isOpen: () => !root.hidden
  };
}
