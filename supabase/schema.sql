-- ==============================================================================
-- CheckOn Supabase Schema (100% Idempotent / Safe for Repeated Execution)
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

-- RLS & Realtime Replica 설정
alter table public.beta_applicants enable row level security;
alter table public.beta_applicants replica identity full;

-- 누구나 베타 신청서 등록 및 관리자/데모 모드 조회 허용
drop policy if exists "Allow public insert to beta_applicants" on public.beta_applicants;
drop policy if exists "Allow authenticated users to read beta_applicants" on public.beta_applicants;
drop policy if exists "Allow public manage beta_applicants" on public.beta_applicants;
create policy "Allow public manage beta_applicants"
  on public.beta_applicants
  for all
  using (true)
  with check (true);

-- ==============================================================================
-- 2. User Profiles Table (원장님 / 마스터 관리자 프로필)
-- ==============================================================================
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  display_name text,
  role text not null default 'owner', -- 'master' | 'owner' | 'staff'
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

-- 회원가입 시 public.profiles 자동 생성 트리거 (search_path 및 널 세이프티 적용)
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, display_name, role)
  values (
    new.id,
    new.email,
    coalesce(
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name',
      case when new.email is not null then split_part(new.email, '@', 1) else null end,
      '대표님'
    ),
    case when new.email in ('mac', 'owner@checkon.kr', 'run.baton@gmail.com') then 'master' else 'owner' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer set search_path = public;

-- Trigger definition
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ==============================================================================
-- 3. Shops Table (매장 프로필 & 운영 규칙 설정)
-- ==============================================================================
create table if not exists public.shops (
  id text primary key,
  owner_uid text,
  name text not null,
  slug text not null unique,
  category text not null,
  phone text,
  address text,
  hours text,
  open_time text default '10:00',
  close_time text default '20:00',
  break_time text default '13:00 ~ 14:00',
  break_time_enabled boolean default true,
  break_time_start text default '13:00',
  break_time_end text default '14:00',
  slot_interval_minutes int default 30,
  buffer_time_enabled boolean default true,
  buffer_time_minutes int default 15,
  lead_time_enabled boolean default false,
  lead_time_hours int default 1,
  closed_days text[] default array['일'],
  bio text,
  image_url text,
  instagram text,
  menu_items jsonb not null default '[]'::jsonb,
  is_registered boolean default false,
  has_event boolean default false,
  event_title text,
  event_description text,
  event_badge text,
  deposit_settings jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 기존 테이블이 있을 경우에도 누락된 컬럼 안전하게 추가
alter table public.shops add column if not exists open_time text default '10:00';
alter table public.shops add column if not exists close_time text default '20:00';
alter table public.shops add column if not exists break_time text default '13:00 ~ 14:00';
alter table public.shops add column if not exists break_time_enabled boolean default true;
alter table public.shops add column if not exists break_time_start text default '13:00';
alter table public.shops add column if not exists break_time_end text default '14:00';
alter table public.shops add column if not exists slot_interval_minutes int default 30;
alter table public.shops add column if not exists buffer_time_enabled boolean default true;
alter table public.shops add column if not exists buffer_time_minutes int default 15;
alter table public.shops add column if not exists lead_time_enabled boolean default false;
alter table public.shops add column if not exists lead_time_hours int default 1;
alter table public.shops add column if not exists closed_days text[] default array['일'];
alter table public.shops add column if not exists menu_items jsonb not null default '[]'::jsonb;
alter table public.shops add column if not exists is_registered boolean default false;
alter table public.shops add column if not exists has_event boolean default false;
alter table public.shops add column if not exists event_title text;
alter table public.shops add column if not exists event_description text;
alter table public.shops add column if not exists event_badge text;
alter table public.shops add column if not exists deposit_settings jsonb;

create index if not exists idx_shops_slug on public.shops (slug);
create index if not exists idx_shops_owner_uid on public.shops (owner_uid);

alter table public.shops enable row level security;
alter table public.shops replica identity full;

drop policy if exists "Allow public read shops" on public.shops;
drop policy if exists "Allow upsert shops" on public.shops;
create policy "Allow upsert shops"
  on public.shops for all
  using (true)
  with check (true);

-- ==============================================================================
-- 4. Reservations Table (실시간 고객 예약 내역)
-- ==============================================================================
create table if not exists public.reservations (
  id text primary key,
  shop_slug text not null,
  customer text not null,
  customer_phone text,
  date text not null,
  time text not null,
  iso_date text,
  duration text default '60분',
  menu text not null,
  price int not null default 0,
  status text not null default 'owner-review', -- 'ai-coordinating' | 'coordinated' | 'owner-review' | 'done' | 'failed'
  summary text,
  soak_off text,
  note text,
  tags text[] default array[]::text[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 기존 테이블이 있을 경우에도 누락된 컬럼 안전하게 추가
alter table public.reservations add column if not exists iso_date text;
alter table public.reservations add column if not exists duration text default '60분';
alter table public.reservations add column if not exists summary text;
alter table public.reservations add column if not exists soak_off text;
alter table public.reservations add column if not exists note text;
alter table public.reservations add column if not exists tags text[] default array[]::text[];

create index if not exists idx_reservations_shop_slug on public.reservations (shop_slug);
create index if not exists idx_reservations_date on public.reservations (date);

alter table public.reservations enable row level security;
alter table public.reservations replica identity full;

-- INSERT, SELECT, UPDATE, DELETE 통합 허용 (Upsert 및 삭제 시 RLS 오류 방지)
drop policy if exists "Allow public insert reservations" on public.reservations;
drop policy if exists "Allow public select reservations" on public.reservations;
drop policy if exists "Allow public update reservations" on public.reservations;
drop policy if exists "Allow public manage reservations" on public.reservations;
create policy "Allow public manage reservations"
  on public.reservations for all
  using (true)
  with check (true);

-- ==============================================================================
-- 5. Conversations Table (고객-AI 1:1 대화 세션)
-- ==============================================================================
create table if not exists public.conversations (
  id text primary key,
  shop_slug text not null,
  customer text not null,
  customer_phone text,
  last_message text,
  timestamp text,
  date text,
  status text not null default 'ai-coordinating', -- 'ai-coordinating' | 'owner-review' | 'done'
  status_label text,
  summary jsonb,
  messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.conversations add column if not exists customer_phone text;
alter table public.conversations add column if not exists summary jsonb;
alter table public.conversations add column if not exists messages jsonb not null default '[]'::jsonb;

create index if not exists idx_conversations_shop_slug on public.conversations (shop_slug);

alter table public.conversations enable row level security;
alter table public.conversations replica identity full;

drop policy if exists "Allow public manage conversations" on public.conversations;
create policy "Allow public manage conversations"
  on public.conversations for all
  using (true)
  with check (true);

-- ==============================================================================
-- 6. Customers CRM Table (회원 관리 및 방문 기록)
-- ==============================================================================
create table if not exists public.customers (
  id text primary key,
  shop_slug text not null,
  name text not null,
  phone text not null,
  tier text not null default 'new', -- 'vip' | 'regular' | 'new' | 'blacklisted'
  visit_count int not null default 1,
  total_spend int not null default 0,
  last_visit text,
  ai_summary text,
  manager_notes text,
  tags text[] default array[]::text[],
  recent_menus text[] default array[]::text[],
  is_blacklisted boolean default false,
  blacklist_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.customers add column if not exists ai_summary text;
alter table public.customers add column if not exists recent_menus text[] default array[]::text[];

create index if not exists idx_customers_shop_slug on public.customers (shop_slug);

alter table public.customers enable row level security;
alter table public.customers replica identity full;

drop policy if exists "Allow public manage customers" on public.customers;
create policy "Allow public manage customers"
  on public.customers for all
  using (true)
  with check (true);

-- ==============================================================================
-- 7. Supabase Realtime Publication 설정 (안전한 중복 방지 블록)
-- ==============================================================================
do $$
begin
  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'beta_applicants'
  ) then
    alter publication supabase_realtime add table public.beta_applicants;
  end if;

  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'shops'
  ) then
    alter publication supabase_realtime add table public.shops;
  end if;

  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'reservations'
  ) then
    alter publication supabase_realtime add table public.reservations;
  end if;

  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'conversations'
  ) then
    alter publication supabase_realtime add table public.conversations;
  end if;

  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'customers'
  ) then
    alter publication supabase_realtime add table public.customers;
  end if;
end $$;
