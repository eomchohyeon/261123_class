// =========================================================
// 아이디 회원가입 (Supabase Edge Function)
// 확인 메일 없이 바로 가입을 완료하고, 로그인 토큰까지 돌려줘요.
// 아이디·이름은 profiles 표에 자동 저장돼요 (sql/07의 트리거).
// 배포: Supabase MCP(deploy_edge_function) 또는 `supabase functions deploy signup-with-username --no-verify-jwt`
// =========================================================

import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function reply(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

const USERNAME_RULE = /^[a-z0-9_]{4,20}$/;
const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return reply({ error: 'method_not_allowed' }, 405);

  let username = '', name = '', email = '', password = '';
  try {
    const body = await req.json();
    username = String(body.username ?? '').trim().toLowerCase();
    name = String(body.name ?? '').trim().slice(0, 50);
    email = String(body.email ?? '').trim().toLowerCase();
    password = String(body.password ?? '');
  } catch {
    return reply({ error: 'bad_request' }, 400);
  }

  // 1. 입력 확인 (사이트에서도 확인하지만, 서버에서 한 번 더)
  if (!USERNAME_RULE.test(username)) return reply({ error: 'invalid_username' });
  if (!name) return reply({ error: 'invalid_name' });
  if (!EMAIL_RULE.test(email)) return reply({ error: 'invalid_email' });
  if (password.length < 6) return reply({ error: 'weak_password' });

  const url = Deno.env.get('SUPABASE_URL')!;
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });

  // 2. 아이디 중복 확인
  const { data: taken } = await admin
    .from('profiles')
    .select('id')
    .eq('username', username)
    .maybeSingle();
  if (taken) return reply({ error: 'username_taken' });

  // 3. 회원 만들기 — email_confirm: true 라서 확인 메일 없이 바로 가입 완료
  const { error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { username, name },
  });

  if (createError) {
    const msg = createError.message || '';
    if (msg.includes('already been registered') || msg.includes('already registered') || createError.code === 'email_exists') {
      return reply({ error: 'email_taken' });
    }
    if (msg.includes('Database error')) return reply({ error: 'username_taken' });   // 동시에 같은 아이디로 가입한 경우
    if (msg.includes('Password') || createError.code === 'weak_password') return reply({ error: 'weak_password' });
    console.error('createUser failed:', msg);
    return reply({ error: 'server_error' }, 500);
  }

  // 4. 바로 로그인시켜서 토큰 돌려주기
  const auth = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    auth: { persistSession: false },
  });
  const { data, error } = await auth.auth.signInWithPassword({ email, password });
  if (error || !data.session) {
    // 가입은 됐지만 자동 로그인만 실패 → 사이트에서 로그인 페이지로 안내
    return reply({ ok: true });
  }

  return reply({
    ok: true,
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  });
});
