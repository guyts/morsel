-- Enable UUID generation
create extension if not exists "pgcrypto";

-- Profiles
create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null unique,
  goal_type text not null default 'monitor' check (goal_type in ('muscle_gain', 'weight_loss', 'balance', 'monitor')),
  weight_kg numeric(5,2),
  target_weight_kg numeric(5,2),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Meals
create table public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')),
  raw_input text not null,
  logged_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Meal Items
create table public.meal_items (
  id uuid primary key default gen_random_uuid(),
  meal_id uuid references public.meals(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  food_name text not null,
  quantity_description text not null,
  nutrients jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- Supplements
create table public.supplements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  dose_description text not null,
  timing text,
  nutrients jsonb,
  logged_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- GI Events
create table public.gi_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  severity int not null check (severity between 1 and 5),
  symptoms text[] not null default '{}',
  description text,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Weight Logs
create table public.weight_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  weight_kg numeric(5,2) not null,
  logged_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Insights
create table public.insights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  type text not null check (type in ('anomaly', 'pattern', 'goal', 'gi_correlation', 'nutrient_gap')),
  title text not null,
  body text not null,
  metadata jsonb not null default '{}',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Indexes
create index meals_user_logged on public.meals(user_id, logged_at desc);
create index meal_items_meal on public.meal_items(meal_id);
create index meal_items_user on public.meal_items(user_id, created_at desc);
create index gi_events_user_occurred on public.gi_events(user_id, occurred_at desc);
create index supplements_user_logged on public.supplements(user_id, logged_at desc);
create index weight_logs_user_logged on public.weight_logs(user_id, logged_at desc);
create index insights_user_read on public.insights(user_id, is_read, created_at desc);

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.meals enable row level security;
alter table public.meal_items enable row level security;
alter table public.supplements enable row level security;
alter table public.gi_events enable row level security;
alter table public.weight_logs enable row level security;
alter table public.insights enable row level security;

create policy "Users own their profile" on public.profiles for all using (auth.uid() = user_id);
create policy "Users own their meals" on public.meals for all using (auth.uid() = user_id);
create policy "Users own their meal items" on public.meal_items for all using (auth.uid() = user_id);
create policy "Users own their supplements" on public.supplements for all using (auth.uid() = user_id);
create policy "Users own their gi events" on public.gi_events for all using (auth.uid() = user_id);
create policy "Users own their weight logs" on public.weight_logs for all using (auth.uid() = user_id);
create policy "Users own their insights" on public.insights for all using (auth.uid() = user_id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (user_id, goal_type)
  values (new.id, 'monitor');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Updated_at trigger for profiles
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.set_updated_at();
