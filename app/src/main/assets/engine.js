// All timestamps are local wall times converted to integer minutes on the UTC timeline.
const Engine = (() => {
  const pad = (n) => String(n).padStart(2, '0');
  const key = (d) =>
    [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
  const day = (date, n = 0) => {
    const d = new Date(date + 'T12:00:00');
    d.setDate(d.getDate() + n);
    return key(d);
  };
  const iso = (m) => key(new Date(m * 60000));
  const stamp = (date, time) => {
    let t = new Date(date + 'T' + time + ':00');
    if (
      !Number.isFinite(+t) ||
      key(t) !== date ||
      pad(t.getHours()) + ':' + pad(t.getMinutes()) !== time
    )
      throw Error('Choose a valid date and local time.');
    return t.getTime() / 60000;
  };
  function bounds(date, start, end) {
    if (!start || !end || start === end)
      throw Error('Choose different start and end times.');
    return [stamp(date, start), stamp(start > end ? day(date, 1) : date, end)];
  }
  const duration = (m) =>
    Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + (m % 60) + 'm' : '');
  function evaluate(o, blocks = []) {
    let [s, e] = bounds(o.date, o.start, o.end),
      l = s,
      h = e;
    const { trip, home, rate, cost, pause, min } = o;
    for (let v of [trip, home, rate, cost, pause, min])
      if (!Number.isFinite(v) || v < 0 || v > 1e7)
        throw Error('Enter valid rates, costs and minutes.');
    if (
      ![trip, home, pause].every(Number.isInteger) ||
      trip > 720 ||
      home > 720
    )
      throw Error('Use whole minutes and trips up to 12 hours.');
    if (rate <= 0) throw Error('Set your hourly rate.');
    if (pause >= e - s) throw Error('Break must be shorter than the shift.');
    if (o.limit) {
      let [a, b] = bounds(o.date, o.free, o.back);
      l = Math.max(a + trip, s);
      h = Math.min(e, b - home);
    }
    let gaps = [[l, h]],
      hits = 0;
    for (let [a, b] of blocks) {
      if (b <= a || a >= e + home || b <= s - trip) continue;
      hits++;
      // A new shift must leave room for both trips around each busy interval.
      gaps = gaps
        .flatMap(([x, y]) => [
          [x, Math.min(y, a - home)],
          [Math.max(x, b + trip), y],
        ])
        .filter(([x, y]) => y > x);
    }
    gaps = gaps
      .filter(([x, y]) => y - x > pause)
      .sort(([a, b], [c, d]) => d - c - (b - a) || a - c);
    if (!gaps.length) return { s, e, hits, kind: 'none', gaps };
    const [a, b] = gaps[0],
      paid = b - a - pause,
      gross = Math.round((rate * paid * 100) / 60) / 100,
      net = Math.round((gross - cost) * 100) / 100;
    const effective = (net * 60) / (b - a + trip + home);
    return {
      s,
      e,
      a,
      b,
      paid,
      gross,
      net,
      effective,
      low: effective < min,
      hits,
      kind: a === s && b === e ? 'full' : 'partial',
      gaps,
    };
  }
  function week(records, date, currency) {
    const d = new Date(date + 'T12:00:00'),
      start = day(date, -((d.getDay() + 6) % 7)),
      end = day(start, 7);
    const days = Array(7).fill(0),
      items = records
        .filter(
          (r) => r.date >= start && r.date < end && r.currency === currency,
        )
        .sort((a, b) => a.a - b.a);
    let gross = 0,
      cost = 0,
      minutes = 0;
    for (const r of items) {
      days[(new Date(r.date + 'T12:00:00').getDay() + 6) % 7] += r.paid;
      gross += r.gross;
      cost += r.cost;
      minutes += r.paid;
    }
    return { start, end, items, days, minutes, gross, cost, net: gross - cost };
  }
  function parse(text, reference = key(new Date())) {
    const src = String(text)
      .slice(0, 12000)
      .replace(/(\d)\s*([ap])\.\s*m\.?/gi, '$1$2m')
      .replace(/[\u2012-\u2015−]/g, '-');
    const result = { ranges: [] };
    const range =
      /\b(\d{1,2})(?::([0-5]\d))?\s*(am|pm)?\s*(?:-|to|until|till)\s*(\d{1,2})(?::([0-5]\d))?\s*(am|pm)?\b/gi;
    const time = (h, m, x) => {
      if (h > 23 || (x && (h < 1 || h > 12))) return null;
      return (
        pad(x ? (h % 12) + (x.toLowerCase() === 'pm' ? 12 : 0) : h) +
        ':' +
        (m || '00')
      );
    };
    for (const m of src.matchAll(range)) {
      let x = m[3],
        y = m[6];
      if (!x && !y && !m[2] && !m[5]) continue;
      if (!x && y)
        x =
          +m[1] % 12 > +m[4] % 12
            ? y.toLowerCase() === 'pm'
              ? 'am'
              : 'pm'
            : y;
      if (x && !y)
        y =
          +m[4] % 12 < +m[1] % 12
            ? x.toLowerCase() === 'pm'
              ? 'am'
              : 'pm'
            : x;
      let start = time(+m[1], m[2], x),
        end = time(+m[4], m[5], y);
      if (
        start &&
        end &&
        start !== end &&
        !result.ranges.some((r) => r.start === start && r.end === end)
      )
        result.ranges.push({ start, end });
      if (result.ranges.length >= 24) break;
    }
    // Numeric dates such as 02/03 are locale-dependent, so keep those for manual review.
    const monthPattern =
      '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
    const english = src.match(
      new RegExp(
        String.raw`\b${monthPattern}\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?\b`,
        'i',
      ),
    );
    let namedDate;
    if (english) {
      const month =
        'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(
          english[1].slice(0, 3).toLowerCase(),
        ) /
          3 +
        1;
      let tentative =
        (english[3] || reference.slice(0, 4)) +
        '-' +
        pad(month) +
        '-' +
        pad(+english[2]);
      // A yearless offer is assumed to be upcoming, including across New Year.
      if (!english[3] && tentative < reference) {
        tentative =
          String(Number(reference.slice(0, 4)) + 1) + tentative.slice(4);
      }
      if (day(tentative) === tentative) namedDate = tentative;
    }
    let match = src.match(/\b(\d{4}-\d\d-\d\d)\b/);
    if (match && day(match[1]) === match[1]) result.date = match[1];
    else if (namedDate) result.date = namedDate;
    else if (/\btomorrow\b/i.test(src)) result.date = day(reference, 1);
    else if (/\btoday\b/i.test(src)) result.date = reference;
    else {
      let w = src.match(
        /\b(sun|mon|tue|wed|thu|fri|sat)(?:day|sday|rsday|nesday|urday)?\b/i,
      );
      if (w)
        result.date = day(
          reference,
          ('sunmontuewedthufrisat'.indexOf(w[1].toLowerCase()) / 3 -
            new Date(reference + 'T12:00:00').getDay() +
            7) %
            7,
        );
    }
    const rates = [
      ...src.matchAll(
        /(?:[$£€₹]\s*)?(\d{1,6}(?:\.\d{1,2})?)\s*(?:\/\s*|per\s+|an\s+)(?:hours?|hrs?|h)\b/gi,
      ),
    ];
    const breaks = [
      ...src.matchAll(
        /\b(\d{1,4}(?:\.\d+)?|one|an?)[ -]*(min(?:ute)?s?|hours?|hrs?|h)[ -]+(?:(unpaid|paid)[ -]+)?breaks?\b/gi,
      ),
    ];
    // Never share dates or pay across separate offers. Ask for a single crop.
    const slots = [...src.matchAll(range)].filter(
      (m) => m[2] || m[3] || m[5] || m[6],
    );
    if (slots.length > 1 || rates.length > 1 || breaks.length > 1) {
      return { ranges: result.ranges, needsSingleOffer: true };
    }
    if (rates.length && +rates[0][1] > 0) result.rate = +rates[0][1];
    if (breaks.length) {
      const [, quantity, unit, type] = breaks[0];
      const minutes =
        (/^h/i.test(unit) ? 60 : 1) *
        (/^(one|an?)$/i.test(quantity) ? 1 : Number(quantity));
      result.pause = /^paid$/i.test(type) ? 0 : minutes;
    }
    return result;
  }
  return { evaluate, parse, key, day, stamp, bounds, duration, week, iso };
})();
if (typeof module !== 'undefined') module.exports = Engine;
