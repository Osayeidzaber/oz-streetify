-- =====================================================================
-- Streetify — Supabase schema
-- Run this whole file once in: Supabase Dashboard → SQL Editor → New query
-- Safe to re-run (uses IF NOT EXISTS / CREATE OR REPLACE where possible).
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Staff & roles
--   owner : everything, including staff management
--   admin : everything except staff management
--   staff : orders, products, collections, customers (no settings/discounts/reports)
-- ---------------------------------------------------------------------
create table if not exists public.staff (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  email      text not null,
  name       text,
  role       text not null default 'staff' check (role in ('owner','admin','staff')),
  created_at timestamptz not null default now()
);

-- If a staff member turned on two-factor login, their session must have
-- passed it (aal2) before any staff permission applies.
create or replace function public.mfa_ok() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select coalesce(auth.jwt()->>'aal', 'aal1') = 'aal2'
      or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
$$;

create or replace function public.staff_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.staff where user_id = auth.uid()
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select public.mfa_ok() and exists (select 1 from public.staff where user_id = auth.uid())
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select public.mfa_ok() and exists (select 1 from public.staff where user_id = auth.uid() and role in ('owner','admin'))
$$;

-- ---------------------------------------------------------------------
-- Store settings (single row, id = 1). Secrets (API keys) never live here:
-- they are Netlify environment variables.
-- ---------------------------------------------------------------------
create table if not exists public.store_settings (
  id         int primary key default 1 check (id = 1),
  general    jsonb not null default '{}',
  payments   jsonb not null default '{}',
  shipping   jsonb not null default '{}',
  checkout   jsonb not null default '{}',
  courier    jsonb not null default '{}',
  policies   jsonb not null default '{}',
  storefront jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

insert into public.store_settings (id, general, payments, shipping, checkout, courier, policies, storefront)
values (1,
  '{"store_name":"Streetify","tagline":"Streetify your closet today.","email":"","phone":"01723427226",
    "whatsapp":"8801723427226","instagram":"streetify.shop.bd","instagram_alt":"someone.toast224",
    "currency":"BDT","currency_symbol":"৳","order_prefix":"SF","support_hours":"10am – 11pm, every day."}',
  '{"plans":{"full":true,"advance":true,"cod":false},
    "advance_percent":30,"advance_includes_shipping":false,
    "cod_upfront":"shipping",
    "methods":{"bkash_online":false,"manual":true},
    "manual_accounts":[{"provider":"bKash","type":"Personal","label":"bKash Personal","number":"01818188788","enabled":true,"note":""},
                       {"provider":"Nagad","type":"Personal","label":"Nagad Personal","number":"01723427226","enabled":true,"note":""}],
    "manual_instructions":"Use Send Money to one of the numbers above, then paste the Transaction ID."}',
  '{"zones":[{"id":"inside","name":"Inside Dhaka","rate":80,"eta":"1–2 days","description":"Dhaka city home delivery","districts":"Dhaka","cod":true,"enabled":true},
             {"id":"outside","name":"Outside Dhaka","rate":150,"eta":"2–4 days","description":"Nationwide home delivery by Steadfast","districts":"All other districts","cod":true,"enabled":true}],
    "free_shipping_over":null}',
  '{"require_instagram":false,"order_notes":true,
    "policy_points":["Orders cannot be cancelled once confirmed.",
                     "Returns only accepted if the item is found damaged in front of the delivery agent."],
    "require_policy_ack":true,"thank_you_message":"Your order is being confirmed. We''ll reach you on the number provided with delivery timing and next steps."}',
  '{"provider":"steadfast","auto_book_on_confirm":true,"default_note":"Handle with care","label_qr":true,"label_size":"a6","label_show_items":true,"sender":"Streetify · Dhaka · 01723427226"}',
  '{"shipping":"Charge paid to the courier on delivery unless paid online.","returns":"Only if the item is damaged and reported to the delivery agent on arrival.","orders":"Cannot be cancelled once confirmed."}',
  '{"announcement":{"enabled":false,"text":"","link":""},
    "countdown":{"enabled":false,"title":"New Drop In","ends_at":null},
    "size_guides":{"tshirt":[{"size":"M","chest":"","length":""},{"size":"L","chest":"","length":""},{"size":"XL","chest":"","length":""}],
                   "pants":[{"size":"30","waist":"","length":"","legOpening":""},{"size":"32","waist":"","length":"","legOpening":""},{"size":"34","waist":"","length":"","legOpening":""}]},
    "featured_count":4}'
)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Catalog
-- ---------------------------------------------------------------------
create table if not exists public.collections (
  id           uuid primary key default gen_random_uuid(),
  handle       text not null unique,
  title        text not null,
  description  text not null default '',
  image_url    text,
  sort_order   int  not null default 0,
  published    boolean not null default true,
  show_on_home boolean not null default true,
  size_guide   text not null default 'tshirt' check (size_guide in ('tshirt','pants')),
  created_at   timestamptz not null default now()
);

