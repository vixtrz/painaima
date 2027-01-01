import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ARTIFACT_DIR =
  '/home/ottery/.gemini/antigravity/brain/265330a3-d237-4819-932a-f7295d8f8aec/verify-shots';
const TIMELINE_PATH = '/home/ottery/workspace/maps-timeline/Timeline.json';
mkdirSync(ARTIFACT_DIR, { recursive: true });

// 1. Start vite preview on 127.0.0.1:4179
const preview = spawn(
  './node_modules/.bin/vite',
  ['preview', '--host', '127.0.0.1', '--port', '4179', '--strictPort'],
  {
    cwd: '/home/ottery/workspace/painaima',
    stdio: 'pipe',
  },
);

await new Promise((res, rej) => {
  const timer = setTimeout(() => rej(new Error('vite preview timeout')), 10000);
  preview.stdout.on('data', (d) => {
    if (String(d).includes('4179')) {
      clearTimeout(timer);
      res();
    }
  });
});

// 2. Launch isolated headless Chrome on dynamic CDP port
const profileDir = path.join(tmpdir(), `painaima-e2e-${Date.now()}`);
const chrome = spawn(
  '/usr/bin/google-chrome',
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--remote-debugging-port=9244',
    `--user-data-dir=${profileDir}`,
    '--window-size=390,844',
    '--force-device-scale-factor=2',
    'about:blank',
  ],
  { stdio: 'pipe' },
);

async function waitForCdp() {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch('http://127.0.0.1:9244/json/list');
      const pages = await r.json();
      const page = pages.find((p) => p.type === 'page');
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('CDP failed to start');
}

const wsUrl = await waitForCdp();
const ws = new WebSocket(wsUrl);
await new Promise((res) => ws.addEventListener('open', res, { once: true }));

let msgId = 1;
const pending = new Map();
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(msg.error.message));
    else resolve(msg.result);
  }
});

function cdp(method, params = {}) {
  const id = msgId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function evalJs(expression) {
  const res = await cdp('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (res.exceptionDetails) {
    throw new Error(res.exceptionDetails.text || JSON.stringify(res.exceptionDetails));
  }
  return res.result?.value;
}

async function shot(name, fullPage = false) {
  const opts = { format: 'png' };
  if (fullPage) opts.captureBeyondViewport = true;
  const { data } = await cdp('Page.captureScreenshot', opts);
  const p = path.join(ARTIFACT_DIR, name);
  writeFileSync(p, Buffer.from(data, 'base64'));
  console.log('Shot saved:', p);
}

try {
  await cdp('Page.enable');
  await cdp('DOM.enable');
  await cdp('Runtime.enable');
  await cdp('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true,
  });

  await cdp('Page.navigate', { url: 'http://127.0.0.1:4179/' });
  await sleep(1800);
  await evalJs('document.fonts.ready');
  await sleep(400);

  await shot('01-upload.png', true);

  // Switch tab to Android and capture quickly? No, keep flow fast — verify Android SVG too!
  await evalJs(`Array.from(document.querySelectorAll('[role="tab"]')).find(b => b.innerText.includes('Android'))?.click()`);
  await sleep(300);
  await shot('01-upload-android.png', true);
  await evalJs(`Array.from(document.querySelectorAll('[role="tab"]')).find(b => b.innerText.includes('iPhone'))?.click()`);
  await sleep(250);

  // Upload real 61MB Timeline.json via DOM.setFileInputFiles
  const { root } = await cdp('DOM.getDocument', { depth: -1 });
  const { nodeId } = await cdp('DOM.querySelector', {
    nodeId: root.nodeId,
    selector: 'input[type="file"]',
  });
  await cdp('DOM.setFileInputFiles', { nodeId, files: [TIMELINE_PATH] });

  // Wait for Trivia screen to appear (Worker parses 61MB file!)
  let triviaReady = false;
  for (let i = 0; i < 40; i++) {
    await sleep(300);
    const txt = await evalJs('document.body.innerText');
    if (txt.includes('ข้อ 1 จาก 5')) {
      triviaReady = true;
      break;
    }
  }
  if (!triviaReady) {
    throw new Error('Trivia screen did not appear. Text: ' + (await evalJs('document.body.innerText')));
  }
  await sleep(450);

  // Answer all 5 questions (capture Q1 revealed state too!)
  for (let q = 1; q <= 5; q++) {
    const qText = await evalJs('document.querySelector("h1")?.innerText || ""');
    console.log(`Q${q}:`, qText);
    // Click first choice button inside main
    await evalJs(`document.querySelectorAll('main button')[0]?.click()`);
    await sleep(450);
    if (q === 1 || q === 3) {
      await shot(`03-trivia-q${q}.png`);
    }
    // Click next / finish CTA
    await evalJs(`(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const next = btns.find(b => b.innerText.includes('ไปข้อต่อไป') || b.innerText.includes('ดูสรุปทั้งปี'));
      next?.click();
    })()`);
    await sleep(450);
  }

  // Wait for Result animations + count-up + canvas render to finish
  await sleep(2000);
  await shot('04-result-default.png', true);

  // Extract full-res 1080x1920 PNG from Canvas (default)
  const cardDefaultB64 = await evalJs(
    `document.querySelector('canvas').toDataURL('image/png').replace(/^data:image\\/png;base64,/, '')`,
  );
  writeFileSync(path.join(ARTIFACT_DIR, '05-card-1080x1920-default.png'), Buffer.from(cardDefaultB64, 'base64'));
  console.log('Saved full-res 1080x1920 default card!');

  // Toggle Privacy Switch ON ("ซ่อนชื่อสถานที่บนการ์ด")
  await evalJs(`document.querySelector('button[role="switch"]')?.click()`);
  await sleep(1000);
  await shot('04-result-privacy.png', true);

  const cardPrivacyB64 = await evalJs(
    `document.querySelector('canvas').toDataURL('image/png').replace(/^data:image\\/png;base64,/, '')`,
  );
  writeFileSync(path.join(ARTIFACT_DIR, '05-card-1080x1920-privacy.png'), Buffer.from(cardPrivacyB64, 'base64'));
  console.log('Saved full-res 1080x1920 privacy card!');

  const dims = await evalJs(`(() => { const c = document.querySelector('canvas'); return [c.width, c.height]; })()`);
  console.log('Canvas dimensions:', dims);
} finally {
  ws.close();
  chrome.kill();
  preview.kill();
  await sleep(300);
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
}
