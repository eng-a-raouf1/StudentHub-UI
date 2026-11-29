# StudentHub — Academic Social Network Frontend

واجهة أمامية متكاملة وحديثة (**Zero-Build Modular Vanilla ES6 + Bootstrap 5.3**) لمنصة **StudentHub** — شبكة أكاديمية واجتماعية خاصة بطلاب الجامعات، مصممة بهوية أكاديمية رسمية (**الأزرق البترولي `#2e4e63` مع الذهبي الدافئ `#d49b2b` / `#eab64d`**) مضبوطة التباين في **Light Mode** و**Dark Mode**، مع سرعة تحميل عالية، حالات تحميل وتحقق (Validation & Loading) وحالات عدم وجود بيانات (Empty States)، وبنية **Service Layer** نظيفة جاهزة مباشرة للتسليم والربط مع فريق الباك إند.

---

## هيكل المشروع (Project Structure)

```text
StudentHub-UI/
├── index.html                        # نقطة الدخول المحسّنة للأداء (Preconnect + zero-FOUC theme init + defer scripts)
├── README.md
├── docs/
│   └── BACKEND_API_CONTRACT.md       # التوثيق الكامل للـ REST Endpoints و JSON Schemas و WebSocket لفريق الباك إند
└── assets/
    ├── css/
    │   ├── tokens.css                # متغيرات الهوية البصرية (Petrol Navy & Warm Gold + Dark/Light + Motion Curves)
    │   ├── animations.css            # الحركات والأنيميشن المحسّنة للـ GPU + Skeleton Shimmer وتقليل الحركة التلقائي
    │   └── styles.css                # تنسيقات الواجهات والمكونات والاستجابة لجميع الشاشات
    └── js/
        ├── config/
        │   └── env.js                # إعدادات البيئة (API_BASE_URL, WS_URL, USE_MOCK_API)
        ├── core/
        │   ├── i18n.js               # قاموس الترجمة الثنائي (عربي RTL / إنجليزي LTR)
        │   ├── http.js               # عميل HTTP موحد (Fetch + JWT Bearer Token + FormData Uploads + 401 Handler)
        │   ├── store.js              # إدارة الحالة المركزية للتطبيق (State Store)
        │   └── ui-utils.js           # دوال مساعدة (XSS/URL Sanitization, File Validation, Spinners, Empty States)
        ├── data/
        │   └── mockData.js           # بيانات تجريبية مطابقة لـ ERD (تعمل تلقائياً عند USE_MOCK_API = true)
        ├── services/                 # طبقة الربط المباشر مع الباك إند
        │   ├── authService.js        # تسجيل الدخول / التسجيل / التحقق من الكارنيه
        │   ├── feedService.js        # المنشورات / التفاعلات / التعليقات / القصص / البلاغات
        │   ├── groupsService.js      # الجروبات / مكتبة PDF / إدارة الأعضاء
        │   ├── profileService.js     # البروفايل / الصور / طلبات الصداقة
        │   ├── chatService.js        # الشات الفوري / الصوت / الفيديو / WebSocket
        │   └── adminService.js       # لوحة تحكم الأدمن (مراجعة الكارنيهات / البلاغات / الإعلانات)
        ├── modules/                  # مكونات العرض لكل شاشة
        │   ├── navbar.js
        │   ├── stories.js
        │   ├── feed.js
        │   ├── groups.js
        │   ├── profile.js
        │   ├── messenger.js
        │   ├── emojiPicker.js        # منتقي الإيموجي الشامل بنمط WhatsApp (تصنيفات + بحث + المستخدمة مؤخراً)
        │   ├── settings.js           # صفحة الإعدادات (المظهر واللغة + الحساب والكارنيه + الخصوصية والإشعارات)
        │   ├── authVerification.js
        │   └── admin.js
        └── main.js                   # منسق التشغيل وحماية المسارات (Bootstrapper, Router & Role Guards)
```

---

## تسليم المشروع لفريق الباك إند (Backend Integration)

1. راجع ملف العقد البرمجي الكامل: [`docs/BACKEND_API_CONTRACT.md`](docs/BACKEND_API_CONTRACT.md).
2. افتح [`assets/js/config/env.js`](assets/js/config/env.js) وعدّل الإعدادات:
   - غيّر `USE_MOCK_API: true` إلى `false`.
   - ضع رابط السيرفر في `API_BASE_URL` ورابط الـ WebSocket في `WS_URL`.
3. جميع طلبات الرفع (`FormData`) للصور والفيديو والـ PDF والفويس والكارنيه مجهزة تلقائياً في مجلد `assets/js/services/`.

---

## التشغيل والمعاينة محلياً
لا يتطلب أي أدوات Build (`npm` غير مطلوب):
```bash
npx serve .
# أو افتح index.html عبر أي خادم محلي (مثل Live Server / Node / Nginx)
```
