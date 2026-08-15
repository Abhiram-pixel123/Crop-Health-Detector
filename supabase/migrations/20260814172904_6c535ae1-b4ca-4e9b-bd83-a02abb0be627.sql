insert into public.user_roles (user_id, role)
select 'c9048e53-65b1-4a7a-af11-7f4acf7ec9b3'::uuid, r
from (values ('super_admin'::app_role),('admin'::app_role)) as t(r)
on conflict (user_id, role) do nothing;