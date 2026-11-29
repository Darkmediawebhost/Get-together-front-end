import { FormEvent, ReactNode, useEffect, useMemo, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { EventInfo, Pass, api, errorText, fieldMessage, formatDay } from '../api';

const PASS_KEY = 'pjg-pass';

export function savePass(pass: Pass) {
  sessionStorage.setItem(PASS_KEY, JSON.stringify(pass));
}

export function readPass(): Pass | null {
  const raw = sessionStorage.getItem(PASS_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Pass;
  } catch {
    return null;
  }
}

export function PublicShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="site">
      <header className="site-header">
        <Link className="wordmark" to="/" onClick={() => setOpen(false)}>
          Padubidri <strong>Mohabbath</strong>
        </Link>
        <button className="menu-btn" type="button" aria-label="Menu" onClick={() => setOpen((value) => !value)}>
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
        <nav className={open ? 'is-open' : ''} aria-label="Site">
          <NavLink to="/" end onClick={() => setOpen(false)}>Home</NavLink>
          <a href="/#about" onClick={() => setOpen(false)}>About</a>
          <a href="/#details" onClick={() => setOpen(false)}>Event details</a>
          <NavLink to="/register" onClick={() => setOpen(false)}>Register now</NavLink>
          <NavLink to="/admin" onClick={() => setOpen(false)}>Staff</NavLink>
        </nav>
      </header>
      {children}
      <footer className="site-footer">
        <span>Padubidri Mohabbath · Family Get-together 2026</span>
        <span>03 December 2026</span>
      </footer>
    </div>
  );
}

function useEvent() {
  const [info, setInfo] = useState<EventInfo | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api<EventInfo>('/api/event-info').then(setInfo).catch((err) => setError(errorText(err)));
  }, []);
  return { info, error };
}

function useCountdown(iso?: string) {
  const target = useMemo(() => new Date(iso || '2026-12-03T03:30:00.000Z').getTime(), [iso]);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const remaining = Math.max(0, target - now);
  return {
    days: Math.floor(remaining / 86_400_000),
    hours: Math.floor(remaining / 3_600_000) % 24,
    minutes: Math.floor(remaining / 60_000) % 60,
    seconds: Math.floor(remaining / 1000) % 60,
  };
}

export function HomePage() {
  const { info, error } = useEvent();
  const count = useCountdown(info?.eventDate);
  const units = [
    ['Days', count.days],
    ['Hours', count.hours],
    ['Minutes', count.minutes],
    ['Seconds', count.seconds],
  ] as const;

  return (
    <PublicShell>
      <section className="hero">
        <div className="hero-copy">
          <p className="kicker">Padubidri Group & NRI Forum presents</p>
          <h1>
            Padubidri
            <br />
            <span className="sun">Mohabbath</span>
          </h1>
          <p className="event-name">Family Get-together · 2026</p>
          <p className="lead">
            One Jamaath. One family. One heart. Join us for cultural events, sports and games, and food.
          </p>
          <p className="date-line">03 December 2026 · Thursday, 8pm</p>
          {error ? <p className="alert">{error}</p> : null}
          {info && !info.registrationOpen ? <p className="alert warn">Registration is closed.</p> : null}
          <div className="hero-actions">
            <Link className="btn" to="/register">Register now</Link>
            <a className="btn ghost" href="#details">Explore event</a>
          </div>
        </div>
        <div className="hero-art">
          <strong>03</strong>
          <em>DEC 2026</em>
          <span>Thursday · 8pm</span>
          <span>Jawans Oasis Resort</span>
          <span>Jubail – Dammam Highway</span>
        </div>
      </section>

      <section className="countdown" aria-label="Time until the gathering">
        {units.map(([label, value]) => (
          <div key={label}>
            <strong key={value}>{String(value).padStart(2, '0')}</strong>
            <span>{label}</span>
          </div>
        ))}
      </section>

      <section className="details" id="about">
        <div>
          <h2>About the gathering</h2>
          <p>
            Padubidri Mohabbath brings the community together on 03 December 2026. Register here and collect your ID badge at Jawans Oasis Resort.
          </p>
        </div>
      </section>
      <section className="details" id="details">
        <div>
          <p className="kicker">The gathering</p>
          <h2>One day, one community.</h2>
          <p>
            Register online, keep your pass, and collect your ID badge at the venue. Staff approve each registration before a badge is printed.
          </p>
        </div>
        <dl>
          <div><dt>Date</dt><dd>{info ? formatDay(info.eventDate) : 'Thursday, 3 December 2026'}</dd></div>
          <div><dt>Place</dt><dd>Jawans Oasis Resort</dd></div>
          <div><dt>Registered</dt><dd>{info ? info.registeredCount.toLocaleString('en-IN') : '—'}</dd></div>
        </dl>
      </section>
    </PublicShell>
  );
}

