// Tekstur tanah dan rumput yang dibuat saat runtime, tanpa berkas gambar.
//
// Semuanya berasal dari satu fungsi piksel murni (groundPixels/dirtPixels)
// supaya bisa diuji di Node tanpa browser; pembungkusan ke THREE.Texture
// hanya dilakukan saat benar-benar dipanggil di peramban.
//
// Catatan desain: percobaan sebelumnya memakai fbm bertumpuk yang nilainya
// tersebar hampir seragam, sehingga bercak besar hilang dan yang tersisa cuma
// butiran per piksel - di kejauhan tanah terlihat rata. Sekarang bercak dibuat
// eksplisit lewat tiga kisi nilai (kasar, sedang, halus) dengan periode tetap,
// jadi bercak besar dijamin ada dan bisa diperiksa angkanya.

import * as THREE from 'three';

// PRNG kecil dan deterministik: tekstur harus sama setiap kali dimuat.
function mulberry32(seed) {
  let a = seed >>> 0;

  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const smoothStep = (t) => t * t * (3 - 2 * t);

/**
 * Kisi nilai yang bisa diulang tepat (tileable) dengan `period` sel per sisi.
 * Sampel memakai satuan sel, bukan 0..1, sehingga ukuran bercak bisa diatur
 * langsung: period 8 berarti 8 bercak per sisi tekstur.
 */
function latticeNoise(period, seed) {
  const random = mulberry32(seed);
  const grid = new Float32Array(period * period);

  for (let i = 0; i < grid.length; i += 1) {
    grid[i] = random();
  }

  const wrap = (n) => ((n % period) + period) % period;

  return (x, y) => {
    const xf = Math.floor(x);
    const yf = Math.floor(y);
    const tx = smoothStep(x - xf);
    const ty = smoothStep(y - yf);

    const x0 = wrap(xf);
    const y0 = wrap(yf);
    const x1 = wrap(xf + 1);
    const y1 = wrap(yf + 1);

    const top = grid[y0 * period + x0] + (grid[y0 * period + x1] - grid[y0 * period + x0]) * tx;
    const bottom = grid[y1 * period + x0] + (grid[y1 * period + x1] - grid[y1 * period + x0]) * tx;

    return top + (bottom - top) * ty;
  };
}

/** Dua kisi digabung: satu lebar (bentuk bercak), satu lebih rapat (tepi). */
function octave(a, b, x, y, weight) {
  return a(x, y) * (1 - weight) + b(x * 2, y * 2) * weight;
}

const lerp = (a, b, t) => a + (b - a) * t;

function mix(a, b, t) {
  const k = t < 0 ? 0 : t > 1 ? 1 : t;
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
}

// Palet rumput: hijau tua, hijau sedang, hijau pucat, bercak kering, rumpun.
const GRASS_DARK = [46, 74, 34];
const GRASS_MID = [86, 122, 56];
const GRASS_LIGHT = [138, 170, 92];
const GRASS_DRY = [176, 154, 88];
const GRASS_MOSS = [46, 72, 38];
const GRASS_DEEP = [34, 58, 28];

// Palet tanah: cokelat gelap, cokelat sedang, pasir, kerikil.
const DIRT_DARK = [98, 72, 50];
const DIRT_MID = [142, 110, 76];
const DIRT_LIGHT = [176, 148, 108];
const DIRT_PEBBLE = [128, 120, 108];
const DIRT_WET = [82, 58, 40];

/**
 * Piksel tekstur rumput/tanah (RGBA). Deterministik untuk seed yang sama.
 * Tiga skala: bercak lebar (8 sel), rumpun/tanah kering (24 sel), butiran.
 */
export function groundPixels(width = 256, height = 256, seed = 1337) {
  const broad = latticeNoise(6, seed);        // bercak besar: ~1/6 sisi
  const patch = latticeNoise(18, seed + 91);  // bercak sedang
  const clump = latticeNoise(54, seed + 313); // rumpun kecil
  const grain = latticeNoise(200, seed + 4711); // butiran per piksel

  const pixels = new Uint8ClampedArray(width * height * 4);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const u = x / width;
      const v = y / height;

      // Bercak besar: dasar pergantian hijau tua - hijau pucat.
      const wide = octave(broad, patch, u * 6, v * 6, 0.35);
      // Bercak sedang: menentukan tanah kering dan rumpun lembap.
      const mid = octave(patch, clump, u * 18 + 3.7, v * 18 + 1.3, 0.3);
      const fine = clump(u * 54, v * 54);
      const speck = grain(u * 200, v * 200);

      let rgb = mix(GRASS_DARK, GRASS_LIGHT, wide * 0.9 + 0.05);
      rgb = mix(rgb, GRASS_MID, 0.35 * (1 - Math.abs(wide - 0.5) * 2));

      // Rumpun lembap: lebih gelap dan pekat.
      rgb = mix(rgb, GRASS_MOSS, Math.max(0, 0.4 - mid) * 1.8);

      // Bercak rumput mengering: inti tegas, tepi melunak.
      if (mid > 0.72) {
        rgb = mix(rgb, GRASS_DRY, 0.9);
      } else if (mid > 0.6) {
        rgb = mix(rgb, GRASS_DRY, ((mid - 0.6) / 0.12) * 0.75);
      }

      // Celah gelap di antara helai, hanya di area rumpun rapat.
      rgb = mix(rgb, GRASS_DEEP, Math.max(0, fine - 0.62) * 0.9);

      // Butiran halus: helai kena cahaya dan celah gelap.
      let shade = (speck - 0.5) * 14 + (fine - 0.5) * 6;
      if (speck > 0.9) shade += 9;
      else if (speck < 0.1) shade -= 7;

      const i = (y * width + x) * 4;
      pixels[i] = rgb[0] + shade;
      pixels[i + 1] = rgb[1] + shade;
      pixels[i + 2] = rgb[2] + shade;
      pixels[i + 3] = 255;
    }
  }

  return pixels;
}

