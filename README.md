# Research Activity Tracker - Backend

Node.js + Express + MongoDB (Mongoose). معهد بحوث الإلكترونيات - المكتب الفني - قسم الحاسبات والنظم.

## التشغيل

```bash
npm install
cp .env.example .env      # عدّلي القيم (MONGODB_URI, JWT_SECRET, SMTP_*, ADMIN_*)
npm run seed:admin        # بيعمل أول حساب أدمن + الأقسام الـ9 (آمن لو اتشغّل تاني)
npm run dev               # http://localhost:5000/api
```

- **MongoDB**: لازم يكون شغال محليًا أو استخدمي رابط MongoDB Atlas في `MONGODB_URI`.
- **الإيميل (OTP)**: Gmail محتاج *App Password* (Google Account > Security > 2-Step Verification > App passwords). لو `SMTP_USER/SMTP_PASS` فاضيين وإنتي في وضع development، الرمز بيتطبع في الـ terminal بدل ما يتبعت.
- **JWT_SECRET**: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

## الأقسام (Departments)

9 أقسام/معامل بتتعمل تلقائيًا (عند تشغيل السيرفر أو `npm run seed:admin` أو `npm run seed:departments`):

`CSD` الحاسبات والنظم | `MIC` الإلكترونيات الدقيقة | `MWE` هندسة الموجات الميكروية | `PE` إلكترونيات الطاقة العالية | `INF` بحوث المعلوماتية | `MSE` الدوائر الشريطية | `PV` الخلايا الضوئية | `CLD` معمل الحوسبة السحابية | `NANO` معمل النانوتكنولوجي

- **كل باحث لازم يتبع قسم واحد**: `departmentId` مطلوب عند إنشاء الباحث (وقاعدة البيانات نفسها بترفض باحث من غير قسم).
- **كل سجل بيتسجّل بقسم الباحث تلقائيًا** (الباحث مش بيبعته ومش بيقدر يزوّره).
- لو الأدمن نقل باحث لقسم تاني، **كل سجلاته بتتنقل معاه** عشان التقارير تفضل صح.
- الأدمن يقدر يفلتر **كل حاجة بالقسم**: الإحصائيات، عرض القسم مجمّع بالباحث، قائمة الباحثين، وتصدير Excel.
- الأسماء العربية هي اللي اختارتيها، والقواعد القديمة بتتحدّث تلقائيًا عند تشغيل السيرفر. وتقدري تعدّليها من `src/config/departments.js` أو من الـ API (`PUT /api/admin/departments/:id`).

## الأدوار

| الدور | الصلاحية |
|---|---|
| `researcher` | يدخل/يعدّل/يحذف بياناته هو فقط في الأقسام الـ14 |
| `admin` | يشوف بيانات كل الباحثين بالشهر ومجمّعة بالباحث، يفلتر بالقسم، يصدّر Excel (كل الأقسام أو قسم معين)، ويدير الأقسام وحسابات الباحثين |

الأدمن هو الوحيد اللي بيعمل حسابات الباحثين (بكلمة مرور مؤقتة بتتبعت بالإيميل وبتترجع في الـ response مرة واحدة). الباحث بيتجبر يغيّرها عند أول دخول (`mustChangePassword`).

## الـ Endpoints

كل الردود: `{ success, message?, data?, meta? }` والأخطاء: `{ success:false, message, errors?:[{field,label,message}] }`.
التوثيق: `Authorization: Bearer <token>`.

### Auth
| Method | Path | Body |
|---|---|---|
| POST | `/api/auth/login` | `{ email, password }` -> `{ token, user }` |
| POST | `/api/auth/forgot-password` | `{ email }` (دايمًا 200) |
| POST | `/api/auth/verify-otp` | `{ email, otp }` -> `{ resetToken }` |
| POST | `/api/auth/reset-password` | `{ resetToken, newPassword, confirmPassword }` |
| GET | `/api/auth/me` | |
| POST | `/api/auth/change-password` | `{ currentPassword, newPassword, confirmPassword }` -> توكن جديد |

الـ flow: Login -> Forgot password -> إدخال الإيميل -> OTP (6 أرقام، صالح 10 دقايق، 5 محاولات، إعادة إرسال بعد ~55 ثانية) -> Reset password -> Login.
كلمة المرور: 8 حروف على الأقل، فيها حرف ورقم.

### الباحث (الأقسام الـ14)
`:section` واحد من: `publications`, `research-projects`, `authorship`, `supervision`, `conferences`, `training-courses`, `workshops`, `patents`, `awards`, `citations`, `lectures`, `peer-review`, `committees`, `administrative-activities`

| Method | Path | ملاحظات |
|---|---|---|
| GET | `/api/sections` | تعريف كل الأقسام: الحقول، الـ labels، خيارات الـ dropdown |
| GET | `/api/departments` | الأقسام الـ9 للـ dropdowns (أدمن: `?all=true` يضيف الموقوفة) |
| GET | `/api/records/summary?month&year` | كروت الصفحة الرئيسية + آخر التعديلات |
| GET | `/api/records/:section?category&month&year&search&page&limit` | جدول الباحث |
| POST | `/api/records/:section` | `{ category, month?, year?, data:{...} }` |
| GET | `/api/records/:section/:id` | |
| PUT | `/api/records/:section/:id` | `{ data:{...}, month?, year? }` |
| DELETE | `/api/records/:section/:id` | |

