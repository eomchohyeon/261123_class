// =========================================================
// 로그인 · 회원가입 · 로그아웃 (Supabase Auth)
// 메인(index.html), 로그인.html, 회원가입.html 에서 같이 써요.
// 페이지에 있는 요소만 찾아서 동작해요.
// =========================================================

const authMessage = document.getElementById('auth-message');

// 안내 문구 보여주기 (type: 'error' 또는 'success')
function showMessage(text, type) {
  if (!authMessage) return;
  authMessage.textContent = text;
  authMessage.className = 'auth-message is-' + type;
}

// Supabase 영어 오류 → 한국어 안내
function toKorean(error) {
  const msg = error.message || '';
  if (msg.includes('Invalid login credentials')) return '이메일 또는 비밀번호가 맞지 않아요.';
  if (msg.includes('Email not confirmed')) return '메일함에서 가입 확인 메일의 링크를 먼저 눌러주세요.';
  if (msg.includes('already registered')) return '이미 가입된 이메일이에요. 로그인해 주세요.';
  if (msg.includes('Database error saving new user')) return '이미 사용 중인 아이디예요. 다른 아이디를 정해주세요.';
  if (msg.includes('not authorized') || msg.includes('sending confirmation')) return '가입 확인 메일을 보내지 못했어요. 관리자에게 문의해 주세요.';
  if (msg.includes('Signups not allowed')) return '지금은 회원가입을 받지 않고 있어요.';
  if (msg.includes('Password should be')) return '비밀번호는 6자 이상으로 정해주세요.';
  if (msg.includes('valid email') || msg.includes('invalid format')) return '이메일 주소를 다시 확인해 주세요.';
  if (msg.includes('rate limit') || error.status === 429) return '시도가 너무 많아요. 잠시 후 다시 해주세요.';
  return '문제가 생겼어요. 잠시 후 다시 시도해 주세요.';
}

// 버튼을 잠깐 '처리 중' 상태로
function setLoading(form, loading, label) {
  const button = form.querySelector('.auth-submit');
  button.disabled = loading;
  button.textContent = label;
}


// 1. 메인 화면 Header 버튼: 로그인 상태면 '로그아웃'으로 바꾸기
const authLink = document.getElementById('auth-link');

if (authLink) {
  db.auth.getSession().then(function (result) {
    if (!result.data.session) return;   // 로그인 안 됨 → 그대로 '로그인'

    authLink.textContent = '로그아웃';

    // 로그인했을 때만 '내 정보' 링크 보이기
    const mypageLink = document.getElementById('mypage-link');
    if (mypageLink) mypageLink.hidden = false;

    authLink.addEventListener('click', async function (event) {
      event.preventDefault();
      await db.auth.signOut();
      authLink.textContent = '로그인';
      location.reload();
    });
  });
}


// 2. 로그인 페이지 (아이디 + 비밀번호)
// 아이디로 이메일을 찾는 일은 Supabase 서버(login-with-username 함수)가 해요.
// 그래서 방문자에게 다른 회원의 이메일이 보이지 않아요.
const loginErrors = {
  invalid_credentials: '아이디 또는 비밀번호가 맞지 않아요.',
  email_not_confirmed: '메일함에서 가입 확인 메일의 링크를 먼저 눌러주세요.',
  rate_limited: '시도가 너무 많아요. 잠시 후 다시 해주세요.',
};

const loginForm = document.getElementById('login-form');

if (loginForm) {
  loginForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    setLoading(loginForm, true, '로그인 중…');

    const { data, error } = await db.functions.invoke('login-with-username', {
      body: {
        username: loginForm.username.value.trim(),
        password: loginForm.password.value,
      },
    });

    if (error || !data || data.error) {
      const code = data && data.error;
      showMessage(loginErrors[code] || '문제가 생겼어요. 잠시 후 다시 시도해 주세요.', 'error');
      setLoading(loginForm, false, '로그인');
      return;
    }

    // 서버가 준 로그인 토큰으로 로그인 상태 만들기
    await db.auth.setSession({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
    });

    location.href = 'index.html';   // 성공 → 메인으로
  });
}


// 2-1. 소셜 로그인 (카카오 · 구글 · 네이버)
// 카카오·구글은 Supabase 기본 기능(signInWithOAuth), 네이버는 Supabase 기본 지원이 없어 준비 중.
// 키 설정: Supabase > Authentication > Sign In / Providers 에서 각 서비스를 켜고 키 입력
const providerNames = { kakao: '카카오', google: '구글', naver: '네이버' };

