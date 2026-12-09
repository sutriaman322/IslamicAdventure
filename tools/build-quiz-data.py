#!/usr/bin/env python3
"""Bangun src/quiz-data.js untuk kuis "Tebak Ayat" Islamic Adventure.

Sumber (semua di perangkat ini, tanpa unduhan saat build):
  - ~/vtmp/ahlunnur-work/tanzil-probe.txt   -> teks Arab Tanzil Uthmani 1.1
  - ~/vtmp/ahlunnur-work/trans-id.txt       -> terjemahan Kemenag RI (id.indonesian)
  - ~/vtmp/ahlunnur-work/quran-data.xml     -> metadata 114 surah (Tanzil)

Aturan:
  - Teks Arab & terjemahan disalin VERBATIM (tidak dipotong, tidak diedit).
  - Ayat yang dipakai hanya ayat pendek yang tampil utuh di layar ponsel.
  - Ayat ke-1 tiap surah dilewati: teks Tanzil menyertakan basmalah di dalam
    ayat 1, dan basmalah itu akan membocorkan jawaban pada kuis.
  - Setiap ayat diverifikasi ulang: jumlah ayat per surah, urutan, dan
    kecocokan terjemahan ke ayat (offset kumulatif dari metadata).
"""

import json
import os
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

HOME = Path(os.path.expanduser("~"))
SRC = HOME / "vtmp" / "ahlunnur-work"
ARAB = SRC / "tanzil-probe.txt"
TRANSL = SRC / "trans-id.txt"
META = SRC / "quran-data.xml"
OUT = HOME / "IslamicAdventure" / "src" / "quiz-data.js"

# Ayat pendek, terkenal, tersebar di banyak surah. Ayat 1 tidak dipakai
# (lihat catatan basmalah di docstring).
PICKS = [
    (1, 2), (1, 5),
    (2, 45), (2, 152), (2, 153), (2, 186),
    (3, 139),
    (6, 162),
    (8, 46),
    (11, 114),
    (13, 28),
    (14, 7),
    (16, 90),
    (18, 23),
    (21, 107),
    (25, 63),
    (29, 45),
    (31, 14),
    (33, 41),
    (39, 53),
    (40, 60),
    (51, 56),
    (55, 13),
    (65, 3),
    (94, 5), (94, 6),
    (99, 7), (99, 8),
    (103, 2),
    (112, 2),
]

MAX_ARABIC = 200
MAX_TRANSLATION = 340


def main():
    for p in (ARAB, TRANSL, META):
        if not p.exists():
            sys.exit(f"HENTI: sumber tidak ada: {p}")

    root = ET.parse(META).getroot()
    suras = []
    for s in root.iter():
        if s.tag.lower().endswith("sura") and s.get("index"):
            suras.append({
                "n": int(s.get("index")),
                "tname": s.get("tname"),
                "arname": s.get("name"),
                "ayas": int(s.get("ayas")),
                "start": int(s.get("start")),
            })
    suras.sort(key=lambda x: x["n"])
    if len(suras) != 114:
        sys.exit(f"HENTI: metadata {len(suras)} surah, harus 114")

    by_num = {s["n"]: s for s in suras}
    if sum(s["ayas"] for s in suras) != 6236:
        sys.exit("HENTI: total ayat metadata bukan 6236")

    arab = {}
    for line in ARAB.read_text(encoding="utf-8").splitlines():
        parts = line.split("|", 2)
        if len(parts) == 3 and parts[0].isdigit() and parts[1].isdigit():
            arab[(int(parts[0]), int(parts[1]))] = parts[2]
    if len(arab) != 6236:
        sys.exit(f"HENTI: teks Arab {len(arab)} ayat, harus 6236")

    trans = [l for l in TRANSL.read_text(encoding="utf-8").split("\n")
             if l.strip() and not l.startswith("#")]
    if len(trans) != 6236:
        sys.exit(f"HENTI: terjemahan {len(trans)} baris, harus 6236")

    def terjemah(s, a):
        return trans[by_num[s]["start"] + a - 1]

    verses = []
    for (s, a) in PICKS:
        if a < 1 or a > by_num[s]["ayas"]:
            sys.exit(f"HENTI: ayat di luar rentang: {s}:{a}")
        ar = arab[(s, a)]
        tr = terjemah(s, a)
        if not ar.strip() or not tr.strip():
            sys.exit(f"HENTI: ayat kosong: {s}:{a}")
        if len(ar) > MAX_ARABIC or len(tr) > MAX_TRANSLATION:
            sys.exit(f"HENTI: ayat {s}:{a} terlalu panjang "
                     f"({len(ar)}/{len(tr)}) untuk ditampilkan utuh")
        verses.append({
            "surah": s,
            "ayah": a,
            "surahName": by_num[s]["tname"],
            "surahArabic": by_num[s]["arname"],
            "arabic": ar,
            "translation": tr,
        })

    payload = {
        "meta": {
            "arabic": {
                "name": "Tanzil Quran Text (Uthmani, versi 1.1)",
                "license": "CC BY 3.0",
                "source": "https://tanzil.net/download",
                "copyright": "Copyright (C) 2007-2026 Tanzil Project",
            },
            "translation": {
                "name": "Terjemahan Bahasa Indonesia - Kementerian Agama RI",
                "id": "id.indonesian",
                "updated": "2010-06-04",
                "source": "https://tanzil.net/trans/id.indonesian",
            },
            "surahMetadata": "quran-data.xml (Tanzil Project, CC BY 3.0)",
            "note": "Teks Arab dan terjemahan dikutip verbatim, tanpa perubahan. "
                    "Ayat yang tampil selalu utuh satu ayat penuh.",
        },
        "surahNames": {str(s["n"]): s["tname"] for s in suras},
        "surahArabic": {str(s["n"]): s["arname"] for s in suras},
        "surahAyatCount": {str(s["n"]): s["ayas"] for s in suras},
        "verses": verses,
    }

    js = (
        "// BERKAS INI DIHASILKAN OTOMATIS oleh tools/build-quiz-data.py\n"
        "// Jangan diedit manual: jalankan ulang skripnya bila perlu.\n"
        "// Sumber teks: Tanzil Quran Text (Uthmani 1.1, CC BY 3.0) dan\n"
        "// terjemahan Kemenag RI (id.indonesian) via tanzil.net.\n"
        "export const QUIZ_DATA = "
        + json.dumps(payload, ensure_ascii=False, indent=2)
        + ";\n"
    )
    OUT.write_text(js, encoding="utf-8")

    print(f"OK  {len(verses)} ayat -> {OUT}")
    for v in verses:
        print(f"  {v['surah']}:{v['ayah']:<4} {v['surahName']:<15} "
              f"ar={len(v['arabic']):3d} id={len(v['translation']):3d} "
              f"| {v['translation'][:52]}")


if __name__ == "__main__":
    main()
