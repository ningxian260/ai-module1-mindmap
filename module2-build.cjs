const fs = require('node:fs');

const page = 'public/index.html';
const html = fs.readFileSync(page, 'utf8');
const end = html.toLowerCase().lastIndexOf('</body>');
if (end < 0) throw new Error('Unable to locate the Module 1 page body.');

const entry = `<script>
(() => {
  const mapButton = document.querySelector('#mapBtn');
  const link = document.createElement('a');
  link.href = '/module2/';
  link.textContent = '模組二 · 機器學習';
  link.style.cssText = 'display:inline-block;color:#bfeaff;background:#173454;border:1px solid #507797;border-radius:8px;padding:6px 10px;text-decoration:none;white-space:nowrap';
  if (mapButton) mapButton.before(link);
  else document.body.prepend(link);
})();
</script>`;
fs.writeFileSync(page, html.slice(0, end) + entry + html.slice(end));
fs.mkdirSync('public/module2', { recursive: true });
fs.copyFileSync('module2.html', 'public/module2/index.html');

