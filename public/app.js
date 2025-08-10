(async () => {
  const $ = id => document.getElementById(id);
  const parseList = (text) => {
    return text.split('\n').map(line => line.trim()).filter(Boolean).map(line => {
      const parts = line.split('|').map(p => p.trim());
      return {
        title: parts[0] || '',
        company: parts[1] || '',
        start: (parts[2] || '').split('-')[0]?.trim() || '',
        end: (parts[2] || '').split('-')[1]?.trim() || '',
        description: parts[3] || ''
      };
    });
  };
  const setLoading = (on) => {
    $('generateBtn').disabled = on;
    $('generateBtn').textContent = on ? 'Generating...' : 'Generate';
  };
  $('generateBtn').addEventListener('click', async () => {
    setLoading(true);
    try {
      const payload = {
        name: $('name').value,
        email: $('email').value,
        phone: $('phone').value,
        summary: $('summary').value,
        experiences: parseList($('experiences').value),
        education: parseList($('education').value),
        skills: $('skills').value,
        jobTitle: $('jobTitle').value,
        tone: $('tone').value,
        language: $('language').value
      };
      const resp = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await resp.json();
      if (!data.success) throw new Error(data.error || JSON.stringify(data));
      $('resumePreview').textContent = data.resume;
      $('coverPreview').textContent = data.coverLetter;
    } catch (err) {
      alert('Error generating content: ' + (err.message || err));
      console.error(err);
    } finally {
      setLoading(false);
    }
  });
  $('downloadPdfClient').addEventListener('click', async () => {
    const resume = $('resumePreview').textContent || 'No resume generated yet.';
    const cover = $('coverPreview').textContent || 'No cover letter yet.';
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const leftMargin = 10;
    const lineHeight = 7;
    let y = 15;
    doc.setFontSize(14);
    doc.text('Resume', leftMargin, y);
    doc.setFontSize(10);
    y += 6;
    const resumeLines = doc.splitTextToSize(resume, 180);
    doc.text(resumeLines, leftMargin, y);
    y += resumeLines.length * lineHeight + 10;
    if (y > 260) { doc.addPage(); y = 15; }
    doc.setFontSize(14);
    doc.text('Cover Letter', leftMargin, y);
    doc.setFontSize(10);
    y += 6;
    const coverLines = doc.splitTextToSize(cover, 180);
    doc.text(coverLines, leftMargin, y);
    doc.save('smartresume.pdf');
  });
  $('downloadPdfServer').addEventListener('click', async () => {
    const resume = $('resumePreview').textContent || '';
    const cover = $('coverPreview').textContent || '';
    if (!resume && !cover) return alert('Generate resume and cover letter first.');
    try {
      const resp = await fetch('/api/download-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resume, coverLetter: cover, filename: 'smartresume_server.pdf' })
      });
      if (!resp.ok) {
        const text = await resp.text();
        throw new Error('Server PDF failed: ' + text);
      }
      const blob = await resp.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'smartresume_server.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Server PDF error: ' + (err.message || err));
      console.error(err);
    }
  });
  $('saveLocal').addEventListener('click', () => {
    const state = {
      name: $('name').value,
      email: $('email').value,
      phone: $('phone').value,
      summary: $('summary').value,
      experiences: $('experiences').value,
      education: $('education').value,
      skills: $('skills').value,
      jobTitle: $('jobTitle').value,
      tone: $('tone').value,
      language: $('language').value
    };
    localStorage.setItem('smartresume_draft', JSON.stringify(state));
    alert('Saved locally.');
  });
  $('loadLocal').addEventListener('click', () => {
    const raw = localStorage.getItem('smartresume_draft');
    if (!raw) return alert('No saved draft found.');
    const s = JSON.parse(raw);
    $('name').value = s.name || '';
    $('email').value = s.email || '';
    $('phone').value = s.phone || '';
    $('summary').value = s.summary || '';
    $('experiences').value = s.experiences || '';
    $('education').value = s.education || '';
    $('skills').value = s.skills || '';
    $('jobTitle').value = s.jobTitle || '';
    $('tone').value = s.tone || 'professional';
    $('language').value = s.language || 'English';
    alert('Loaded draft.');
  });
  if (!localStorage.getItem('smartresume_seen_demo')) {
    $('name').value = 'Jane Doe';
    $('email').value = 'jane@example.com';
    $('phone').value = '+63 912 3456 789';
    $('summary').value = 'Product-focused software engineer with 3+ years building user-facing web apps.';
    $('experiences').value = 'Frontend Developer | ACME Corp | 2021 - Present | Built responsive UI components using React\nJunior Dev | Startup Inc | 2019 - 2021 | Assisted in building REST APIs';
    $('education').value = 'BSc Computer Science | State University | 2019 | Graduated with honors';
    $('skills').value = 'JavaScript, React, Node.js, SQL';
    localStorage.setItem('smartresume_seen_demo', '1');
  }
})();
