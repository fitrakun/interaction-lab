const main = document.querySelector('main');
const params = new URLSearchParams(location.search);
const room = (params.get('room') || '').toUpperCase();
const roomValid = /^[A-F0-9]{6}$/.test(room);
const endpoint = action => `/api/rooms/${room}${action ? '/' + action : ''}`;
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);
const pathFor = () => location.hash.slice(1) || 'home';
const options = {
  home: 'Overview',
  courses: 'My courses',
  documents: { A: 'Student services', B: 'Certificates' },
  profile: 'My profile',
};
const order = Object.keys(options);
const label = (key, variant) => typeof options[key] === 'string' ? options[key] : options[key]?.[variant] || 'No first click';
const task = 'Download a sample enrollment certificate.';
const worksheet = 'What did someone do? → What might explain it? → What would you change? → How would you test it again?';
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
let cleanup = () => {};

async function api(url, { data, token } = {}) {
  const headers = new Headers();
  if (data !== undefined) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', 'Bearer ' + token);
  const response = await fetch(url, {
    method: data === undefined ? 'GET' : 'POST',
    headers,
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Could not reach the classroom.');
  return result;
}

function show(html, focus = true) {
  main.innerHTML = html;
  if (focus) {
    const heading = main.querySelector('h1');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    } else main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

const primaryLabel = text => `<span class="bauhaus-chip" aria-hidden="true"><i></i></span><span>${text}</span>`;
const button = (text, url, extra = '') => {
  const label = extra.split(/\s+/).includes('red') ? primaryLabel(text) : text;
  return `<a class="button ${extra}" href="${url}">${label}</a>`;
};

function afterNavySweep(control, action) {
  if (motionPreference.matches) {
    action();
    return;
  }
  if (control.classList.contains('navy-sweep')) return;
  control.classList.add('navy-sweep');
  setTimeout(() => {
    if (control.isConnected) action();
    control.classList.remove('navy-sweep');
  }, 180);
}

const ribbon = text => `<p class="ribbon">${text}</p>`;
const panel = (kicker, title, html, extra = '') => `<section class="flow ${extra}">${ribbon(kicker)}<h1>${title}</h1>${html}</section>`;
const note = (text, next = '#') => `<div class="bubble">${text}</div>${button('Back to the lab', next, 'outline')}`;
const report = (form, error) => { form.querySelector('[role="alert"]').textContent = error.message || 'Please try again.'; };
const fakeData = {
  impressions: [
    { offer: 'A weekend workshop about making posters.', next: 'Look for a place to book.' },
    { offer: 'Maybe a design exhibition?', next: 'Click the date to get details.' },
  ],
  attempts: [
    { variant: 'A', predicted: 'documents', path: ['profile', 'documents'], first: 'profile', completed: true, firstMs: 2200, elapsedMs: 12600, ease: 3, quote: 'I thought my enrollment details would be under My profile.' },
    { variant: 'A', predicted: 'documents', path: ['documents'], first: 'documents', completed: true, firstMs: 1880, elapsedMs: 7600, ease: 4 },
    { variant: 'A', predicted: 'home', path: ['home', 'courses'], first: 'home', completed: false, firstMs: 3100, elapsedMs: null, ease: 1 },
    { variant: 'A', predicted: 'documents', path: ['profile'], first: 'profile', completed: false, firstMs: 2600, elapsedMs: null, ease: 2 },
    { variant: 'B', predicted: 'documents', path: ['documents'], first: 'documents', completed: true, firstMs: 1340, elapsedMs: 5400, ease: 5 },
    { variant: 'B', predicted: 'documents', path: ['documents'], first: 'documents', completed: true, firstMs: 1500, elapsedMs: 6600, ease: 4 },
    { variant: 'B', predicted: 'documents', path: ['documents'], first: 'documents', completed: true, firstMs: 1210, elapsedMs: 5900, ease: 5 },
    { variant: 'B', predicted: 'profile', path: ['profile', 'documents'], first: 'profile', completed: true, firstMs: 1900, elapsedMs: 8600, ease: 3 },
  ],
};

function home() {
  show(`<section class="hero">
    <div class="hero-copy">
      <h1>Where would<br>you <em>click?</em></h1>
      <p>Two quick experiments. Predict what people will do, try it yourself, then see where the class actually clicked.</p>
      <p class="experiment-credit">Experiment from: <strong>Fitra Rahmamuliani, S.T., M.Eng</strong></p>
      <div class="actions">${button('Start the lab', roomValid ? '#lab02' : '#join', 'red')}${button('Try a practice run', roomValid ? '/#lab03' : '#lab03', 'outline')}</div>
    </div>
    <div class="poster" aria-hidden="true">
      <span class="poster-caption" lang="ja">観察</span><span class="poster-sun"></span><span class="poster-arc"></span>
      <span class="poster-square"></span><span class="poster-leaf"></span><span class="poster-waves"></span>
      <span class="poster-orbit"></span><span class="poster-pointer"></span><span class="poster-foot">OBSERVE THE FIRST MOVE</span>
    </div>
  </section>
  <section class="labs" aria-label="The experiments">
    <a class="lab-tile" href="#lab02">
      <span class="lab-index">Lab 02</span><h2>Five-second test</h2><p>What can a screen tell you at a glance?</p>
      <span class="lab-action">Start Lab 02</span>
    </a>
    <a class="lab-tile" href="#lab03">
      <span class="lab-index">Lab 03</span><h2>One goal, two interfaces</h2><p>Find an enrollment certificate in a campus portal.</p>
      <span class="lab-action">Start Lab 03</span>
    </a>
  </section>`);
  const start = main.querySelector('.hero .actions .red');
  start.onclick = event => {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || motionPreference.matches) return;
    event.preventDefault();
    afterNavySweep(start, () => location.assign(start.href));
  };
}

function joinRoom() {
  show(panel('Join the classroom', 'Enter your class code', `
    <p>Use the six-character code on the projector. You can also scan the QR code for your lab.</p>
    <form id="join-form"><label>Class code <input name="code" autocomplete="off" autocapitalize="characters" maxlength="6" pattern="[a-fA-F0-9]{6}" required></label>
    <p role="alert" class="error"></p><button class="red">${primaryLabel('Join the room')}</button></form>
    <p class="minor"><a href="#lab02">Try Lab 02 in practice mode</a></p>`));
  main.querySelector('form').onsubmit = async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const code = new FormData(form).get('code').toUpperCase();
    try {
      await api('/api/rooms/' + code);
      location.assign(`/?room=${code}#home`);
    } catch (error) { report(form, error); }
  };
}

function lab02() {
  show(panel('Lab 02 · Five-second test', 'What is this site for?', `
    <p>You’ll see a page briefly. When it disappears, tell us what it offers and what you would do first.</p>
    <div class="actions"><button class="red" id="glimpse">${primaryLabel('I’m ready')}</button>
    ${roomValid ? '' : '<button class="outline" id="untimed">View without a timer</button>'}</div>
    <p class="minor">${roomValid ? 'Classroom room ' + escape(room) : 'Practice mode · responses stay on this device'}</p>`));
  let active = true;
  let frame;
  let timeout;
  cleanup = () => { active = false; cancelAnimationFrame(frame); clearTimeout(timeout); };
  const reveal = async timed => {
    main.querySelectorAll('button').forEach(control => { control.disabled = true; });
    await document.fonts.ready;
    if (!active) return;
    show(`<section class="stimulus">
      <p class="stimulus-brand">Cut Paper Studio</p><div class="studio-art" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="stimulus-copy"><h1>Paper in motion.</h1><p>A weekend poster-making workshop in Bandung.</p>
      <span class="button">View workshop dates</span></div>
      ${timed ? '' : '<button id="answer-now" class="outline">Answer the questions</button>'}
    </section>`);
    if (timed) {
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => { timeout = setTimeout(impressionForm, 5000); });
      });
    } else main.querySelector('#answer-now').onclick = impressionForm;
  };
  main.querySelector('#glimpse').onclick = () => reveal(true);
  const untimed = main.querySelector('#untimed');
  if (untimed) untimed.onclick = () => reveal(false);
}

