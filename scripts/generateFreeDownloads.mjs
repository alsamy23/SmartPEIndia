/**
 * Generates the 3 free PDF downloads into public/downloads/.
 * Run: node scripts/generateFreeDownloads.mjs
 * Content is derived from existing site data (pageGuidesData compliance /
 * practical guides, recordFileData, utils/kheloScoring.ts KHELO_PROTOCOLS).
 */
import fs from 'node:fs';
import path from 'node:path';
import { jsPDF } from 'jspdf';

const NAVY = [13, 43, 82];
const GOLD = [212, 160, 23];
const GREY = [51, 51, 51];
const LIGHT = [245, 247, 250];
const outDir = path.resolve(process.cwd(), 'public/downloads');
fs.mkdirSync(outDir, { recursive: true });
const logoB64 = 'data:image/png;base64,' + fs.readFileSync(path.resolve(process.cwd(), 'public/icon-192.png')).toString('base64');

function header(doc, title, subtitle, badge, compact = false) {
  const w = doc.internal.pageSize.getWidth();
  doc.setFillColor(...NAVY);
  const hh = compact ? 23 : 30;
  doc.rect(0, 0, w, hh, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(0, hh, w, 1.6, 'F');
  try { doc.addImage(logoB64, 'PNG', 10, 3, compact ? 17 : 22, compact ? 17 : 22); } catch { /* logo optional */ }
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(title, 37, compact ? 10.5 : 13, { maxWidth: w - 47 });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(230, 236, 245);
  doc.text(subtitle, 37, compact ? 16 : 20, { maxWidth: w - 47 });
  doc.setFontSize(8);
  doc.setTextColor(...GOLD);
  doc.setFont('helvetica', 'bold');
  doc.text('SMART PE INDIA  |  Plan Smarter. Teach Better.' + (badge ? '   |   ' + badge : ''), 37, compact ? 20.5 : 26);
  doc.setTextColor(...GREY);
  return compact ? 29 : 40;
}

function footer(doc) {
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    const w = doc.internal.pageSize.getWidth();
    const h = doc.internal.pageSize.getHeight();
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.5);
    doc.line(12, h - 12, w - 12, h - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...NAVY);
    doc.text('smartpeindia.app  -  Plan Smarter. Teach Better.  -  Free tools for PE teachers in India', 12, h - 7.5);
    doc.text(`Page ${i} of ${pages}`, w - 12, h - 7.5, { align: 'right' });
  }
}

function h2(doc, text, y) {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...NAVY);
  doc.text(text, 12, y);
  doc.setFillColor(...GOLD);
  doc.rect(12, y + 1.6, 18, 0.9, 'F');
  doc.setTextColor(...GREY);
  return y + 8;
}

function para(doc, text, y, size = 9.5, x = 12, width = 186) {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(size);
  const lines = doc.splitTextToSize(text, width);
  doc.text(lines, x, y);
  return y + lines.length * (size * 0.46) + 2;
}

function checklist(doc, items, y, x = 12, width = 186) {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  for (const item of items) {
    const lines = doc.splitTextToSize(item, width - 8);
    doc.setDrawColor(...NAVY);
    doc.setLineWidth(0.35);
    doc.rect(x, y - 3.4, 4, 4);
    doc.text(lines, x + 7, y);
    y += Math.max(6, lines.length * 4.4 + 1.8);
  }
  return y + 1;
}

function table(doc, head, rows, colW, y, fontSize = 9, rowH = 8) {
  const x0 = 12;
  doc.setFillColor(...NAVY);
  doc.rect(x0, y - 5.5, colW.reduce((a, b) => a + b, 0), 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(fontSize);
  let x = x0;
  head.forEach((c, i) => { doc.text(doc.splitTextToSize(c, colW[i] - 3), x + 2, y); x += colW[i]; });
  y += 2.5;
  doc.setTextColor(...GREY);
  doc.setFont('helvetica', 'normal');
  rows.forEach((row, r) => {
    const cellLines = row.map((c, i) => doc.splitTextToSize(String(c), colW[i] - 3));
    const h = Math.max(rowH, Math.max(...cellLines.map((l) => l.length)) * 4.2 + 3);
    if (r % 2 === 0) { doc.setFillColor(...LIGHT); doc.rect(x0, y, colW.reduce((a, b) => a + b, 0), h, 'F'); }
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.25);
    x = x0;
    cellLines.forEach((lines, i) => {
      doc.rect(x, y, colW[i], h);
      doc.text(lines, x + 2, y + 4.6);
      x += colW[i];
    });
    y += h;
  });
  return y + 4;
}

