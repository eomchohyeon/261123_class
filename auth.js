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


// 3. 회원가입 페이지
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

    // 이미 쓰는 아이디인지 먼저 확인
    const check = await db.rpc('is_username_available', { p_username: username });
    if (check.error) {
      showMessage('문제가 생겼어요. 잠시 후 다시 시도해 주세요.', 'error');
      setLoading(signupForm, false, '가입하기');
      return;
    }
    if (check.data === false) {
      showMessage('이미 사용 중인 아이디예요. 다른 아이디를 정해주세요.', 'error');
      setLoading(signupForm, false, '가입하기');
      signupForm.username.focus();
      return;
    }

    // 아이디·이름은 함께 보내면 profiles 표에 자동 저장돼요 (sql/07 참고)
    const { data, error } = await db.auth.signUp({
      email: signupForm.email.value.trim(),
      password: signupForm.password.value,
      options: { data: { username: username, name: signupForm.elements['name'].value.trim() } },
    });

    if (error) {
      showMessage(toKorean(error), 'error');
      setLoading(signupForm, false, '가입하기');
      return;
    }

    // 메일 인증이 꺼져 있으면 바로 로그인 상태 → 메인으로
    if (data.session) {
      location.href = 'index.html';
      return;
    }

    // 메일 인증이 켜져 있으면 확인 메일 안내
    signupForm.reset();
    showMessage('가입 확인 메일을 보냈어요. 메일의 링크를 누른 뒤 로그인해 주세요.', 'success');
    setLoading(signupForm, false, '가입하기');
  });
}
