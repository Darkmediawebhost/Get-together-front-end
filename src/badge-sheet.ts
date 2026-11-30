/** Print and download copy the on-screen badge. They do not use the server PDF. */

export interface BadgeGuest {
  fullName: string;
  location: string;
  photoUrl?: string;
  registrationId: string;
}

interface BadgeSpec {
  photoTop: number;
  photoSize: number;
  nameBottom: number;
  placeBottom: number;
  radius: number;
  border: number;
  cardWidth: number;
  cardHeight: number;
  nameSize: number;
  nameLong: number;
  nameWeight: string;
  nameFamily: string;
  nameLine: number;
  nameLetter: number;
  nameColor: string;
  placeSize: number;
  placeWeight: string;
  placeFamily: string;
  placeLine: number;
  placeLetter: number;
  placeColor: string;
}

const CARD_W = 280;
const CARD_H = 280 * (120 / 90);

const FALLBACK: BadgeSpec = {
  photoTop: 0.56,
  photoSize: 0.38,
  nameBottom: 0.08,
  placeBottom: 0.04,
  radius: 0.14,
  border: 3,
  cardWidth: CARD_W,
  cardHeight: CARD_H,
  nameSize: 1.08 * 16,
  nameLong: 0.88 * 16,
  nameWeight: '700',
  nameFamily: '"Poppins", "Segoe UI", sans-serif',
  nameLine: 1.15,
  nameLetter: 0.01,
  nameColor: '#ffffff',
  placeSize: 0.82 * 16,
  placeWeight: '600',
  placeFamily: '"Poppins", "Segoe UI", sans-serif',
  placeLine: 1.2,
  placeLetter: 0.04,
  placeColor: '#F9EB44',
};

function percent(value: string, fallback: number): number {
  const n = parseFloat(value);
  return Number.isFinite(n) ? n / 100 : fallback;
}

function readSpec(): BadgeSpec {
  const card = document.querySelector<HTMLElement>('.id-badge');
  if (!card) return FALLBACK;
  const photo = card.querySelector<HTMLElement>('.id-photo');
  const name = card.querySelector<HTMLElement>('.id-name');
  const place = card.querySelector<HTMLElement>('.id-place');
  if (!photo || !name || !place) return FALLBACK;
  const cardBox = card.getBoundingClientRect();
  const photoBox = photo.getBoundingClientRect();
  const style = getComputedStyle(card);
  const photoStyle = getComputedStyle(photo);
  const nameStyle = getComputedStyle(name);
  const placeStyle = getComputedStyle(place);
  const cardWidth = cardBox.width || CARD_W;
  const cardHeight = cardBox.height || CARD_H;
  const shownName = parseFloat(nameStyle.fontSize) || FALLBACK.nameSize;
  const nameIsLong = name.classList.contains('is-long');
  const shownPlace = parseFloat(placeStyle.fontSize) || FALLBACK.placeSize;
  const radiusPx = parseFloat(photoStyle.borderRadius);
  return {
    photoTop: percent(style.getPropertyValue('--photo-top'), FALLBACK.photoTop),
    photoSize: percent(style.getPropertyValue('--photo-size'), FALLBACK.photoSize),
    nameBottom: percent(style.getPropertyValue('--name-bottom'), FALLBACK.nameBottom),
    placeBottom: percent(style.getPropertyValue('--place-bottom'), FALLBACK.placeBottom),
    radius: photoBox.width > 0 && Number.isFinite(radiusPx) ? radiusPx / photoBox.width : FALLBACK.radius,
    border: parseFloat(photoStyle.borderTopWidth) || FALLBACK.border,
    cardWidth,
    cardHeight,
    nameSize: nameIsLong ? shownName * (1.08 / 0.88) : shownName,
    nameLong: nameIsLong ? shownName : shownName * (0.88 / 1.08),
    nameWeight: nameStyle.fontWeight || FALLBACK.nameWeight,
    nameFamily: nameStyle.fontFamily || FALLBACK.nameFamily,
    nameLine: (parseFloat(nameStyle.lineHeight) || shownName * FALLBACK.nameLine) / shownName,
    nameLetter: nameStyle.letterSpacing === 'normal' ? FALLBACK.nameLetter : (parseFloat(nameStyle.letterSpacing) || 0) / shownName,
    nameColor: nameStyle.color || FALLBACK.nameColor,
    placeSize: shownPlace,
    placeWeight: placeStyle.fontWeight || FALLBACK.placeWeight,
    placeFamily: placeStyle.fontFamily || FALLBACK.placeFamily,
    placeLine: (parseFloat(placeStyle.lineHeight) || shownPlace * FALLBACK.placeLine) / shownPlace,
    placeLetter: placeStyle.letterSpacing === 'normal' ? FALLBACK.placeLetter : (parseFloat(placeStyle.letterSpacing) || 0) / shownPlace,
    placeColor: placeStyle.color || FALLBACK.placeColor,
  };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}

