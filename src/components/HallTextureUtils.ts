import * as THREE from "three";

export function createConcreteWallTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  // Warm dark subterranean concrete-stone base visibly illuminated like reference video
  ctx.fillStyle = "#48402d";
  ctx.fillRect(0, 0, size, size);

  // Organic mottled stone patches
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 10 + Math.random() * 55;
    const warm = Math.random();
    const alpha = 0.045 + Math.random() * 0.065;
    if (warm > 0.5) {
      ctx.fillStyle = `rgba(155, 130, 74, ${alpha})`;
    } else {
      ctx.fillStyle = `rgba(22, 19, 14, ${alpha * 1.2})`;
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle architectural formwork seam lines
  ctx.strokeStyle = "rgba(10, 9, 7, 0.32)";
  ctx.lineWidth = 2;
  for (let y = 0; y < size; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }
  for (let x = 0; x < size; x += 256) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createColumnTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#b8ac96");
  grad.addColorStop(0.5, "#968a75");
  grad.addColorStop(1, "#5c5345");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle vertical fluting light/shadow variation
  const flutes = 16;
  const fw = w / flutes;
  for (let i = 0; i < flutes; i++) {
    const g = ctx.createLinearGradient(i * fw, 0, (i + 1) * fw, 0);
    g.addColorStop(0, "rgba(0,0,0,0.16)");
    g.addColorStop(0.5, "rgba(255,235,195,0.08)");
    g.addColorStop(1, "rgba(0,0,0,0.16)");
    ctx.fillStyle = g;
    ctx.fillRect(i * fw, 0, fw, h);
  }

  // Fine stone grain
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle =
      Math.random() > 0.5
        ? "rgba(255,240,210,0.035)"
        : "rgba(0,0,0,0.045)";
    ctx.fillRect(
      Math.random() * w,
      Math.random() * h,
      2 + Math.random() * 5,
      2 + Math.random() * 8
    );
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFloorRoughnessTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  // Base smooth-gloss dark concrete roughness
  ctx.fillStyle = "#363636";
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 12 + Math.random() * 48;
    const v = 30 + Math.floor(Math.random() * 55);
    ctx.fillStyle = `rgba(${v},${v},${v},0.16)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 16);
  return tex;
}

/** Soft amber downward glow sprite texture for ceiling light strips */
export function createGlowTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 128;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const grad = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
  grad.addColorStop(0, "rgba(255, 200, 68, 0.72)");
  grad.addColorStop(0.35, "rgba(245, 162, 24, 0.26)");
  grad.addColorStop(1, "rgba(245, 162, 24, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates an exhibition card texture preserving the photo's full content
 * with a refined minimal dark architectural gradient band matching WONDERLAND cards.
 */
export function createExhibitionCardCanvas(
  img: HTMLImageElement,
  title: string,
  subtitle: string,
  category: string,
  index: number
): THREE.CanvasTexture {
  const maxSide = 1024;
  const ratio = img.naturalWidth / Math.max(1, img.naturalHeight);
  let cw = maxSide;
  let ch = Math.round(maxSide / ratio);
  if (ch > maxSide) {
    ch = maxSide;
    cw = Math.round(maxSide * ratio);
  }
  cw = Math.max(256, cw);
  ch = Math.max(256, ch);

  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  // Draw crisp original school photograph
  ctx.fillStyle = "#161412";
  ctx.fillRect(0, 0, cw, ch);
  ctx.drawImage(img, 0, 0, cw, ch);

  // Subtle architectural edge vignette
  const topGrad = ctx.createLinearGradient(0, 0, 0, ch * 0.22);
  topGrad.addColorStop(0, "rgba(12, 10, 8, 0.62)");
  topGrad.addColorStop(1, "rgba(12, 10, 8, 0)");
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, cw, ch * 0.22);

  const botGrad = ctx.createLinearGradient(0, ch * 0.62, 0, ch);
  botGrad.addColorStop(0, "rgba(12, 10, 8, 0)");
  botGrad.addColorStop(0.55, "rgba(12, 10, 8, 0.56)");
  botGrad.addColorStop(1, "rgba(10, 9, 7, 0.9)");
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, ch * 0.62, cw, ch * 0.38);

  const pad = Math.round(Math.min(cw, ch) * 0.055);
  const labelSize = Math.max(14, Math.round(Math.min(cw, ch) * 0.032));
  const titleSize = Math.max(22, Math.round(Math.min(cw, ch) * 0.058));

  // Top index + category label
  ctx.fillStyle = "rgba(242, 238, 231, 0.86)";
  ctx.font = `600 ${labelSize}px Inter, system-ui, sans-serif`;
  ctx.textBaseline = "top";
  const numStr = String(index + 1).padStart(2, "0");
  ctx.fillText(`${numStr}  /  ${category.toUpperCase()}`, pad, pad);

  // Subtle terracotta dot accent top-right
  ctx.fillStyle = "#ffbe2e";
  ctx.beginPath();
  ctx.arc(cw - pad - labelSize * 0.3, pad + labelSize * 0.45, Math.max(4, labelSize * 0.22), 0, Math.PI * 2);
  ctx.fill();

  // Bottom editorial subtitle + title
  ctx.textBaseline = "bottom";
  ctx.fillStyle = "rgba(218, 128, 104, 0.95)";
  ctx.font = `500 ${Math.round(labelSize * 0.9)}px Inter, system-ui, sans-serif`;
  ctx.fillText(subtitle.toUpperCase(), pad, ch - pad - titleSize * 1.18);

  ctx.fillStyle = "#f4f0e8";
  ctx.font = `600 ${titleSize}px Montserrat, Inter, system-ui, sans-serif`;
  // Simple single-line ellipsis truncation if very long
  const maxTextW = cw - pad * 2;
  let drawTitle = title;
  while (ctx.measureText(drawTitle).width > maxTextW && drawTitle.length > 6) {
    drawTitle = drawTitle.slice(0, -2) + "…";
  }
  ctx.fillText(drawTitle, pad, ch - pad);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
