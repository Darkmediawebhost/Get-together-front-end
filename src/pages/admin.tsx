import { FormEvent, ReactNode, useEffect, useState } from 'react';
import { Link, NavLink, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  BadgeCheck,
  BarChart3,
  Calendar,
  ClipboardList,
  Download,
  Eye,
  EyeOff,
  LayoutDashboard,
  LogOut,
  Menu,
  Printer,
} from 'lucide-react';
import {
  AdminProfile,
  ApiError,
  BadgeJob,
  BadgeLayout,
  EventInfo,
  Participant,
  ParticipantPage,
  Role,
  Stats,
  api,
  downloadFile,
  errorText,
  fetchFile,
  printBlob,
  saveBlob,
  formatWhen,
  jsonRequest,
} from '../api';

function useAdmin() {
  const [admin, setAdmin] = useState<AdminProfile | null | undefined>(undefined);
  useEffect(() => {
    api<AdminProfile>('/api/admin/me').then(setAdmin).catch(() => setAdmin(null));
  }, []);
  return { admin, setAdmin };
}

export function LoginPage() {
  const { admin, setAdmin } = useAdmin();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordReady, setPasswordReady] = useState(false);
  if (admin) return <Navigate to="/admin" replace />;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const data = new FormData(event.currentTarget);
    try {
      const profile = await api<AdminProfile>(
        '/api/admin/login',
        jsonRequest('POST', { username: data.get('username'), password: data.get('password') }),
      );
      setAdmin(profile);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="gate">
      <section className="gate-board">
        <div className="gate-info">
          <p className="gate-kicker">Staff desk</p>
          <h1>Padubidri Mohabbath</h1>
          <p className="gate-event">Family Get-together 2026</p>
          <p className="gate-date"><Calendar size={15} aria-hidden="true" /> 03 December 2026</p>
          <ul>
            <li><ClipboardList size={16} aria-hidden="true" /> Participants and registration status</li>
            <li><BadgeCheck size={16} aria-hidden="true" /> Smart ID badges and printing</li>
            <li><BarChart3 size={16} aria-hidden="true" /> Reports for the event desk</li>
          </ul>
        </div>
        <form className="gate-card" onSubmit={onSubmit}>
          <h2>Sign in</h2>
          <p>Use your staff username and password to open the desk.</p>
          {admin === undefined ? <p className="quiet">Checking your session…</p> : null}
          {error ? <p className="alert">{error}</p> : null}
          <label>Username<input name="username" required autoComplete="username" placeholder="admin" /></label>
          <label>
            Password
            <span className="gate-pass">
              <input name="password" type={showPassword ? 'text' : 'password'} required autoComplete="new-password" value={password} readOnly={!passwordReady} onFocus={() => setPasswordReady(true)} onChange={(event) => setPassword(event.target.value)} />
              <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword((open) => !open)}>
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
          </label>
          <button className="gate-submit" type="submit" disabled={busy || admin === undefined}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
      </section>
    </main>
  );
}

const operations = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true, staff: false },
  { to: '/admin/registrations', label: 'Participants', icon: ClipboardList, end: false, staff: false },
  { to: '/admin/badges', label: 'Smart ID badges', icon: BadgeCheck, end: false, staff: false },
];

const administration = [
  { to: '/admin/reports', label: 'Reports', icon: BarChart3, end: false },
];

