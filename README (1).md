# نظام إدارة صيانة المطار
## Airport Maintenance Management System

نظام متكامل لإدارة صيانة وتشغيل المطارات مع:
- إدارة الأصول والمعدات
- إدارة المهام والصيانة
- إدارة المستخدمين والأدوار
- نظام التقارير والإحصائيات
- حفظ البيانات في قاعدة بيانات SQLite

## المميزات
✅ واجهة مستخدم جميلة وسهلة الاستخدام
✅ نظام مصادقة آمن
✅ حفظ البيانات بشكل دائم
✅ إحصائيات فورية
✅ دعم كامل للعربية

## التثبيت

### المتطلبات
- Node.js (v14 أو أحدث)
- npm

### الخطوات
1. استنساخ المشروع:
```bash
git clone https://github.com/yourusername/airport-maintenance-system.git
cd airport-maintenance-system
```

2. تثبيت المكتبات:
```bash
npm install
```

3. تشغيل المشروع:
```bash
npm start
```

4. فتح المتصفح:
```
http://localhost:3000
```

## بيانات الدخول الافتراضية
- Username: `admin`
- Password: `admin123`

## الملفات الرئيسية
- `server.js` - خادم Node.js مع SQLite
- `index.html` - الواجهة الأمامية
- `package.json` - المكتبات والإعدادات
- `airport.db` - قاعدة البيانات

## الهيكل
```
airport-maintenance-system/
├── server.js           # خادم التطبيق
├── index.html          # الواجهة الأمامية
├── package.json        # المكتبات
├── airport.db          # قاعدة البيانات
├── README.md           # التوثيق
└── .gitignore          # ملفات مستثناة
```

## المساهمة
نرحب بأي مساهمات! يرجى:
1. فتح Issue لأي مشكلة
2. عمل Fork للمشروع
3. إنشاء Pull Request

## الترخيص
MIT License

## الدعم
للمساعدة أو الأسئلة، يرجى فتح Issue في المستودع.

## الإصدار
v2.0.0 (2026-02-17)
