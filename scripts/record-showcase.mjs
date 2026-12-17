#!/usr/bin/env node
/**
 * Automated 9:16 & 16:9 Showcase Video Recorder + FFmpeg Composer for Festive Card Studio.
 *
 * Audio policy:
 *   - Strips any original capture audio track completely.
 *   - Main outputs play ONLY "Jingle Bells" (《铃儿响叮当》) cleanly from start to finish (or custom --bgm).
 *   - Also exports a clean silent 9:16 MP4 (`*-mute.mp4`) with zero audio track for manual editing.
 *
 * Usage:
 *   npm run record:showcase
 *   node scripts/record-showcase.mjs --mode single --tpl cyber-holo-tree
 *   node scripts/record-showcase.mjs --mode switch-reel --bgm /path/to/jingle-bells.mp3
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { writeFestiveBgmWav } from './synth-bgm-wav.mjs';

const ROOT_DIR = process.cwd();
const RENDERS_DIR = path.join(ROOT_DIR, 'renders');
const TMP_DIR = path.join(ROOT_DIR, 'tmp', `rec-${Date.now().toString(36)}`);

const args = process.argv.slice(2);
const readArg = (name, fallback = '') => {
  const idx = args.indexOf(`--${name}`);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
};
const hasFlag = (name) => args.includes(`--${name}`);

const MODE = readArg('mode', 'switch-reel'); // 'switch-reel' | 'single'
const SINGLE_TPL = readArg('tpl', 'cyber-holo-tree');
const CUSTOM_BGM = readArg('bgm', '');
const HOOK_TEXT = readArg('hook', '把祝福挂在 3D 圣诞树上');
const SKIP_LANDSCAPE = hasFlag('no-landscape');
const PORT = Number(readArg('port', '4179'));

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
].filter(Boolean);

const FONT_CANDIDATES = [
  '/System/Library/Fonts/STHeiti Medium.ttc',
  '/System/Library/Fonts/PingFang.ttc',
  '/System/Library/Fonts/Supplemental/Songti.ttc',
  '/Library/Fonts/Arial Unicode.ttf',
];

function findExistingPath(candidates) {
  return candidates.find((p) => p && fs.existsSync(p)) || '';
}

function escapeDrawtext(text) {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/:/g, '\\:')
    .replace(/'/g, "\\'")
    .replace(/%/g, '\\%');
}

function runCommandOrThrow(bin, cmdArgs, label) {
  const res = spawnSync(bin, cmdArgs, { stdio: 'inherit', cwd: ROOT_DIR });
  if (res.status !== 0) {
    throw new Error(`${label} failed with exit code ${res.status}`);
  }
}

function probeDurationSec(videoPath) {
  const res = spawnSync(
    'ffprobe',
    [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      videoPath,
    ],
    { encoding: 'utf8' }
  );
  const val = parseFloat((res.stdout || '').trim());
  return Number.isFinite(val) && val > 0 ? val : 32;
}

async function waitForServer(url, timeoutMs = 15000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Preview server did not become ready at ${url}`);
}

/**
 * Injects a crisp luminous touch ripple into the page so every card click & switch is visible.
 */
async function injectTouchRippleOverlay(page) {
  await page.evaluate(() => {
    const style = document.createElement('style');
    style.textContent = `
      .rec-touch-ripple {
        position: fixed;
        width: 48px;
        height: 48px;
        margin-left: -24px;
        margin-top: -24px;
        border-radius: 50%;
        border: 2.5px solid rgba(255, 224, 150, 0.95);
        background: radial-gradient(circle, rgba(255, 232, 174, 0.58), rgba(255, 168, 92, 0));
        pointer-events: none;
        z-index: 99999;
        transform: scale(0.35);
        opacity: 1;
        transition: transform 440ms cubic-bezier(0.2, 0.85, 0.25, 1), opacity 440ms ease;
      }
      .rec-touch-ripple--go {
        transform: scale(1.7);
        opacity: 0;
      }
    `;
    document.head.appendChild(style);
    document.addEventListener(
      'pointerdown',
      (e) => {
        const el = document.createElement('div');
        el.className = 'rec-touch-ripple';
        el.style.left = `${e.clientX}px`;
        el.style.top = `${e.clientY}px`;
        document.body.appendChild(el);
        requestAnimationFrame(() => el.classList.add('rec-touch-ripple--go'));
        setTimeout(() => el.remove(), 500);
      },
      { passive: true }
    );
  });
}

