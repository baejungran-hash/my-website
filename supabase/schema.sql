-- THE 54KM 회원 · 게시글 데이터베이스
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여 넣고 Run 하세요. (여러 번 실행해도 안전해요)

-- =========================================================
-- 1. 회원 정보 (profiles)
-- =========================================================
create table if not exists public.profiles (
  id               uuid primary key references auth.users on delete cascade,
  email            text not null,
  name             text not null default '',
  phone            text,
  gender           text,                 -- 여성 / 남성 / 선택안함
  birthdate        date,
  region           text,
  interests        text[] not null default '{}',
  role             text not null default 'member' check (role in ('member', 'staff', 'admin')),
  agreed_privacy_at timestamptz,
  agreed_marketing boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- 권한 확인 함수 (RLS 안에서 써도 재귀가 생기지 않도록 security definer)
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('staff', 'admin'));
$$;

-- 가입하면 auth.users 의 추가 정보(raw_user_meta_data)로 profiles 를 만들어요
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (id, email, name, phone, gender, birthdate, region, interests, agreed_privacy_at, agreed_marketing)
  values (
    new.id,
    new.email,
    coalesce(m->>'name', ''),
    nullif(m->>'phone', ''),
    nullif(m->>'gender', ''),
    case when coalesce(m->>'birthdate', '') ~ '^\d{4}-\d{2}-\d{2}$' then (m->>'birthdate')::date end,
    nullif(m->>'region', ''),
    coalesce(array(select jsonb_array_elements_text(case when jsonb_typeof(m->'interests') = 'array' then m->'interests' else '[]'::jsonb end)), '{}'),
    case when m->>'agreed_privacy' = 'true' then now() end,
    coalesce(m->>'agreed_marketing', 'false') = 'true'
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 이메일이 바뀌면 profiles 에도 반영
create or replace function public.sync_user_email() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end $$;
drop trigger if exists on_auth_user_email on auth.users;
create trigger on_auth_user_email after update of email on auth.users
  for each row execute function public.sync_user_email();

-- 회원이 스스로 역할(role)이나 동의 시각을 바꾸지 못하게 막아요
-- (SQL Editor 처럼 로그인 사용자 없이 실행할 때는 허용 -> 첫 관리자 지정용)
create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role then raise exception '역할은 관리자만 바꿀 수 있어요'; end if;
    new.agreed_privacy_at := old.agreed_privacy_at;
    new.email := old.email;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists guard_profile on public.profiles;
create trigger guard_profile before update on public.profiles
  for each row execute function public.guard_profile();

drop policy if exists "본인 또는 관리자 조회" on public.profiles;
create policy "본인 또는 관리자 조회" on public.profiles for select
  using (id = auth.uid() or public.is_admin());

drop policy if exists "본인 또는 관리자 수정" on public.profiles;
create policy "본인 또는 관리자 수정" on public.profiles for update
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- 관리자: 회원 삭제 (로그인 계정까지 함께 지워요)
create or replace function public.admin_delete_user(target uuid) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception '관리자만 회원을 삭제할 수 있어요'; end if;
  if target = auth.uid() then raise exception '본인 계정은 여기서 삭제할 수 없어요'; end if;
  delete from auth.users where id = target;
end $$;

-- 회원 탈퇴 (본인)
create or replace function public.delete_me() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception '로그인이 필요해요'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke all on function public.admin_delete_user(uuid) from public, anon;
revoke all on function public.delete_me() from public, anon;
grant execute on function public.admin_delete_user(uuid) to authenticated;
grant execute on function public.delete_me() to authenticated;

-- =========================================================
-- 2. 게시글 (posts) - 운영진이 쓰는 글
--    기존 아임웹 글(저장소의 마크다운)은 그대로 두고,
--    운영진이 수정·삭제하면 같은 idx 로 여기 행이 생겨 원래 글을 대신해요.
-- =========================================================
create sequence if not exists public.post_idx_seq start 300000001;

create table if not exists public.posts (
  id             bigserial primary key,
  board          text not null,
  idx            bigint not null unique default nextval('public.post_idx_seq'),
  title          text not null default '',
  category       text,
  category_color text,
  author         text,
  content_html   text not null default '',
  thumbnail_url  text,
  published_at   timestamptz not null default now(),
  legacy         boolean not null default false,  -- 기존 아임웹 글을 대신하는 행
  is_deleted     boolean not null default false,  -- 기존 글 삭제 표시
  created_by     uuid references auth.users on delete set null,
  updated_by     uuid references auth.users on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists posts_board_idx on public.posts (board, published_at desc);
alter table public.posts enable row level security;

create or replace function public.touch_post() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  if tg_op = 'INSERT' then new.created_by := coalesce(new.created_by, auth.uid()); end if;
  return new;
end $$;
drop trigger if exists touch_post on public.posts;
create trigger touch_post before insert or update on public.posts
  for each row execute function public.touch_post();

drop policy if exists "누구나 조회" on public.posts;
create policy "누구나 조회" on public.posts for select using (true);

drop policy if exists "운영진 작성" on public.posts;
create policy "운영진 작성" on public.posts for insert with check (public.is_staff());

drop policy if exists "운영진 수정" on public.posts;
create policy "운영진 수정" on public.posts for update using (public.is_staff()) with check (public.is_staff());

drop policy if exists "운영진 삭제" on public.posts;
create policy "운영진 삭제" on public.posts for delete using (public.is_staff());

-- =========================================================
-- API 접근 권한 (행 단위 제한은 위의 RLS 정책이 해요)
-- =========================================================
grant usage on schema public to anon, authenticated;
grant select on public.posts to anon, authenticated;
grant insert, update, delete on public.posts to authenticated;
grant usage, select on sequence public.posts_id_seq, public.post_idx_seq to authenticated;
grant select, update on public.profiles to authenticated;
grant execute on function public.is_admin(), public.is_staff() to anon, authenticated;

-- =========================================================
-- 3. 게시글 이미지 저장소 (Storage: post-images)
-- =========================================================
insert into storage.buckets (id, name, public)
values ('post-images', 'post-images', true)
on conflict (id) do nothing;

drop policy if exists "post-images 운영진 업로드" on storage.objects;
create policy "post-images 운영진 업로드" on storage.objects for insert
  with check (bucket_id = 'post-images' and public.is_staff());

drop policy if exists "post-images 운영진 수정" on storage.objects;
create policy "post-images 운영진 수정" on storage.objects for update
  using (bucket_id = 'post-images' and public.is_staff());

drop policy if exists "post-images 운영진 삭제" on storage.objects;
create policy "post-images 운영진 삭제" on storage.objects for delete
  using (bucket_id = 'post-images' and public.is_staff());

-- =========================================================
-- 4. 첫 관리자 지정 (사이트에서 가입한 뒤, 이메일을 바꿔서 한 줄만 실행)
-- =========================================================
-- update public.profiles set role = 'admin' where email = '관리자이메일@example.com';

-- =========================================================
-- 5. 글이 바뀌면 사이트 다시 빌드 (Vercel Deploy Hook)
--    Vercel > Settings > Git > Deploy Hooks 에서 만든 주소를 넣어 실행하세요.
--    주소는 비밀이라 저장소에는 넣지 않아요. (이미 설정됨: 2026-12-19)
-- =========================================================
-- create extension if not exists pg_net with schema extensions;
-- create or replace function public.request_site_rebuild() returns trigger
-- language plpgsql security definer set search_path = public, extensions as $$
-- begin
--   perform net.http_post(url := '여기에 Deploy Hook 주소');
--   return null;
-- end $$;
-- revoke all on function public.request_site_rebuild() from public, anon, authenticated;
-- drop trigger if exists posts_rebuild on public.posts;
-- create trigger posts_rebuild after insert or update or delete on public.posts
--   for each statement execute function public.request_site_rebuild();
