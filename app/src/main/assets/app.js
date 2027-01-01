'use strict';
const $ = (id) => document.getElementById(id),
  esc = (s) =>
    String(s ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
const paths = {
  bell: 'M5 10a7 7 0 0 1 14 0v4l2 4H3l2-4z M10 21q2 2 4 0 M12 1v2',
  auto: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 2v20 M15 5v14 M18 7v10',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 2v2M12 20v2M2 12h2M20 12h2 M5 5l1 1M18 18l1 1M5 19l1-1M18 6l1-1',
  moon: 'M21 13A9 9 0 1 1 11 3a8 8 0 0 0 10 10Z',
  sliders:
    'M3 7h3m6 0h9M3 17h10m6 0h2 M12 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0M19 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  check: 'M5 12l4 4L20 5',
  bolt: 'M13 2L4 14h7l-1 8 10-13h-8z',
  close: 'M6 6l12 12M18 6L6 18',
  plus: 'M12 4v16M4 12h16',
  cal: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2z M7 3v4M17 3v4M3 10h18M8 14h2M14 14h2M8 17h2',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  left: 'M15 6l-6 6 6 6',
  right: 'M9 6l6 6-6 6',
  chart: 'M4 21V10h3v11z M11 21V3h3v18z M18 21v-7h3v7z',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  jobs: 'M4 7H20Q22 7 22 9V18Q22 20 20 20H4Q2 20 2 18V9Q2 7 4 7M8 7V4H16V7M2 12Q12 16 22 12M12 12v4',
  scan: 'M3 8V4Q3 3 4 3H8M16 3H20Q21 3 21 4V8M21 16V20Q21 21 20 21H16M8 21H4Q3 21 3 20V16M2 12H22M7 8H17M7 16H15',
  paste:
    'M9 5H6Q4 5 4 7V19Q4 21 6 21H18Q20 21 20 19V7Q20 5 18 5H15M9 3h6v4H9z M8 12h8M8 16h6',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9c0-4 6-4 6 0 0 3-3 2-3 5M12 17v.2',
  share: 'M12 16V3M7 8l5-5 5 5M4 12v9h16v-9',
  edit: 'M4 16L17 3l4 4-13 13-5 1zM14 6l4 4',
};
const icon = (key, n = 20) =>
  `<svg class="ico" aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`;
const btn = (label, act, cl = 'primary', i = '') =>
  `<button type="button" class="${cl}" data-do="${act}">${i ? icon(i, 18) : ''}${label}</button>`;
const line = (a, b) =>
  `<div class="fieldline"><span>${a}</span><strong>${b}</strong></div>`;
const head = (a, b = '') =>
  `<div class="heading"><h1>${a}</h1>${b ? `<p class="hint">${b}</p>` : ''}</div>`;
const scene = `<svg class="hills" viewBox="0 0 190 144" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">
<defs><linearGradient id="dawn" x2=".1" y2="1"><stop stop-color="#7dd098"/><stop offset="1" stop-color="#214e40"/></linearGradient></defs>
<circle cx="136" cy="53" r="72" fill="none" stroke="#bbedac" opacity=".16"/>
<circle cx="136" cy="53" r="50" fill="none" stroke="#bbedac" opacity=".22"/>
<circle cx="136" cy="53" r="30" fill="#e4ff9e"/>
<path fill="#428565" d="M0 101Q53 18 131 71T200 54V126H0Z"/>
<path fill="url(#dawn)" d="M0 90Q62 110 123 72T198 42V126H0Z"/>
<path fill="#275e4b" d="M0 73Q35 60 120 91T200 89V127H0Z"/>
<path fill="#1c5142" d="M0 132Q56 108 125 103T201 72V149H0Z"/>
<g fill="none" stroke="#b2deb3" opacity=".42"><path d="M0 115Q101 50 202 116M0 124Q110 63 202 125"/><path d="M90 50q6-3 11 1 3-5 9-5M68 32q5-2 9 2 3-5 7-5" stroke-width="2"/></g></svg>`;
const device = window.Device;
let timer, active, previousFocus;
function notice(msg) {
  $('toast').textContent = msg;
  $('toast').hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($('toast').hidden = true), 3500);
}
function send(action, obj = {}) {
  if (device) device.action(action, JSON.stringify(obj));
  else if (action === 'copy' && navigator.clipboard)
    navigator.clipboard
      .writeText(obj.text)
      .then(() => notice('Copied'))
      .catch(() => notice('Select and copy your reply.'));
  else notice('Available inside the Android app.');
}
function modal(title, content) {
  clearTimeout(timer);
  $('toast').hidden = true;
  previousFocus = document.activeElement;
  $('sheet').innerHTML =
    `<div class="row bar"><h2 id="sheetname">${title}</h2><button class="circle" data-do="close" aria-label="Dismiss">${icon('close')}</button></div>${content}`;
  $('overlay').hidden = false;
  document.body.classList.add('busy');
  $('sheet').scrollTop = 0;
  $('sheet').querySelector('button').focus({ preventScroll: true });
}
function hide() {
  $('overlay').hidden = true;
  document.body.classList.remove('busy');
  $('sheet').innerHTML = '';
  if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
}
const today = () => Engine.key(new Date());
const addDay = Engine.day;
const when = (d, opts = { weekday: 'short', month: 'short', day: 'numeric' }) =>
  new Date(d + 'T12:00:00').toLocaleDateString('en-US', opts);
