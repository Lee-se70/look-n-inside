-- =========================================================
-- Look n Inside — 문의(inquiries) 테이블
-- Supabase → SQL Editor 에 그대로 붙여 실행하세요.
-- =========================================================

create extension if not exists "pgcrypto";

create table if not exists public.inquiries (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  name          text        not null,
  organization  text,
  contact       text        not null,
  inquiry_type  text        not null default 'etc'
                check (inquiry_type in ('lecture', 'consulting', 'certification', 'kit', 'etc')),
  message       text        not null,
  source        text        not null default 'look-n-inside',
  user_agent    text,
  status        text        not null default 'new'
                check (status in ('new', 'contacted', 'closed')),
  memo          text
);

comment on table  public.inquiries is 'Look n Inside 브랜드 페이지 문의';
comment on column public.inquiries.contact is '회신용 이메일 또는 전화번호';
comment on column public.inquiries.status  is 'new: 신규 / contacted: 회신함 / closed: 종료';

create index if not exists inquiries_created_at_idx on public.inquiries (created_at desc);
create index if not exists inquiries_status_idx     on public.inquiries (status, created_at desc);

-- ---------- 접근 권한 ----------
-- 사이트는 anon key 로 INSERT 만 한다. SELECT 는 막아 두어
-- anon key 가 공개되어도 문의 내용을 읽을 수 없게 한다.
alter table public.inquiries enable row level security;

drop policy if exists "anon can insert inquiries" on public.inquiries;
create policy "anon can insert inquiries"
  on public.inquiries
  for insert
  to anon
  with check (
    length(name) between 1 and 40
    and length(contact) between 1 and 100
    and length(message) between 1 and 2000
    and inquiry_type in ('lecture', 'consulting', 'certification', 'kit', 'etc')
  );

-- (선택) service_role 은 테이블 소유자 권한으로 모든 작업 가능.
-- 로그인한 관리자만 읽게 하려면 아래처럼 authenticated 정책을 추가한다.
-- drop policy if exists "authenticated can read inquiries" on public.inquiries;
-- create policy "authenticated can read inquiries"
--   on public.inquiries for select to authenticated using (true);

grant insert on public.inquiries to anon;
grant select, insert, update, delete on public.inquiries to service_role;

-- ---------- 확인용 ----------
-- select * from public.inquiries order by created_at desc limit 20;