function disclaimer(doc, text, y) {
  doc.setFillColor(254, 243, 199);
  const lines = doc.splitTextToSize(text, 180);
  const h = lines.length * 4.2 + 6;
  doc.rect(12, y, 186, h, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...NAVY);
  doc.text(lines, 15, y + 5);
  doc.setTextColor(...GREY);
  return y + h + 4;
}

/* ---------------- 1. HPE Strands 1-4 + SEWA checklist ---------------- */
{
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = header(doc, 'CBSE HPE Strands 1-4 + SEWA Checklist', 'For PE Teachers, HODs and Principals - Classes 1 to 12', 'FREE DOWNLOAD');
  y = para(doc, 'Use this one checklist to plan the term and keep inspection evidence ready. Tick each item when it is done and filed. School: ______________________   Academic Year: __________   PE Teacher / HOD: ______________________', y);
  y = h2(doc, 'The 4 Strands at a Glance', y + 2);
  y = table(doc,
    ['Strand', 'Focus Areas', 'Evidence to Keep Ready'],
    [
      ['1. Games & Sports (about 50% time)', 'Athletics, team games (Football, Basketball, Kho-Kho, Kabaddi), indigenous play', 'Yearly PE syllabus map and dated lesson plans'],
      ['2. Health & Fitness (about 25% time)', 'Yoga asanas, pranayama, mass PT, nutrition awareness, injury first aid', 'Fitness test records and yoga schedule'],
      ['3. SEWA (about 25% time)', 'Social Empowerment through Work Education and Action: house duties, hygiene drives, sports day volunteering, peer safety', 'SEWA project roster, hours log, student reflection, teacher/principal sign-off'],
      ['4. Health & Activity Card', 'Ongoing height/weight and BMI, vision/posture note, Khelo India fitness battery log', 'Individual student Health & Activity Cards (printed or digital)'],
    ],
    [52, 68, 66], y);
  y = h2(doc, 'Term Checklist - Strand 1: Games & Sports', y);
  y = checklist(doc, [
    'Yearly / term syllabus map prepared class-wise (games, athletics, indigenous play).',
    'Dated lesson plans filed for every class and section.',
    'House / inter-class matches and sports day activities recorded with dates and photos.',
    'Equipment stock register updated; damaged items reported in writing.',
  ], y);
  y = h2(doc, 'Term Checklist - Strand 2: Health & Fitness', y);
  y = checklist(doc, [
    'Yoga and pranayama schedule displayed and followed class-wise.',
    'Mass PT / drill sessions recorded with dates.',
    'Fitness battery conducted (Khelo India tests) and scores recorded student-wise.',
    'Nutrition, hygiene and first-aid awareness sessions logged.',
  ], y);
  doc.addPage();
  y = header(doc, 'HPE + SEWA Checklist (continued)', 'Strand 3 SEWA, Strand 4 Health Card, and inspection file', 'FREE DOWNLOAD');
  y = h2(doc, 'Term Checklist - Strand 3: SEWA', y);
  y = checklist(doc, [
    'SEWA projects selected for the term (e.g. Campus First-Aid Squad, Clean Playground Drive, Peer Fitness Mentors).',
    'Student roster for each project prepared class-wise.',
    'Hours logged for every student activity (date, activity, hours).',
    'Student reflection collected for each project.',
    'SEWA records signed by PE Teacher / HOD and Principal.',
    'Classes 9-12 internal assessment / SEWA records kept ready before board mark submission.',
  ], y);
  y = h2(doc, 'SEWA Log Format (copy this table in your register)', y + 1);
  y = table(doc,
    ['Date', 'Project / Activity', 'Class & Students', 'Hours', 'Teacher Sign'],
    [['', '', '', '', ''], ['', '', '', '', ''], ['', '', '', '', ''], ['', '', '', '', '']],
    [28, 62, 48, 20, 28], y, 9, 9);
  y = h2(doc, 'Term Checklist - Strand 4: Health & Activity Card', y);
  y = checklist(doc, [
    'Height (cm) and weight (kg) measured and BMI recorded for every student.',
    'Vision / posture note added where the school medical check provides it.',
    'Khelo India fitness scores entered on each student card.',
    'Cards reviewed by class teacher / HOD and shared with parents as per school practice.',
  ], y);
  y = h2(doc, 'Inspection File - Keep in One Folder', y + 1);
  y = checklist(doc, [
    'HPE timetable showing periods allotted class-wise, as per CBSE guidance and school policy.',
    'Syllabus map, lesson plans, fitness records, SEWA log and sample Health Cards.',
    'Sports achievements, circulars received, and action-taken notes.',
  ], y);
  y = disclaimer(doc, 'Note: This is a planning checklist prepared by SmartPE India from the CBSE Mainstreaming HPE framework as described on smartpeindia.app. Period allocation and record requirements can change - always verify with the latest CBSE circular and your school policy. SmartPE India is not owned, endorsed or approved by CBSE.', y + 1);
  y = para(doc, 'Free tools: lesson plans in 60 seconds, Khelo India calculator and principal dashboard at smartpeindia.app. Schools can book a free 1-term pilot on WhatsApp from the website.', y, 9.5);
  footer(doc);
  doc.save(path.join(outDir, 'smartpe-cbse-hpe-sewa-checklist.pdf'));
}

