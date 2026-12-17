# แก้ปัญหากดปุ่มสำหรับเจ้าหน้าที่แล้วขึ้น Directory Listing

สาเหตุ: ปุ่มเดิมชี้ไปที่ `staff/` ซึ่งขึ้นอยู่กับการตั้งค่า DirectoryIndex ของโฮสต์ หากโฮสต์ไม่ได้ตั้ง `index.html` เป็นหน้าเริ่มต้น จึงแสดงรายการไฟล์ในโฟลเดอร์แทน

สิ่งที่แก้ไข:
- เปลี่ยนลิงก์ปุ่มในหน้าเว็บไซต์ให้ชี้ตรงไปที่ `staff/index.html`
- เพิ่ม `staff/index.php` เป็น fallback สำหรับโฮสต์ที่ให้ความสำคัญกับ index.php
- เพิ่ม `staff/.htaccess` เพื่อกำหนด DirectoryIndex และปิด directory listing

วิธีอัปเดต:
1. สำรองเว็บไซต์เดิมก่อน
2. อัปโหลด/แทนที่ไฟล์ทั้งหมดจาก ZIP นี้ โดยคงโครงสร้างโฟลเดอร์เดิม
3. ตรวจว่ามี `staff/index.html`, `staff/index.php` และ `staff/.htaccess` อยู่จริง
4. ทดสอบ URL `https://โดเมนของคุณ/staff/index.html` ก่อน
5. จากนั้นทดสอบ `https://โดเมนของคุณ/staff/`

หากเปิด `staff/index.html` ได้ แต่ `staff/` ยังแสดงรายการไฟล์ ให้ตรวจว่าโฮสต์อนุญาต `.htaccess` และเปิดใช้ Apache/LiteSpeed AllowOverride หรือให้ผู้ให้บริการตั้ง DirectoryIndex ให้

หมายเหตุ: ไฟล์นี้แก้เรื่องการเปิดหน้า Staff Portal เท่านั้น การล็อกอินและการบันทึกข้อมูลยังต้องตั้งค่า Supabase Project URL / Publishable key, รัน SQL, สร้างผู้ใช้ และตั้ง RLS/Storage ตามคู่มือหลักก่อน
