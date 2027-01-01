-- ============================================================
-- پایگاه داده «محصولات ارگانیک قصر [قم]» — Supabase (PostgreSQL)
-- این فایل را یک بار در داشبورد Supabase اجرا کنید:
--   SQL Editor → New query → کل متن را جای‌گذاری کنید → Run
-- اجرای دوباره امن است: جدول‌ها دوباره ساخته نمی‌شوند،
-- سیاست‌ها بازنویسی می‌شوند و محصولات اولیه تکراری وارد نمی‌شوند.
--
-- ⚠️ قیمت‌های کنجد و ارده از فهرست ۱۷ آذر کانال است و در ۱ دی
--    فهرست قیمت به‌روز اعلام شد؛ پیش از انتشار در پنل مدیریت
--    بازبینی کنید. قیمت عسل‌ها برای کل ظرف است و تخم‌مرغ با
--    قیمت بالاتر ۵۲۸٬۰۰۰ تومان ثبت شده است.
-- ============================================================


-- ---------- جدول محصولات ----------
create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 200),
  category    text not null default 'عمومی',
  price       bigint check (price is null or price >= 0),
  unit        text not null default '',
  stock       text not null default 'available'
              check (stock in ('available', 'limited', 'out')),
  description text not null default '',
  image_url   text not null default '',
  icon        text not null default 'leaf'
              check (icon in ('sesame','oil','honey','pistachio','date','rice','egg','leaf')),
  featured    boolean not null default false,
  active      boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------- جدول درخواست‌ها ----------
create table if not exists public.orders (
  id            uuid primary key default gen_random_uuid(),
  code          text not null unique,
  customer_name text not null check (char_length(customer_name) between 2 and 120),
  mobile        text not null check (mobile ~ '^09[0-9]{9}$'),
  eitaa_id      text not null default '' check (char_length(eitaa_id) <= 100),
  city          text not null default '' check (char_length(city) <= 100),
  address       text not null default '' check (char_length(address) <= 500),
  note          text not null default '' check (char_length(note) <= 1000),
  items         jsonb not null default '[]'::jsonb
                check (jsonb_typeof(items) = 'array'),
  total         bigint not null default 0 check (total >= 0),
  has_unpriced  boolean not null default false,
  status        text not null default 'new'
                check (status in ('new', 'contacted', 'done', 'cancelled')),
  created_at    timestamptz not null default now()
);

create index if not exists products_active_sort_idx
  on public.products (active, sort_order, created_at);
create index if not exists products_category_idx
  on public.products (category);
create index if not exists orders_created_idx
  on public.orders (created_at desc);
create index if not exists orders_status_idx
  on public.orders (status, created_at desc);
create index if not exists orders_mobile_idx
  on public.orders (mobile);

-- به‌روزرسانی خودکار updated_at محصولات
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_touch_updated_at on public.products;
create trigger products_touch_updated_at
  before update on public.products
  for each row execute function public.touch_updated_at();

-- ---------- امنیت ردیفی (RLS) ----------
alter table public.products enable row level security;
alter table public.orders   enable row level security;

-- مشتری (anon) فقط محصولات فعال را می‌بیند.
drop policy if exists "products public read active" on public.products;
create policy "products public read active"
  on public.products for select
  to anon
  using (active = true);

-- فقط مدیر دارای app_metadata.role=admin به محصولات دسترسی مدیریتی دارد.
drop policy if exists "products admin all" on public.products;
create policy "products admin all"
  on public.products for all
  to authenticated
  using ((auth.jwt()->'app_metadata'->>'role') = 'admin')
  with check ((auth.jwt()->'app_metadata'->>'role') = 'admin');

-- درخواست‌ها فقط برای مدیر دارای app_metadata.role=admin؛ مشتری هیچ دسترسی مستقیمی
-- به جدول درخواست‌ها ندارد (نه خواندن، نه نوشتن مستقیم).
drop policy if exists "orders admin all" on public.orders;
create policy "orders admin all"
  on public.orders for all
  to authenticated
  using ((auth.jwt()->'app_metadata'->>'role') = 'admin')
  with check ((auth.jwt()->'app_metadata'->>'role') = 'admin');

