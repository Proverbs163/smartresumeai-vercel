import OpenAI from 'openai';
import helmet from 'helmet';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
// Simple in-memory rate limiter (per IP) - note: serverless instances are ephemeral.
const RATE_LIMIT_WINDOW = parseInt(process.env.RATE_LIMIT_WINDOW || '60', 10); // seconds
const RATE_LIMIT_MAX = parseInt(process.env.RATE_LIMIT_MAX || '20', 10);
const calls = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW * 1000;
  const entry = calls.get(ip) || [];
  const recent = entry.filter(ts => ts > windowStart);
  if (recent.length >= RATE_LIMIT_MAX) {
    calls.set(ip, recent);
    return true;
  }
  recent.push(now);
  calls.set(ip, recent);
  return false;
}

function buildPrompt(data) {
  const {
    name = '', email = '', phone = '', summary = '', experiences = [], education = [], skills = '', jobTitle = '', tone = 'professional', language = 'English'
  } = data || {};
  function listToText(arr) {
    if (!Array.isArray(arr) || arr.length === 0) return '';
    return arr.map(it => `- ${it.title || it}\n  ${it.company ? `${it.company} (${it.start || ''} - ${it.end || ''})` : ''}\n  ${it.description || it.desc || ''}`).join('\n');
  }
  const expText = listToText(experiences);
  const eduText = listToText(education);
  const resumePrompt = `You are an expert resume writer. Produce a concise, ATS-friendly resume in plain text for the following person. Use sections: Name & Contact, Summary, Experience (bullet points), Education, Skills. Use short action-based bullet points. Keep it ${tone} and in ${language}.\n\nName: ${name}\nContact: ${email} | ${phone}\nTarget role: ${jobTitle}\nSummary: ${summary}\n\nExperience:\n${expText}\n\nEducation:\n${eduText}\n\nSkills: ${skills}\n\nImportant: output only the resume content (no explanations).`;
  const coverPrompt = `You are an expert career coach. Write a 3-paragraph cover letter for the same candidate above applying for a job as '${jobTitle}'. Keep it ${tone} and in ${language}. Address it: "Dear Hiring Manager". Paragraph 1: Hook & role match. Paragraph 2: Key achievements and fit. Paragraph 3: Call to action and polite close. Keep it concise (about 180-260 words). Use professional tone.`;
  return { resumePrompt, coverPrompt };
}

export default async function handler(req, res) {
  // Helmet headers for basic security
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  try {
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(ip)) {
      return res.status(429).json({ success: false, error: 'Too many requests. Try again later.' });
    }
    if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });
    const data = req.body || {};
    const { resumePrompt, coverPrompt } = buildPrompt(data);
    const messagesResume = [{ role: 'system', content: 'You are a helpful assistant that writes resumes and cover letters.' }, { role: 'user', content: resumePrompt }];
    const messagesCover = [{ role: 'system', content: 'You are a helpful assistant that writes resumes and cover letters.' }, { role: 'user', content: coverPrompt }];
    const [resumeResp, coverResp] = await Promise.all([
      openai.chat.completions.create({ model: process.env.MODEL || 'gpt-3.5-turbo', messages: messagesResume, max_tokens: 800 }),
      openai.chat.completions.create({ model: process.env.MODEL || 'gpt-3.5-turbo', messages: messagesCover, max_tokens: 600 })
    ]);
    const resumeText = resumeResp.choices[0].message.content.trim();
    const coverLetter = coverResp.choices[0].message.content.trim();
    res.status(200).json({ success: true, resume: resumeText, coverLetter });
  } catch (err) {
    console.error('generate error', err);
    res.status(500).json({ success: false, error: 'Generation failed', detail: err?.message || err });
  }
}
