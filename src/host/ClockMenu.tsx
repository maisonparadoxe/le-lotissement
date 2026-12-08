// Menu principal : une horloge gravée qui tourne à chaque choix. Chaque entrée
// est une heure de l'histoire ; l'entrée active passe dans un bandeau bordeaux.
// Validé par l'auteur à partir de la maquette prototypes/menu-principal.html.

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

export interface ClockItem {
  id: string;
  label: string;
  h: number;
  m: number;
  heure: string;
  phrase: string;
  /** Contenu ouvert dans une fiche de papier sous le bandeau. */
  panneau?: ReactNode;
  /** Action immédiate ; si elle renvoie false, la fiche s'ouvre à la place. */
  action?: () => boolean;
}

const angleHeure = (c: ClockItem) => ((c.h % 12) + c.m / 60) * 30;
const angleMinute = (c: ClockItem) => c.m * 6;
/** Rejoint l'angle voulu par le chemin le plus court, en cumulant les tours. */
const proche = (actuel: number, voulu: number) => actuel + ((((voulu - actuel) % 360) + 540) % 360) - 180;

let audio: AudioContext | null = null;
function tic(fort = false) {
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
  } catch {
    return;
  }
  const a = audio;
  const t = a.currentTime;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * 0.04), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 6);
  const s = a.createBufferSource();
  const f = a.createBiquadFilter();
  const g = a.createGain();
  s.buffer = buf;
  f.type = 'bandpass';
  f.frequency.value = fort ? 900 : 2600;
  f.Q.value = 3;
  g.gain.value = fort ? 0.9 : 0.5;
  s.connect(f).connect(g).connect(a.destination);
  s.start(t);
  if (fort) {
    const o = a.createOscillator();
    const og = a.createGain();
    o.frequency.value = 98;
    og.gain.setValueAtTime(0.25, t);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    o.connect(og).connect(a.destination);
    o.start(t);
    o.stop(t + 1.7);
  }
}

const ROMAINS = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

function Cadran() {
  const pt = (deg: number, r: number) => [Math.sin((deg * Math.PI) / 180) * r, -Math.cos((deg * Math.PI) / 180) * r];
  return (
    <>
      <defs>
        <pattern id="cm-trame" width="5" height="5" patternUnits="userSpaceOnUse">
          <line x1="0" y1="2.5" x2="5" y2="2.5" stroke="#efe6d4" strokeWidth=".8" opacity=".35" />
        </pattern>
        <radialGradient id="cm-fond">
          <stop offset="0" stopColor="#211b1f" />
          <stop offset="1" stopColor="#0e0c0f" />
        </radialGradient>
      </defs>
      <circle r="498" fill="url(#cm-fond)" />
      <g fill="none" stroke="#efe6d4">
        <circle r="494" strokeWidth="3" />
        <circle r="482" strokeWidth="1" />
        <circle r="372" strokeWidth="1.5" />
        <circle r="336" strokeWidth="1" />
        <circle r="252" strokeWidth="2" />
        <circle r="244" strokeWidth=".8" />
      </g>
      <g stroke="#efe6d4">
        {Array.from({ length: 60 }, (_, i) => {
          const long = i % 5 === 0;
          const [x1, y1] = pt(i * 6, long ? 440 : 458);
          const [x2, y2] = pt(i * 6, 478);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={long ? 4 : 1.5} />;
        })}
      </g>
      <g fill="#efe6d4" fontFamily="'Bodoni Moda', Didot, Georgia, serif" fontSize="46" textAnchor="middle">
        {ROMAINS.map((r, i) => (
          <text key={r} transform={`rotate(${i * 30}) translate(0 -392)`} dy="16">
            {r}
          </text>
        ))}
      </g>
      <g stroke="#efe6d4" strokeWidth=".7" opacity=".55">
        {Array.from({ length: 144 }, (_, i) => {
          const [x1, y1] = pt(i * 2.5, 338);
          const [x2, y2] = pt(i * 2.5, 370);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />;
        })}
      </g>
      {/* médaillon : le lotissement gravé, la fenêtre du n°9 en bordeaux */}
      <circle r="240" fill="url(#cm-trame)" />
      <g stroke="#efe6d4" strokeWidth="3" strokeLinejoin="round" fill="#0e0c0f">
        <path d="M-200 110 V30 L-140 -20 L-80 30 V110 Z" />
        <path d="M-60 110 V10 L0 -48 L60 10 V110 Z" />
        <path d="M80 110 V30 L140 -20 L200 30 V110 Z" />
      </g>
      <g fill="none" stroke="#efe6d4" strokeWidth="2">
        <rect x="-160" y="44" width="26" height="30" />
        <rect x="-20" y="30" width="40" height="34" />
        <rect x="120" y="44" width="26" height="30" />
      </g>
      <rect x="-20" y="30" width="40" height="34" fill="#7a1f2f" />
      <text y="96" fill="#efe6d4" fontFamily="'Archivo Narrow', 'Arial Narrow', sans-serif" fontSize="20" letterSpacing="3" textAnchor="middle">
        N°9
      </text>
      <path d="M-236 118 H236" stroke="#efe6d4" strokeWidth="2" />
      <text y="168" fill="#efe6d4" fontFamily="'Bodoni Moda', Didot, Georgia, serif" fontStyle="italic" fontSize="30" textAnchor="middle">
        Bellécourt
      </text>
      <text y="-140" fill="#efe6d4" fontFamily="'Archivo Narrow', 'Arial Narrow', sans-serif" fontSize="17" letterSpacing="6" textAnchor="middle" opacity=".8">
        DOMAINE · 1987
      </text>
    </>
  );
}

