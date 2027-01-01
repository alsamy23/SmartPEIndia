/**
 * Shared Privacy Policy / Terms of Service copy.
 *
 * Single source of truth rendered by:
 *  - components/privacy/PrivacyPolicyPage.tsx  (/privacy, /terms in the app)
 *  - components/privacy/PrivacyNoticeModal.tsx (summary highlights)
 *  - api/ssrPages.ts                           (server-rendered /privacy, /terms)
 *
 * Keep this grounded in what the code actually does. Do not add a legal
 * entity name, postal address, phone number, named grievance officer,
 * jurisdiction city, or refund promise here unless the owner confirms it
 * in writing first.
 */

export const LEGAL_LAST_UPDATED = "31 December 2026";
export const LEGAL_CONTACT_EMAIL = "contact@smartpeindia.app";

export interface LegalSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface SubProcessor {
  name: string;
  purpose: string;
}

/** Providers the code actually calls or loads. Conditional ones say so. */
export const SUB_PROCESSORS: SubProcessor[] = [
  {
    name: "Vercel",
    purpose:
      "Website hosting and serverless API functions. Vercel processes request and server log data (such as IP address, browser details, and timestamps) to deliver and secure the site.",
  },
  {
    name: "Google Firebase / Google Cloud",
    purpose:
      "Account sign-in (Firebase Authentication) and the cloud database (Firestore) that stores educator accounts, school/academy workspaces, student records, assessments, and activity logs.",
  },
  {
    name: "Google Gemini",
    purpose:
      "AI generation for lesson plans, question papers, theory and coaching content, coaching/physical-development insights, and voice-note transcription. See the AI section below for exactly what is sent.",
  },
  {
    name: "Groq",
    purpose:
      "Backup AI provider used only for lesson-plan generation when Gemini is unavailable or returns an unusable plan. It receives the same curriculum lesson-plan prompt (board, grade, sport, topic, language, duration, equipment).",
  },
  {
    name: "Google Analytics 4 (GA4)",
    purpose:
      "Page and feature usage measurement on the production website. See the analytics section below; it is not aggregated-only.",
  },
  {
    name: "Brevo (email)",
    purpose:
      "Transactional and onboarding email (welcome messages, teacher invitations, invoice/pilot enquiries, support alerts, and optional educator nurture emails) when Brevo is the configured email provider. Recipient name, email address, school name, and message content are processed to send the email.",
  },
  {
    name: "Resend or an SMTP/Gmail mailbox (email, only if configured instead of Brevo)",
    purpose:
      "The code can send the same transactional email through Resend or through an SMTP/Gmail mailbox if that provider is configured in place of Brevo. Only the configured provider receives the email data.",
  },
  {
    name: "WhatsApp / Meta",
    purpose:
      "Click-to-chat and share links (wa.me / api.whatsapp.com) that you choose to open, and — only if configured — WhatsApp Cloud API or webhook delivery of support messages and admin alerts. Anything you send or share through WhatsApp is processed by Meta under WhatsApp's own terms.",
  },
  {
    name: "jsDelivr CDN and Google storage (MediaPipe)",
    purpose:
      "When you open an AI camera / pose feature, your browser downloads the MediaPipe pose library from the jsDelivr CDN and the pose model file from Google storage. Pose estimation then runs on your device; the camera video itself is not uploaded by that feature.",
  },
  {
    name: "Google Fonts",
    purpose:
      "Web fonts (Montserrat and Poppins) are loaded from Google Fonts, so your browser contacts Google servers and shares standard request data such as IP address and browser details.",
  },
  {
    name: "Unsplash",
    purpose:
      "Some stock sports photos are loaded from Unsplash image servers, so your browser contacts Unsplash and shares standard request data such as IP address and browser details.",
  },
  {
    name: "Your browser / device speech services",
    purpose:
      "Browser dictation (SpeechRecognition) and read-aloud (speech synthesis) are provided by your browser or operating system vendor, which may process the audio or text on its own servers (for example, Google in Chrome).",
  },
];

