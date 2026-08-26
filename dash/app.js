import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.112.4/+esm';

const URL_BASE = 'https://hezwfdaiwhuhdubovloz.supabase.co';
const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhlendmZGFpd2h1aGR1Ym92bG96Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY5MTYxNjcsImV4cCI6MjEwMjQ5MjE2N30.touAQLuZ0-l39kv3vSqOhH0fTZPRMWxaMGnQmzS_R-k';

const supabase = createClient(URL_BASE, ANON, {
  auth: { persistSession: false, autoRefreshToken: false }
});

const TZ = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; }
                    catch (e) { return 'UTC'; } })();

const $ = id => document.getElementById(id);
const num = n => (n === null || n === undefined) ? '–' : Number(n).toLocaleString();

function token() { return decodeURIComponent((location.hash || '').replace(/^#/, '')).trim(); }

// ---- the gate -------------------------------------------------------------
$('gate-form').addEventListener('submit', e => {
  e.preventDefault();
  const v = $('gate-input').value.trim();
  if (!v) return;
  $('gate-input').value = '';
  location.hash = encodeURIComponent(v);
  start();
});

// ---- formatting -----------------------------------------------------------
const dayFmt = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
const timeFmt = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

function ago(iso) {
  if (!iso) return '–';
  const then = new Date(iso), mins = Math.round((Date.now() - then) / 60000);
  if (mins < 2) return 'just now';
  if (mins < 60) return mins + 'm ago';
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return hrs + 'h ago';
  const days = Math.round(hrs / 24);
  if (days < 7) return days + 'd ago';
  return dayFmt.format(then);
}

function cell(v, cls) {
  const td = document.createElement('td');
  td.className = 'n' + (cls ? ' ' + cls : '') + (Number(v) === 0 ? ' zero' : '');
  td.textContent = (v === null || v === undefined || v === '') ? '–' : v;
  return td;
}

// ---- paint ----------------------------------------------------------------
function paint(d) {
  const p = d.people || {}, s = d.sittings || {}, a = d.attempts || {},
        v = d.verdicts || {}, w = d.warmups || {}, wl = d.waitlist || {},
        c = d.codes || {}, b = d.entitlements || {}, tc = d.trial_clock || {},
        seeded = d.seeded || {};

  $('t-active').textContent = num(p.active_7d);
  $('t-active-s').textContent = num(p.active_24h) + ' in the last day';

  $('t-sit-today').textContent = num(s.today);
  $('t-sit-today-s').textContent = s.median_minutes_week
    ? 'median ' + s.median_minutes_week + ' min' : ' ';

  $('t-sit-week').textContent = num(s.week);
  $('t-sit-week-s').textContent = num(s.total) + ' all time';

  $('t-att-week').textContent = num(a.week);
  $('t-att-week-s').textContent = num(a.today) + ' today';

  // Warm-ups once telemetry is flowing; theory cards read until then.
  $('t-theory-k').textContent = w.tagged ? 'Warm-ups · week' : 'Theory read · week';
  $('t-theory').textContent = num(w.tagged ? w.week : w.theory_reads_week);
  $('t-theory-s').textContent = num(w.tagged ? w.today : w.theory_reads_today) + ' today';
  $('f-warmups').classList.toggle('hidden', !!w.tagged);

  $('t-wait').textContent = num(wl.total);
  $('t-wait-s').textContent = num(wl.last_7d) + ' this week';

  // verdicts, this week, with all-time alongside
  const r = Number(v.right_week || 0), sh = Number(v.shaky_week || 0), wr = Number(v.wrong_week || 0);
  const tot = r + sh + wr;
  $('v-r').style.width = tot ? (100 * r / tot) + '%' : '0';
  $('v-s').style.width = tot ? (100 * sh / tot) + '%' : '0';
  $('v-w').style.width = tot ? (100 * wr / tot) + '%' : '0';
  $('l-r').textContent = tot ? r + ' · ' + Math.round(100 * r / tot) + '%' : '0';
  $('l-s').textContent = tot ? sh + ' · ' + Math.round(100 * sh / tot) + '%' : '0';
  $('l-w').textContent = tot ? wr + ' · ' + Math.round(100 * wr / tot) + '%' : '0';
  $('l-all').textContent = num(Number(v.right || 0) + Number(v.shaky || 0) + Number(v.wrong || 0));
  $('v-total').textContent = tot ? tot + ' graded this week' : 'nothing graded yet this week';

  const fromTrials = tc.source === 'trials table';
  $('t-trial').textContent = num(tc.running);
  $('t-trial-out').textContent = num(tc.ended);
  $('t-trial-s').textContent = fromTrials ? 'from the trial clock' : 'from first activity';
  $('f-trial').classList.toggle('hidden', fromTrials);

  $('t-codes').textContent = c.wired ? num(c.redeemed) : '–';
  $('t-codes-s').textContent = c.wired
    ? num(c.issued) + ' issued · ' + num(c.live) + ' still live'
    : 'no table yet';
  $('t-codes-tile').classList.toggle('dim', !c.wired);
  $('f-codes').classList.toggle('hidden', !!c.wired);

  $('t-ent').textContent = b.wired ? num(b.open) : '–';
  $('t-ent-s').textContent = b.wired
    ? num(b.from_code) + ' by code · ' + num(b.from_store) + ' by store'
    : 'no table yet';
  $('t-ent-tile').classList.toggle('dim', !b.wired);
  $('f-ent').classList.toggle('hidden', !!b.wired);

  $('f-seeded').textContent = num(seeded.total) + ' from ' + num(seeded.people) +
    (Number(seeded.people) === 1 ? ' person' : ' people');
  $('f-tz').textContent = d.timezone || TZ;

  // testers
  const tb = $('testers'); tb.textContent = '';
  const rows = d.testers || [];
  $('testers-empty').classList.toggle('hidden', rows.length > 0);
  for (const t of rows) {
    const tr = document.createElement('tr');
    const id = document.createElement('td'); id.className = 'id'; id.textContent = t.handle;
    tr.appendChild(id);
    tr.appendChild(cell(t.first_seen ? dayFmt.format(new Date(t.first_seen)) : '–'));
    tr.appendChild(cell(ago(t.last_seen)));
    tr.appendChild(cell(t.days_active));
    tr.appendChild(cell(t.sittings));
    tr.appendChild(cell(t.attempts));
    const graded = Number(t.right_count || 0) + Number(t.shaky_count || 0) + Number(t.wrong_count || 0);
    tr.appendChild(cell(graded ? Math.round(100 * Number(t.right_count) / graded) + '%' : '–'));
    // trial_days_left is 14 on the first day, so the day number is 15 minus it.
    tr.appendChild(cell(t.within_trial_window ? 'day ' + (15 - Number(t.trial_days_left)) : 'over'));
    tb.appendChild(tr);
  }

  // retention
  const rb = $('retention'); rb.textContent = '';
  const cohorts = d.retention || [];
  $('retention-empty').classList.toggle('hidden', cohorts.length > 0);
  for (const co of cohorts) {
    const tr = document.createElement('tr');
    const wk = document.createElement('td');
    wk.textContent = dayFmt.format(new Date(co.cohort_week + 'T00:00:00Z'));
    tr.appendChild(wk);
    tr.appendChild(cell(co.cohort_size));
    const by = co.by_week || {};
    const size = Number(co.cohort_size || 0);
    for (let i = 0; i <= 5; i++) {
      const n = by[String(i)];
      if (n === undefined) { tr.appendChild(cell('')); continue; }
      const pct = size ? Math.round(100 * Number(n) / size) : 0;
      tr.appendChild(cell(n + ' · ' + pct + '%'));
    }
    rb.appendChild(tr);
  }
}

// ---- soft failures --------------------------------------------------------
function trouble(headline, detail) {
  const box = $('trouble');
  box.classList.remove('hidden');
  box.innerHTML = '';
  const b = document.createElement('b'); b.textContent = headline;
  box.appendChild(b);
  if (detail) {
    const p = document.createElement('div');
    p.style.marginTop = '6px';
    p.textContent = detail;
    box.appendChild(p);
  }
}

function readMessage(err) {
  const msg = (err && (err.message || err.hint || '')) + '';
  if (/dash_overview|schema cache|PGRST202|does not exist|404/i.test(msg)) {
    trouble('The dashboard views are not in the database yet.',
            'Apply supabase/migrations/20260826120000_dashboard_read_views.sql, then reload.');
    return;
  }
  if (/not authorized|42501|permission denied|401|JWT/i.test(msg)) {
    trouble('That key did not open anything.',
            'Check the part of the address after the # — or add the key with dashboard-token.sql.example.');
    return;
  }
  trouble('Could not reach the numbers just now.', msg || 'No detail came back.');
}

// ---- loop -----------------------------------------------------------------
let timer = null;

async function load() {
  const t = token();
  if (!t) return;
  $('dot').classList.add('busy');
  try {
    const { data, error } = await supabase.rpc('dash_overview', { p_token: t, p_tz: TZ });
    if (error) throw error;
    $('trouble').classList.add('hidden');
    paint(data);
    $('stamp').textContent = 'read ' + timeFmt.format(new Date());
  } catch (err) {
    readMessage(err);
    $('stamp').textContent = 'last try ' + timeFmt.format(new Date());
  } finally {
    $('dot').classList.remove('busy');
  }
}

function start() {
  if (!token()) {
    $('gate').classList.remove('hidden');
    $('app').classList.add('hidden');
    return;
  }
  $('gate').classList.add('hidden');
  $('app').classList.remove('hidden');
  load();
  if (timer) clearInterval(timer);
  timer = setInterval(load, 30000);
}

window.addEventListener('hashchange', start);
document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
start();