async function smoothDrag(page, fromX, fromY, toX, toY, steps = 26, pauseMs = 22) {
  await page.mouse.move(fromX, fromY);
  await page.mouse.down();
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    await page.mouse.move(fromX + (toX - fromX) * ease, fromY + (toY - fromY) * ease);
    await page.waitForTimeout(pauseMs);
  }
  await page.mouse.up();
}

async function smoothHoverFigureEight(page, cx, cy, rx, ry, durationMs = 2400) {
  const steps = 40;
  const stepMs = Math.round(durationMs / steps);
  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * Math.PI * 2;
    const x = cx + Math.sin(theta) * rx;
    const y = cy + Math.sin(theta * 2) * ry * 0.65;
    await page.mouse.move(x, y);
    await page.waitForTimeout(stepMs);
  }
}

/**
 * Full multi-card interactive choreography across Top 3 templates:
 * 1) 赛博树: Open -> Spin -> Pulse -> Open 3 hanging photo cards (spin-zoom & flip!) -> Explode tree into full blessing card -> Re-form tree
 * 2) 镭射卡: Tilt rainbow foil -> Switch 2 foil finishes -> Flip to full back blessing letter -> Confetti -> Flip front
 * 3) 烟花夜: Full glass blessing card -> Multi-salvo fireworks -> Pure unobstructed fireworks sky -> Restore blessing card
 */
