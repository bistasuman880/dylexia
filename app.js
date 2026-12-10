// ReadBright: dyslexia-friendly reader
// Everything runs in the browser: no server, no API keys.

const $ = (id) => document.getElementById(id);

const SAMPLE = `The octopus is one of the most remarkable animals in the ocean. It has three hearts, blue blood and eight flexible arms covered in sensitive suckers. Each arm can taste and touch at the same time, which helps the octopus explore narrow cracks between rocks.

Octopuses are also clever problem-solvers. Scientists have watched them open jars, escape from tanks and use coconut shells as portable shelters. When they feel threatened, they can change the color and texture of their skin in less than a second, blending perfectly into the background.`;

const DEFAULTS = {
  font: "'Lexend', sans-serif",
  size: 22,
  letter: 0.05,
  word: 0.2,
  line: 1.9,
  theme: 'cream',
  chunk: true,
  bold: false,
  letters: false,
  hard: true,
  ruler: false,
  rate: 0.9,
};

const THEMES = {
  cream: { bg: '#fbf3e2', ink: '#2b2b2b' },
  blue: { bg: '#e4eef8', ink: '#1f2a37' },
  green: { bg: '#e6f2e3', ink: '#22301f' },
  peach: { bg: '#fde6d8', ink: '#33261f' },
  dark: { bg: '#23272f', ink: '#ece6da' },
};

let settings = { ...DEFAULTS, ...JSON.parse(localStorage.getItem('rb-settings') || '{}') };
// older saves used the first Atkinson release
if (settings.font === "'Atkinson Hyperlegible', sans-serif") settings.font = "'Atkinson Hyperlegible Next', sans-serif";

// Sentence data for read-aloud: [{ text, words: [{ offset, el }] }]
let sentences = [];
let speaking = false;
let currentWordEl = null;

/* ---------- Syllables ---------- */

const VOWELS = 'aeiouy';
const DIGRAPHS = ['ch', 'sh', 'th', 'ph', 'wh', 'ck', 'gh', 'qu'];

function splitSyllables(word) {
  const lower = word.toLowerCase();
  if (lower.length <= 3 || !/^[a-z]+$/.test(lower)) return [word];

  // find vowel groups ("y" at the very start is a consonant)
  const groups = [];
  let i = 0;
  while (i < lower.length) {
    const isV = VOWELS.includes(lower[i]) && !(lower[i] === 'y' && i === 0);
    if (isV) {
      const start = i;
      while (i < lower.length && VOWELS.includes(lower[i])) i++;
      groups.push([start, i]);
    } else i++;
  }

  // silent final "e" (but keep consonant + "le" like "ta-ble")
  if (groups.length > 1) {
    const last = groups[groups.length - 1];
    const endsSilentE =
      last[0] === lower.length - 1 && lower.endsWith('e') &&
      !(lower.endsWith('le') && !VOWELS.includes(lower[lower.length - 3]));
    if (endsSilentE) groups.pop();
  }
  // silent "-ed" / "-es" endings: cov-ered, times (but keep want-ed, box-es)
  if (groups.length > 1) {
    const last = groups[groups.length - 1];
    const before = lower[lower.length - 3];
    const silentEd = lower.endsWith('ed') && !'td'.includes(before);
    const silentEs = lower.endsWith('es') && !'sxzgc'.includes(before) && !/(ch|sh)es$/.test(lower);
    if (last[0] === lower.length - 2 && last[1] === lower.length - 1 && (silentEd || silentEs)) groups.pop();
  }
  if (groups.length < 2) return [word];

  const cuts = [];
  for (let g = 0; g < groups.length - 1; g++) {
    const cStart = groups[g][1];
    const cEnd = groups[g + 1][0];
    const cluster = lower.slice(cStart, cEnd);
    let cut;
    const isFinalLe = g + 1 === groups.length - 1 && cEnd === lower.length - 1 && lower.endsWith('le');
    if (cluster === 'x') cut = cEnd;                              // flex-i-ble, ex-it
    else if (cluster.length <= 1) cut = cStart;                  // V|CV
    else if (isFinalLe) cut = cEnd - 2;                          // ta-ble, sim-ple
    else if (DIGRAPHS.includes(cluster.slice(0, 2)) && cluster.length > 2) cut = cStart + 2;
    else if (DIGRAPHS.includes(cluster.slice(-2))) cut = cEnd - 2; // keep "th", "ch"… together
    else cut = cStart + 1;                                         // VC|CV
    if (cut > 0 && cut < lower.length) cuts.push(cut);
  }

  const parts = [];
  let prev = 0;
  for (const c of cuts) { parts.push(word.slice(prev, c)); prev = c; }
  parts.push(word.slice(prev));
  return parts.filter(Boolean);
}