function impressionForm() {
  show(panel('Lab 02 · First impression', 'What did you see?', `
    <form><label>What did the site offer?<input name="offer" maxlength="140" required></label>
    <label>What would you do first?<input name="next" maxlength="140" required></label>
    <p class="minor">Use a short phrase. Leave out names or personal details.</p>
    <p role="alert" class="error"></p><button class="red">${primaryLabel('Save my answers')}</button></form>`));
  main.querySelector('form').onsubmit = async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('button');
    const data = Object.fromEntries(new FormData(form));
    submit.disabled = true;
    try {
      if (roomValid) {
        const key = 'impression-' + room;
        const id = sessionStorage.getItem(key) || freshId();
        sessionStorage.setItem(key, id);
        await api(endpoint('impression'), { data: { ...data, id } });
      }
      if (pathFor() === 'lab02') show(panel('Lab 02 · Complete', 'First impression recorded', `
        <div class="bubble"><strong>What it offered</strong><p>${escape(data.offer)}</p><strong>Your next move</strong><p>${escape(data.next)}</p></div>
        <p>${roomValid ? 'Watch the projector for the class reveal.' : 'The page offered a poster-making workshop, with workshop dates as its first action.'}</p>
        ${button('Continue to Lab 03', '#lab03', 'red')}`));
    } catch (error) {
      report(form, error);
      submit.disabled = false;
    }
  };
}