const time = (t) =>
  new Date(t * 60000).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
const span = (a, b) =>
  time(a) +
  ' – ' +
  time(b) +
  (Engine.iso(a) !== Engine.iso(b) ? ' (+1 day)' : '');
const fmt = (amount, currency = offer.currency) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
const dur = Engine.duration;
const id = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const base = {
  name: 'My job',
  currency: 'USD',
  rate: 20,
  trip: 0,
  home: 0,
  cost: 0,
  pause: 0,
  min: 0,
};
let state;
try {
  state = JSON.parse(device ? device.read() : localStorage.getItem('sc1'));
} catch {}
if (!state?.jobs?.length)
  state = {
    jobs: [{ ...base, id: id() }],
    records: [],
    chosen: '',
    demo: true,
  };
let page = 0,
  selected = today(),
  weekDay = today(),
  currency,
  cache = null,
  offer,
  result,
  reading,
  editing;
const job = () =>
  state.jobs.find((j) => j.id === state.chosen) || state.jobs[0];
function persist() {
  let str = JSON.stringify(state);
  try {
    if (device) {
      if (!device.save(str)) throw Error();
    } else localStorage.setItem('sc1', str);
  } catch {
    notice('Storage unavailable. Back up your shifts before closing.');
  }
}
function reset() {
  offer = {
    ...job(),
    date: today(),
    start: '17:00',
    end: '21:00',
    limit: !!state.demo,
    free: '16:50',
    back: '22:00',
  };
  if (state.demo) Object.assign(offer, { trip: 25, home: 25, cost: 12 });
  cache = null;
  editing = null;
  currency = offer.currency;
}
reset();
function input(k, label, type, v, extra = '') {
  return `<label>${label}<input id="${k}" type="${type}" value="${esc(v)}" ${extra}></label>`;
}
const num = (k, label, v, cents = false) =>
  input(
    k,
    label,
    'number',
    v,
    'min="0" step="' +
      (cents ? '0.01' : '1') +
      '" inputmode="' +
      (cents ? 'decimal' : 'numeric') +
      '"',
  );
