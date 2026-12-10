-- Aiman Showcase: projek Neon `aiman-showcase` (rapid-recipe-06179325), wilayah aws-ap-southeast-1, Postgres 17.
-- Diterapkan 2026-12-01. Neon Auth (Better Auth) dan Neon Data API dihidupkan pada branch `main` (br-gentle-sun-bi1yaewf).
-- Disimpan sebagai dokumentasi / untuk mencipta semula pangkalan data. JANGAN letak rahsia dalam fail ini.

-- Gambar disimpan sebagai data URL WebP (dimampatkan dalam pelayar oleh /admin/). Storan objek Neon tak sesuai
-- untuk laman statik tanpa server kerana upload memerlukan kunci S3 rahsia.
create table public.bundle_images (
  id uuid primary key default gen_random_uuid(),
  data text not null check (data like 'data:image/%;base64,%' and length(data) <= 900000),
  created_at timestamptz not null default now()
);

create table public.bundles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{1,60}$'),
  name text not null check (length(name) between 1 and 80),
  tagline text not null default '' check (length(tagline) <= 160),
  description text not null default '' check (length(description) <= 600),
  tier text not null default 'standard' check (tier in ('standard','premium')),
  price integer not null check (price >= 0),
  compare_at integer not null check (compare_at >= 0),
  badge text check (badge is null or length(badge) <= 30),
  theme text not null default 'noir' check (theme ~ '^[a-z]{1,20}$'),     -- kunci dalam THEMES (src/data/bundles.ts)
  perks text[] not null default '{}',
  items jsonb not null default '[]'::jsonb                               -- [{name, qty, image: <bundle_images.id>|null}]
    check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) <= 8),
  main_image uuid references public.bundle_images(id) on delete set null,
  hidden boolean not null default false,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

-- Admin = emel dalam jadual ini DAN akaun Neon Auth dengan emel itu sudah disahkan (OTP) dan tak di-ban.
-- Tiada pautan user_id manual: sesiapa tak boleh menuntut emel pemilik tanpa menerima kod OTP di peti masuknya.
create table public.admins (email text primary key check (email = lower(email)));

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.admins a
    join neon_auth."user" u on lower(u.email) = a.email
    where u.id::text = auth.user_id()::text and u."emailVerified" = true and coalesce(u.banned, false) = false
  )
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated, anonymous;

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger bundles_touch before update on public.bundles for each row execute function public.touch_updated_at();

alter table public.bundles enable row level security;
alter table public.bundle_images enable row level security;
alter table public.admins enable row level security;     -- tiada polisi dan tiada grant: tak boleh dibaca melalui API

create policy bundles_read on public.bundles for select to anonymous, authenticated
  using (not hidden or (select public.is_admin()));      -- awam hanya nampak yang tak disorok; admin nampak semua
create policy bundles_admin_insert on public.bundles for insert to authenticated with check ((select public.is_admin()));
create policy bundles_admin_update on public.bundles for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy bundles_admin_delete on public.bundles for delete to authenticated using ((select public.is_admin()));
create policy images_read on public.bundle_images for select to anonymous, authenticated using (true);
create policy images_admin_insert on public.bundle_images for insert to authenticated with check ((select public.is_admin()));
create policy images_admin_delete on public.bundle_images for delete to authenticated using ((select public.is_admin()));

grant usage on schema public to anonymous, authenticated;
grant select on public.bundles, public.bundle_images to anonymous, authenticated;
grant insert, update, delete on public.bundles to authenticated;
grant insert, delete on public.bundle_images to authenticated;

insert into public.admins(email) values ('bodobodoahh@gmail.com');

-- Neon Auth: emel + kata laluan, pengesahan OTP emel WAJIB, trusted origin https://amirluqman1.github.io.
-- Data API: CORS dibenarkan untuk https://amirluqman1.github.io dan localhost:3000/3100.
-- Data awal: 6 bundle contoh (lihat snapshotBundles dalam src/data/bundles.ts).

-- Diuji 2026-12-01 (simulasi peranan SQL):
--   anonymous    : baca 6 bundle OK; update ditolak (permission denied); baca admins ditolak
--   authenticated bukan admin : update mengubah 0 baris; is_admin() = false
--   authenticated admin (emel pemilik, disahkan) : is_admin() = true; update mengubah 1 baris

-- ───────── Helai baju preloved (ditambah 2026-12-10) ─────────
-- Satu baris = satu helai (biasanya satu stok sahaja). Gambar guna jadual bundle_images yang sama.
-- Dipaparkan di homepage sebagai kad 3D (src/components/PieceShowcase.tsx), diurus di /admin/ tab "Helai baju".
create table public.pieces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 80),
  brand text not null default '' check (length(brand) <= 40),
  size text not null default '' check (length(size) <= 20),
  pit numeric(4,1) check (pit is null or (pit > 0 and pit < 100)),          -- pit to pit, inci
  length numeric(4,1) check (length is null or (length > 0 and length < 100)), -- panjang, inci
  condition text not null default '' check (length(condition) <= 40),
  note text not null default '' check (length(note) <= 300),
  price integer not null check (price >= 0),
  image uuid references public.bundle_images(id) on delete set null,
  sold boolean not null default false,
  hidden boolean not null default false,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);
create trigger pieces_touch before update on public.pieces for each row execute function public.touch_updated_at();
alter table public.pieces enable row level security;
create policy pieces_read on public.pieces for select to anonymous, authenticated using (not hidden or (select public.is_admin()));
create policy pieces_admin_insert on public.pieces for insert to authenticated with check ((select public.is_admin()));
create policy pieces_admin_update on public.pieces for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy pieces_admin_delete on public.pieces for delete to authenticated using ((select public.is_admin()));
grant select on public.pieces to anonymous, authenticated;
grant insert, update, delete on public.pieces to authenticated;
notify pgrst, 'reload schema';
-- Diuji 2026-12-10: anonymous baca OK, tiada hak INSERT; authenticated INSERT ditapis oleh is_admin().
