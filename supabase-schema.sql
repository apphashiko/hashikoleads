-- HashikoLeads Schema

-- Leads gerados via Google Places API
create table if not exists leads (
  id uuid default gen_random_uuid() primary key,
  place_id text unique not null,
  name text not null,
  phone text,
  address text,
  city text,
  state text,
  rating numeric(2,1),
  user_ratings_total integer,
  types text[],
  latitude numeric(10,7),
  longitude numeric(10,7),
  search_term text,
  status text default 'new' check (status in ('new', 'sent', 'replied', 'converted', 'blacklist')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Templates de mensagem (A/B/C)
create table if not exists templates (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  label text not null, -- A, B, C etc
  message text not null,
  image_url text,
  active boolean default true,
  created_at timestamptz default now()
);

-- Registro de disparos
create table if not exists dispatches (
  id uuid default gen_random_uuid() primary key,
  lead_id uuid references leads(id) on delete cascade,
  template_id uuid references templates(id) on delete set null,
  phone text not null,
  message_sent text,
  image_url text,
  status text default 'pending' check (status in ('pending', 'sent', 'failed', 'replied')),
  sent_at timestamptz,
  created_at timestamptz default now()
);

-- Índices
create index if not exists idx_leads_status on leads(status);
create index if not exists idx_leads_phone on leads(phone);
create index if not exists idx_dispatches_status on dispatches(status);
create index if not exists idx_dispatches_lead_id on dispatches(lead_id);

-- Trigger para updated_at
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create or replace trigger leads_updated_at
  before update on leads
  for each row execute function update_updated_at();
