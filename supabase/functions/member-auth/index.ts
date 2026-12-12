import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const projectUrl = Deno.env.get('SUPABASE_URL')!;
const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const admin = createClient(projectUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const authClient = createClient(projectUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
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
    const { mode, username, password } = await request.json();
    const usernameDisplay = String(username || '').trim().normalize('NFKC');
    const usernameNorm = usernameDisplay.toLowerCase();
    if (!/^[\p{L}\p{N}_.-]{3,32}$/u.test(usernameNorm) || typeof password !== 'string' || password.length < 8) {
      return reply({ error: '帳號需為 3 至 32 字，可用中英文、數字、點、底線或連字號；密碼至少 8 個字元。' }, 400);
    }

    if (mode === 'signup') {
      const { data: existing, error: lookupError } = await admin
        .from('macroleft_member_accounts').select('user_id').eq('username_norm', usernameNorm).maybeSingle();
      if (lookupError) return reply({ error: '會員資料表尚未完成設定。' }, 500);
      if (existing) return reply({ error: '此帳號名稱已被使用。' }, 409);

      const authEmail = `member-${crypto.randomUUID()}@macroleft.invalid`;
      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email: authEmail,
        password,
        email_confirm: true,
        user_metadata: { username: usernameDisplay },
      });
      if (createError || !created.user) return reply({ error: createError?.message || '建立帳號失敗。' }, 400);

      const { error: mappingError } = await admin.from('macroleft_member_accounts').insert({
        user_id: created.user.id,
        username: usernameDisplay,
        username_norm: usernameNorm,
        auth_email: authEmail,
      });
      if (mappingError) {
        await admin.auth.admin.deleteUser(created.user.id, false);
        return reply({ error: '此帳號名稱已被使用，請換一個名稱。' }, 409);
      }
    } else if (mode !== 'login') {
      return reply({ error: '不支援的會員操作。' }, 400);
    }

    const { data: account, error: accountError } = await admin
      .from('macroleft_member_accounts').select('auth_email').eq('username_norm', usernameNorm).maybeSingle();
    if (accountError || !account) return reply({ error: '帳號名稱或密碼不正確。' }, 401);

    const { data: signedIn, error: signInError } = await authClient.auth.signInWithPassword({
      email: account.auth_email,
      password,
    });
    if (signInError || !signedIn.session) return reply({ error: '帳號名稱或密碼不正確。' }, 401);
    return reply({ session: signedIn.session });
  } catch {
    return reply({ error: '無法完成會員驗證，請稍後再試。' }, 500);
  }
});
