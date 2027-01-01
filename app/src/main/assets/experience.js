// Shared by onboarding, Preferences and the saved shift detail sheet.
const themeMedia = matchMedia('(prefers-color-scheme: dark)');
let onboarding = -1,
  notificationsOn = !!window.Device?.alertsEnabled?.();
const themes = [
  ['system', 'Auto', 'auto'],
  ['light', 'Light', 'sun'],
  ['dark', 'Dark', 'moon'],
];
const leads = [
  ['-1', 'Off'],
  ['0', 'At departure'],
  ['15', '15 minutes before'],
  ['30', '30 minutes before'],
  ['60', '1 hour before'],
  ['120', '2 hours before'],
];
function applyTheme() {
  const mode = state.theme || 'system';
  const dark =
    mode === 'dark' ||
    (mode === 'system' && (device?.systemDark?.() ?? themeMedia.matches));
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  if (device) send('theme', { dark });
  document
    .querySelectorAll('[data-mode]')
    .forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.mode === mode)),
    );
}
themeMedia.addListener(applyTheme);
function modes() {
  return (
    '<div class="modes">' +
    themes
      .map(
        ([k, label, i]) =>
          `<button data-mode="${k}" data-do="mode:${k}" aria-pressed="${(state.theme || 'system') === k}">${icon(i, 17)}${label}</button>`,
      )
      .join('') +
    '</div>'
  );
}
function preferences() {
  modal(
    'Preferences',
    `<h3>Appearance</h3>${modes()}
    <hr class="sep"><h3>Shift reminders</h3>
    <p class="hint">Choose how early to get a reminder before you leave. New shifts use this default. You can change individual reminders in Schedule.</p>
    ${select('defaultLead', 'Default for new shifts', leads, String(state.lead ?? -1))}
    <p class="hint">Android may delay alerts to save power. Keep a separate alarm for time-critical shifts.</p>
    <div id="permission"></div>
    ${btn('Send test notification', 'testAlert', 'soft action', 'bell')}
    ${btn('Android notification settings', 'alertSettings', 'outline action')}
    <hr class="sep">${btn('Replay welcome tour', 'tour', 'outline', 'auto')}
    ${btn('ShiftCheck Pro', 'pro', 'soft action', 'chart')}
    ${btn('Help & privacy', 'help', 'link action')}`,
  );
  $('defaultLead').onchange = (e) => {
    state.lead = +e.target.value;
    persist();
    if (state.lead >= 0 && !notificationsOn) send('alerts');
  };
  showPermission();
}
function showPermission() {
  const el = $('permission');
  if (el)
    el.innerHTML = notificationsOn
      ? '<div class="ok">Notifications allowed</div>'
      : '<div class="note">Notifications are off on this device.</div>' +
        btn('Enable notifications', 'enable', 'outline');
}
function shiftAlert(x) {
  if (x.a * 60000 <= Date.now())
    return '<p class="hint">Reminders are available for future shifts.</p>';
  const lead = x.lead ?? -1;
  return (
    select('shiftLead', 'Remind me before departure', leads, String(lead)) +
    '<p class="hint" id="alarmTime"></p><div id="permission"></div>'
  );
}
function wireAlert(x) {
  if (!$('shiftLead')) return;
  function refresh() {
    const lead = x.lead ?? -1;
    const at = x.a - x.trip - lead;
    $('alarmTime').textContent =
      lead < 0
        ? 'No reminder for this shift.'
        : at * 60000 <= Date.now()
          ? 'Reminder time has passed. An immediate alert may appear.'
          : 'Planned for ' +
            when(Engine.iso(at)) +
            ' at ' +
            time(at) +
            '. Android may delay delivery.';
    if (lead >= 0) showPermission();
    else $('permission').innerHTML = '';
  }
  refresh();
  $('shiftLead').onchange = (e) => {
    x.lead = +e.target.value;
    send('clearAlert', { uid: x.uid });
    persist();
    refresh();
    if (x.lead >= 0 && !notificationsOn) send('alerts');
  };
}
function finishTour() {
  onboarding = -1;
  $('welcome').hidden = true;
  $('welcome').replaceChildren();
  document.body.classList.remove('tour');
  state.intro = true;
  persist();
  window.scrollTo(0, 0);
}
function tour(step) {
  hide();
  onboarding = step;
  document.body.classList.add('tour');
  const [title, copy] = [
    [
      'Is this shift<br>worth your time?',
      'Scan a screenshot or paste an offer. See how much you’ll earn after breaks and extra costs.',
    ],
    [
      'Find the hours<br>that fit.',
      'Include your commute and busy times. If only part of a shift fits, edit a suggested reply before sharing.',
    ],
    [
      'Make it yours.',
      'Choose a look. Save a shift to set a reminder before you leave. You can change both in Preferences.',
    ],
  ][step];
  const root = $('welcome');
  root.hidden = false;
  root.innerHTML = `<div class="tourhead row"><div class="brand">${document.querySelector('header .brand').innerHTML}</div>${btn('Skip', 'finish', 'link')}</div>
    <div class="art art${step}" aria-hidden="true">
      <svg viewBox="0 0 360 320" preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id="ridge" x2="0.3" y2="1"><stop stop-color="#aede9a"/><stop offset="1" stop-color="#358774"/></linearGradient>
      <linearGradient id="night" x2="0" y2="1"><stop stop-color="#122c3a"/><stop offset="1" stop-color="#4d9996"/></linearGradient>
      <path id="pine" d="M0 0l-8 20h4l-9 19h6l-10 20h15v10h4V59h15L7 39h6L4 20h4Z"/></defs>
      <g fill="none" stroke="#f8ffe2" opacity=".23"><circle cx="184" cy="159" r="107"/><circle cx="184" cy="159" r="137"/><circle cx="184" cy="159" r="170"/></g>
      <g fill="#efffc4">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<circle cx="${(i * 47 + 47) % 350}" cy="${((i * 73 + 6) % 132) + 13}" r="${(i % 2) + 1}"/>`).join('')}</g>
      <circle cx="184" cy="152" r="80" fill="#e5ffa4"/>
      <path d="M0 160Q54 128 142 201T360 136V320H0" fill="#77bb91"/>
      <path d="M0 256Q63 186 137 222C227 252 275 115 360 142V320H0" fill="url(#ridge)"/>
      <path d="M0 170C126 172 161 297 360 212V320H0" fill="#236656"/>
      <g fill="#154c43">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<use href="#pine" transform="translate(${257 + 15 * i} ${220 - 5 * i - 9 * (i % 3)}) scale(${0.65 + i * 0.047})"/>`).join('')}<path d="M0 263Q92 206 245 273L360 209V320H0Z"/></g>
      <path d="M0 221C135 320 178 290 360 223V320H0Z" fill="#103b35"/>
      <path d="M135 320C304 259 113 276 193 244C141 279 327 271 208 320" fill="#a3d5a6"/>
      <g fill="#0b302d"><use href="#pine" transform="translate(26 132) scale(1.9)"/><use href="#pine" transform="translate(64 186) scale(1.35)"/></g>
      <path d="M68 91q9-4 15 4 6-9 16-7M270 66q7-3 12 3 5-7 13-5" stroke="#f1ffd1" stroke-width="2" fill="none"/>
      <g transform="translate(142 104) scale(3.5)" fill="none" stroke="#153f35" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[['clock', 'cal', 'bell'][step]]}"/></g></svg>
    </div>
    <div class="tourbody"><div class="dots" aria-label="Step ${step + 1} of 3">${[0, 1, 2].map((n) => '<i class="' + (step === n ? 'current' : '') + '"></i>').join('')}</div>
    <h1>${title}</h1><p>${copy}</p>${step === 2 ? modes() : ''}</div>
    <div class="row foot">${step ? btn(icon('left'), 'prev', 'circle') : ''}${btn((step === 2 ? 'Start checking' : 'Continue') + icon('arrow'), step === 2 ? 'finish' : 'next', 'primary')}</div>`;
  root.querySelector('.circle')?.setAttribute('aria-label', 'Previous step');
  window.scrollTo(0, 0);
}
