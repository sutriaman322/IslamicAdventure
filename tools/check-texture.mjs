// Cek apakah tekstur benar-benar berbercak, bukan rata.
import { groundPixels, dirtPixels } from '../src/terrain-texture.js';

const chars = ' .:-=+*#%@';

function report(nama, px, w, h) {
  let min = 255, max = 0, sum = 0;
  const lum = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const L = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];
    lum[i] = L; sum += L;
    if (L < min) min = L;
    if (L > max) max = L;
  }
  const mean = sum / (w * h);
  let varSum = 0;
  for (let i = 0; i < w * h; i++) varSum += (lum[i] - mean) ** 2;
  const sd = Math.sqrt(varSum / (w * h));

  // Peta ASCII 24x16: rata-rata tiap sel, diskalakan ke min..max.
  const CW = 24, CH = 16, rows = [];
  for (let cy = 0; cy < CH; cy++) {
    let row = '';
    for (let cx = 0; cx < CW; cx++) {
      let s = 0, n = 0;
      for (let y = Math.floor(cy * h / CH); y < Math.floor((cy + 1) * h / CH); y++) {
        for (let x = Math.floor(cx * w / CW); x < Math.floor((cx + 1) * w / CW); x++) {
          s += lum[y * w + x]; n++;
        }
      }
      const t = (s / n - min) / (max - min || 1);
      row += chars[Math.min(chars.length - 1, Math.floor(t * chars.length))];
    }
    rows.push(row);
  }

  const distinct = new Set(rows.join('')).size;
  console.log(`${nama}: min=${min.toFixed(1)} max=${max.toFixed(1)} rata=${mean.toFixed(1)} sd=${sd.toFixed(2)} karakter=${distinct}`);
  console.log(rows.join('\n'));
  console.log('');
}

report('RUMPUT', groundPixels(128, 128), 128, 128);
report('TANAH', dirtPixels(128, 128), 128, 128);
