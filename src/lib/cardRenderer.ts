import { formatDistanceComparison } from './trivia';
import type { AnalysisResult, TravelMode } from './types';

export interface RenderCardOptions {
  result: AnalysisResult;
  answers: boolean[];
  hideLocation: boolean;
  /** Optional production site URL to display cleanly in the footer once deployed */
  prodUrl?: string;
}

const CARD_W = 1080;
const CARD_H = 1920;
const FONT = '"Playpen Sans Thai", sans-serif';

// Richer vintage luggage-sticker travel poster palette for IG Story
const COLORS = {
  bg: '#FBF6EC',
  card: '#FFFFFF',
  sand: '#F2ECE0',
  ink: '#1C1917',
  muted: '#6B655F',
  accent: '#B84A32',
  sage: '#2F6F54',
  sageSoft: '#E4F1EA',
  border: 'rgba(28, 25, 23, 0.08)',
};

const TILE_THEMES = [
  { bg: '#FCEAE2', border: 'rgba(184, 74, 50, 0.22)', icon: '#B84A32' }, // Terracotta Blush
  { bg: '#E4F1EA', border: 'rgba(47, 111, 84, 0.22)', icon: '#2F6F54' }, // Vintage Sage Mist
  { bg: '#FCF2D9', border: 'rgba(166, 110, 27, 0.24)', icon: '#A66E1B' }, // Warm Ochre Butter
  { bg: '#E4EFF7', border: 'rgba(45, 93, 123, 0.22)', icon: '#2D5D7B' }, // Vintage Slate Sky
] as const;

function getShortScoreWord(score: number): string {
  if (score >= 5) return 'จำเป๊ะมาก';
  if (score === 4) return 'แม่นอยู่';
  if (score === 3) return 'พอจำได้';
  if (score >= 1) return 'เริ่มเลือนๆ';
  return 'ลืมหมดเลย';
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 2,
): number {
  const segments: string[] = [];
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const seg = new Intl.Segmenter('th', { granularity: 'word' });
    for (const part of seg.segment(text)) {
      segments.push(part.segment);
    }
  } else {
    segments.push(...text.split(/(?=\s)|(?<=\s)/));
  }

  const lines: string[] = [];
  let current = '';
  for (const token of segments) {
    const candidate = current + token;
    if (ctx.measureText(candidate).width > maxWidth && current.trim().length > 0) {
      lines.push(current.trim());
      current = token.trimStart();
    } else {
      current = candidate;
    }
  }
  if (current.trim().length > 0) lines.push(current.trim());

  const finalLines = lines.slice(0, maxLines);
  finalLines.forEach((line, idx) => {
    ctx.fillText(line, centerX, startY + idx * lineHeight);
  });
  return startY + finalLines.length * lineHeight;
}

type GlyphKind =
  | 'map'
  | 'car'
  | 'pin'
  | 'home'
  | 'globe'
  | 'compass'
  | 'check'
  | 'airplane'
  | 'train'
  | 'motorcycle'
  | 'walking'
  | 'bus'
  | 'bicycle';

function modeToGlyph(mode: TravelMode): GlyphKind {
  switch (mode) {
    case 'FLYING':
      return 'airplane';
    case 'IN_SUBWAY':
    case 'IN_TRAIN':
      return 'train';
    case 'MOTORCYCLING':
      return 'motorcycle';
    case 'CYCLING':
      return 'bicycle';
    case 'IN_BUS':
      return 'bus';
    case 'WALKING':
      return 'walking';
    default:
      return 'car';
  }
}

