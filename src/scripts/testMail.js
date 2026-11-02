// Tests the SMTP settings in .env:  npm run test:mail -- someone@gmail.com
// Prints the exact reason when sending fails.
import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const to = process.argv[2] || env.smtp.user;

function explain(err) {
  const m = `${err.code || ''} ${err.responseCode || ''} ${err.message}`;
  if (/EAUTH|535|Invalid login|Username and Password not accepted/i.test(m))
    return 'Gmail رفض الدخول: لازم App Password (16 حرف) مش باسورد الحساب العادي، وتكتبيه من غير مسافات في SMTP_PASS. وتأكدي إن SMTP_USER هو نفس الإيميل اللي عملتي منه الـ App Password.';
  if (/ECONNECTION|ETIMEDOUT|ESOCKET|ENOTFOUND|ECONNREFUSED/i.test(m))
    return 'مفيش اتصال بسيرفر الإيميل: جرّبي SMTP_PORT=587 بدل 465، أو اتأكدي إن الشبكة/الـ antivirus/الـ firewall مش حاجب الاتصال.';
  return 'خطأ غير متوقع، ابعتيه لي كما هو.';
}

async function run() {
  if (!env.smtp.user || !env.smtp.pass) {
    console.log('SMTP_USER أو SMTP_PASS فاضيين في .env. من غيرهم السيرفر مش بيبعت أي إيميل، وبيطبع الرمز في الـ terminal بس.');
    process.exitCode = 1;
    return;
  }
  if (/\s/.test(env.smtp.pass)) console.log('تنبيه: SMTP_PASS فيه مسافات، امسحيها.');

  console.log(`Host: ${env.smtp.host}:${env.smtp.port}  User: ${env.smtp.user}  To: ${to}`);
  const t = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: { user: env.smtp.user, pass: env.smtp.pass },
  });

  await t.verify();
  console.log('1) تسجيل الدخول لسيرفر الإيميل: تمام');
  await t.sendMail({ from: env.smtp.from, to, subject: 'اختبار الإيميل', text: 'لو وصلتك الرسالة دي يبقى الإيميل شغال.' });
  console.log(`2) الرسالة اتبعتت إلى ${to}. شوفي الـ Inbox والـ Spam.`);
}

run().catch((err) => {
  console.error('فشل:', err.message);
  console.error('السبب المحتمل:', explain(err));
  process.exitCode = 1;
});
