-- Meterline Phase 7: controlled data-retention cleanup
--
-- Policy:
--   Leads:   retain for 30 days
--   Reports: retain for 90 days
--
-- IMPORTANT:
-- 1. Review the preview counts before cleanup.
-- 2. Execute only in the intended Supabase project.
-- 3. Report deletion cascades to remaining associated leads.

-- PREVIEW: expired leads
select count(*) as expired_leads
from public.leads
where created_at < now() - interval '30 days';

-- PREVIEW: expired reports
select count(*) as expired_reports
from public.reports
where created_at < now() - interval '90 days';

-- CLEANUP: execute only after reviewing preview counts
begin;

with deleted_leads as (
  delete from public.leads
  where created_at < now() - interval '30 days'
  returning id
)
select count(*) as deleted_expired_leads
from deleted_leads;

with deleted_reports as (
  delete from public.reports
  where created_at < now() - interval '90 days'
  returning id
)
select count(*) as deleted_expired_reports
from deleted_reports;

commit;
