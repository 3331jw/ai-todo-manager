-- ============================================================
-- AI Todo Manager - Supabase 스키마 정의
-- Supabase SQL Editor에서 바로 실행 가능
-- ============================================================

-- =========================
-- 1. public.users 테이블
-- auth.users(id)와 1:1 연결되는 사용자 프로필 테이블
-- =========================

create table public.users (
  id           uuid        primary key references auth.users(id) on delete cascade,
  email        text        not null,
  display_name text        not null default '',
  created_at   timestamptz not null default now()
);

comment on table  public.users              is '사용자 프로필 테이블 (auth.users 와 1:1)';
comment on column public.users.id           is '사용자 고유 식별자 (auth.users.id 참조)';
comment on column public.users.email        is '사용자 이메일';
comment on column public.users.display_name is '사용자 표시 이름';
comment on column public.users.created_at   is '계정 생성일';

-- =========================
-- 2. public.todos 테이블
-- 각 사용자(user_id)별 할 일 관리 테이블
-- =========================

create table public.todos (
  id            uuid        primary key default gen_random_uuid(),
  user_id       uuid        not null references public.users(id) on delete cascade,
  title         text        not null,
  description   text        not null default '',
  created_date  timestamptz not null default now(),
  due_date      timestamptz not null,
  priority      text        not null default 'medium'
                            check (priority in ('high', 'medium', 'low')),
  category      text[]      not null default '{}',
  completed     boolean     not null default false
);

comment on table  public.todos              is '할 일 관리 테이블';
comment on column public.todos.id           is '할 일 고유 식별자';
comment on column public.todos.user_id      is '소유 사용자 ID (users.id 참조)';
comment on column public.todos.title        is '할 일 제목';
comment on column public.todos.description  is '상세 설명';
comment on column public.todos.created_date is '생성일';
comment on column public.todos.due_date     is '마감일';
comment on column public.todos.priority     is '우선순위 (high / medium / low)';
comment on column public.todos.category     is '카테고리 배열 (업무 / 개인 / 학습)';
comment on column public.todos.completed    is '완료 여부';

-- =========================
-- 3. 인덱스
-- =========================

create index idx_todos_user_id   on public.todos (user_id);
create index idx_todos_due_date  on public.todos (due_date);
create index idx_todos_priority  on public.todos (priority);
create index idx_todos_completed on public.todos (completed);

-- =========================
-- 4. RLS 활성화
-- =========================

alter table public.users enable row level security;
alter table public.todos enable row level security;

-- =========================
-- 5. RLS 정책 - public.users
-- 소유자 본인만 읽기/쓰기 가능
-- =========================

create policy "users: 본인 프로필 조회"
  on public.users for select
  to authenticated
  using (auth.uid() = id);

create policy "users: 본인 프로필 생성"
  on public.users for insert
  to authenticated
  with check (auth.uid() = id);

create policy "users: 본인 프로필 수정"
  on public.users for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- =========================
-- 6. RLS 정책 - public.todos
-- 소유자 본인만 CRUD 가능
-- =========================

create policy "todos: 본인 할 일 조회"
  on public.todos for select
  to authenticated
  using (auth.uid() = user_id);

create policy "todos: 본인 할 일 생성"
  on public.todos for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "todos: 본인 할 일 수정"
  on public.todos for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "todos: 본인 할 일 삭제"
  on public.todos for delete
  to authenticated
  using (auth.uid() = user_id);

-- =========================
-- 7. 트리거 - 회원가입 시 자동으로 users 행 생성
-- =========================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.users (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'display_name', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