export const PRIVACY_HIGHLIGHTS: string[] = [
  "We never sell student data, show advertisements in the platform, or use a child's data for targeted advertising or advertising tracking. This does not remove our duties under the DPDP Act.",
  "Names are kept out of AI prompts by design and redacted again on our server, but some AI coaching insights do receive age, gender, scores, rubrics, and camera metrics — see the AI section of the full policy. Do not type or speak student names into AI or voice features.",
  "Analytics is not aggregated-only: GA4 receives page/feature events and, for signed-in educators, an opaque account ID plus signed-in/workspace properties. Student names and scores are stripped from analytics events.",
  "Some records are stored persistently on the device (localStorage / IndexedDB), not only for the session. On a shared school computer, sign out and clear local data after use.",
  "Schools and teachers are responsible for parent/guardian consent before entering a child's records. Enter only the data needed for PE teaching and assessment.",
  `Questions, grievances, and deletion help: ${LEGAL_CONTACT_EMAIL}.`,
];

export const TERMS_HIGHLIGHTS: string[] = [
  "SmartPE India is an independent PE platform for educators; it is not endorsed by CBSE, SAI, or Khelo India.",
  "Schools and academies own their student records. The person entering a child's data confirms they have authority and parent/guardian consent to do so.",
  "Free tools, the free founding pass, and free school pilots need no card and do not auto-charge. Any paid plan is confirmed in writing (quote / purchase order / invoice) before payment.",
  "AI output can be wrong. Check lesson plans, marks, reports, and insights before using them with students or submitting them officially.",
  `These terms are governed by the laws of India. Contact: ${LEGAL_CONTACT_EMAIL}.`,
];