async function runSwitchReelChoreography(page) {
  await injectTouchRippleOverlay(page);
  // Brief crisp envelope intro (WebGL & textures are already warmed up before recorder started!)
  await page.waitForTimeout(650);

  // ================= 1. 赛博霓虹粒子树 (cyber-holo-tree) =================
  console.log('🎬 [1/3] 拆封进入：赛博霓虹粒子树（含多张挂件照旋转放大 + 炸散星海贺卡）');
  await page.locator('.open-trigger-btn').click();
  await page.waitForTimeout(2100);

  // Smooth 3D drag rotation
  await smoothDrag(page, 140, 480, 390, 465, 26, 22);
  await page.waitForTimeout(450);

  // Trigger Cyber Energy Pulse Wave
  const pulseBtn = page.getByRole('button', { name: /能量脉冲波/ });
  if (await pulseBtn.isVisible()) {
    await pulseBtn.click();
    await page.waitForTimeout(1350);
  }

  // Click Hanging Photo Ornaments -> browse 3 complete cards with 360° spin-zoom & back flip!
  const ornamentBtn = page.getByRole('button', { name: /挂件照/ });
  if (await ornamentBtn.isVisible()) {
    await ornamentBtn.click();
    await page.locator('.ornament-spin-perspective').waitFor({ state: 'visible', timeout: 4000 });
    // Card 1: Full front view after 360° spin-in
    await page.waitForTimeout(1550);
    // Card 1: Flip to show complete back memory note
    await page.locator('.ornament-spin-perspective').click();
    await page.waitForTimeout(1500);

    // Card 2: Click Next -> 360° spin-zoom in
    await page.getByRole('button', { name: /下一张/ }).click();
    await page.waitForTimeout(1450);

    // Card 3: Click Next -> 360° spin-zoom in + flip to back note
    await page.getByRole('button', { name: /下一张/ }).click();
    await page.waitForTimeout(1350);
    await page.locator('.ornament-spin-perspective').click();
    await page.waitForTimeout(1350);

    // Return photo ornament back to the 3D tree
    await page.locator('.ornament-close-btn').click();
    await page.waitForTimeout(650);
  }

  // Click "炸散星海 · 展开贺卡" -> reveal the COMPLETE blessing letter card over cosmic stardust!
  const expandCardBtn = page.getByRole('button', { name: /炸散星海/ });
  if (await expandCardBtn.isVisible()) {
    await expandCardBtn.click();
    await page.waitForTimeout(2300);
    // Swirl particles back into the 3D tree cleanly
    const reformBtn = page.getByRole('button', { name: /聚回/ });
    if (await reformBtn.isVisible()) {
      await reformBtn.click();
      await page.waitForTimeout(1150);
    }
  }

  // ================= 2. 3D 镭射烫金藏卡 (holo-collectible) =================
  console.log('🎬 [2/3] 点击切换：3D 镭射烫金藏卡（3种镀层 + 完整双面翻转祝福信）');
  await page.locator('.tpl-switch-chip', { hasText: '镭射卡' }).click();
  await page.locator('.holo-card-3d').waitFor({ state: 'visible', timeout: 5000 });
  await page.waitForTimeout(850);

  // Foil 1: Rainbow Prism shimmer sweep
  await smoothHoverFigureEight(page, 270, 470, 155, 130, 2200);

  // Foil 2: Switch to Galaxy sparkle & sweep
  const foilBtn = page.locator('.tpl-ghost-pill', { hasText: /全息彩虹|星河碎钻|鎏金蚀刻/ });
  if (await foilBtn.isVisible()) {
    await foilBtn.click();
    await smoothHoverFigureEight(page, 270, 470, 145, 120, 1500);
    // Foil 3: Switch to Gold Etch & quick sweep
    await foilBtn.click();
    await smoothHoverFigureEight(page, 270, 470, 135, 110, 1300);
  }

  // Flip card to show COMPLETE back blessing stationery cleanly
  await page.getByRole('button', { name: /翻转查看手写祝福/ }).click();
  await page.waitForTimeout(2500);

  // Flip back to gleaming front collectible card
  await page.getByRole('button', { name: /翻回正面镭射卡/ }).click();
  await page.waitForTimeout(1050);

  // ================= 3. 璀璨烟花夜空 (fireworks-cinema) =================
  console.log('🎬 [3/3] 点击切换：璀璨烟花夜空（完整玻璃祝福信 + 连放烟花 + 纯赏烟花）');
  await page.locator('.tpl-switch-chip', { hasText: '烟花夜' }).click();
  await page.waitForTimeout(2300);

  // Launch grand salvo + tap sky
  const salvoBtn = page.getByRole('button', { name: /连放璀璨烟花/ });
  if (await salvoBtn.isVisible()) {
    await salvoBtn.click();
    await page.waitForTimeout(1300);
  }
  await page.mouse.click(145, 255);
  await page.waitForTimeout(550);
  await page.mouse.click(395, 240);
  await page.waitForTimeout(950);

  // Toggle "纯赏烟花" to showcase unobstructed full-sky fireworks burst
  const pureSkyBtn = page.getByRole('button', { name: /纯赏烟花/ });
  if (await pureSkyBtn.isVisible()) {
    await pureSkyBtn.click();
    await page.waitForTimeout(550);
    if (await salvoBtn.isVisible()) {
      await salvoBtn.click();
    }
    await page.waitForTimeout(1900);
    // Restore complete blessing card for the warm closing shot
    const showBlessingBtn = page.getByRole('button', { name: /显示祝福/ });
    if (await showBlessingBtn.isVisible()) {
      await showBlessingBtn.click();
      await page.waitForTimeout(1800);
    }
  }
}

async function runSingleAutoplayChoreography(page, tpl) {
  console.log(`🎬 录屏单模板自动演示：${tpl}`);
  await page.waitForTimeout(12000);
}

