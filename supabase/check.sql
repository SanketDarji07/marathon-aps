-- After migration: any rows returned here need explicit mapping or an approved default in the confirmation function before accepting payment.
select column_name,data_type from information_schema.columns
where table_schema='public' and table_name='marathon_students'
and is_nullable='NO' and column_default is null and identity_generation is null and is_generated='NEVER'
and column_name not in ('registration_order_id','registration_runner_index','registration_details','registration_confirmed_at','full_name','dob','gender','standard','school_name','address','parent_name','mobile','parent_mobile','email','parent_email','age','distance','event_code','participation_category','payment_id','razorpay_payment_id','payment_status');
-- Confirm API roles cannot select or write participant records.
select has_table_privilege('anon','public.marathon_students','SELECT') as anon_read,
has_table_privilege('authenticated','public.marathon_students','SELECT') as authenticated_read,
has_table_privilege('anon','public.marathon_students','INSERT') as anon_insert;
