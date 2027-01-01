# ไปไหนมา ? (Painaima)

เว็บแอปมือถือสำหรับลองทายใจตัวเองจาก **Google Maps Timeline** — เล่น Trivia 5 ข้อจากข้อมูลการเดินทางทั้งปีของคุณ จัดคาแรกเตอร์นักเดินทาง 1 ใน 8 แบบ และเรนเดอร์การ์ดสรุป **9:16 (1080×1920)** สำหรับเซฟหรือแชร์ลง IG Story

> A 100% client-side mobile web app that turns your exported Google Maps Timeline JSON into a 5-question travel trivia game, assigns one of 8 travel archetypes, and generates a shareable 9:16 IG Story card.

## ความเป็นส่วนตัว (100% Client-Side Privacy)

- ประมวลผลไฟล์ทั้งหมด **ภายในเบราว์เซอร์ของคุณเท่านั้น** (Web Worker + HTML5 Canvas)
- ไม่มีการอัปโหลดพิกัด เส้นทาง หรือไฟล์ JSON ขึ้นเซิร์ฟเวอร์ใด ๆ
- มีสวิตช์ **ซ่อนชื่อสถานที่บนการ์ด** ก่อนเซฟหรือแชร์ลงสตอรี่

## ไฟล์ที่รองรับ (Supported Exports)

- **Android**: `Timeline.json` (ตั้งค่า → ตำแหน่ง → บริการตำแหน่ง → ไทม์ไลน์ → ส่งออกข้อมูลไทม์ไลน์)
- **iPhone (iOS)**: `location-history.json` (Google Maps → รูปโปรไฟล์ → ไทม์ไลน์ของคุณ → `⋯` → ส่งออกข้อมูลไทม์ไลน์)

## การพัฒนาและทดสอบ (Development)

```bash
npm install
npm run dev      # รัน dev server
npm test         # รัน unit tests (Vitest)
npm run build    # type-check และ build ไปที่ dist/
npm run preview  # พรีวิว production build
```

## การ Deploy (GitHub Pages)

โปรเจกต์ตั้งค่า `base: './'` และใช้ GitHub Actions workflow ใน `.github/workflows/deploy.yml` เพื่อ build และ deploy ขึ้น GitHub Pages อัตโนมัติเมื่อ push เข้า branch `main`

- Live URL: `https://vixtrz.github.io/painaima/` (หลังจากเปิด GitHub Pages แบบ **GitHub Actions**)
- Footer บนการ์ด IG Story (`src/lib/cardRenderer.ts`) รองรับพารามิเตอร์ `prodUrl` เมื่อต้องการแสดง URL จริง

## Credit

สร้างสรรค์โดย **vixtrz x Gemini**
