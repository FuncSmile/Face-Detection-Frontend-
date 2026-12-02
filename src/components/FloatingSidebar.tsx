import { useState, useEffect, useRef } from 'react';
import AddCameraModal from './AddCameraModal';

type TabId = 'logs' | 'users' | 'course';

interface LogItem { id: number; user_name: string | null; camera_location: string | null; event_type: string; confidence_score: number; is_known: boolean; snapshot_url: string | null; detected_at: string; }
interface UserItem { id: number; name: string; role_or_status: string; status_tag: string; embedding_count: number; additional_info: string | null; created_at: string; }

function fmtTime(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso), now = new Date();
  const s = Math.floor((now.getTime() - d.getTime()) / 1000);
  if (s < 10) return 'Just now'; if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60); if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60); if (h < 24) return `${h}h ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function fmtDate(iso: string): string { return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }); }
function fmtConf(s: number): string { return `${(s * 100).toFixed(0)}%`; }
function evCol(t: string): string { switch (t) { case 'VERIFIED': return '#16a34a'; case 'UNKNOWN_ALERT': return '#d97706'; case 'BLACKLIST_ALERT': return '#dc2626'; default: return '#6b6f78'; } }
function tagLabel(t: string): string { switch (t) { case 'ACTIVE': return 'Active'; case 'VIP': return 'VIP'; case 'BLACKLIST': return 'Blacklist'; case 'VISITOR': return 'Visitor'; default: return 'Registered'; } }
function tagCol(t: string): string { switch (t) { case 'ACTIVE': return '#16a34a'; case 'VIP': return '#2563eb'; case 'BLACKLIST': return '#dc2626'; case 'VISITOR': return '#d97706'; default: return '#6b6f78'; } }

const S = {
  toggle: { position: 'fixed' as const, right: '16px', bottom: '24px', width: '40px', height: '40px', borderRadius: '50%', background: '#3b49df', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 2px 8px rgba(59,73,223,0.3)', zIndex: 200 },
  rh: { position: 'absolute' as const, left: 0, top: 0, bottom: 0, width: '4px', cursor: 'col-resize', zIndex: 10 },
  rhl: { position: 'absolute' as const, left: '1px', top: '25%', bottom: '25%', width: '2px', borderRadius: '1px', background: '#e2e4e8' },
  sidebar: { position: 'fixed' as const, right: '16px', top: '72px', bottom: '16px', background: '#fff', border: '1px solid #e2e4e8', borderRadius: '10px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', display: 'flex', flexDirection: 'column' as const, zIndex: 150, overflow: 'hidden' },
  h: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', padding: '14px 16px 8px', borderBottom: '1px solid #eef0f2' },
  hl: { display: 'flex', flexDirection: 'column' as const, gap: '2px' },
  eb: { fontSize: '10px', fontWeight: 600, color: '#9ca0a8', letterSpacing: '0.08em', textTransform: 'uppercase' as const },
  tt: { fontSize: '15px', fontWeight: 600, color: '#1a1c20' },
  cb: { width: '28px', height: '28px', borderRadius: '50%', border: 'none', background: 'transparent', color: '#6b6f78', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: '2px' },
  tabs: { display: 'flex', borderBottom: '1px solid #eef0f2', padding: '0 12px', gap: '4px' },
  tb: { flex: 1, padding: '8px 8px', fontSize: '12px', fontWeight: 500, color: '#6b6f78', background: 'none', border: 'none', borderBottom: '2px solid transparent', cursor: 'pointer', textAlign: 'center' as const },
  tbA: { color: '#3b49df', borderBottomColor: '#3b49df' },
  ct: { flex: 1, overflowY: 'auto' as const, padding: '8px 12px' },
  ld: { display: 'flex', flexDirection: 'column' as const, alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '32px 16px', color: '#6b6f78', fontSize: '13px' },
  em: { display: 'flex', flexDirection: 'column' as const, alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '40px 16px', color: '#9ca0a8', textAlign: 'center' as const, fontSize: '13px' },
  er: { display: 'flex', flexDirection: 'column' as const, alignItems: 'center', justifyContent: 'center', gap: '12px', padding: '32px 16px', color: '#dc2626', fontSize: '13px' },
  rb: { padding: '6px 16px', fontSize: '12px', fontWeight: 500, color: '#3b49df', background: '#e9ebfd', border: 'none', borderRadius: '6px', cursor: 'pointer' },
  li: { padding: '10px 8px', borderBottom: '1px solid #eef0f2', display: 'flex', flexDirection: 'column' as const, gap: '4px', cursor: 'pointer', borderRadius: '4px' },
  lh: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' },
  le: { fontSize: '12px', fontWeight: 600 },
  lc: { fontSize: '11px', fontWeight: 500, color: '#6b6f78' },
  lb: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#1a1c20' },
  ln: { fontWeight: 500 },
  lk: { color: '#6b6f78' },
  lf: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '10px', color: '#9ca0a8' },
  ub: { fontSize: '9px', fontWeight: 600, color: '#d97706', background: '#fef3e7', padding: '1px 6px', borderRadius: '100px' },
  lm: { width: '100%', padding: '8px', fontSize: '12px', fontWeight: 500, color: '#3b49df', background: 'none', border: '1px solid #e2e4e8', borderRadius: '6px', cursor: 'pointer', marginTop: '4px' },
  sb: { display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 10px', background: '#f5f6f8', border: '1px solid #e2e4e8', borderRadius: '6px', marginBottom: '8px', color: '#9ca0a8' },
  si: { flex: 1, border: 'none', background: 'none', fontSize: '12px', color: '#1a1c20', outline: 'none', fontFamily: 'inherit' },
  spin: { width: '20px', height: '20px', border: '2px solid #e2e4e8', borderTopColor: '#3b49df', borderRadius: '50%', animation: 'sp-side 0.6s linear infinite' },
};

export default function FloatingSidebar() {
  const [isOpen, setIsOpen] = useState(true);
  const [w, setW] = useState(380);
  const [tab, setTab] = useState<TabId>('logs');
  const [addCam, setAddCam] = useState(false);

  // Logs
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logsErr, setLogsErr] = useState<string | null>(null);
  const [logsTotal, setLogsTotal] = useState(0);
  const [logsPage, setLogsPage] = useState(0);
  const logsFetched = useRef(false);

  // Users
  const [users, setUsers] = useState<UserItem[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersErr, setUsersErr] = useState<string | null>(null);
  const [usersTotal, setUsersTotal] = useState(0);
  const [usersPage, setUsersPage] = useState(0);
  const [usersSearch, setUsersSearch] = useState('');
  const usersFetched = useRef(false);
  const [selUser, setSelUser] = useState<UserItem | null>(null);
  const [ufMode, setUfMode] = useState<'view' | 'edit' | 'add' | null>(null);
  const [ufName, setUfName] = useState('');
  const [ufRole, setUfRole] = useState('');
  const [ufTag, setUfTag] = useState('REGISTERED');
  const [ufInfo, setUfInfo] = useState('');
  const [ufSaving, setUfSaving] = useState(false);
  const [ufErr, setUfErr] = useState<string | null>(null);
  const [courseDetail, setCourseDetail] = useState<{ title: string; desc: string } | null>(null);

  const ir = useRef(false);
  const ref = useRef<HTMLDivElement>(null);
  const dt = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const h = () => setAddCam(true);
    window.addEventListener('open-add-camera', h);
    return () => window.removeEventListener('open-add-camera', h);
  }, []);

  // Fetch logs
  const fetchLogs = async (page: number, append = false) => {
    setLogsLoading(true); setLogsErr(null);
    try {
      const p = new URLSearchParams({ skip: String(page * 50), limit: '50' });
      const r = await fetch(`${document.querySelector('meta[name="api-base"]')?.getAttribute('content') || 'http://localhost:8000/api'}/logs?${p}`, { headers: { Accept: 'application/json', 'X-API-Key': document.querySelector('meta[name="api-key"]')?.getAttribute('content') || '' } });
      if (!r.ok) { setLogsErr('Failed to load logs'); return; }
      const d = await r.json();
      setLogs(append ? [...logs, ...d.items] : d.items);
      setLogsTotal(d.total); setLogsPage(page);
    } catch { setLogsErr('Network error'); }
    finally { setLogsLoading(false); }
  };

  // Fetch users
  const fetchUsers = async (page: number, search = '', append = false) => {
    setUsersLoading(true); setUsersErr(null);
    try {
      const p = new URLSearchParams({ skip: String(page * 50), limit: '50' });
      if (search) p.set('search', search);
      const base = document.querySelector('meta[name="api-base"]')?.getAttribute('content') || 'http://localhost:8000/api';
      const key = document.querySelector('meta[name="api-key"]')?.getAttribute('content') || '';
      const r = await fetch(`${base}/users?${p}`, { headers: { Accept: 'application/json', 'X-API-Key': key } });
      if (!r.ok) { setUsersErr('Failed to load users'); return; }
      const d = await r.json();
      setUsers(append ? [...users, ...d.items] : d.items);
      setUsersTotal(d.total); setUsersPage(page);
    } catch { setUsersErr('Network error'); }
    finally { setUsersLoading(false); }
  };

  useEffect(() => {
    if (!isOpen) return;
    if (tab === 'logs' && !logsFetched.current) { logsFetched.current = true; fetchLogs(0); }
    if (tab === 'users' && !usersFetched.current) { usersFetched.current = true; fetchUsers(0); }
  }, [tab, isOpen]);

  // Resize
  const md = (e: React.MouseEvent) => {
    e.preventDefault(); ir.current = true;
    document.body.style.cursor = 'col-resize'; document.body.style.userSelect = 'none';
    document.addEventListener('mousemove', mm); document.addEventListener('mouseup', mu);
  };
  const mm = (e: MouseEvent) => { if (ir.current) setW(Math.max(280, Math.min(560, window.innerWidth - 16 - e.clientX))); };
  const mu = () => { ir.current = false; document.body.style.cursor = ''; document.body.style.userSelect = ''; document.removeEventListener('mousemove', mm); document.removeEventListener('mouseup', mu); };

  const moreLogs = () => { const n = logsPage + 1; if (n * 50 < logsTotal && !logsLoading) fetchLogs(n, true); };
  const moreUsers = () => { const n = usersPage + 1; if (n * 50 < usersTotal && !usersLoading) fetchUsers(n, usersSearch, true); };

  // User CRUD
  const apiCall = async (url: string, method: string, body?: unknown) => {
    const base = document.querySelector('meta[name="api-base"]')?.getAttribute('content') || 'http://localhost:8000/api';
    const key = document.querySelector('meta[name="api-key"]')?.getAttribute('content') || '';
    const h: Record<string, string> = { Accept: 'application/json', 'Content-Type': 'application/json' };
    if (key) h['X-API-Key'] = key;
    const r = await fetch(`${base}${url}`, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
    if (!r.ok) { const e = await r.json(); throw new Error(typeof e.detail === 'string' ? e.detail : 'Request failed'); }
    return r.status === 204 ? null : r.json();
  };

  const openUserAdd = () => { setSelUser(null); setUfMode('add'); setUfName(''); setUfRole('Umum'); setUfTag('REGISTERED'); setUfInfo(''); setUfErr(null); };
  const openUserEdit = (u: UserItem) => { setSelUser(u); setUfMode('edit'); setUfName(u.name); setUfRole(u.role_or_status); setUfTag(u.status_tag); setUfInfo(u.additional_info || ''); setUfErr(null); };
  const openUserView = (u: UserItem) => { setSelUser(u); setUfMode('view'); };
  const closeUserForm = () => { setSelUser(null); setUfMode(null); setUfErr(null); };

  const saveUser = async () => {
    if (!ufName.trim()) { setUfErr('Name is required'); return; }
    setUfSaving(true); setUfErr(null);
    try {
      if (ufMode === 'add') {
        setUfErr('User registration requires face photos (1-6). Please use the enrollment page with photo upload.');
        setUfSaving(false); return;
      }
      if (ufMode === 'edit' && selUser) {
        await apiCall(`/users/${selUser.id}`, 'PATCH', { name: ufName.trim(), role_or_status: ufRole, status_tag: ufTag, additional_info: ufInfo || null });
      }
      closeUserForm(); logsFetched.current = false; usersFetched.current = false;
      fetchUsers(0);
    } catch (e: unknown) { setUfErr(e instanceof Error ? e.message : 'Operation failed'); }
    setUfSaving(false);
  };

  const deleteUser = async (u: UserItem) => {
    if (!confirm(`Delete user "${u.name}"?`)) return;
    try { await apiCall(`/users/${u.id}`, 'DELETE'); closeUserForm(); logsFetched.current = false; usersFetched.current = false; fetchUsers(0); }
    catch (e: unknown) { alert(e instanceof Error ? e.message : 'Delete failed'); }
  };

  const tabTitle = tab === 'logs' ? 'Detection Logs' : tab === 'users' ? 'Users' : 'Course';

  return (
    <>
      <style>{`.side-li:hover{background:#f8f9fb}.side-lm:hover{background:#f5f6f8}.side-rh:hover>div{background:#3b49df}@keyframes sp-side{to{transform:rotate(360deg)}}`}</style>
      {!isOpen && (
        <button style={S.toggle} onClick={() => setIsOpen(true)} aria-label="Open monitor center">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </button>
      )}
      {isOpen && (
        <div ref={ref} style={{ ...S.sidebar, width: `${w}px` }} role="complementary" aria-label="Monitor Center panel">
          <div className="side-rh" style={S.rh} onMouseDown={md} aria-label="Resize sidebar" role="separator" tabIndex={0}><div style={S.rhl} /></div>
          <div style={S.h}>
            <div style={S.hl}><span style={S.eb}>MONITOR CENTER</span><span style={S.tt}>{tabTitle}</span></div>
            <button style={S.cb} onClick={() => setIsOpen(false)} aria-label="Close sidebar">✕</button>
          </div>
          <div style={S.tabs} role="tablist">
            {(['logs', 'users', 'course'] as TabId[]).map((t) => (
              <button key={t} style={{ ...S.tb, ...(tab === t ? S.tbA : {}) }} onClick={() => { setTab(t); closeUserForm(); setCourseDetail(null); }} role="tab" aria-selected={tab === t}>
                {t === 'logs' ? 'Detail Logs' : t === 'users' ? 'Users' : 'Course'}
              </button>
            ))}
          </div>
          <div style={S.ct}>
            {tab === 'logs' && renderLogs()}
            {tab === 'users' && renderUsers()}
            {tab === 'course' && renderCourse()}
          </div>
        </div>
      )}
      <AddCameraModal open={addCam} onClose={() => setAddCam(false)} onSuccess={() => window.location.reload()} />
    </>
  );

  function renderLogs() {
    if (logsLoading && logs.length === 0) return <div style={S.ld}><div style={S.spin} /><span>Loading logs...</span></div>;
    if (logsErr) return <div style={S.er}><span>{logsErr}</span><button style={S.rb} onClick={() => fetchLogs(0)}>Retry</button></div>;
    if (logs.length === 0) return <div style={S.em}>No detection logs yet.</div>;
    return (
      <div>
        {logs.map((l) => (
          <div key={l.id} className="side-li" style={S.li}>
            <div style={S.lh}>
              <span style={{ ...S.le, color: evCol(l.event_type) }}>{l.event_type === 'VERIFIED' ? 'Verified' : l.event_type === 'UNKNOWN_ALERT' ? 'Unknown Alert' : 'Blacklist Alert'}</span>
              <span style={S.lc}>{fmtConf(l.confidence_score)}</span>
            </div>
            <div style={S.lb}>
              {l.user_name && <span style={S.ln}>{l.user_name}</span>}
              {l.camera_location && <span style={S.lk}>{l.camera_location}</span>}
            </div>
            <div style={S.lf}>
              <span>{fmtTime(l.detected_at)}</span>
              {!l.is_known && <span style={S.ub}>Unknown</span>}
            </div>
          </div>
        ))}
        {logs.length < logsTotal && <button className="side-lm" style={S.lm} onClick={moreLogs} disabled={logsLoading}>{logsLoading ? 'Loading...' : `Load more (${logs.length}/${logsTotal})`}</button>}
      </div>
    );
  }

  function renderUsers() {
    if (ufMode === 'view' && selUser) return renderUserDetail();
    if (ufMode === 'edit' || ufMode === 'add') return renderUserForm();

    return (
      <div>
        <div style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}>
          <div style={{ ...S.sb, flex: 1, marginBottom: 0 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input style={S.si} type="text" placeholder="Search users..." value={usersSearch}
              onChange={(e) => { setUsersSearch(e.target.value); if (dt.current) clearTimeout(dt.current); dt.current = setTimeout(() => fetchUsers(0, e.target.value), 300); }} />
          </div>
          <button onClick={openUserAdd} title="Register new user" style={{ width: '32px', height: '32px', borderRadius: '6px', border: '1px solid #e2e4e8', background: '#fff', color: '#3b49df', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          </button>
        </div>
        {usersLoading && users.length === 0 ? <div style={S.ld}><div style={S.spin} /><span>Loading users...</span></div>
        : usersErr ? <div style={S.er}><span>{usersErr}</span><button style={S.rb} onClick={() => fetchUsers(0)}>Retry</button></div>
        : users.length === 0 ? <div style={S.em}>No users found.</div>
        : (
          <div>
            {users.map((u) => (
              <div key={u.id} className="side-li" style={S.li} onClick={() => openUserView(u)}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#e9ebfd', color: '#3b49df', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, fontSize: '13px', flexShrink: 0 }}>{u.name.charAt(0).toUpperCase()}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#1a1c20' }}>{u.name}</div>
                    <div style={{ fontSize: '11px', color: '#6b6f78' }}>{u.role_or_status} · {u.embedding_count} face{u.embedding_count !== 1 ? 's' : ''}</div>
                  </div>
                  <span style={{ fontSize: '10px', fontWeight: 600, padding: '2px 8px', borderRadius: '100px', flexShrink: 0, background: tagCol(u.status_tag) + '18', color: tagCol(u.status_tag) }}>{tagLabel(u.status_tag)}</span>
                </div>
              </div>
            ))}
            {users.length < usersTotal && <button className="side-lm" style={S.lm} onClick={moreUsers} disabled={usersLoading}>{usersLoading ? 'Loading...' : `Load more (${users.length}/${usersTotal})`}</button>}
          </div>
        )}
      </div>
    );
  }

  function renderUserDetail() {
    if (!selUser) return null;
    const u = selUser;
    return (
      <div>
        <button style={{ ...S.rb, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '4px' }} onClick={closeUserForm}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg> Back
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: '#e9ebfd', color: '#3b49df', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, fontSize: '18px', flexShrink: 0 }}>{u.name.charAt(0).toUpperCase()}</div>
          <div><div style={{ fontSize: '15px', fontWeight: 600, color: '#1a1c20' }}>{u.name}</div><span style={{ fontSize: '10px', fontWeight: 600, padding: '2px 8px', borderRadius: '100px', background: tagCol(u.status_tag) + '18', color: tagCol(u.status_tag) }}>{tagLabel(u.status_tag)}</span></div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px', marginBottom: '16px' }}>
          {[{ l: 'Role', v: u.role_or_status }, { l: 'Status', v: tagLabel(u.status_tag) }, { l: 'Face Embeddings', v: String(u.embedding_count) }, { l: 'Registered', v: fmtDate(u.created_at) }].map((r) => (
            <div key={r.l} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #eef0f2' }}>
              <span style={{ color: '#6b6f78' }}>{r.l}</span><span style={{ fontWeight: 500, color: '#1a1c20' }}>{r.v}</span>
            </div>
          ))}
          {u.additional_info && <div style={{ padding: '6px 0' }}><span style={{ color: '#6b6f78', display: 'block', marginBottom: '4px' }}>Additional Info</span><span style={{ color: '#1a1c20', fontSize: '12px' }}>{u.additional_info}</span></div>}
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={() => openUserEdit(u)} style={{ padding: '7px 16px', fontSize: '12px', fontWeight: 500, color: '#3b49df', background: '#e9ebfd', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>Edit</button>
          <button onClick={() => deleteUser(u)} style={{ padding: '7px 16px', fontSize: '12px', fontWeight: 500, color: '#dc2626', background: '#fee9e9', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>Delete</button>
        </div>
      </div>
    );
  }

  function renderUserForm() {
    const isAdd = ufMode === 'add';
    return (
      <div>
        <button style={{ ...S.rb, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '4px' }} onClick={closeUserForm}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg> Cancel
        </button>
        <p style={{ fontSize: '13px', fontWeight: 600, color: '#1a1c20', margin: '0 0 12px' }}>{isAdd ? 'Add New User' : 'Edit User'}</p>
        {ufErr && <div style={{ padding: '8px 12px', background: '#fee9e9', color: '#dc2626', borderRadius: '6px', fontSize: '12px', marginBottom: '12px' }}>{ufErr}</div>}
        <div style={{ marginBottom: '12px' }}>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: '#6b6f78', marginBottom: '4px' }}>Name *</label>
          <input value={ufName} onChange={e => setUfName(e.target.value)} style={{ width: '100%', padding: '8px 10px', fontSize: '13px', border: '1px solid #e2e4e8', borderRadius: '6px', boxSizing: 'border-box', fontFamily: 'inherit' }} placeholder="Full name" />
        </div>
        <div style={{ marginBottom: '12px' }}>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: '#6b6f78', marginBottom: '4px' }}>Role / Status</label>
          <input value={ufRole} onChange={e => setUfRole(e.target.value)} style={{ width: '100%', padding: '8px 10px', fontSize: '13px', border: '1px solid #e2e4e8', borderRadius: '6px', boxSizing: 'border-box', fontFamily: 'inherit' }} placeholder="e.g. Student, Teacher" />
        </div>
        <div style={{ marginBottom: '12px' }}>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: '#6b6f78', marginBottom: '4px' }}>Status Tag</label>
          <select value={ufTag} onChange={e => setUfTag(e.target.value)} style={{ width: '100%', padding: '8px 10px', fontSize: '13px', border: '1px solid #e2e4e8', borderRadius: '6px', background: '#fff', fontFamily: 'inherit' }}>
            <option value="REGISTERED">Registered</option><option value="ACTIVE">Active</option><option value="VIP">VIP</option><option value="VISITOR">Visitor</option><option value="BLACKLIST">Blacklist</option>
          </select>
        </div>
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: '#6b6f78', marginBottom: '4px' }}>Additional Info</label>
          <textarea value={ufInfo} onChange={e => setUfInfo(e.target.value)} style={{ width: '100%', padding: '8px 10px', fontSize: '13px', border: '1px solid #e2e4e8', borderRadius: '6px', boxSizing: 'border-box', fontFamily: 'inherit', resize: 'vertical', minHeight: '60px' }} placeholder="Optional notes..." />
        </div>
        <button onClick={saveUser} disabled={ufSaving || !ufName.trim()} style={{ width: '100%', padding: '9px', fontSize: '13px', fontWeight: 500, color: '#fff', background: ufSaving ? '#9ca0a8' : '#3b49df', border: 'none', borderRadius: '6px', cursor: ufSaving ? 'default' : 'pointer' }}>
          {ufSaving ? 'Saving...' : isAdd ? 'Create User' : 'Save Changes'}
        </button>
      </div>
    );
  }

  function renderCourse() {
    if (courseDetail) {
      return (
        <div>
          <button style={{ ...S.rb, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '4px' }} onClick={() => setCourseDetail(null)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg> Back
          </button>
          <div style={{ fontSize: '15px', fontWeight: 600, color: '#1a1c20', marginBottom: '8px' }}>{courseDetail.title}</div>
          <p style={{ color: '#6b6f78', fontSize: '12px', margin: 0 }}>{courseDetail.desc}</p>
        </div>
      );
    }
    return (
      <div>
        <p style={{ fontSize: '12px', color: '#6b6f78', marginBottom: '12px' }}>Course data is not available from the backend API.</p>
        <div style={{ padding: '24px 16px', border: '1px dashed #e2e4e8', borderRadius: '8px', textAlign: 'center' }}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#9ca0a8', marginBottom: '8px' }}>
            <path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>
          </svg>
          <p style={{ fontSize: '13px', color: '#6b6f78', margin: '0 0 4px' }}>Course Module Unavailable</p>
          <p style={{ fontSize: '11px', color: '#9ca0a8', margin: 0 }}>The backend does not provide a course endpoint yet.</p>
        </div>
        <div style={{ marginTop: '16px' }}>
          <p style={{ fontSize: '10px', fontWeight: 600, color: '#9ca0a8', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 8px' }}>Preview — Future Design</p>
          {[1, 2, 3].map((i) => (
            <div key={i} style={{ padding: '12px', border: '1px solid #eef0f2', borderRadius: '8px', marginBottom: '8px', opacity: 0.5 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#e2e4e8' }} />
                <div style={{ flex: 1 }}><div style={{ fontSize: '13px', fontWeight: 600, color: '#9ca0a8' }}>Course {i}</div><div style={{ fontSize: '11px', color: '#9ca0a8' }}>Data coming soon</div></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }
}