export const PRIVACY_SECTIONS: LegalSection[] = [
  {
    heading: "1. Who this policy covers and our roles",
    paragraphs: [
      "SmartPE India (smartpeindia.app) is a Physical Education platform for adult educators, coaches, and school administrators. It is not directed at children, and children should not create accounts.",
      "This policy is written in plain language aligned with India's Digital Personal Data Protection (DPDP) Act, 2023 and the DPDP Rules. SmartPE India processes personal data, including children's educational records entered by schools, so the DPDP Act applies even though we show no advertisements in the platform and do not target ads at children. No-advertising and no-advertising-tracking are safeguards to follow, not an exemption from the Act. This policy describes what the platform actually does; it is not legal advice or a claim of legal certification. SmartPE India and each school should have their final notices, consent process, and agreement reviewed by qualified Indian counsel.",
      "For educator account data, SmartPE India decides why and how the data is processed (Data Fiduciary). For student records, the school or academy that enrols the student is the Data Fiduciary and SmartPE India processes those records on its instructions (Data Processor). Where an individual teacher or coach uses SmartPE India without an institution behind them, that teacher or coach carries the same responsibility for the records they enter, including consent.",
    ],
  },
  {
    heading: "2. Data we process",
    bullets: [
      "Educator account data: name, email address, school/academy name and affiliation, role, sign-in provider, login counts and timestamps, and the date/version of Terms and Privacy acceptance.",
      "Student educational records entered by authorised staff, kept minimal so teachers can check progress: name or identifier, class/grade and section, roll/admission number if entered, age (entered by staff or estimated from class — exact date of birth is not collected), gender, height, weight and BMI where a test needs it, fitness test results, CBSE/ICSE practical marks, skill assessments, teacher observations, and generated reports.",
      "Academy records, only where the academy chooses to enter them: athlete details, parent/guardian contact, medical notes, and fee status/amounts. Enter these only if genuinely needed for coaching, safety, or administration, and only with appropriate consent.",
      "Tournament and team data entered by organisers, which may include team names and scores. If a team name or entry identifies a student, treat it as student data; live tournament pages may be viewable by anyone with the link, so do not put student names in public tournament entries unless the school has consent for that sharing.",
      "Support, feedback, pilot, and invoice enquiries: your name, contact details, school name, topic, and the message you write. Contact-form enquiries are saved in our database (leads) so they are not lost if email delivery fails, and are visible only to SmartPE India administrators; they may also be relayed to our support inbox by email. Do not include student personal data in support messages. You may ask us to delete an enquiry at any time by writing to the contact below.",
      "Usage and login logs: feature/tool usage events and login activity stored in our database, which can include educator account ID, name, email, school name, workspace type, timestamp, browser user-agent, and platform. Our first-party activity log also records teacher/visitor page and tool usage (page, tool, lesson topic/grade, download/share/search actions) with a random device/session ID stored only as a server-side hash; raw IP addresses are not stored in that log, and parent-report, academy-profile, and live-tournament pages are excluded so children and parents are not tracked there. Server and hosting logs (for example IP address and request details) are also generated by our hosting provider.",
      "Camera and microphone data, only when you use those features: see the AI, camera, and voice section below.",
      "Files and content you create or upload, such as school logos, saved plans, parent letters, and exported reports.",
    ],
    paragraphs: [
      "Please do not enter Aadhaar numbers, home addresses, or unrelated medical or financial details. SmartPE India does not need them for PE teaching and assessment.",
    ],
  },
  {
    heading: "3. Children's data, consent, and data minimisation",
    bullets: [
      "Before entering any record for a student under 18, the school, academy, teacher, or coach entering it must first give the parent/lawful guardian a clear, specific notice and obtain verifiable parent or lawful guardian consent for each purpose, as required by Section 9 of the DPDP Act, 2023. The notice should say, in simple language the parent understands, what data is recorded, why, who processes it (including SmartPE India and the service providers below), how long it is kept, and how to refuse, withdraw, or ask for access, correction, or deletion. A general admission form or school policy should not be treated as consent for every SmartPE purpose unless it clearly covers that purpose. Keep a record of the notice and consent. SmartPE India relies on the school's confirmation; the platform does not itself collect or verify consent from parents.",
      "The one school-level declaration recorded in the app by a teacher or administrator is only the school's confirmation that its own notice-and-consent process is complete for the scopes ticked. It is not parent consent, does not create consent, and must not be ticked for a class or purpose where some children are not covered. Do not enter a child whose parent/guardian has not consented to that purpose. The declaration can be withdrawn in the app, which pauses new recording without deleting existing records.",
      "If consent is refused or withdrawn, the school/teacher must stop new processing for that purpose for that child and handle access, correction, or deletion requests as the parent/guardian requests and the law and school record duties require. Withdrawing consent should be as easy as giving it, through the school in the first instance.",
      "Record only what is needed for PE instruction, fitness assessment, and required reporting — normally just the student\u2019s name, class, and test results. Exact date of birth is not collected and medical details are not required; prefer an identifier or roll number over extra personal details where that is enough, and keep optional fields (such as parent contact, medical notes, and fees) empty unless there is a real need. Schools/teachers can export their student data and delete a student, a class, or all records at any time from the app.",
      "Student records are not used by SmartPE India to train AI models, build cross-school benchmarks or league tables, or improve algorithms. If a future feature ever proposed using de-identified student data for research or product improvement, it would need a separate clear notice and consent process first, and de-identified data would never be re-identified.",
      "Section 9(3) safeguard: we do not sell children's data, track or behaviourally monitor children for advertising or profiling, serve targeted advertising to children, or use student records for marketing. Recording a child's PE progress over time at the school's instruction is an educational record for teaching and reporting to the school/parent; it must not be used to profile, rank publicly, shame, or advertise to the child. Analytics events are designed to exclude student names and scores (see the analytics section), and analytics must not be used to track a child.",
      "Get separate, specific parent/guardian and school permission before filming or photographing a child, publishing a photo, sharing a report link, or using an optional feature such as AI coaching insights, unless that exact purpose was already clearly covered in the notice and consent. Follow your school's own photo/video and safeguarding policy, and do not process a child's data in a way likely to harm the child's well-being.",
      "Parents/guardians who want access, correction, or deletion of a child's record should first contact their school or academy, which controls the record. You may also write to us at the contact below and we will help route the request; we may need to verify identity and the school's instructions before acting.",
    ],
  },
  {
    heading: "4. AI features: what is sent, and its limits",
    paragraphs: [
      "SmartPE India uses Google Gemini for AI generation, with Groq as a backup for lesson plans only. It is not true that scores never go to AI, so please read this section carefully.",
    ],
    bullets: [
      "Curriculum generators (lesson plans, question papers, theory content, yearly plans, skill progressions, parent-letter drafts): prompts contain curriculum inputs such as board, grade, sport, topic, language, duration, and equipment, plus any free text the teacher types. Do not type student names or other personal data into these fields.",
      "Coaching and physical-development insights: to generate an insight, the platform may send the student's exact age or age band, gender, grade band, current and historical test scores, coach rubric ratings (1–5), domain score percentages, and numeric AI-camera metrics (such as rep counts, times, and form-stability scores) to Gemini.",
      "Student names and direct identifiers are kept out of these prompts by design, known names and common identifier patterns are redacted in the browser, and prompts are redacted again on our server. Redaction is pattern-based and cannot guarantee that every identifier typed into free text is removed, so never rely on it to clean up names you type yourself.",
      "Voice notes: if you record audio for transcription, the audio file is uploaded to our server and sent to Gemini for transcription. Spoken names cannot be redacted from audio before upload, so do not speak student names or personal details into voice recordings. The returned transcript text is redacted for common identifier patterns.",
      "Browser dictation and read-aloud use your browser/device vendor's speech services, which may process audio or text outside SmartPE India (for example, Google in Chrome).",
      "AI camera pose estimation runs on your device using MediaPipe; the video stream is not uploaded by that feature. Numeric results, and in some flows a snapshot image, may be saved on the device (see device storage below), and numeric metrics may be sent to Gemini if you request an AI insight.",
      "AI output can be inaccurate. A teacher must review AI plans, insights, and drafts before using them with students, parents, or official submissions.",
    ],
  },
  {
    heading: "5. Analytics, cookies, and logs",
    bullets: [
      "Google Analytics 4 loads on the production website to measure page views and feature usage. It is not aggregated-only: GA4 receives event-level data such as page path, feature/tool names, and clicks, together with standard GA4 data (such as device, browser, approximate location, and cookies/identifiers set by Google).",
      "For signed-in educators, GA4 is also given an opaque account ID (the Firebase user ID, not the email or name) and user properties for signed-in status and workspace type (school/academy), so returning educator usage can be recognised across devices.",
      "Our analytics code strips student names, roll numbers, dates of birth, emails, phone numbers, and scores/marks from event parameters, and removes query strings and dynamic record IDs from page paths, before sending events to GA4. Do not put student personal data in page titles, tool names, or free-text fields that could be measured.",
      "Separately, our own database stores login activity and tool-usage events for signed-in educators (account ID, name, email, school name, workspace, timestamp, browser user-agent/platform, and feature used), plus a first-party teacher/visitor activity log (page/tool/lesson-topic/download/share/search events with hashed random device/session IDs, no raw IP address, no student names or scores, and parent-report/academy/live pages excluded) for security, support, and product understanding. These logs are visible only to platform administrators and are not used for advertising or child profiling.",
      "We do not run advertising pixels or sell analytics data. You can limit GA4 with browser controls or Google's analytics opt-out tools; blocking analytics does not block the core PE tools.",
    ],
  },
  {
    heading: "6. Service providers (sub-processors)",
    paragraphs: [
      "We use the following providers to run SmartPE India. Each receives only the data needed for its function, and processes it under its own terms and privacy policy. Providers marked conditional are used only when that feature or configuration is active.",
    ],
    bullets: SUB_PROCESSORS.map((p) => `${p.name}: ${p.purpose}`),
  },
  {
    heading: "7. Sharing you choose to do",
    bullets: [
      "Share buttons (for example WhatsApp share, email, print, PDF/Word/CSV download) send or save exactly what you choose, to the recipient or file you choose. A shared report may contain a child's name and scores, so check the recipient carefully before sending, and only share with people authorised by the school/parent.",
      "Public academy profile pages: when a coach publishes one at smartpeindia.app/academy/<slug>, only the academy details the coach entered for admissions are public — academy name, sport, area/city, batch names and timings, coach name, about text, logo, and the coach WhatsApp number for enquiries. No player or child data is published. The coach can unpublish at any time, after which the page is no longer publicly readable. Admission enquiry opens WhatsApp to the coach directly; SmartPE India does not store the enquiring parent\u2019s data.",
      "Parent QR fitness report links: when a teacher generates one, a minimal snapshot for that one student (name, class/section, school name, baseline and latest fitness results and improvement status — no date of birth or medical details) is stored behind a secure random link that anyone holding the link can open without login until it expires or the teacher revokes/regenerates it. Send each link only to that student's parent/guardian, and revoke it if it is sent to the wrong person.",
      "Downloads and exports on a device are outside our control once saved. Store them under your school's data-handling rules and delete copies you no longer need.",
      "We may disclose data if required by Indian law or a lawful order, or to protect the security of the platform and its users. We do not sell personal data.",
    ],
  },
  {
    heading: "8. Storage on your device and shared computers",
    bullets: [
      "It is not true that everything stays only in sessionStorage. SmartPE India uses a mix of browser storage, described in this section.",
      "sessionStorage for some active-session caches, which generally clear when the tab/browser closes.",
      "Persistent localStorage for other records, which can include academy athletes and assessments, practical assessments, composite evaluations, interventions, AI-camera results and snapshots, saved items/letters, pending-sync queues, school name/logo, and preferences. These can remain on the device after closing the tab and may not all be removed by signing out.",
      "IndexedDB for some academy/coaching data, which can include skill assessments and recorded video clips of students. Clips stored this way stay on that device and do not expire automatically.",
      "A service worker cache for the app shell and static assets so the site can load offline; cached pages/assets can remain until the cache is updated or cleared.",
    ],
    paragraphs: [
      "Shared-device warning: on a shared school computer or tablet, another user of the same browser profile may be able to see locally stored records. Use the idle sign-out setting, sign out after each session, use the Data & Privacy cache-clearing controls where available, and clear browser site data for smartpeindia.app when finished. Prefer a personal device or separate browser profile for student records, camera clips, and exports.",
    ],
  },
  {
    heading: "9. Retention",
    bullets: [
      "Student, school, and account records are kept while the workspace/account is active and until the school, academy, or educator deletes them or asks us to delete them. There is currently no automatic expiry for most records, logs, or on-device clips, so schools should review and delete records that are no longer needed, for example at the end of each term or academic year and when a student leaves.",
      "Login, usage, support, and server logs are kept for security, support, and product purposes until deleted in the ordinary course of administration or on a valid request; analytics data is retained according to our GA4 settings and Google's policies.",
      "Backups and provider-side copies, where they exist, are removed in the provider's normal cycle after deletion from the live system; we cannot promise instant erasure from every backup or log.",
    ],
  },
  {
    heading: "10. Export, correction, and deletion — honest scope",
    bullets: [
      "In School Settings → Data & Privacy, authorised users can export school data (students, fitness results, practical assessments, teams, and workloads in JSON; students in CSV) and can delete school workspace data or their personal account data. The export may not include every record type — for example composite evaluations, interventions, academy/coaching records, tournaments, saved letters, logs, or on-device video clips — so check the export before deleting, and contact us if you need help with records the export does not cover.",
      "Workspace deletion is designed to delete the main school collections (students, results, teams, practical assessments, composite evaluations, interventions, workloads, and sports-day data, and, when closing the workspace, members and the school record). Personal-account and academy deletion cover their own scopes. Deletion can partially fail (for example due to permissions, connectivity, or a record stored under a different workspace), and it does not remove copies already downloaded, emailed, or shared, records on other devices' local storage/IndexedDB, or every log, audit, analytics, or provider-side copy.",
      "After deleting, verify the records are gone. If anything remains, or you need a record corrected or deleted that self-service does not cover, write to the contact below with enough detail to identify the workspace (do not email student personal data unless we ask for a secure way to verify it).",
      "Educators can ask us about access to, correction of, or deletion of their own account data, and can withdraw consent for optional processing; some processing is necessary to provide the account and keep it secure.",
    ],
  },
  {
    heading: "11. Security",
    paragraphs: [
      "Access to school/academy records is controlled by sign-in and database security rules intended to isolate each workspace. Data is encrypted in transit (HTTPS) and stored with our cloud providers. No system is perfectly secure: use a strong, unique password, keep devices updated and locked, limit who has admin access, and report suspected unauthorised access to us immediately. If we confirm a security incident affecting school data, we will notify the affected school administrator without undue delay and aim to do so within 72 hours of verification, with the details and steps we are taking.",
    ],
  },
  {
    heading: "12. Changes, grievances, and contact",
    paragraphs: [
      `We may update this policy as the platform changes; the date at the top shows the latest version, and material changes will be highlighted in the product or by email where practical. For privacy questions, grievances, parent/guardian requests routed through a school, DPA questions, or deletion help, write to ${LEGAL_CONTACT_EMAIL}. We aim to reply to general support within 12–24 working hours and to privacy, DPA, and deletion requests within 72 hours; complex requests may take longer and we will tell you if so. If you are not satisfied with our response, you may also approach the Data Protection Board of India under the DPDP Act, 2023.`,
    ],
  },
];