function freshId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('');
}

function lab03() {
  const queued = roomValid && sessionStorage.getItem('pending-' + room);
  if (queued) return reflection(JSON.parse(queued));
  if (roomValid && sessionStorage.getItem('completed-' + room)) return done();
  show(panel('Lab 03 · Campus portal', 'One goal, two interfaces', `
    <div class="bubble"><strong>Your task</strong><p>${task}</p></div>
    <p>${roomValid ? 'Choose a participant and an observer. The observer predicts the first click privately, then hands over the device.' : 'Choose the version you want to practice. You can come back and try the other one.'}</p>
    ${roomValid ? `<button id="begin" class="red">${primaryLabel('Observer, make a prediction')}</button>` : `
      <div class="actions" role="group" aria-label="Practice versions">
        <button class="outline" data-variant="A">Try Portal A</button>
        <button class="outline" data-variant="B">Try Portal B</button>
      </div>`}
    <p class="minor">${roomValid ? 'Classroom room ' + escape(room) : 'Practice mode · results are not submitted to a classroom'}</p><p role="alert" class="error"></p>`));
  if (!roomValid) {
    main.querySelectorAll('[data-variant]').forEach(control => {
      control.onclick = () => ready({ variant: control.dataset.variant });
    });
    return;
  }
  main.querySelector('#begin').onclick = async event => {
    const control = event.currentTarget;
    control.disabled = true;
    try {
      const attempt = await api(endpoint('join'), { data: {} });
      if (pathFor() === 'lab03') predict(attempt);
    } catch (error) {
      if (control.isConnected) main.querySelector('[role="alert"]').textContent = error.message;
      control.disabled = false;
    }
  };
}

function predict(attempt) {
  show(panel('Lab 03 · Observer only', 'Where will they click first?', `
    <p>Ask your partner to look away. Pick the destination you expect them to choose, then hand them the device.</p>
    <form><fieldset><legend>Predicted first destination</legend><div class="choices">${order.map(key => `
      <label><input type="radio" name="predicted" value="${key}" required> ${label(key, attempt.variant)}</label>`).join('')}</div></fieldset>
      <button class="red">${primaryLabel('Lock prediction')}</button></form>`));
  main.querySelector('form').onsubmit = event => {
    event.preventDefault();
    ready({ ...attempt, predicted: new FormData(event.currentTarget).get('predicted') });
  };
}

function ready(attempt) {
  show(panel('Lab 03 · Participant', 'Find your certificate', `
    <p>${task} Work through the portal as you normally would. You can end the attempt if you get stuck.</p>
    <div class="actions"><button id="open-portal" class="red">${primaryLabel('Open campus portal')}</button>
    ${roomValid ? '' : '<button id="choose-portal" class="outline">Choose another portal</button>'}</div>`));
  main.querySelector('#open-portal').onclick = () => runAttempt(attempt);
  if (!roomValid) main.querySelector('#choose-portal').onclick = lab03;
}

