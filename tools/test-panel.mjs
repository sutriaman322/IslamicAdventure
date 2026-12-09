// Uji panel kuis tanpa browser: DOM tiruan sekecil mungkin, cukup untuk
// memastikan open() benar-benar mengisi teks dan tombol.
class El {
  constructor(tag) {
    this.tagName = tag;
    this.children = [];
    this.attrs = {};
    this.className = '';
    this.hidden = false;
    this.disabled = false;
  }

  get textContent() {
    if (this.children.length === 0) return this._text ?? '';
    return this.children.map((child) => child.textContent).join('');
  }

  set textContent(value) {
    this._text = String(value);
    this.children = [];
  }

  setAttribute(name, value) { this.attrs[name] = value; }
  appendChild(child) { this.children.push(child); return child; }
  replaceChildren() { this.children = []; }

  addEventListener() {}
  focus() {}

  get classList() {
    const self = this;
    const list = () => self.className.split(/\s+/).filter(Boolean);
    return {
      add(name) { self.className = [...new Set([...list(), name])].join(' '); },
      remove(name) { self.className = list().filter((c) => c !== name).join(' '); },
      contains(name) { return list().includes(name); },
      toggle(name, force) {
        const has = list().includes(name);
        const want = force === undefined ? !has : Boolean(force);
        if (want && !has) this.add(name);
        if (!want && has) this.remove(name);
      }
    };
  }
}

const roots = [];
globalThis.document = {
  createElement(tag) {
    const el = new El(tag);
    roots.push(el);
    return el;
  }
};
globalThis.requestAnimationFrame = (fn) => fn();
globalThis.window = { addEventListener() {} };

const { createQuizPanel } = await import('../src/quiz-panel.js');
const { HISTORY_LEVELS } = await import('../src/history-quiz-data.js');
const { createHistoryQuest } = await import('../src/history-quiz.js');

const quest = createHistoryQuest();
let lastAnswer = null;

const panel = createQuizPanel({
  onAnswered: (correct, index) => { lastAnswer = { correct, index }; },
  onNext: () => { console.log('onNext terpanggil'); }
});

// root panel = elemen pertama yang dibuat di dalam createQuizPanel
const panelRoot = panel.element;

function dump(el, depth = 0) {
  const own = el.children.length === 0 ? (el._text ?? '') : '';
  const label = own ? ` "${own}"` : '';
  console.log(`${'  '.repeat(depth)}<${el.tagName}${el.className ? ' .' + el.className : ''}${label}>`);
  for (const child of el.children) dump(child, depth + 1);
}

panel.open(quest.current(), { index: 1, total: 3 });
console.log('--- panel terbuka, isi DOM ---');
dump(panelRoot);

console.log('\nayah tersembunyi?', panelRoot.children.some?.call ? '' : '');
console.log('\nJumlah pilihan:', quest.current().options.length);
console.log('Teks pertanyaan:', quest.current().prompt);
