# CiViO — SEO และการแสดงผลบนมือถือ

## สิ่งที่ปรับในเวอร์ชันนี้

- ปรับ `<title>` และ Meta Description หน้าแรกให้เน้นคำค้นหาหลักเกี่ยวกับ CiViO, เครื่องกำจัดขยะเศษอาหาร และขยะอินทรีย์
- ปรับ Open Graph และ Twitter Card ให้ใช้ชื่อและคำอธิบายใหม่ที่สอดคล้องกัน
- เพิ่มชุดคำค้นหาที่เกี่ยวข้องใน Meta Keywords เพื่อใช้เป็นข้อมูลประกอบเว็บไซต์ (Google ไม่ใช้ Meta Keywords เป็นปัจจัยจัดอันดับโดยตรง)
- คง Canonical, Robots, Open Graph image และ Schema.org JSON-LD เดิม พร้อมเพิ่มหัวข้อความรู้ที่เกี่ยวข้องใน `knowsAbout` และ WebPage metadata
- เพิ่ม Section `ESG & Environmental Solutions` ในหน้าแรก ครอบคลุม Food Waste Management, ESG, Green Technology, Circular Economy, CFO, T-VER และ Carbon Credit
- เพิ่มคำอธิบายอย่างระมัดระวังว่า CFO ต้องมีข้อมูล/หลักฐานและการคำนวณตามหลักเกณฑ์ และการใช้เครื่องจัดการเศษอาหารไม่ได้ทำให้ได้รับคาร์บอนเครดิตโดยอัตโนมัติ
- เพิ่ม CSS แยก `assets/css/seo-solutions.css` เพื่อจัดวางส่วนเนื้อหาใหม่ให้เหมาะกับจอ Desktop, Tablet และ Mobile
- เพิ่มลิงก์จาก Footer ไปยัง Section ESG และอัปเดตวันที่แก้ไขหน้าแรกใน `sitemap.xml`

## ไฟล์ที่แก้หลัก ๆ

- `index.html`
- `assets/css/seo-solutions.css` (เพิ่มใหม่)
- `sitemap.xml`

## วิธีนำขึ้น Hosting

1. สำรองข้อมูลเว็บไซต์บน Hosting ก่อนอัปโหลด
2. แตกไฟล์ ZIP แล้วอัปโหลดไฟล์และโฟลเดอร์ทั้งหมดตามโครงสร้างเดิม โดยอนุญาตให้แทนที่ไฟล์เดิม
3. ตรวจหน้าแรกที่ `https://civio.co.th/` ทั้งบน Desktop และโทรศัพท์
4. ล้าง Cache ของ Hosting/CDN และ Browser หากยังเห็นหน้าเวอร์ชันเก่า
5. เปิด Google Search Console ตรวจ URL หน้าแรก แล้วส่ง Request Indexing

การปรับ SEO ไม่ได้รับประกันอันดับค้นหาหรือระยะเวลาการจัดทำดัชนีของ Google และควรเพิ่มบทความ/หน้าเฉพาะทางสำหรับคำค้นหา ESG, CFO และ T-VER ต่อไปเมื่อมีข้อมูลและหลักฐานของบริษัทที่รองรับเนื้อหาเหล่านั้น
