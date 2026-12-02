-- =========================================================
-- 1단계. 메뉴 표(테이블) 만들기
-- 사용법: Supabase > SQL Editor > New query 에 전체 붙여넣기 > Run
-- 성공하면 "Success. No rows returned" 가 나와요.
-- =========================================================

create table if not exists menus (
  id          bigint generated always as identity primary key,  -- 자동 번호
  name        text not null,                                     -- 메뉴 이름 (필수)
  description text,                                              -- 설명
  price       integer not null,                                  -- 가격, 숫자만 (예: 6500)
  image       text,                                              -- 사진 경로 (예: images/latte-art.jpg)
  sort_order  integer default 0,                                 -- 보여줄 순서 (작은 숫자가 위)
  is_visible  boolean default true,                              -- 사이트에 보이기(true) / 숨기기(false)
  created_at  timestamptz default now()                          -- 만든 날짜 (자동)
);
