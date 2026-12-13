import { useEffect, useRef, useState } from 'react';
import { sb } from '../lib/supabase';

export default function Home() {
  const [user, setUser] = useState();
  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data } = sb.auth.onAuthStateChange((_, s) => setUser(s?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  if (user === undefined) return null;
  return user ? <Chat key={user.id} me={user.id} /> : <Auth />;
}

function Password({ name, label }) {
  const [show, setShow] = useState(true);
  return (<div className="pw">
    <input name={name} placeholder={label} type={show ? 'text' : 'password'} minLength={8} required />
    <button type="button" aria-label="Tampilkan atau sembunyikan password" onClick={() => setShow(!show)}>{show ? '🙈' : '👁'}</button>
  </div>);
}

function Auth() {
  const [reg, setReg] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    const f = Object.fromEntries(new FormData(e.target));
    try {
      if (reg) {
        const username = f.username.toLowerCase();
        if (f.password !== f.confirm) throw Error('Konfirmasi password tidak sama');
        const email = f.email || `${username}@${process.env.NEXT_PUBLIC_USER_DOMAIN}`;
        const { error } = await sb.auth.signUp({ email, password: f.password, options: { data: { username } } });
        if (error) throw Error('Gagal daftar. Username atau email mungkin sudah dipakai.');
      } else {
        const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
        const j = await r.json();
        if (!r.ok) throw Error(j.error);
        await sb.auth.setSession(j);
      }
    } catch (x) { setErr(x.message); }
    setBusy(false);
  }
  return (<main className="auth">
    <h1>ALYAZZ CHAT</h1><p>Chat Freely, Connect Easily.</p>
    <form onSubmit={submit} key={String(reg)}>
      {reg ? <>
        <input name="username" placeholder="Username (huruf, angka, _)" pattern="[A-Za-z0-9_]{3,20}" required />
        <input name="email" type="email" placeholder="Email (opsional)" />
      </> : <input name="id" placeholder="Username atau email" required />}
      <Password name="password" label="Password (min. 8)" />
      {reg && <Password name="confirm" label="Konfirmasi password" />}
      {err && <p role="alert">{err}</p>}
      <button disabled={busy}>{reg ? 'Daftar' : 'Masuk'}</button>
    </form>
    <button className="link" onClick={() => { setReg(!reg); setErr(''); }}>{reg ? 'Sudah punya akun? Masuk' : 'Buat akun baru'}</button>
  </main>);
}

function Chat({ me }) {
  const [people, setPeople] = useState({});
  const [msgs, setMsgs] = useState([]);
  const [peer, setPeer] = useState(null);
  const [q, setQ] = useState('');
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const end = useRef();

  async function load() {
    const { data, error } = await sb.from('messages').select('*').order('id', { ascending: false }).limit(500);
    if (error) return setNote('Gagal memuat pesan. Periksa koneksi.');
    const ids = [...new Set([me, ...data.flatMap(m => [m.sender, m.recipient])])];
    const { data: ps } = await sb.from('profiles').select('*').in('id', ids);
    setPeople(o => ({ ...o, ...Object.fromEntries((ps || []).map(p => [p.id, p])) }));
    setMsgs(data.reverse());
  }
  useEffect(() => {
    const ch = sb.channel('messages')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, load)
      .subscribe(s => s === 'SUBSCRIBED' && load());
    load();
    return () => { sb.removeChannel(ch); };
  }, []);

  const thread = msgs.filter(m => peer && (m.sender === peer.id || m.recipient === peer.id));
  useEffect(() => {
    end.current?.scrollIntoView();
    const unread = thread.filter(m => m.recipient === me && !m.read_at).map(m => m.id);
    if (unread.length) sb.from('messages').update({ read_at: new Date().toISOString() }).in('id', unread).then(() => {});
  }, [msgs, peer]);

  async function find(e) {
    e.preventDefault(); setNote('');
    const v = q.trim();
    const col = /^aly-\d+$/i.test(v) ? 'code' : 'username';
    const { data } = await sb.from('profiles').select('*').eq(col, col === 'code' ? v.toUpperCase() : v.toLowerCase()).maybeSingle();
    if (!data || data.id === me) return setNote('Pengguna tidak ditemukan');
    setPeople(o => ({ ...o, [data.id]: data })); setPeer(data); setQ('');
  }
  async function send(e) {
    e.preventDefault();
    const body = text.trim(); if (!body) return;
    const { error } = await sb.from('messages').insert({ recipient: peer.id, body });
    if (error) return setNote('Pesan gagal terkirim');
    setText(''); setNote(''); load();
  }

  const partners = [...new Set([...msgs].reverse().map(m => m.sender === me ? m.recipient : m.sender))];
  return (<div className={peer ? 'app open' : 'app'}>
    <aside>
      <header><b>{people[me]?.username}</b>
        <button onClick={() => navigator.clipboard.writeText(people[me].code)}>{people[me]?.code} 📋</button>
        <button onClick={() => sb.auth.signOut()}>Keluar</button></header>
      <form onSubmit={find}><input value={q} onChange={e => setQ(e.target.value)} placeholder="Cari username atau ALY-ID, lalu Enter" /></form>
      {note && <p role="status">{note}</p>}
      {!partners.length && <p>Cari teman untuk memulai chat.</p>}
      {partners.map(id => people[id] && (
        <button className="row" key={id} onClick={() => setPeer(people[id])}>
          <b>{people[id].username}</b>
          <small>{msgs.filter(m => m.recipient === me && m.sender === id && !m.read_at).length || ''}</small>
        </button>))}
    </aside>
    <section>{peer ? <>
      <header><button className="back" onClick={() => setPeer(null)}>←</button><b>{peer.username}</b><span>{peer.code}</span></header>
      <div className="thread">
        {thread.map(m => <div key={m.id} className={m.sender === me ? 'msg mine' : 'msg'}>{m.body}
          <small>{new Date(m.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} {m.sender === me && (m.read_at ? 'Dibaca' : 'Terkirim')}</small></div>)}
        <div ref={end} />
      </div>
      {note && <p role="status">{note}</p>}
      <form onSubmit={send}><input value={text} onChange={e => setText(e.target.value)} placeholder="Ketik pesan" maxLength={4000} /><button>Kirim</button></form>
    </> : <p className="empty">Pilih percakapan</p>}</section>
  </div>);
}