const select = (k, label, opts, v) =>
  `<label>${label}<select id="${k}">${opts.map(([value, text]) => `<option value="${esc(value)}" ${value === v ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select></label>`;
const currencies = [
  'USD',
  'GBP',
  'CAD',
  'AUD',
  'EUR',
  'NZD',
  'PKR',
  'INR',
  'PHP',
  'BDT',
  'AED',
  'SAR',
  'ZAR',
  'SGD',
  'MYR',
  'MXN',
  'BRL',
  'NGN',
  'CHF',
  'JPY',
];
const unit = (k, v, choices = currencies) =>
  select(
    k,
    'Currency',
    choices.map((x) => [x, x]),
    v,
  );
function navigate(n) {
  page = n;
  hide();
  window.scrollTo(0, 0);
  $('nav').innerHTML = ['Check', 'Schedule', 'Weekly', 'Jobs']
    .map(
      (label, i) =>
        `<button data-do="tab:${i}" class="${page === i ? 'active' : ''}" ${page === i ? 'aria-current="page"' : ''}><span>${icon(['bolt', 'cal', 'chart', 'jobs'][i], 21)}</span>${label}</button>`,
    )
    .join('');
  $('cta').innerHTML = '';
  [check, schedule, report, jobs][page]();
}
function fields(o, k = '') {
  return (
    num(k + 'rate', 'Hourly rate', o.rate, true) +
    unit(k + 'currency', o.currency) +
    num(k + 'pause', 'Unpaid break (min)', o.pause) +
    num(k + 'cost', 'Extra costs', o.cost, true) +
    num(k + 'trip', 'Trip there (min)', o.trip) +
    num(k + 'home', 'Trip back (min)', o.home)
  );
}
function check() {
  $('main').innerHTML =
    `<div class="eyebrow">${state.demo ? 'Try an example' : when(offer.date || today(), { weekday: 'long', month: 'short', day: 'numeric' })}</div><div class="row" style="margin-bottom:16px"><h1>${editing ? 'Edit shift' : 'Check a shift'}</h1>${btn('Reset', 'reset', 'link')}</div>
 <div id="score" aria-live="polite"></div>
 <div class="pair scanrow">${btn('Scan screenshot', 'scan', 'accent', 'scan')}${btn('Paste text', 'paste', 'outline', 'paste')}</div>
 <div class="row"><h2>Shift details</h2>${btn('New job', 'newJob', 'link', 'plus')}</div>
 <div class="card" id="form" style="margin-top:8px">
 ${state.demo && !editing ? '<p id="example" class="hint" style="margin:0 0 10px">Example offer · New times or rates clear sample travel, costs and limits.</p>' : ''}
 ${select('profile', 'Job profile', [...(!offer.id ? [['', offer.name + ' (saved)']] : []), ...state.jobs.map((x) => [x.id, x.name])], offer.id)}
 <div class="fields"><div class="wide">${input('date', 'Shift date', 'date', offer.date)}</div>
 ${input('start', 'Start', 'time', offer.start)}${input('end', 'End', 'time', offer.end)}
 ${fields(offer)}</div><small>Include extra travel, food or childcare costs. An earlier end time means the next day.</small>
 <hr class="sep"><label class="tick">Limit my availability<input id="limit" type="checkbox" ${offer.limit ? 'checked' : ''}></label>
 <div id="limits" ${offer.limit ? '' : 'hidden'}><div class="fields">${input('free', 'Free to leave', 'time', offer.free)}${input('back', 'Must be back', 'time', offer.back)}</div><small>Starts on the shift date. An earlier return time means the next day.</small></div>
 </div>
 <div class="card"><div class="row"><h3>Busy times</h3>${icon('cal')}</div><p class="hint" id="calStatus"></p><div id="calActions"></div></div>
 <div class="card"><h3>Is it worth the trip?</h3><div id="analysis"></div><div class="action">${num('min', 'Minimum per hour including travel', offer.min, true)}</div>
 <p class="hint">Flat rate, before tax. No overtime premiums, tips or deductions. Confirm changes with your employer.</p></div>`;
  $('form').addEventListener('input', changed);
  $('min').oninput = changed;
  update();
}
function changed(e) {
  let f = e.target;
  if (
    state.demo &&
    ['date', 'start', 'end', 'currency', 'rate'].includes(f.id)
  ) {
    offer.limit = false;
    $('limit').checked = false;
    $('limits').hidden = true;
    for (const key of ['trip', 'home', 'cost']) {
      offer[key] = job()[key];
      $(key).value = offer[key];
    }
  }
  if ($('example')) $('example').hidden = true;
  state.demo = false;
  if (f.id === 'profile') {
    if (!f.value) return act('edit:' + editing);
    currency = state.jobs.find((j) => j.id === f.value).currency;
    state.chosen = f.value;
    Object.assign(offer, job());
    persist();
    check();
    return;
  }
  offer[f.id] =
    f.type === 'checkbox'
      ? f.checked
      : f.type === 'number'
        ? f.valueAsNumber
        : f.value;
  if (f.id === 'limit') $('limits').hidden = !offer.limit;
  if (f.id === 'date') cache = null;
  document.querySelector('.eyebrow').textContent = when(offer.date || today(), {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
  if (f.id === 'currency') currency = offer.currency;
  update();
}
function blocks() {
  return state.records
    .filter((r) => r.uid !== editing)
    .map((r) => [r.a - r.trip, r.b + r.home])
    .concat(cache?.blocks || []);
}
function update() {
  if (page !== 0) return;
  const o = offer;
  $('calStatus').textContent = cache
    ? 'Checked device calendar · ' +
      cache.blocks.length +
      ' busy periods in the date window. Refresh after changes.'
    : 'Saved shifts are checked automatically. Optionally read busy times from visible device calendars for this offer.';
  $('calActions').innerHTML =
    btn(
      cache ? 'Refresh calendar' : 'Check my calendar',
      'busy',
      'soft action',
      'cal',
    ) + (cache ? btn('Clear calendar check', 'uncal', 'link') : '');
  let r;
  try {
    r = Engine.evaluate(o, blocks());
    result = r;
  } catch (err) {
    result = null;
    $('score').innerHTML = '<div class="note">' + esc(err.message) + '</div>';
    $('analysis').innerHTML = '';
    $('cta').innerHTML = '';
    return;
  }
  const no = r.kind === 'none',
    partial = r.kind === 'partial';
  let tag = no
    ? 'Timing conflict'
    : partial
      ? 'Partial shift'
      : 'Full shift fits';
  $('score').innerHTML =
    `<div class="hero">${scene}<div class="tag ${r.kind}">${icon(no ? 'close' : partial ? 'clock' : 'check', 15)}${tag}</div>
 <div class="money" ${no ? 'style="font-size:30px"' : ''}>${no ? 'No room' : fmt(r.net)}</div>
 <div class="sub">${no ? 'Check your busy times or availability.' : 'After costs · before tax'}</div>
 <div class="details">${icon('clock', 17)}${no ? 'No available work period' : span(r.a, r.b)}</div>
 <div class="rail">${no ? '' : `<i style="margin-left:${(100 * (r.a - r.s)) / (r.e - r.s)}%;width:${(100 * (r.b - r.a)) / (r.e - r.s)}%"></i>`}</div>
 <div class="legend"><span>${time(r.s)}</span><span>${no ? 'Unavailable' : dur(r.paid) + ' paid'}</span><span>${time(r.e)}</span></div>
 ${partial ? '<div class="hint">Confirm the shorter shift before accepting.</div>' : ''}</div>`;
  $('analysis').innerHTML = no
    ? '<p class="hint">There is no continuous window longer than your break. Review travel, calendar and other shifts.</p>'
    : line('Gross pay', fmt(r.gross)) +
      line('Extra costs', fmt(o.cost)) +
      line('Time including travel', dur(r.b - r.a + o.trip + o.home)) +
      line('Value per hour', fmt(r.effective)) +
      `<p class="hint">Leave at ${time(r.a - o.trip)} · Back at ${time(r.b + o.home)}.</p>` +
      (r.low
        ? '<p class="note">Below your minimum after costs and travel. Consider asking for a higher rate or a longer shift.</p>'
        : '');
  $('cta').innerHTML = btn(
    `<span>${no ? 'Draft a decline' : editing ? 'Review changes' : 'Review & reply'}</span><span>${no ? '' : fmt(r.net)} ${icon('arrow', 18)}</span>`,
    'review',
  );
}

function review() {
  const r = result,
    o = offer;
  if (!r) return;
  active = { ...o, ...r };
  const no = r.kind === 'none',
    part = r.kind === 'partial';
  const date = when(Engine.iso(no ? r.s : r.a));
  const reply = no
    ? `Thanks for checking. I can’t cover this shift on ${date}.`
    : part
      ? `I can work ${date} from ${span(r.a, r.b)}. Would those hours work for you?`
      : `Thanks! I can cover ${date} from ${span(r.a, r.b)}.`;
  const counter =
    !no && r.low
      ? Math.ceil(
          ((o.min * (r.b - r.a + o.trip + o.home) + 60 * o.cost) * 100) /
            r.paid,
        ) / 100
      : null;
  let explain = part
    ? 'This is the longest available window. ' +
      (r.a > r.s ? 'Start ' + dur(r.a - r.s) + ' later. ' : '') +
      (r.b < r.e ? 'Finish ' + dur(r.e - r.b) + ' earlier. ' : '') +
      'Confirm the new hours and break with your manager.'
    : no
      ? 'Travel, your availability or other commitments prevent this shift.'
      : 'The offer fits the times checked.';
  modal(
    'Review shift',
    `<h3>${esc(o.name)} · ${date}</h3>
 <p class="hint">${explain}</p>
 ${line('Offered', span(r.s, r.e))}
 ${
   no
     ? ''
     : line('Can cover', span(r.a, r.b)) +
       line('Paid time', dur(r.paid)) +
       line('After costs, before tax', fmt(r.net)) +
       line('Including travel', fmt(r.effective) + '/hr') +
       (r.low
         ? '<p class="note">At these hours, ask for at least ' +
           fmt(counter) +
           '/hr to reach your minimum after costs and travel.</p>'
         : '')
 }
 <p class="hint">${r.hits} busy periods intersect this offer. ${cache ? 'Calendar checked.' : 'Device calendar excluded.'}</p>
 <hr class="sep"><label>Edit your reply<textarea id="reply" maxlength="2000" rows="3">${esc(counter ? `I could cover ${date} from ${span(r.a, r.b)}. Could you offer ${fmt(counter)}/hr for those hours?` : reply)}</textarea></label>
 <div class="pair action">${btn('Copy', 'copy', 'outline', 'paste')}${btn('Share', 'share', 'soft', 'share')}</div>
 ${no ? '' : btn(editing ? 'Save changes' : part ? 'Save confirmed hours' : 'Save shift', 'commit', 'primary action', 'check')}
 <p class="hint">Set your shift reminder after saving. Sharing opens another app. Saving adds a shift to this phone only. ${editing ? 'Update any exported calendar events separately.' : ''}</p>`,
  );
}
function commit() {
  const r = active;
  if (!r || r.kind === 'none') return;
  const rec = {
    uid: editing || id(),
    lead: r.a * 60000 > Date.now() ? (r.lead ?? state.lead ?? -1) : -1,
    id: r.id,
    name: r.name,
    rate: r.rate,
    currency: r.currency,
    cost: r.cost,
    trip: r.trip,
    home: r.home,
    min: r.min,
    pause: r.pause,
    date: Engine.iso(r.a),
    a: r.a,
    b: r.b,
    paid: r.paid,
    gross: r.gross,
  };
  if (editing) send('clearAlert', { uid: editing });
  state.records = state.records.filter((x) => x.uid !== rec.uid).concat(rec);
  state.demo = false;
  persist();
  selected = rec.date;
  weekDay = selected;
  reset();
  currency = rec.currency;
  navigate(1);
  details(rec.uid);
}
const item = (r) =>
  btn(
    `<span>${esc(r.name)}<small>${when(r.date)} · ${span(r.a, r.b)}</small></span><span>${fmt(r.gross - r.cost, r.currency)} ${icon('right', 15)}</span>`,
    'item:' + r.uid,
    'item',
  );
function schedule() {
  let first = selected.slice(0, 7) + '-01',
    offset = (new Date(first + 'T12:00:00').getDay() + 6) % 7;
  let days = new Date(+first.slice(0, 4), +first.slice(5, 7), 0).getDate();
  let items = state.records
    .filter((x) => x.date === selected)
    .sort((a, b) => a.a - b.a);
  let grid =
    'MTWTFSS'
      .split('')
      .map((x) => '<small>' + x + '</small>')
      .join('') + '<div></div>'.repeat(offset);
  for (let i = 0; i < days; i++) {
    const d = addDay(first, i);
    grid += btn(
      i + 1,
      'day:' + d,
      (d === selected ? 'chosen ' : '') +
        (d === today() ? 'today ' : '') +
        (state.records.some((x) => x.date === d) ? 'has' : ''),
    );
  }
  const future = state.records
    .filter((x) => x.date > selected)
    .sort((a, b) => a.a - b.a)
    .slice(0, 5);
  $('main').innerHTML =
    head('Schedule', 'Your saved shifts by start date.') +
    `<div class="card"><div class="row"><button aria-label="Previous month" class="circle" data-do="month:-1">${icon('left')}</button><h2>${when(first, { month: 'long', year: 'numeric' })}</h2><button class="circle" aria-label="Next month" data-do="month:1">${icon('right')}</button></div><div class="month">${grid}</div></div>
 <div class="row title"><h2>${when(selected)}</h2>${btn('Today', 'day:' + today(), 'link')}</div>
 <div class="card">${items.map(item).join('') || '<div class="empty">No shifts saved for this date.</div>'}</div>
 ${future.length ? '<h2 class="title">Coming up</h2><div class="card">' + future.map(item).join('') + '</div>' : ''}`;
  $('cta').innerHTML = btn(
    'Check a shift · ' + when(selected),
    'newShift',
    'primary',
    'plus',
  );
}
function details(uid) {
  const x = state.records.find((r) => r.uid === uid);
  if (!x) return;
  modal(
    'Saved shift',
    `<h2>${esc(x.name)}</h2><p class="hint">${when(x.date)} · ${span(x.a, x.b)}</p>
 ${line('Paid time', dur(x.paid)) + line('Unpaid break', x.pause + ' min') + line('Gross', fmt(x.gross, x.currency)) + line('Extra costs', fmt(x.cost, x.currency)) + line('Before tax', fmt(x.gross - x.cost, x.currency))}
 <hr class="sep"><h3 class="alarmHeading">${icon('bell')} Shift reminder</h3>${shiftAlert(x)}
 <hr class="sep">${btn('Add to calendar', 'export:' + uid, 'soft', 'cal')}<p class="hint">Confirm in your calendar app. This creates an independent event. Avoid exporting the same shift twice.</p>
 <div class="pair action">${btn('Edit', 'edit:' + uid, 'outline', 'edit')}${btn('Remove', 'delete:' + uid, 'danger')}</div>`,
  );
  wireAlert(x);
}
function report() {
  const w = Engine.week(state.records, weekDay, currency);
  const amounts = [
    ...new Set([
      currency,
      ...state.records.map((x) => x.currency),
      ...state.jobs.map((j) => j.currency),
    ]),
  ];
  const peak = Math.max(...w.days, 1);
  $('main').innerHTML =
    head(
      'Weekly report',
      'Planned earnings by shift start date, Monday to Sunday.',
    ) +
    `<div class="row"><button data-do="week:-7" aria-label="Previous week" class="circle">${icon('left')}</button><b>${when(w.start, { day: 'numeric', month: 'short' })} – ${when(addDay(w.end, -1), { day: 'numeric', month: 'short', year: 'numeric' })}</b><button data-do="week:7" aria-label="Next week" class="circle">${icon('right')}</button></div>
 <div class="row" style="margin:12px 0">${unit('weekUnit', currency, amounts)}${btn('This week', 'thisWeek', 'link')}</div>
 <div class="hero">${scene}<div class="tag">${w.items.length} shift${w.items.length === 1 ? '' : 's'}</div>
 <div class="money">${fmt(w.net, currency)}</div><div class="sub">After costs · before tax</div></div>
 <div class="card"><div class="row"><h2>Paid hours</h2><b>${dur(w.minutes)}</b></div>
 <div class="chart">${w.days.map((m, i) => `<div>${+(m / 60).toFixed(1)}<b class="${m === peak ? 'peak' : ''}" style="height:${(m * 105) / peak}px"></b>${'MTWTFSS'[i]}</div>`).join('')}</div>
 ${line('Gross pay', fmt(w.gross, currency)) + line('Extra costs', fmt(w.cost, currency))}
 <p class="hint">Estimates use saved shifts. Currencies are kept separate.</p></div>
 ${insights(w)}
 <div class="card"><h2>By job</h2>${
   [...new Set(w.items.map((r) => r.name))]
     .map((n) =>
       line(
         esc(n),
         fmt(
           w.items
             .filter((i) => i.name === n)
             .reduce((t, x) => t + x.gross - x.cost, 0),
           currency,
         ),
       ),
     )
     .join('') || '<p class="hint">Save an offer to start this report.</p>'
 }</div>
 ${w.items.length ? '<div class="card">' + w.items.map(item).join('') + '</div>' + btn('Share summary', 'summary', 'soft action', 'share') : ''}`;
  $('weekUnit').onchange = (e) => {
    currency = e.target.value;
    report();
  };
}
function jobs() {
  $('main').innerHTML =
    head(
      'Job profiles',
      'Save different rates, breaks and travel costs for each workplace.',
    ) +
    '<div class="card">' +
    state.jobs
      .map((j) =>
        btn(
          `<span>${esc(j.name)}<small>${j.currency} · ${fmt(j.rate, j.currency)}/hr · ${j.trip + j.home} min travel</small></span>${icon('edit')}`,
          'job:' + j.id,
          'item',
        ),
      )
      .join('') +
    '</div>' +
    '<p class="hint">Select your job in Check. Saved shifts keep their original earnings when you update a profile.</p>' +
    btn('Add a job', 'newJob', 'primary action', 'plus') +
    '<div class="card"><h3>On this device</h3>' +
    line('Saved shifts', state.records.length) +
    btn('Appearance & reminders', 'prefs', 'soft action', 'bell') +
    btn('Help & privacy', 'help', 'outline action', 'help') +
    btn('Erase local data', 'erase', 'link action') +
    '</div>';
}
function jobModal(k) {
  let j = state.jobs.find((x) => x.id === k) || {
    ...base,
    name: '',
    cost: 0,
    trip: 0,
    home: 0,
    currency: offer.currency,
  };
  modal(
    k ? 'Edit job' : 'New job',
    input(
      'name',
      'Job name',
      'text',
      j.name,
      'maxlength="42" placeholder="e.g. City Coffee"',
    ) +
      '<div class="fields">' +
      fields(j, 'j') +
      '</div>' +
      num('jmin', 'Minimum value per hour including travel', j.min, true) +
      btn('Save profile', 'profile:' + (k || ''), 'primary action', 'check') +
      (k && state.jobs.length > 1
        ? btn('Delete profile', 'drop:' + k, 'link action')
        : ''),
  );
}
function saveJob(k) {
  const name = $('name').value.trim();
  if (!name) return notice('Add a job name.');
  if (
    state.jobs.some(
      (j) => j.id !== k && j.name.toLowerCase() === name.toLowerCase(),
    )
  )
    return notice('Choose a different job name.');
  let j = { id: k || id(), name, currency: $('jcurrency').value };
  for (let key of ['rate', 'min', 'cost', 'trip', 'home', 'pause']) {
    let f = $('j' + key);
    if (
      !f.checkValidity() ||
      !Number.isFinite(f.valueAsNumber) ||
      f.valueAsNumber > 1e7
    )
      return notice('Check your rates and minutes.');
    j[key] = f.valueAsNumber;
  }
  if (j.pause > 1439 || j.trip > 720 || j.home > 720 || !j.rate)
    return notice('Enter a positive rate and check the minutes.');
  if (k) state.jobs = state.jobs.map((x) => (x.id === k ? j : x));
  else state.jobs.push(j);
  if (state.demo) offer.limit = false;
  state.demo = false;
  state.chosen = j.id;
  persist();
  if (page === 0) {
    Object.assign(offer, j);
    currency = j.currency;
    hide();
    check();
  } else {
    reset();
    navigate(3);
  }
  notice('Job saved');
}
function paste(text = '') {
  modal(
    'Read an offer',
    `<p class="hint">Paste one shift message or scan a cropped screenshot. English times work best. Check the date, AM/PM, rate and breaks before using a result.</p>
 <label class="action">Offer text<textarea id="source" rows="5" maxlength="12000" placeholder="Tomorrow 5 PM – 9 PM, $20/hr">${esc(text.slice(0, 12000))}</textarea></label>
 <div class="pair action">${btn('Scan image', 'scan', 'soft', 'scan')}${btn('Find times', 'parse', 'primary', 'clock')}</div><div id="detected"></div>`,
  );
  if (text) parse();
}
function parse() {
  const raw = $('source').value;
  reading = Engine.parse(raw);
  const out = $('detected');
  if (reading.needsSingleOffer) {
    out.innerHTML =
      '<p class="note">Several times, rates or breaks found. Keep just one offer in the text above, then tap Find times again.</p>';
    $('source').oninput = () => (out.innerHTML = '');
    out.scrollIntoView({ block: 'nearest' });
    return;
  }
  if (!reading.ranges.length) {
    out.innerHTML =
      '<p class="note">No clear shift found. Try “5 PM to 9 PM” or “17:00–21:00”. You can edit the text above.</p>';
    return;
  }
  const d = reading.date || offer.date || today();
  out.innerHTML = `<p class="note">Choose one time range. ${reading.date ? 'Verify the suggested date.' : 'No clear date. Check the date below.'} ${reading.rate ? 'Check the rate and currency.' : 'Using your current rate.'} ${state.demo ? 'Sample travel and costs will be cleared.' : 'Other offer settings stay as entered.'}</p>
 <div class="fields"><div class="wide">${input('scanDate', 'Shift date', 'date', d)}</div>${num('scanRate', 'Rate · ' + offer.currency, reading.rate ?? offer.rate, true)}${num('scanBreak', 'Break (min)', reading.pause ?? offer.pause)}</div>
 <div>${reading.ranges.map((v, i) => btn('Use ' + span(...Engine.bounds('2026-01-15', v.start, v.end)), 'use:' + i, 'outline action', 'clock')).join('')}</div>`;
  $('source').oninput = () => (out.innerHTML = '');
  out.scrollIntoView({ block: 'nearest' });
}
function askCal() {
  if (!offer.date) return notice('Choose a valid date.');
  const date = offer.date;
  send('busy', {
    key: date,
    start: Engine.stamp(addDay(date, -1), '00:00') * 60000,
    end: Engine.stamp(addDay(date, 3), '00:00') * 60000,
  });
}
window.receive = (kind, data) => {
  if (kind === 'billing') return billingUpdate(data);
  if (kind === 'limit') { showPro(); return notice('Five scans used today. Paste or type another offer for free.'); }
  if (kind === 'systemTheme') return applyTheme();
  if (kind === 'alerts') {
    notificationsOn = data === 'on';
    if (!$('shiftLead') || +$('shiftLead').value >= 0) showPermission();
    return;
  }
  if (kind === 'shift') {
    if (onboarding >= 0) finishTour();
    const r = state.records.find((x) => x.uid === data);
    if (!r) return preferences();
    selected = r.date;
    navigate(1);
    return details(r.uid);
  }
  if (kind === 'text' && onboarding >= 0) finishTour();
  if (kind === 'scanning') {
    notice('Reading screenshot on this phone…');
    return;
  }
  if (kind === 'text') {
    clearTimeout(timer);
    $('toast').hidden = true;
    if (page !== 0) navigate(0);
    paste(data);
    if (!data) notice('No text found. Try a clearer image.');
    return;
  }
  if (kind === 'calendar') {
    if (data[0] !== offer.date || page !== 0) return;
    cache = {
      blocks: data
        .slice(1)
        .map(([a, b]) => [Math.floor(a / 60000), Math.ceil(b / 60000)]),
    };
    update();
    notice('Schedule checked against visible calendars.');
    return;
  }
  if (kind === 'calendarError') {
    cache = null;
    update();
  }
  notice(data);
};
function confirmBox(title, description, act) {
  modal(
    title,
    `<p>${description}</p>${btn('Confirm', act, 'danger action')}${btn('Cancel', 'close', 'outline action')}`,
  );
}
function help() {
  modal(
    'Using ShiftCheck',
    `<h3>1 · Enter the offer</h3><p class="hint">Choose a job, scan a cropped image or paste a message. The app accepts Latin-script screenshots and looks for English dates and times. Use ISO dates like 2027-03-16. Review every field. A weekday means its next occurrence, including today.</p>
 <h3 class="action">2 · Check your time</h3><p class="hint">Enter round-trip travel as two one-way trips. Limit availability to set your earliest departure and latest return. Saved shifts block their own travel too. The green bar is possible work time and the striped portion is unavailable.</p>
 <p class="hint">Calendar checks are optional snapshots. Busy and tentative events on visible calendars count, including all-day events. Refresh after edits. Times use this device’s local zone. Check daylight saving changes and late-night travel manually.</p>
 <h3 class="action">3 · Reply and save</h3><p class="hint">Review the longest continuous window, keeping your whole unpaid break. Your target compares earnings after costs to all time including travel and breaks. Share a draft or save confirmed hours. Exports open the calendar editor and stay separate from saved shifts.</p>
 <h3 class="action">Reminders</h3><p class="hint">Tap the sliders in the top bar to set a default or test notifications. To change a single shift, open Schedule and tap the shift. Reminders count back from departure. Android may deliver late. Reopen the app after a force stop.</p>
 <h3 class="action">Privacy</h3><p class="hint">No ShiftCheck account or ads. ML Kit reads the image on your device. ShiftCheck stores profiles and shifts in app-private preferences. It does not store the screenshot, pasted text or calendar snapshot on disk. Remove all local records in Jobs. Manage calendar access in Android settings. Shared messages, copied text and exported events leave the app.</p>
 <p class="hint">ShiftCheck 1.2 · Google Play handles purchases. Reports you save remain outside the app until you delete them.</p>`,
  );
}

function act(action) {
  if (action === 'pro') return showPro();
  if (action === 'openWeekly') return navigate(2);
  if (action === 'manage' || action === 'restore') return send(action);
  if (action.startsWith('buy:')) return send('buy',{id:action.slice(4)});
  if (action.startsWith('file:')) return saveReport(action.slice(5));
  const [name, k] = action.split(':'),
    r = state.records.find((x) => x.uid === k);
  switch (name) {
    case 'prefs':
      return preferences();
    case 'mode':
      state.theme = k;
      applyTheme();
      return persist();
    case 'testAlert':
      return send('alerts', { test: true });
    case 'enable':
      return send('alerts');
    case 'alertSettings':
      return send('settings');
    case 'tour':
      return tour(0);
    case 'next':
      return tour(onboarding + 1);
    case 'prev':
      return tour(onboarding - 1);
    case 'finish':
      return finishTour();
    case 'help':
      return help();
    case 'tab':
      return navigate(+k);
    case 'reset':
      state.demo = false;
      reset();
      persist();
      return navigate(0);
    case 'close':
      return hide();
    case 'newJob':
      return jobModal();
    case 'job':
      return jobModal(k);
    case 'profile':
      return saveJob(k);
    case 'drop':
      return confirmBox(
        'Remove job?',
        'Shifts already saved will remain in your reports.',
        'removeJob:' + k,
      );
    case 'removeJob':
      if (state.jobs.length > 1) {
        state.jobs = state.jobs.filter((x) => x.id !== k);
        state.chosen = state.jobs[0].id;
        persist();
        reset();
      }
      return navigate(3);
    case 'scan':
      return send('scan');
    case 'paste':
      return paste();
    case 'parse':
      return parse();
    case 'use': {
      let rate = $('scanRate').valueAsNumber,
        pause = $('scanBreak').valueAsNumber,
        date = $('scanDate').value;
      if (!date || !(rate > 0) || !(pause >= 0) || !Number.isInteger(pause))
        return notice('Check date, rate and break.');
      if (state.demo) {
        state.demo = false;
        reset();
        persist();
      }
      Object.assign(offer, reading.ranges[+k], { date, rate, pause });
      state.demo = false;
      cache = null;
      navigate(0);
      return notice('Check the imported offer before saving.');
    }
    case 'busy':
      return askCal();
    case 'uncal':
      cache = null;
      return update();
    case 'review':
      return review();
    case 'copy':
    case 'share':
      return send(name, { text: $('reply').value });
    case 'commit':
      return commit();
    case 'item':
      return details(k);
    case 'edit': {
      const clock = (m) => {
        let d = new Date(m * 60000);
        return [d.getHours(), d.getMinutes()]
          .map((a) => String(a).padStart(2, '0'))
          .join(':');
      };
      reset();
      editing = k;
      Object.assign(offer, r, {
        start: clock(r.a),
        end: clock(r.b),
        limit: false,
      });
      if (!state.jobs.some((j) => j.id === r.id)) offer.id = '';
      return navigate(0);
    }
    case 'delete':
      return confirmBox(
        'Remove this shift?',
        'This removes the saved shift and its earnings. Any exported calendar event stays in your calendar.',
        'remove:' + k,
      );
    case 'remove':
      send('clearAlert', { uid: k });
      state.records = state.records.filter((x) => x.uid !== k);
      if (editing === k) reset();
      persist();
      return navigate(page);
    case 'export':
      return send('add', {
        title: 'Shift · ' + r.name,
        start: r.a * 60000,
        end: r.b * 60000,
      });
    case 'day':
      selected = k;
      return schedule();
    case 'month': {
      let d = new Date(selected + 'T12:00:00');
      d.setDate(1);
      d.setMonth(d.getMonth() + Number(k));
      selected = Engine.key(d);
      return schedule();
    }
    case 'week':
      weekDay = addDay(weekDay, +k);
      return report();
    case 'thisWeek':
      weekDay = today();
      return report();
    case 'summary': {
      const w = Engine.week(state.records, weekDay, currency);
      return send('share', {
        text: `ShiftCheck · ${w.start} – ${addDay(w.end, -1)}\n${w.items.length} shifts · ${dur(w.minutes)} paid\nGross ${fmt(w.gross, currency)} · Costs ${fmt(w.cost, currency)}\nEstimated before tax ${fmt(w.net, currency)} ${currency}`,
      });
    }
    case 'newShift':
      state.demo = false;
      reset();
      offer.date = selected;
      return navigate(0);
    case 'erase':
      return confirmBox(
        'Erase all app data?',
        'This permanently removes saved jobs and shifts from ShiftCheck. Calendar exports will remain.',
        'eraseAll',
      );
    case 'eraseAll':
      send('clearAll');
      reading = active = null;
      state = {
        jobs: [{ ...base, id: id() }],
        records: [],
        chosen: '',
        demo: true,
      };
      persist();
      reset();
      state.intro = true;
      applyTheme();
      persist();
      selected = weekDay = today();
      return navigate(0);
  }
}
$('help').innerHTML = icon('help');
$('help').dataset.do = 'help';
$('prefs').innerHTML = icon('sliders');
window.goBack = () => {
  if (onboarding >= 0) {
    if (onboarding) tour(onboarding - 1);
    else finishTour();
    return true;
  }
  if (!$('overlay').hidden) {
    hide();
    return true;
  }
  if (page !== 0) {
    navigate(0);
    return true;
  }
  return false;
};
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') window.goBack();
});
document.addEventListener('click', (e) => {
  if (e.target === $('overlay')) {
    hide();
    return;
  }
  let b = e.target.closest('button[data-do]');
  if (b) act(b.dataset.do);
});
navigate(0);
applyTheme();
if (!state.intro) tour(0);