const pages = {
  start: ['Welcome to the campus portal', 'Use the navigation to find student information and university resources.'],
  home: ['Campus overview', 'Find campus notices and upcoming events here.'],
  courses: ['My courses', 'View your current courses and semester schedule.'],
  documents: ['Student documents', 'Get the example document for this classroom activity.'],
  profile: ['My profile', 'View account preferences and contact information.'],
};

function runAttempt(attempt) {
  let page = 'start';
  let firstMs = null;
  let started;
  let timeout;
  let frame;
  let active = true;
  const path = [];
  const finish = completed => {
    if (!active) return;
    active = false;
    clearTimeout(timeout);
    cancelAnimationFrame(frame);
    const response = { ...attempt, path, firstMs, completed, elapsedMs: performance.now() - started };
    if (roomValid) sessionStorage.setItem('pending-' + room, JSON.stringify(response));
    setTimeout(() => { if (pathFor() === 'lab03') reflection(response); }, 0);
  };
  cleanup = () => { active = false; clearTimeout(timeout); cancelAnimationFrame(frame); };

  function draw(initial) {
    const [heading, copy] = pages[page];
    show(`<section class="task-shell">
      <div class="mission"><strong>Your task</strong> ${task}</div>
      <div class="portal"><div class="portal-head"><span class="campus-mark" aria-hidden="true"></span><span>Campus portal</span><small>Classroom prototype</small></div>
        <nav class="portal-nav" aria-label="Campus portal">${order.map(key => `<button data-page="${key}" ${page === key ? 'aria-current="page"' : ''}>${label(key, attempt.variant)}</button>`).join('')}</nav>
        <div class="portal-page"><h1>${heading}</h1><p>${copy}</p>
        ${page === 'documents' ? '<a class="button campus-download" href="/sample-certificate.txt" download>Download sample certificate</a>' : ''}</div>
      </div>
      <button class="text-button stop">End attempt</button></section>`);
    main.querySelectorAll('[data-page]').forEach(control => control.onclick = () => {
      if (!active || started === undefined) return;
      firstMs ??= performance.now() - started;
      path.push(control.dataset.page);
      page = control.dataset.page;
      draw(false);
    });
    main.querySelector('.stop').onclick = () => { if (started !== undefined) finish(false); };
    const download = main.querySelector('.campus-download');
    if (download) download.onclick = () => finish(true);
    if (initial) {
      frame = requestAnimationFrame(() => {
        started = performance.now();
        timeout = setTimeout(() => finish(false), 90000);
      });
    }
  }
  draw(true);
}

function reflection(attempt) {
  show(panel('Lab 03 · Reflection', attempt.completed ? 'Sample certificate found' : 'Attempt ended', `
    ${attempt.completed ? '<p><a href="/sample-certificate.txt" download>Download the sample again</a></p>' : ''}
    <form><label>How easy was it to find the certificate?
      <select name="ease" required><option value="">Choose one</option><option value="1">1 · Very difficult</option>
        <option value="2">2 · Difficult</option><option value="3">3 · Neutral</option>
        <option value="4">4 · Easy</option><option value="5">5 · Very easy</option></select></label>
      <label>What did you expect to find where you first clicked?
      <textarea name="quote" rows="3" maxlength="140" placeholder="Describe what you expected to see"></textarea></label>
      <p class="minor">Leave out names or personal details. The presenter can show an anonymous quote.</p>
      <p role="alert" class="error"></p><button class="red">${primaryLabel('Save my observation')}</button>
    </form>`));
  main.querySelector('form').onsubmit = async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('button');
    const answers = Object.fromEntries(new FormData(form));
    submit.disabled = true;
    try {
      if (roomValid) {
        await api(endpoint('attempt'), { data: { ...attempt, ...answers, ease: Number(answers.ease) } });
        sessionStorage.removeItem('pending-' + room);
        sessionStorage.setItem('completed-' + room, 'yes');
      }
      if (pathFor() === 'lab03') done();
    } catch (error) {
      report(form, error);
      submit.disabled = false;
    }
  };
}

