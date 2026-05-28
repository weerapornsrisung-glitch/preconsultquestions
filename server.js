require('dotenv').config();
const express = require('express');
const nodemailer = require('nodemailer');
const rateLimit = require('express-rate-limit');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json({ limit: '100kb' }));

const submitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many submissions from this IP. Please try again in 15 minutes.' },
});

function sanitize(value) {
  if (value === null || value === undefined) return '—';
  if (Array.isArray(value)) {
    const filtered = value.filter(Boolean);
    return filtered.length ? filtered.map(v => String(v).replace(/</g, '&lt;').replace(/>/g, '&gt;').trim()).join(', ') : '—';
  }
  const str = String(value).replace(/</g, '&lt;').replace(/>/g, '&gt;').trim();
  return str || '—';
}

function row(label, value) {
  return `
    <tr>
      <td style="color:#6B3D1E;font-size:13px;font-weight:600;padding:7px 15px 7px 0;vertical-align:top;width:38%;white-space:nowrap;">${label}</td>
      <td style="color:#2C1608;font-size:13px;padding:7px 0;vertical-align:top;line-height:1.5;">${sanitize(value)}</td>
    </tr>`;
}

function section(title, rows) {
  return `
  <div style="padding:22px 30px;border-bottom:1px solid #EAE0D2;">
    <h2 style="color:#3B1A08;font-size:11px;font-weight:700;margin:0 0 14px;text-transform:uppercase;letter-spacing:2px;padding-bottom:8px;border-bottom:2px solid #C4A882;">${title}</h2>
    <table style="width:100%;border-collapse:collapse;">
      ${rows}
    </table>
  </div>`;
}