/* ---------------- 2. Class 12 PE Practical Record File sample ---------------- */
{
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = header(doc, 'CBSE Class 12 PE Practical Record File', 'Sample format - Subject Code 048 - 30 marks practical', 'SAMPLE FORMAT');
  y = para(doc, 'SAMPLE FORMAT ONLY. Use this structure to prepare your record file neatly. Your school and external examiner instructions are final.', y);
  y = h2(doc, '30-Mark Breakup (6 + 7 + 7 + 5 + 5)', y + 1);
  y = table(doc,
    ['Component', 'Marks', 'What Is Assessed'],
    [
      ['1. Physical Fitness Test', '6', 'SAI Khelo India battery (50m dash, 600m run/walk, sit & reach, partial curl-ups, push-ups / modified push-ups)'],
      ['2. Proficiency in Games & Sports', '7', 'Skill execution, rules awareness and tactical application in the chosen sport'],
      ['3. Yogic Practices', '7', 'Asanas with procedure, benefits and contraindications for lifestyle diseases'],
      ['4. Practical Record File', '5', 'This file: labelled diagrams, fitness test logs, sports and yoga work, neatness'],
      ['5. Viva Voce', '5', 'Oral questions on fitness tests, opted sport rules and yoga'],
      ['TOTAL', '30', ''],
    ],
    [58, 20, 108], y);
  y = h2(doc, 'Record File - First Pages', y);
  y = checklist(doc, [
    'Cover page: school name and logo, subject (Physical Education, Code 048), student name, class and section, roll number, academic year.',
    'Certificate page: "This is to certify that the work in this file is the original work of ______ of Class XII, done under my guidance." with PE Teacher and Principal signature lines.',
    'Acknowledgement page (short, in your own words).',
    'Index page (format below) with page numbers filled after the file is complete.',
  ], y);
  y = h2(doc, 'Index Format', y + 1);
  y = table(doc,
    ['S. No.', 'Practical / Topic', 'Page No.', 'Date', 'Teacher Sign'],
    [
      ['1', 'Practical 1: SAI Khelo India Fitness Tests Administration', '', '', ''],
      ['2', 'Practical 2: Yoga Asanas for Lifestyle Diseases', '', '', ''],
      ['3', 'Practical 3: One IOA Recognised Sport / Game (write your game)', '', '', ''],
    ],
    [18, 92, 24, 26, 26], y, 9, 9);
  doc.addPage();
  y = header(doc, 'Record File Sections (Sample)', 'The compulsory record file has 3 practicals', 'SAMPLE FORMAT');
  y = h2(doc, 'Practical 1: SAI Khelo India Fitness Tests', y);
  y = para(doc, 'Write for each test: aim, equipment, procedure, diagram or labelled figure, observation table (your readings with units), and result / fitness level. Tests for Class 4-12 group: BMI, partial curl-ups, push-ups (girls: modified), sit & reach, 50m dash, 600m run and walk. Class 1-3 group tests (flamingo balance, plate tapping) are written for administration understanding.', y);
  y = h2(doc, 'Practical 2: Yoga for Lifestyle Diseases', y + 1);
  y = para(doc, 'For each asana write: name, procedure step by step, benefits, contraindications, and a neat labelled diagram. Cover asanas linked to lifestyle diseases such as obesity, diabetes, asthma and hypertension, as taught in your school.', y);
  y = h2(doc, 'Practical 3: One IOA Recognised Sport / Game', y + 1);
  y = para(doc, 'Write about your chosen game: history in brief, court/field dimensions with labelled diagram, equipment, rules and fouls, fundamental skills, and famous players / tournaments. Examples: Football, Basketball, Volleyball, Cricket, Kho-Kho, Kabaddi, Athletics, Badminton.', y);
  y = h2(doc, 'Neatness Checklist Before Submission', y + 1);
  y = checklist(doc, [
    'Every diagram labelled; headings underlined; page numbers on all pages.',
    'Units written with every reading (cm, kg, seconds, repetitions).',
    'No loose sheets; file checked and signed by PE Teacher before the practical exam.',
    'Prepare viva answers from your own file: fitness tests, your game rules, your asanas.',
  ], y);
  y = disclaimer(doc, 'Note: Sample format prepared by SmartPE India (smartpeindia.app) based on the CBSE Code 048 practical structure described on the website. Always confirm the current year CBSE practical guidelines and your school / external examiner instructions before submission. SmartPE India is not owned, endorsed or approved by CBSE.', y + 1);
  y = para(doc, 'Free help: 30-mark practical calculator, award sheet and record file writing guide at smartpeindia.app/cbse-class-12-pe-practical', y, 9.5);

  // Sample spread: fitness
  doc.addPage();
  y = header(doc, 'Sample Page - Practical 1: Fitness Test', 'Copy the structure, write YOUR readings with units', 'SAMPLE PAGE');
  y = h2(doc, '50m Standing Start (Speed)', y);
  y = para(doc, 'Aim: To measure speed and acceleration. Equipment: measured 50m track, cones, stopwatch, whistle. Procedure: (1) Warm up 5-8 minutes. (2) Stand behind the start line, one foot forward. (3) On the whistle, sprint through the finish line. (4) Record time in seconds; best of two trials counts.', y);
  y = table(doc, ['Trial', 'Time (seconds)', 'Remark'], [['1', '', ''], ['2', '', ''], ['Best', '', '']], [40, 70, 76], y, 9, 10);
  y = para(doc, 'Repeat this spread for every test: BMI (height cm, weight kg), 600m run/walk (min:sec), sit & reach (cm), partial curl-ups (reps in 30 seconds), push-ups / modified push-ups (reps in 60 seconds). Class 1-3 administration tests: flamingo balance (falls in 60 seconds), plate tapping (seconds for 25 cycles).', y);
  y = checklist(doc, ['Labelled diagram of the test setup drawn/pasted on the blank side.', 'Units written with every reading.', 'Result written in your own words.'], y);

  // Sample spread: yoga
  doc.addPage();
  y = header(doc, 'Sample Page - Practical 2: Yoga Asana', 'One asana per page - procedure, benefits, contraindications, diagram', 'SAMPLE PAGE');
  y = h2(doc, 'Asana Name: __________________  For: __________________', y);
  y = para(doc, 'Procedure: write each step in order, with breathing (inhale/exhale) and how long to hold. Benefits: 3-4 points linked to the lifestyle disease. Contraindications: who should avoid or modify the asana. Draw or paste a neat labelled diagram on the blank side.', y);
  y = table(doc, ['Lifestyle Disease', 'Write Asanas Taught in Your School'], [
    ['Obesity', ''], ['Diabetes', ''], ['Asthma', ''], ['Hypertension', ''], ['Back pain / posture', ''],
  ], [60, 126], y, 9, 11);
  y = para(doc, 'Viva tip: for every asana in your file, be ready to say procedure, benefits and contraindications in 3-4 lines without reading.', y);

  // Sample spread: game
  doc.addPage();
  y = header(doc, 'Sample Page - Practical 3: My Game', 'One IOA recognised sport/game - labelled diagram with dimensions', 'SAMPLE PAGE');
  y = h2(doc, 'Game: __________________', y);
  y = checklist(doc, [
    'History in brief: origin, governing body, major tournaments.',
    'Court/field diagram: neat, labelled, with length x width and all markings measured.',
    'Equipment: ball/shuttle, net, protective gear - with sizes/weights.',
    'Rules and fouls: match duration, scoring, common fouls and penalties.',
    'Fundamental skills: 4-6 skills with one-line technique each.',
    'Famous players and tournaments (2-3 names).',
  ], y);
  y = para(doc, 'Viva tip: dimensions, rules and fouls of YOUR game are the most asked questions. Learn them without looking at the file.', y);

  // Viva + final checklist
  doc.addPage();
  y = header(doc, 'Viva Preparation + Final Checklist', '5-mark viva questions follow your record file', 'SAMPLE FORMAT');
  y = h2(doc, 'Prepare These Viva Areas', y);
  y = checklist(doc, [
    'Fitness: what each test measures, its unit and correct protocol.',
    'Yoga: procedure, benefits and contraindications of your asanas.',
    'Game: court dimensions, equipment, rules, fouls and skills.',
    'General: BMI meaning, warm-up/cool-down, sports injuries first aid.',
  ], y);
  y = h2(doc, 'Final Submission Checklist', y + 1);
  y = checklist(doc, [
    'Cover, certificate, acknowledgement and index complete; page numbers filled.',
    'All diagrams labelled; headings underlined; margins neat.',
    'Your own readings with units; no copied readings from another student.',
    'File signed by PE Teacher before the practical exam.',
  ], y);
  y = disclaimer(doc, 'Honest sample: this PDF shows format and structure only. Write the file yourself in your own words with your own readings - examiners ask viva questions from the file, and a self-written file answers best.', y + 1);
  footer(doc);
  doc.save(path.join(outDir, 'smartpe-class12-pe-record-file-sample.pdf'));
}

