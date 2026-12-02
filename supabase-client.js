// =========================================================
// Supabase 연결 (모든 페이지가 같이 써요)
// 메뉴(menu.js), 로그인·회원가입(auth.js)이 여기서 만든 db를 사용해요.
// =========================================================

const SUPABASE_URL = 'https://jhgmtdwusivrkhjmzkgb.supabase.co';
// Supabase > Project Settings > API Keys 의 'Publishable key' (공개용 키라 사이트에 넣어도 괜찮아요)
const SUPABASE_KEY = 'sb_publishable_0X9HPSSlF3MzlGFic2JG3A_t_7ouxs_';

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
