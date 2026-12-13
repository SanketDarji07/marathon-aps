begin;
-- Never creates, drops, truncates or replaces the existing participant table.
alter table public.marathon_students enable row level security;
-- Restrictive policies override legacy permissive policies for API roles.
drop policy if exists marathon_api_deny on public.marathon_students;
create policy marathon_api_deny on public.marathon_students as restrictive for all to anon, authenticated using (false) with check (false);
revoke all on public.marathon_students from anon, authenticated, public;
grant insert on public.marathon_students to service_role;
create table if not exists public.marathon_registration_orders (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id),
 request_id uuid not null,
 event_code text not null check(event_code in ('bhayli','nizampura')),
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
 unique(owner_id,request_id)
);
alter table public.marathon_registration_orders enable row level security;
revoke all on public.marathon_registration_orders from public,anon,authenticated;
grant select,insert,update on public.marathon_registration_orders to service_role;
alter table public.marathon_students
 add column if not exists registration_order_id uuid references public.marathon_registration_orders(id),
 add column if not exists registration_runner_index integer,
 add column if not exists registration_details jsonb,
 add column if not exists registration_confirmed_at timestamptz;
create unique index if not exists marathon_students_order_runner_unique on public.marathon_students(registration_order_id,registration_runner_index);
-- Atomic finalization. Existing legacy required columns must be mapped before launch.
-- Map only actual columns, leaving defaults/identity values untouched.
create or replace function public.marathon_confirm_order(p_order_id uuid,p_payment_id text)
returns void language plpgsql security definer set search_path=pg_catalog,public as $$
declare o public.marathon_registration_orders%rowtype; runner jsonb; idx integer:=0; payload jsonb; cols text; exprs text;
begin
 select * into strict o from public.marathon_registration_orders where id=p_order_id for update;
 if o.status='confirmed' then
  if o.razorpay_payment_id<>p_payment_id then raise exception 'Payment mismatch'; end if;
  return;
 end if;
 if o.razorpay_order_id is null then raise exception 'Missing payment order'; end if;
 for runner in select value from jsonb_array_elements(o.runners) loop
  idx:=idx+1;
  payload:=jsonb_build_object('registration_order_id',o.id,'registration_runner_index',idx,
   'registration_details',runner||jsonb_build_object('event',o.event_code,'category',o.category,'contact',o.contact),
   'registration_confirmed_at',now()) ||
   jsonb_build_object('full_name',runner->>'full_name','dob',runner->>'dob','gender',runner->>'gender',
   'standard',runner->>'standard','school_name',runner->>'school_name','address',o.contact->>'address',
   'parent_name',o.contact->>'name','mobile',o.contact->>'mobile','parent_mobile',o.contact->>'mobile',
   'email',o.contact->>'email','parent_email',o.contact->>'email','age',runner->'age',
   'distance',runner->'distance','event_code',o.event_code,'participation_category',o.category,
   'payment_id',p_payment_id,'razorpay_payment_id',p_payment_id,'payment_status','paid');
  select string_agg(format('%I',a.attname),','),string_agg(format('r.%I',a.attname),',')
  into cols,exprs from pg_attribute a where a.attrelid='public.marathon_students'::regclass and a.attnum>0 and not a.attisdropped and a.attgenerated='' and a.attidentity='' and payload ? a.attname;
  execute format('insert into public.marathon_students (%s) select %s from jsonb_populate_record(null::public.marathon_students,$1) r',cols,exprs) using payload;
 end loop;
 update public.marathon_registration_orders set status='confirmed',razorpay_payment_id=p_payment_id,confirmed_at=now() where id=o.id;
end $$;
revoke all on function public.marathon_confirm_order(uuid,text) from public,anon,authenticated;
grant execute on function public.marathon_confirm_order(uuid,text) to service_role;
commit;

