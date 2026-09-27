import { useColorScheme } from 'react-native';
import { useStore } from '@/store/store';

export type Theme = {
  dark: boolean;
  bg: string; surface: string; surface2: string; ink: string; muted: string; faint: string;
  line: string; cell: string; accent: string; accentInk: string; accentSoft: string;
  hero1: string; hero2: string; warn: string; bad: string; good: string;
  goldA: string; goldB: string; goldC: string; goldInk: string;
};

const LIGHT: Theme = {
  dark: false, bg: '#F3F2EF', surface: '#FFFFFF', surface2: '#F8F7F4', ink: '#2C2C2A', muted: '#6D6A63', faint: '#9A968E',
  line: '#E4E1DA', cell: '#E9E6E0', accent: '#D85A30', accentInk: '#993C1D', accentSoft: '#FBE9E1',
  hero1: '#2C2C2A', hero2: '#4A2C1E', warn: '#B7791F', bad: '#C23B3B', good: '#2F9E6B',
  goldA: '#F9E08B', goldB: '#D9A521', goldC: '#A87908', goldInk: '#8A6200',
};
const DARK: Theme = {
  ...LIGHT, dark: true, bg: '#1A1A19', surface: '#242422', surface2: '#2B2B29', ink: '#F1EFEA', muted: '#A8A49B', faint: '#78756E',
  line: '#363532', cell: '#34332F', accent: '#E86C3E', accentInk: '#F29B76', accentSoft: '#3A2419',
  warn: '#E3A948', bad: '#EE6B6B', goldInk: '#F4CB5A',
};
const SKINS: Record<string, Partial<Theme>> = {
  street: { dark: true, bg: '#1C1B19', surface: '#2A2926', surface2: '#33322E', ink: '#F1EEE8', muted: '#AFAAA0', faint: '#7C786F', line: '#3E3C38', cell: '#3A3834', accent: '#E8642F', accentInk: '#F29B76', accentSoft: '#3F2618', hero1: '#121110', hero2: '#3A1E10', warn: '#E3A948', bad: '#EE6B6B', goldInk: '#F4CB5A' },
  forest: { dark: false, bg: '#EDF1EA', surface: '#FFFFFF', surface2: '#F4F7F2', ink: '#1F2A22', muted: '#5E6B61', faint: '#8E998F', line: '#DCE4D8', cell: '#E2E9DE', accent: '#2F7D55', accentInk: '#1F5C3D', accentSoft: '#DDEEE3', hero1: '#1E3326', hero2: '#2F5A3E' },
  midnight: { dark: true, bg: '#0D1120', surface: '#171C2E', surface2: '#1E2439', ink: '#E8EAF6', muted: '#A0A6C4', faint: '#6D7394', line: '#2A3150', cell: '#252B45', accent: '#7C8CFF', accentInk: '#AEB8FF', accentSoft: '#232B55', hero1: '#0A0D1A', hero2: '#26306B', warn: '#E3A948', bad: '#EE6B6B', goldInk: '#F4CB5A' },
  arctic: { dark: false, bg: '#EAF2F7', surface: '#FFFFFF', surface2: '#F3F8FB', ink: '#17303F', muted: '#577080', faint: '#8BA0AD', line: '#D5E3EC', cell: '#DDE9F0', accent: '#1E88C7', accentInk: '#135E8C', accentSoft: '#DCEEF9', hero1: '#10324A', hero2: '#1E6A99' },
  gold: { dark: true, bg: '#16130B', surface: '#221E12', surface2: '#2A2517', ink: '#F6EED8', muted: '#BDB08A', faint: '#877C5C', line: '#3A331F', cell: '#332D1B', accent: '#E0AE2E', accentInk: '#F2C14E', accentSoft: '#3A2F12', hero1: '#0E0C06', hero2: '#4A3A10', warn: '#E3A948', bad: '#EE6B6B', goldInk: '#F4CB5A' },
};

/** Section colours (Habits / Skills / Gym). */
export const SEC = { habits: '#2F9E6B', skills: '#5B5BD6', gym: '#D85A30' };

/** The active theme: device light/dark, overridden by an equipped skin. */
export function useTheme(): Theme {
  const scheme = useColorScheme();
  const grit = useStore(s => s.grit);
  const base = scheme === 'dark' ? DARK : LIGHT;
  const skin = grit.skin;
  // A skin is only ever equipped once it's owned or unlocked, so trust the stored choice.
  if (skin && skin !== 'default' && SKINS[skin]) {
    return { ...base, ...SKINS[skin] } as Theme;
  }
  return base;
}

/** Mix a hex colour with another (0–1 of `b`). Used for tints. */
export function mix(a: string, b: string, t: number) {
  const pa = hex(a), pb = hex(b);
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `#${c.map(v => v.toString(16).padStart(2, '0')).join('')}`;
}
export function alpha(a: string, o: number) {
  const [r, g, b] = hex(a);
  return `rgba(${r},${g},${b},${o})`;
}
function hex(h: string) {
  const s = h.replace('#', '');
  const f = s.length === 3 ? s.split('').map(c => c + c).join('') : s;
  return [0, 2, 4].map(i => parseInt(f.slice(i, i + 2), 16));
}
