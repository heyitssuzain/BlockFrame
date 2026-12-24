import type { FaceExpression } from '../../core/types.js';

/**
 * Generates crisp classic blocky 2D face decals as SVG markup (works in Node + Browser)
 * and optionally creates a Three.js CanvasTexture when running in a browser DOM.
 */

export function buildFaceSvg(expression: FaceExpression, size = 256): string {
  const cx = size / 2;
  const eyeY = size * 0.42;
  const eyeDx = size * 0.17;
  const mouthY = size * 0.66;
  const ink = '#181b20';
  const white = '#f4f6fa';

  const drawEye = (x: number, y: number, mode: 'dot' | 'wide' | 'blink' | 'angry' | 'happy' | 'deadpan') => {
    if (mode === 'blink') {
      return `<rect x="${x - 20}" y="${y - 4}" width="40" height="8" rx="4" fill="${ink}"/>`;
    }
    if (mode === 'wide') {
      return `<circle cx="${x}" cy="${y}" r="22" fill="${white}" stroke="${ink}" stroke-width="6"/><circle cx="${x}" cy="${y}" r="8" fill="${ink}"/>`;
    }
    if (mode === 'happy') {
      return `<path d="M ${x - 18} ${y + 6} Q ${x} ${y - 20} ${x + 18} ${y + 6}" stroke="${ink}" stroke-width="9" stroke-linecap="round" fill="none"/>`;
    }
    if (mode === 'deadpan') {
      return `<line x1="${x - 19}" y1="${y - 10}" x2="${x + 19}" y2="${y - 10}" stroke="${ink}" stroke-width="8" stroke-linecap="round"/><circle cx="${x}" cy="${y + 4}" r="10" fill="${ink}"/>`;
    }
    return `<ellipse cx="${x}" cy="${y}" rx="12" ry="16" fill="${ink}"/><circle cx="${x - 4}" cy="${y - 6}" r="4" fill="${white}"/>`;
  };

  let brows = '';
  let eyes = `${drawEye(cx - eyeDx, eyeY, 'dot')}${drawEye(cx + eyeDx, eyeY, 'dot')}`;
  let mouth = `<path d="M ${cx - 28} ${mouthY} Q ${cx} ${mouthY + 14} ${cx + 28} ${mouthY}" stroke="${ink}" stroke-width="9" stroke-linecap="round" fill="none"/>`;

  switch (expression) {
    case 'neutral':
      break;
    case 'happy':
      eyes = `${drawEye(cx - eyeDx, eyeY, 'happy')}${drawEye(cx + eyeDx, eyeY, 'happy')}`;
      mouth = `<path d="M ${cx - 38} ${mouthY - 6} Q ${cx} ${mouthY + 42} ${cx + 38} ${mouthY - 6} Z" fill="${ink}"/>`;
      break;
    case 'smirk':
      brows = `<line x1="${cx + eyeDx - 20}" y1="${eyeY - 28}" x2="${cx + eyeDx + 22}" y2="${eyeY - 38}" stroke="${ink}" stroke-width="8" stroke-linecap="round"/>`;
      mouth = `<path d="M ${cx - 22} ${mouthY + 4} Q ${cx + 12} ${mouthY + 14} ${cx + 36} ${mouthY - 10}" stroke="${ink}" stroke-width="9" stroke-linecap="round" fill="none"/>`;
      break;
    case 'surprised':
      brows = `<path d="M ${cx - eyeDx - 18} ${eyeY - 34} Q ${cx - eyeDx} ${eyeY - 46} ${cx - eyeDx + 18} ${eyeY - 34}" stroke="${ink}" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M ${cx + eyeDx - 18} ${eyeY - 34} Q ${cx + eyeDx} ${eyeY - 46} ${cx + eyeDx + 18} ${eyeY - 34}" stroke="${ink}" stroke-width="8" stroke-linecap="round" fill="none"/>`;
      eyes = `${drawEye(cx - eyeDx, eyeY, 'wide')}${drawEye(cx + eyeDx, eyeY, 'wide')}`;
      mouth = `<ellipse cx="${cx}" cy="${mouthY + 6}" rx="18" ry="22" fill="${ink}"/>`;
      break;
    case 'shocked':
      brows = `<path d="M ${cx - eyeDx - 20} ${eyeY - 42} Q ${cx - eyeDx} ${eyeY - 56} ${cx - eyeDx + 20} ${eyeY - 42}" stroke="${ink}" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M ${cx + eyeDx - 20} ${eyeY - 42} Q ${cx + eyeDx} ${eyeY - 56} ${cx + eyeDx + 20} ${eyeY - 42}" stroke="${ink}" stroke-width="9" stroke-linecap="round" fill="none"/>`;
      eyes = `${drawEye(cx - eyeDx, eyeY, 'wide')}${drawEye(cx + eyeDx, eyeY, 'wide')}`;
      mouth = `<rect x="${cx - 28}" y="${mouthY - 10}" width="56" height="36" rx="16" fill="${ink}"/><rect x="${cx - 18}" y="${mouthY - 4}" width="36" height="8" rx="3" fill="${white}"/>`;
      break;
    case 'worried':
      brows = `<line x1="${cx - eyeDx - 18}" y1="${eyeY - 26}" x2="${cx - eyeDx + 16}" y2="${eyeY - 38}" stroke="${ink}" stroke-width="8" stroke-linecap="round"/><line x1="${cx + eyeDx - 16}" y1="${eyeY - 38}" x2="${cx + eyeDx + 18}" y2="${eyeY - 26}" stroke="${ink}" stroke-width="8" stroke-linecap="round"/>`;
      mouth = `<path d="M ${cx - 28} ${mouthY + 12} Q ${cx} ${mouthY - 10} ${cx + 28} ${mouthY + 12}" stroke="${ink}" stroke-width="9" stroke-linecap="round" fill="none"/>`;
      break;
    case 'angry':
      brows = `<line x1="${cx - eyeDx - 20}" y1="${eyeY - 36}" x2="${cx - eyeDx + 18}" y2="${eyeY - 18}" stroke="${ink}" stroke-width="10" stroke-linecap="round"/><line x1="${cx + eyeDx - 18}" y1="${eyeY - 18}" x2="${cx + eyeDx + 20}" y2="${eyeY - 36}" stroke="${ink}" stroke-width="10" stroke-linecap="round"/>`;
      mouth = `<path d="M ${cx - 30} ${mouthY + 12} Q ${cx} ${mouthY - 12} ${cx + 30} ${mouthY + 12}" stroke="${ink}" stroke-width="10" stroke-linecap="round" fill="none"/>`;
      break;
    case 'sad':
      brows = `<line x1="${cx - eyeDx - 18}" y1="${eyeY - 24}" x2="${cx - eyeDx + 16}" y2="${eyeY - 36}" stroke="${ink}" stroke-width="8" stroke-linecap="round"/><line x1="${cx + eyeDx - 16}" y1="${eyeY - 36}" x2="${cx + eyeDx + 18}" y2="${eyeY - 24}" stroke="${ink}" stroke-width="8" stroke-linecap="round"/>`;
      mouth = `<path d="M ${cx - 26} ${mouthY + 18} Q ${cx} ${mouthY - 12} ${cx + 26} ${mouthY + 18}" stroke="${ink}" stroke-width="9" stroke-linecap="round" fill="none"/>`;
      break;
    case 'blink':
      eyes = `${drawEye(cx - eyeDx, eyeY, 'blink')}${drawEye(cx + eyeDx, eyeY, 'blink')}`;
      mouth = `<line x1="${cx - 20}" y1="${mouthY + 2}" x2="${cx + 20}" y2="${mouthY + 2}" stroke="${ink}" stroke-width="8" stroke-linecap="round"/>`;
      break;
    case 'talk_a':
      mouth = `<ellipse cx="${cx}" cy="${mouthY + 4}" rx="28" ry="18" fill="${ink}"/><ellipse cx="${cx}" cy="${mouthY + 14}" rx="15" ry="6" fill="#d96b6b"/>`;
      break;
    case 'talk_o':
      mouth = `<circle cx="${cx}" cy="${mouthY + 6}" r="16" fill="${ink}"/>`;
      break;
    case 'deadpan':
      eyes = `${drawEye(cx - eyeDx, eyeY, 'deadpan')}${drawEye(cx + eyeDx, eyeY, 'deadpan')}`;
      mouth = `<line x1="${cx - 26}" y1="${mouthY + 4}" x2="${cx + 26}" y2="${mouthY + 4}" stroke="${ink}" stroke-width="9" stroke-linecap="round"/>`;
      break;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${brows}${eyes}${mouth}</svg>`;
}

export function drawFaceToCanvas(canvas: HTMLCanvasElement, expression: FaceExpression): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const s = canvas.width;
  const cx = s / 2;
  const eyeY = s * 0.42;
  const eyeDx = s * 0.17;
  const mouthY = s * 0.66;
  const ink = '#181b20';
  const white = '#f4f6fa';

  ctx.clearRect(0, 0, s, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const scale = s / 256;
  const px = (v: number) => v * scale;

  const drawEye = (x: number, mode: 'dot' | 'wide' | 'blink' | 'happy' | 'deadpan') => {
    if (mode === 'blink') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = px(9);
      ctx.beginPath();
      ctx.moveTo(x - px(20), eyeY);
      ctx.lineTo(x + px(20), eyeY);
      ctx.stroke();
    } else if (mode === 'wide') {
      ctx.fillStyle = white;
      ctx.strokeStyle = ink;
      ctx.lineWidth = px(6);
      ctx.beginPath();
      ctx.arc(x, eyeY, px(22), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(x, eyeY, px(8), 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === 'happy') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = px(9);
      ctx.beginPath();
      ctx.arc(x, eyeY + px(4), px(16), Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (mode === 'deadpan') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = px(8);
      ctx.beginPath();
      ctx.moveTo(x - px(19), eyeY - px(10));
      ctx.lineTo(x + px(19), eyeY - px(10));
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(x, eyeY + px(4), px(10), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(x, eyeY, px(12), px(16), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = white;
      ctx.beginPath();
      ctx.arc(x - px(4), eyeY - px(6), px(4), 0, Math.PI * 2);
      ctx.fill();
    }
  };

  if (expression === 'happy') {
    drawEye(cx - eyeDx, 'happy');
    drawEye(cx + eyeDx, 'happy');
  } else if (expression === 'surprised' || expression === 'shocked') {
    drawEye(cx - eyeDx, 'wide');
    drawEye(cx + eyeDx, 'wide');
  } else if (expression === 'blink') {
    drawEye(cx - eyeDx, 'blink');
    drawEye(cx + eyeDx, 'blink');
  } else if (expression === 'deadpan') {
    drawEye(cx - eyeDx, 'deadpan');
    drawEye(cx + eyeDx, 'deadpan');
  } else {
    drawEye(cx - eyeDx, 'dot');
    drawEye(cx + eyeDx, 'dot');
  }

  // Brows
  ctx.strokeStyle = ink;
  if (expression === 'angry') {
    ctx.lineWidth = px(10);
    ctx.beginPath();
    ctx.moveTo(cx - eyeDx - px(20), eyeY - px(36));
    ctx.lineTo(cx - eyeDx + px(18), eyeY - px(18));
    ctx.moveTo(cx + eyeDx - px(18), eyeY - px(18));
    ctx.lineTo(cx + eyeDx + px(20), eyeY - px(36));
    ctx.stroke();
  } else if (expression === 'worried' || expression === 'sad') {
    ctx.lineWidth = px(8);
    ctx.beginPath();
    ctx.moveTo(cx - eyeDx - px(18), eyeY - px(26));
    ctx.lineTo(cx - eyeDx + px(16), eyeY - px(38));
    ctx.moveTo(cx + eyeDx - px(16), eyeY - px(38));
    ctx.lineTo(cx + eyeDx + px(18), eyeY - px(26));
    ctx.stroke();
  } else if (expression === 'smirk') {
    ctx.lineWidth = px(8);
    ctx.beginPath();
    ctx.moveTo(cx + eyeDx - px(20), eyeY - px(28));
    ctx.lineTo(cx + eyeDx + px(22), eyeY - px(38));
    ctx.stroke();
  } else if (expression === 'surprised' || expression === 'shocked') {
    ctx.lineWidth = px(8);
    ctx.beginPath();
    ctx.arc(cx - eyeDx, eyeY - px(28), px(18), Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + eyeDx, eyeY - px(28), px(18), Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }

  // Mouth
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.lineWidth = px(9);
  ctx.beginPath();
  switch (expression) {
    case 'happy':
      ctx.moveTo(cx - px(36), mouthY - px(4));
      ctx.quadraticCurveTo(cx, mouthY + px(42), cx + px(36), mouthY - px(4));
      ctx.closePath();
      ctx.fill();
      break;
    case 'smirk':
      ctx.moveTo(cx - px(22), mouthY + px(4));
      ctx.quadraticCurveTo(cx + px(12), mouthY + px(14), cx + px(36), mouthY - px(10));
      ctx.stroke();
      break;
    case 'surprised':
      ctx.ellipse(cx, mouthY + px(6), px(18), px(22), 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'shocked':
      ctx.roundRect(cx - px(28), mouthY - px(10), px(56), px(36), px(14));
      ctx.fill();
      ctx.fillStyle = white;
      ctx.fillRect(cx - px(18), mouthY - px(4), px(36), px(8));
      break;
    case 'worried':
    case 'angry':
    case 'sad':
      ctx.moveTo(cx - px(28), mouthY + px(14));
      ctx.quadraticCurveTo(cx, mouthY - px(10), cx + px(28), mouthY + px(14));
      ctx.stroke();
      break;
    case 'blink':
    case 'deadpan':
      ctx.moveTo(cx - px(24), mouthY + px(4));
      ctx.lineTo(cx + px(24), mouthY + px(4));
      ctx.stroke();
      break;
    case 'talk_a':
      ctx.ellipse(cx, mouthY + px(4), px(28), px(18), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d96b6b';
      ctx.beginPath();
      ctx.ellipse(cx, mouthY + px(12), px(15), px(6), 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'talk_o':
      ctx.arc(cx, mouthY + px(6), px(16), 0, Math.PI * 2);
      ctx.fill();
      break;
    default:
      ctx.moveTo(cx - px(28), mouthY);
      ctx.quadraticCurveTo(cx, mouthY + px(16), cx + px(28), mouthY);
      ctx.stroke();
      break;
  }
}
