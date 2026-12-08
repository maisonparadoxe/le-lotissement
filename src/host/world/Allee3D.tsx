// Composant React autour du monde en 2,5D de l'allée des Tilleuls.

import { useEffect, useRef } from 'react';
import { AlleeWorld, type Moment, type WorldActor, type WorldSpot } from './AlleeWorld.ts';

export interface Allee3DProps {
  moment: Moment;
  aliceVisible: boolean;
  acteurs: WorldActor[];
  spots: WorldSpot[];
  regard: [number, number];
  pad: { x: number; z: number };
  aller: { spot: string; n: number } | null;
  onNear: (spot: string | null) => void;
  onArrive: (spot: string) => void;
}

export function Allee3D(p: Allee3DProps) {
  const box = useRef<HTMLDivElement>(null);
  const monde = useRef<AlleeWorld | null>(null);
  const rappels = useRef({ onNear: p.onNear, onArrive: p.onArrive });
  rappels.current = { onNear: p.onNear, onArrive: p.onArrive };

  useEffect(() => {
    if (!box.current) return;
    let w: AlleeWorld;
    try {
      w = new AlleeWorld(box.current);
    } catch {
      return; // pas de WebGL : le décor reste vide, la partie continue
    }
    w.onNear = (s) => rappels.current.onNear(s);
    w.onArrive = (s) => rappels.current.onArrive(s);
    monde.current = w;
    return () => {
      w.dispose();
      monde.current = null;
    };
  }, []);

  useEffect(() => monde.current?.setMoment(p.moment), [p.moment]);
  useEffect(() => monde.current?.setAlice(p.aliceVisible), [p.aliceVisible]);
  const cleActeurs = JSON.stringify(p.acteurs);
  useEffect(() => monde.current?.setActeurs(p.acteurs), [cleActeurs]);
  const cleSpots = JSON.stringify(p.spots);
  useEffect(() => monde.current?.setExploration(p.spots), [cleSpots]);
  useEffect(() => monde.current?.setRegard(...p.regard), [p.regard[0], p.regard[1]]);
  useEffect(() => monde.current?.setPad(p.pad.x, p.pad.z), [p.pad.x, p.pad.z]);
  useEffect(() => {
    if (p.aller) monde.current?.allerA(p.aller.spot);
  }, [p.aller?.n]);

  return <div className="world" ref={box} />;
}
