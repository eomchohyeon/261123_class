-- =========================================================
-- (테스트용) 페이지 나누기 확인하기
-- 메뉴가 12개를 넘으면 '2페이지' 버튼이 생기는지 보려고 가짜 메뉴 12개를 넣어요.
-- 확인이 끝나면 아래 '테스트 메뉴 지우기'를 꼭 실행하세요.
-- =========================================================

-- ---------- 테스트 메뉴 12개 넣기 ----------
insert into menus (name, description, price, image, sort_order, is_visible)
select
  'Test Menu ' || n,
  '페이지 확인용 테스트 메뉴입니다.',
  5000 + n * 100,
  'images/latte-with-cookie.jpg',
  100 + n,
  true
from generate_series(1, 12) as n;


-- ---------- 테스트 메뉴 지우기 ----------
delete from menus
where name like 'Test Menu %';