/**
 * Zero-backpressure CDP screencast recorder:
 * - Immediately ACKs every frame so Chrome never stalls waiting for FFmpeg stdin.
 * - Records real compositor timestamps and builds a smooth FFmpeg concat timeline
 *   (clamping any single anomalous compositor hitch so the final video never freezes).
 */
async function startCdpRecorder(page, rawMp4Path) {
  const cdp = await page.context().newCDPSession(page);
  const framesDir = path.join(TMP_DIR, 'frames');
  fs.mkdirSync(framesDir, { recursive: true });

  const frames = [];
  const pendingWrites = [];
  let stopped = false;

  cdp.on('Page.screencastFrame', ({ data, sessionId, metadata }) => {
    if (stopped) return;
    // ACK immediately BEFORE writing so Chrome streams at full native framerate
    void cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});

    const idx = frames.length;
    const ts =
      typeof metadata?.timestamp === 'number' && metadata.timestamp > 0
        ? metadata.timestamp
        : Date.now() / 1000;
    const frameFile = path.join(framesDir, `f_${String(idx).padStart(5, '0')}.jpg`);
    frames.push({ file: frameFile, ts });

    pendingWrites.push(fs.promises.writeFile(frameFile, Buffer.from(data, 'base64')));
  });

  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 94,
    maxWidth: 1080,
    maxHeight: 1920,
    everyNthFrame: 1,
  });

  return {
    async stop() {
      stopped = true;
      try {
        await cdp.send('Page.stopScreencast');
      } catch {
        // ignore
      }
      await Promise.all(pendingWrites);

      if (frames.length < 2) {
        throw new Error('CDP 捕获帧数不足，无法合成视频。');
      }

      // Build FFmpeg concat list with real timestamps + freeze clamp (<= 0.16s per frame)
      let maxRawGapMs = 0;
      const lines = [];
      for (let i = 0; i < frames.length; i++) {
        const nextTs = i + 1 < frames.length ? frames[i + 1].ts : frames[i].ts + 0.033;
        const rawGap = Math.max(0.012, nextTs - frames[i].ts);
        if (rawGap * 1000 > maxRawGapMs) maxRawGapMs = rawGap * 1000;
        const safeDur = Math.min(rawGap, 0.085);
        lines.push(`file '${frames[i].file.replace(/'/g, "'\\''")}'`);
        lines.push(`duration ${safeDur.toFixed(4)}`);
      }
      // FFmpeg concat demuxer requires repeating the final file entry
      lines.push(`file '${frames[frames.length - 1].file.replace(/'/g, "'\\''")}'`);

      const concatPath = path.join(TMP_DIR, 'frames.ffconcat');
      fs.writeFileSync(concatPath, `${lines.join('\n')}\n`, 'utf8');

      runCommandOrThrow(
        'ffmpeg',
        [
          '-y',
          '-f',
          'concat',
          '-safe',
          '0',
          '-i',
          concatPath,
          '-an',
          '-vf',
          'fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2',
          '-c:v',
          'libx264',
          '-preset',
          'veryfast',
          '-crf',
          '16',
          '-pix_fmt',
          'yuv420p',
          rawMp4Path,
        ],
        'FFmpeg concat frame assembly'
      );

      console.log(`📊 帧流流畅度检测：总捕获 ${frames.length} 帧，最大原始帧间隔 ${Math.round(maxRawGapMs)}ms`);
      return frames.length;
    },
  };
}

