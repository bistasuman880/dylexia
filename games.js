// ReadBright reading games: "b, d, p or q?", "Clap the syllables" and "Rhyme time".
{
  const speak = (text) => {
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.85;
    speechSynthesis.speak(u);
  };
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const CHEERS = ['Great job!', 'Yes, well done!', 'Brilliant!', 'You got it!', 'Super!'];
  const cheer = () => CHEERS[Math.floor(Math.random() * CHEERS.length)];

  // Shared game engine: each game supplies rounds and how to render one round.
  function makeGame(root, rounds, render) {
    if (!root) return;
    const pic = root.querySelector('.game-pic');
    const word = root.querySelector('.game-word');
    const choices = root.querySelector('.game-choices');
    const msg = root.querySelector('.game-msg');
    const score = root.querySelector('.game-score');
    const sayBtn = root.querySelector('.say');
    let deck = shuffle(rounds), i = 0, stars = 0, current = null, locked = false;

    function next() {
      if (i >= deck.length) { deck = shuffle(rounds); i = 0; }
      current = deck[i++];
      locked = false;
      msg.textContent = '';
      msg.className = 'game-msg';
      root.classList.remove('is-right', 'is-wrong');
      const r = render(current);
      pic.textContent = current.pic;
      word.innerHTML = r.wordHtml;
      choices.innerHTML = '';
      r.options.forEach((opt) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'choice';
        b.textContent = opt;
        b.addEventListener('click', () => pick(b, opt, r));
        choices.appendChild(b);
      });
    }

    function pick(btn, opt, r) {
      if (locked) return;
      if (opt === r.answer) {
        locked = true;
        btn.classList.add('right');
        stars++;
        score.textContent = stars + ' ⭐';
        root.classList.add('is-right');
        word.innerHTML = r.solvedHtml;
        msg.textContent = cheer() + ' ' + (r.explain || '');
        msg.className = 'game-msg good';
        speak(r.sayAfter || current.say);
        setTimeout(next, 2200);
      } else {
        btn.classList.add('wrong');
        btn.disabled = true;
        root.classList.remove('is-wrong');
        void root.offsetWidth; // restart the shake animation
        root.classList.add('is-wrong');
        msg.textContent = r.hint || 'Not quite. Try again!';
        msg.className = 'game-msg try';
      }
    }

    sayBtn.addEventListener('click', () => speak(current.say));
    next();
  }

  // 1. b, d, p or q?
  const LETTERS = [
    { pic: '🐶', word: 'dog' }, { pic: '🛏️', word: 'bed' }, { pic: '🦆', word: 'duck' },
    { pic: '🚌', word: 'bus' }, { pic: '🐷', word: 'pig' }, { pic: '👑', word: 'queen' },
    { pic: '📖', word: 'book' }, { pic: '🥁', word: 'drum' }, { pic: '🖊️', word: 'pen' },
    { pic: '🐝', word: 'bee' }, { pic: '🎲', word: 'dice' }, { pic: '🍌', word: 'banana' },
    { pic: '🍐', word: 'pear' }, { pic: '🚪', word: 'door' }, { pic: '🧩', word: 'puzzle' },
    { pic: '🎈', word: 'balloon' }, { pic: '🐬', word: 'dolphin' }, { pic: '🍕', word: 'pizza' },
  ].map((r) => ({ ...r, say: r.word }));
  makeGame(document.getElementById('gameLetters'), LETTERS, (r) => {
    const first = r.word[0];
    return {
      wordHtml: '<span class="blank">?</span>' + r.word.slice(1),
      solvedHtml: '<span class="hit">' + first + '</span>' + r.word.slice(1),
      options: ['b', 'd', 'p', 'q'],
      answer: first,
      hint: 'Not quite. Say the word slowly: what sound does it start with?',
      explain: '“' + r.word + '” starts with ' + first + '.',
    };
  });

  // 2. Clap the syllables
  const CLAP = [
    { pic: '🐱', parts: ['cat'] }, { pic: '🐰', parts: ['rab', 'bit'] }, { pic: '🍌', parts: ['ba', 'na', 'na'] },
    { pic: '🦋', parts: ['but', 'ter', 'fly'] }, { pic: '🐘', parts: ['el', 'e', 'phant'] },
    { pic: '🍉', parts: ['wa', 'ter', 'mel', 'on'] }, { pic: '✏️', parts: ['pen', 'cil'] },
    { pic: '🦕', parts: ['di', 'no', 'saur'] }, { pic: '🚁', parts: ['hel', 'i', 'cop', 'ter'] },
    { pic: '☀️', parts: ['sun'] }, { pic: '🌈', parts: ['rain', 'bow'] }, { pic: '🐙', parts: ['oc', 'to', 'pus'] },
    { pic: '🍎', parts: ['ap', 'ple'] }, { pic: '🐊', parts: ['al', 'li', 'ga', 'tor'] }, { pic: '🐟', parts: ['fish'] },
  ].map((r) => ({ ...r, say: r.parts.join('') }));
  makeGame(document.getElementById('gameClap'), CLAP, (r) => ({
    wordHtml: r.parts.join(''),
    solvedHtml: r.parts.map((p) => '<span class="syl">' + p + '</span>').join('<span class="beat" aria-hidden="true">•</span>'),
    options: ['1', '2', '3', '4'],
    answer: String(r.parts.length),
    sayAfter: r.parts.join(', '),
    hint: 'Not quite. Press 🔊, then clap once for each beat you hear.',
    explain: r.parts.length === 1 ? 'One beat.' : r.parts.length + ' beats: ' + r.parts.join(' · ') + '.',
  }));

  // 3. Rhyme time
  const RHYME = [
    { pic: '🐱', word: 'cat', yes: 'hat', no: ['dog', 'cup'] },
    { pic: '☀️', word: 'sun', yes: 'run', no: ['sit', 'map'] },
    { pic: '🎂', word: 'cake', yes: 'lake', no: ['kite', 'bed'] },
    { pic: '💍', word: 'ring', yes: 'king', no: ['rock', 'fan'] },
    { pic: '🐝', word: 'bee', yes: 'tree', no: ['bag', 'cow'] },
    { pic: '⛵', word: 'boat', yes: 'coat', no: ['bell', 'pin'] },
    { pic: '💡', word: 'light', yes: 'night', no: ['leaf', 'drum'] },
    { pic: '⚽', word: 'ball', yes: 'wall', no: ['fish', 'top'] },
    { pic: '🐟', word: 'fish', yes: 'dish', no: ['frog', 'nest'] },
    { pic: '🌙', word: 'moon', yes: 'spoon', no: ['star', 'milk'] },
    { pic: '🐸', word: 'frog', yes: 'log', no: ['pond', 'sun'] },
    { pic: '🧦', word: 'sock', yes: 'clock', no: ['shoe', 'bag'] },
  ].map((r) => ({ ...r, say: r.word }));
  makeGame(document.getElementById('gameRhyme'), RHYME, (r) => ({
    wordHtml: r.word,
    solvedHtml: r.word + ' <span class="rhyme-amp">+</span> <span class="hit">' + r.yes + '</span>',
    options: shuffle([r.yes, ...r.no]),
    answer: r.yes,
    sayAfter: r.word + ', ' + r.yes,
    hint: 'Not quite. Rhymes end with the same sound. Say them out loud and listen to the end.',
    explain: '“' + r.word + '” and “' + r.yes + '” end the same way.',
  }));
}