/* ---------- Rendering ---------- */

const escapeHtml = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function decorateWord(core) {
  const boldLen = settings.bold ? (core.length <= 3 ? 1 : Math.ceil(core.length / 2)) : 0;
  let html = '';
  for (let i = 0; i < core.length; i++) {
    const ch = core[i];
    let piece = escapeHtml(ch);
    if (settings.letters && /[bdpq]/i.test(ch)) piece = `<span class="l-${ch.toLowerCase()}">${piece}</span>`;
    if (i === 0 && boldLen) html += '<b>';
    html += piece;
    if (i === boldLen - 1) html += '</b>';
  }
  return html;
}

function splitIntoSentences(para) {
  return para.match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g) || [para];
}

function render() {
  const out = $('output');
  const text = $('input').value.trim();
  sentences = [];
  stopSpeaking();

  if (!text) {
    out.innerHTML = '<p class="empty">Your easy-to-read text will appear here. Paste something on the left, or click “Use sample text”.</p>';
    updateStats(0, 0);
    return;
  }

  out.innerHTML = '';
  let wordCount = 0;
  let longCount = 0;

  for (const para of text.split(/\n\s*\n/)) {
    const p = document.createElement('p');
    for (const sent of splitIntoSentences(para.replace(/\s+/g, ' ').trim())) {
      const sEl = document.createElement('span');
      if (settings.chunk) sEl.className = 'sentence';
      const data = { text: '', words: [] };

      for (const token of sent.trim().split(/\s+/)) {
        const m = token.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u);
        const [, pre, core, post] = m;
        if (data.text) { data.text += ' '; sEl.append(' '); }
        if (pre) sEl.append(pre);
        if (core) {
          const w = document.createElement('span');
          w.className = 'w';
          w.dataset.word = core;
          w.innerHTML = decorateWord(core);
          const isLong = splitSyllables(core).length >= 3;
          if (isLong) longCount++;
          if (settings.hard && isLong) w.classList.add('long');
          sEl.append(w);
          data.words.push({ offset: data.text.length + pre.length, el: w });
          wordCount++;
        }
        if (post) sEl.append(post);
        data.text += token;
      }
      p.append(sEl);
      if (!settings.chunk) p.append(' ');
      sentences.push(data);
    }
    out.append(p);
  }
  out.classList.toggle('bold-on', settings.bold);
  updateStats(wordCount, longCount);
}

function updateStats(words, longWords) {
  const mins = Math.max(1, Math.round(words / 150));
  $('stats').innerHTML = words
    ? `<span><b>${words}</b> words</span><span><b>~${mins}</b> min read</span><span><b>${longWords}</b> long words</span>`
    : '';
}

/* ---------- Settings → CSS ---------- */

function applySettings() {
  const root = document.documentElement.style;
  root.setProperty('--r-font', settings.font);
  root.setProperty('--r-size', settings.size + 'px');
  root.setProperty('--r-letter', settings.letter + 'em');
  root.setProperty('--r-word', settings.word + 'em');
  root.setProperty('--r-line', settings.line);
  const t = THEMES[settings.theme] || THEMES.cream;
  root.setProperty('--r-bg', t.bg);
  root.setProperty('--r-ink', t.ink);
  $('output').classList.toggle('theme-dark', settings.theme === 'dark');
  $('readerWrap').classList.toggle('ruler-on', settings.ruler);

  $('sizeOut').textContent = settings.size + 'px';
  $('letterOut').textContent = (+settings.letter).toFixed(2);
  $('wordOut').textContent = (+settings.word).toFixed(2);
  $('lineOut').textContent = (+settings.line).toFixed(1);
  $('rateOut').textContent = (+settings.rate).toFixed(1) + '×';
  document.querySelectorAll('#themes .sw').forEach((b) =>
    b.setAttribute('aria-checked', b.dataset.theme === settings.theme));

  localStorage.setItem('rb-settings', JSON.stringify(settings));
}

