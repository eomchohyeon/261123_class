-- =========================================================
-- 3단계. 보안 설정 (RLS: 행 단위 보안)
-- 사용법: SQL Editor > New query 에 전체 붙여넣기 > Run
--
-- 결과:
--   - 웹사이트 방문자: '보이기(true)' 메뉴를 '읽기'만 가능
--   - 추가 · 수정 · 삭제: 방문자는 불가능
--   - Supabase 대시보드(Table Editor, SQL Editor)에서는 지금처럼 자유롭게 관리 가능
-- =========================================================

-- 웹사이트 방문자(anon)에게 menus 표 '읽기' 권한 주기
-- (최근 Supabase 프로젝트는 SQL로 만든 표에 이 권한이 자동으로 안 붙어요)
grant select on public.menus to anon, authenticated;

-- 보안 켜기 (켜는 순간 기본값은 '아무도 못 읽음')
alter table menus enable row level security;

-- 예외 규칙: 누구나 '보이기' 메뉴는 읽을 수 있음
drop policy if exists "Anyone can read visible menus" on menus;

create policy "Anyone can read visible menus"
  on menus
  for select
  to anon, authenticated
  using (is_visible = true);