function formatEmail(d) {
  const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  const s1 = section('Personal Profile', [
    row('Full Name', d.fullName),
    row('Date of Birth', d.dateOfBirth),
    row('Gender', d.gender),
    row('Height', d.height),
    row('Current Weight', d.currentWeight),
    row('Phone', d.phone),
    row('Email', d.patientEmail),
    row('Heard About Us', d.heardAbout),
  ].join(''));

  const s2 = section('Weight Journey', [
    row('When Weight Became a Concern', d.weightConcernStart),
    row('Weight Loss Goal', d.weightGoal),
    row('Tried Before?', d.triedBefore),
    row('Methods Tried', d.methodsTried),
    row('What Worked / What Didn\'t', d.methodsNotes),
    row('Biggest Challenges', d.weightChallenges),
  ].join(''));

  const s3 = section('Daily Nutrition', [
    row('Typical Breakfast', d.breakfast),
    row('Breakfast Time', d.breakfastTime),
    row('Typical Lunch', d.lunch),
    row('Lunch Time', d.lunchTime),
    row('Typical Dinner', d.dinner),
    row('Dinner Time', d.dinnerTime),
    row('Snacks Between Meals?', d.snacks),
    row('Snack Details', d.snackDetails),
    row('Glasses of Water / Day', d.waterGlasses),
    row('Sugary Beverages', d.sugaryDrinks),
    row('Alcohol Consumption', d.alcohol),
    row('Alcohol Details', d.alcoholDetails),
    row('Caffeine (Coffee/Tea/Energy)', d.caffeine),
    row('Caffeine Details', d.caffeineDetails),
  ].join(''));

  const s4 = section('Sleep & Rest', [
    row('Bedtime', d.bedTime),
    row('Wake Time', d.wakeTime),
    row('Sleep Quality', d.sleepQuality),
    row('Feel Rested on Waking?', d.morningEnergy),
    row('Sleep Issues', d.sleepIssues),
  ].join(''));

  const s5 = section('Physical Activity', [
    row('Currently Physically Active?', d.isActive),
    row('Types of Activity', d.activityTypes),
    row('Minutes of Exercise / Week', d.weeklyMinutes),
    row('How Long at This Level?', d.activityDuration),
    row('Barriers to Activity', d.activityBarriers),
  ].join(''));

  const s6 = section('Medical History', [
    row('Medical Conditions', d.medicalConditions),
    row('Currently on Medications?', d.onMedications),
    row('Medications / Supplements', d.medicationList),
    row('Known Allergies', d.allergies),
    row('Weight-Related Surgeries?', d.weightSurgery),
    row('Surgery Details', d.surgeryDetails),
    row('Pregnancy / Hormonal Status', d.hormonalStatus),
    row('Hormonal Notes', d.hormonalNotes),
  ].join(''));

  const s7 = section('Lifestyle, Wellbeing & Goals', [
    row('Occupation', d.occupation),
    row('Hours Sitting / Day', d.sittingHours),
    row('Stress Level (1–10)', d.stressLevel),
    row('Stress Coping Methods', d.stressCoping),
    row('Smoking Status', d.smokingStatus),
    row('Energy Levels', d.energyLevels),
    row('Main Motivation', d.motivation),
    row('Success in 6 Months Looks Like', d.successVision),
    row('Readiness to Change (1–10)', d.readinessLevel),
    row('Anything Else to Know', d.additionalNotes),
  ].join(''));

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:20px;background-color:#f0ebe2;font-family:Arial,Helvetica,sans-serif;">
  <div style="max-width:680px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 20px rgba(59,26,8,0.12);">

    <div style="background:#3B1A08;padding:32px 30px;text-align:center;">
      <div style="font-size:26px;font-weight:300;color:#ffffff;letter-spacing:4px;font-family:Georgia,serif;">AVELYST</div>
      <div style="font-size:10px;color:#C4A882;letter-spacing:4px;margin-top:4px;">WEIGHT &amp; METABOLIC</div>
      <div style="margin-top:16px;font-size:13px;color:#D4C0A4;border-top:1px solid rgba(196,168,130,0.4);padding-top:14px;">Pre-Consultation Questionnaire</div>
    </div>

    <div style="background:#F7F1E7;padding:14px 30px;border-bottom:1px solid #DDD0BC;">
      <span style="font-size:13px;color:#6B3D1E;font-weight:600;">Received:</span>
      <span style="font-size:13px;color:#3B1A08;margin-left:6px;">${date}</span>
      &nbsp;&nbsp;|&nbsp;&nbsp;
      <span style="font-size:13px;color:#6B3D1E;font-weight:600;">Patient:</span>
      <span style="font-size:13px;color:#3B1A08;margin-left:6px;">${sanitize(d.fullName)}</span>
    </div>

    ${s1}${s2}${s3}${s4}${s5}${s6}${s7}

    <div style="background:#3B1A08;padding:18px 30px;text-align:center;">
      <p style="margin:0;font-size:11px;color:#C4A882;letter-spacing:1px;">AVELYST WEIGHT &amp; METABOLIC &nbsp;·&nbsp; Pre-Consultation System</p>
    </div>
  </div>
</body>
</html>`;
}

app.post('/submit', submitLimiter, async (req, res) => {
  const data = req.body;

  if (!data.fullName || !data.patientEmail) {
    return res.status(400).json({ success: false, message: 'Name and email are required.' });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(data.patientEmail)) {
    return res.status(400).json({ success: false, message: 'Invalid email address.' });
  }

  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.error('EMAIL_USER or EMAIL_PASS not configured in .env');
    return res.status(500).json({ success: false, message: 'Server email not configured. Please contact the clinic directly.' });
  }

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const submissionDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

    await transporter.sendMail({
      from: `"Avelyst Pre-Consultation" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_TO || 'avelyst.weightmetabolic@gmail.com',
      replyTo: sanitize(data.patientEmail),
      subject: `Pre-Consultation: ${sanitize(data.fullName)} — ${submissionDate}`,
      html: formatEmail(data),
    });

    res.json({ success: true });
  } catch (err) {
    console.error('Nodemailer error:', err.message);
    res.status(500).json({ success: false, message: 'Unable to send at this time. Please try again or contact the clinic directly.' });
  }
});

app.listen(PORT, () => {
  console.log(`\n  Avelyst Pre-Consultation running at http://localhost:${PORT}\n`);
});
