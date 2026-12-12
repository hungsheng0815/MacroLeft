import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const projectUrl = Deno.env.get('SUPABASE_URL')!;
const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const admin = createClient(projectUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...cors, 'Content-Type': 'application/json' },
});

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (request.method !== 'POST') return reply({ error: 'Method not allowed.' }, 405);

  try {
    const token = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
    if (!token) return reply({ error: '請先登入。' }, 401);
    const { password } = await request.json();
    if (typeof password !== 'string' || !password) return reply({ error: '請輸入密碼確認。' }, 400);

    const userClient = createClient(projectUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userResult, error: userError } = await userClient.auth.getUser(token);
    if (userError || !userResult.user) return reply({ error: '登入工作階段已失效，請重新登入。' }, 401);

    const { data: account, error: accountError } = await admin.from('macroleft_member_accounts')
      .select('auth_email').eq('user_id', userResult.user.id).maybeSingle();
    if (accountError || !account) return reply({ error: '找不到會員帳號資料。' }, 404);

    const verifier = createClient(projectUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error: passwordError } = await verifier.auth.signInWithPassword({ email: account.auth_email, password });
    if (passwordError) return reply({ error: '密碼不正確，帳號未刪除。' }, 401);

    const { error: deleteError } = await admin.auth.admin.deleteUser(userResult.user.id, false);
    if (deleteError) return reply({ error: '刪除帳號失敗，請稍後再試。' }, 500);
    return reply({ deleted: true });
  } catch {
    return reply({ error: '無法刪除帳號，請稍後再試。' }, 500);
  }
});
