create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;

create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = auth.uid());

-- First user to sign up becomes admin
create or replace function public.handle_first_admin()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  end if;
  return new;
end; $$;
create trigger on_auth_user_created_admin after insert on auth.users
for each row execute function public.handle_first_admin();

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  parent_id uuid references public.categories(id) on delete cascade,
  icon text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;
grant all on public.categories to service_role;
alter table public.categories enable row level security;
create policy "Anyone reads categories" on public.categories for select to anon, authenticated using (true);
create policy "Admins manage categories" on public.categories for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  name text not null,
  sku text,
  description text,
  image_url text,
  unit text not null default 'יח׳',
  active boolean not null default true,
  created_at timestamptz not null default now()
);
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "Anyone reads products" on public.products for select to anon, authenticated using (true);
create policy "Admins manage products" on public.products for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- Seed
with r as (insert into public.categories (name, icon, sort_order) values ('ראוטרים','router',1) returning id),
m as (insert into public.categories (name, icon, sort_order) values ('מודמים','modem',2) returning id),
t as (insert into public.categories (name, icon, sort_order) values ('ממירי טלוויזיה','tv',3) returning id),
c as (insert into public.categories (name, icon, sort_order) values ('כבלי סיב אופטי','cable',4) returning id),
k as (insert into public.categories (name, icon, sort_order) values ('מחברים','plug',5) returning id),
subs as (
  insert into public.categories (name, parent_id, sort_order)
  select 'Wi‑Fi 6', id, 1 from r union all
  select 'Mesh', id, 2 from r union all
  select 'ONT / GPON', id, 1 from m union all
  select 'DSL', id, 2 from m union all
  select 'סטרימרים', id, 1 from t union all
  select 'כבלי Patch', id, 1 from c union all
  select 'כבלי Drop', id, 2 from c union all
  select 'SC/APC', id, 1 from k union all
  select 'LC/UPC', id, 2 from k
  returning id, name
)
insert into public.products (category_id, name, sku, unit)
select id, p.name, p.sku, 'יח׳' from subs join (values
  ('Wi‑Fi 6','ראוטר AX3000','RT-AX3000'),
  ('Mesh','יחידת Mesh כפולה','MS-2PK'),
  ('ONT / GPON','ONT GPON יציאה אחת','ONT-G1'),
  ('DSL','מודם VDSL2','DSL-V2'),
  ('סטרימרים','ממיר Android TV 4K','TV-4K'),
  ('כבלי Patch','כבל Patch SC/APC 3 מטר','PT-SC3'),
  ('כבלי Drop','כבל Drop 50 מטר','DR-50'),
  ('SC/APC','מחבר מהיר SC/APC','FC-SCAPC'),
  ('LC/UPC','מתאם LC/UPC דופלקס','AD-LCD')
) as p(sub, name, sku) on p.sub = subs.name;

create policy "Public read product images" on storage.objects for select using (bucket_id = 'product-images');
create policy "Admins upload product images" on storage.objects for insert to authenticated with check (bucket_id = 'product-images' and public.has_role(auth.uid(), 'admin'));
create policy "Admins update product images" on storage.objects for update to authenticated using (bucket_id = 'product-images' and public.has_role(auth.uid(), 'admin'));
create policy "Admins delete product images" on storage.objects for delete to authenticated using (bucket_id = 'product-images' and public.has_role(auth.uid(), 'admin'));