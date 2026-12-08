// Departments / labs of the Electronics Research Institute.
// `code` is the stable key used for seeding; `nameAr` is the Arabic display name.
// `legacyNameAr` = the old default name, so existing databases get renamed automatically
// (only if the admin didn't already edit the name by hand).
export const DEPARTMENTS = [
  { code: 'CSD', name: 'Computers and Systems Department', nameAr: 'قسم الحاسبات والنظم', order: 1, legacyNameAr: 'قسم الحاسبات والنظم' },
  { code: 'MIC', name: 'Microelectronics Department', nameAr: 'قسم الإلكترونيات الدقيقة', order: 2, legacyNameAr: 'قسم الإلكترونيات الدقيقة' },
  { code: 'MWE', name: 'Microwave Engineering Department', nameAr: 'قسم هندسة الموجات الميكروية', order: 3, legacyNameAr: 'قسم هندسة الميكروويف' },
  { code: 'PE', name: 'High Power Electronics Department', nameAr: 'قسم إلكترونيات الطاقة العالية', order: 4, legacyNameAr: 'قسم إلكترونيات القوى' },
  { code: 'INF', name: 'Informatics Research Department', nameAr: 'قسم بحوث المعلوماتية', order: 5, legacyNameAr: 'قسم المعلوماتية' },
  { code: 'MSE', name: 'Strip Circuits Department', nameAr: 'قسم الدوائر الشريطية', order: 6, legacyNameAr: 'قسم هندسة الميكروستريب' },
  { code: 'PV', name: 'Photovoltaic Cells Department', nameAr: 'قسم الخلايا الضوئية', order: 7, legacyNameAr: 'قسم الخلايا الكهروضوئية' },
  { code: 'CLD', name: 'Cloud Computing Lab', nameAr: 'معمل الحوسبة السحابية', order: 8 },
  { code: 'NANO', name: 'Nanotechnology Lab', nameAr: 'معمل النانوتكنولوجي', order: 9, legacyNameAr: 'معمل تكنولوجيا النانو' },
];