function bindControls() {
  const ranges = { size: 'size', letter: 'letter', word: 'word', line: 'line', rate: 'rate' };
  for (const [id, key] of Object.entries(ranges)) {
    $(id).value = settings[key];
    $(id).addEventListener('input', (e) => { settings[key] = +e.target.value; applySettings(); });
  }
  $('font').value = settings.font;
  $('font').addEventListener('change', (e) => { settings.font = e.target.value; applySettings(); });

  // toggles that change the rendered markup
  for (const key of ['chunk', 'bold', 'letters', 'hard']) {
    $(key).checked = settings[key];
    $(key).addEventListener('change', (e) => { settings[key] = e.target.checked; applySettings(); render(); });
  }
  $('ruler').checked = settings.ruler;
  $('ruler').addEventListener('change', (e) => { settings.ruler = e.target.checked; applySettings(); });

  document.querySelectorAll('#themes .sw').forEach((b) =>
    b.addEventListener('click', () => { settings.theme = b.dataset.theme; applySettings(); }));

  let t;
  $('input').addEventListener('input', () => {
    localStorage.setItem('rb-text', $('input').value);
    clearTimeout(t);
    t = setTimeout(render, 250);
  });
  $('sampleBtn').addEventListener('click', () => { $('input').value = SAMPLE; localStorage.setItem('rb-text', SAMPLE); render(); });
  $('clearBtn').addEventListener('click', () => { $('input').value = ''; localStorage.removeItem('rb-text'); render(); $('wordPop').hidden = true; });
}

/* ---------- Read aloud ---------- */

function pickVoice() {
  const voices = speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang.startsWith('en') && v.localService) ||
    voices.find((v) => v.lang.startsWith('en')) ||
    voices[0]
  );
}

function highlight(el) {
  if (currentWordEl) currentWordEl.classList.remove('speaking');
  currentWordEl = el;
  if (el) {
    el.classList.add('speaking');
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    if (settings.ruler) moveRulerTo(el);
  }
}

function speakSentence(index) {
  if (!speaking || index >= sentences.length) return stopSpeaking();
  const s = sentences[index];
  const u = new SpeechSynthesisUtterance(s.text);
  u.rate = settings.rate;
  const v = pickVoice();
  if (v) u.voice = v;

  let gotBoundary = false;
  u.onstart = () => { if (s.words[0]) highlight(s.words[0].el); };
  u.onboundary = (e) => {
    if (e.name && e.name !== 'word') return;
    gotBoundary = true;
    let match = s.words[0];
    for (const w of s.words) { if (w.offset <= e.charIndex) match = w; else break; }
    if (match) highlight(match.el);
  };
  u.onend = () => { if (!gotBoundary) highlight(null); speakSentence(index + 1); };
  u.onerror = () => stopSpeaking();
  speechSynthesis.speak(u);
}

function startSpeaking() {
  if (!('speechSynthesis' in window)) { alert('Sorry, your browser does not support read-aloud.'); return; }
  if (!sentences.length) return;
  speechSynthesis.cancel();
  speaking = true;
  $('playBtn').disabled = true;
  $('stopBtn').disabled = false;
  speakSentence(0);
}

function stopSpeaking() {
  speaking = false;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  highlight(null);
  $('playBtn').disabled = false;
  $('stopBtn').disabled = true;
}

function sayWord(word) {
  if (!('speechSynthesis' in window)) return;
  stopSpeaking();
  const u = new SpeechSynthesisUtterance(word);
  u.rate = Math.min(settings.rate, 0.8);
  const v = pickVoice();
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}

/* ---------- Word popup ---------- */

function showWord(word) {
  $('wordPop').hidden = false;
  $('wpWord').textContent = word;
  $('wpSyll').innerHTML = splitSyllables(word).map((p) => `<span>${escapeHtml(p)}</span>`).join('');
  $('wpSay').onclick = () => sayWord(word);
  sayWord(word);
}

/* ---------- Reading ruler ---------- */

function setRuler(centerY) {
  const wrap = $('readerWrap');
  const band = settings.size * settings.line * 1.05;
  const h = wrap.clientHeight;
  const top = Math.max(0, centerY - band / 2);
  $('shadeTop').style.height = top + 'px';
  $('shadeBottom').style.height = Math.max(0, h - (centerY + band / 2)) + 'px';
}

function moveRulerTo(el) {
  const wrapRect = $('readerWrap').getBoundingClientRect();
  const r = el.getBoundingClientRect();
  setRuler(r.top - wrapRect.top + r.height / 2);
}

/* ---------- Init ---------- */

function init() {
  $('input').value = localStorage.getItem('rb-text') ?? SAMPLE;
  bindControls();
  applySettings();
  render();

  $('playBtn').addEventListener('click', startSpeaking);
  $('stopBtn').addEventListener('click', stopSpeaking);
  $('output').addEventListener('click', (e) => {
    const w = e.target.closest('.w');
    if (w) showWord(w.dataset.word);
  });
  $('readerWrap').addEventListener('mousemove', (e) => {
    if (!settings.ruler || speaking) return;
    setRuler(e.clientY - $('readerWrap').getBoundingClientRect().top);
  });
  setRuler(80);

  if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => {};
}

init();
