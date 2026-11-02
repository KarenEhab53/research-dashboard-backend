import nodemailer from 'nodemailer';
import { env, isProd } from '../config/env.js';

let transporter;

function getTransporter() {
  if (!env.smtp.user || !env.smtp.pass) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: { user: env.smtp.user, pass: env.smtp.pass },
    });
  }
  return transporter;
}

const escapeHtml = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const layout = (title, body) => `
<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;background:#F1F5FB;padding:24px">
  <div style="max-width:480px;margin:auto;background:#fff;border-radius:12px;padding:28px;border:1px solid #E2E8F0">
    <h2 style="color:#0B1F4B;margin-top:0">${title}</h2>
    ${body}
    <hr style="border:none;border-top:1px solid #E2E8F0;margin:24px 0" />
    <p style="color:#64748B;font-size:12px;margin:0">معهد بحوث الإلكترونيات - المكتب الفني - قسم الحاسبات والنظم</p>
  </div>
</div>`;

async function send({ to, subject, html, text }) {
  const t = getTransporter();
  if (!t) {
    // No SMTP configured: in development print the mail so the flow can still be tested.
    if (isProd) console.warn(`[mailer] SMTP is not configured. Could not send "${subject}" to ${to}`);
    else console.warn(`[mailer] SMTP not configured. Mail to ${to}\n  ${subject}\n  ${text}`);
    return { skipped: true };
  }
  return t.sendMail({ from: env.smtp.from, to, subject, html, text });
}

export const sendOtpEmail = ({ to, name, otp }) =>
  send({
    to,
    subject: 'رمز التحقق لاستعادة كلمة المرور',
    text: `رمز التحقق الخاص بك: ${otp} (صالح لمدة ${env.otpExpiresMinutes} دقائق)`,
    html: layout(
      'استعادة كلمة المرور',
      `<p>مرحباً ${escapeHtml(name)}،</p>
       <p>رمز التحقق الخاص بك:</p>
       <p style="font-size:32px;letter-spacing:8px;font-weight:bold;color:#1E3A8A;text-align:center">${otp}</p>
       <p style="color:#64748B">الرمز صالح لمدة ${env.otpExpiresMinutes} دقائق. إذا لم تطلب ذلك تجاهل هذه الرسالة.</p>`
    ),
  });

export const sendWelcomeEmail = ({ to, name, tempPassword }) =>
  send({
    to,
    subject: 'تم إنشاء حسابك على نظام متابعة النشاط البحثي',
    text: `مرحباً ${name}، كلمة المرور المؤقتة: ${tempPassword} (سيُطلب منك تغييرها عند أول دخول)`,
    html: layout(
      'مرحباً بك',
      `<p>مرحباً ${escapeHtml(name)}،</p>
       <p>تم إنشاء حسابك. بيانات الدخول:</p>
       <p>البريد: <b>${escapeHtml(to)}</b><br/>كلمة المرور المؤقتة: <b dir="ltr">${escapeHtml(tempPassword)}</b></p>
       <p style="color:#64748B">سيُطلب منك تغيير كلمة المرور عند أول تسجيل دخول.</p>`
    ),
  });

export const sendPasswordResetByAdminEmail = ({ to, name, tempPassword }) =>
  send({
    to,
    subject: 'تمت إعادة تعيين كلمة المرور الخاصة بك',
    text: `مرحباً ${name}، كلمة المرور المؤقتة الجديدة: ${tempPassword}`,
    html: layout(
      'إعادة تعيين كلمة المرور',
      `<p>مرحباً ${escapeHtml(name)}،</p>
       <p>قام مسؤول النظام بإعادة تعيين كلمة المرور. كلمة المرور المؤقتة:</p>
       <p dir="ltr" style="font-size:20px;font-weight:bold;color:#1E3A8A;text-align:center">${escapeHtml(tempPassword)}</p>
       <p style="color:#64748B">سيُطلب منك تغييرها عند الدخول.</p>`
    ),
  });