function composeFinalVideos({ rawVideoPath, audioPath, outputBaseName }) {
  const fontPath = findExistingPath(FONT_CANDIDATES);
  const muteVerticalOut = path.join(RENDERS_DIR, `${outputBaseName}-9x16-mute.mp4`);
  const verticalOut = path.join(RENDERS_DIR, `${outputBaseName}-9x16.mp4`);
  const landscapeOut = path.join(RENDERS_DIR, `${outputBaseName}-16x9.mp4`);

  // Opening hook cleanly framed at top during initial 1.65s without blocking the 3D tree or cards
  const hookFilter = fontPath
    ? `,drawtext=fontfile='${fontPath}':text='${escapeDrawtext(HOOK_TEXT)}':fontcolor=0xFFF5DC:fontsize=44:box=1:boxcolor=0x120B08@0.74:boxborderw=18:x=(w-text_w)/2:y=190:enable='between(t,0.0,1.65)'`
    : '';

  // 1. Clean 9:16 vertical MP4 WITHOUT any audio track (pure visual master)
  console.log('🎞️ FFmpeg 输出无音轨 9:16 竖屏母版...');
  runCommandOrThrow(
    'ffmpeg',
    [
      '-y',
      '-i',
      rawVideoPath,
      '-an',
      '-vf',
      `scale=1080:1920:flags=lanczos,fps=30${hookFilter}`,
      '-c:v',
      'libx264',
      '-preset',
      'medium',
      '-crf',
      '19',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      muteVerticalOut,
    ],
    'FFmpeg 9:16 mute master'
  );

  // 2. Final 9:16 vertical MP4 with ONLY Jingle Bells (《铃儿响叮当》) audio track
  console.log('🎵 混入纯《铃儿响叮当》配乐 → 生成 9:16 竖屏成品...');
  runCommandOrThrow(
    'ffmpeg',
    [
      '-y',
      '-i',
      muteVerticalOut,
      '-i',
      audioPath,
      '-map',
      '0:v:0',
      '-map',
      '1:a:0',
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-shortest',
      '-movflags',
      '+faststart',
      verticalOut,
    ],
    'FFmpeg 9:16 Jingle Bells mux'
  );

  let createdLandscape = null;
  if (!SKIP_LANDSCAPE) {
    console.log('🎞️ FFmpeg 合成 16:9 横屏版（纯《铃儿响叮当》配乐）...');
    const sideText = fontPath
      ? `,drawtext=fontfile='${fontPath}':text='Festive Card Studio':fontcolor=0xFFE3A4:fontsize=48:x=88:y=360,drawtext=fontfile='${fontPath}':text='${escapeDrawtext(HOOK_TEXT)}':fontcolor=0xFFFFFF:fontsize=30:x=88:y=436,drawtext=fontfile='${fontPath}':text='赛博树挂照 · 镭射藏卡 · 璀璨烟花':fontcolor=0xE8D8C4:fontsize=26:x=88:y=504,drawtext=fontfile='${fontPath}':text='微信直开 · 定制姓名/照片/短链':fontcolor=0xFFD782:fontsize=24:x=88:y=566`
      : '';

    runCommandOrThrow(
      'ffmpeg',
      [
        '-y',
        '-i',
        muteVerticalOut,
        '-i',
        audioPath,
        '-filter_complex',
        `[0:v]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,gblur=sigma=32,eq=brightness=-0.18:saturation=1.15[bg];[0:v]scale=-2:980:flags=lanczos[fg];[bg][fg]overlay=x=1180:y=(H-h)/2,fps=30${sideText}[outv]`,
        '-map',
        '[outv]',
        '-map',
        '1:a:0',
        '-c:v',
        'libx264',
        '-preset',
        'medium',
        '-crf',
        '20',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-shortest',
        '-movflags',
        '+faststart',
        landscapeOut,
      ],
      'FFmpeg 16:9 landscape render'
    );
    createdLandscape = landscapeOut;
  }

  return { muteVerticalOut, verticalOut, landscapeOut: createdLandscape };
}