function done() {
  show(panel('Lab 03 · Complete', 'What would you change?', `
    <div class="bubble">${worksheet}</div>
    <p>${roomValid ? 'Watch the projector to compare the class’s predictions and actual clicks.' : 'Open the example reveal to see how the projector compares paths and results.'}</p>
    <div class="actions">${button(roomValid ? 'Open the worksheet' : 'See the example reveal', roomValid ? '#worksheet' : '#demo', 'red')}
    ${roomValid ? '' : '<button id="choose-portal" class="outline">Choose another portal</button>'}</div>`));
  if (!roomValid) main.querySelector('#choose-portal').onclick = lab03;
}

function classroomLinks(info) {
  const makeLink = (stage, title) => {
    const target = new URL(`/?room=${info.code}#${stage}`, location.origin);
    const qr = `/api/rooms/${info.code}/qr?url=${encodeURIComponent(target.href)}`;
    return `<div class="share-card">
      <a href="${escape(target.href)}" target="_blank" rel="noopener"><img width="112" height="112" src="${escape(qr)}" alt="QR code for ${title}"></a>
      <div><h3>${title}</h3><a href="${escape(target.href)}" target="_blank" rel="noopener">Open student link</a></div>
    </div>`;
  };
  return `<details class="share" open><summary>Student links and QR codes · Class code <strong>${info.code}</strong></summary>
    <div class="share-links">${makeLink('lab02', 'Lab 02 · Five-second test')}${makeLink('lab03', 'Lab 03 · Campus portal')}</div></details>`;
}

function presenter() {
  const saved = localStorage.getItem('interaction-presenter');
  if (saved) return dashboard(JSON.parse(saved));
  show(panel('Presenter', 'Open a classroom', `
    <p>Create a room, share the student QR codes, and reveal the group’s results on the projector.</p>
    <div class="actions"><button id="create-room" class="red">${primaryLabel('Create a classroom')}</button>
    ${button('Preview the example reveal', '#demo', 'outline')}</div><p role="alert" class="error"></p>`));
  main.querySelector('#create-room').onclick = async event => {
    const control = event.currentTarget;
    control.disabled = true;
    try {
      const info = await api('/api/rooms', { data: {} });
      localStorage.setItem('interaction-presenter', JSON.stringify(info));
      if (pathFor() === 'present') dashboard(info);
    } catch (error) {
      if (control.isConnected) main.querySelector('[role="alert"]').textContent = error.message;
      control.disabled = false;
    }
  };
}

function median(values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return '—';
  const middle = Math.floor(sorted.length / 2);
  const value = sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  return (value / 1000).toFixed(1) + ' s';
}

function rate(part, total) {
  return total ? `${part}/${total} · ${Math.round(part / total * 100)}%` : '—';
}

function dots(amount, type) {
  return Array.from({ length: Math.min(amount, 18) }, () => `<i class="${type}"></i>`).join('');
}

function clickBoard(variant, tests, reveal) {
  const completed = tests.filter(item => item.completed);
  const withClicks = tests.filter(item => Number.isFinite(item.firstMs));
  const rated = tests.filter(item => Number.isFinite(item.ease));
  const ease = rated.length ? (rated.reduce((sum, item) => sum + item.ease, 0) / rated.length).toFixed(1) + ' / 5' : '—';
  const rows = order.map(key => {
    const predicted = tests.filter(item => item.predicted === key).length;
    const actual = tests.filter(item => item.first === key);
    return `<li><div class="click-label"><strong>${label(key, variant)}</strong><span>${predicted} predicted${reveal ? ' · ' + actual.length + ' clicked' : ''}</span></div>
      <div class="dot-row" aria-hidden="true">${dots(predicted, 'prediction')}${reveal ? dots(actual.length, 'actual') : ''}</div>
      ${reveal ? `<div class="recover">${actual.length ? `${actual.filter(item => item.completed).length} of ${actual.length} completed after this first click` : ''}</div>` : ''}</li>`;
  }).join('');
  return `<article class="board board-${variant}">
    <header><h2>Portal ${variant}</h2><span>${tests.length} submitted</span></header>
    <ul>${rows}</ul>
    ${reveal ? `<dl class="metrics">
      <div><dt>Correct first click</dt><dd>${rate(tests.filter(item => item.first === 'documents').length, tests.length)}</dd></div>
      <div><dt>Task completed</dt><dd>${rate(completed.length, tests.length)}</dd></div>
      <div><dt>Median first click (${withClicks.length})</dt><dd>${median(withClicks.map(item => item.firstMs))}</dd></div>
      <div><dt>Median completion (${completed.length})</dt><dd>${median(completed.map(item => item.elapsedMs))}</dd></div>
      <div><dt>Mean ease rating (${rated.length})</dt><dd>${ease}</dd></div>
      <div><dt>Ended before first click</dt><dd>${tests.filter(item => !item.first).length}</dd></div>
    </dl>` : ''}
  </article>`;
}

