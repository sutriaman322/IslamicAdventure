// Soal kuis sejarah Islam untuk "Kotak Ajaib".
//
// Tiga tingkat: mudah, sedang, sulit. Tiap tingkat lima soal dan harus
// diselesaikan berurutan sebelum kotak berikutnya terbuka.
//
// Catatan sumber: semua penanggalan di bawah adalah kronologi baku yang
// dipakai literatur sirah dan tarikh (Ibn Hisyam, as-Sirah an-Nabawiyyah;
// al-Thabari, Tarikh ar-Rusul wa al-Muluk; Ibn Katsir, al-Bidayah wa
// an-Nihayah). Ini BUKAN teks ayat, jadi tidak diklaim sebagai kutipan
// Al-Qur'an. Tahun ditulis ganda: Hijriah lalu Masehi.

export const HISTORY_SOURCE =
  'Rujukan: kronologi sirah & tarikh (Ibn Hisyam; al-Thabari; Ibn Katsir). '
  + 'Tahun ditulis Hijriah/Masehi. Bukan kutipan ayat.';

export const HISTORY_LEVELS = [
  {
    id: 'mudah',
    name: 'Tingkat Mudah',
    tone: 'Hijau',
    questions: [
      {
        prompt: 'Peristiwa hijrah Nabi Muhammad ﷺ ke Madinah terjadi pada tahun...',
        options: ['610 M', '622 M', '630 M', '632 M'],
        answer: 1,
        note: 'Hijrah tahun 622 M sekaligus menjadi awal kalender Hijriah.'
      },
      {
        prompt: 'Siapa khalifah pertama setelah Nabi Muhammad ﷺ wafat?',
        options: ['Umar bin Khattab', 'Abu Bakar ash-Shiddiq', 'Utsman bin Affan', 'Ali bin Abi Thalib'],
        answer: 1,
        note: 'Abu Bakar ash-Shiddiq memimpin 11-13 H (632-634 M).'
      },
      {
        prompt: 'Perang besar pertama antara kaum Muslim dan Quraisy terjadi di...',
        options: ['Badar', 'Uhud', 'Khandaq', 'Hunain'],
        answer: 0,
        note: 'Perang Badar: 17 Ramadan 2 H (624 M), kemenangan kaum Muslim.'
      },
      {
        prompt: 'Nabi yang membangun Ka\'bah bersama Nabi Ibrahim adalah...',
        options: ['Nabi Nuh', 'Nabi Musa', 'Nabi Ismail', 'Nabi Isa'],
        answer: 2,
        note: 'Nabi Ibrahim dan putranya Nabi Ismail meninggikan fondasi Ka\'bah.'
      },
      {
        prompt: 'Kota yang menjadi pusat pemerintahan Nabi setelah hijrah adalah...',
        options: ['Makkah', 'Madinah', 'Thaif', 'Yaman'],
        answer: 1,
        note: 'Madinah (dahulu Yatsrib) menjadi pusat pemerintahan Islam pertama.'
      }
    ]
  },
  {
    id: 'sedang',
    name: 'Tingkat Sedang',
    tone: 'Biru',
    questions: [
      {
        prompt: 'Perang Uhud terjadi pada tahun...',
        options: ['2 H (624 M)', '3 H (625 M)', '5 H (627 M)', '6 H (628 M)'],
        answer: 1,
        note: 'Perang Uhud: 7 Syawal 3 H (625 M).'
      },
      {
        prompt: 'Perang Khandaq (Ahzab) terjadi pada tahun...',
        options: ['3 H (625 M)', '5 H (627 M)', '8 H (630 M)', '9 H (631 M)'],
        answer: 1,
        note: 'Perang Khandaq: 5 H (627 M), dikenal juga sebagai Perang Ahzab.'
      },
      {
        prompt: 'Perjanjian damai antara kaum Muslim dan Quraisy yang menjadi titik balik dakwah adalah...',
        options: ['Perjanjian Hudaibiyah', 'Bai\'at Aqabah', 'Piagam Madinah', 'Perjanjian Thaif'],
        answer: 0,
        note: 'Perjanjian Hudaibiyah: 6 H (628 M).'
      },
      {
        prompt: 'Peristiwa pembebasan Makkah (Fathu Makkah) terjadi pada tahun...',
        options: ['6 H (628 M)', '7 H (629 M)', '8 H (630 M)', '10 H (632 M)'],
        answer: 2,
        note: 'Fathu Makkah: 8 H (630 M).'
      },
      {
        prompt: 'Khalifah yang pertama kali dijuluki Amirul Mukminin adalah...',
        options: ['Abu Bakar ash-Shiddiq', 'Umar bin Khattab', 'Utsman bin Affan', 'Ali bin Abi Thalib'],
        answer: 1,
        note: 'Gelar Amirul Mukminin dipakai sejak kepemimpinan Umar bin Khattab (13-23 H / 634-644 M).'
      }
    ]
  },
  {
    id: 'sulit',
    name: 'Tingkat Sulit',
    tone: 'Merah',
    questions: [
      {
        prompt: 'Dinasti Abbasiyah berdiri pada tahun...',
        options: ['41 H (661 M)', '132 H (750 M)', '145 H (762 M)', '656 H (1258 M)'],
        answer: 1,
        note: 'Abbasiyah berdiri 132 H (750 M); Baghdad didirikan al-Manshur 145 H (762 M).'
      },
      {
        prompt: 'Salahuddin al-Ayyubi merebut kembali Yerusalem dari pasukan Salib pada tahun...',
        options: ['583 H (1187 M)', '492 H (1099 M)', '656 H (1258 M)', '857 H (1453 M)'],
        answer: 0,
        note: 'Perang Hattin lalu pembebasan Yerusalem: 583 H (1187 M).'
      },
      {
        prompt: 'Sultan yang menaklukkan Konstantinopel pada 857 H (1453 M) adalah...',
        options: ['Sultan Salim I', 'Muhammad Al-Fatih', 'Sulaiman al-Qanuni', 'Bayazid I'],
        answer: 1,
        note: 'Muhammad Al-Fatih (Mehmed II) menaklukkan Konstantinopel 857 H (1453 M).'
      },
      {
        prompt: 'Pasukan Islam pertama kali menyeberang ke Andalusia (Spanyol) pada tahun...',
        options: ['92 H (711 M)', '132 H (750 M)', '41 H (661 M)', '897 H (1492 M)'],
        answer: 0,
        note: 'Thariq bin Ziyad menyeberang 92 H (711 M) pada masa Walid bin Abdul Malik.'
      },
      {
        prompt: 'Akhir kekuasaan Islam di Granada, Andalusia, terjadi pada tahun...',
        options: ['857 H (1453 M)', '897 H (1492 M)', '656 H (1258 M)', '923 H (1517 M)'],
        answer: 1,
        note: 'Granada jatuh 897 H (1492 M), menandai berakhirnya kekuasaan Islam di Andalusia.'
      }
    ]
  }
];

/** Soal satu tingkat, sudah membawa indeks jawaban benar. */
export function buildHistoryLevel(levelIndex) {
  const level = HISTORY_LEVELS[levelIndex];
  if (!level) return null;

  return level.questions.map((item, index) => ({
    id: `${level.id}-${index}`,
    kind: 'history',
    prompt: item.prompt,
    reference: item.note,
    levelName: level.name,
    options: item.options.map((name, i) => ({
      name,
      correct: i === item.answer
    })),
    answerIndex: item.answer
  }));
}