create table if not exists public.products (
  id               uuid primary key default gen_random_uuid(),
  handle           text not null unique,
  title            text not null,
  description      text not null default '',
  status           text not null default 'draft' check (status in ('active','draft','archived')),
  badge            text not null default '' check (badge in ('','pre-order','new','limited')),
  price            int,                       -- base price (BDT)
  compare_at_price int,                       -- strike-through price
  details          jsonb not null default '{}', -- {gsm, fabric, print, fit, fit_notes}
  colors           jsonb not null default '[]', -- [{id,name,hex,swatch,images[],price}]
  sizes            text[] not null default '{}',
  size_guide       text not null default 'auto' check (size_guide in ('auto','tshirt','pants','custom')),
  custom_sizes     jsonb not null default '[]',
  tags             text[] not null default '{}',
  sort_order       int not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- One row per color × size. stock = null means "not tracked" (always available).
create table if not exists public.product_variants (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  color_id   text not null,
  size       text not null,
  sku        text,
  price      int,          -- overrides color/product price when set
  stock      int check (stock is null or stock >= 0),
  unique (product_id, color_id, size)
);
create index if not exists product_variants_product_idx on public.product_variants(product_id);

create table if not exists public.product_collections (
  product_id    uuid not null references public.products(id) on delete cascade,
  collection_id uuid not null references public.collections(id) on delete cascade,
  position      int not null default 0,
  primary key (product_id, collection_id)
);

-- ---------------------------------------------------------------------
-- Customers, discounts, orders
-- ---------------------------------------------------------------------
create table if not exists public.customers (
  id         uuid primary key default gen_random_uuid(),
  phone      text not null unique,
  name       text not null,
  email      text,
  instagram  text,
  address    text,
  district   text,
  notes      text not null default '',
  tags       text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.discounts (
  id                uuid primary key default gen_random_uuid(),
  code              text not null unique,
  type              text not null check (type in ('percent','fixed','free_shipping')),
  value             int  not null default 0,
  scope             text not null default 'all' check (scope in ('all','products','collections')),
  product_ids       uuid[] not null default '{}',
  collection_ids    uuid[] not null default '{}',
  min_subtotal      int  not null default 0,
  starts_at         timestamptz,
  ends_at           timestamptz,
  usage_limit       int,
  used_count        int  not null default 0,
  once_per_customer boolean not null default false,
  active            boolean not null default true,
  created_at        timestamptz not null default now()
);
create unique index if not exists discounts_code_upper_idx on public.discounts (upper(code));

create sequence if not exists public.order_number_seq start 1001;

create table if not exists public.orders (
  id                 uuid primary key default gen_random_uuid(),
  number             int  not null unique default nextval('public.order_number_seq'),
  customer_id        uuid references public.customers(id) on delete set null,
  -- open → confirmed → completed, or cancelled
  status             text not null default 'open' check (status in ('open','confirmed','completed','cancelled')),
  payment_status     text not null default 'unpaid'
                       check (payment_status in ('unpaid','awaiting_payment','pending_verification','partially_paid','paid','failed','refunded')),
  fulfillment_status text not null default 'unfulfilled'
                       check (fulfillment_status in ('unfulfilled','booked','in_transit','delivered','returned','cancelled')),
  name               text not null,
  phone              text not null,
  email              text,
  instagram          text,
  address            text not null,
  district           text not null,
  zone_id            text not null,
  zone_name          text not null,
  notes              text,
  subtotal           int not null,
  discount_total     int not null default 0,
  shipping_total     int not null default 0,
  total              int not null,
  payment_plan       text not null check (payment_plan in ('full','advance','cod')),
  payment_method     text check (payment_method in ('bkash_online','manual')),
  upfront_amount     int not null default 0,   -- what the customer had to pay at checkout
  paid_amount        int not null default 0,   -- what has actually been received
  manual_account     text,
  manual_txn         text,
  bkash_payment_id   text,
  bkash_trx_id       text,
  discount_code      text,
  discount_id        uuid references public.discounts(id) on delete set null,
  courier            text,
  consignment_id     text,
  tracking_code      text,
  courier_status     text,
  staff_notes        text not null default '',
  tags               text[] not null default '{}',
  access_key         text not null default encode(gen_random_bytes(12), 'hex'),  -- lets the customer view their order page
  confirmed_at       timestamptz,
  cancelled_at       timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index if not exists orders_created_idx  on public.orders(created_at desc);
create index if not exists orders_customer_idx on public.orders(customer_id);
create index if not exists orders_phone_idx    on public.orders(phone);

create table if not exists public.order_items (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders(id) on delete cascade,
  product_id  uuid references public.products(id) on delete set null,
  variant_id  uuid references public.product_variants(id) on delete set null,
  title       text not null,
  color       text not null,
  size        text not null,
  sku         text,
  image       text,
  unit_price  int  not null,
  qty         int  not null check (qty > 0),
  line_total  int  not null
);
create index if not exists order_items_order_idx on public.order_items(order_id);

create table if not exists public.order_events (
  id         bigserial primary key,
  order_id   uuid not null references public.orders(id) on delete cascade,
  kind       text not null,          -- placed, payment, confirmed, courier, note, status, cancelled
  message    text not null,
  actor      text,                   -- staff email, 'customer', 'system'
  created_at timestamptz not null default now()
);
create index if not exists order_events_order_idx on public.order_events(order_id, created_at);

-- updated_at bookkeeping
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products for each row execute function public.touch_updated_at();
drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Order placement (atomic): called only by the Netlify checkout function
-- with the service-role key, after it has priced the cart server-side.
--   p_order : order columns (jsonb)   p_items : [{variant_id, qty, ...}]
-- Reserves stock (fails if not enough), upserts the customer, counts the
-- discount use and writes the first timeline event.
-- ---------------------------------------------------------------------
create or replace function public.create_order(p_order jsonb, p_items jsonb)
returns table (id uuid, number int, access_key text)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  v_customer uuid;
  v_order    uuid;
  v_number   int;
  v_key      text;
  it         jsonb;
  v_rows     int;
begin
  -- customer by phone (latest details win)
  insert into customers (phone, name, email, instagram, address, district)
  values (p_order->>'phone', p_order->>'name', nullif(p_order->>'email',''), nullif(p_order->>'instagram',''),
          p_order->>'address', p_order->>'district')
  on conflict (phone) do update
    set name = excluded.name,
        email = coalesce(excluded.email, customers.email),
        instagram = coalesce(excluded.instagram, customers.instagram),
        address = excluded.address,
        district = excluded.district
  returning customers.id into v_customer;

  -- one-per-customer discounts
  if (p_order->>'discount_id') is not null then
    if exists (select 1 from discounts d where d.id = (p_order->>'discount_id')::uuid and d.once_per_customer)
       and exists (select 1 from orders o where o.customer_id = v_customer
                   and o.discount_id = (p_order->>'discount_id')::uuid and o.status <> 'cancelled') then
      raise exception 'DISCOUNT_ALREADY_USED';
    end if;
    update discounts set used_count = used_count + 1
     where discounts.id = (p_order->>'discount_id')::uuid
       and (usage_limit is null or used_count < usage_limit);
    get diagnostics v_rows = row_count;
    if v_rows = 0 then raise exception 'DISCOUNT_LIMIT_REACHED'; end if;
  end if;

  -- reserve stock (tracked variants only)
  for it in select * from jsonb_array_elements(p_items) loop
    update product_variants
       set stock = stock - (it->>'qty')::int
     where product_variants.id = (it->>'variant_id')::uuid
       and stock is not null and stock >= (it->>'qty')::int;
    get diagnostics v_rows = row_count;
    if v_rows = 0 and exists (select 1 from product_variants pv where pv.id = (it->>'variant_id')::uuid and pv.stock is not null) then
      raise exception 'OUT_OF_STOCK:%', it->>'title';
    end if;
  end loop;

  insert into orders (customer_id, payment_status, name, phone, email, instagram, address, district, zone_id, zone_name,
                      notes, subtotal, discount_total, shipping_total, total, payment_plan, payment_method,
                      upfront_amount, manual_account, manual_txn, discount_code, discount_id)
  values (v_customer, p_order->>'payment_status', p_order->>'name', p_order->>'phone', nullif(p_order->>'email',''),
          nullif(p_order->>'instagram',''), p_order->>'address', p_order->>'district', p_order->>'zone_id', p_order->>'zone_name',
          nullif(p_order->>'notes',''), (p_order->>'subtotal')::int, (p_order->>'discount_total')::int,
          (p_order->>'shipping_total')::int, (p_order->>'total')::int, p_order->>'payment_plan',
          nullif(p_order->>'payment_method',''), (p_order->>'upfront_amount')::int,
          nullif(p_order->>'manual_account',''), nullif(p_order->>'manual_txn',''),
          nullif(p_order->>'discount_code',''), (p_order->>'discount_id')::uuid)
  returning orders.id, orders.number, orders.access_key into v_order, v_number, v_key;

  insert into order_items (order_id, product_id, variant_id, title, color, size, sku, image, unit_price, qty, line_total)
  select v_order, (x->>'product_id')::uuid, (x->>'variant_id')::uuid, x->>'title', x->>'color', x->>'size',
         nullif(x->>'sku',''), nullif(x->>'image',''), (x->>'unit_price')::int, (x->>'qty')::int, (x->>'line_total')::int
    from jsonb_array_elements(p_items) x;

  insert into order_events (order_id, kind, message, actor)
  values (v_order, 'placed', 'Order placed on the storefront.', 'customer');

  return query select v_order, v_number, v_key;
end $$;

-- Put reserved stock back (cancel / failed payment). Idempotent via cancelled_at.
create or replace function public.cancel_order(p_order uuid, p_actor text, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare v_status text;
begin
  select status into v_status from orders where id = p_order for update;
  if v_status is null then raise exception 'ORDER_NOT_FOUND'; end if;
  if v_status = 'cancelled' then return; end if;

  update product_variants pv set stock = pv.stock + oi.qty
    from order_items oi
   where oi.order_id = p_order and oi.variant_id = pv.id and pv.stock is not null;

  update discounts d set used_count = greatest(0, used_count - 1)
    from orders o where o.id = p_order and o.discount_id = d.id;

  update orders set status = 'cancelled', cancelled_at = now(),
         fulfillment_status = case when fulfillment_status = 'unfulfilled' then 'cancelled' else fulfillment_status end
   where id = p_order;

  insert into order_events (order_id, kind, message, actor)
  values (p_order, 'cancelled', coalesce(nullif(p_reason,''), 'Order cancelled.') || ' Stock returned.', p_actor);
end $$;

revoke all on function public.create_order(jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.cancel_order(uuid, text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Reports (staff with admin role)
-- ---------------------------------------------------------------------
create or replace function public.report_sales(p_from timestamptz, p_to timestamptz)
returns table (day date, orders bigint, revenue bigint, items bigint)
language sql stable security definer set search_path = public as $$
  select (o.created_at at time zone 'Asia/Dhaka')::date as day,
         count(*) as orders,
         coalesce(sum(o.total),0) as revenue,
         coalesce(sum((select sum(qty) from order_items i where i.order_id = o.id)),0) as items
    from orders o
   where public.is_admin() and o.status <> 'cancelled'
     and o.created_at >= p_from and o.created_at < p_to
   group by 1 order by 1
$$;

create or replace function public.report_top_products(p_from timestamptz, p_to timestamptz, p_limit int default 10)
returns table (product_id uuid, title text, qty bigint, revenue bigint)
language sql stable security definer set search_path = public as $$
  select i.product_id, max(i.title), sum(i.qty), sum(i.line_total)
    from order_items i join orders o on o.id = i.order_id
   where public.is_admin() and o.status <> 'cancelled'
     and o.created_at >= p_from and o.created_at < p_to
   group by i.product_id order by 3 desc limit p_limit
$$;

create or replace function public.report_breakdown(p_from timestamptz, p_to timestamptz)
returns jsonb language sql stable security definer set search_path = public as $$
  select case when not public.is_admin() then '{}'::jsonb else jsonb_build_object(
    'by_plan',  (select coalesce(jsonb_object_agg(payment_plan, n), '{}') from (select payment_plan, count(*) n from orders where status <> 'cancelled' and created_at >= p_from and created_at < p_to group by 1) a),
    'by_zone',  (select coalesce(jsonb_object_agg(zone_name, n), '{}') from (select zone_name, count(*) n from orders where status <> 'cancelled' and created_at >= p_from and created_at < p_to group by 1) b),
    'cancelled',(select count(*) from orders where status = 'cancelled' and created_at >= p_from and created_at < p_to),
    'customers_new', (select count(*) from customers where created_at >= p_from and created_at < p_to),
    'returning', (select count(*) from (select customer_id from orders where status <> 'cancelled' and created_at < p_to group by 1 having count(*) > 1) r)
  ) end
$$;

-- Customer list with lifetime stats
create or replace view public.customer_stats with (security_invoker = true) as
  select c.*,
         count(o.id) filter (where o.status <> 'cancelled')             as orders_count,
         coalesce(sum(o.total) filter (where o.status <> 'cancelled'),0) as total_spent,
         max(o.created_at)                                             as last_order_at
    from customers c left join orders o on o.customer_id = c.id
   group by c.id;

-- ---------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------
alter table public.staff               enable row level security;
alter table public.store_settings      enable row level security;
alter table public.collections         enable row level security;
alter table public.products            enable row level security;
alter table public.product_variants    enable row level security;
alter table public.product_collections enable row level security;
alter table public.customers           enable row level security;
alter table public.discounts           enable row level security;
alter table public.orders              enable row level security;
alter table public.order_items         enable row level security;
alter table public.order_events        enable row level security;

do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- public storefront reads
create policy "public read settings"    on public.store_settings      for select using (true);
create policy "public read collections" on public.collections         for select using (published or public.is_staff());
create policy "public read products"    on public.products            for select using (status = 'active' or public.is_staff());
create policy "public read variants"    on public.product_variants    for select using (
  public.is_staff() or exists (select 1 from public.products p where p.id = product_id and p.status = 'active'));
create policy "public read product_collections" on public.product_collections for select using (true);

-- staff writes
create policy "staff write collections" on public.collections         for all using (public.is_staff()) with check (public.is_staff());
create policy "staff write products"    on public.products            for all using (public.is_staff()) with check (public.is_staff());
create policy "staff write variants"    on public.product_variants    for all using (public.is_staff()) with check (public.is_staff());
create policy "staff write pc"          on public.product_collections for all using (public.is_staff()) with check (public.is_staff());
create policy "staff customers"         on public.customers           for all using (public.is_staff()) with check (public.is_staff());
create policy "staff read orders"       on public.orders              for select using (public.is_staff());
create policy "staff update orders"     on public.orders              for update using (public.is_staff()) with check (public.is_staff());
create policy "staff read items"        on public.order_items         for select using (public.is_staff());
create policy "staff events"            on public.order_events        for select using (public.is_staff());
create policy "staff add events"        on public.order_events        for insert with check (public.is_staff());

-- staff may only edit notes/tags directly; everything else goes through the
-- Netlify order-action function so totals, payments and stock stay consistent
revoke update on public.orders from authenticated;
grant update (staff_notes, tags) on public.orders to authenticated;

-- admin-only
create policy "admin settings"  on public.store_settings for update using (public.is_admin()) with check (public.is_admin());
create policy "admin discounts" on public.discounts      for all    using (public.is_admin()) with check (public.is_admin());
create policy "staff read discounts" on public.discounts for select using (public.is_staff());
create policy "staff read staff" on public.staff         for select using (public.is_staff() or user_id = auth.uid());
-- staff rows are written only by the Netlify staff function (service role)

-- ---------------------------------------------------------------------
-- Storage bucket for product / collection images
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('media', 'media', true)
on conflict (id) do nothing;

drop policy if exists "media public read" on storage.objects;
drop policy if exists "media staff write" on storage.objects;
drop policy if exists "media staff update" on storage.objects;
drop policy if exists "media staff delete" on storage.objects;
create policy "media public read"   on storage.objects for select using (bucket_id = 'media');
create policy "media staff write"   on storage.objects for insert with check (bucket_id = 'media' and public.is_staff());
create policy "media staff update"  on storage.objects for update using (bucket_id = 'media' and public.is_staff());
create policy "media staff delete"  on storage.objects for delete using (bucket_id = 'media' and public.is_staff());

-- ---------------------------------------------------------------------
-- Starter collections (the original site's categories)
-- ---------------------------------------------------------------------
insert into public.collections (handle, title, sort_order, size_guide) values
  ('drop-shoulder','Drop Shoulder',0,'tshirt'), ('sets','Sets',1,'tshirt'), ('long-sleeves','Long Sleeves',2,'tshirt'),
  ('jerseys','Jerseys',3,'tshirt'), ('sweatpants','Sweatpants',4,'pants'), ('meme-tees','Meme Tees',5,'tshirt'),
  ('hoodies','Hoodies',6,'tshirt'), ('baggy-jeans','Baggy Jeans',7,'pants')
on conflict (handle) do nothing;

-- ---------------------------------------------------------------------
-- Integration secrets (bKash merchant, Steadfast). RLS on with NO policies:
-- only the Netlify functions (service role) can read or write this table.
-- The admin edits it through /api/admin/integrations, which masks values.
-- ---------------------------------------------------------------------
create table if not exists public.integration_secrets (
  provider   text primary key check (provider in ('bkash','steadfast')),
  data       jsonb not null default '{}',
  updated_by text,
  updated_at timestamptz not null default now()
);
alter table public.integration_secrets enable row level security;
revoke all on public.integration_secrets from anon, authenticated;

-- ---------------------------------------------------------------------
-- Pick & pack: staff tick items as packed before sending to the courier
-- ---------------------------------------------------------------------
alter table public.order_items add column if not exists packed boolean not null default false;
alter table public.orders add column if not exists label_printed_at timestamptz;
drop policy if exists "staff pack items" on public.order_items;
create policy "staff pack items" on public.order_items for update using (public.is_staff()) with check (public.is_staff());
revoke update on public.order_items from authenticated;
grant update (packed) on public.order_items to authenticated;
grant update (staff_notes, tags, label_printed_at) on public.orders to authenticated;

-- ---------------------------------------------------------------------
-- Table privileges. Newer Supabase projects don't auto-grant on public
-- tables, so grant explicitly; RLS policies above decide which rows.
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

-- storefront (public read)
grant select on public.store_settings, public.collections, public.products,
                public.product_variants, public.product_collections to anon, authenticated;

-- staff (row access still limited by RLS / is_staff())
grant select, insert, update, delete on public.collections, public.products,
                public.product_variants, public.product_collections,
                public.customers, public.discounts to authenticated;
grant update on public.store_settings to authenticated;
grant select on public.orders, public.order_items, public.order_events,
                public.staff, public.customer_stats to authenticated;
grant insert on public.order_events to authenticated;
grant usage, select on sequence public.order_events_id_seq to authenticated;
-- column-limited updates (see revokes above)
grant update (staff_notes, tags, label_printed_at) on public.orders to authenticated;
grant update (packed) on public.order_items to authenticated;

-- secrets: nobody but the server
revoke all on public.integration_secrets from anon, authenticated;

-- functions
grant execute on function public.is_staff(), public.is_admin(), public.staff_role(), public.mfa_ok() to anon, authenticated;
grant execute on function public.report_sales(timestamptz, timestamptz),
                         public.report_top_products(timestamptz, timestamptz, int),
                         public.report_breakdown(timestamptz, timestamptz) to authenticated;
revoke execute on function public.create_order(jsonb, jsonb) from anon, authenticated;
revoke execute on function public.cancel_order(uuid, text, text) from anon, authenticated;

-- server (secret key → service_role): full access; it bypasses RLS
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- ---------------------------------------------------------------------
-- Customer notifications (email + SMS)
-- ---------------------------------------------------------------------
alter table public.integration_secrets drop constraint if exists integration_secrets_provider_check;
alter table public.integration_secrets add constraint integration_secrets_provider_check
  check (provider in ('bkash','steadfast','email','sms'));

alter table public.store_settings add column if not exists notifications jsonb not null default '{}';
update public.store_settings set notifications = '{
  "email_enabled": false,
  "sms_enabled": false,
  "events": {
    "placed":    {"email": true, "sms": true,  "text": "Hi {name}, we got your Streetify order #{number} ({total}). Track it: {link}"},
    "confirmed": {"email": true, "sms": false, "text": "Order #{number} is confirmed and being packed. Track: {link}"},
    "shipped":   {"email": true, "sms": true,  "text": "Order #{number} is on the way with Steadfast (tracking {tracking}). Pay {due} on delivery. {link}"},
    "delivered": {"email": true, "sms": true,  "text": "Order #{number} was delivered. Thanks for shopping with Streetify!"},
    "cancelled": {"email": true, "sms": true,  "text": "Order #{number} was cancelled. Questions? Call {store_phone}."}
  }
}'::jsonb where id = 1 and notifications = '{}'::jsonb;

-- log of every message sent (shown in the order timeline too)
create table if not exists public.notifications (
  id         bigserial primary key,
  order_id   uuid references public.orders(id) on delete cascade,
  event      text not null,
  channel    text not null check (channel in ('email','sms')),
  recipient  text not null,
  status     text not null check (status in ('sent','failed','skipped')),
  error      text,
  created_at timestamptz not null default now(),
  unique (order_id, event, channel)
);
alter table public.notifications enable row level security;
drop policy if exists "staff read notifications" on public.notifications;
create policy "staff read notifications" on public.notifications for select using (public.is_staff());
grant select on public.notifications to authenticated;
grant all on public.notifications to service_role;
grant usage, select on sequence public.notifications_id_seq to service_role;
