// Single source of truth for the 14 sections of the performance-indicators form.
// Every researcher form, validation rule, admin view and Excel export is driven by this file.
//
// field.type: text | textarea | number | year | date | enum
// A section can have several categories (sub-tabs). Sections without sub-tabs use one category: "default".

const text = (key, label, o = {}) => ({ key, label, type: 'text', ...o });
const area = (key, label, o = {}) => ({ key, label, type: 'textarea', ...o });
const date = (key, label, o = {}) => ({ key, label, type: 'date', ...o });
const num = (key, label, o = {}) => ({ key, label, type: 'number', ...o });
const year = (key, label, o = {}) => ({ key, label, type: 'year', ...o });
const select = (key, label, options, o = {}) => ({ key, label, type: 'enum', options, ...o });

const CLASSIFICATION = ['ISI', 'Scopus', 'Not Scopus', 'Local', 'Others'];
const INTL_LOCAL = ['دولي', 'محلي'];
const PARTICIPATION = ['تنظيم', 'مشاركة'];
const MEMBER_ROLE = ['رئيس', 'نائب', 'عضو'];

const single = (fields) => [{ key: 'default', label: 'default', fields }];

export const SECTIONS = {
  publications: {
    label: 'النشر البحثي',
    categories: [
      {
        key: 'published',
        label: 'أبحاث تم الانتهاء من نشرها',
        fields: [
          text('title', 'عنوان البحث', { required: true }),
          text('authors', 'المؤلفون', { required: true }),
          text('journalOrConference', 'اسم المجلة / المؤتمر - الموقع الإلكتروني على النت'),
          text('volume', 'Volume'),
          text('issue', 'Issue'),
          text('pages', 'Pages'),
          text('jciQuartile', 'JCI QUARTILE'),
          select('classification', 'تصنيفها عالميا', CLASSIFICATION),
          date('publicationDate', 'تاريخ النشر'),
        ],
      },
      {
        key: 'accepted',
        label: 'أبحاث تم قبولها للنشر ولم تنشر',
        fields: [
          text('title', 'عنوان البحث', { required: true }),
          text('authors', 'المؤلفون', { required: true }),
          text('journalOrConference', 'اسم المجلة / المؤتمر - الموقع الإلكتروني على النت'),
          select('classification', 'تصنيفها عالميا', CLASSIFICATION),
          date('publicationDate', 'تاريخ النشر'),
        ],
      },
      {
        key: 'inProgress',
        label: 'أبحاث جاري العمل بها',
        fields: [
          text('title', 'عنوان البحث', { required: true }),
          text('authors', 'المؤلفون', { required: true }),
          text('journalOrConference', 'اسم المجلة / المؤتمر - الموقع الإلكتروني على النت'),
          select('classification', 'تصنيفها عالميا', CLASSIFICATION),
          date('publicationDate', 'تاريخ النشر'),
        ],
      },
    ],
  },

  'research-projects': {
    label: 'المشاريع البحثية',
    categories: [
      {
        key: 'projects',
        label: 'المشاريع البحثية',
        fields: [
          select('classification', 'تصنيف المشروع', ['دولي', 'محلي', 'داخلي', 'تبادل زيارات']),
          text('projectName', 'اسم المشروع باللغة العربية والانجليزية', { required: true }),
          text('principalInvestigator', 'الباحث الرئيس'),
          text('fundingBody', 'الجهة الممولة للمشروع'),
          date('startDate', 'تاريخ البداية'),
          date('endDate', 'تاريخ النهاية'),
          text('timeScope', 'النطاق الزمني'),
          select('memberRole', 'مشاركة العضو (رئيس، نائب، عضو)', MEMBER_ROLE),
          num('estimatedCost', 'التكلفة التقديرية'),
          text('initiative', 'المبادرة'),
        ],
      },
      {
        key: 'proposals',
        label: 'مشاريع جاري إعداد مقترح لها',
        fields: [
          text('projectName', 'اسم المشروع', { required: true }),
          date('expectedCompletionDate', 'التاريخ المتوقع الانتهاء من إعداده'),
          select('memberRole', 'مشاركة العضو (رئيس، نائب، عضو)', MEMBER_ROLE),
          select('projectType', 'نوع المشروع', ['داخلي', 'محلي', 'دولي']),
        ],
      },
    ],
  },

  authorship: {
    label: 'التأليف والترجمة',
    categories: single([
      text('title', 'عنوان الكتاب', { required: true }),
      text('authors', 'المؤلفون'),
      select('publishType', 'نوع النشر', ['محلي', 'دولي']),
      select('bookType', 'نوع الكتاب', ['كتاب', 'فصل']),
      text('volume', 'Volume'),
      text('issue', 'Issue'),
      text('pages', 'Pages'),
      date('publicationDate', 'تاريخ النشر'),
      text('publisherName', 'اسم دار النشر'),
      select('writingType', 'نوع الكتابة', ['تأليف', 'ترجمة']),
    ]),
  },

  supervision: {
    label: 'الإشراف العلمي',
    categories: single([
      text('studentName', 'اسم الطالب', { required: true }),
      text('thesisTitle', 'عنوان الرسالة', { required: true }),
      select('degree', 'الدرجة العلمية', ['ماجستير', 'دكتوراه']),
      select('registrationStatus', 'حالة التسجيل', ['مسجلة', 'ممنوحة']),
      date('registrationDate', 'تاريخ التسجيل'),
      date('endDate', 'تاريخ الانتهاء'),
      select('affiliation', 'الجهة التابع لها', ['داخل المعهد', 'خارج المعهد']),
      select('supervisionType', 'نوع الإشراف', ['دولي', 'داخلي فقط', 'خارجي فقط', 'داخلي وخارجي']),
      text('axis', 'المحور'),
    ]),
  },

  conferences: {
    label: 'المؤتمرات',
    categories: single([
      text('name', 'اسم المؤتمر', { required: true }),
      select('type', 'نوع المؤتمر', INTL_LOCAL),
      select('participationType', 'نوع المشاركة', PARTICIPATION),
      text('venue', 'جهة انعقاد المؤتمر'),
      text('country', 'الدولة'),
      date('startDate', 'تاريخ البداية'),
      date('endDate', 'تاريخ الانتهاء'),
    ]),
  },

  'training-courses': {
    label: 'الدورات التدريبية',
    categories: single([
      text('name', 'اسم الدورة', { required: true }),
      select('type', 'نوع الدورة', INTL_LOCAL),
      text('location', 'مكان الدورة'),
      date('courseDate', 'تاريخ الدورة'),
      area('notes', 'ملاحظات'),
    ]),
  },

  workshops: {
    label: 'ورش العمل',
    categories: single([
      text('name', 'اسم ورشة العمل', { required: true }),
      select('type', 'نوع ورشة العمل', INTL_LOCAL),
      select('participationType', 'نوع المشاركة', PARTICIPATION),
      date('startDate', 'تاريخ انعقاد الورشة'),
      date('endDate', 'تاريخ الانتهاء'),
      area('notes', 'ملاحظات'),
    ]),
  },

  patents: {
    label: 'براءات الاختراع',
    categories: [
      {
        key: 'patents',
        label: 'براءات الاختراعات',
        fields: [
          text('title', 'عنوان البراءة', { required: true }),
          select('patentType', 'نوع البراءة', ['مقدمة', 'ممنوحة']),
          text('participants', 'المشاركون'),
          year('year', 'سنة البراءة'),
          area('notes', 'ملاحظات'),
        ],
      },
      {
        key: 'industrialModels',
        label: 'عدد النماذج الصناعية الأولية',
        fields: [
          text('modelName', 'اسم النموذج', { required: true }),
          // The Excel template has an extra column here with no header; kept optional.
          text('modelType', 'نوع النموذج'),
          text('participants', 'المشاركون'),
          year('year', 'السنة'),
          area('notes', 'ملاحظات'),
        ],
      },
    ],
  },

  awards: {
    label: 'الجوائز العلمية',
    categories: single([
      text('name', 'اسم الجائزة', { required: true }),
      text('recipient', 'الحاصل على الجائزة'),
      select('type', 'نوع الجائزة', ['جوائز الدولة', 'جوائز الجهة (المعهد)', 'جوائز دولية', 'جوائز محلية']),
      year('year', 'السنة'),
      area('description', 'وصف الجائزة'),
      area('notes', 'ملاحظات'),
    ]),
  },

  citations: {
    label: 'الاقتباس من Scopus ومعامل هيرش',
    categories: single([
      text('paperTitle', 'اسم البحث', { required: true }),
      num('citationCount', 'عدد مرات الاقتباس'),
      num('hIndex', 'H-index'),
    ]),
  },

  lectures: {
    label: 'محاضرات',
    categories: single([
      text('name', 'اسم المحاضرة', { required: true }),
      select('type', 'نوع المحاضرة', INTL_LOCAL),
      select('participationType', 'نوع المشاركة', PARTICIPATION),
      date('startDate', 'تاريخ انعقاد المحاضرة'),
      date('endDate', 'تاريخ الانتهاء'),
      area('notes', 'ملاحظات'),
    ]),
  },

  'peer-review': {
    label: 'التحكيم العلمي',
    categories: single([
      text('journalName', 'اسم المجلة / الدورية', { required: true }),
      select('journalType', 'نوع المجلة', ['دولية', 'محلية']),
      num('reviewedCount', 'عدد الأبحاث المحكمة'),
      area('notes', 'ملاحظات'),
    ]),
  },

  committees: {
    label: 'المشاركة في اللجان والمكاتب',
    categories: single([
      text('name', 'اسم اللجنة', { required: true }),
      select('committeeType', 'نوع اللجنة', ['داخل المعهد', 'خارج المعهد', 'دائمة', 'مؤقتة']),
      select('role', 'طبيعة العمل', ['عضو', 'رئيس', 'أخرى']),
      date('assignmentDate', 'تاريخ التكليف'),
    ]),
  },

  'administrative-activities': {
    label: 'الأنشطة الإدارية القيادية الأخرى',
    categories: single([
      select(
        'activityType',
        'نوع النشاط',
        ['رئيس قسم / معمل', 'رئيس الأمانة العامة', 'رئيس المكتب الفني', 'أخرى'],
        { required: true }
      ),
      // The template header reads "تاريخ التكليف (دولية، داخل المعهد)": both a date and a scope.
      select('assignmentScope', 'نطاق التكليف', ['دولية', 'داخل المعهد']),
      date('assignmentDate', 'تاريخ التكليف'),
      text('duration', 'مدة التكليف'),
      date('endDate', 'تاريخ الانتهاء'),
      area('notes', 'ملاحظات'),
    ]),
  },
};

export const SECTION_KEYS = Object.keys(SECTIONS);

export function getSection(slug) {
  const s = Object.prototype.hasOwnProperty.call(SECTIONS, slug) ? SECTIONS[slug] : null;
  return s ? { slug, ...s } : null;
}

// Returns the category config. If key is omitted, only allowed when the section has one category.
export function resolveCategory(section, key) {
  if (!key) return section.categories.length === 1 ? section.categories[0] : null;
  return section.categories.find((c) => c.key === key) || null;
}

export function sectionsMeta() {
  return SECTION_KEYS.map((slug) => ({
    key: slug,
    label: SECTIONS[slug].label,
    categories: SECTIONS[slug].categories.map((c) => ({
      key: c.key,
      label: c.label,
      fields: c.fields.map(({ key, label, type, options, required }) => ({
        key,
        label,
        type,
        required: !!required,
        ...(options ? { options } : {}),
      })),
    })),
  }));
}
