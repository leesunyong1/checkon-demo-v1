-- ==============================================================================
-- CheckOn (Call2Me) Supabase Schema
-- ==============================================================================

-- 1. Beta Applicants Table (1기 베타 테스터 신청자 명단)
create table if not exists public.beta_applicants (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  industry text not null,
  region text,
  operation_type text not null,
  booking_methods text[] not null default '{}',
  pain_point text not null,
  contact_method text not null,
  contact_info text not null,
  privacy_agreed boolean not null default true
);

-- RLS (Row Level Security) 설정
alter table public.beta_applicants enable row level security;

-- 누구나 베타 신청서를 등록(INSERT)할 수 있도록 허용
create policy "Allow public insert to beta_applicants"
  on public.beta_applicants
  for insert
  with check (true);

-- 관리자(인증된 사용자)만 신청자 목록 조회(SELECT) 가능
create policy "Allow authenticated users to read beta_applicants"
  on public.beta_applicants
  for select
  to authenticated
  using (true);

-- 2. User Profiles Table (원장님 / 마스터 관리자 프로필)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  display_name text,
  role text not null default 'owner', -- 'master' | 'owner' | 'staff'
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view their own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id);

-- 회원가입 시 public.profiles 자동 생성 트리거 (Optional)
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, display_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    case when new.email = 'mac' or new.email = 'owner@checkon.kr' or new.email = 'run.baton@gmail.com' then 'master' else 'owner' end
  );
  return new;
end;
$$ language plpgsql security definer;

-- Trigger definition
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