function drawIconoirGlyph(
  ctx: CanvasRenderingContext2D,
  kind: GlyphKind,
  x: number,
  y: number,
  size: number,
  color: string,
) {
  ctx.save();
  ctx.translate(x, y);
  const scale = size / 24;
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.lineWidth = kind === 'check' ? 2.6 : 1.85;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const strokePaths = (paths: string[]) => {
    for (const d of paths) {
      ctx.stroke(new Path2D(d));
    }
  };

  switch (kind) {
    case 'map':
      strokePaths([
        'M9 19l-5.21 1.737A.6.6 0 013 20.168V5.432a.6.6 0 01.41-.569L9 3m0 16l6 2m-6-2V3m6 18l5.59-1.863a.6.6 0 00.41-.569V3.832a.6.6 0 00-.79-.569L15 5m0 16V5m0 0L9 3',
      ]);
      break;
    case 'car':
      strokePaths([
        'M8 10h8M7 14h1m8 0h1M5 17h14v-5l-2-5H7l-2 5v5zm0 0v2h3v-2m11 0v2h-3v-2',
      ]);
      break;
    case 'pin':
      strokePaths([
        'M20 10c0 4.418-8 12-8 12s-8-7.582-8-12a8 8 0 1116 0z',
        'M12 11a1.5 1.5 0 100-3 1.5 1.5 0 000 3z',
      ]);
      break;
    case 'home':
      strokePaths([
        'M3 9.5L12 4l9 5.5M5 10.5V19a1 1 0 001 1h12a1 1 0 001-1v-8.5',
        'M9.5 20v-5.5a1 1 0 011-1h3a1 1 0 011 1V20',
      ]);
      break;
    case 'globe':
      strokePaths([
        'M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z',
        'M2.5 12h19',
        'M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z',
      ]);
      break;
    case 'compass':
      strokePaths([
        'M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z',
        'M15.5 8.5l-2 5-5 2 2-5 5-2z',
      ]);
      break;
    case 'check':
      strokePaths(['M5 13l4 4L19 7']);
      break;
    case 'airplane':
      strokePaths([
        'M10.5 4.5a1.5 1.5 0 013 0V9l7 4.5v2L13.5 13v4.5l2 1.5v1.5L12 19.5l-3.5 1V19l2-1.5V13L3.5 15.5v-2L10.5 9V4.5z',
      ]);
      break;
    case 'train':
      strokePaths([
        'M7 4h10a2 2 0 012 2v8a3 3 0 01-3 3H8a3 3 0 01-3-3V6a2 2 0 012-2z',
        'M5 11h14M9 14h.01M15 14h.01M8 17l-2 3m10-3l2 3',
      ]);
      break;
    case 'motorcycle':
      strokePaths([
        'M5.5 18a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
        'M18.5 18a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
        'M8 15.5h5l3-5.5h2.5M14 7h2.5l2 3',
        'M6 12l3-2h3.5l1.5 3',
      ]);
      break;
    case 'bicycle':
      strokePaths([
        'M5.5 18a3 3 0 100-6 3 3 0 000 6z',
        'M18.5 18a3 3 0 100-6 3 3 0 000 6z',
        'M5.5 15l4.5-6h5l3.5 6M10 9l2.5 6H5.5M14.5 9l1-2H18',
      ]);
      break;
    case 'bus':
      strokePaths([
        'M6 4h12a2 2 0 012 2v10a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2z',
        'M4 11h16M8 14.5h.01M16 14.5h.01M7 18v2m10-2v2',
      ]);
      break;
    case 'walking':
      strokePaths([
        'M13 6.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3z',
        'M12.5 9l-2 4.5 3 2.5 1 4.5M10.5 13.5l-2 6',
        'M8.5 11.5l3-2.5 3.5 2 2 1',
      ]);
      break;
  }

  ctx.restore();
}

function fitTextSingleLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startPx: number,
  minPx: number,
  weight: number,
): number {
  let px = startPx;
  while (px > minPx) {
    ctx.font = `${weight} ${px}px ${FONT}`;
    if (ctx.measureText(text).width <= maxWidth) return px;
    px -= 2;
  }
  ctx.font = `${weight} ${minPx}px ${FONT}`;
  return minPx;
}

