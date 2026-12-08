import { StrictMode, useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import QRCode from 'qrcode';
import { phoneMode, PHONE_MODE_LABEL, type GameState, type Input, type PhoneMode } from '../../shared/engine.ts';
import type { ControllerStatus, Fx, ServerMsg } from '../../shared/protocol.ts';
import { episode1 } from '../../shared/story/episode1.ts';
import { unlockAudio } from '../common/feedback.ts';
import { storage, useLink, type Link } from '../common/net.ts';
import { ControllerView } from '../controller/ControllerView.tsx';
import { ClockMenu } from './ClockMenu.tsx';
import { LIVE_DEFAULT, Stage, type LiveFx, type TextSpeed } from './Stage.tsx';
import '../styles/menu.css';
import '../styles/host.css';
import '../styles/controller.css';

const story = episode1;
const KEY = 'lotissement.ecran';

interface HostSession {
  sessionId: string;
  hostKey: string;
  pairToken: string | null;
  pairExpiresAt: number | null;
  lanAddresses: string[];
  port: number;
}

function joinUrl(s: HostSession): string | null {
  if (!s.pairToken) return null;
  const local = ['localhost', '127.0.0.1', '[::1]', '::1'].includes(location.hostname);
  const base = local && s.lanAddresses[0] ? `${location.protocol}//${s.lanAddresses[0]}:${location.port || s.port}` : location.origin;
  return `${base}/m#${s.pairToken}`;
}

function Qr({ url }: { url: string }) {
  const [svg, setSvg] = useState('');
  useEffect(() => {
    QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#1A1416', light: '#F3EDE2' } }).then(setSvg, () => setSvg(''));
  }, [url]);
  return <div className="qr" dangerouslySetInnerHTML={{ __html: svg }} />;
}

function PairingPanel({ session, status, compact = false }: { session: HostSession; status: ControllerStatus; compact?: boolean }) {
  const url = joinUrl(session);
  if (!url) return null;
  return (
    <div className={`pairing ${compact ? 'compact' : ''}`}>
      <Qr url={url} />
      <div className="pairing-text">
        <p className="pairing-title">Scannez avec votre téléphone</p>
        <p>Il deviendra votre manette, puis le téléphone de l’héroïne, un digicode…</p>
        <p className="url">{url.replace(/#.*/, '')}</p>
        <p className="small">Téléphone et ordinateur doivent être sur le même réseau Wi-Fi. Le code expire au bout de 10 minutes.</p>
        {status === 'deconnectee' && <p className="small warn">Scanner ce code remplacera la manette actuelle.</p>}
      </div>
    </div>
  );
}

function TextSpeedChoice({ value, onChange }: { value: TextSpeed; onChange: (v: TextSpeed) => void }) {
  const items: { id: TextSpeed; label: string }[] = [
    { id: 'normale', label: 'Normale' },
    { id: 'rapide', label: 'Rapide' },
    { id: 'instantanee', label: 'Instantanée' },
  ];
  return (
    <div className="seg-row">
      <span>Vitesse du texte</span>
      <div className="seg" role="radiogroup" aria-label="Vitesse du texte">
        {items.map((i) => (
          <button key={i.id} role="radio" aria-checked={value === i.id} className={value === i.id ? 'on' : ''} onClick={() => onChange(i.id)}>
            {i.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function App() {
  const [session, setSession] = useState<HostSession | null>(null);
  const [state, setState] = useState<GameState | null>(null);
  const [ctrl, setCtrl] = useState<ControllerStatus>('aucune');
  const [offset, setOffset] = useState(0);
  const [solo, setSolo] = useState(false);
  const [menu, setMenu] = useState(false);
  const [textSpeed, setTextSpeed] = useState<TextSpeed>(() => {
    const v = storage.get('lotissement.vitesse');
    return v === 'rapide' || v === 'instantanee' ? v : 'normale';
  });
  const chooseSpeed = (v: TextSpeed) => {
    setTextSpeed(v);
    storage.set('lotissement.vitesse', v);
  };
  const [toast, setToast] = useState<string | null>(null);
  const [live, setLive] = useState<LiveFx>(LIVE_DEFAULT);

  const applyFx = useCallback((fx: Fx) => {
    setLive((l) =>
      fx.kind === 'keypad-entry'
        ? { ...l, keypadEntry: fx.value }
        : fx.kind === 'qte-progress'
          ? { ...l, qteProgress: fx.value }
          : fx.kind === 'nav-hover'
            ? { ...l, navHover: fx.spot }
            : fx.kind === 'viewfinder'
              ? { ...l, vf: { x: fx.x, y: fx.y, zoom: fx.zoom, focus: fx.focus } }
              : fx.kind === 'pad'
                ? { ...l, pad: { x: Math.max(-1, Math.min(1, Number(fx.x) || 0)), z: Math.max(-1, Math.min(1, Number(fx.z) || 0)) } }
                : fx.kind === 'nav-goto'
                  ? { ...l, aller: typeof fx.spot === 'string' ? { spot: fx.spot, n: (l.aller?.n ?? 0) + 1 } : l.aller }
              : fx.kind === 'choice-aim'
                ? { ...l, choiceAim: typeof fx.option === 'string' ? fx.option : null, choiceLift: 0 }
                : fx.kind === 'choice-lift'
                  ? { ...l, choiceLift: Math.min(1, Math.max(0, Number(fx.value) || 0)) }
              : fx.kind === 'pulse'
                ? { ...l, pulse: l.pulse + 1 }
                : fx.kind === 'mirror-wipe'
                  ? { ...l, mirrorWipe: Math.max(l.mirrorWipe, Math.min(1, Math.max(0, fx.value))) }
                  : l,
    );
  }, []);

  const onOpen = useCallback((l: Link) => {
    let saved: { sessionId?: string; hostKey?: string } = {};
    try {
      saved = JSON.parse(sessionStorage.getItem(KEY) ?? '{}');
    } catch {
      /* nouvelle session */
    }
    l.send({ t: 'host-hello', ...saved });
  }, []);

  const onMessage = useCallback(
    (m: ServerMsg) => {
      switch (m.t) {
        case 'host-session':
          setSession(m);
          try {
            sessionStorage.setItem(KEY, JSON.stringify({ sessionId: m.sessionId, hostKey: m.hostKey }));
          } catch {
            /* rechargement = nouvelle partie */
          }
          break;
        case 'state':
          setState(m.state);
          setOffset(m.serverTime - Date.now());
          break;
        case 'controller':
          setCtrl(m.status);
          break;
        case 'fx':
          applyFx(m.fx);
          break;
      }
    },
    [applyFx],
  );

  const [link, net] = useLink(onOpen, onMessage);
  const send = useCallback((input: Input) => link?.send({ t: 'input', input }), [link]);

  // Annonce visuelle de la transformation du téléphone.
  const mode: PhoneMode | null = state ? phoneMode(story, state) : null;
  const prevMode = useRef<PhoneMode | null>(null);
  useEffect(() => {
    if (!mode) return;
    if (prevMode.current && prevMode.current !== mode && mode !== 'telecommande' && mode !== 'fin' && mode !== 'attente') {
      setToast(`Votre téléphone devient : ${PHONE_MODE_LABEL[mode]}`);
      const t = setTimeout(() => setToast(null), 2600);
      prevMode.current = mode;
      return () => clearTimeout(t);
    }
    prevMode.current = mode;
  }, [mode]);

  // Réinitialise les effets éphémères à chaque changement de nœud.
  useEffect(() => setLive(LIVE_DEFAULT), [state?.nodeId]);

  // En mode sans téléphone, le clavier fait avancer les dialogues.
  useEffect(() => {
    if (!solo) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === ' ' || e.key === 'Enter') && (e.target as HTMLElement).tagName !== 'INPUT' && (e.target as HTMLElement).tagName !== 'BUTTON') {
        e.preventDefault();
        send({ type: 'advance' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [solo, send]);

  const phoneMissing = !solo && state?.started && ctrl !== 'connectee';

  return (
    <div className={`host ${solo ? 'with-solo' : ''}`} onPointerDown={unlockAudio}>
      <div className="frame">
        {state && state.started ? (
          <Stage story={story} state={state} live={live} serverOffset={offset} textSpeed={textSpeed} send={send} />
        ) : (
          <ClockMenu
            initial="nouvelle"
            status={
              solo ? (
                <span>Mode sans téléphone</span>
              ) : ctrl === 'connectee' ? (
                <span className="ok">● Téléphone relié</span>
              ) : net !== 'connecte' ? (
                <span>Connexion au serveur…</span>
              ) : (
                <span>Aucun téléphone relié</span>
              )
            }
            items={[
              {
                id: 'telephone',
                label: 'Relier un téléphone',
                h: 0,
                m: 21,
                heure: '00 h 21',
                phrase: 'Sous le dernier lampadaire, quelqu’un photographie. Votre téléphone devient la manette.',
                panneau: (
                  <>
                    <h2>Relier un téléphone</h2>
                    <p className="cm-sous">Il deviendra votre manette, puis le téléphone de l’héroïne, un digicode, un viseur…</p>
                    {ctrl === 'connectee' && !solo ? (
                      <p>● Téléphone relié. Choisissez « Nouvelle partie », ou appuyez sur « Commencer » sur le téléphone.</p>
                    ) : solo ? (
                      <p>Mode sans téléphone : la manette s’affiche à droite de l’écran.</p>
                    ) : (
                      session && <PairingPanel session={session} status={ctrl} />
                    )}
                    <button className="ghost-btn" onClick={() => setSolo((v) => !v)}>
                      {solo ? 'Utiliser un téléphone' : 'Jouer sans téléphone'}
                    </button>
                  </>
                ),
              },
              {
                id: 'options',
                label: 'Options',
                h: 16,
                m: 0,
                heure: '16 h 00',
                phrase: 'Béatrice a toujours reçu à seize heures. Réglez le texte et le temps.',
                panneau: (
                  <>
                    <h2>Options</h2>
                    <p className="cm-sous">Seize heures, le thé chez Béatrice. On s’installe à son aise.</p>
                    {state && (
                      <label className="toggle">
                        <input type="checkbox" checked={state.settings.extendedTime} onChange={(e) => send({ type: 'settings', extendedTime: e.target.checked })} />
                        <span className="toggle-track" />
                        <span>Temps élargi pour les actions</span>
                      </label>
                    )}
                    <TextSpeedChoice value={textSpeed} onChange={chooseSpeed} />
                  </>
                ),
              },
              {
                id: 'nouvelle',
                label: 'Nouvelle partie',
                h: 23,
                m: 47,
                heure: '21 juin · 23 h 47',
                phrase: 'Dix ans plus tard, elle revient à Bellécourt. Personne ne la reconnaît. Pas encore.',
                // Sans manette, on propose d'abord de relier un téléphone (ou de jouer sans).
                action: () => {
                  if (!solo && ctrl !== 'connectee') return false;
                  send({ type: 'start' });
                  return true;
                },
                panneau: (
                  <>
                    <h2>Avant de commencer</h2>
                    <p className="cm-sous">Le jeu se joue avec votre téléphone comme manette.</p>
                    {session && !solo && ctrl !== 'connectee' && <PairingPanel session={session} status={ctrl} />}
                    <button
                      className="ghost-btn"
                      onClick={() => {
                        setSolo(true);
                        send({ type: 'start' });
                      }}
                    >
                      Jouer sans téléphone
                    </button>
                  </>
                ),
              },
            ]}
          />
        )}

        {state?.started && (
          <div className="hud">
            <div className={`phone-pill ${solo ? 'solo' : ctrl}`}>
              <span className="dot" />
              {solo ? 'Sans téléphone' : ctrl === 'connectee' ? `Téléphone · ${mode ? PHONE_MODE_LABEL[mode] : ''}` : 'Téléphone déconnecté'}
            </div>
            <button className="menu-btn" onClick={() => setMenu((m) => !m)} aria-expanded={menu}>
              Menu
            </button>
          </div>
        )}

        {toast && !solo && (
          <div className="mode-toast" key={toast}>
            <div className="mini-phone">
              <span />
            </div>
            {toast}
          </div>
        )}

        {phoneMissing && session && (
          <div className="reconnect-banner">
            <p>
              <strong>Téléphone déconnecté.</strong> Il se reconnectera automatiquement dès qu’il retrouvera le réseau.
            </p>
            {ctrl === 'deconnectee' && !menu && (
              <button className="ghost-btn" onClick={() => setMenu(true)}>
                Afficher le QR code
              </button>
            )}
            {ctrl === 'aucune' && <PairingPanel session={session} status={ctrl} compact />}
          </div>
        )}

        {menu && session && (
          <div className="menu-panel">
            <h3>Menu</h3>
            {!solo && <PairingPanel session={session} status={ctrl} compact />}
            {!solo && ctrl !== 'aucune' && (
              <button className="ghost-btn" onClick={() => link?.send({ t: 'host-new-pairing' })}>
                Déconnecter le téléphone et générer un nouveau code
              </button>
            )}
            <button className="ghost-btn" onClick={() => setSolo((s) => !s)}>
              {solo ? 'Revenir au téléphone' : 'Continuer sans téléphone'}
            </button>
            {state && (
              <label className="toggle light">
                <input type="checkbox" checked={state.settings.extendedTime} onChange={(e) => send({ type: 'settings', extendedTime: e.target.checked })} />
                <span className="toggle-track" />
                <span>Temps élargi pour les actions</span>
              </label>
            )}
            <TextSpeedChoice value={textSpeed} onChange={chooseSpeed} />
            <button
              className="ghost-btn"
              onClick={() => {
                if (confirm('Revenir au menu principal ? La partie en cours sera perdue.')) {
                  send({ type: 'menu' });
                  setMenu(false);
                }
              }}
            >
              Retour au menu principal
            </button>
            <button
              className="ghost-btn danger"
              onClick={() => {
                if (confirm('Recommencer l’épisode depuis le début ?')) {
                  send({ type: 'restart' });
                  setMenu(false);
                }
              }}
            >
              Recommencer l’épisode
            </button>
            <button className="ghost-btn" onClick={() => setMenu(false)}>
              Fermer
            </button>
          </div>
        )}
      </div>

      {solo && state && (
        <aside className="solo-phone">
          <div className="phone-frame">
            <ControllerView story={story} state={state} send={send} sendFx={applyFx} connection="solo" serverOffset={offset} />
          </div>
        </aside>
      )}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
