-- =========================================================
-- 메뉴 관리 예시 모음 (필요한 블록만 골라서 실행)
-- 사용법: 필요한 부분만 복사 > SQL Editor 에 붙여넣기 > 값 바꾸기 > Run
--         또는 전체를 붙여넣고, 실행할 줄만 마우스로 선택한 뒤 Run
-- '--' 로 시작하는 줄은 설명(주석)이라 실행되지 않아요.
-- =========================================================


-- ---------- 전체 확인 ----------
select id, name, price, sort_order, is_visible
from menus
order by sort_order;


-- ---------- 가격 바꾸기 ----------
update menus
set price = 6800
where name = 'Cream Latte';


-- ---------- 설명 바꾸기 ----------
update menus
set description = '새 설명을 여기에 적어요'
where name = 'Mellow Ade';


-- ---------- 딸기라떼 완성해서 보이게 하기 ----------
update menus
set description = '딸기라떼 설명을 여기에 적어요',
    price = 6500,
    is_visible = true
where name = 'Strawberry Latte';


-- ---------- 잠깐 숨기기 (품절 등) ----------
update menus
set is_visible = false
where name = 'Classic Tiramisu';


-- ---------- 다시 보이게 하기 ----------
update menus
set is_visible = true
where name = 'Classic Tiramisu';


-- ---------- 순서 바꾸기 (작은 숫자가 위) ----------
update menus set sort_order = 1 where name = 'Mellow Ade';
update menus set sort_order = 3 where name = 'Cream Latte';


-- ---------- 새 메뉴 추가 ----------
-- 사진은 images 폴더에 먼저 넣고, 그 파일 이름을 image 에 적어요.
insert into menus (name, description, price, image, sort_order, is_visible)
values ('New Menu', '메뉴 설명', 5000, 'images/파일이름.jpg', 5, true);


-- ---------- 메뉴 완전히 삭제 (되돌릴 수 없어요! 보통은 '숨기기'를 추천) ----------
delete from menus
where name = 'New Menu';