function sameOriginPhoto(url?: string): string | undefined {
  if (!url) return undefined;
  try {
    const parsed = new URL(url, window.location.origin);
    if (parsed.pathname.startsWith('/uploads/')) return parsed.pathname;
  } catch {
    return url;
  }
  return url;
}

function isPlain(img: HTMLImageElement): boolean {
  const sample = document.createElement('canvas');
  sample.width = 8;
  sample.height = 8;
  const ctx = sample.getContext('2d', { willReadFrequently: true });
  if (!ctx) return false;
  ctx.drawImage(img, 0, 0, 8, 8);
  const pixels = ctx.getImageData(0, 0, 8, 8).data;
  const base = (pixels[0] ?? 0) + (pixels[1] ?? 0) + (pixels[2] ?? 0);
  for (let i = 4; i < pixels.length; i += 4) {
    if (Math.abs((pixels[i] ?? 0) + (pixels[i + 1] ?? 0) + (pixels[i + 2] ?? 0) - base) > 28) return false;
  }
  return true;
}

async function guestPhoto(url: string | undefined, logo: HTMLImageElement): Promise<HTMLImageElement> {
  const src = sameOriginPhoto(url);
  if (!src) return logo;
  try {
    const img = await loadImage(src);
    return isPlain(img) ? logo : img;
  } catch {
    return logo;
  }
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function cover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const ir = img.width / img.height;
  const box = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;
  if (ir > box) {
    sw = img.height * box;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / box;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function fitLine(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let value = text;
  while (value.length > 1 && ctx.measureText(`${value}…`).width > maxWidth) value = value.slice(0, -1);
  return `${value}…`;
}

function label(value: string): string {
  return value.replace(/(^|\s)\S/g, (chunk) => chunk.toUpperCase());
}

function drawLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  width: number,
  height: number,
  scale: number,
  size: number,
  weight: string,
  family: string,
  line: number,
  letterEm: number,
  color: string,
  bottom: number,
) {
  const fontSize = size * scale;
  const maxWidth = width * 0.84;
  ctx.font = `${weight} ${fontSize}px ${family}`;
  ctx.letterSpacing = `${letterEm * fontSize}px`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 4 * scale;
  const halfLead = Math.max(0, (line - 1) / 2) * fontSize;
  ctx.fillText(fitLine(ctx, text, maxWidth), width / 2, height - bottom * height - halfLead);
  ctx.shadowBlur = 0;
  ctx.letterSpacing = '0px';
}

function drawBadge(poster: HTMLImageElement, photo: HTMLImageElement, guest: BadgeGuest, spec: BadgeSpec): HTMLCanvasElement {
  const width = 1063;
  const height = Math.round(width * (120 / 90));
  const scale = width / spec.cardWidth;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not draw the badge.');
  ctx.drawImage(poster, 0, 0, width, height);

  const size = spec.photoSize * width;
  const x = (width - size) / 2;
  const y = spec.photoTop * height;
  const border = (spec.border / spec.cardWidth) * width;
  ctx.save();
  roundRect(ctx, x, y, size, size, size * spec.radius);
  ctx.clip();
  cover(ctx, photo, x, y, size, size);
  ctx.restore();
  ctx.lineWidth = border;
  ctx.strokeStyle = '#F9EB44';
  roundRect(ctx, x + border / 2, y + border / 2, size - border, size - border, Math.max(0, size * spec.radius - border / 2));
  ctx.stroke();

  const nameSize = guest.fullName.trim().length > 22 ? spec.nameLong : spec.nameSize;
  drawLine(ctx, label(guest.fullName || 'Guest'), width, height, scale, nameSize, spec.nameWeight, spec.nameFamily, spec.nameLine, spec.nameLetter, spec.nameColor, spec.nameBottom);
  drawLine(ctx, label(guest.location || 'Location'), width, height, scale, spec.placeSize, spec.placeWeight, spec.placeFamily, spec.placeLine, spec.placeLetter, spec.placeColor, spec.placeBottom);
  return canvas;
}

function concat(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function pdfPages(jpegs: Uint8Array[], pixelWidth: number, pixelHeight: number): Uint8Array {
  const enc = new TextEncoder();
  const text = (value: string) => enc.encode(value);
  const mm = 72 / 25.4;
  const pageW = 210 * mm;
  const pageH = 297 * mm;
  const badgeW = 90 * mm;
  const badgeH = 120 * mm;
  const margin = 5 * mm;
  const x = margin;
  const y = pageH - margin - badgeH;
  const parts: Uint8Array[] = [];
  const offsets = [0];
  let cursor = 0;
  const push = (data: Uint8Array) => {
    parts.push(data);
    cursor += data.length;
  };
  const obj = (id: number, chunks: Uint8Array[]) => {
    offsets[id] = cursor;
    push(text(`${id} 0 obj\n`));
    chunks.forEach(push);
    push(text('\nendobj\n'));
  };

  push(text('%PDF-1.4\n'));
  const kids = jpegs.map((_, index) => `${3 + index * 3} 0 R`).join(' ');
  obj(1, [text('<< /Type /Catalog /Pages 2 0 R >>')]);
  obj(2, [text(`<< /Type /Pages /Count ${jpegs.length} /Kids [${kids}] >>`)]);
  jpegs.forEach((jpeg, index) => {
    const pageId = 3 + index * 3;
    const content = text(`q\n${badgeW.toFixed(2)} 0 0 ${badgeH.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm\n/Im${index} Do\nQ\n`);
    obj(pageId, [text(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(2)}] /Resources << /XObject << /Im${index} ${pageId + 2} 0 R >> >> /Contents ${pageId + 1} 0 R >>`)]);
    obj(pageId + 1, [text(`<< /Length ${content.length} >>\nstream\n`), content, text('endstream')]);
    obj(pageId + 2, [text(`<< /Type /XObject /Subtype /Image /Width ${pixelWidth} /Height ${pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`), jpeg, text('\nendstream')]);
  });

  const xrefAt = cursor;
  let xref = `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < offsets.length; id += 1) xref += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  xref += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF`;
  push(text(xref));
  return concat(parts);
}

export async function renderBadgePdf(guests: BadgeGuest[]): Promise<Blob> {
  if (!guests.length) throw new Error('Choose a guest first.');
  await document.fonts.ready;
  const spec = readSpec();
  const poster = await loadImage('/mohabbath-badge.jpg');
  const logo = await loadImage('/logo.jpg');
  const jpegs: Uint8Array[] = [];
  let pixelWidth = 0;
  let pixelHeight = 0;
  for (const guest of guests) {
    const photo = await guestPhoto(guest.photoUrl, logo);
    const canvas = drawBadge(poster, photo, guest, spec);
    pixelWidth = canvas.width;
    pixelHeight = canvas.height;
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((file) => (file ? resolve(file) : reject(new Error('Could not save the badge.'))), 'image/jpeg', 0.92);
    });
    jpegs.push(new Uint8Array(await blob.arrayBuffer()));
  }
  const bytes = pdfPages(jpegs, pixelWidth, pixelHeight);
  const body = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(body).set(bytes);
  return new Blob([body], { type: 'application/pdf' });
}
