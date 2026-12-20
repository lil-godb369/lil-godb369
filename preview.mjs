import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const PORT = 4173;
const CARDS_DIR = path.resolve('cards');

const MIME = {
  '.svg': 'image/svg+xml; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function buildHtml() {
  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Profile README Preview — lil-godb369</title>
  <style>
    :root { --bg: #0d1117; --panel: #161b22; --border: #30363d; --text: #e6edf3; --muted: #8b949e; }
    body.light { --bg: #ffffff; --panel: #f6f8fa; --border: #d0d7de; --text: #1f2328; --muted: #656d76; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; background: var(--bg); color: var(--text); transition: background .2s ease, color .2s ease; }
    header { position: sticky; top: 0; z-index: 10; display: flex; align-items: center; justify-content: space-between; padding: 12px 24px; background: var(--panel); border-bottom: 1px solid var(--border); }
    .title { font-size: 14px; font-weight: 600; }
    .subtitle { font-size: 12px; color: var(--muted); }
    .controls { display: flex; gap: 8px; }
    button { cursor: pointer; padding: 7px 14px; border-radius: 8px; border: 1px solid var(--border); background: var(--bg); color: var(--text); font-size: 13px; font-weight: 600; }
    button.active { background: #e7491a; border-color: #e7491a; color: #fff; }
    main { max-width: 896px; margin: 28px auto 60px; padding: 22px; border: 1px solid var(--border); border-radius: 12px; background: var(--bg); }
    .card { margin-bottom: 14px; display: block; width: 100%; height: auto; }
    .row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px; }
    .row img { width: 100%; height: auto; display: block; }
  </style>
</head>
<body>
  <header>
    <div>
      <div class="title">Profile README Preview — @lil-godb369</div>
      <div class="subtitle">Chiều rộng chuẩn GitHub README (850 px) · 8 thẻ SVG Light &amp; Dark</div>
    </div>
    <div class="controls">
      <button id="btn-dark" class="active">Dark mode</button>
      <button id="btn-light">Light mode</button>
    </div>
  </header>
  <main>
    <img class="card" data-name="hero" src="/cards/hero-dark.svg" alt="hero" />
    <img class="card" data-name="git-log" src="/cards/git-log-dark.svg" alt="git-log" />
    <img class="card" data-name="stack" src="/cards/stack-dark.svg" alt="stack" />
    <div class="row">
      <img data-name="stats" src="/cards/stats-dark.svg" alt="stats" />
      <img data-name="languages" src="/cards/languages-dark.svg" alt="languages" />
    </div>
    <img class="card" data-name="contributions" src="/cards/contributions-dark.svg" alt="contributions" />
    <img class="card" data-name="projects" src="/cards/projects-dark.svg" alt="projects" />
    <img class="card" data-name="footer" src="/cards/footer-dark.svg" alt="footer" />
  </main>
  <script>
    const setMode = (mode) => {
      document.body.classList.toggle('light', mode === 'light');
      document.getElementById('btn-dark').classList.toggle('active', mode === 'dark');
      document.getElementById('btn-light').classList.toggle('active', mode === 'light');
      document.querySelectorAll('img[data-name]').forEach((img) => {
        img.src = '/cards/' + img.dataset.name + '-' + mode + '.svg?v=' + Date.now();
      });
    };
    document.getElementById('btn-dark').onclick = () => setMode('dark');
    document.getElementById('btn-light').onclick = () => setMode('light');
  </script>
</body>
</html>`;
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath === '/' || urlPath === '/index.html') {
    res.writeHead(200, { 'Content-Type': MIME['.html'] });
    res.end(buildHtml());
    return;
  }
  if (urlPath.startsWith('/cards/')) {
    const file = path.join(CARDS_DIR, path.basename(urlPath));
    if (fs.existsSync(file)) {
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
      return;
    }
  }
  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, () => {
  console.log(`Profile README preview running at http://localhost:${PORT}`);
});
