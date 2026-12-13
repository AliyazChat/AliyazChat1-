import { createClient } from '@supabase/supabase-js';
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const opt = { auth: { persistSession: false } };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const { id, password } = req.body || {};
  const fail = () => res.status(401).json({ error: 'Username/email atau password salah' });
  if (typeof id !== 'string' || typeof password !== 'string') return fail();
  let email = id.trim().toLowerCase();
  if (!email.includes('@')) {
    const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, opt);
    const { data: p } = await admin.from('profiles').select('id').eq('username', email).maybeSingle();
    if (!p) return fail();
    const { data } = await admin.auth.admin.getUserById(p.id);
    email = data?.user?.email;
    if (!email) return fail();
  }
  const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, opt);
  const { data, error } = await anon.auth.signInWithPassword({ email, password });
  if (error) return fail();
  res.json({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });
}