/* ---------------- 3. Khelo India score sheet (landscape) ---------------- */
{
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
  const w = doc.internal.pageSize.getWidth();
  let y = header(doc, 'Khelo India Fitness Test Score Sheet', 'Printable blank recording sheet for ground use - write readings with units', 'FREE DOWNLOAD', true);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('School: ______________________________    Class & Section: ____________    Date: ____________    PE Teacher: ______________________________    Sprint (25m/30m/50m): _______', 12, y);
  y += 5;
  const cols = [
    ['S.\nNo.', 9], ['Student Name', 44], ['Age', 10], ['M/F', 9],
    ['Height\n(cm)', 14], ['Weight\n(kg)', 14], ['BMI', 11],
    ['Sprint\n(sec)', 15], ['600m\n(min:sec)', 16], ['Sit & Reach\n(cm)', 17],
    ['Curl-Ups\n(reps/30s)', 17], ['Push-Ups\n(reps/60s)', 17],
    ['Plate Tapping\n(sec/25 cycles)', 22], ['Flamingo\n(falls/60s)', 17], ['Remarks', 29],
  ];
  const totalW = cols.reduce((a, c) => a + c[1], 0);
  const x0 = (w - totalW) / 2;
  doc.setFillColor(...NAVY);
  doc.rect(x0, y, totalW, 10, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  let x = x0;
  cols.forEach(([label, cw]) => { doc.text(label.split('\n'), x + cw / 2, y + 3.8, { align: 'center' }); x += cw; });
  y += 10;
  doc.setTextColor(...GREY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  const rowH = 4.6;
  for (let r = 1; r <= 30; r++) {
    if (r % 2 === 0) { doc.setFillColor(...LIGHT); doc.rect(x0, y, totalW, rowH, 'F'); }
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.25);
    x = x0;
    cols.forEach(([, cw]) => { doc.rect(x, y, cw, rowH); x += cw; });
    doc.text(String(r), x0 + 4.5, y + 3.3, { align: 'center' });
    y += rowH;
  }
  y += 3.5;
  doc.setFontSize(7.5);
  const notes = [
    'Protocol (same as smartpeindia.app calculator): BMI from height cm + weight kg, category by age-wise child norms. Sprint in seconds - write distance used above; lower is better.',
    '600m as min:sec (example 2:45). Sit & Reach in cm, higher is better. Partial curl-ups: reps in 30 seconds. Push-ups (girls: modified, knees on mat): reps in 60 seconds.',
    'Plate tapping: seconds for 25 cycles (50 taps), lower is better. Flamingo balance: falls/stumbles in 60 seconds, lower is better. Leave blank if not tested - write "Not Tested", never guess a score.',
    'After the test day, enter scores free at smartpeindia.app/khelo-india-fitness-test-calculator to get percentile reports. Warm up first; stop any test if a student feels unwell.',
  ];
  notes.forEach((n) => { const ls = doc.splitTextToSize(n, w - 24); doc.text(ls, 12, y); y += ls.length * 3.4 + 0.6; });
  footer(doc);
  doc.save(path.join(outDir, 'smartpe-khelo-india-score-sheet.pdf'));
}

console.log('PDFs written to', outDir);
