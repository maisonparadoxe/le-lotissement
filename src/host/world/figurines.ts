// Figurines de papier du monde en 2,5D : personnages dessinés en pied à l'encre,
// aplats, ombre en croissant et liseré de papier découpé (style validé par
// l'auteur dans prototypes/maquette-hd2d.html). Elles remplacent les images
// Illustrious tant que celles-ci ne sont pas prêtes.

const ENCRE = '#15100f';

function P(d: string) {
  return new Path2D(d);
}
function inked(ctx: CanvasRenderingContext2D, path: Path2D, fill: string, lw = 7) {
  ctx.fillStyle = fill; ctx.fill(path);
  ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = ENCRE; ctx.stroke(path);
}
function ellipse(cx: number, cy: number, rx: number, ry: number) { const p = new Path2D(); p.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); return p; }
function line(ctx: CanvasRenderingContext2D, d: string, lw = 4, col = ENCRE) { ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.stroke(P(d)); }

/** Ombre en croissant sur le bord droit (lumière venant de la gauche) + hachures, sur tout ce qui est déjà dessiné. */
function ombrer(ctx: CanvasRenderingContext2D, w: number, h: number, cx: number, rx: number, teinte: string, hachures = true) {
  const zone = new Path2D();
  zone.rect(0, 0, w, h);
  zone.ellipse(cx, h * 0.5, rx, h * 0.75, 0, 0, Math.PI * 2);
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.clip(zone, 'evenodd');
  ctx.fillStyle = teinte; ctx.fillRect(0, 0, w, h);
  if (hachures) {
    ctx.strokeStyle = 'rgba(21,16,15,.5)'; ctx.lineWidth = 2;
    for (let y = -w; y < h + w; y += 12) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y - w * 0.6); ctx.stroke(); }
  }
  ctx.restore();
}

/** Liseré de papier autour de la silhouette, comme une figurine découpée. */
function decouper(src: HTMLCanvasElement, bord = 9, papier = '#f4ecdc') {
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const g = c.getContext('2d')!;
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 12) g.drawImage(src, Math.cos(a) * bord, Math.sin(a) * bord);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = papier; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'source-over';
  g.drawImage(src, 0, 0);
  return c;
}