function SideLinks({ items }: { items: { to: string; label: string; icon: typeof LayoutDashboard; end?: boolean }[] }) {
  return (
    <nav>
      {items.map((link) => {
        const Icon = link.icon;
        return (
          <NavLink key={link.to} to={link.to} end={link.end}>
            <Icon size={18} />
            <span>{link.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

function AdminLayout({ admin, onLogout, children, title }: { admin: AdminProfile; onLogout: () => void; children: ReactNode; title: string }) {
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState(false);
  const [query, setQuery] = useState('');
  const [exportError, setExportError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const scanner = admin.role === 'scanner';
  const onBadges = location.pathname.startsWith('/admin/badges');
  const pending = usePending(scanner);

  useEffect(() => {
    setQuery(new URLSearchParams(location.search).get('q') ?? '');
  }, [location.pathname, location.search]);

  async function exportCsv() {
    setExportError('');
    try {
      await downloadFile('/api/admin/participants/export?format=csv', 'participants.csv');
    } catch (err) {
      setExportError(errorText(err));
    }
  }

  return (
    <div className={`desk ${drawer ? 'drawer-open' : ''}`}>
      {drawer ? <button className="drawer-backdrop" type="button" aria-label="Close menu" onClick={() => setDrawer(false)} /> : null}
      <aside className="side" onClick={() => setDrawer(false)}>
        <div className="side-brand">
          <div>
            <strong>Padubidri Mohabbath</strong>
            <span>Family Get-together 2026</span>
          </div>
        </div>
        <div className="side-groups">
          <p>Operations</p>
          <SideLinks items={operations} />
          {scanner ? null : (
            <>
              <p>Administration</p>
              <SideLinks items={administration} />
            </>
          )}
        </div>
        <p className="side-date">Event date<strong>03 Dec 2026</strong></p>
      </aside>
      <div className="desk-main">
        <header className="desk-top">
          <button className="drawer-toggle" type="button" aria-label="Open menu" onClick={() => setDrawer(true)}>
            <Menu size={18} />
          </button>
          <h1 className="sr">{title}</h1>
          {scanner ? <span className="desk-search" /> : (
            <form
              className="desk-search"
              onSubmit={(event) => {
                event.preventDefault();
                const term = query.trim();
                const path = onBadges ? '/admin/badges' : '/admin/registrations';
                navigate(term ? `${path}?q=${encodeURIComponent(term)}` : path);
              }}
            >
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={onBadges ? 'Search name, ID, or mobile' : 'Search registration ID or name'} aria-label={onBadges ? 'Search badges' : 'Search registrations'} />
            </form>
          )}
          <div className="desk-tools">
            {scanner ? null : <button className="desk-export" type="button" onClick={exportCsv}>Export</button>}
            {pending !== null ? <span className="note-pill">{pending} pending</span> : null}
            <button className="profile" type="button" onClick={() => setMenu((value) => !value)}>
              <span>{admin.name}</span>
              <small>{admin.role}</small>
            </button>
            {menu ? (
              <div className="profile-menu">
                <Link to="/">Registration form</Link>
                <button type="button" onClick={onLogout}><LogOut size={16} /> Sign out</button>
              </div>
            ) : null}
          </div>
        </header>
        {exportError ? <p className="alert desk-alert">{exportError}</p> : null}
        <div className="desk-content">{children}</div>
      </div>
    </div>
  );
}

function usePending(skip: boolean) {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    if (skip) return;
    api<Stats>('/api/admin/participants/stats').then((stats) => setCount(stats.pending)).catch(() => setCount(null));
  }, [skip]);
  return count;
}

export function Guard({ title, children }: { title: string; children: (admin: AdminProfile) => ReactNode }) {
  const { admin, setAdmin } = useAdmin();
  if (admin === undefined) return <p className="gate-wait">Opening the staff desk…</p>;
  if (!admin) return <Navigate to="/admin/login" replace />;
  return (
    <AdminLayout
      admin={admin}
      title={title}
      onLogout={async () => {
        await api('/api/admin/logout', { method: 'POST' }).catch(() => undefined);
        setAdmin(null);
      }}
    >
      {children(admin)}
    </AdminLayout>
  );
}

function Alerts({ error, notice }: { error: string; notice: string }) {
  return (
    <>
      {error ? <p className="alert">{error}</p> : null}
      {notice ? <p className="alert ok">{notice}</p> : null}
    </>
  );
}

function useCountdown(iso?: string) {
  const target = new Date(iso || '2026-12-03T03:30:00.000Z').getTime();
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

export function OverviewPage({ role }: { role: Role }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [info, setInfo] = useState<EventInfo | null>(null);
  const [recent, setRecent] = useState<ParticipantPage | null>(null);
  const [checked, setChecked] = useState<Participant[]>([]);
  const [error, setError] = useState('');
  const [notice] = useState('');
  const count = useCountdown(info?.eventDate);

  useEffect(() => {
    Promise.all([
      api<Stats>('/api/admin/participants/stats'),
      api<EventInfo>('/api/event-info'),
      api<ParticipantPage>('/api/admin/participants?limit=5'),
      api<ParticipantPage>('/api/admin/participants?limit=4&checkedIn=true'),
    ]).then(([nextStats, event, list, arrivals]) => {
      setStats(nextStats);
      setInfo(event);
      setRecent(list);
      setChecked(arrivals.items);
    }).catch((err) => setError(errorText(err)));
  }, []);

  if (role === 'scanner') return <Navigate to="/admin/registrations" replace />;

  return (
    <>
      <Alerts error={error} notice={notice} />
      <section className="ops-banner">
        <div>
          <p>Registration desk</p>
          <h2>Padubidri Mohabbath</h2>
          <span>03 December 2026 · Jawans Oasis Resort</span>
        </div>
        <div className="ops-count" aria-label="Time until the event">
          {([['Days', count.days], ['Hours', count.hours], ['Min', count.minutes], ['Sec', count.seconds]] as const).map(([label, value]) => (
            <span key={label}><strong>{String(value).padStart(2, '0')}</strong>{label}</span>
          ))}
        </div>
      </section>
      {stats ? (
        <div className="ops-stats">
          <article><span>Total registered</span><strong>{stats.total.toLocaleString('en-IN')}</strong></article>
          <article><span>Registered today</span><strong>{stats.today.toLocaleString('en-IN')}</strong><small>New since midnight</small></article>
          <article><span>Approved</span><strong>{stats.approved.toLocaleString('en-IN')}</strong></article>
          <article><span>Pending review</span><strong>{stats.pending.toLocaleString('en-IN')}</strong></article>
          <article><span>Checked in</span><strong>{stats.checkedIn.toLocaleString('en-IN')}</strong></article>
        </div>
      ) : <p className="quiet">Loading the desk…</p>}
      <div className="ops-tools">
        <div className="ops-filters">
          <Link to="/admin/registrations">All {stats?.total ?? ''}</Link>
          <Link to="/admin/registrations?printed=true">Printed</Link>
          <Link to="/admin/registrations?printed=false">Not printed</Link>
        </div>
        <div className="ops-actions">
          <Link className="btn" to="/admin/badges">Open badge desk</Link>
        </div>
      </div>
      <div className="ops-grid ops-grid-full">
        <section className="panel">
          <header>
            <h2>Recent registrations</h2>
            <span>{recent ? `Showing ${recent.items.length} of ${recent.total}` : ''}</span>
          </header>
          {recent && recent.items.length === 0 ? <p className="quiet">No registrations yet.</p> : null}
          <div className="table-wrap">
            <table className="people-table">
              <thead>
                <tr><th>Guest</th><th>Contact</th><th>Location</th></tr>
              </thead>
              <tbody>
                {(recent?.items ?? []).map((person) => (
                  <tr key={person.id}>
                    <td>
                      <span className="who">
                        <img src={person.photoUrl} alt="" />
                        <span><strong>{person.fullName}</strong><small>{person.registrationId}</small></span>
                      </span>
                    </td>
                    <td><small>{person.mobileNumber}<br />{person.email}</small></td>
                    <td>{person.location}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        {/* Latest smart ID
        <section className="panel ops-pass">
          <header><h2>Latest smart ID</h2></header>
        </section>
        */}
      </div>
      <section className="panel">
        <header><h2>Recent check-ins</h2></header>
        <PersonList people={checked} empty="No one has checked in yet." />
      </section>
    </>
  );
}

function PersonList({ people, empty = 'No registrations yet.' }: { people: Participant[]; empty?: string }) {
  if (!people.length) return <p className="quiet">{empty}</p>;
  return (
    <ul className="people-list">
      {people.map((person) => (
        <li key={person.id}>
          <img src={person.photoUrl} alt="" />
          <div>
            <strong>{person.fullName}</strong>
            <small>{person.registrationId} · {person.registrationStatus}</small>
          </div>
        </li>
      ))}
    </ul>
  );
}

async function printOne(person: Participant, force = false, layout: BadgeLayout = 'native', mode: 'download' | 'print' = 'download') {
  const query = new URLSearchParams({ layout, ...(force ? { force: 'true' } : {}) });
  try {
    const blob = await fetchFile(`/api/admin/badges/${person.id}/pdf?${query}`);
    if (mode === 'print') printBlob(blob);
    else saveBlob(blob, `badge-${person.registrationId}.pdf`);
  } catch (err) {
    if (err instanceof ApiError && err.code === 'REPRINT_CONFIRMATION_REQUIRED') {
      if (window.confirm('This badge was already generated. Reprint it?')) return printOne(person, true, layout, mode);
      return;
    }
    throw err;
  }
}

export function useParticipants(initialQuery = '', initialStatus = '', initialPrinted = '') {
  const [q, setQ] = useState(initialQuery);
  const [status, setStatus] = useState(initialStatus);
  const [printed, setPrinted] = useState(initialPrinted);
  const [checkedIn, setCheckedIn] = useState('');
  const [page, setPage] = useState<ParticipantPage | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [sort, setSort] = useState('newest');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);

  async function load(nextPage = currentPage, overrides?: { q?: string; printed?: string }) {
    setLoading(true);
    const term = (overrides?.q ?? q).trim();
    const printedValue = overrides?.printed ?? printed;
    const params = new URLSearchParams({ page: String(nextPage), limit: '20' });
    if (term) params.set('q', term);
    if (status) params.set('status', status);
    if (printedValue) params.set('printed', printedValue);
    if (checkedIn) params.set('checkedIn', checkedIn);
    try {
      const next = await api<ParticipantPage>(`/api/admin/participants?${params}`);
      const items = [...next.items];
      if (sort === 'name') items.sort((a, b) => a.fullName.localeCompare(b.fullName));
      if (sort === 'company') items.sort((a, b) => a.company.localeCompare(b.company));
      setPage({ ...next, items });
      setCurrentPage(nextPage);
      setError('');
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }

  return { q, setQ, status, setStatus, printed, setPrinted, checkedIn, setCheckedIn, page, currentPage, sort, setSort, error, setError, notice, setNotice, loading, load };
}

export function RegistrationsPage() {
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') ?? '';
  const urlPrinted = searchParams.get('printed') ?? '';
  const state = useParticipants(urlQuery, '', urlPrinted);
  const [editing, setEditing] = useState<Participant | null>(null);
  const [viewing, setViewing] = useState<Participant | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [counts, setCounts] = useState<Stats | null>(null);

  async function refreshCounts() {
    const next = await api<Stats>('/api/admin/participants/stats');
    setCounts(next);
  }

  useEffect(() => {
    state.setQ(urlQuery);
    state.setPrinted(urlPrinted);
    state.load(1, { q: urlQuery, printed: urlPrinted }).catch(() => undefined);
    refreshCounts().catch((err) => state.setError(errorText(err)));
    // reload when the address-bar search changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlQuery, urlPrinted]);

  const items = state.page?.items ?? [];
  const pageSelected = items.length > 0 && items.every((person) => selected.includes(person.id));

  async function setPrinted(person: Participant, printed: boolean) {
    try {
      await api(`/api/admin/participants/${person.id}`, jsonRequest('PATCH', { badgeGenerated: printed }));
      state.setNotice(`${person.fullName} is ${printed ? 'printed' : 'not printed'}.`);
      await state.load();
      await refreshCounts();
    } catch (err) {
      state.setError(errorText(err));
    }
  }

  async function printSelected() {
    const ids = selected;
    if (!ids.length) return;
    state.setError('');
    try {
      for (const id of ids) {
        const person = items.find((item) => item.id === id);
        if (person) await printOne(person);
      }
      state.setNotice(ids.length === 1 ? 'Badge saved.' : `${ids.length} badges saved.`);
      setSelected([]);
      await state.load();
      await refreshCounts();
    } catch (err) {
      state.setError(errorText(err));
    }
  }

  return (
    <>
      <Alerts error={state.error} notice={state.notice} />
      <div className="ops-stats reg-counts">
        <article><span>Total registered</span><strong>{counts ? counts.total.toLocaleString('en-IN') : '—'}</strong></article>
        <article><span>Printed</span><strong>{counts ? counts.printed.toLocaleString('en-IN') : '—'}</strong></article>
        <article><span>Not printed</span><strong>{counts ? counts.notPrinted.toLocaleString('en-IN') : '—'}</strong></article>
      </div>
      <form className="filters" onSubmit={(event) => { event.preventDefault(); state.load(1); }}>
        <input value={state.q} onChange={(event) => state.setQ(event.target.value)} placeholder="Name, mobile, email, or ID" />
        <select value={state.printed} onChange={(event) => state.setPrinted(event.target.value)} aria-label="Status">
          <option value="">All</option>
          <option value="true">Printed</option>
          <option value="false">Not printed</option>
        </select>
        <select value={state.sort} onChange={(event) => state.setSort(event.target.value)}>
          <option value="newest">Newest on this page</option>
          <option value="name">Name</option>
          <option value="company">Company</option>
        </select>
        <button className="btn" type="submit">Apply</button>
      </form>
      <div className="hero-actions">
        <button className="btn" type="button" disabled={!selected.length} onClick={printSelected}>Print selected ({selected.length})</button>
        <button className="btn ghost" type="button" onClick={() => exportList(state, 'csv')}>Export CSV</button>
        <button className="btn ghost" type="button" onClick={() => exportList(state, 'xlsx')}>Export Excel</button>
      </div>
      {state.loading ? <p className="quiet">Loading registrations…</p> : null}
      <div className="table-wrap">
        <table className="people-table">
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  aria-label="Select page"
                  checked={pageSelected}
                  onChange={(event) => setSelected(event.target.checked ? items.map((person) => person.id) : [])}
                />
              </th>
              <th>Guest</th>
              <th>ID</th>
              <th>Mobile</th>
              <th>Company</th>
              <th>Status</th>
              <th>Registered</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {items.map((person) => (
              <tr key={person.id} className="row-link" onClick={() => setViewing(person)}>
                <td data-label="Select" onClick={(event) => event.stopPropagation()}>
                  <input
                    type="checkbox"
                    aria-label={`Select ${person.fullName}`}
                    checked={selected.includes(person.id)}
                    onChange={(event) => setSelected((current) => event.target.checked ? [...current, person.id] : current.filter((id) => id !== person.id))}
                  />
                </td>
                <td data-label="Guest">
                  <span className="who">
                    <img src={person.photoUrl} alt="" />
                    <span><strong>{person.fullName}</strong><small>{person.location}</small></span>
                  </span>
                </td>
                <td data-label="ID">{person.registrationId}</td>
                <td data-label="Mobile">{person.mobileNumber}</td>
                <td data-label="Company">{person.company}</td>
                <td data-label="Status" onClick={(event) => event.stopPropagation()}>
                  <select aria-label={`Status for ${person.fullName}`} value={person.badgeGenerated ? 'true' : 'false'} onChange={(event) => setPrinted(person, event.target.value === 'true')}>
                    <option value="false">Not printed</option>
                    <option value="true">Printed</option>
                  </select>
                </td>
                <td data-label="Registered">{formatWhen(person.createdAt)}</td>
                <td className="actions" data-label="Actions" onClick={(event) => event.stopPropagation()}>
                  <button type="button" onClick={() => setViewing(person)}>View</button>
                  <button type="button" onClick={() => printOne(person).then(async () => { state.setNotice(`Badge saved for ${person.fullName}.`); await state.load(); await refreshCounts(); }).catch((err) => state.setError(errorText(err)))}>Badge</button>
                  <button type="button" onClick={() => setEditing(person)}>Edit</button>
                  <button type="button" onClick={async () => {
                    if (!window.confirm(`Delete ${person.fullName}?`)) return;
                    await api(`/api/admin/participants/${person.id}`, { method: 'DELETE' });
                    state.setNotice(`${person.fullName} deleted.`);
                    await state.load();
                  }}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {state.page && state.page.totalPages > 1 ? (
        <div className="hero-actions">
          <button className="btn ghost" type="button" disabled={state.currentPage <= 1} onClick={() => state.load(state.currentPage - 1)}>Previous</button>
          <span>Page {state.page.page} of {state.page.totalPages}</span>
          <button className="btn ghost" type="button" disabled={state.currentPage >= state.page.totalPages} onClick={() => state.load(state.currentPage + 1)}>Next</button>
        </div>
      ) : null}
      {viewing ? <ViewDialog person={viewing} onClose={() => setViewing(null)} /> : null}
      {editing ? (
        <EditDialog
          person={editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            state.setNotice('Registration updated.');
            await state.load();
          }}
        />
      ) : null}
    </>
  );
}

async function exportList(state: { q: string; status: string; printed: string; checkedIn: string; setError: (value: string) => void }, format: 'csv' | 'xlsx') {
  const params = new URLSearchParams({ format });
  if (state.q.trim()) params.set('q', state.q.trim());
  if (state.status) params.set('status', state.status);
  if (state.printed) params.set('printed', state.printed);
  if (state.checkedIn) params.set('checkedIn', state.checkedIn);
  try {
    await downloadFile(`/api/admin/participants/export?${params}`, `participants.${format}`);
  } catch (err) {
    state.setError(errorText(err));
  }
}

function ViewDialog({ person, onClose }: { person: Participant; onClose: () => void }) {
  const rows: [string, string][] = [
    ['Full name', person.fullName],
    ['Mobile number', person.mobileNumber],
    ['Company / organization and designation', person.company],
    ['Location / current city', person.location],
    ['Email address', person.email],
    ['Registration ID', person.registrationId],
    ['Badge', person.badgeGenerated ? 'Printed' : 'Not printed'],
    ['Registered', formatWhen(person.createdAt)],
  ];
  return (
    <div className="modal" onMouseDown={onClose}>
      <article className="step-card view-card" onMouseDown={(event) => event.stopPropagation()} aria-label={`Registration for ${person.fullName}`}>
        <header>
          <h2>Registration</h2>
          <button type="button" onClick={onClose} aria-label="Close">×</button>
        </header>
        <img className="view-photo" src={person.photoUrl} alt="" />
        <dl className="view-fields">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value || '—'}</dd>
            </div>
          ))}
        </dl>
        <button className="btn" type="button" onClick={onClose}>Close</button>
      </article>
    </div>
  );
}

function EditDialog({ person, onClose, onSaved }: { person: Participant; onClose: () => void; onSaved: () => void }) {
  const [error, setError] = useState('');
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    try {
      await api(`/api/admin/participants/${person.id}`, jsonRequest('PATCH', {
        fullName: data.get('fullName'),
        mobileNumber: data.get('mobileNumber'),
        email: data.get('email'),
        company: data.get('company'),
        location: data.get('location'),
      }));
      onSaved();
    } catch (err) {
      setError(errorText(err));
    }
  }
  return (
    <div className="modal" onMouseDown={onClose}>
      <form className="step-card" onSubmit={onSubmit} onMouseDown={(event) => event.stopPropagation()}>
        <h2>Edit {person.registrationId}</h2>
        {error ? <p className="alert">{error}</p> : null}
        <label className="field">Full name<input name="fullName" defaultValue={person.fullName} required /></label>
        <label className="field">Mobile<input name="mobileNumber" defaultValue={person.mobileNumber} required /></label>
        <label className="field">Email<input name="email" type="email" defaultValue={person.email} required /></label>
        <label className="field">Company<input name="company" defaultValue={person.company} required /></label>
        <label className="field">Location<input name="location" defaultValue={person.location} required /></label>
        <p className="quiet">Status: {person.badgeGenerated ? 'Printed' : 'Not printed'}</p>
        <div className="hero-actions">
          <button className="btn" type="submit">Save</button>
          <button className="btn ghost" type="button" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </div>
  );
}

export function BadgesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') ?? '';
  const state = useParticipants(urlQuery);
  const [selected, setSelected] = useState<string[]>([]);
  const [previewId, setPreviewId] = useState('');
  const [layout, setLayout] = useState<BadgeLayout>('native');
  const [progress, setProgress] = useState<BadgeJob | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    state.setQ(urlQuery);
    state.load(1, { q: urlQuery });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlQuery]);

  const people = state.page?.items ?? [];
  const focus = people.find((person) => person.id === previewId) ?? people.find((person) => selected.includes(person.id)) ?? people[0];

  async function bulk(mode: 'download' | 'print', force = false, layoutOverride?: BadgeLayout) {
    state.setError('');
    const sheet = layoutOverride ?? layout;
    try {
      const job = await api<BadgeJob>('/api/admin/badges/jobs', jsonRequest('POST', { participantIds: selected, layout: sheet, force }));
      setProgress(job);
      let current = job;
      for (let attempt = 0; attempt < 30 && !['completed', 'failed'].includes(current.status); attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        current = await api<BadgeJob>(`/api/admin/badges/jobs/${job.id}`);
        setProgress(current);
      }
      if (current.status !== 'completed') {
        state.setError(current.error || 'The badge PDF is not ready yet.');
        return;
      }
      const blob = await fetchFile(`/api/admin/badges/jobs/${job.id}/download`);
      if (mode === 'print') {
        printBlob(blob);
        state.setNotice('Print dialog opened for the selected badges.');
      } else {
        saveBlob(blob, `badges-${job.id}.pdf`);
        state.setNotice('Badge PDF downloaded.');
      }
      setSelected([]);
      await state.load();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'REPRINT_CONFIRMATION_REQUIRED') {
        if (window.confirm('Some badges were already generated. Reprint them?')) await bulk(mode, true, layoutOverride);
        return;
      }
      state.setError(errorText(err));
    }
  }

  async function outputSelected(mode: 'download' | 'print') {
    if (busy || !selected.length) return;
    setBusy(true);
    try {
      await bulk(mode, false, mode === 'print' ? 'a4-1' : undefined);
    } finally {
      setBusy(false);
    }
  }

  async function outputPreview(mode: 'download' | 'print') {
    if (busy) return;
    if (selected.length) {
      setBusy(true);
      try {
        await bulk(mode, false, 'a4-1');
      } finally {
        setBusy(false);
      }
      return;
    }
    if (!focus) return;
    setBusy(true);
    state.setError('');
    try {
      await printOne(focus, false, 'a4-1', mode);
      state.setNotice(mode === 'print' ? `Print dialog opened for ${focus.fullName}.` : `Badge PDF saved for ${focus.fullName}.`);
      await state.load();
    } catch (err) {
      state.setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Alerts error={state.error} notice={state.notice} />
      <div className="badge-layout">
        <section className="panel badge-list">
          <header>
            <h2>Guests</h2>
            <span>{people.length ? `${selected.length} selected` : ''}</span>
          </header>
          <form className="filters badge-search" onSubmit={(event) => {
            event.preventDefault();
            const term = state.q.trim();
            if (term === urlQuery) state.load(1);
            else setSearchParams(term ? { q: term } : {});
          }}>
            <input value={state.q} onChange={(event) => state.setQ(event.target.value)} placeholder="Search name, ID, or mobile" aria-label="Search guests" />
            <button className="btn" type="submit">Search</button>
          </form>
          <label className="badge-all">
            <input
              type="checkbox"
              aria-label="Select page"
              checked={people.length > 0 && people.every((person) => selected.includes(person.id))}
              onChange={(event) => setSelected(event.target.checked ? people.map((person) => person.id) : [])}
            />
            Select this page
          </label>
          {state.loading ? <p className="quiet">Loading guests…</p> : null}
          {!state.loading && people.length === 0 ? <p className="quiet">No guests match this search.</p> : null}
          <ul className="badge-people">
            {people.map((person) => (
              <li key={person.id} className={focus?.id === person.id ? 'is-on' : ''}>
                <input
                  type="checkbox"
                  aria-label={`Select ${person.fullName}`}
                  checked={selected.includes(person.id)}
                  onChange={(event) => setSelected((current) => event.target.checked ? [...current, person.id] : current.filter((id) => id !== person.id))}
                />
                <button type="button" className="who" onClick={() => setPreviewId(person.id)}>
                  <img src={person.photoUrl} alt="" />
                  <span>
                    <strong>{person.fullName}</strong>
                    <small>{person.registrationId}</small>
                  </span>
                </button>
                <em className={person.badgeGenerated ? 'is-printed' : ''}>{person.badgeGenerated ? 'Printed' : 'Not printed'}</em>
              </li>
            ))}
          </ul>
          <div className="badge-toolbar">
            <label>
              <span>Print layout</span>
              <select value={layout} onChange={(event) => setLayout(event.target.value as BadgeLayout)} aria-label="Print layout">
                <option value="native">One badge per page</option>
                <option value="a4-1">A4, one badge</option>
                <option value="a4-4">A4, four badges</option>
                <option value="a4-6">A4, six badges</option>
              </select>
            </label>
            <button className="btn" type="button" disabled={busy || !selected.length} onClick={() => outputSelected('download')}><Download size={16} aria-hidden="true" /> PDF ({selected.length})</button>
            <button className="btn ghost" type="button" disabled={busy || !selected.length} onClick={() => outputSelected('print')}><Printer size={16} aria-hidden="true" /> Print ({selected.length})</button>
          </div>
          {progress ? <p className="quiet">{progress.status} · {progress.processed} of {progress.total}</p> : null}
        </section>
        <section className="panel badge-preview">
          <header><h2>Badge preview</h2></header>
          <article className="id-badge" aria-label="Badge preview">
            <img className="id-art" src="/mohabbath-badge.jpg" alt="" />
            <div className="id-guest">
              <GuestMark key={focus?.id ?? 'empty'} name={focus?.fullName || 'Guest'} photoUrl={focus?.photoUrl} />
              <p className="id-name" style={{ fontSize: (focus?.fullName.length ?? 0) > 18 ? '0.82rem' : '1.02rem' }}>{focus?.fullName || 'Guest name'}</p>
              <p className="id-place">{focus?.location || 'Location'}</p>
            </div>
          </article>
          {focus ? (
            <div className="badge-actions">
              <button className="btn" type="button" disabled={busy} onClick={() => outputPreview('download')}><Download size={16} aria-hidden="true" /> {selected.length ? `Download PDF (${selected.length})` : 'Download PDF'}</button>
              <button className="btn ghost" type="button" disabled={busy} onClick={() => outputPreview('print')}><Printer size={16} aria-hidden="true" /> {selected.length ? `Print (${selected.length})` : 'Print'}</button>
            </div>
          ) : (
            <p className="quiet">Choose a guest to fill this card.</p>
          )}
        </section>
      </div>
    </>
  );
}

function sameOriginPhoto(url?: string): string | undefined {
  if (!url) return undefined;
  try {
    const parsed = new URL(url, window.location.origin);
    if (parsed.pathname.startsWith('/uploads/')) return parsed.pathname;
  } catch {
    return url;
  }
  return url;
}

function GuestMark({ name, photoUrl }: { name: string; photoUrl?: string }) {
  const src = sameOriginPhoto(photoUrl);
  const [plain, setPlain] = useState(!src);
  useEffect(() => { setPlain(!src); }, [src]);
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('') || 'G';
  return (
    <div className="id-photo">
      {src && !plain ? (
        <img
          src={src}
          alt=""
          onLoad={(event) => {
            const img = event.currentTarget;
            const canvas = document.createElement('canvas');
            canvas.width = 8;
            canvas.height = 8;
            const context = canvas.getContext('2d', { willReadFrequently: true });
            if (!context) return;
            try {
              context.drawImage(img, 0, 0, 8, 8);
              const pixels = context.getImageData(0, 0, 8, 8).data;
              const base = pixels[0] + pixels[1] + pixels[2];
              let varied = false;
              for (let i = 4; i < pixels.length; i += 4) {
                if (Math.abs(pixels[i] + pixels[i + 1] + pixels[i + 2] - base) > 28) {
                  varied = true;
                  break;
                }
              }
              if (!varied) setPlain(true);
            } catch {
              setPlain(false);
            }
          }}
        />
      ) : <span className="id-initials">{initials}</span>}
    </div>
  );
}

export function ReportsPage() {
  return <OverviewPage role="admin" />;
}
