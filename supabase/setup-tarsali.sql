-- APS Tarsali: run once in an empty Supabase project. Existing tables cause a rollback.
begin;
create table public.marathon_registration_orders (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id),
 request_id uuid not null,
 event_code text not null check(event_code = 'tarsali'),
 category text not null check(category in ('child','parent','both')),
 runners jsonb not null,
 contact jsonb not null,
 amount integer not null check(amount in (15000,30000)),
 status text not null default 'pending' check(status in ('pending','confirmed')),
 razorpay_order_id text unique,
 razorpay_payment_id text unique,
 sms_status text not null default 'pending' check(sms_status in ('pending','sending','sent','uncertain')),
 sms_claimed_at timestamptz,
 created_at timestamptz not null default now(),
 confirmed_at timestamptz,
 unique(owner_id,request_id),
 check (jsonb_typeof(runners)='array' and jsonb_array_length(runners)=case when category='both' then 2 else 1 end),
 check (amount=jsonb_array_length(runners)*15000),
 check (contact @> '{"consent":true}'::jsonb)
);
alter table public.marathon_registration_orders enable row level security;
revoke all on public.marathon_registration_orders from public,anon,authenticated;
grant select,insert,update on public.marathon_registration_orders to service_role;

create table public.marathon_students (
 id uuid primary key default gen_random_uuid(),
 registration_order_id uuid not null references public.marathon_registration_orders(id),
 registration_runner_index integer not null check (registration_runner_index in (1,2)),
 registration_confirmed_at timestamptz not null default now(),
 role text not null check (role in ('child','parent')),
 full_name text not null,
 dob date not null,
 age integer not null check (age between 3 and 110),
 gender text not null,
 standard text,
 school_name text,
 distance integer not null check(distance in (200,600,1200,1500,3000)),
 unique(registration_order_id,registration_runner_index)
);
alter table public.marathon_students enable row level security;
revoke all on public.marathon_students from public,anon,authenticated;
revoke all on public.marathon_students, public.marathon_registration_orders from service_role;
grant select,insert,update on public.marathon_registration_orders to service_role;

-- Only the backend may finalize an order after verifying payment capture.
create function public.marathon_confirm_order(p_order_id uuid,p_payment_id text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare o public.marathon_registration_orders%rowtype;
begin
 select * into strict o from public.marathon_registration_orders where id=p_order_id for update;
 if nullif(trim(p_payment_id),'') is null or o.razorpay_order_id is null then
   raise exception 'Missing payment reference';
 end if;
 if o.status='confirmed' then
   if o.razorpay_payment_id is distinct from p_payment_id then raise exception 'Payment mismatch'; end if;
   return;
 end if;
 insert into public.marathon_students
 (registration_order_id,registration_runner_index,role,full_name,dob,age,gender,standard,school_name,distance)
 select o.id, idx, r->>'role', r->>'full_name', (r->>'dob')::date, (r->>'age')::integer,
        r->>'gender', nullif(r->>'standard',''), nullif(r->>'school_name',''), (r->>'distance')::integer
 from jsonb_array_elements(o.runners) with ordinality as runners(r,idx);
 update public.marathon_registration_orders set status='confirmed',razorpay_payment_id=p_payment_id,confirmed_at=now() where id=o.id;
end $$;
revoke all on function public.marathon_confirm_order(uuid,text) from public,anon,authenticated;
grant execute on function public.marathon_confirm_order(uuid,text) to service_role;
commit;

select relname as table_name, relrowsecurity as rls_enabled
from pg_class where oid in ('public.marathon_students'::regclass,'public.marathon_registration_orders'::regclass);
