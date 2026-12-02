-- =========================================================
-- 2단계. 지금 사이트에 있는 메뉴를 표에 넣기
-- 사용법: SQL Editor > New query 에 전체 붙여넣기 > Run
-- 주의: 두 번 실행하면 메뉴가 두 번씩 들어가요. 한 번만 실행하세요.
--       (잘못 넣었으면 04번 파일의 '전체 확인'과 '삭제' 예시를 참고)
-- =========================================================

insert into menus (name, description, price, image, sort_order, is_visible) values
  ('Cream Latte',
   '부드러운 크림과 에스프레소가 어우러진 시그니처 라떼',
   6500, 'images/latte-art.jpg', 1, true),

  ('Classic Tiramisu',
   '진한 마스카포네 크림과 커피 향을 담은 수제 티라미수',
   7000, 'images/tiramisu.jpg', 2, true),

  ('Mellow Ade',
   '레몬과 허브를 사용한 상큼한 시그니처 에이드',
   6000, 'images/lemon-ade.jpg', 3, true),

  -- 딸기라떼: 설명과 가격을 아직 정하지 않아서 '숨김(false)' 상태로 넣어둬요.
  -- 정해지면 04번 파일의 예시로 설명·가격을 넣고 is_visible 을 true 로 바꾸세요.
  ('Strawberry Latte',
   null,
   0, 'images/strawberry-latte.jpg', 4, false);

-- 잘 들어갔는지 확인
select * from menus order by sort_order;