export function RegisterPage() {
  const { info } = useEvent();
  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [company, setCompany] = useState('');
  const [location, setLocation] = useState('');
  const [email, setEmail] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!file) {
      setError(new Error('Add a photo to register.'));
      return;
    }
    setBusy(true);
    setError(null);
    const body = new FormData();
    body.set('fullName', fullName.trim());
    body.set('mobileNumber', mobileNumber.trim());
    body.set('email', email.trim());
    body.set('company', company.trim());
    body.set('location', location.trim());
    body.set('photo', file);
    try {
      const pass = await api<Pass>('/api/register', { method: 'POST', body });
      savePass(pass);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <PublicShell>
      <section className="register">
        <div className="register-intro">
          <p className="kicker">Padubidri Mohabbath</p>
          <h1>Register</h1>
          <p>03 December 2026, Jawans Oasis Resort. Your pass stays pending until staff approve it.</p>
          {info && !info.registrationOpen ? <p className="alert warn">Registration is closed right now.</p> : null}
        </div>
        <form className="step-card" onSubmit={onSubmit}>
          {error ? <p className="alert">{errorText(error)}</p> : null}
          <div className="fields">
            <Field label="Full name" error={fieldMessage(error, 'fullName')}>
              <input value={fullName} onChange={(event) => setFullName(event.target.value)} required minLength={2} autoComplete="name" placeholder="Your full name" />
            </Field>
            <Field label="Mobile number" error={fieldMessage(error, 'mobileNumber')}>
              <input value={mobileNumber} onChange={(event) => setMobileNumber(event.target.value)} required minLength={8} autoComplete="tel" inputMode="tel" placeholder="10-digit mobile number" />
            </Field>
            <Field label="Company" error={fieldMessage(error, 'company')}>
              <input value={company} onChange={(event) => setCompany(event.target.value)} required placeholder="Where you work" />
            </Field>
            <Field label="Location" error={fieldMessage(error, 'location')}>
              <input value={location} onChange={(event) => setLocation(event.target.value)} required placeholder="Town or city" />
            </Field>
            <Field label="Email address" error={fieldMessage(error, 'email')}>
              <input value={email} onChange={(event) => setEmail(event.target.value)} required type="email" autoComplete="email" placeholder="name@email.com" />
            </Field>
            <div className="photo-step">
              <label className="drop">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  required={!file}
                  onChange={(event) => {
                    const next = event.target.files?.[0] ?? null;
                    setFile(next);
                    setPreview(next ? URL.createObjectURL(next) : '');
                  }}
                />
                <span>Upload your photo</span>
                <small>JPG, PNG, or WebP, up to 5 MB.</small>
              </label>
              {preview ? (
                <div className="preview">
                  <img src={preview} alt="Selected photo" />
                  <button type="button" className="btn ghost" onClick={() => { setFile(null); setPreview(''); }}>Remove photo</button>
                </div>
              ) : null}
              {fieldMessage(error, 'photo') ? <p className="alert">{fieldMessage(error, 'photo')}</p> : null}
            </div>
          </div>
          <button className="btn" type="submit" disabled={busy || info?.registrationOpen === false}>
            {busy ? 'Submitting…' : 'Submit registration'}
          </button>
        </form>
      </section>
    </PublicShell>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {error ? <small>{error}</small> : null}
    </label>
  );
}