function attemptDetails(tests) {
  if (!tests.length) return '';
  const seconds = ms => Number.isFinite(ms) ? (ms / 1000).toFixed(1) + ' s' : '—';
  return `<details class="attempt-details">
    <summary>View individual attempts (${tests.length})</summary>
    <ol>${tests.map((test, index) => `<li>
      <h3>Attempt ${index + 1} <span>Portal ${test.variant}</span></h3>
      <p class="attempt-path"><strong>Path</strong> ${test.path.length ? test.path.map(key => label(key, test.variant)).join(' → ') : 'No destination selected'}</p>
      <dl><div><dt>Predicted first click</dt><dd>${test.predicted ? label(test.predicted, test.variant) : '—'}</dd></div>
        <div><dt>Actual first click</dt><dd>${label(test.first, test.variant)}</dd></div>
        <div><dt>Time to first click</dt><dd>${seconds(test.firstMs)}</dd></div>
        <div><dt>Outcome</dt><dd>${test.completed ? `Completed · ${seconds(test.elapsedMs)}` : 'Incomplete'}</dd></div>
        <div><dt>Ease rating</dt><dd>${Number.isFinite(test.ease) ? test.ease + ' / 5' : '—'}</dd></div></dl>
      ${test.quote ? `<blockquote>“${escape(test.quote)}”</blockquote>` : ''}</li>`).join('')}</ol></details>`;
}

function comic(tests) {
  const sample = tests.find(item => item.completed && item.first !== 'documents' && item.quote)
    || tests.find(item => item.completed && item.first !== 'documents')
    || tests.find(item => item.completed && item.quote)
    || tests.find(item => item.completed || item.first);
  if (!sample) return '';
  const targetIndex = sample.path.indexOf('documents');
  const middle = sample.first === 'documents' ? 'Found the right section immediately'
    : targetIndex > 0 ? `Reached ${label('documents', sample.variant)} on click ${targetIndex + 1}`
      : sample.path.length > 1 ? 'Continued looking for the certificate' : 'Did not reach the certificate section';
  return `<section class="replay"><div class="replay-head"><h2>Follow one path</h2><span>Anonymous · Portal ${sample.variant}</span></div>
    <ol class="comic">
      <li><span class="comic-shape shape-first" aria-hidden="true"></span><h3>First click</h3><p>${label(sample.first, sample.variant)}</p></li>
      <li><span class="comic-shape shape-middle" aria-hidden="true"></span><h3>${sample.first === 'documents' ? 'On track' : 'Detour'}</h3><p>${middle}</p></li>
      <li><span class="comic-shape shape-last" aria-hidden="true"></span><h3>Outcome</h3><p>${sample.completed ? 'Downloaded the sample' : 'Attempt ended'}</p></li>
    </ol>${sample.quote ? `<blockquote class="bubble">“${escape(sample.quote)}”</blockquote>` : ''}</section>`;
}