function toile(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

export function figurineBeatrice() {
  const [c, g] = toile(400, 1000);
  // cheveux arrière : boucles blondes jusqu'aux épaules
  for (const [x, y, r] of [[130,120,40],[270,120,40],[120,175,36],[280,175,36],[135,220,30],[265,220,30],[200,70,52],[150,82,40],[250,82,40]]) inked(g, ellipse(x, y, r, r), '#d9b871', 6);
  inked(g, P('M182 182 L218 182 L218 230 L182 230 Z'), '#efcfb3');
  // jambes, chaussures
  inked(g, P('M150 690 L182 690 L176 925 L156 925 Z'), '#e8c9ad');
  inked(g, P('M218 690 L250 690 L244 925 L224 925 Z'), '#e8c9ad');
  inked(g, P('M146 918 Q166 905 184 920 L186 948 L140 948 Z'), '#6e2230');
  inked(g, P('M216 918 Q236 905 254 920 L256 948 L210 948 Z'), '#6e2230');
  // jupe crème plissée
  inked(g, P('M118 462 L282 462 L306 700 Q200 716 94 700 Z'), '#ece2cf');
  for (const x of [150, 185, 215, 250]) line(g, `M${x} 480 L${x + (x - 200) * 0.25} 700`, 3);
  // gilet bordeaux sur chemisier crème
  inked(g, P('M112 238 Q200 214 288 238 L300 478 Q200 494 100 478 Z'), '#7a2433');
  inked(g, P('M176 232 L224 232 L218 470 L182 470 Z'), '#f3ead9', 5);
  line(g, 'M176 236 L200 300 L224 236', 4);
  for (let i = 0; i < 9; i++) { const t = i / 8; inked(g, ellipse(178 + t * 44, 246 + Math.sin(t * Math.PI) * 38, 6, 6), '#fbf7ef', 3); }
  // bras qui tiennent le pot de confiture
  inked(g, P('M110 246 Q82 360 130 452 L168 466 L176 440 Q132 360 140 262 Z'), '#7a2433');
  inked(g, P('M290 246 Q318 360 270 452 L232 466 L224 440 Q268 360 260 262 Z'), '#7a2433');
  inked(g, P('M168 410 L232 410 L236 490 Q200 500 164 490 Z'), '#e79a3e', 6);
  inked(g, P('M160 396 L240 396 L244 418 L156 418 Z'), '#f6f0e6', 5);
  g.fillStyle = '#c53b3b';
  for (let x = 164; x < 240; x += 16) g.fillRect(x, 399, 8, 8);
  inked(g, P('M178 440 L222 440 L222 470 L178 470 Z'), '#fbf4e3', 4);
  inked(g, ellipse(166, 470, 15, 13), '#efcfb3', 5); inked(g, ellipse(234, 470, 15, 13), '#efcfb3', 5);
  // tête
  inked(g, ellipse(200, 140, 50, 60), '#f2d3b8');
  g.fillStyle = 'rgba(214,110,110,.35)'; g.fill(ellipse(178, 160, 11, 7)); g.fill(ellipse(222, 160, 11, 7));
  g.fillStyle = ENCRE; g.fill(ellipse(182, 138, 4.5, 5.5)); g.fill(ellipse(218, 138, 4.5, 5.5));
  line(g, 'M170 124 Q182 118 192 124', 3); line(g, 'M208 124 Q218 118 230 124', 3);
  line(g, 'M188 172 Q200 180 212 172', 3.5, '#9b3b48');
  // boucles du front
  for (const [x, y, r] of [[160,98,22],[190,86,24],[222,88,23],[248,104,20]]) inked(g, ellipse(x, y, r, r * 0.85), '#e3c37d', 5);
  inked(g, ellipse(150, 152, 6, 6), '#fbf7ef', 3); inked(g, ellipse(250, 152, 6, 6), '#fbf7ef', 3);
  ombrer(g, 400, 1000, 172, 112, 'rgba(70,20,40,.3)');
  return decouper(c);
}

export function figurineAlban() {
  const [c, g] = toile(400, 1000);
  inked(g, P('M180 196 L220 196 L220 240 L180 240 Z'), '#b98767');
  // pantalon, chaussures de travail
  inked(g, P('M120 520 L280 520 L270 925 L212 925 L204 610 L196 610 L188 925 L130 925 Z'), '#3c3a35');
  inked(g, P('M124 915 Q150 900 192 916 L194 950 L118 950 Z'), '#4a3220');
  inked(g, P('M208 915 Q250 900 278 916 L282 950 L206 950 Z'), '#4a3220');
  // veste de travail rouille, col velours
  inked(g, P('M104 246 Q200 222 296 246 L310 540 L90 540 Z'), '#9a4f2a');
  inked(g, P('M150 236 L200 300 L250 236 L268 254 L200 330 L132 254 Z'), '#6a3519', 6);
  line(g, 'M200 330 L200 532', 4);
  inked(g, P('M120 400 L170 400 L170 450 L120 450 Z'), '#8a4524', 5);
  inked(g, P('M230 400 L280 400 L280 450 L230 450 Z'), '#8a4524', 5);
  // bras + taille-haie
  inked(g, P('M106 252 Q74 380 110 470 L146 478 L150 448 Q122 380 136 268 Z'), '#9a4f2a');
  inked(g, P('M294 252 Q326 380 290 470 L254 478 L250 448 Q278 380 264 268 Z'), '#9a4f2a');
  inked(g, P('M60 470 L120 456 L300 456 L300 494 L120 494 Z'), '#e0b23a', 6);
  inked(g, P('M300 466 L388 468 L388 484 L300 486 Z'), '#9aa3a6', 5);
  for (let x = 306; x < 386; x += 12) line(g, `M${x} 466 L${x} 486`, 2.5);
  inked(g, ellipse(130, 476, 15, 14), '#b98767', 5); inked(g, ellipse(270, 476, 15, 14), '#b98767', 5);
  // tête : cheveux gris courts, barbe grise
  inked(g, ellipse(200, 150, 50, 60), '#c39272');
  inked(g, P('M152 166 Q154 222 200 228 Q246 222 248 166 Q236 194 200 196 Q164 194 152 166 Z'), '#c7c7c1', 6);
  inked(g, P('M150 140 Q148 86 200 84 Q252 86 250 140 Q238 108 200 108 Q162 108 150 140 Z'), '#c7c7c1', 6);
  g.fillStyle = ENCRE; g.fill(ellipse(182, 146, 4.5, 4)); g.fill(ellipse(218, 146, 4.5, 4));
  line(g, 'M168 134 L194 136', 4); line(g, 'M206 136 L232 134', 4);
  line(g, 'M170 122 Q200 116 230 122', 2, '#8d6247');
  ombrer(g, 400, 1000, 172, 112, 'rgba(60,28,10,.3)');
  return decouper(c);
}

export function figurineAliceDos() {
  const [c, g] = toile(400, 1000);
  inked(g, P('M182 186 L218 186 L218 236 L182 236 Z'), '#e2c6a4');
  inked(g, P('M140 700 L182 700 L178 925 L150 925 Z'), '#1d1b1e');
  inked(g, P('M218 700 L260 700 L250 925 L222 925 Z'), '#1d1b1e');
  inked(g, P('M140 915 Q162 902 186 916 L186 950 L136 950 Z'), '#121012');
  inked(g, P('M214 915 Q238 902 262 916 L264 950 L212 950 Z'), '#121012');
  // manteau vert bouteille, couture dans le dos, ceinture
  inked(g, P('M104 240 Q200 216 296 240 L318 720 Q200 740 82 720 Z'), '#2c6a4f');
  line(g, 'M200 250 L200 728', 3.5);
  inked(g, P('M98 440 L302 440 L304 470 L96 470 Z'), '#22513c', 5);
  // bras le long du corps, sac cognac
  inked(g, P('M104 248 Q76 400 92 560 L124 566 Q118 400 134 262 Z'), '#2c6a4f');
  inked(g, P('M296 248 Q324 400 308 560 L276 566 Q282 400 266 262 Z'), '#2c6a4f');
  line(g, 'M120 250 L300 520', 6, '#5a3416');
  inked(g, P('M282 500 L350 506 L346 590 L278 584 Z'), '#9c5a2c', 6);
  // tête de dos : cheveux courts ébouriffés brun foncé
  inked(g, ellipse(200, 140, 50, 58), '#3b2a20');
  inked(g, P('M150 120 L160 84 L178 102 L190 74 L204 98 L222 72 L230 100 L248 88 L250 128 Z'), '#3b2a20', 6);
  inked(g, ellipse(150, 146, 7, 12), '#e2c6a4', 4); inked(g, ellipse(250, 146, 7, 12), '#e2c6a4', 4);
  ombrer(g, 400, 1000, 172, 112, 'rgba(10,30,20,.3)');
  return decouper(c);
}

export function figurineAliceFace() {
  const [c, g] = toile(400, 1000);
  inked(g, P('M182 186 L218 186 L218 236 L182 236 Z'), '#e2c6a4');
  line(g, 'M191 224 Q200 228 209 224', 2.5, '#c48c80'); // cicatrice de trachéotomie
  inked(g, P('M140 700 L182 700 L178 925 L150 925 Z'), '#1d1b1e');
  inked(g, P('M218 700 L260 700 L250 925 L222 925 Z'), '#1d1b1e');
  inked(g, P('M140 915 Q162 902 186 916 L186 950 L136 950 Z'), '#121012');
  inked(g, P('M214 915 Q238 902 262 916 L264 950 L212 950 Z'), '#121012');
  // manteau vert bouteille ouvert sur un haut sombre
  inked(g, P('M104 240 Q200 216 296 240 L318 720 Q200 740 82 720 Z'), '#2c6a4f');
  inked(g, P('M172 236 L228 236 L222 712 L178 712 Z'), '#1d1b1e', 5);
  line(g, 'M150 244 L180 330 L172 520', 4); line(g, 'M250 244 L220 330 L228 520', 4);
  inked(g, P('M104 248 Q76 400 92 560 L124 566 Q118 400 134 262 Z'), '#2c6a4f');
  inked(g, P('M296 248 Q324 400 308 560 L276 566 Q282 400 266 262 Z'), '#2c6a4f');
  inked(g, ellipse(108, 572, 15, 14), '#e2c6a4', 5); inked(g, ellipse(292, 572, 15, 14), '#e2c6a4', 5);
  line(g, 'M280 250 L110 520', 6, '#5a3416');
  inked(g, P('M52 500 L120 506 L116 590 L48 584 Z'), '#9c5a2c', 6);
  // visage anguleux, cheveux courts ébouriffés
  inked(g, P('M152 130 Q150 82 200 80 Q250 82 248 130 L246 168 Q238 196 200 204 Q162 196 154 168 Z'), '#e2c6a4');
  g.fillStyle = ENCRE; g.fill(ellipse(182, 140, 4.5, 4.5)); g.fill(ellipse(218, 140, 4.5, 4.5));
  line(g, 'M168 126 L194 124', 5); line(g, 'M206 124 L232 126', 5);
  line(g, 'M190 176 L210 176', 3, '#8a4a40');
  inked(g, P('M148 136 Q144 80 200 74 Q256 80 252 136 L242 112 L230 122 L218 98 L204 116 L190 94 L176 116 L164 102 Z'), '#3b2a20', 6);
  ombrer(g, 400, 1000, 172, 112, 'rgba(10,30,20,.3)');
  return decouper(c);
}
