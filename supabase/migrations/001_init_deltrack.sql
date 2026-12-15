-- ============================================================================
-- DelTrack — Initial PostgreSQL Schema for Supabase (Live Mode only)
-- ============================================================================
-- Demo Mode runs completely isolated in client storage and never writes here.
-- Run this migration in your Supabase SQL Editor or via `supabase db push`
-- whenever you are ready to enable Live Mode persistence.
-- ============================================================================

-- Standardized tracking status enum
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where t.typname = 'shipment_status'
      and n.nspname = 'public'
  ) then
    create type public.shipment_status as enum (
      'pending',
      'info_received',
      'in_transit',
      'out_for_delivery',
      'delivered',
      'exception',
      'expired'
    );
  end if;
end
$$;

-- Core live shipments table
create table if not exists public.shipments (
  id uuid primary key default gen_random_uuid(),
  tracking_number text not null,
  carrier_code text not null,
  carrier_name text not null,
  title text,
  status public.shipment_status not null default 'pending',
  status_detail text,
  origin_location text,
  destination_location text,
  estimated_delivery_at timestamptz,
  delivered_at timestamptz,
  last_checkpoint_at timestamptz,
  last_synced_at timestamptz,
  provider_tracking_id text,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint shipments_tracking_carrier_unique unique (tracking_number, carrier_code),
  constraint shipments_tracking_number_len check (char_length(trim(tracking_number)) between 6 and 40),
  constraint shipments_title_len check (title is null or char_length(title) <= 80)
);

-- Chronological tracking event checkpoints
create table if not exists public.tracking_events (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references public.shipments(id) on delete cascade,
  status public.shipment_status not null,
  message text not null,
  location text,
  occurred_at timestamptz not null,
  external_event_hash text not null,
  raw_payload jsonb,
  created_at timestamptz not null default now(),

  constraint tracking_events_unique_hash unique (shipment_id, external_event_hash)
);

-- Performance indexes for dashboard counts, filters, and timeline queries
create index if not exists idx_shipments_status
  on public.shipments (status);

create index if not exists idx_shipments_archived_updated
  on public.shipments (is_archived, updated_at desc);

create index if not exists idx_shipments_eta
  on public.shipments (estimated_delivery_at asc nulls last);

create index if not exists idx_tracking_events_shipment_occurred
  on public.tracking_events (shipment_id, occurred_at desc);

-- Auto-maintain updated_at on shipments
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_shipments_updated_at on public.shipments;
create trigger trg_shipments_updated_at
before update on public.shipments
for each row execute function public.set_updated_at();

-- Enable Row Level Security by default.
-- With no public anon policies, browser clients cannot directly read/write
-- tables; Next.js server-side Route Handlers access Postgres securely via
-- SUPABASE_SERVICE_ROLE_KEY.
alter table public.shipments enable row level security;
alter table public.tracking_events enable row level security;

-- Explicit privileges for server-side service_role (required by Supabase secret keys)
grant usage on schema public to service_role;
grant all privileges on table public.shipments to service_role;
grant all privileges on table public.tracking_events to service_role;
