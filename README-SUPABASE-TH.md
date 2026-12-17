# CiViO Staff Portal + Supabase CMS (ติดตั้งจาก Supabase ว่างเปล่า)

ชุดนี้เพิ่มลิงก์ **สำหรับเจ้าหน้าที่** ไว้ท้าย Footer ของหน้าเว็บไซต์สาธารณะ และทำ URL สำหรับเข้าระบบเป็น:

- `https://YOUR-DOMAIN/staff/`
- Local test: `http://localhost:8888/civio/staff/`

## A. ตั้งค่า Supabase ครั้งแรก

1. สร้าง Supabase Project (ถ้ายังไม่มี Project) แล้วเปิด **SQL Editor > New query**
2. เปิดไฟล์ `supabase-civio-install.sql` ในชุดนี้ คัดลอกทั้งหมดไปวาง แล้วกด **Run** เพียงครั้งเดียว
3. SQL นี้จะสร้างตาราง `public.posts`, สร้าง Storage bucket `images`, ตั้ง RLS/Policies และนำเข้าข้อมูลเดิม 43 รายการ (กิจกรรม 37, ข่าว 3, บทความ 3)
4. ไปที่ **Authentication > Users > Add user > Create new user** สร้างบัญชีให้พนักงานแต่ละคนด้วยอีเมล/รหัสผ่านของบริษัท
5. ไปที่ **Authentication > Settings > User Signups** แล้วปิดการสมัครสมาชิกสาธารณะ (Disable/turn off sign ups) เพื่อไม่ให้บุคคลทั่วไปสร้างบัญชีเอง
6. ไปที่ **Project Settings > API** คัดลอก **Project URL** และ **Publishable key** (หรือ legacy `anon` key)
7. เปิด `assets/js/supabase-config.js` แล้วแทนค่าตัวอย่าง:

```js
window.CIVIO_SUPABASE_CONFIG = {
  url: "https://YOUR_PROJECT_REF.supabase.co",
  anonKey: "YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY",
  bucket: "images"
};
```

**ห้ามใช้ `service_role` หรือ Secret key ในไฟล์เว็บไซต์** เด็ดขาด

## B. ทดลองเข้าใช้งาน

- เปิดเว็บด้วย Localhost (เช่น MAMP) หรืออัปโหลดไป Hosting
- หน้าเว็บปกติ: `http://localhost:8888/civio/`
- หน้าเจ้าหน้าที่: `http://localhost:8888/civio/staff/`
- ลิงก์ **สำหรับเจ้าหน้าที่** อยู่ด้านล่างสุดของ Footer ทุกหน้าสาธารณะ กดแล้วจะเข้าหน้าเดียวกัน
- เข้าด้วยอีเมล/รหัสผ่านที่สร้างใน Supabase Authentication

## C. การใช้งาน

1. หลังล็อกอิน พนักงานจะเห็นรายการกิจกรรม ข่าวสาร และบทความทั้งหมด
2. เลือกประเภทเนื้อหา กรอกหัวข้อ คำอธิบาย วันที่ และเนื้อหา
3. เลือกรูปปกเพื่ออัปโหลด หรือเพิ่มรูปหลายรูปในเนื้อหาผ่านปุ่ม **เพิ่มรูปภาพในเนื้อหา**
4. กดบันทึก ระบบจะเก็บข้อมูลใน `posts` และรูปภาพใน Storage bucket `images`
5. หน้ากิจกรรม `activities.html` อ่านข้อมูลจาก `posts` และหน้าอ่านรายละเอียดใช้ `activity-detail.html?id=...`

## D. สิทธิ์และความปลอดภัย

- ผู้เข้าชมทั่วไปอ่านโพสต์และดูรูปได้
- เฉพาะผู้ใช้ที่ล็อกอินแล้วเท่านั้นที่เพิ่ม/แก้ไข/ลบโพสต์ และอัปโหลด/แก้ไข/ลบไฟล์ใน bucket ได้
- ต้องปิด public sign-up และสร้างบัญชีพนักงานเองใน Supabase Auth
- หน้า `/staff/` มี `noindex,nofollow` ไม่ได้เป็นหน้าสำหรับ Google Search
- หากจะให้พนักงานหลายคนใช้ ให้สร้างบัญชีรายคน ไม่ควรแชร์รหัสผ่านเดียวกัน

## E. หมายเหตุ

- ไฟล์หน้าเดิมและรูปภาพต้นฉบับยังคงอยู่ ไม่ได้ลบ `activity-01.html` ถึง `activity-37.html`, `news-01.html` ถึง `news-03.html` หรือ `article-01.html` ถึง `article-03.html`
- การรัน SQL ซ้ำไม่ทำให้ข้อมูลนำเข้าซ้ำ เพราะใช้ unique index ที่ `category + title` และ `on conflict do nothing`
- ยังต้องใส่ Project URL/Publishable key ของโปรเจกต์คุณก่อน จึงจะล็อกอินและเชื่อมฐานข้อมูลได้จริง
