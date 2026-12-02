// =========================================================
// 내 정보 (mypage.html) — 로그인한 회원만 볼 수 있어요
// 로그인하지 않았으면 로그인.html로 보내요.
// =========================================================

// 로그인 방법 이름 (Supabase가 알려주는 값 → 한국어)
const providerLabels = {
  email: '아이디 · 비밀번호',
  kakao: '카카오',
  google: '구글',
};

function goLogin() {
  location.replace('로그인.html');   // replace: 뒤로 가기로 이 페이지에 다시 오지 않게
}

// 2026-12-02T... → "2026년 12월 2일"
function formatDate(value) {
  return new Date(value).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function setText(id, text) {
  document.getElementById(id).textContent = text || '-';
}


async function showMypage() {
  // 1. 로그인한 회원인지 Supabase 서버에 확인
  const { data, error } = await db.auth.getUser();
  if (error || !data.user) {
    goLogin();
    return;
  }
  const user = data.user;

  // 2. 아이디·이름은 profiles 표에서 (본인 정보만 읽을 수 있어요)
  const { data: profile } = await db
    .from('profiles')
    .select('username, name')
    .eq('id', user.id)
    .maybeSingle();

  const meta = user.user_metadata || {};
  const name = (profile && profile.name) || meta.name || meta.full_name || meta.nickname;
  const provider = (user.app_metadata && user.app_metadata.provider) || 'email';

  // 3. 화면 채우기
  setText('info-username', profile && profile.username);
  setText('info-name', name);
  setText('info-email', user.email || '등록된 이메일 없음');
  setText('info-created', formatDate(user.created_at));
  setText('info-provider', providerLabels[provider] || provider);
  setText('mypage-greeting', (name || '회원') + '님, 반가워요!');

  document.getElementById('mypage').hidden = false;
}


// 로그아웃 → 메인으로
document.getElementById('logout-button').addEventListener('click', async function () {
  await db.auth.signOut();
  location.href = 'index.html';
});

// 다른 탭에서 로그아웃해도 이 페이지에서 나가기
db.auth.onAuthStateChange(function (event) {
  if (event === 'SIGNED_OUT') goLogin();
});


showMypage();
