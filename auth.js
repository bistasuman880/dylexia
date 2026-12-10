// ReadBright: log in / sign up (demo)
// Accounts live in this browser's localStorage only; passwords are stored as SHA-256 hashes.
// A real launch would need a server and proper authentication.

(() => {
  const el = (id) => document.getElementById(id);
  const modal = el('authModal');
  const USERS_KEY = 'rb-users';
  const SESSION_KEY = 'rb-session';

  const getUsers = () => JSON.parse(localStorage.getItem(USERS_KEY) || '{}');
  const saveUsers = (u) => localStorage.setItem(USERS_KEY, JSON.stringify(u));

  async function hash(text) {
    const data = new TextEncoder().encode(text);
    const buf = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  /* ---------- header state ---------- */
  function showUser() {
    const email = localStorage.getItem(SESSION_KEY);
    const user = email && getUsers()[email];
    el('authOut').hidden = !!user;
    el('authIn').hidden = !user;
    if (user) {
      el('userName').textContent = user.name.split(' ')[0];
      el('userInitial').textContent = user.name.trim()[0].toUpperCase();
    }
  }

  /* ---------- modal ---------- */
  function setTab(tab) {
    const login = tab === 'login';
    el('loginForm').hidden = !login;
    el('signupForm').hidden = login;
    el('tabLogin').setAttribute('aria-selected', login);
    el('tabSignup').setAttribute('aria-selected', !login);
    el('authTitle').textContent = login ? 'Welcome back' : 'Create your account';
    el('authSub').textContent = login
      ? 'Log in to keep your reading settings with you.'
      : 'Free forever. Save your favourite fonts, colors and spacing.';
    modal.querySelectorAll('.form-error').forEach((p) => (p.textContent = ''));
    const form = login ? el('loginForm') : el('signupForm');
    setTimeout(() => form.querySelector('input').focus(), 0);
  }

  function open(tab) {
    el('loginForm').reset();
    el('signupForm').reset();
    setTab(tab);
    modal.showModal();
  }

  const fail = (form, msg) => {
    form.querySelector('.form-error').textContent = msg;
  };
  const field = (form, n) => form.elements.namedItem(n).value;
  const validEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

  async function onSignup(e) {
    e.preventDefault();
    const f = e.target;
    const name = field(f, "name").trim();
    const email = field(f, "email").trim().toLowerCase();
    const password = field(f, "password");
    if (!name) return fail(f, 'Please enter your name.');
    if (!validEmail(email)) return fail(f, 'Please enter a valid email address.');
    if (password.length < 6) return fail(f, 'Password needs at least 6 characters.');
    const users = getUsers();
    if (users[email]) return fail(f, 'An account with this email already exists. Try logging in.');
    users[email] = { name, hash: await hash(password) };
    saveUsers(users);
    localStorage.setItem(SESSION_KEY, email);
    modal.close();
    showUser();
  }

  async function onLogin(e) {
    e.preventDefault();
    const f = e.target;
    const email = field(f, "email").trim().toLowerCase();
    const user = getUsers()[email];
    if (!validEmail(email)) return fail(f, 'Please enter a valid email address.');
    if (!user || user.hash !== (await hash(field(f, "password"))))
      return fail(f, 'That email and password don’t match.');
    localStorage.setItem(SESSION_KEY, email);
    modal.close();
    showUser();
  }

  /* ---------- wiring ---------- */
  document.querySelectorAll('[data-auth]').forEach((b) =>
    b.addEventListener('click', () => open(b.dataset.auth)));
  modal.querySelectorAll('[data-tab]').forEach((b) =>
    b.addEventListener('click', () => setTab(b.dataset.tab)));
  el('authClose').addEventListener('click', () => modal.close());
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.close(); }); // click backdrop
  el('loginForm').addEventListener('submit', onLogin);
  el('signupForm').addEventListener('submit', onSignup);
  el('logoutBtn').addEventListener('click', () => {
    localStorage.removeItem(SESSION_KEY);
    showUser();
  });

  showUser();
})();