-- دسترسی‌های پایه جدول‌ها (RLS روی همین‌ها اعمال می‌شود)
revoke all on public.products from anon;
revoke all on public.orders   from anon;
grant select on public.products to anon;
grant select, insert, update, delete on public.products to authenticated;
grant select, insert, update, delete on public.orders   to authenticated;

-- ---------- ثبت امن درخواست مشتری ----------
-- مشتری مستقیم در جدول نمی‌نویسد؛ این تابع با دسترسی مالک
-- (security definer) اجرا می‌شود، اقلام را با جدول محصولات
-- تطبیق می‌دهد، قیمت‌ها و جمع را از دیتابیس بازحساب می‌کند
-- (قیمت ارسالی مشتری ملاک نیست) و کد پیگیری می‌سازد.
create or replace function public.create_order(
  p_customer_name text,
  p_mobile        text,
  p_eitaa_id      text,
  p_city          text,
  p_address       text,
  p_note          text,
  p_items         jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name    text := btrim(coalesce(p_customer_name, ''));
  v_mobile  text := btrim(coalesce(p_mobile, ''));
  v_items   jsonb;
  v_total   bigint;
  v_unpriced boolean;
  v_code    text;
  v_id      uuid;
  v_created timestamptz;
  v_recent  integer;
  v_attempt integer := 0;
begin
  if char_length(v_name) < 2 or char_length(v_name) > 120 then
    raise exception 'نام مشتری معتبر نیست.';
  end if;
  if v_mobile !~ '^09[0-9]{9}$' then
    raise exception 'شماره موبایل معتبر نیست.';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 50 then
    raise exception 'سبد درخواست خالی یا نامعتبر است.';
  end if;

  -- جلوگیری ساده از ثبت انبوه با یک شماره
  select count(*) into v_recent
  from public.orders
  where mobile = v_mobile
    and created_at > now() - interval '1 hour';
  if v_recent >= 10 then
    raise exception 'تعداد درخواست‌های این شماره زیاد است؛ کمی بعد دوباره تلاش کنید یا به ادمین پیام بدهید.';
  end if;

  -- تطبیق اقلام با محصولات فعال و بازحساب قیمت‌ها از دیتابیس
  with requested as (
    select (elem->>'product_id')::uuid as product_id,
           sum((elem->>'qty')::integer) as qty
    from jsonb_array_elements(p_items) as elem
    group by (elem->>'product_id')::uuid
  ),
  checked as (
    select p.id, p.name, p.price, p.unit, r.qty
    from requested r
    join public.products p on p.id = r.product_id
    where p.active = true and p.stock <> 'out'
      and r.qty between 1 and 99
  )
  select
    jsonb_agg(jsonb_build_object(
      'product_id', id, 'name', name, 'price', price,
      'unit', unit, 'qty', qty) order by name),
    coalesce(sum(coalesce(price, 0) * qty), 0),
    coalesce(bool_or(price is null), false),
    count(*)
  into v_items, v_total, v_unpriced, v_recent
  from checked;

  if v_items is null or v_recent < 1 then
    raise exception 'محصول معتبری در سبد پیدا نشد؛ صفحه را تازه‌سازی و دوباره تلاش کنید.';
  end if;

  -- کد پیگیری یکتا
  loop
    v_attempt := v_attempt + 1;
    v_code := 'GQ-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    begin
      insert into public.orders
        (code, customer_name, mobile, eitaa_id, city, address, note,
         items, total, has_unpriced, status)
      values
        (v_code, v_name, v_mobile,
         left(btrim(coalesce(p_eitaa_id, '')), 100),
         left(btrim(coalesce(p_city, '')), 100),
         left(btrim(coalesce(p_address, '')), 500),
         left(btrim(coalesce(p_note, '')), 1000),
         v_items, v_total, v_unpriced, 'new')
      returning id, created_at into v_id, v_created;
      exit;
    exception when unique_violation then
      if v_attempt >= 5 then raise; end if;
    end;
  end loop;

  return jsonb_build_object(
    'id', v_id,
    'code', v_code,
    'total', v_total,
    'has_unpriced', v_unpriced,
    'created_at', v_created
  );
end;
$$;

revoke all on function public.create_order(text, text, text, text, text, text, jsonb) from public;
grant execute on function public.create_order(text, text, text, text, text, text, jsonb)
  to anon, authenticated;

-- ---------- محصولات اولیه کانال ایتا ----------
-- ۲۴ محصول؛ «شکلات» غیرفعال است تا اطلاعاتش در پنل کامل شود.
-- اگر محصولی با همین نام از قبل باشد، دوباره وارد نمی‌شود.
insert into public.products
  (name, category, price, unit, stock, description, image_url, icon, featured, active, sort_order)
select s.name, s.category, s.price, s.unit, s.stock, s.description,
       s.image_url, s.icon, s.featured, s.active, s.sort_order
from (values
    ('ارده','کنجد و ارده',460000,'هر کیلوگرم','available','بسته‌بندی ۱ کیلوگرمی و ۵۰۰ گرمی. از کنجد ایرانی، بدون مواد افزودنی و نگهدارنده؛ طبق اعلام کانال جلوی چشم مشتری آماده می‌شود. فروش جزئی و عمده.','','sesame',true,true,1),
    ('روغن ارده کنجد','کنجد و ارده',590000,'هر کیلوگرم','available','از کنجد ایرانی، بدون مواد افزودنی و نگهدارنده؛ طبق اعلام کانال جلوی چشم مشتری آماده می‌شود. فروش جزئی و عمده.','','oil',false,true,2),
    ('کنجد بو داده','کنجد و ارده',500000,'هر کیلوگرم','available','از کنجد ایرانی، بدون مواد افزودنی و نگهدارنده؛ طبق اعلام کانال جلوی چشم مشتری آماده می‌شود. فروش جزئی و عمده.','','sesame',false,true,3),
    ('کنجد خام','کنجد و ارده',440000,'هر کیلوگرم','available','از کنجد ایرانی، بدون مواد افزودنی و نگهدارنده؛ طبق اعلام کانال جلوی چشم مشتری آماده می‌شود. فروش جزئی و عمده.','','sesame',false,true,4),
    ('حلوا شکری','کنجد و ارده',460000,'هر کیلوگرم','available','از کنجد ایرانی، بدون مواد افزودنی و نگهدارنده؛ طبق اعلام کانال جلوی چشم مشتری آماده می‌شود. فروش جزئی و عمده.','','sesame',false,true,5),
    ('کرم کنجد','کنجد و ارده',460000,'هر کیلوگرم','available','از کنجد ایرانی، بدون مواد افزودنی و نگهدارنده؛ طبق اعلام کانال جلوی چشم مشتری آماده می‌شود. فروش جزئی و عمده.','','sesame',false,true,6),
    ('حلوا ارده','کنجد و ارده',350000,'هر کیلوگرم','available','از کنجد ایرانی، بدون مواد افزودنی و نگهدارنده؛ طبق اعلام کانال جلوی چشم مشتری آماده می‌شود. فروش جزئی و عمده.','','sesame',false,true,7),
    ('روغن کنجد تصفیه‌نشده (بکر)','روغن‌ها',650000,'هر کیلوگرم','available','بطری‌های ۱ لیتری و ۵۰۰ سی‌سی. از کنجد ایرانی، بدون مواد افزودنی و نگهدارنده؛ طبق اعلام کانال جلوی چشم مشتری آماده می‌شود. فروش جزئی و عمده.','','oil',true,true,8),
    ('روغن کنجد تصفیه‌شده','روغن‌ها',600000,'هر کیلوگرم','available','بطری‌های ۱ لیتری و ۵۰۰ سی‌سی. از کنجد ایرانی، بدون مواد افزودنی و نگهدارنده؛ طبق اعلام کانال جلوی چشم مشتری آماده می‌شود. فروش جزئی و عمده.','','oil',false,true,9),
    ('روغن زیتون فرابکر','روغن‌ها',null,'بطری ۱ لیتری / ۵۰۰ سی‌سی','available','کاملاً طبیعی و بدون مواد افزودنی؛ مناسب پخت‌وپز و سالاد. برای اطلاع از قیمت روز به ادمین پیام بدهید.','','oil',true,true,10),
    ('عسل چهل گیاه','عسل',1850000,'ظرف ۲۰ کیلویی (عمده)','available','عسل کاملاً طبیعی، فروش عمده در ظرف‌های ۲۰ کیلویی؛ طبق اعلام کانال با ضمانت و امکان تست. قیمت اعلام‌شده برای کل ظرف است.','','honey',true,true,11),
    ('عسل کنار','عسل',1750000,'ظرف ۲۰ کیلویی (عمده)','available','عسل کاملاً طبیعی، فروش عمده در ظرف‌های ۲۰ کیلویی؛ طبق اعلام کانال با ضمانت و امکان تست. قیمت اعلام‌شده برای کل ظرف است.','','honey',false,true,12),
    ('عسل گون','عسل',1650000,'ظرف ۲۰ کیلویی (عمده)','available','عسل کاملاً طبیعی، فروش عمده در ظرف‌های ۲۰ کیلویی؛ طبق اعلام کانال با ضمانت و امکان تست. قیمت اعلام‌شده برای کل ظرف است.','','honey',false,true,13),
    ('عسل ییلاق','عسل',1350000,'ظرف ۲۰ کیلویی (عمده)','available','عسل کاملاً طبیعی، فروش عمده در ظرف‌های ۲۰ کیلویی؛ طبق اعلام کانال با ضمانت و امکان تست. قیمت اعلام‌شده برای کل ظرف است.','','honey',false,true,14),
    ('خرما پیارم حاجی‌آباد','خشکبار و خرما',null,'جعبه حدود ۱ کیلویی','available','خرما پیارم گوشتی، شیرین و مرغوب. برای اطلاع از قیمت روز به ادمین پیام بدهید.','','date',true,true,15),
    ('پسته اکبری خام','خشکبار و خرما',null,'عمده','available','فروش عمده. برای اطلاع از قیمت روز به ادمین پیام بدهید.','','pistachio',false,true,16),
    ('پسته اکبری شور','خشکبار و خرما',null,'عمده','available','فروش عمده. برای اطلاع از قیمت روز به ادمین پیام بدهید.','','pistachio',false,true,17),
    ('پسته احمد آقایی شور','خشکبار و خرما',null,'عمده','available','فروش عمده. برای اطلاع از قیمت روز به ادمین پیام بدهید.','','pistachio',false,true,18),
    ('پسته تازه شور شده','خشکبار و خرما',null,'','available','تازه شور شده و ترد؛ پس از ثبت سفارش بسته‌بندی می‌شود. برای اطلاع از قیمت روز به ادمین پیام بدهید.','','pistachio',true,true,19),
    ('حلوا پسته','خشکبار و خرما',null,'','available','برای اطلاع از قیمت روز به ادمین پیام بدهید.','','pistachio',false,true,20),
    ('شکلات','خشکبار و خرما',null,'','available','جزئیات این محصول هنوز کامل نشده است.','','leaf',false,false,21),
    ('تخم‌مرغ محلی','برنج و تخم‌مرغ',528000,'شانه ۳۰تایی','limited','تخم‌مرغ محلی تازه. تعداد محدود است و ارسال در سراسر قم رایگان است.','','egg',true,true,22),
    ('برنج محلی ایرانی صدری هاشمی درجه یک','برنج و تخم‌مرغ',null,'کیسه ۱۰ کیلویی','available','برنج صدری هاشمی درجه یک، معطر، دانه‌بلند و پرری. برای اطلاع از قیمت روز به ادمین پیام بدهید.','','rice',true,true,23),
    ('برنج طارم (ندا) استخوانی','برنج و تخم‌مرغ',null,'','available','برنج طارم (ندا) استخوانی، خوش‌پخت و مناسب سفره‌های ایرانی. برای اطلاع از قیمت روز به ادمین پیام بدهید.','','rice',false,true,24)
) as s(name, category, price, unit, stock, description, image_url, icon, featured, active, sort_order)
where not exists (
  select 1 from public.products p where p.name = s.name
);
