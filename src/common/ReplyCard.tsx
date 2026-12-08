// Une réplique d'Alice présentée comme une carte (même cadre que les arcanes).
// Utilisée par la main de cartes du téléphone et par l'écran principal.

import type { ChoiceOption, Tone } from '../../shared/types.ts';

export const TONE_LABEL: Record<Tone, string> = {
  franchise: 'Franchise',
  esquive: 'Esquive',
  mensonge: 'Mensonge',
  retourner: 'Retourner la question',
  action: 'Agir',
};

export const TONE_GLYPH: Record<Tone, string> = {
  franchise: '◇',
  esquive: '∼',
  mensonge: '✕',
  retourner: '↺',
  action: '➜',
};

const ROMAINS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

export function ReplyCard({ option, index, label, signature }: { option: ChoiceOption; index: number; label: string; signature: string }) {
  const tone = option.tone ?? 'franchise';
  return (
    <>
      <span className="rc-num">{ROMAINS[index] ?? index + 1}</span>
      <span className="rc-ton">
        <b aria-hidden="true">{TONE_GLYPH[tone]}</b>
        {TONE_LABEL[tone]}
      </span>
      <span className="rc-mots">« {label} »</span>
      <span className="rc-pied">{signature}</span>
    </>
  );
}
