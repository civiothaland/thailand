-- ============================================================
-- CiViO Staff Portal: จำกัดสิทธิ์หลังบ้านให้เหลือ "2 บัญชี" เท่านั้น
-- วิธีใช้: Supabase > SQL Editor > New query > วางไฟล์นี้ > Run
--   1) แก้ 2 อีเมลด้านล่าง (บรรทัด "ใส่อีเมลคนที่ 1/2") ให้เป็นอีเมลจริง
--   2) กด Run (รันซ้ำได้ ไม่เสียหาย)
-- ผลลัพธ์: ต่อให้มีคนสมัครบัญชีเพิ่ม หรือมีคนได้ anon key ไป
--          ก็เพิ่ม/แก้/ลบโพสต์และอัปโหลดรูปไม่ได้ ถ้าอีเมลไม่อยู่ในรายชื่อ
-- ============================================================

-- 1) ตารางรายชื่อเจ้าหน้าที่ที่ได้รับอนุญาต
create table if not exists public.staff_allowlist (
  email text primary key,
  display_name text,
  created_at timestamptz not null default now(),
  constraint staff_allowlist_email_lower check (email = lower(email))
);
alter table public.staff_allowlist enable row level security;
revoke all on public.staff_allowlist from anon, authenticated;
-- ไม่มี policy ใด ๆ = เปิดอ่าน/เขียนผ่าน API ไม่ได้เลย (แก้ได้ที่ SQL Editor เท่านั้น)

-- 2) ใส่ "อีเมลของ 2 คน" (แก้ตรงนี้) ----------------------------------
--    ลบรายชื่อเก่าทิ้งก่อน เพื่อให้เหลือ 2 คนตามที่ระบุจริง ๆ
delete from public.staff_allowlist;
insert into public.staff_allowlist (email, display_name) values
  (lower('staff1@example.com'), 'เจ้าหน้าที่คนที่ 1'),   -- ใส่อีเมลคนที่ 1
  (lower('staff2@example.com'), 'เจ้าหน้าที่คนที่ 2');   -- ใส่อีเมลคนที่ 2

-- 3) ฟังก์ชันตรวจสิทธิ์ (อ่านอีเมลจาก JWT ที่ล็อกอินอยู่)
create or replace function public.is_civio_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.staff_allowlist
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function public.is_civio_staff() from public;
grant execute on function public.is_civio_staff() to authenticated;

-- 4) ตาราง posts: ทุกคนอ่านได้ / เฉพาะ 2 คนเท่านั้นที่เขียนได้
drop policy if exists "CiViO posts authenticated insert" on public.posts;
drop policy if exists "CiViO posts authenticated update" on public.posts;
drop policy if exists "CiViO posts authenticated delete" on public.posts;
drop policy if exists "CiViO posts staff insert" on public.posts;
drop policy if exists "CiViO posts staff update" on public.posts;
drop policy if exists "CiViO posts staff delete" on public.posts;

create policy "CiViO posts staff insert" on public.posts
  for insert to authenticated with check (public.is_civio_staff());
create policy "CiViO posts staff update" on public.posts
  for update to authenticated using (public.is_civio_staff()) with check (public.is_civio_staff());
create policy "CiViO posts staff delete" on public.posts
  for delete to authenticated using (public.is_civio_staff());

-- 5) Storage bucket "images": ทุกคนดูรูปได้ / เฉพาะ 2 คนเท่านั้นที่อัปโหลด-แก้-ลบ
drop policy if exists "CiViO images authenticated upload" on storage.objects;
drop policy if exists "CiViO images authenticated update" on storage.objects;
drop policy if exists "CiViO images authenticated delete" on storage.objects;
drop policy if exists "CiViO images staff upload" on storage.objects;
drop policy if exists "CiViO images staff update" on storage.objects;
drop policy if exists "CiViO images staff delete" on storage.objects;

create policy "CiViO images staff upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'images' and public.is_civio_staff());
create policy "CiViO images staff update" on storage.objects
  for update to authenticated
  using (bucket_id = 'images' and public.is_civio_staff())
  with check (bucket_id = 'images' and public.is_civio_staff());
create policy "CiViO images staff delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'images' and public.is_civio_staff());

-- 6) ตรวจผล: ควรเห็นอีเมล 2 แถว
select email, display_name from public.staff_allowlist order by email;
