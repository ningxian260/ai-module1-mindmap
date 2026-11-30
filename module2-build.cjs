const fs = require('node:fs');

const page = 'public/index.html';
const html = fs.readFileSync(page);
const end = html.lastIndexOf('</body>');
if (end < 0) throw new Error('Missing Module 1 body.');
const menu = Buffer.from("<script>\n(() => {\n  const anchor = document.getElementById('mapBtn');\n  const nav = document.createElement('nav');\n  nav.setAttribute('aria-label', '切換模組');\n  nav.style.cssText = 'display:inline-flex;gap:4px;align-items:center;white-space:nowrap';\n  for (const [label,href,current] of [['模組一','/',true],['模組二','/module2/',false]]) {\n    const link = document.createElement('a');\n    link.href = href;\n    link.textContent = label;\n    link.style.cssText = 'padding:5px 9px;border-radius:6px;border:1px solid #cbd9e7;text-decoration:none;font-weight:700;background:'+(current?'#163658;color:white':'white;color:#183049');\n    if (current) link.setAttribute('aria-current','page');\n    nav.append(link);\n  }\n  if (anchor) anchor.before(nav);\n  else document.body.prepend(nav);\n})();\n</script>");
fs.writeFileSync(page, Buffer.concat([html.subarray(0, end), menu, html.subarray(end)]));
fs.mkdirSync('public/module2', { recursive: true });
fs.copyFileSync('module2.html', 'public/module2/index.html');
