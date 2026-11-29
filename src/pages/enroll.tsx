import { FormEvent, useEffect, useRef, useState } from 'react';
import { Calendar, Camera, MapPin, Phone, User } from 'lucide-react';
import { Pass, api, errorText, fieldMessage } from '../api';

const CODES = [
  { label: '+91 (IN)', value: '91' },
  { label: '+971 (AE)', value: '971' },
  { label: '+966 (SA)', value: '966' },
];

export function EnrollPage() {
  const cameraRef = useRef<HTMLInputElement>(null);
  const [fullName, setFullName] = useState('');
  const [code, setCode] = useState('91');
  const [mobile, setMobile] = useState('');
  const [company, setCompany] = useState('');
  const [location, setLocation] = useState('');
  const [email, setEmail] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Pass | null>(null);

  function choose(next: File | null) {
    setFile(next);
    setPreview(next ? URL.createObjectURL(next) : '');
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!confirmed) {
      setError(new Error('Confirm that you belong to Padubidri Jamath.'));
      return;
    }
    setBusy(true);
    setError(null);
    const body = new FormData();
    body.set('fullName', fullName.trim());
    body.set('mobileNumber', `+${code}${mobile.replace(/\D/g, '')}`);
    body.set('email', email.trim());
    body.set('company', company.trim() || 'Guest');
    body.set('location', location.trim());
    if (file) body.set('photo', file);
    try {
      const pass = await api<Pass>('/api/register', { method: 'POST', body });
      setDone(pass);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (done) window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [done]);

  if (done) {
    return (
      <main className="enroll">
        <section className="enroll-card thanks" aria-live="polite">
          <p className="enroll-pill">Padubidri Mohabbath · 2026</p>
          <div className="thanks-mark" aria-hidden="true">✓</div>
          <h1>Thank you, {done.fullName}</h1>
          <p className="enroll-lead">Your registration is received. Your name is on the guest list.</p>
          <ul className="thanks-facts">
            <li><Calendar size={18} aria-hidden="true" /><span>03 December 2026 · Thursday, 8pm</span></li>
            <li><MapPin size={18} aria-hidden="true" /><span>Jawans Oasis Resort, Jubail – Dammam Highway</span></li>
          </ul>
          <p className="enroll-note">Bring your family. We look forward to welcoming you.</p>
        </section>
      </main>
    );
  }

  return (
    <main className="enroll">
      <form className="enroll-card" onSubmit={onSubmit}>
        <p className="enroll-pill">Padubidri Mohabbath · 2026</p>
        <h1>Participant Registration</h1>
        <p className="enroll-lead">
          Welcome. Fill in your details below to receive your pass for Jawans Oasis Resort.
        </p>
        <p className="enroll-date"><Calendar size={14} /> 03 December 2026 · Official delegate enrollment</p>
        {error ? <p className="alert">{errorText(error)}</p> : null}

        <label className="enroll-field">
          <span><span>Full name <b>*</b></span></span>
          <span className="enroll-input"><User size={16} /><input value={fullName} onChange={(event) => setFullName(event.target.value)} required minLength={2} placeholder="e.g., Name " autoComplete="name" /></span>
          {fieldMessage(error, 'fullName') ? <small>{fieldMessage(error, 'fullName')}</small> : null}
        </label>

        <label className="enroll-field">
          <span><span>Mobile number <b>*</b></span></span>
          <span className="enroll-phone">
            <select value={code} onChange={(event) => setCode(event.target.value)} aria-label="Country code">
              {CODES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
            <span className="enroll-input"><Phone size={16} /><input value={mobile} onChange={(event) => setMobile(event.target.value)} required inputMode="tel" placeholder="98450 12345" autoComplete="tel" /></span>
          </span>
          {fieldMessage(error, 'mobileNumber') ? <small>{fieldMessage(error, 'mobileNumber')}</small> : null}
        </label>

        <label className="enroll-field">
          <span><span>Company / organization and designation </span></span>
          <span className="enroll-input"><input value={company} onChange={(event) => setCompany(event.target.value)}   /></span>
          {fieldMessage(error, 'company') ? <small>{fieldMessage(error, 'company')}</small> : null}
        </label>

        <label className="enroll-field">
          <span><span>Location / current city <b>*</b></span></span>
          <span className="enroll-input"><MapPin size={16} /><input value={location} onChange={(event) => setLocation(event.target.value)} required placeholder="e.g., Padubidri, Mangaluru, Dubai / UAE" /></span>
          {fieldMessage(error, 'location') ? <small>{fieldMessage(error, 'location')}</small> : null}
        </label>

        <label className="enroll-field">
          <span><span>Email address <b>*</b></span></span>
          <span className="enroll-input"><input value={email} onChange={(event) => setEmail(event.target.value)} required type="email" placeholder="farooq@company.com" autoComplete="email" /></span>
          {fieldMessage(error, 'email') ? <small>{fieldMessage(error, 'email')}</small> : null}
        </label>

        <div className="enroll-field">
          <span><span>Smart ID badge portrait photo</span><em>Optional · JPG, PNG, WebP · 5 MB</em></span>
          <label className="portrait-drop">
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => choose(event.target.files?.[0] ?? null)} />
            {preview ? <img src={preview} alt="Selected portrait" /> : <Camera size={22} />}
            <strong>{preview ? 'Photo selected. Click to replace.' : 'Add a photo, or skip this step'}</strong>
            <small>A clear front-facing portrait looks best on the pass.</small>
          </label>
          <button className="camera-link" type="button" onClick={() => cameraRef.current?.click()}>Use device camera / selfie</button>
          <input ref={cameraRef} className="sr" type="file" accept="image/*" capture="user" onChange={(event) => choose(event.target.files?.[0] ?? null)} />
          {fieldMessage(error, 'photo') ? <small>{fieldMessage(error, 'photo')}</small> : null}
        </div>

        <label className="enroll-confirm">
          <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} required />
          <span>I confirm that I belong to Padubidri Jamath.</span>
        </label>

        <button className="enroll-submit" type="submit" disabled={busy || !confirmed}>{busy ? 'Submitting…' : 'Submit'}</button>
      </form>
    </main>
  );
}
