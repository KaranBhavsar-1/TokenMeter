-- Phase 7: reports and leads

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  public_id text not null unique,
  created_at timestamptz not null default now(),

  workload_data jsonb not null,
  calculation_result jsonb not null,

  pricing_catalog_version text,
  pricing_checked_at timestamptz,

  is_public boolean not null default false,

  constraint reports_public_id_length
    check (char_length(public_id) between 20 and 100),

  constraint reports_workload_data_object
    check (jsonb_typeof(workload_data) = 'array'),

  constraint reports_calculation_result_object
    check (jsonb_typeof(calculation_result) = 'object')
);

create index reports_created_at_idx
  on public.reports (created_at desc);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  email text not null,
  company_name text,
  role text,
  monthly_spend_band text,

  consent boolean not null default false,
  consent_at timestamptz,

  created_at timestamptz not null default now(),

  constraint leads_email_length
    check (char_length(email) between 3 and 254),

  constraint leads_company_name_length
    check (company_name is null or char_length(company_name) <= 120),

  constraint leads_role_length
    check (role is null or char_length(role) <= 120),

  constraint leads_consent_timestamp
    check (not consent or consent_at is not null)
);

create index leads_report_id_idx
  on public.leads (report_id);

create index leads_created_at_idx
  on public.leads (created_at desc);

-- Keep both tables inaccessible through the public Supabase API.
-- Server-side access will use the secret key.
alter table public.reports enable row level security;
alter table public.leads enable row level security;

-- Intentionally create no anon or authenticated policies.