document.querySelectorAll('[data-provider]').forEach(function (button) {
  button.addEventListener('click', async function () {
    const provider = button.dataset.provider;
    const label = providerNames[provider];

    if (provider === 'naver') {
      showMessage('네이버 로그인은 준비 중이에요. 카카오나 구글로 로그인해 주세요.', 'error');
      return;
    }

    // 소셜 로그인은 로그인 후 사이트 주소로 돌아와야 해서, 파일을 바로 연 상태(file://)에서는 안 돼요
    if (location.protocol === 'file:') {
      showMessage('소셜 로그인은 Live Server 같은 웹 주소(http)로 열어야 동작해요.', 'error');
      return;
    }

    // Supabase에서 이 서비스가 켜져 있는지 먼저 확인 (꺼져 있으면 오류 화면으로 넘어가지 않게)
    try {
      const res = await fetch(SUPABASE_URL + '/auth/v1/settings', { headers: { apikey: SUPABASE_KEY } });
      const settings = await res.json();
      if (!settings.external || !settings.external[provider]) {
        showMessage(label + ' 로그인이 아직 Supabase에서 켜지지 않았어요.', 'error');
        return;
      }
    } catch (e) {
      showMessage('문제가 생겼어요. 잠시 후 다시 시도해 주세요.', 'error');
      return;
    }

    showMessage(label + ' 로그인 화면으로 이동할게요…', 'success');

    // 로그인 끝나면 메인(index.html)으로 돌아와요
    const { error } = await db.auth.signInWithOAuth({
      provider: provider,
      options: { redirectTo: new URL('index.html', location.href).href },
    });
    if (error) showMessage('문제가 생겼어요. 잠시 후 다시 시도해 주세요.', 'error');
  });
});


// 3. 회원가입 페이지
const signupErrors = {
  username_taken: '이미 사용 중인 아이디예요. 다른 아이디를 정해주세요.',
  invalid_username: '아이디는 영문·숫자·밑줄(_) 4~20자로 정해주세요.',
  invalid_name: '이름을 입력해 주세요.',
  email_taken: '이미 가입된 이메일이에요. 로그인해 주세요.',
  invalid_email: '이메일 주소를 다시 확인해 주세요.',
  weak_password: '비밀번호는 6자 이상으로 정해주세요.',
};

const signupForm = document.getElementById('signup-form');

if (signupForm) {
  signupForm.addEventListener('submit', async function (event) {
    event.preventDefault();

    if (signupForm.password.value !== signupForm.passwordCheck.value) {
      showMessage('비밀번호가 서로 달라요. 다시 확인해 주세요.', 'error');
      signupForm.passwordCheck.focus();
      return;
    }

    const username = signupForm.username.value.trim().toLowerCase();   // 아이디는 소문자로 저장

    setLoading(signupForm, true, '가입 중…');

    // Supabase 서버(signup-with-username 함수)로 전송 → 확인 메일 없이 바로 가입 완료
    // 아이디·이름은 profiles 표에, 비밀번호는 Supabase Auth에 암호화돼서 저장돼요.
    const { data, error } = await db.functions.invoke('signup-with-username', {
      body: {
        username: username,
        name: signupForm.elements['name'].value.trim(),
        email: signupForm.email.value.trim(),
        password: signupForm.password.value,
      },
    });

    if (error || !data || !data.ok) {
      const code = data && data.error;
      showMessage(signupErrors[code] || '문제가 생겼어요. 잠시 후 다시 시도해 주세요.', 'error');
      setLoading(signupForm, false, '가입하기');
      if (code === 'username_taken' || code === 'invalid_username') signupForm.username.focus();
      if (code === 'email_taken' || code === 'invalid_email') signupForm.email.focus();
      return;
    }

    setLoading(signupForm, true, '가입 완료');

    // 가입 + 자동 로그인 → 안내 후 메인으로
    if (data.access_token) {
      await db.auth.setSession({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
      });
      showMessage(username + '님, 회원가입이 완료됐어요! 메인으로 이동할게요.', 'success');
      setTimeout(function () { location.href = 'index.html'; }, 1500);
      return;
    }

    // 가입은 됐지만 자동 로그인만 안 된 경우 → 로그인 페이지로
    showMessage(username + '님, 회원가입이 완료됐어요! 로그인 페이지로 이동할게요.', 'success');
    setTimeout(function () { location.href = '로그인.html'; }, 1500);
  });
}
