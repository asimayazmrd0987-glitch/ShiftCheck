const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../app/src/main/assets/engine.js');
const date = '2026-12-29';
const shift = {
  date,
  start: '17:00',
  end: '21:00',
  rate: 20,
  pause: 0,
  trip: 25,
  home: 25,
  cost: 12,
  min: 0,
};
const run = (offer = {}, busy = []) =>
  engine.evaluate({ ...shift, ...offer }, busy);
const at = (time) => engine.stamp(date, time);
test('full shift, unpaid break and minimum effective rate', () => {
  const r = run({ pause: 30, min: 13 });
  assert.equal(r.kind, 'full');
  assert.equal(r.paid, 210);
  assert.equal(r.gross, 70);
  assert.equal(r.net, 58);
  assert.equal(r.effective, 12);
  assert.equal(r.low, true);
});
test('example fits from 5:15 PM with $63 after costs', () => {
  const r = run({ limit: true, free: '16:50', back: '22:00' });
  assert.equal(r.kind, 'partial');
  assert.deepEqual([r.a, r.b, r.net], [at('17:15'), at('21:00'), 63]);
});
test('travel on both sides can prevent working', () => {
  assert.equal(run({ limit: true, free: '17:00', back: '17:40' }).kind, 'none');
  assert.equal(run({}, [[at('16:30'), at('22:00')]]).kind, 'none');
});
test('exactly touching commute boundaries is allowed', () => {
  assert.equal(
    run({}, [
      [at('16:00'), at('16:35')],
      [at('21:25'), at('22:00')],
    ]).kind,
    'full',
  );
});
test('overlapping calendar events, longest interval wins', () => {
  const r = run({}, [
    [at('18:00'), at('18:45')],
    [at('17:45'), at('18:30')],
  ]);
  assert.deepEqual([r.a, r.b], [at('19:10'), at('21:00')]);
});
test('choose earlier of equal gaps and enforce break', () => {
  const blocks = [[at('18:30'), at('19:30')]];
  assert.equal(run({}, blocks).b, at('18:05'));
  assert.equal(run({ pause: 65 }, blocks).kind, 'none');
});
test('overnight offer crosses year end', () => {
  const r = run({
    date: '2026-12-31',
    start: '22:00',
    end: '02:30',
    pause: 30,
  });
  assert.equal(engine.iso(r.b), '2027-01-01');
  assert.equal(r.paid, 240);
});
test('invalid fields cannot produce a price', () => {
  for (const change of [
    { rate: 0 },
    { cost: -1 },
    { pause: 240 },
    { trip: 0.1 },
    { end: '17:00' },
    { date: '2026-02-30' },
    { rate: NaN },
  ])
    assert.throws(() => run(change));
});
test('currency and Monday boundary separate weekly totals', () => {
  const record = { currency: 'USD', ...shift, ...run() };
  const w = engine.week(
    [
      record,
      { ...record, date: '2026-12-27' },
      { ...record, currency: 'CAD' },
      { ...record, date: '2027-01-03' },
      { ...record, date: '2027-01-04' },
    ],
    date,
    'USD',
  );
  assert.deepEqual(w.days, [0, 240, 0, 0, 0, 0, 240]);
  assert.equal(w.net, 136);
});
test('parse sample and recognized variations', () => {
  const r = engine.parse(
    'Tomorrow\n5:00 PM – 9:00 PM\n$20/hr\n15 min unpaid break',
    date,
  );
  assert.deepEqual(r, {
    date: '2026-12-30',
    ranges: [{ start: '17:00', end: '21:00' }],
    rate: 20,
    pause: 15,
  });
  assert.deepEqual(engine.parse('friday 9–5pm, £20.25 per hour', date), {
    date: '2027-01-01',
    ranges: [{ start: '09:00', end: '17:00' }],
    rate: 20.25,
  });
});
test('extract multiple unique ranges including 24-hour times', () => {
  assert.deepEqual(
    engine.parse(
      '2026-12-31 22:30 to 06:00 or 12 p.m. until 4 pm, 12pm-4pm',
      date,
    ).ranges,
    [
      { start: '22:30', end: '06:00' },
      { start: '12:00', end: '16:00' },
    ],
  );
  assert.deepEqual(engine.parse('2026-12-31, 26:00-30:00').ranges, []);
});
test('daylight saving gaps and actual paid minutes', () => {
  const original = process.env.TZ;
  try {
    process.env.TZ = 'America/New_York';
    assert.throws(() => engine.stamp('2026-03-08', '02:30'));
    assert.equal(
      run({ date: '2026-03-08', start: '01:00', end: '04:00' }).paid,
      120,
    );
    assert.equal(
      run({ date: '2026-11-01', start: '00:00', end: '04:00' }).paid,
      300,
    );
  } finally {
    if (original) process.env.TZ = original;
    else delete process.env.TZ;
  }
});
test('read named months and avoid ambiguous numeric dates', () => {
  assert.equal(
    engine.parse('Wed, Jan 6th, 2027 7am to 11am', date).date,
    '2027-01-06',
  );
  assert.equal(engine.parse('02/03 5pm to 10pm', date).date, undefined);
});
