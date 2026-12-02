-- =========================================================
-- 7단계. 회원 아이디 (profiles 표)
-- 비밀번호는 Supabase Auth가 암호화해서 따로 보관해요. 이 표에는 아이디·이름만 있어요.
-- (이미 적용됨. 새 프로젝트에서 다시 만들 때만 실행하세요)
-- =========================================================

-- 아이디: 영문 소문자·숫자·밑줄(_) 4~20자, 겹치면 안 됨
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{4,20}$'),
  name text,
  created_at timestamptz default now()
);

-- 보안: 로그인한 회원은 '내 정보'만 읽을 수 있음
alter table public.profiles enable row level security;

create policy "Users can read own profile"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

grant select on public.profiles to authenticated, service_role;


-- 회원가입하면 profiles 표에 아이디·이름을 자동으로 저장
-- (대시보드에서 아이디 없이 직접 만든 회원은 user_xxxxxxxx 로 임시 아이디)
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username, name)
  values (
    new.id,
    coalesce(lower(new.raw_user_meta_data->>'username'), 'user_' || substr(replace(new.id::text, '-', ''), 1, 8)),
    new.raw_user_meta_data->>'name'
  );
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- 회원가입 화면에서 '이미 쓰는 아이디인지' 확인용 (아이디 존재 여부만 알려줘요)
create function public.is_username_available(p_username text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (select 1 from public.profiles where username = lower(p_username));
$$;

revoke execute on function public.is_username_available(text) from public;
grant execute on function public.is_username_available(text) to anon, authenticated;
