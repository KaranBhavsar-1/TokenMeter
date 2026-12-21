-- Phase 7: secure report management

alter table public.reports
add column manage_token_hash text;

alter table public.reports
add constraint reports_manage_token_hash_format
check (
  manage_token_hash is null
  or manage_token_hash ~ '^[a-f0-9]{64}$'
);

create unique index reports_manage_token_hash_unique_idx
on public.reports (manage_token_hash)
where manage_token_hash is not null;

comment on column public.reports.manage_token_hash is
' SHA-256 hash of the private report management token. Never store the raw token.';