async function main() {
  const chromePath = findExistingPath(CHROME_CANDIDATES);
  if (!chromePath) {
    throw new Error(
      '未找到本机 Chrome 浏览器，请设置 CHROME_PATH 环境变量或安装 Google Chrome。'
    );
  }

  fs.mkdirSync(RENDERS_DIR, { recursive: true });
  fs.mkdirSync(TMP_DIR, { recursive: true });

  console.log('📦 构建最新静态产物 dist/...');
  runCommandOrThrow('npm', ['run', 'build'], 'Vite production build');

  const previewProc = spawn(
    'npx',
    ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
    { cwd: ROOT_DIR, stdio: 'pipe' }
  );

  const baseUrl = `http://127.0.0.1:${PORT}`;
  let browser;

  try {
    await waitForServer(baseUrl);
    console.log(`🚀 本地预览服务就绪: ${baseUrl}`);

    const gpuArgs =
      process.platform === 'darwin'
        ? ['--enable-webgl', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=metal']
        : ['--enable-webgl', '--ignore-gpu-blocklist', '--use-gl=angle', '--enable-unsafe-swiftshader'];

    browser = await chromium.launch({
      executablePath: chromePath,
      headless: true,
      args: [...gpuArgs, '--mute-audio', '--hide-scrollbars'],
    });

    // Exact 9:16 mobile viewport (< 560px breakpoint) for sharp integer 2x scaling to 1080x1920
    const context = await browser.newContext({
      viewport: { width: 540, height: 960 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });

    const page = await context.newPage();
    // Navigate & fully warm up Three.js WebGL shaders, particles, and ornament CanvasTextures
    // BEFORE starting CDP screencast — eliminates both white frame AND 0–2s particle stutter!
    const entryUrl =
      MODE === 'single'
        ? `${baseUrl}/?autoplay=1&tpl=${encodeURIComponent(SINGLE_TPL)}`
        : `${baseUrl}/?tpl=cyber-holo-tree&bgm=jingle-bells`;
    await page.goto(entryUrl, { waitUntil: 'networkidle' });
    await page.locator('.tpl-stardust-canvas canvas').waitFor({ state: 'attached', timeout: 10000 }).catch(() => {});
    // Let WebGL compile shaders & render 35 smooth warm-up frames before frame 0 is recorded
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          let count = 0;
          const step = () => {
            count += 1;
            if (count >= 35) resolve();
            else requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        })
    );
    await page.waitForTimeout(500);

    const rawVideoPath = path.join(TMP_DIR, 'raw-capture.mp4');
    const recorder = await startCdpRecorder(page, rawVideoPath);

    if (MODE === 'single') {
      await runSingleAutoplayChoreography(page, SINGLE_TPL);
    } else {
      await runSwitchReelChoreography(page);
    }

    const frameCount = await recorder.stop();
    await context.close();
    const durationSec = probeDurationSec(rawVideoPath);
    console.log(
      `✅ 无音轨原始录屏完成 (${durationSec.toFixed(1)}s, 捕获 ${frameCount} 帧): ${rawVideoPath}`
    );

    const audioPath =
      CUSTOM_BGM && fs.existsSync(CUSTOM_BGM)
        ? CUSTOM_BGM
        : writeFestiveBgmWav(path.join(TMP_DIR, 'jingle-bells-only.wav'), durationSec);

    const outputBaseName =
      MODE === 'single'
        ? `showcase-${SINGLE_TPL}`
        : 'showcase-top3-switch-reel';

    const { muteVerticalOut, verticalOut, landscapeOut } = composeFinalVideos({
      rawVideoPath,
      audioPath,
      outputBaseName,
    });

    console.log('\n🎉 展示短视频自动合成完成（全程仅《铃儿响叮当》配乐）：');
    console.log(`   📱 9:16 竖屏成品 (含《铃儿响叮当》): ${verticalOut}`);
    console.log(`   🔇 9:16 竖屏纯无音轨母版:            ${muteVerticalOut}`);
    if (landscapeOut) {
      console.log(`   🖥️ 16:9 横屏成品 (含《铃儿响叮当》): ${landscapeOut}`);
    }
    console.log('');
  } finally {
    if (browser) await browser.close();
    previewProc.kill('SIGTERM');
    fs.rmSync(TMP_DIR, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('❌ 录屏合成失败:', err);
  process.exit(1);
});
