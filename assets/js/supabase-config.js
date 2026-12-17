/* CiViO Supabase public configuration.
 * Use ONLY the Project URL and Publishable (anon) key from Supabase.
 * Never put the service_role / secret key in this file.
 */

/* CiViO Supabase public configuration */
window.CIVIO_SUPABASE_CONFIG = {
  url: "https://nqoudqeftolbhjxhmtlo.supabase.co",
  anonKey: "sb_publishable_49mtuHJYcZehaeVmBPYK8w_70fWY08k",
  bucket: "images",
  // รายชื่ออีเมลที่อนุญาต (ไม่บังคับ) ใช้เป็นตัวกั้นสำรองเท่านั้น
  // การล็อกจริงอยู่ที่ฐานข้อมูล: รัน supabase-staff-lock-2-users.sql
  allowedEmails: []
};
