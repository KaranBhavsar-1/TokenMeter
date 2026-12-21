-- Phase 7 follow-up: report management token schema

alter table public.reports
add column if not exists manage_token_hash text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'reports_manage_token_hash_format'
      and conrelid = 'public.reports'::regclass
  ) then
    alter table public.reports
    add constraint reports_manage_token_hash_format
    check (
      manage_token_hash is null
      or manage_token_hash ~ '^[a-f0-9]{64}$'
    );
  end if;
end
$$;