function dashboard(info) {
  const demo = !info;
  let results = demo ? fakeData : { attempts: [], impressions: [] };
  let step = 'waiting';
  let tab = 'clicks';
  let active = true;
  let errorText = '';
  let tick;
  cleanup = () => { active = false; clearTimeout(tick); };

  show(`<section class="projector">
    <div class="projector-head"><div>${ribbon(demo ? 'Example results · simulated data' : 'Presenter view · live classroom')}<h1>The classroom reveal</h1></div>
    ${demo ? button('Open presenter', '#present', 'outline') : ''}</div>
    ${demo ? '' : classroomLinks(info)}
    <div class="reveal-actions" role="group" aria-label="Reveal controls">
      <button class="outline" data-reveal="impressions">Reveal Lab 02</button>
      <button class="outline" data-reveal="prediction">Show predictions</button>
      <button class="red" data-reveal="actual">${primaryLabel('Reveal actual clicks')}</button>
    </div>
    <p class="minor projector-status" role="status"></p><div id="results-panel"></div>
  </section>`);
  const root = main.querySelector('.projector');
  const outlet = root.querySelector('#results-panel');

  function update() {
    root.querySelector('.projector-status').textContent = errorText ||
      `${results.impressions.length} first impressions · ${results.attempts.length} submitted portal attempts`;
    root.querySelectorAll('[data-reveal]').forEach(control => {
      const action = control.dataset.reveal;
      control.setAttribute('aria-pressed', String((action === 'impressions' && tab === action) || (tab === 'clicks' && action === step)));
    });
    if (tab === 'impressions') {
      outlet.innerHTML = `<section class="first-impressions"><h2>What the class saw in five seconds</h2>${results.impressions.length ?
        `<div class="impression-cards">${results.impressions.slice(0, 12).map(({ offer, next }) => `<div class="bubble"><strong>${escape(offer)}</strong><p>“${escape(next)}”</p></div>`).join('')}</div>` :
        '<p>First impressions will appear here as students submit.</p>'}</section>`;
    } else if (step === 'waiting') {
      outlet.innerHTML = '<div class="projector-wait"><span class="mark" aria-hidden="true"></span><h2>Where will the first click land?</h2><p>Show predictions once your class is ready to compare.</p></div>';
    } else {
      const revealed = step === 'actual';
      if (!results.attempts.length) {
        outlet.innerHTML = '<div class="projector-wait"><h2>Waiting for student attempts</h2><p>Results appear after students submit their Lab 03 observations.</p></div>';
        return;
      }
      const detailsWereOpen = outlet.querySelector('.attempt-details')?.open;
      outlet.innerHTML = `<div class="chart-legend"><span><i class="prediction"></i> Predicted first click</span>${revealed ? '<span><i class="actual"></i> Actual first click</span>' : ''}</div>
        <div class="boards">${['A', 'B'].map(variant => clickBoard(variant, results.attempts.filter(item => item.variant === variant), revealed)).join('')}</div>
        ${revealed ? comic(results.attempts) + attemptDetails(results.attempts) : ''}`;
      if (revealed && detailsWereOpen) outlet.querySelector('.attempt-details').open = true;
    }
  }
  let selectedControl;
  root.querySelectorAll('[data-reveal]').forEach(control => control.onclick = () => {
    selectedControl = control;
    const action = control.dataset.reveal;
    const showResults = () => {
      if (selectedControl !== control) return;
      tab = action === 'impressions' ? action : 'clicks';
      if (tab === 'clicks') step = action;
      update();
    };
    if (action === 'actual') afterNavySweep(control, showResults);
    else showResults();
  });
  update();
  if (demo) return;

  async function poll() {
    try {
      const fresh = await api(`/api/rooms/${info.code}/results`, { token: info.presenter });
      if (!active) return;
      if (JSON.stringify(results) !== JSON.stringify(fresh) || errorText) {
        results = fresh;
        errorText = '';
        update();
      }
    } catch (error) {
      if (!active) return;
      errorText = error.message;
      update();
    }
    tick = setTimeout(poll, 3500);
  }
  poll();
}