الأقسام اللي فيها تابات فرعية محتاجة `category`:
- `publications`: `published` / `accepted` / `inProgress`
- `research-projects`: `projects` / `proposals`
- `patents`: `patents` / `industrialModels`
- باقي الأقسام: مش محتاجة `category`.

`month`/`year` بيحدد الشهر اللي البيانات بتتحسب عليه (الافتراضي الشهر الحالي).

### الأدمن
| Method | Path | ملاحظات |
|---|---|---|
| GET | `/api/admin/overview?month&year&departmentId` | كروت الإحصائيات، سجلات كل قسم، آخر الإدخالات، مين لسه ما دخلش بيانات، وجدول مقارنة بين الأقسام (`departments[]`) |
| GET | `/api/admin/departments` | الأقسام + عدد الباحثين والسجلات |
| POST | `/api/admin/departments` | `{ name, nameAr?, code }` |
| PUT | `/api/admin/departments/:id` | `{ name?, nameAr?, isActive? }` (مينفعش توقفي قسم فيه باحثين نشطين) |
| GET | `/api/admin/sections/:section?month&year&category&departmentId&userId&search` | البيانات مجمّعة بالباحث (`groups[]`) + `usersWithDataCount` |
| GET | `/api/admin/sections/:section/export?month&year&category&departmentId&userId` | ملف `.xlsx` للقسم (section) ده بس، وفيه عمود "القسم" |
| GET | `/api/admin/researchers?search&status=active\|inactive&departmentId&page&limit` | |
| POST | `/api/admin/researchers` | `{ name, email, departmentId, jobTitle? }` |
| GET/PUT | `/api/admin/researchers/:id` | PUT: `departmentId` جديد = نقل الباحث وسجلاته |
| PATCH | `/api/admin/researchers/:id/status` | `{ isActive }` |
| POST | `/api/admin/researchers/:id/reset-password` | بيرجّع كلمة مرور مؤقتة |

خيارات التصدير في الواجهة:
- **الشهر الحالي**: ابعتي `month` و`year`
- **كل البيانات**: من غير `month`/`year`
- **باحث محدد**: ابعتي `userId`
- **قسم (Department) معين**: ابعتي `departmentId` (ومعاه `month`/`year` لو عايزة شهر معين)

(لاحظي: `:section` هنا هو الجدول زي publications، و`departmentId` هو القسم الإداري. تقدري تدمجيهم: النشر البحثي لقسم الحاسبات في أكتوبر.)

## هيكل الداتا

- `User`: name, email, role, jobTitle, isActive, mustChangePassword, ...
- `Record` (collection واحد لكل الأقسام): `user`, `section`, `category`, `month`, `year`, `data`.
  شكل `data` والـ validation لكل قسم متعرّفين في `src/config/sections.js`. **لو عايزة تضيفي/تعدلي عمود في أي جدول، عدّليه في الملف ده بس**: الـ validation والـ Excel والـ `/api/sections` بيتغيروا معاه.
- `PasswordReset`: بيتمسح تلقائيًا بعد انتهاء صلاحيته.

## ملاحظات على الجداول

- عمود "المشاركة بدون عنوان" في جدول النماذج الصناعية اتسمّى `modelType` (اختياري). غيّري الاسم في `sections.js` لو عايزة.
- في "الأنشطة الإدارية" عنوان العمود "تاريخ التكليف (دولية، داخل المعهد)" اتقسم لحقلين: `assignmentScope` (دولية/داخل المعهد) و`assignmentDate` (التاريخ).
- عمود "عضو (رئيس، نائب، عضو)" في المشاريع كان مقطوع في الصورة، فاتسمّى `memberRole` زي جدول المقترحات.

## الأمان

- ملفات Excel بتتنضّف من الـ **formula injection**: أي نص باحث يبدأ بـ `= + - @` بيتحط قبله `'` عشان Excel مينفّذوش كمعادلة.
- حد أقصى للطلبات على كل الـ API (1000 طلب كل 15 دقيقة للـ IP)، وحدود أشد على صفحات الدخول والـ OTP.
- كل معرّفات `departmentId`/`userId` بتتفحص قبل الاستخدام، وقسم مش موجود بيرجّع 404/400.
- مفيش باحث يقدر يشوف أو يعدّل سجلات باحث تاني، حتى لو في نفس القسم.

bcrypt (12 rounds)، JWT، helmet، CORS بقائمة origins، rate-limit على صفحات الـ auth، تعقيم NoSQL injection، الـ OTP متخزّن hash مش نص، الـ responses بتاعة forgot-password متكشفش الإيميلات المسجلة، وإيقاف حساب بيبطّل توكنه فورًا.