export function ClockMenu({ items, initial, status }: { items: ClockItem[]; initial: string; status: ReactNode }) {
  const [sel, setSel] = useState(() => Math.max(0, items.findIndex((i) => i.id === initial)));
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [son, setSon] = useState(true);
  const [anim, setAnim] = useState(0);
  const angles = useRef({ rot: 90 - angleHeure(items[sel]), h: angleHeure(items[sel]), m: angleMinute(items[sel]) });
  const boutons = useRef<(HTMLButtonElement | null)[]>([]);
  const c = items[sel];

  const choisir = useCallback(
    (i: number) => {
      const n = (i + items.length) % items.length;
      if (n === sel) return;
      const it = items[n];
      const a = angles.current;
      a.rot = proche(a.rot, 90 - angleHeure(it));
      a.h = proche(a.h, angleHeure(it));
      a.m = proche(a.m, angleMinute(it));
      setSel(n);
      setOuvert(null);
      setAnim((x) => x + 1);
      if (son) tic();
      boutons.current[n]?.focus({ preventScroll: true });
    },
    [items, sel, son],
  );

  const activer = useCallback(() => {
    if (son) tic(true);
    if (c.action && c.action()) return;
    if (c.panneau) setOuvert(c.id);
  }, [c, son]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest?.('.cm-panneau')) {
        if (e.key === 'Escape') setOuvert(null);
        return;
      }
      if (e.key === 'Escape') return setOuvert(null);
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        choisir(sel - 1);
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        choisir(sel + 1);
      } else if (e.key === 'Enter' && !(e.target as HTMLElement).closest?.('button')) {
        e.preventDefault();
        activer();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [choisir, activer, sel]);

  const molette = useRef(0);
  const glisse = useRef<number | null>(null);
  const a = angles.current;
  const copeaux = Array.from({ length: 6 }, (_, k) => ({
    s: 8 + ((k * 37 + anim * 13) % 14),
    x: 40 + ((k * 61 + anim * 29) % 100) * 4,
    y: (k % 2 ? -1 : 1) * (40 + ((k * 23 + anim * 7) % 34)),
    r: (k * 53 + anim * 31) % 180,
  }));

  return (
    <div
      className={`cm ${ouvert ? 'avec-panneau' : ''}`}
      onWheel={(e) => {
        if ((e.target as HTMLElement).closest('.cm-panneau')) return;
        molette.current += e.deltaY;
        if (Math.abs(molette.current) > 60) {
          choisir(sel + Math.sign(molette.current));
          molette.current = 0;
        }
      }}
    >
      <svg className="cm-toits" viewBox="0 0 1600 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <pattern id="cm-hachure" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="#efe6d4" strokeWidth="1" opacity=".45" />
          </pattern>
        </defs>
        <g fill="url(#cm-hachure)" stroke="#efe6d4" strokeWidth="1.4" strokeLinejoin="round">
          <path d="M520 260 V150 L600 92 L680 150 V260 Z" />
          <path d="M700 260 V140 L800 70 L900 140 V260 Z" />
          <path d="M930 260 V128 H1110 V260 Z" />
          <path d="M1140 260 V156 L1215 100 L1290 156 V260 Z" />
          <path d="M1320 260 V146 L1410 84 L1500 146 V260 Z" />
        </g>
        <rect className="cm-fenetre" x="1040" y="160" width="50" height="30" fill="#f2c27a" />
        <path d="M0 252 H1600" stroke="#efe6d4" strokeWidth="1.4" opacity=".7" />
      </svg>

      <div
        className="cm-roue"
        style={{ '--rot': `${a.rot}deg` } as React.CSSProperties}
        onPointerDown={(e) => (glisse.current = e.clientY)}
        onPointerUp={(e) => {
          if (glisse.current === null) return;
          const dy = e.clientY - glisse.current;
          glisse.current = null;
          if (Math.abs(dy) > 40) choisir(sel + (dy < 0 ? 1 : -1));
        }}
      >
        <div className="cm-bandeau" key={`b${anim}`} />
        <svg className="cm-cadran" viewBox="-500 -500 1000 1000" aria-hidden="true">
          <Cadran />
          <g className="cm-aiguilles" style={{ '--h': `${a.h}deg`, '--m': `${a.m}deg` } as React.CSSProperties}>
            <g className="cm-heures">
              <path d="M0 26 L-11 0 L0 -190 L11 0 Z" fill="#efe6d4" />
              <circle cy="-150" r="15" fill="none" stroke="#efe6d4" strokeWidth="5" />
            </g>
            <g className="cm-minutes">
              <path d="M0 34 L-7 0 L0 -318 L7 0 Z" fill="#efe6d4" />
              <path d="M0 -318 L-11 -292 L0 -300 L11 -292 Z" fill="#a52a3f" />
            </g>
            <circle r="18" fill="#7a1f2f" stroke="#efe6d4" strokeWidth="4" />
          </g>
        </svg>
        <div className="cm-copeaux" key={`c${anim}`} aria-hidden="true">
          {anim > 0 &&
            copeaux.map((p, k) => (
              <i key={k} style={{ '--s': `${p.s}px`, '--x': `calc(var(--D) * .5 + ${p.x}px)`, '--y': `${p.y}px`, '--r': `${p.r}deg`, animationDelay: `${k * 40}ms` } as React.CSSProperties} />
            ))}
        </div>
        <nav className="cm-choix" aria-label="Menu principal">
          {items.map((it, i) => (
            <button
              key={it.id}
              ref={(el) => {
                boutons.current[i] = el;
              }}
              style={{ '--a': `${angleHeure(it)}deg` } as React.CSSProperties}
              aria-current={i === sel}
              tabIndex={i === sel ? 0 : -1}
              autoFocus={i === sel}
              onClick={() => (i === sel ? activer() : choisir(i))}
            >
              <span className="cm-point" />
              {it.label}
            </button>
          ))}
        </nav>
      </div>

      <div className="cm-legende" key={`l${anim}`} aria-live="polite">
        <div className="cm-heure">{c.heure}</div>
        <p>{c.phrase}</p>
      </div>

      <header className="cm-titre">
        <span className="cm-le">Le</span>
        <h1>Lotissement</h1>
        <div className="cm-filet">
          <span>Épisode 1 · Bellécourt</span>
          <i />
        </div>
      </header>

      <button className="cm-son" aria-pressed={son} onClick={() => setSon((v) => !v)}>
        Son
      </button>
      <div className="cm-etat">{status}</div>
      <div className="cm-aide">
        <span>
          <kbd>↑</kbd>
          <kbd>↓</kbd>ou molette : tourner
        </span>
        <span>
          <kbd>Entrée</kbd>choisir
        </span>
      </div>

      {ouvert && (
        <section className="cm-panneau" aria-label={items.find((i) => i.id === ouvert)?.label}>
          {items.find((i) => i.id === ouvert)?.panneau}
          <button className="cm-fermer" onClick={() => setOuvert(null)}>
            Fermer · Échap
          </button>
        </section>
      )}
    </div>
  );
}
