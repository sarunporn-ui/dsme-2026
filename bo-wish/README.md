# เทพเจ้าโบ้ — แคมเปญขอพรปีใหม่ GM Lab

พิมพ์ชื่อและพร 1 ข้อ → ประกายดาว → ได้วอลเปเปอร์นำโชคขนาดเท่าจอมือถือเครื่องนั้น พร้อมชื่อ คำอวยพร และโลโก้ GM Lab

| ส่วน | ไฟล์ | หน้าที่ |
|---|---|---|
| หน้าเว็บ | `index.html` `style.css` `app.js` `magic.js` | ฟอร์ม เวทมนตร์ วอลเปเปอร์ แชร์ |
| ตั้งค่า | `config.js` | URL หลังบ้าน และ LIFF ID |
| หลังบ้าน | `backend/Code.gs` | วางใน Google Apps Script |

Claude Haiku ตรวจชื่อและพร จัดหมวดพร แต่งคำอวยพร เขียนบทภาพ ส่วน Gemini วาดภาพ (Claude สร้างไฟล์ภาพไม่ได้)

## ติดตั้ง

1. ขอคีย์ 2 ตัว: Claude ที่ platform.claude.com และ Gemini ที่ aistudio.google.com (ต้องเปิด billing)
2. script.new → วาง `backend/Code.gs` ทั้งไฟล์ → บันทึก
3. Project Settings → Time zone เป็น Bangkok → Script Properties ใส่ `ANTHROPIC_API_KEY` และ `GEMINI_API_KEY` **ห้ามใส่คีย์ใน `config.js` เพราะ repo นี้เป็นสาธารณะ**
4. รันฟังก์ชัน `setup` (สร้างชีตและโฟลเดอร์ภาพ) แล้วรัน `checkKeys` (เช็กคีย์และชื่อโมเดล)
5. Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone → คัดลอก URL
6. วาง URL ใน `config.js` ที่ `GAS_URL` แล้ว merge ขึ้น `main`
7. (ไม่บังคับ) สร้าง LIFF ใหม่ scope `profile` ชี้มาที่หน้านี้ แล้วใส่ `LIFF_ID`

หน้าเว็บที่ยังไม่ใส่ `GAS_URL` จะเป็น "โหมดตัวอย่าง": ไม่เก็บข้อมูลและใช้ภาพตัวอย่างภาพเดียวกันทุกครั้ง

## ค่าที่ปรับได้ (Script Properties)

| ชื่อ | ค่าเริ่มต้น | ความหมาย |
|---|---|---|
| `DAILY_LIMIT` | 300 | ภาพต่อวันทั้งแคมเปญ = เพดานค่าใช้จ่าย |
| `PER_USER_LIMIT` | 2 | ภาพต่อคนต่อวัน |
| `IMAGE_MODEL` | gemini-nano-banana-2.1 | โมเดลวาดภาพ |

ลายเส้นแก้ที่ `STYLE` และสีพื้นนำโชคตามหมวดพรแก้ที่ `LUCKY_COLORS` ใน `backend/Code.gs`

## ข้อมูลส่วนบุคคล

ชีตมีชื่อและคำขอพรของลูกค้า อย่าเปิดแชร์แบบ "ทุกคนที่มีลิงก์" ถ้าลูกค้าขอลบ ให้ลบแถวในชีตและไฟล์ภาพที่ลิงก์อยู่ในแถวนั้น
ส่งข่าวสารได้เฉพาะแถวที่คอลัมน์ "ยินยอมรับข่าวสาร" เป็น "ยินยอม"
