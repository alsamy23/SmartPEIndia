import nodemailer from "nodemailer";
import dotenv from "dotenv";
import { redactFreeTextPII, sanitizePageUrl, sanitizeTelemetryDetails } from "../utils/privacyRedaction.js";

const EMAIL_FORMAT_REGEX = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

export function isValidEmailAddress(email: unknown): email is string {
  if (typeof email !== "string") return false;
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 254) return false;
  if (/[\r\n]/.test(trimmed)) return false;
  return EMAIL_FORMAT_REGEX.test(trimmed);
}

export function sanitizeEmailSubject(value: string): string {
  return String(value || "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim()
    .slice(0, 240);
}

export function escapeHtml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function isSafeHttpsUrl(rawUrl: unknown): boolean {
  if (typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  if (/[\u0000-\u001F\u007F\s]/.test(trimmed)) return false;
  if (trimmed.startsWith("//")) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function sanitizeHttpsUrl(rawUrl: unknown, fallback = "https://smartpeindia.app"): string {
  if (!isSafeHttpsUrl(rawUrl)) return fallback;
  return String(rawUrl).trim();
}

export function reloadEmailEnv() {
  try {
    dotenv.config({ override: true });
  } catch (e) {
    // Ignore reload error
  }
}

export function parseSender(fromEmailString?: string): { name: string; email: string } {
  const fallbackEmail = "admin@smartpeindia.app";
  const fallbackName = "SmartPE India";
  if (!fromEmailString || !fromEmailString.trim()) {
    return { name: fallbackName, email: fallbackEmail };
  }
  const str = fromEmailString.trim().replace(/^["']|["']$/g, "");
  const match = str.match(/^(.*?)\s*<([^>]+)>$/);
  if (match) {
    const name = match[1].trim() || fallbackName;
    const email = match[2].trim();
    return { name, email };
  }
  if (str.includes("@")) {
    return { name: fallbackName, email: str };
  }
  return { name: fallbackName, email: fallbackEmail };
}

// Verified Brevo sender for SmartPE India is admin@smartpeindia.app.
// noreply@smartpeindia.app is not verified in Brevo, so swap it out even
// if an old FROM_EMAIL env value still points there.
export function resolveFromEmail(): string {
  const raw = (process.env.FROM_EMAIL || "").trim();
  if (!raw) return "SmartPE India <admin@smartpeindia.app>";
  return raw.replace(/noreply@smartpeindia\.app/gi, "admin@smartpeindia.app");
}

export interface EmailSenderConfig {
  configured: boolean;
  provider: "smtp" | "gmail" | "resend" | "brevo" | "unconfigured";
  fromEmail: string;
}

export interface BrevoStatusResponse {
  configured: boolean;
  connected: boolean;
  apiKeyFound: boolean;
  account?: {
    email?: string;
    firstName?: string;
    lastName?: string;
    companyName?: string;
    credits?: number;
    planType?: string;
  };
  senders?: Array<{ id: number; name: string; email: string; active: boolean }>;
  fromEmail: string;
  senderVerified: boolean;
  error?: string;
}

export function getEmailConfig(): EmailSenderConfig {
  reloadEmailEnv();

  // Brevo takes priority if BREVO_API_KEY is present or explicitly chosen
  if (process.env.BREVO_API_KEY || process.env.EMAIL_PROVIDER === "brevo") {
    return {
      configured: Boolean(process.env.BREVO_API_KEY),
      provider: "brevo",
      fromEmail: resolveFromEmail()
    };
  }

  if (process.env.RESEND_API_KEY) {
    return {
      configured: true,
      provider: "resend",
      fromEmail: resolveFromEmail()
    };
  }

  if (process.env.GMAIL_USER && (process.env.GMAIL_APP_PASSWORD || process.env.GMAIL_PASS)) {
    return {
      configured: true,
      provider: "gmail",
      fromEmail: `SmartPE India <${process.env.GMAIL_USER}>`
    };
  }

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    return {
      configured: true,
      provider: "smtp",
      fromEmail: process.env.FROM_EMAIL || `SmartPE India <${process.env.SMTP_USER}>`
    };
  }

  return {
    configured: false,
    provider: "unconfigured",
    fromEmail: resolveFromEmail()
  };
}

export async function checkBrevoStatus(): Promise<BrevoStatusResponse> {
  reloadEmailEnv();
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const fromEmail = resolveFromEmail();
  const sender = parseSender(fromEmail);

  if (!apiKey) {
    return {
      configured: false,
      connected: false,
      apiKeyFound: false,
      fromEmail,
      senderVerified: false,
      error: "BREVO_API_KEY is not defined in your environment (.env file)."
    };
  }

  try {
    // 1. Fetch account info
    const accRes = await fetch("https://api.brevo.com/v3/account", {
      method: "GET",
      headers: {
        "api-key": apiKey,
        "accept": "application/json"
      }
    });

    if (!accRes.ok) {
      const errBody: any = await accRes.json().catch(() => null);
      const errMsg = errBody?.message || errBody?.code || `HTTP ${accRes.status} ${accRes.statusText}`;
      const isIpRestricted = errMsg.toLowerCase().includes("ip address") || errMsg.toLowerCase().includes("authorised_ips");
      if (accRes.status === 403 && /permission_denied|not authorized for resource/i.test(errMsg)) {
        // Restricted transactional-email-only key: recognised by Brevo,
        // just cannot read account/senders. Sending is the real proof.
        return {
          configured: true,
          connected: true,
          apiKeyFound: true,
          fromEmail,
          senderVerified: sender.email.toLowerCase() === "admin@smartpeindia.app",
          error: "Restricted Brevo key (transactional email only) recognised. Use Send Test to confirm delivery."
        };
      }
      const friendlyError = isIpRestricted
        ? "Brevo API key active, but IP authorization is required: Please authorize this server IP in Brevo Dashboard > Security > Authorized IPs (https://app.brevo.com/security/authorised_ips)."
        : `Brevo authentication failed (${accRes.status}): ${errMsg}. Verify your BREVO_API_KEY in .env.`;
      
      return {
        configured: true,
        connected: false,
        apiKeyFound: true,
        fromEmail,
        senderVerified: false,
        error: friendlyError
      };
    }

    const accData: any = await accRes.json();

    // 2. Fetch verified senders
    let sendersList: Array<{ id: number; name: string; email: string; active: boolean }> = [];
    let senderVerified = false;

    try {
      const sendersRes = await fetch("https://api.brevo.com/v3/senders", {
        headers: {
          "api-key": apiKey,
          "accept": "application/json"
        }
      });
      if (sendersRes.ok) {
        const sendersData: any = await sendersRes.json();
        if (Array.isArray(sendersData.senders)) {
          sendersList = sendersData.senders.map((s: any) => ({
            id: s.id,
            name: s.name,
            email: s.email,
            active: s.active
          }));
          senderVerified = sendersList.some(
            s => s.email.toLowerCase() === sender.email.toLowerCase() && s.active
          );
        }
      }
    } catch (sErr) {
      console.warn("Failed to check Brevo senders list:", sErr);
    }

    // If account email matches the sender email, it is automatically authorized by Brevo
    if (!senderVerified && accData.email && accData.email.toLowerCase() === sender.email.toLowerCase()) {
      senderVerified = true;
    }

    const plan = Array.isArray(accData.plan) ? accData.plan[0] : null;

    return {
      configured: true,
      connected: true,
      apiKeyFound: true,
      account: {
        email: accData.email,
        firstName: accData.firstName,
        lastName: accData.lastName,
        companyName: accData.companyName,
        credits: plan?.credits,
        planType: plan?.type || "free"
      },
      senders: sendersList,
      fromEmail,
      senderVerified
    };
  } catch (err: any) {
    return {
      configured: true,
      connected: false,
      apiKeyFound: true,
      fromEmail,
      senderVerified: false,
      error: `Network error connecting to Brevo: ${err.message}`
    };
  }
}

export function createTransporter() {
  const config = getEmailConfig();

  if (config.provider === "gmail") {
    return nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD || process.env.GMAIL_PASS
      }
    });
  }

  if (config.provider === "smtp") {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }

  return null;
}

export function buildCorporateWelcomeEmail(recipientName: string, schoolName?: string): { subject: string; html: string; text: string } {
  const safeName = recipientName && recipientName.trim() ? recipientName.trim() : "Physical Education Educator";
  const safeSchool = schoolName && schoolName.trim() ? schoolName.trim() : "your school";
  const subject = sanitizeEmailSubject(`Welcome to SmartPE India, ${safeName} — Your 1-Year Free Founding Educator Pass is Active! 🏆`);
  const htmlSubject = escapeHtml(subject);
  const htmlName = escapeHtml(safeName);
  const htmlSchool = escapeHtml(safeSchool);

  const html = `
<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>${htmlSubject}</title>
  <!--[if mso]>
  <style>
    table {border-collapse:collapse;border-spacing:0;margin:0;}
    div, td {padding:0;}
    div {margin:0 !important;}
  </style>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #f1f5f9;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      color: #1e293b;
      -webkit-font-smoothing: antialiased;
    }
    table { border-collapse: separate; }
    a { color: #0D2B52; text-decoration: none; }
    .wrapper { width: 100%; table-layout: fixed; background-color: #f1f5f9; padding: 24px 0 36px 0; }
    .main { background-color: #ffffff; margin: 0 auto; max-width: 620px; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.08), 0 8px 10px -6px rgba(15, 23, 42, 0.04); border: 1px solid #e2e8f0; }
    .header { background: linear-gradient(135deg, #0D2B52 0%, #153e75 50%, #0a203d 100%); padding: 40px 32px 32px 32px; text-align: center; color: #ffffff; }
    .badge { display: inline-block; background-color: #D4A017; color: #0D2B52; font-weight: 800; font-size: 11px; text-transform: uppercase; padding: 5px 16px; border-radius: 9999px; letter-spacing: 1px; margin-bottom: 16px; box-shadow: 0 2px 8px rgba(212, 160, 23, 0.4); }
    .brand-title { font-size: 28px; font-weight: 900; margin: 0 0 6px 0; letter-spacing: -0.5px; text-transform: uppercase; color: #ffffff; }
    .brand-slogan { font-size: 13px; font-weight: 700; color: #D4A017; text-transform: uppercase; letter-spacing: 2px; margin: 0 0 10px 0; }
    .brand-subtitle { font-size: 14px; opacity: 0.92; margin: 0; color: #e2e8f0; line-height: 1.4; }
    .content { padding: 36px 32px; line-height: 1.7; font-size: 15px; color: #334155; }
    .greeting { font-size: 18px; font-weight: 800; color: #0D2B52; margin: 0 0 16px 0; }
    .intro-p { font-size: 15px; line-height: 1.65; color: #334155; margin: 0 0 20px 0; }
    .hero-banner { background-color: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #D4A017; border-radius: 12px; padding: 18px 20px; margin: 24px 0 28px 0; }
    .hero-banner-title { font-size: 15px; font-weight: 800; color: #0D2B52; margin: 0 0 6px 0; }
    .hero-banner-desc { font-size: 13px; color: #475569; margin: 0; line-height: 1.5; }
    .section-heading { font-size: 16px; font-weight: 800; color: #0D2B52; text-transform: uppercase; letter-spacing: 0.5px; margin: 28px 0 16px 0; padding-bottom: 8px; border-bottom: 2px solid #f1f5f9; }
    .benefit-card { margin-bottom: 12px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 16px; }
    .benefit-icon-td { width: 36px; vertical-align: top; padding-top: 2px; }
    .benefit-content-td { vertical-align: top; padding-left: 12px; }
    .benefit-name { font-size: 14px; font-weight: 800; color: #0D2B52; margin: 0 0 3px 0; }
    .benefit-desc { font-size: 13px; color: #64748b; margin: 0; line-height: 1.5; }
    .cta-container { text-align: center; margin: 36px 0 28px 0; }
    .cta-btn { background-color: #0D2B52; color: #ffffff !important; text-decoration: none; padding: 16px 36px; font-size: 15px; font-weight: 800; border-radius: 10px; display: inline-block; letter-spacing: 0.5px; box-shadow: 0 4px 14px rgba(13, 43, 82, 0.35); text-transform: uppercase; }
    .checklist-box { background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 18px 20px; margin: 28px 0; }
    .checklist-title { font-size: 14px; font-weight: 800; color: #166534; margin: 0 0 10px 0; }
    .checklist-item { font-size: 13px; color: #15803d; margin: 6px 0; line-height: 1.5; }
    .founder-card { margin-top: 32px; padding-top: 24px; border-top: 1px solid #e2e8f0; }
    .founder-name { font-size: 15px; font-weight: 800; color: #0D2B52; margin: 0; }
    .founder-title { font-size: 13px; color: #64748b; margin: 2px 0 0 0; }
    .footer { background-color: #091D38; padding: 32px 24px; text-align: center; font-size: 12px; color: #94a3b8; line-height: 1.6; }
    .footer a { color: #D4A017; text-decoration: none; font-weight: 600; }
    .footer-links { margin: 12px 0 16px 0; }
    .footer-links a { margin: 0 8px; }
  </style>
</head>
<body>
  <div class="wrapper">
    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
      <tr>
        <td align="center">
          <div class="main">
            <!-- Header Banner -->
            <div class="header">
              <div style="background-color:#ffffff;border-radius:14px;padding:18px 16px 10px 16px;margin:0 auto 16px auto;max-width:300px;">
                <img src="https://smartpeindia.app/logo.png" alt="SMART PE INDIA — Plan Smarter. Teach Better." width="240" style="display:block;margin:0 auto;width:240px;max-width:100%;height:auto;border:0;">
              </div>
              <div class="badge">1-Year Free Founding Pass Active</div>
              <h1 class="brand-title" style="font-size:22px;">Welcome to SmartPE India</h1>
              <p class="brand-subtitle">Your Digital PE Department for Physical Education Teachers, Coaches &amp; Sports Departments</p>
            </div>

            <!-- Main Content Area -->
            <div class="content">
              <!-- Personalized Greeting -->
              <p class="greeting">Dear ${htmlName},</p>
              
              <p class="intro-p">
                Welcome to <strong>SmartPE India</strong>! We are delighted to partner with you and <strong>${htmlSchool}</strong> in modernizing physical education across India.
              </p>

              <!-- Highlight Pass Activation Card -->
              <div class="hero-banner">
                <div class="hero-banner-title">🌟 Your 1-Year Free Founding Educator Pass is Activated!</div>
                <p class="hero-banner-desc">
                  You have unlocked full educator access for 1 full year — free, no card, no payment and no auto-charge. All tools below are included.
                </p>
              </div>

              <!-- Key Benefits Section -->
              <div class="section-heading">⚡ Key Benefits of Your SmartPE India Portal:</div>

              <!-- Benefit 1: AI Lesson Planner -->
              <div class="benefit-card">
                <table width="100%" border="0" cellspacing="0" cellpadding="0">
                  <tr>
                    <td class="benefit-icon-td">
                      <div style="background-color: #eff6ff; color: #0D2B52; width: 32px; height: 32px; border-radius: 8px; text-align: center; line-height: 32px; font-size: 16px;">⚡</div>
                    </td>
                    <td class="benefit-content-td">
                      <div class="benefit-name">AI PE Lesson Planner & Drill Generator</div>
                      <p class="benefit-desc">Generate structured 40-minute lesson plans aligned with CBSE, ICSE & State boards in under 60 seconds with age-appropriate warm-ups and safety protocols.</p>
                    </td>
                  </tr>
                </table>
              </div>

              <!-- Benefit 2: Khelo India Fitness Battery -->
              <div class="benefit-card">
                <table width="100%" border="0" cellspacing="0" cellpadding="0">
                  <tr>
                    <td class="benefit-icon-td">
                      <div style="background-color: #fefce8; color: #854d0e; width: 32px; height: 32px; border-radius: 8px; text-align: center; line-height: 32px; font-size: 16px;">🏆</div>
                    </td>
                    <td class="benefit-content-td">
                      <div class="benefit-name">Khelo India &amp; SAI–Aligned Assessment Battery</div>
                      <p class="benefit-desc">Record fitness tests, calculate instant age- and gender-graded percentile scores, track BMI ratings, and print student health report cards with 1 click.</p>
                    </td>
                  </tr>
                </table>
              </div>

              <!-- Benefit 3: Theory & Exam Paper Maker -->
              <div class="benefit-card">
                <table width="100%" border="0" cellspacing="0" cellpadding="0">
                  <tr>
                    <td class="benefit-icon-td">
                      <div style="background-color: #f0fdf4; color: #166534; width: 32px; height: 32px; border-radius: 8px; text-align: center; line-height: 32px; font-size: 16px;">📝</div>
                    </td>
                    <td class="benefit-content-td">
                      <div class="benefit-name">CBSE Theory Master & Exam Question Paper Maker</div>
                      <p class="benefit-desc">Generate complete board-pattern PE question papers for Classes 9–12 with comprehensive answer keys, marking schemes, and blueprint alignment.</p>
                    </td>
                  </tr>
                </table>
              </div>

              <!-- Benefit 4: Principal & Department Dashboard -->
              <div class="benefit-card">
                <table width="100%" border="0" cellspacing="0" cellpadding="0">
                  <tr>
                    <td class="benefit-icon-td">
                      <div style="background-color: #faf5ff; color: #6b21a8; width: 32px; height: 32px; border-radius: 8px; text-align: center; line-height: 32px; font-size: 16px;">📊</div>
                    </td>
                    <td class="benefit-content-td">
                      <div class="benefit-name">Principal & Management Inspection Dashboard</div>
                      <p class="benefit-desc">Generate executive summary reports, school-wide physical literacy metrics, and teacher workload schedules to demonstrate program excellence.</p>
                    </td>
                  </tr>
                </table>
              </div>

              <!-- Benefit 5: Class 12 Board Practical Examiner -->
              <div class="benefit-card">
                <table width="100%" border="0" cellspacing="0" cellpadding="0">
                  <tr>
                    <td class="benefit-icon-td">
                      <div style="background-color: #fff7ed; color: #9a3412; width: 32px; height: 32px; border-radius: 8px; text-align: center; line-height: 32px; font-size: 16px;">🎓</div>
                    </td>
                    <td class="benefit-content-td">
                      <div class="benefit-name">Class 12 Board Practical Examiner</div>
                      <p class="benefit-desc">External examiner mode: scan the printed 30-student name list, enter Fitness 6 / Yoga 7 / Game 7 / Record 5 marks, and ask 5 rotating viva questions per student — no repeat in the batch. Save, print and share the award list.</p>
                    </td>
                  </tr>
                </table>
              </div>

              <!-- Benefit 6: Fitness Reports & Parent QR -->
              <div class="benefit-card">
                <table width="100%" border="0" cellspacing="0" cellpadding="0">
                  <tr>
                    <td class="benefit-icon-td">
                      <div style="background-color: #ecfeff; color: #155e75; width: 32px; height: 32px; border-radius: 8px; text-align: center; line-height: 32px; font-size: 16px;">📈</div>
                    </td>
                    <td class="benefit-content-td">
                      <div class="benefit-name">Fitness Reports &amp; Parent QR Report</div>
                      <p class="benefit-desc">Baseline-to-progress reports for every class, plus a secure QR slip for the diary or report card so each parent sees only their own child's real progress.</p>
                    </td>
                  </tr>
                </table>
              </div>

              <!-- Benefit 7: Tournament Fixtures & Live Score -->
              <div class="benefit-card">
                <table width="100%" border="0" cellspacing="0" cellpadding="0">
                  <tr>
                    <td class="benefit-icon-td">
                      <div style="background-color: #fdf2f8; color: #9d174d; width: 32px; height: 32px; border-radius: 8px; text-align: center; line-height: 32px; font-size: 16px;">🏅</div>
                    </td>
                    <td class="benefit-content-td">
                      <div class="benefit-name">Tournament Fixtures &amp; Live Score</div>
                      <p class="benefit-desc">Make fixtures for any game in seconds, enter live scores, and share one link — the points table updates automatically for parents and spectators, no login needed.</p>
                    </td>
                  </tr>
                </table>
              </div>

              <!-- Benefit 8: Coaching Academy & ASA -->
              <div class="benefit-card">
                <table width="100%" border="0" cellspacing="0" cellpadding="0">
                  <tr>
                    <td class="benefit-icon-td">
                      <div style="background-color: #f7fee7; color: #3f6212; width: 32px; height: 32px; border-radius: 8px; text-align: center; line-height: 32px; font-size: 16px;">🤸</div>
                    </td>
                    <td class="benefit-content-td">
                      <div class="benefit-name">Coaching Academy &amp; After-School Activities</div>
                      <p class="benefit-desc">For small coaches and school ASA: paste names, tap attendance, monthly 6-skill rating, stage report for parents, and a public academy profile with QR.</p>
                    </td>
                  </tr>
                </table>
              </div>

              <!-- Quick Start Steps -->
              <div class="checklist-box">
                <div class="checklist-title">🚀 3 Quick Steps to Get Started:</div>
                <div class="checklist-item"><strong>1.</strong> Click the button below to launch your digital PE portal.</div>
                <div class="checklist-item"><strong>2.</strong> Generate your first AI Lesson Plan or calculate a student's Khelo India test score.</div>
                <div class="checklist-item"><strong>3.</strong> Bookmark <a href="https://smartpeindia.app" style="color: #15803d; font-weight: bold;">smartpeindia.app</a> on your phone or laptop for daily PE class planning.</div>
              </div>

              <!-- Primary CTA -->
              <div class="cta-container">
                <a href="https://smartpeindia.app" class="cta-btn">Launch Your PE Portal Now →</a>
              </div>

              <!-- Founder Signature Note -->
              <div class="founder-card">
                <p style="margin: 0 0 6px 0; font-size: 14px; color: #475569;">
                  <strong>Need assistance or custom school onboarding?</strong>
                </p>
                <p style="margin: 0 0 16px 0; font-size: 13px; color: #64748b;">
                  Feel free to reply directly to this email or reach out to us at <a href="mailto:contact@smartpeindia.app" style="color: #0D2B52; font-weight: bold;">contact@smartpeindia.app</a>. We are dedicated to supporting every Physical Education teacher across India.
                </p>
                <p class="founder-name">L Samy</p>
                <p class="founder-title">Founder and CEO, SmartPE India • PE Teacher, 15+ years</p>
              </div>
            </div>

            <!-- Footer -->
            <div class="footer">
              <p style="margin: 0 0 6px 0; font-weight: 800; color: #ffffff; font-size: 14px;">SmartPE India — Your Digital PE Department</p>
              <p style="margin: 0 0 10px 0; color: #94a3b8;">
                SmartPE India is a Physical Education platform for schools. Not a payment, recharge or wallet app.
              </p>
              <div class="footer-links">
                <a href="https://smartpeindia.app/">Portal Home</a> •
                <a href="https://smartpeindia.app/cbse-pe-lesson-planner">Lesson Planner</a> •
                <a href="https://smartpeindia.app/khelo-india-fitness-test-calculator">Khelo India</a> •
                <a href="https://smartpeindia.app/privacy">Privacy Policy</a> •
                <a href="mailto:contact@smartpeindia.app">Contact Support</a>
              </div>
              <p style="margin: 0; font-size: 11px; color: #64748b;">
                © 2026 SmartPE India. All rights reserved. You are receiving this because your account was registered on smartpeindia.app.
              </p>
            </div>
          </div>
        </td>
      </tr>
    </table>
  </div>
</body>
</html>
  `;

  const text = `
Dear ${safeName},

Welcome to SmartPE India! Your 1-Year Free Founding Educator Pass has been activated for ${safeSchool}.

🌟 Key Highlights of Your SmartPE India Portal:
1. ⚡ AI PE Lesson Planner & Drill Generator — Generate CBSE/ICSE/State aligned lesson plans in under 60 seconds with diagrams and safety cues.
2. 🏆 Khelo India & SAI–Aligned Assessment Battery — Instant age- and gender-graded fitness scores, BMI percentiles, and printable student health report cards.
3. 📝 CBSE Theory Master & Exam Question Paper Maker — Board-pattern PE question papers with ready-to-use answer keys for Classes 9–12.
4. 📊 Principal & Department Oversight Dashboard — Organized physical literacy metrics and workload schedules.

5. 🎓 Class 12 Board Practical Examiner — Scan 30 names, enter 30-mark components, 5 rotating viva questions per student, print/share award list.
6. 📈 Fitness Reports & Parent QR — Baseline-to-progress reports and secure parent QR slips.
7. 🏅 Tournament Fixtures & Live Score — Fixtures in seconds, live scores and automatic points table on one shareable link.
8. 🤸 Coaching Academy & ASA — Attendance, monthly 6-skill rating, parent stage report and academy profile QR.

Your Founding Educator Pass is FREE for 1 full year — no card, no payment, no auto-charge.

Launch your PE portal anytime at: https://smartpeindia.app/

Need help or custom school onboarding? Contact L Samy, Founder and CEO, directly at contact@smartpeindia.app.

Best regards,
L Samy
Founder and CEO, SmartPE India • PE Teacher, 15+ years (https://smartpeindia.app/)
SmartPE India is a Physical Education platform for schools. Not a payment, recharge or wallet app.
  `;

  return { subject, html, text };
}

// =========================================================================
// PART 2 OF NURTURE SEQUENCE: DAY 2-3 (AI PE Lesson Planner)
// =========================================================================
export function buildLessonPlannerNurtureEmail(recipientName: string, schoolName?: string): { subject: string; html: string; text: string } {
  const safeName = recipientName && recipientName.trim() ? recipientName.trim() : "Physical Education Educator";
  const safeSchool = schoolName && schoolName.trim() ? schoolName.trim() : "your school";
  const subject = sanitizeEmailSubject(`⚡ Save 3+ hours this week with AI Lesson Planning, ${safeName}`);
  const htmlSubject = escapeHtml(subject);
  const htmlName = escapeHtml(safeName);
  const htmlSchool = escapeHtml(safeSchool);

  const html = `
<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${htmlSubject}</title>
  <style>
    body { margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1e293b; }
    .wrapper { width: 100%; table-layout: fixed; background-color: #f1f5f9; padding: 24px 0 36px 0; }
    .main { background-color: #ffffff; margin: 0 auto; max-width: 620px; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.08); border: 1px solid #e2e8f0; }
    .header { background: linear-gradient(135deg, #0D2B52 0%, #1e3a8a 100%); padding: 36px 32px; text-align: center; color: #ffffff; }
    .badge { display: inline-block; background-color: #38bdf8; color: #0f172a; font-weight: 800; font-size: 11px; text-transform: uppercase; padding: 4px 14px; border-radius: 9999px; letter-spacing: 1px; margin-bottom: 12px; }
    .content { padding: 32px 28px; line-height: 1.7; font-size: 15px; color: #334155; }
    .highlight-card { background: #f8fafc; border: 1px solid #cbd5e1; border-left: 4px solid #0284c7; border-radius: 10px; padding: 18px 20px; margin: 20px 0; }
    .step-item { display: flex; margin-bottom: 14px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; }
    .step-num { width: 28px; height: 28px; background: #0D2B52; color: #ffffff; font-weight: 900; font-size: 13px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-right: 14px; flex-shrink: 0; }
    .cta-btn { background-color: #0D2B52; color: #ffffff !important; text-decoration: none; padding: 15px 32px; font-size: 15px; font-weight: 800; border-radius: 10px; display: inline-block; text-transform: uppercase; box-shadow: 0 4px 12px rgba(13,43,82,0.3); }
    .footer { background-color: #091D38; padding: 24px; text-align: center; font-size: 12px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="wrapper">
    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
      <tr>
        <td align="center">
          <div class="main">
            <div class="header">
              <div class="badge">Nurture Series • Part 2</div>
              <h1 style="font-size: 26px; font-weight: 900; margin: 0 0 6px 0; text-transform: uppercase; color: #ffffff;">AI PE Lesson Planning</h1>
              <p style="font-size: 14px; color: #cbd5e1; margin: 0;">Create 40-minute curriculum-aligned lesson plans in under 60 seconds</p>
            </div>

            <div class="content">
              <p style="font-size: 18px; font-weight: 800; color: #0D2B52; margin-top: 0;">Dear ${htmlName},</p>
              
              <p>
                As a Physical Education teacher at <strong>${htmlSchool}</strong>, writing manual lesson plans and drill progressions can take hours every weekend.
              </p>

              <div class="highlight-card">
                <h3 style="margin: 0 0 6px 0; color: #0D2B52; font-size: 16px;">⏱️ The 60-Second Lesson Plan Workflow:</h3>
                <p style="margin: 0; font-size: 14px; color: #475569;">
                  Select your grade, choose a sport (e.g. Football, Basketball, Athletics, Kho-Kho), and generate a structured 40-minute period breakdown with warm-ups, progressions, and safety cues.
                </p>
              </div>

              <h4 style="color: #0D2B52; text-transform: uppercase; font-size: 14px; letter-spacing: 0.5px; margin: 24px 0 12px 0;">What is included in every AI Lesson Plan:</h4>
              
              <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin-bottom: 24px;">
                <p style="margin: 6px 0; font-size: 14px;">✅ <strong>8-Minute Dynamic Warm-Up:</strong> Cardiovascular activation & dynamic joint mobility drills.</p>
                <p style="margin: 6px 0; font-size: 14px;">✅ <strong>12-Minute Skill Breakdown:</strong> Step-by-step coaching cues with fault corrections.</p>
                <p style="margin: 6px 0; font-size: 14px;">✅ <strong>15-Minute Lead-Up Game:</strong> Engaging modified play keeping all students active.</p>
                <p style="margin: 6px 0; font-size: 14px;">✅ <strong>5-Minute Cool-Down & Reflection:</strong> Static stretches & key learning questions.</p>
                <p style="margin: 6px 0; font-size: 14px;">✅ <strong>CBSE / ICSE / NEP 2020 Matrix:</strong> Board-aligned learning outcomes and safety guidelines.</p>
              </div>

              <div style="text-align: center; margin: 32px 0;">
                <a href="https://smartpeindia.app/cbse-pe-lesson-planner" class="cta-btn">Generate Your First Lesson Plan Now →</a>
              </div>

              <p style="font-size: 13px; color: #64748b; text-align: center; margin-bottom: 0;">
                💡 <em>Tip: You can export your generated lesson plan as a PDF or copy it directly into your school diary.</em>
              </p>

              <div style="margin-top: 28px; padding-top: 20px; border-top: 1px solid #e2e8f0;">
                <p style="margin: 0; font-size: 14px; font-weight: 800; color: #0D2B52;">L Samy</p>
                <p style="margin: 2px 0 0 0; font-size: 12px; color: #64748b;">Founder and CEO, SmartPE India • PE Teacher, 15+ years</p>
              </div>
            </div>

            <div class="footer">
              <p style="margin: 0 0 8px 0; font-weight: 700; color: #ffffff;">SmartPE India — Your Digital PE Department</p>
              <p style="margin: 0; font-size: 11px; color: #94a3b8;">
                SmartPE India is a Physical Education platform for schools. Not a payment, recharge or wallet app.
              </p>
            </div>
          </div>
        </td>
      </tr>
    </table>
  </div>
</body>
</html>
  `;

  const text = `
Dear ${safeName},

Save 3+ hours this week with SmartPE India's AI PE Lesson Planner!

As a Physical Education teacher at ${safeSchool}, writing manual lesson plans takes valuable time. With SmartPE India, you can draft complete 40-minute CBSE/ICSE aligned lesson plans in under 60 seconds.

Every plan includes:
- 8-Min Dynamic Warm-up
- 12-Min Skill Progression & Coaching Cues
- 15-Min Lead-up Small Sided Game
- 5-Min Cool-Down & Reflection
- CBSE/NEP 2020 Learning Outcomes

Try it now at: https://smartpeindia.app/cbse-pe-lesson-planner

Best regards,
L Samy
Founder, SmartPE India
  `;

  return { subject, html, text };
}

// =========================================================================
// PART 3 OF NURTURE SEQUENCE: DAY 5-7 (Khelo India & Fitness Tests)
// =========================================================================
export function buildFitnessTestsNurtureEmail(recipientName: string, schoolName?: string): { subject: string; html: string; text: string } {
  const safeName = recipientName && recipientName.trim() ? recipientName.trim() : "Physical Education Educator";
  const safeSchool = schoolName && schoolName.trim() ? schoolName.trim() : "your school";
  const subject = sanitizeEmailSubject(`🏆 Calculate SAI Fitness Percentiles & Print Student Health Cards, ${safeName}`);
  const htmlSubject = escapeHtml(subject);
  const htmlName = escapeHtml(safeName);
  const htmlSchool = escapeHtml(safeSchool);

  const html = `
<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${htmlSubject}</title>
  <style>
    body { margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1e293b; }
    .wrapper { width: 100%; table-layout: fixed; background-color: #f1f5f9; padding: 24px 0 36px 0; }
    .main { background-color: #ffffff; margin: 0 auto; max-width: 620px; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.08); border: 1px solid #e2e8f0; }
    .header { background: linear-gradient(135deg, #0D2B52 0%, #065f46 100%); padding: 36px 32px; text-align: center; color: #ffffff; }
    .badge { display: inline-block; background-color: #34d399; color: #064e3b; font-weight: 800; font-size: 11px; text-transform: uppercase; padding: 4px 14px; border-radius: 9999px; letter-spacing: 1px; margin-bottom: 12px; }
    .content { padding: 32px 28px; line-height: 1.7; font-size: 15px; color: #334155; }
    .highlight-card { background: #f0fdf4; border: 1px solid #bbf7d0; border-left: 4px solid #16a34a; border-radius: 10px; padding: 18px 20px; margin: 20px 0; }
    .cta-btn { background-color: #16a34a; color: #ffffff !important; text-decoration: none; padding: 15px 32px; font-size: 15px; font-weight: 800; border-radius: 10px; display: inline-block; text-transform: uppercase; box-shadow: 0 4px 12px rgba(22,163,74,0.3); }
    .footer { background-color: #091D38; padding: 24px; text-align: center; font-size: 12px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="wrapper">
    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
      <tr>
        <td align="center">
          <div class="main">
            <div class="header">
              <div class="badge">Nurture Series • Part 3</div>
              <h1 style="font-size: 26px; font-weight: 900; margin: 0 0 6px 0; text-transform: uppercase; color: #ffffff;">Khelo India & Fitness Tests</h1>
              <p style="font-size: 14px; color: #a7f3d0; margin: 0;">SAI–Aligned Assessment Battery & Instant Report Cards</p>
            </div>

            <div class="content">
              <p style="font-size: 18px; font-weight: 800; color: #0D2B52; margin-top: 0;">Dear ${htmlName},</p>
              
              <p>
                Fitness assessments are the backbone of a structured Physical Education department at <strong>${htmlSchool}</strong>.
              </p>

              <div class="highlight-card">
                <h3 style="margin: 0 0 6px 0; color: #166534; font-size: 16px;">🏆 Khelo India &amp; SAI–Aligned Fitness Battery Pre-Loaded:</h3>
                <p style="margin: 0; font-size: 14px; color: #15803d;">
                  Never spend hours manually matching raw scores to reference tables. Enter your student's test results, and SmartPE India computes age- and gender-graded percentile ranks instantly!
                </p>
              </div>

              <h4 style="color: #0D2B52; text-transform: uppercase; font-size: 14px; letter-spacing: 0.5px; margin: 24px 0 12px 0;">All 8 Battery Protocols Built-in:</h4>
              
              <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin-bottom: 24px;">
                <p style="margin: 6px 0; font-size: 14px;">🔹 <strong>Body Composition:</strong> Height, Weight & BMI calculation with age-graded rating bands.</p>
                <p style="margin: 6px 0; font-size: 14px;">🔹 <strong>Balance & Coordination:</strong> Flamingo Balance Test & Plate Tapping Test.</p>
                <p style="margin: 6px 0; font-size: 14px;">🔹 <strong>Speed & Endurance:</strong> 50m Standing Start Sprint & 600m Run/Walk.</p>
                <p style="margin: 6px 0; font-size: 14px;">🔹 <strong>Flexibility & Strength:</strong> Sit & Reach, Partial Curl-ups & Push-ups / Modified Push-ups.</p>
              </div>

              <div style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; padding: 16px; margin-bottom: 24px;">
                <h4 style="margin: 0 0 6px 0; color: #1e40af; font-size: 14px;">🖨️ Structured Student Health &amp; Development Cards</h4>
                <p style="margin: 0; font-size: 13px; color: #1e3a8a;">
                  Print Student Health &amp; Fitness Report Cards for Parent-Teacher Meetings (PTMs) and annual department documentation with a single click.
                </p>
              </div>

              <div style="text-align: center; margin: 32px 0;">
                <a href="https://smartpeindia.app/khelo-india-fitness-test-calculator" class="cta-btn">Explore Fitness Tests & Scores →</a>
              </div>

              <div style="margin-top: 28px; padding-top: 20px; border-top: 1px solid #e2e8f0;">
                <p style="margin: 0; font-size: 14px; font-weight: 800; color: #0D2B52;">L Samy</p>
                <p style="margin: 2px 0 0 0; font-size: 12px; color: #64748b;">Founder and CEO, SmartPE India • PE Teacher, 15+ years</p>
              </div>
            </div>

            <div class="footer">
              <p style="margin: 0 0 8px 0; font-weight: 700; color: #ffffff;">SmartPE India — Your Digital PE Department</p>
              <p style="margin: 0; font-size: 11px; color: #94a3b8;">
                SmartPE India is a Physical Education platform for schools. Not a payment, recharge or wallet app.
              </p>
            </div>
          </div>
        </td>
      </tr>
    </table>
  </div>
</body>
</html>
  `;

  const text = `
Dear ${safeName},

Calculate instant SAI-aligned Fitness Percentiles & Print Student Health Cards for ${safeSchool}!

SmartPE India has Khelo India & SAI-aligned battery protocols pre-loaded:
- BMI & Body Composition
- 50m Sprint & 600m Run/Walk
- Sit & Reach Flexibility
- Flamingo Balance & Plate Tapping
- Partial Curl-Ups & Push-Ups

Generate structured Student Health Cards with 1 click:
https://smartpeindia.app/khelo-india-fitness-test-calculator

Best regards,
L Samy
Founder, SmartPE India
  `;

  return { subject, html, text };
}

export function getNurtureEmailTemplate(
  step: 1 | 2 | 3,
  recipientName: string,
  schoolName?: string
): { subject: string; html: string; text: string; stepName: string; triggerDay: string } {
  if (step === 2) {
    const data = buildLessonPlannerNurtureEmail(recipientName, schoolName);
    return { ...data, stepName: "AI PE Lesson Planner (Save 3h/week)", triggerDay: "Day 2" };
  }
  if (step === 3) {
    const data = buildFitnessTestsNurtureEmail(recipientName, schoolName);
    return { ...data, stepName: "Khelo India & Fitness Tests (SAI Percentiles)", triggerDay: "Day 5" };
  }
  const data = buildCorporateWelcomeEmail(recipientName, schoolName);
  return { ...data, stepName: "Welcome & 1-Year Founding Pass", triggerDay: "Day 0" };
}

export function buildCorporateFeatureEmail(featureTitle: string, featureDescription: string, actionUrl?: string): { subject: string; html: string; text: string } {
  const safeTitle = String(featureTitle || "").trim();
  const safeDescription = String(featureDescription || "").trim();
  const subject = sanitizeEmailSubject(`New on SmartPE India: ${safeTitle} 🚀`);
  const url = sanitizeHttpsUrl(actionUrl);
  const htmlSubject = escapeHtml(subject);
  const htmlTitle = escapeHtml(safeTitle);
  const htmlDescription = escapeHtml(safeDescription);
  const htmlUrl = escapeHtml(url);

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${htmlSubject}</title>
  <style>
    body { margin: 0; padding: 0; background-color: #f4f6f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1e293b; }
    .container { max-width: 600px; margin: 20px auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; }
    .header { background: #0D2B52; padding: 28px 24px; text-align: center; color: #ffffff; }
    .content { padding: 32px 28px; line-height: 1.65; font-size: 15px; color: #334155; }
    .btn-primary { background-color: #0D2B52; color: #ffffff !important; text-decoration: none; padding: 14px 32px; font-size: 15px; font-weight: 700; border-radius: 10px; display: inline-block; }
    .footer { background-color: #091D38; padding: 20px; text-align: center; font-size: 12px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <img src="https://smartpeindia.app/logo.png" alt="SmartPE India Logo" width="50" height="50">
      <h2 style="margin: 10px 0 0 0; color: #ffffff;">New Feature Announcement</h2>
    </div>
    <div class="content">
      <h2 style="color: #0D2B52; margin-top: 0;">${htmlTitle}</h2>
      <p style="font-size: 15px; color: #334155; line-height: 1.7;">${htmlDescription}</p>
      
      <div style="text-align: center; margin: 32px 0;">
        <a href="${htmlUrl}" class="btn-primary">Try Feature on Portal →</a>
      </div>

      <p style="font-size: 14px; color: #64748b; margin-top: 24px; border-top: 1px solid #e2e8f0; padding-top: 16px;">
        Warm regards,<br>
        <strong>SmartPE India Team</strong><br>
        <a href="https://smartpeindia.app/" style="color: #0D2B52;">smartpeindia.app</a>
      </p>
    </div>
    <div class="footer">
      <p style="margin: 0;">SmartPE India • Your Digital PE Department for CBSE Schools in India</p>
    </div>
  </div>
</body>
</html>
  `;

  return { subject, html, text: `${safeTitle}\n\n${safeDescription}\n\nAccess it at: ${url}` };
}

export function buildTeacherInviteEmail(
  recipientName: string,
  schoolName: string,
  inviterName: string,
  role: string
): { subject: string; html: string; text: string } {
  const safeName = recipientName?.trim() || "Physical Education Educator";
  const safeSchool = schoolName?.trim() || "SmartPE India Partner School";
  const safeInviter = inviterName?.trim() || "School Administrator";
  const safeRole = role?.trim() || "teacher";
  const subject = sanitizeEmailSubject(`You're invited to join ${safeSchool} on SmartPE India`);
  const htmlSubject = escapeHtml(subject);
  const htmlName = escapeHtml(safeName);
  const htmlSchool = escapeHtml(safeSchool);
  const htmlInviter = escapeHtml(safeInviter);
  const htmlRole = escapeHtml(safeRole.toUpperCase());

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${htmlSubject}</title>
  <style>
    body { margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1e293b; }
    .container { max-width: 600px; margin: 24px auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; }
    .header { background: #0D2B52; padding: 28px 24px; text-align: center; color: #ffffff; }
    .content { padding: 32px 28px; line-height: 1.65; font-size: 15px; color: #334155; }
    .btn-primary { background-color: #0D2B52; color: #ffffff !important; text-decoration: none; padding: 14px 32px; font-size: 14px; font-weight: 800; border-radius: 10px; display: inline-block; text-transform: uppercase; }
    .footer { background-color: #091D38; padding: 20px; text-align: center; font-size: 12px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2 style="margin: 0; color: #ffffff; text-transform: uppercase;">SmartPE India</h2>
      <p style="margin: 6px 0 0 0; color: #D4A017; font-size: 12px; font-weight: 700;">School Workspace Invitation</p>
    </div>
    <div class="content">
      <p style="font-size: 17px; font-weight: 800; color: #0D2B52; margin-top: 0;">Dear ${htmlName},</p>
      <p>
        <strong>${htmlInviter}</strong> has added you to the <strong>${htmlSchool}</strong> PE department workspace on <strong>SmartPE India</strong> with the role: <strong>${htmlRole}</strong>.
      </p>
      <p>
        Sign in using this exact email address (via Google Sign-In or email registration) to automatically link with your school's student directory, fitness assessments, and lesson plans.
      </p>
      <div style="text-align: center; margin: 28px 0;">
        <a href="https://smartpeindia.app/" class="btn-primary">Open SmartPE India Portal →</a>
      </div>
      <p style="font-size: 13px; color: #64748b;">
        Need assistance? Reply or contact <a href="mailto:contact@smartpeindia.app" style="color: #0D2B52; font-weight: bold;">contact@smartpeindia.app</a>.
      </p>
    </div>
    <div class="footer">
      SmartPE India • Your Digital PE Department for CBSE Schools (<a href="https://smartpeindia.app/privacy" style="color: #D4A017;">Privacy Policy</a>)
    </div>
  </div>
</body>
</html>`;

  const text = `Dear ${safeName},\n\n${safeInviter} has added you to ${safeSchool} on SmartPE India (${safeRole}).\nSign in using this email address at https://smartpeindia.app/ to access your school workspace.\n\nSupport: contact@smartpeindia.app`;
  return { subject, html, text };
}

export function buildBillingInvoiceRequestEmail(params: {
  planName: string;
  billingCycle: string;
  schoolName: string;
  phone: string;
  contactEmail?: string;
}): { subject: string; html: string; text: string } {
  const safePlan = String(params.planName || "").trim();
  const safeCycle = String(params.billingCycle || "annual").trim();
  const safeSchool = String(params.schoolName || "").trim();
  const safePhone = String(params.phone || "").trim();
  const safeContactEmail = String(params.contactEmail || "Not provided").trim();
  const subject = sanitizeEmailSubject(`[SmartPE Billing] ${safePlan} Request — ${safeSchool}`);
  const submittedAt = new Date().toISOString();
  const html = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>${escapeHtml(subject)}</title></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f8fafc; padding: 24px; color: #0f172a;">
  <div style="max-width: 560px; margin: 0 auto; background: #ffffff; border: 2px solid #0f172a; border-radius: 16px; overflow: hidden;">
    <div style="background: #0D2B52; color: #ffffff; padding: 20px 24px;">
      <h2 style="margin: 0; font-size: 18px; text-transform: uppercase;">New Plan / PO Invoice Request</h2>
    </div>
    <div style="padding: 24px; font-size: 14px; line-height: 1.6;">
      <p><strong>Plan Selected:</strong> ${escapeHtml(safePlan)}</p>
      <p><strong>Billing Cycle:</strong> ${escapeHtml(safeCycle)}</p>
      <p><strong>School / Organization:</strong> ${escapeHtml(safeSchool)}</p>
      <p><strong>Phone / WhatsApp:</strong> ${escapeHtml(safePhone)}</p>
      <p><strong>User Email:</strong> ${escapeHtml(safeContactEmail)}</p>
      <p><strong>Submitted At:</strong> ${escapeHtml(submittedAt)}</p>
    </div>
  </div>
</body>
</html>`;
  const text = `New Plan / PO Invoice Request\nPlan: ${safePlan}\nCycle: ${safeCycle}\nSchool: ${safeSchool}\nPhone: ${safePhone}\nEmail: ${safeContactEmail}`;
  return { subject, html, text };
}

export async function dispatchEmail(toEmail: string, subject: string, html: string, text: string): Promise<{ success: boolean; message: string; provider: string }> {
  const config = getEmailConfig();
  const replyToEmail = process.env.ADMIN_ALERT_EMAIL || "contact@smartpeindia.app";
  const cleanSubject = sanitizeEmailSubject(subject);

  // If Resend API key is available via HTTP API
  if (config.provider === "resend" && process.env.RESEND_API_KEY) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`
        },
        body: JSON.stringify({
          from: config.fromEmail,
          to: [toEmail],
          reply_to: replyToEmail,
          subject: cleanSubject,
          html,
          text
        })
      });
      await res.json().catch(() => null);
      if (res.ok) {
        return { success: true, message: "Email dispatched via Resend", provider: "resend" };
      }
      console.warn(`[Resend] Dispatch warning (${res.status})`);
    } catch (e: any) {
      console.warn("[Resend] Dispatch warning:", e.message);
    }
  }

  // If Brevo API key is available via HTTP API
  if ((config.provider === "brevo" || process.env.BREVO_API_KEY) && process.env.BREVO_API_KEY) {
    const sender = parseSender(config.fromEmail);
    try {
      const res = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "accept": "application/json",
          "api-key": process.env.BREVO_API_KEY.trim()
        },
        body: JSON.stringify({
          sender: { 
            name: sender.name, 
            email: sender.email 
          },
          to: [{ email: toEmail.trim() }],
          replyTo: {
            name: "SmartPE India Support",
            email: replyToEmail
          },
          subject: cleanSubject,
          htmlContent: html,
          textContent: text
        })
      });

      const data: any = await res.json().catch(() => null);

      if (res.ok) {
        console.log(`[Brevo] Email delivered via Brevo API. Message ID: ${data?.messageId || "OK"}`);
        return { 
          success: true, 
          message: `Email dispatched via Brevo API (Message ID: ${data?.messageId || "OK"})`, 
          provider: "brevo" 
        };
      } else {
        const errorDetail = data?.message || data?.code || `HTTP ${res.status} ${res.statusText}`;
        const isIpRestricted = typeof errorDetail === 'string' && (
          errorDetail.toLowerCase().includes("unrecognised ip") || 
          errorDetail.toLowerCase().includes("authorised_ips") ||
          errorDetail.toLowerCase().includes("unauthorised_ip")
        );

        if (isIpRestricted) {
          console.warn("[Brevo] Notice: Cloud IP authorization is required on your Brevo account (https://app.brevo.com/security/authorised_ips).");
        } else {
          console.warn(`[Brevo] Dispatch warning (${res.status}): ${errorDetail}`);
        }
      }
    } catch (e: any) {
      console.warn("[Brevo] Network dispatch warning:", e.message);
    }
  }

  // If SMTP / Gmail transporter is configured
  const transporter = createTransporter();
  if (transporter) {
    try {
      await transporter.sendMail({
        from: config.fromEmail,
        replyTo: replyToEmail,
        to: toEmail,
        subject: cleanSubject,
        html,
        text
      });
      return { success: true, message: `Email delivered via ${config.provider}`, provider: config.provider };
    } catch (smtpErr: any) {
      console.warn("SMTP delivery warning:", smtpErr.message);
    }
  }

  // Do not silently fake success when no live mail provider succeeded
  console.warn("[SmartPE Email Dispatcher] Email delivery not configured or active provider unavailable.");
  return {
    success: false,
    message: "Email could not be delivered because no live email provider is active or authorized. Configure BREVO_API_KEY, RESEND_API_KEY, or SMTP credentials.",
    provider: "unconfigured"
  };
}

export interface IncidentEmailData {
  incidentId: string;
  category: string;
  title: string;
  message: string;
  module?: string;
  userContext?: {
    email?: string;
    role?: string;
    isGuest?: boolean;
    pageUrl?: string;
    userAgent?: string;
  };
  details?: any;
  userContact?: string;
  senderName?: string;
  userNote?: string;
  timestamp: string;
}

export function buildAdminIncidentAlertEmail(data: IncidentEmailData): { subject: string; html: string; text: string } {
  const safeTitle = redactFreeTextPII(data.title || "Unknown Error Occurred").slice(0, 140);
  const safeCategory = redactFreeTextPII(data.category || "SYSTEM_INCIDENT").slice(0, 60);
  const safeModule = redactFreeTextPII(data.module || "General Application").slice(0, 80);
  const safeMessage = redactFreeTextPII(data.message || "No error details available").slice(0, 500);
  const safeUserNote = data.userNote ? redactFreeTextPII(data.userNote).slice(0, 500) : "";
  const safeSenderName = data.senderName ? String(data.senderName).replace(/[\r\n\t]+/g, " ").trim().slice(0, 100) : "";
  const safeReplyContact = data.userContact ? String(data.userContact).replace(/[\r\n\t]+/g, " ").trim().slice(0, 160) : "";
  const safeReporter = data.userContext?.isGuest === false
    ? `Authenticated ${data.userContext?.role || "User"}`
    : "Guest Visitor";
  const safeUrl = sanitizePageUrl(data.userContext?.pageUrl) || "https://smartpeindia.app";
  const sanitizedDetailsObj = data.details ? sanitizeTelemetryDetails(data.details) : undefined;
  const safeDetails = sanitizedDetailsObj
    ? (typeof sanitizedDetailsObj === "object" ? JSON.stringify(sanitizedDetailsObj, null, 2) : String(sanitizedDetailsObj))
    : "None recorded";

  const aiPromptSnippet = `In SmartPE India, an event occurred:
- Module: ${safeModule}
- Category: ${safeCategory}
- Summary: ${safeTitle}
- Message: ${safeMessage}
- Page Route: ${safeUrl}
- Technical Context:
${safeDetails.slice(0, 400)}

Please inspect the code in SmartPE India if a fix is needed.`;

  const subject = `[SmartPE Alert] ${safeCategory}: ${safeTitle}`;

  const htmlTitle = escapeHtml(safeTitle);
  const htmlCategory = escapeHtml(safeCategory);
  const htmlModule = escapeHtml(safeModule);
  const htmlMessage = escapeHtml(safeMessage);
  const htmlReporter = escapeHtml(safeReporter);
  const htmlUrl = escapeHtml(safeUrl);
  const htmlDetails = escapeHtml(safeDetails);
  const htmlNote = escapeHtml(safeUserNote);
  const htmlSenderName = escapeHtml(safeSenderName);
  const htmlReplyContact = escapeHtml(safeReplyContact);
  const htmlPromptSnippet = escapeHtml(aiPromptSnippet);
  const htmlIncidentId = escapeHtml(String(data.incidentId || ""));
  const htmlTimestamp = escapeHtml(String(data.timestamp || ""));

  const contactDigits = safeReplyContact.replace(/[^0-9]/g, "");
  const normalizedReplyWaPhone = contactDigits.length === 10 ? `91${contactDigits}` : (contactDigits.length >= 11 && contactDigits.length <= 15 ? contactDigits : "");
  const replyWaUrl = normalizedReplyWaPhone
    ? `https://api.whatsapp.com/send?phone=${normalizedReplyWaPhone}&text=${encodeURIComponent("Hello from SmartPE India Support! Thank you for reaching out.")}`
    : "";

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(subject)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0f172a; margin: 0; padding: 24px; color: #1e293b; }
    .card { background-color: #ffffff; max-width: 650px; margin: 0 auto; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.3); border: 1px solid #334155; }
    .header { background: linear-gradient(135deg, #0D2B52 0%, #1e3a8a 100%); color: #ffffff; padding: 28px 24px; text-align: left; }
    .badge { display: inline-block; background-color: rgba(255,255,255,0.2); color: #ffffff; padding: 4px 10px; border-radius: 9999px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 8px; }
    .content { padding: 28px 24px; }
    .meta-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    .meta-table td { padding: 8px 12px; font-size: 13px; border-bottom: 1px solid #f1f5f9; }
    .meta-table td.label { font-weight: 700; color: #64748b; width: 30%; background-color: #f8fafc; }
    .meta-table td.val { font-weight: 600; color: #0f172a; }
    .code-box { background-color: #0f172a; color: #f87171; padding: 14px 16px; border-radius: 8px; font-family: monospace; font-size: 12px; white-space: pre-wrap; word-break: break-all; margin: 16px 0; max-height: 250px; overflow-y: auto; }
    .prompt-box { background-color: #f0fdf4; border: 1px solid #86efac; border-left: 4px solid #16a34a; padding: 16px; border-radius: 8px; margin: 20px 0; font-size: 13px; color: #14532d; }
    .prompt-pre { background-color: #ffffff; border: 1px solid #bbf7d0; padding: 12px; border-radius: 6px; font-family: monospace; font-size: 11px; color: #166534; white-space: pre-wrap; margin-top: 8px; }
    .cta-btn { display: inline-block; background-color: #0f172a; color: #ffffff !important; padding: 12px 24px; border-radius: 8px; font-weight: 700; font-size: 13px; text-decoration: none; text-transform: uppercase; letter-spacing: 0.05em; margin-top: 12px; }
    .wa-btn { display: inline-block; background-color: #16a34a; color: #ffffff !important; padding: 10px 20px; border-radius: 8px; font-weight: 700; font-size: 12px; text-decoration: none; text-transform: uppercase; margin-top: 10px; }
    .footer { background-color: #f8fafc; padding: 16px 24px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; text-align: center; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">SmartPE Notification • Private Admin Dispatch</div>
      <h1 style="margin: 0; font-size: 22px; font-weight: 900; line-height: 1.2;">${htmlTitle}</h1>
      <p style="margin: 6px 0 0 0; font-size: 13px; opacity: 0.9;">Module: <strong>${htmlModule}</strong> • ID: <code>${htmlIncidentId}</code></p>
    </div>

    <div class="content">
      <table class="meta-table">
        <tr>
          <td class="label">Category</td>
          <td class="val"><span style="background: #fee2e2; color: #991b1b; padding: 2px 8px; border-radius: 4px; font-weight: 800;">${htmlCategory}</span></td>
        </tr>
        <tr>
          <td class="label">Module / Feature</td>
          <td class="val"><strong>${htmlModule}</strong></td>
        </tr>
        <tr>
          <td class="label">Session Type</td>
          <td class="val">${htmlReporter}</td>
        </tr>
        ${htmlSenderName ? `<tr><td class="label">Sender Name</td><td class="val">${htmlSenderName}</td></tr>` : ''}
        ${htmlReplyContact ? `<tr><td class="label">Reply Contact</td><td class="val">${htmlReplyContact}</td></tr>` : ''}
        ${htmlNote ? `<tr><td class="label">Message</td><td class="val" style="color: #0f172a; font-weight: 700;">"${htmlNote}"</td></tr>` : ''}
        <tr>
          <td class="label">Page / Route</td>
          <td class="val"><a href="${htmlUrl}" style="color: #2563eb; text-decoration: none;">${htmlUrl}</a></td>
        </tr>
        <tr>
          <td class="label">Timestamp</td>
          <td class="val">${htmlTimestamp}</td>
        </tr>
      </table>

      ${replyWaUrl ? `<div style="margin-bottom: 16px;"><a href="${escapeHtml(replyWaUrl)}" class="wa-btn">Reply on WhatsApp →</a></div>` : ''}

      <h3 style="font-size: 14px; text-transform: uppercase; color: #0f172a; margin: 20px 0 6px 0;">Details:</h3>
      <div class="code-box">${htmlMessage}</div>

      ${sanitizedDetailsObj ? `
        <h3 style="font-size: 14px; text-transform: uppercase; color: #0f172a; margin: 16px 0 6px 0;">Sanitized Context:</h3>
        <div class="code-box" style="color: #94a3b8;">${htmlDetails}</div>
      ` : ''}

      <div class="prompt-box">
        <strong>Admin AI Prompt:</strong>
        <div class="prompt-pre">${htmlPromptSnippet}</div>
      </div>

      <div style="text-align: center; margin-top: 24px;">
        <a href="https://smartpeindia.app/#logs" class="cta-btn">Open Admin Logs →</a>
      </div>
    </div>

    <div class="footer">
      SmartPE India Private Admin Notification
    </div>
  </div>
</body>
</html>
  `;

  const text = `
[SMARTPE NOTIFICATION] ${safeCategory}: ${safeTitle}
ID: ${data.incidentId}
Module: ${safeModule}
Timestamp: ${data.timestamp}
Session: ${safeReporter}
${safeSenderName ? `Sender: ${safeSenderName}\n` : ''}${safeReplyContact ? `Reply Contact: ${safeReplyContact}\n` : ''}Route: ${safeUrl}

Message:
${safeMessage}

Sanitized Context:
${safeDetails}

Admin AI Prompt:
${aiPromptSnippet}
  `;

  return { subject, html, text };
}


export function buildNewYear2027Email(recipientName: string, unsubscribeUrl: string): { subject: string; html: string; text: string } {
  const safeName = escapeHtml((recipientName || "PE Teacher").trim().slice(0, 80) || "PE Teacher");
  const safeUnsubscribe = escapeHtml(unsubscribeUrl);
  const subject = sanitizeEmailSubject(`🎉 Happy New Year 2027, ${recipientName || "PE Teacher"} — Your 1-Year Free SmartPE India Pass Continues!`);
  const features = [
    ["📋 AI Lesson Planner", "CBSE PE lesson plan in 60 seconds, with diagram, safety & assessment"],
    ["🏃 Khelo India Fitness Assessment", "simple calculator, real scores, no guessing"],
    ["🎓 Class 12 Board Practical Examiner", "scan 30 names, marks, rotating viva questions, print/share award list"],
    ["📈 Fitness Reports & Parent QR", "baseline-to-progress reports parents can understand"],
    ["🏆 Tournament Fixtures & Live Score", "fixtures in seconds, points table automatic"],
    ["📚 CBSE Theory & Question Paper Maker", "chapter-wise theory and papers"],
    ["🏫 Principal Dashboard", "school PE overview in one place"],
    ["🥇 Coaching Academy & ASA", "attendance, monthly skill rating and parent stage report"]
  ];
  const rows = features.map(([t,d],i)=>`<tr><td style="padding:8px 0;${i<features.length-1?"border-bottom:1px solid #eef2f7;":""}"><strong>${t}</strong> — ${d}</td></tr>`).join("");
  const html = `<!DOCTYPE html><html lang="en"><body style="margin:0;background:#F5F7FA;font-family:Poppins,Arial,sans-serif;color:#333333;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:18px;overflow:hidden;border:1px solid #e5e7eb;">
<tr><td style="background:#0D2B52;padding:28px 24px;text-align:center;"><div style="background:#fff;border-radius:14px;padding:18px 16px 10px;margin:0 auto 16px;max-width:300px;text-align:center;"><a href="https://smartpeindia.app"><img src="https://smartpeindia.app/logo.png" alt="SMART PE INDIA — Plan Smarter. Teach Better." width="240" height="240" style="display:block;margin:0 auto;width:240px;height:240px;max-width:100%;border:0;background:#fff;"></a><div style="font-family:Montserrat,Arial,sans-serif;font-weight:800;color:#0D2B52;font-size:15px;letter-spacing:1px;margin-top:6px;">SMART PE INDIA</div><div style="color:#b8860b;font-size:12px;font-weight:600;">Plan Smarter. Teach Better.</div></div><div style="display:inline-block;background:#D4A017;color:#0D2B52;font-weight:700;font-size:12px;padding:6px 14px;border-radius:999px;">1-YEAR FREE FOUNDING EDUCATOR PASS</div><h1 style="color:#fff;font-family:Montserrat,Arial,sans-serif;font-size:28px;margin:16px 0 6px;">🎉 Happy New Year 2027!</h1><p style="color:#D4A017;font-weight:600;margin:0;">Plan Smarter. Teach Better.</p></td></tr>
<tr><td style="padding:28px;"><p style="font-size:16px;">Dear <strong>${safeName}</strong>,</p><p style="font-size:15px;line-height:1.65;">Warm New Year wishes from <strong>SmartPE India</strong>! Thank you for being part of our growing family of PE teachers and coaches across India. May 2027 bring you healthy students, strong teams and stress-free planning.</p><div style="background:#fffbeb;border:1px solid #D4A017;border-radius:14px;padding:16px;margin:16px 0;"><p style="margin:0 0 6px;font-weight:700;color:#0D2B52;">🌟 Your 1-Year Free Founding Educator Pass continues in 2027</p><p style="margin:0;font-size:14px;line-height:1.6;">Full access — free, no card, no payment and no auto-charge.</p></div><p style="font-weight:700;color:#0D2B52;">⚡ Everything waiting for you this year:</p><table width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;line-height:1.55;">${rows}</table><p style="text-align:center;margin:26px 0;"><a href="https://smartpeindia.app" style="background:#D4A017;color:#0D2B52;font-weight:700;text-decoration:none;padding:14px 28px;border-radius:12px;display:inline-block;">Start 2027 with SmartPE India →</a></p><p style="font-size:14px;line-height:1.65;">One small request: share SmartPE India with one PE teacher friend this New Year.</p><p>With best wishes,</p><p style="font-size:16px;font-weight:700;color:#0D2B52;margin:0;">L Samy</p><p style="font-size:13px;color:#64748b;">Founder and CEO, SmartPE India • PE Teacher, 15+ years</p></td></tr>
<tr><td style="padding:18px 28px 26px;border-top:1px solid #eef2f7;font-size:12px;color:#64748b;line-height:1.6;">SmartPE India — Plan Smarter. Teach Better. • <a href="https://smartpeindia.app" style="color:#0D2B52;">smartpeindia.app</a> • Contact: contact@smartpeindia.app<br>You are receiving this because you registered with SmartPE India. Not a payment app. <a href="${safeUnsubscribe}" style="color:#64748b;">Unsubscribe</a></td></tr>
</table></td></tr></table></body></html>`;
  const text = `Happy New Year 2027, ${recipientName || "PE Teacher"}!\n\nWarm wishes from SmartPE India. Your 1-Year Free Founding Educator Pass continues — free, no card, no payment, no auto-charge.\n\nFeatures: AI Lesson Planner, Khelo India Assessment, Class 12 Board Practical Examiner, Fitness Reports & Parent QR, Tournament Fixtures & Live Score, CBSE Theory & Question Paper Maker, Principal Dashboard, Coaching Academy & ASA.\n\nStart: https://smartpeindia.app\n\nL Samy\nFounder and CEO, SmartPE India • PE Teacher, 15+ years\n\nUnsubscribe: ${unsubscribeUrl}`;
  return { subject, html, text };
}
