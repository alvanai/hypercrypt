import type { BackgroundId } from '../types'

export interface BackgroundOption {
  id: BackgroundId
  label: string
  hint: string
}

export const BACKGROUNDS: BackgroundOption[] = [
  { id: 'plain', label: 'Plain', hint: 'Nothing but the void.' },
  { id: 'dots', label: 'Dots', hint: 'A field of quiet specks.' },
  { id: 'grid', label: 'Grid', hint: 'Graph paper from a mad lab.' },
  { id: 'brick', label: 'Brick', hint: 'Something is behind the wall.' },
  { id: 'checker', label: 'Check', hint: 'A floor that goes on forever.' },
  { id: 'waves', label: 'Waves', hint: 'Static from the other side.' },
  { id: 'noise', label: 'Noise', hint: 'Television snow at 3 a.m.' },
  { id: 'stars', label: 'Stars', hint: 'A sky with no moon.' },
  { id: 'spider', label: 'Web', hint: 'Someone has been waiting.' },
]

export const BACKGROUND_IDS = new Set<BackgroundId>(BACKGROUNDS.map((item) => item.id))