/** Piksel tekstur jalan tanah: cokelat dengan kerikil kecil. */
export function dirtPixels(width = 256, height = 256, seed = 2024) {
  const broad = latticeNoise(5, seed);
  const patch = latticeNoise(16, seed + 17);
  const clump = latticeNoise(48, seed + 313);
  const grain = latticeNoise(190, seed + 77);

  const pixels = new Uint8ClampedArray(width * height * 4);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const u = x / width;
      const v = y / height;

      const wide = octave(broad, patch, u * 5, v * 5, 0.35);
      const mid = octave(patch, clump, u * 16 + 2.1, v * 16 + 5.4, 0.3);
      const fine = clump(u * 48, v * 48);
      const speck = grain(u * 190, v * 190);

      let rgb = mix(DIRT_DARK, DIRT_LIGHT, wide);

      // Gumpalan tanah lembap.
      rgb = mix(rgb, DIRT_WET, Math.max(0, 0.42 - mid) * 1.7);

      // Kerikil: inti terang dengan tepi pendek.
      if (mid > 0.76) {
        rgb = mix(rgb, DIRT_PEBBLE, Math.min(1, (mid - 0.76) / 0.2) * 0.95);
      } else if (mid > 0.58) {
        rgb = mix(rgb, DIRT_MID, 0.3);
      }

      let shade = (speck - 0.5) * 20 + (fine - 0.5) * 8;
      if (speck > 0.9) shade += 12; // kilap kecil di permukaan kerikil

      const i = (y * width + x) * 4;
      pixels[i] = rgb[0] + shade;
      pixels[i + 1] = rgb[1] + shade;
      pixels[i + 2] = rgb[2] + shade;
      pixels[i + 3] = 255;
    }
  }

  return pixels;
}

function toTexture(pixels, width, height, repeatX, repeatY) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');
  const image = context.createImageData(width, height);
  image.data.set(pixels);
  context.putImageData(image, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = 4;

  return texture;
}

export function makeGroundTexture(repeatX = 16, repeatY = 16) {
  return toTexture(groundPixels(256, 256), 256, 256, repeatX, repeatY);
}

export function makeDirtTexture(repeatX = 1, repeatY = 3) {
  return toTexture(dirtPixels(256, 256), 256, 256, repeatX, repeatY);
}
