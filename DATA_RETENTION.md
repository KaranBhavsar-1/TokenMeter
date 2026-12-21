# Data Retention and Deletion Policy

## Purpose

Meterline stores saved workload reports and lead information to support report sharing and requested follow-up. This policy defines how long those records should be retained.

## Retention periods

| Data | Retention period | Reason |
|---|---:|---|
| Saved reports | 90 days | Allow users to revisit and share reports |
| Lead information | 30 days | Limit retention of personal contact information |

Retention is calculated from each record's `created_at` timestamp.

## Data stored

### Reports

The `reports` table stores:
- Public report identifier.
- Workload input data.
- Calculated optimization results.
- Pricing catalog metadata.
- Public/private sharing state.
- A hash of the report management token.

Management tokens are not stored in plaintext.

### Leads

The `leads` table stores:
- Email address.
- Optional company name, role, and monthly spend band.
- Consent status and timestamp.
- Associated report identifier.

Lead information is not included in public report responses.

## Deletion procedure

The SQL procedure at `supabase/operations/retention_cleanup.sql`:

1. Deletes leads older than 30 days.
2. Deletes reports older than 90 days.
3. Relies on the existing foreign-key cascade to remove any remaining leads associated with deleted reports.

Run the preview queries first. Review the number of affected records before executing the deletion transaction.

The procedure is intended for controlled manual execution during Phase 7. Scheduled automatic cleanup is deferred until deployment infrastructure is configured.

## User deletion requests

Deletion requests should be handled by an authorized project operator through the Supabase database. Deleting a report also deletes its associated leads.

## Operational safeguards

- Do not expose the Supabase secret key to browsers or clients.
- Do not expose private report data or lead information through public APIs.
- Review deletion counts before running cleanup.
- Keep database backups and access controls appropriate to the deployment environment.
- Do not claim automatic deletion until a scheduled cleanup job has been implemented and verified.

## Limitations

This policy describes the application's intended retention periods. It does not claim that automatic deletion is currently running. Database backups and provider-level logs may have separate retention periods.
