// =========================================================
// 아이디 + 비밀번호 로그인 (Supabase Edge Function)
// 아이디로 회원 이메일을 '서버 안에서만' 찾아 로그인하고, 로그인 토큰만 돌려줘요.
// 방문자에게 다른 회원의 이메일이 보이지 않아요.
// 배포: Supabase MCP(deploy_edge_function) 또는 `supabase functions deploy login-with-username --no-verify-jwt`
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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return reply({ error: 'method_not_allowed' }, 405);

  let username = '';
  let password = '';
  try {
    const body = await req.json();
    username = String(body.username ?? '').trim().toLowerCase();
    password = String(body.password ?? '');
  } catch {
    return reply({ error: 'bad_request' }, 400);
  }
  if (!username || !password) return reply({ error: 'invalid_credentials' });

  const url = Deno.env.get('SUPABASE_URL')!;
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });

  // 1. 아이디 → 회원 번호 → 이메일 (서버 안에서만)
  const { data: profile } = await admin
    .from('profiles')
    .select('id')
    .eq('username', username)
    .maybeSingle();

  // 없는 아이디도 '비밀번호 틀림'과 같은 답을 줘요 (아이디 존재 여부를 흘리지 않게)
  if (!profile) return reply({ error: 'invalid_credentials' });

  const { data: userData, error: userError } = await admin.auth.admin.getUserById(profile.id);
  const email = userData?.user?.email;
  if (userError || !email) return reply({ error: 'invalid_credentials' });

  // 2. 그 이메일 + 비밀번호로 로그인
  const auth = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    auth: { persistSession: false },
  });
  let { data, error } = await auth.auth.signInWithPassword({ email, password });

  // 메일 인증 없이 쓰기로 해서, 예전에 '미확인'으로 남은 계정은 여기서 확인 완료로 바꾸고 다시 로그인
  // (비밀번호가 틀리면 Supabase가 'Invalid login credentials'를 주므로, 이 경우는 비밀번호가 맞은 경우예요)
  if (error && error.message.includes('Email not confirmed')) {
    await admin.auth.admin.updateUserById(profile.id, { email_confirm: true });
    ({ data, error } = await auth.auth.signInWithPassword({ email, password }));
  }

  if (error) {
    if (error.status === 429) return reply({ error: 'rate_limited' });
    return reply({ error: 'invalid_credentials' });
  }

  // 3. 로그인 토큰만 돌려주기 (사이트가 이걸로 로그인 상태가 돼요)
  return reply({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  });
});
