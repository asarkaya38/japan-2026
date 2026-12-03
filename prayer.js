// Approximate prayer times (Muslim World League: Fajr 18°, Isha 17°; Asr standard/Shafi'i or Hanafi).
// Based on the public-domain PrayTimes.org algorithm. Japan has no DST, so timezone is fixed at +9.
(function () {
  const rad = (d) => (d * Math.PI) / 180;
  const deg = (r) => (r * 180) / Math.PI;
  const fix = (a, b) => { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; };
  const dsin = (d) => Math.sin(rad(d));
  const dcos = (d) => Math.cos(rad(d));
  const dtan = (d) => Math.tan(rad(d));
  const darcsin = (x) => deg(Math.asin(x));
  const darccos = (x) => deg(Math.acos(x));
  const darccot = (x) => deg(Math.atan(1 / x));
  const darctan2 = (y, x) => deg(Math.atan2(y, x));

  function julian(year, month, day) {
    if (month <= 2) { year -= 1; month += 12; }
    const A = Math.floor(year / 100);
    const B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + B - 1524.5;
  }

  function sunPosition(jd) {
    const D = jd - 2451545.0;
    const g = fix(357.529 + 0.98560028 * D, 360);
    const q = fix(280.459 + 0.98564736 * D, 360);
    const L = fix(q + 1.915 * dsin(g) + 0.02 * dsin(2 * g), 360);
    const e = 23.439 - 0.00000036 * D;
    const RA = darctan2(dcos(e) * dsin(L), dcos(L)) / 15;
    const eqt = q / 15 - fix(RA, 24);
    const decl = darcsin(dsin(e) * dsin(L));
    return { decl, eqt };
  }

  function compute(dateStr, lat, lng, opts = {}) {
    const tz = 9;
    const asrFactor = opts.hanafi ? 2 : 1;
    const [y, m, d] = dateStr.split("-").map(Number);
    const jDate = julian(y, m, d) - lng / (15 * 24);

    const midDay = (t) => fix(12 - sunPosition(jDate + t).eqt, 24);
    const sunAngleTime = (angle, t, ccw) => {
      const decl = sunPosition(jDate + t).decl;
      const noon = midDay(t);
      const tt = (1 / 15) * darccos((-dsin(angle) - dsin(decl) * dsin(lat)) / (dcos(decl) * dcos(lat)));
      return noon + (ccw ? -tt : tt);
    };
    const asrTime = (factor, t) => {
      const decl = sunPosition(jDate + t).decl;
      const angle = -darccot(factor + dtan(Math.abs(lat - decl)));
      return sunAngleTime(angle, t);
    };

    let times = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, maghrib: 18, isha: 18 };
    for (let i = 0; i < 2; i++) {
      const p = Object.fromEntries(Object.entries(times).map(([k, v]) => [k, v / 24]));
      times = {
        fajr: sunAngleTime(18, p.fajr, true),
        sunrise: sunAngleTime(0.833, p.sunrise, true),
        dhuhr: midDay(p.dhuhr),
        asr: asrTime(asrFactor, p.asr),
        maghrib: sunAngleTime(0.833, p.maghrib),
        isha: sunAngleTime(17, p.isha),
      };
    }
    const adj = tz - lng / 15;
    const out = {};
    for (const [k, v] of Object.entries(times)) {
      let t = v + adj;
      if (k === "dhuhr") t += 1 / 60;
      if (k === "maghrib") t += 1 / 60;
      t = fix(t + 0.5 / 60, 24);
      const hh = Math.floor(t);
      const mm = Math.floor((t - hh) * 60);
      out[k] = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
    }
    return out;
  }

  window.PrayerTimes = { compute };
})();
