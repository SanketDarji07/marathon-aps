-- Run this read-only inspection in Supabase SQL Editor before the migration.
select column_name,data_type,udt_name,is_nullable,column_default,identity_generation
from information_schema.columns where table_schema='public' and table_name='marathon_students' order by ordinal_position;
select conname,pg_get_constraintdef(oid) from pg_constraint where conrelid='public.marathon_students'::regclass;
select indexname,indexdef from pg_indexes where schemaname='public' and tablename='marathon_students';
select relrowsecurity,relforcerowsecurity from pg_class where oid='public.marathon_students'::regclass;
select * from pg_policies where schemaname='public' and tablename='marathon_students';
select grantee,privilege_type from information_schema.role_table_grants where table_schema='public' and table_name='marathon_students';