export const TERMS_SECTIONS: LegalSection[] = [
  {
    heading: "1. Acceptance and authority",
    paragraphs: [
      "By creating an account, signing in, or using SmartPE India, you agree to these Terms of Service and the Privacy Policy. If you act for a school or academy, you confirm you are authorised to do so and that parent/guardian consent and notice obligations for any child whose data you enter have been met before entry. SmartPE India is for adult educators, coaches, and administrators, not for direct use by children.",
    ],
  },
  {
    heading: "2. What SmartPE India is — and is not",
    paragraphs: [
      "SmartPE India is an independent, assistive Physical Education platform for lesson planning, fitness assessment, practical marks, coaching records, tournaments, and reporting. It is not endorsed by CBSE, ICSE/CISCE, SAI, or Khelo India, and it does not replace official board, federation, medical, or safeguarding guidance. Fitness percentiles, BMI categories, and AI insights are educational aids, not medical diagnoses; refer health concerns to qualified professionals.",
    ],
  },
  {
    heading: "3. Your responsibilities",
    bullets: [
      "Enter only genuine educational data you are authorised to process, keep it accurate, and record only what is needed. Do not enter Aadhaar numbers, home addresses, or unrelated medical/financial details.",
      "Give clear notice and obtain and keep a record of verifiable parent/lawful-guardian consent for each purpose through your school/academy before entering a child's records, using AI insights or camera features, filming/photographing or publishing a child, or sharing a child's report. The in-app declaration only confirms your school process; it is not parent consent. Do not enter a child who is not covered, and honour refusals and withdrawals.",
      "Keep login credentials confidential, use a strong unique password, limit admin access, sign out on shared devices, and clear local browser data after use on shared computers (some records persist on the device — see the Privacy Policy).",
      "Check AI-generated plans, questions, letters, marks calculations, and insights before use or official submission. You remain responsible for teaching decisions, assessment judgements, and records you submit to your school or board.",
      "Supervise every physical test or activity in person. Fitness testing carries ordinary physical risk: follow your school's safeguarding and medical-clearance process, warm up, use safe space and equipment, adapt or stop the test for any child who is unwell, injured, or in pain, and never use a score, BMI category, or AI insight to decide a child's medical fitness.",
      "Do not misuse the platform: no unlawful content, no attempting to access another school's data, no scraping or overloading the service, no uploading malware, and no using student data for marketing, targeted advertising, advertising tracking or profiling, public ranking or shaming, or any purpose outside your school's authorisation and the parent notice/consent.",
    ],
  },
  {
    heading: "4. Data ownership and licence",
    paragraphs: [
      "Schools, academies, and educators retain ownership of the student records, assessment histories, curriculum notes, and branding they enter or upload. You give SmartPE India permission to store, process, back up, and display that data, and to send the limited data described in the Privacy Policy to the listed service providers, solely to operate and improve the platform for you. SmartPE India retains rights in its software, design, templates, and original content.",
    ],
  },
  {
    heading: "5. Free access, pilots, and paid plans",
    paragraphs: [
      "Free tools, any free founding/educator pass, and free school pilots do not require a card and do not auto-charge. Paid plans, where offered, are confirmed in writing before payment — by quote, purchase order, and/or invoice — including the price, period, and what is included. No payment is taken on the website itself. Cancellation, renewal, and any refund terms for a paid plan are those confirmed in writing for that plan before payment; if something is unclear, ask us before paying and do not pay until it is confirmed. Prices shown on the pricing page may change for future periods, but a confirmed paid period will be honoured as written.",
    ],
  },
  {
    heading: "6. Availability, changes, and discontinuing use",
    paragraphs: [
      "We work to keep SmartPE India available and accurate, but features may change, be interrupted, or contain errors, including AI output and template fallbacks. Keep your own exports of records you must retain. You may stop using SmartPE India at any time, export your records, and delete workspace or account data as described in the Privacy Policy; deletion has the limits described there, so verify it and contact us if records remain. We may suspend or close accounts that misuse the platform or put student data or other schools at risk, and will try to give notice and an export opportunity where it is safe and lawful to do so.",
    ],
  },
  {
    heading: "7. Liability",
    paragraphs: [
      "SmartPE India is provided as an assistive tool for educators. To the extent permitted by Indian law, we are not liable for indirect or consequential loss, or for decisions taken solely on AI output, fitness calculations, or records entered by users without independent checking. Nothing in these terms limits liability that cannot lawfully be limited, or affects rights you have under Indian consumer or data-protection law. If a paid plan is confirmed in writing, any specific liability terms in that written confirmation apply to that plan.",
    ],
  },
  {
    heading: "8. Governing law and contact",
    paragraphs: [
      `These terms are governed by the laws of India. Please first write to ${LEGAL_CONTACT_EMAIL} about any dispute, grievance, or support issue so we can try to resolve it directly; we aim to reply to general support within 12–24 working hours and to privacy or deletion requests within 72 hours.`,
    ],
  },
];