function printWorksheet() {
  show(panel('Field worksheet', 'Test one design change', `
    <p>Use an interface you know, or work from the campus-portal exercise.</p>
    <ol class="worksheet-list">
      <li><span class="worksheet-mark" aria-hidden="true">01</span><div><h2><label for="observation">Observe</label></h2><p id="observation-tip">What did someone actually do or say?</p>
        <textarea id="observation" rows="3" aria-describedby="observation-tip" placeholder="Example: Two of three participants clicked My profile first. One said, ‘I thought my certificate would be there.’"></textarea></div></li>
      <li><span class="worksheet-mark" aria-hidden="true">02</span><div><h2><label for="hypothesis">Understand</label></h2><p id="hypothesis-tip">What label or cue might explain what happened?</p>
        <textarea id="hypothesis" rows="3" aria-describedby="hypothesis-tip" placeholder="Example: My profile sounds like it might contain personal documents. Student services gave students a less specific clue."></textarea></div></li>
      <li><span class="worksheet-mark" aria-hidden="true">03</span><div><h2><label for="change">Design</label></h2><p id="change-tip">What one thing would you change?</p>
        <textarea id="change" rows="3" aria-describedby="change-tip" placeholder="Example: Rename Student services to Certificates. Keep it in the same position."></textarea></div></li>
      <li><span class="worksheet-mark" aria-hidden="true">04</span><div><h2><label for="retest">Test again</label></h2><p id="retest-tip">What would you ask a new participant to do, and what would count as success?</p>
        <textarea id="retest" rows="3" aria-describedby="retest-tip" placeholder="Example: Ask new participants to download the same certificate. Compare how often each label gets the correct first click."></textarea></div></li>
    </ol>
    <button id="print" class="red">${primaryLabel('Print or save as PDF')}</button>`, 'worksheet'));
  const print = main.querySelector('#print');
  print.onclick = () => afterNavySweep(print, () => window.print());
}

function route() {
  cleanup();
  cleanup = () => {};
  const pages = { home, join: joinRoom, lab02, lab03, present: presenter, demo: () => dashboard(null), worksheet: printWorksheet };
  if (room && !roomValid && ['lab02', 'lab03'].includes(pathFor())) return joinRoom();
  (Object.hasOwn(pages, pathFor()) ? pages[pathFor()] : home)();
}

window.addEventListener('hashchange', route);
document.querySelector('.skip').onclick = event => {
  event.preventDefault();
  main.focus();
};
route();

const entrance = document.querySelector('#entrance');
const entranceImage = entrance.querySelector('img');
const entranceCursor = entrance.querySelector('.entrance-cursor');
const entranceMouth = entrance.querySelector('.piece-mouth');
let entranceDeadline;
let exitDeadline;

function closeEntrance() {
  clearTimeout(entranceDeadline);
  clearTimeout(exitDeadline);
  entrance.close();
  entrance.classList.remove('loading', 'playing', 'assembled', 'closing');
}

function revealLab() {
  if (!entrance.open || entrance.classList.contains('closing')) return;
  if (motionPreference.matches) {
    closeEntrance();
    return;
  }
  entrance.classList.add('closing');
  clearTimeout(entranceDeadline);
  exitDeadline = setTimeout(closeEntrance, 760);
}

function playEntrance() {
  if (entrance.open) return;
  if (!motionPreference.matches) entrance.classList.add('loading');
  entrance.showModal();
  const play = () => {
    if (!entrance.open || entrance.classList.contains('closing') || motionPreference.matches) return;
    entrance.classList.add('playing');
  };
  if (!entranceImage.hasAttribute('src')) entranceImage.src = '/nihon-buyo.webp';
  if (entranceImage.complete) play();
  else entranceImage.addEventListener('load', play, { once: true });
  entranceDeadline = setTimeout(revealLab, motionPreference.matches ? 2000 : 4600);
}

entranceMouth.addEventListener('animationend', () => {
  if (entrance.open && !entrance.classList.contains('closing')) entrance.classList.add('assembled');
});
entranceCursor.addEventListener('animationend', revealLab);
entrance.addEventListener('animationend', event => {
  if (event.target === entrance) closeEntrance();
});
entrance.addEventListener('cancel', event => {
  event.preventDefault();
  closeEntrance();
});
document.querySelector('#replay-intro').onclick = playEntrance;

if (pathFor() === 'home' && !motionPreference.matches && !sessionStorage.getItem('lab-entrance-seen')) {
  sessionStorage.setItem('lab-entrance-seen', 'yes');
  playEntrance();
}