export async function renderShareCard(
  canvas: HTMLCanvasElement,
  options: RenderCardOptions,
): Promise<void> {
  const { result, answers, hideLocation, prodUrl } = options;
  const { stats, character } = result;
  const score = answers.filter(Boolean).length;
  const paddedAnswers = Array.from({ length: 5 }, (_, i) => answers[i] ?? false);

  if (document.fonts) {
    await document.fonts.ready;
  }

  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const [stickerImg, logoImg] = await Promise.all([
    loadImage(character.stickerPath),
    loadImage(`${import.meta.env.BASE_URL}stickers/painaima-logo.png`),
  ]);

  // 1. Full-bleed warm vintage parchment canvas (#FBF6EC)
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Subtle warm corner glows matching vintage travel poster palette
  const g1 = ctx.createRadialGradient(930, 210, 40, 930, 210, 520);
  g1.addColorStop(0, 'rgba(184, 74, 50, 0.06)');
  g1.addColorStop(1, 'rgba(184, 74, 50, 0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  const g2 = ctx.createRadialGradient(140, 1650, 30, 140, 1650, 480);
  g2.addColorStop(0, 'rgba(47, 111, 84, 0.055)');
  g2.addColorStop(1, 'rgba(47, 111, 84, 0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  const PAD_X = 72;

  // 2. Top Header Bar: Left Brand Lockup + Right Vintage "2026 RECAP" Stamp
  const headerY = 92;
  let brandTextX = PAD_X;
  if (logoImg) {
    const lh = 56;
    const lw = (logoImg.width / logoImg.height) * lh;
    ctx.drawImage(logoImg, PAD_X, headerY - 36, lw, lh);
    brandTextX = PAD_X + lw + 14;
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `700 32px ${FONT}`;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText('ไปไหนมา ?', brandTextX, headerY - 6);
  const titleW = ctx.measureText('ไปไหนมา ?').width;
  ctx.font = `500 28px ${FONT}`;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText(`· ${stats.year}`, brandTextX + titleW + 12, headerY - 6);

  // Right clean vintage terracotta stamp pill ("2026 RECAP")
  const stampText = `${stats.year} RECAP`;
  ctx.font = `700 22px ${FONT}`;
  const stampW = ctx.measureText(stampText).width + 48;
  const stampH = 50;
  const stampX = CARD_W - PAD_X - stampW;
  const stampY = headerY - 31;
  roundRectPath(ctx, stampX, stampY, stampW, stampH, 999);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(184, 74, 50, 0.38)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = COLORS.accent;
  ctx.textAlign = 'center';
  ctx.fillText(stampText, stampX + stampW / 2, stampY + stampH / 2 + 1);

  // 3. Central Vintage Luggage Sticker Frame (y = 180..620)
  const frameSize = 440;
  const frameX = (CARD_W - frameSize) / 2;
  const frameY = 184;
  roundRectPath(ctx, frameX, frameY, frameSize, frameSize, 42);
  ctx.fillStyle = COLORS.sand;
  ctx.fill();

  if (stickerImg) {
    const maxDraw = 376;
    const ratio = Math.min(maxDraw / stickerImg.width, maxDraw / stickerImg.height);
    const dw = stickerImg.width * ratio;
    const dh = stickerImg.height * ratio;
    ctx.save();
    ctx.shadowColor = 'rgba(28, 25, 23, 0.14)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 9;
    ctx.drawImage(
      stickerImg,
      frameX + (frameSize - dw) / 2,
      frameY + (frameSize - dh) / 2,
      dw,
      dh,
    );
    ctx.restore();
  }

  // 4. Character Archetype Title + Subtitle + 2-Line Tagline
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `800 68px ${FONT}`;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(character.nameTh, CARD_W / 2, 718);

  ctx.font = `700 26px ${FONT}`;
  ctx.fillStyle = COLORS.accent;
  ctx.fillText(character.nameEn.toUpperCase(), CARD_W / 2, 764);

  ctx.font = `400 29px ${FONT}`;
  ctx.fillStyle = '#57534E';
  drawWrappedText(ctx, character.tagline, CARD_W / 2, 822, 860, 44, 2);

  // 5. Dedicated Trivia Score Card (clear heading + 5 visual dots!) — y = 944..1084
  const scoreCardY = 944;
  const scoreCardH = 136;
  const scoreCardW = CARD_W - PAD_X * 2;
  ctx.save();
  ctx.shadowColor = 'rgba(28, 25, 23, 0.05)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 5;
  roundRectPath(ctx, PAD_X, scoreCardY, scoreCardW, scoreCardH, 30);
  ctx.fillStyle = COLORS.card;
  ctx.fill();
  ctx.restore();
  roundRectPath(ctx, PAD_X, scoreCardY, scoreCardW, scoreCardH, 30);
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Left: Explicit title + score count
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `500 24px ${FONT}`;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText('ผลทายใจตัวเอง', PAD_X + 38, scoreCardY + 52);

  ctx.font = `800 38px ${FONT}`;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(`ทายถูก ${score} จาก 5 ข้อ`, PAD_X + 38, scoreCardY + 104);

  // Right: 5 visual check/miss circles + short verdict word
  const verdictWord = getShortScoreWord(score);
  ctx.font = `700 26px ${FONT}`;
  const verdictW = ctx.measureText(verdictWord).width;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(verdictWord, PAD_X + scoreCardW - 36, scoreCardY + scoreCardH / 2 + 1);

  const dotSize = 44;
  const dotGap = 12;
  const dotsTotalW = 5 * dotSize + 4 * dotGap;
  const dotsStartX = PAD_X + scoreCardW - 36 - verdictW - 26 - dotsTotalW;
  const dotCenterY = scoreCardY + scoreCardH / 2;

  paddedAnswers.forEach((ok, idx) => {
    const cx = dotsStartX + idx * (dotSize + dotGap) + dotSize / 2;
    ctx.beginPath();
    ctx.arc(cx, dotCenterY, dotSize / 2, 0, Math.PI * 2);
    ctx.fillStyle = ok ? COLORS.sageSoft : '#F3EFE8';
    ctx.fill();
    if (ok) {
      drawIconoirGlyph(ctx, 'check', cx - 12, dotCenterY - 12, 24, COLORS.sage);
    } else {
      ctx.beginPath();
      ctx.arc(cx, dotCenterY, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#C4BCB2';
      ctx.fill();
    }
  });

  // 6. 2x2 Vintage-Tinted Stat Grid (y = 1122..1604)
  const gridY = 1122;
  const gap = 26;
  const tileW = (CARD_W - PAD_X * 2 - gap) / 2;
  const tileH = 228;

  const secondMode = stats.modes[1];
  const topArea = stats.topAreas[0];

  const tile3 = hideLocation
    ? {
        icon: 'pin' as const,
        label: 'จุดเช็กอินทั้งหมด',
        value: `${stats.uniquePlaces.toLocaleString('th-TH')} แห่ง`,
        sub:
          stats.countriesAbroad.length > 0
            ? `${stats.uniqueProvinces} จังหวัด · ${stats.countriesAbroad.length} ประเทศ`
            : `กระจายไป ${stats.uniqueProvinces} จังหวัด`,
      }
    : topArea
      ? {
          icon: 'pin' as const,
          label: 'ไปบ่อยสุด',
          value: topArea.isBangkok
            ? topArea.label
            : topArea.isThailand &&
                stats.homeArea?.isThailand &&
                topArea.region === stats.homeArea.region
              ? topArea.districtLabel
              : topArea.shortLabel,
          sub: `${topArea.days} วัน · ${Math.round(topArea.hours).toLocaleString('th-TH')} ชม.`,
        }
      : {
          icon: 'pin' as const,
          label: 'จุดเช็กอินทั้งหมด',
          value: `${stats.uniquePlaces.toLocaleString('th-TH')} แห่ง`,
          sub: `ออกบ้าน ${stats.daysOut} วัน`,
        };

  const tile4 = stats.isFrequentInternational
    ? {
        icon: 'globe' as const,
        label: 'ออกนอกประเทศ',
        value: `${stats.countriesAbroad.length} ประเทศ`,
        sub: hideLocation
          ? `อยู่ต่างแดนรวม ${stats.abroadDays} วัน`
          : stats.furthestPlace && !stats.furthestPlace.isThailand
            ? `ไกลสุด ${stats.furthestPlace.shortLabel} (${stats.furthestFromHomeKm.toLocaleString('th-TH')} กม.)`
            : `อยู่ต่างแดนรวม ${stats.abroadDays} วัน`,
      }
    : stats.longestHomeStreakHours >= 20
      ? {
          icon: 'home' as const,
          label: 'ติดบ้านยาวสุด',
          value: `${stats.longestHomeStreakHours} ชม.`,
          sub: 'ไม่ออกไปไหนเลย',
        }
      : {
          icon: 'globe' as const,
          label: 'ไกลบ้านสุด',
          value: `${stats.furthestFromHomeKm.toLocaleString('th-TH')} กม.`,
          sub:
            !hideLocation && stats.furthestPlace
              ? stats.furthestPlace.shortLabel
              : `${stats.outOfTownTripsCount} ทริปต่างจังหวัด`,
        };

  const tiles = [
    {
      icon: 'map' as const,
      label: 'ระยะทางทั้งปี',
      value: `${stats.totalDistanceKm.toLocaleString('th-TH')} กม.`,
      sub: formatDistanceComparison(stats.totalDistanceKm),
    },
    {
      icon: modeToGlyph(stats.topModeByDistance.mode),
      label: 'เดินทางหลัก',
      value: `${stats.topModeByDistance.labelTh} ${stats.topModeByDistance.sharePct}%`,
      sub: secondMode
        ? `รองมา ${secondMode.labelTh} ${secondMode.sharePct}%`
        : `${stats.activeDays} วันที่บันทึกไว้`,
    },
    tile3,
    tile4,
  ];

  tiles.forEach((tile, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const tx = PAD_X + col * (tileW + gap);
    const ty = gridY + row * (tileH + gap);
    const theme = TILE_THEMES[idx];

    roundRectPath(ctx, tx, ty, tileW, tileH, 30);
    ctx.fillStyle = theme.bg;
    ctx.fill();
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Top-left Iconoir glyph + label
    drawIconoirGlyph(ctx, tile.icon, tx + 34, ty + 34, 30, theme.icon);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `600 25px ${FONT}`;
    ctx.fillStyle = '#57534E';
    ctx.fillText(tile.label, tx + 76, ty + 50);

    // Big stat value
    ctx.textBaseline = 'alphabetic';
    fitTextSingleLine(ctx, tile.value, tileW - 68, 48, 32, 800);
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(tile.value, tx + 34, ty + 138);

    // Sub-line
    fitTextSingleLine(ctx, tile.sub, tileW - 68, 24, 19, 500);
    ctx.fillStyle = '#57534E';
    ctx.fillText(tile.sub, tx + 34, ty + 188);
  });

  // 7. Bottom Best Match Strip (y = 1654, left label + right white pill badge)
  const stripY = 1654;
  const stripH = 96;
  const stripW = CARD_W - PAD_X * 2;
  roundRectPath(ctx, PAD_X, stripY, stripW, stripH, 30);
  ctx.fillStyle = COLORS.sand;
  ctx.fill();

  const iconSize = 34;
  drawIconoirGlyph(
    ctx,
    'compass',
    PAD_X + 34,
    stripY + (stripH - iconSize) / 2,
    iconSize,
    COLORS.accent,
  );
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `500 26px ${FONT}`;
  ctx.fillStyle = '#57534E';
  ctx.fillText('สายเที่ยวที่เข้าขา', PAD_X + 34 + iconSize + 14, stripY + stripH / 2 + 1);

  // Right white rounded pill for Best Match character name
  ctx.font = `700 28px ${FONT}`;
  const badgeText = character.bestMatchNameTh;
  const badgeTextW = ctx.measureText(badgeText).width;
  const badgeW = badgeTextW + 64;
  const badgeH = 60;
  const badgeX = CARD_W - PAD_X - 24 - badgeW;
  const badgeY = stripY + (stripH - badgeH) / 2;

  roundRectPath(ctx, badgeX, badgeY, badgeW, badgeH, 999);
  ctx.fillStyle = COLORS.card;
  ctx.fill();
  ctx.strokeStyle = 'rgba(28, 25, 23, 0.10)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(badgeText, badgeX + badgeW / 2, badgeY + badgeH / 2 + 1);

  // 8. Clean Footer with Production URL (auto-fit single line)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.muted;
  const resolvedUrl = prodUrl ?? 'https://vixtrz.github.io/painaima/';
  const footerText = `สร้างสรรค์โดย vixtrz x Gemini · ${resolvedUrl}`;
  fitTextSingleLine(ctx, footerText, CARD_W - PAD_X * 2, 23, 18, 500);
  ctx.fillText(footerText, CARD_W / 2, 1820);
}
