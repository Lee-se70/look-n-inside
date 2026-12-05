-- =========================================================
-- Look n Inside — 기존 inquiries 테이블에 '자격증 과정' 문의 유형 추가
-- 2026-12-05 · 문의 폼에 `certification` 유형이 생기면서 필요해졌다.
-- Supabase → SQL Editor 에 그대로 붙여 실행하세요. (한 번만)
-- =========================================================

-- 1) 컬럼 CHECK 제약 교체 (기존 제약 이름은 자동 생성된 inquiries_inquiry_type_check)
alter table public.inquiries drop constraint if exists inquiries_inquiry_type_check;
alter table public.inquiries
  add constraint inquiries_inquiry_type_check
  check (inquiry_type in ('lecture', 'consulting', 'certification', 'kit', 'etc'));

-- 2) anon INSERT 정책도 같은 목록으로 교체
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

-- 확인: 제약이 바뀌었는지
-- select conname, pg_get_constraintdef(oid)
--   from pg_constraint where conrelid = 'public.inquiries'::regclass;
