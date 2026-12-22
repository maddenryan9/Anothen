import type { Href } from 'expo-router';

import data from './struggles.json';

// "I'm struggling with…" topics (tools/build_struggles.py, BSB).
export type Struggle = {
  id: string; name: string; title: string; verse: { ref: string; text: string };
  teaching: string[]; prayer: string; step: string; go?: { label: string; href: Href }; care: string;
};
export const STRUGGLES = data.topics as Struggle[];
export const struggleById = (id: string) => STRUGGLES.find((t) => t.id === id);

/** One calm color for the whole section, including the help page. */
export const CALM = '#9dc4ff';
export const CALM_GLOW = 'rgba(157,196,255,0.16)';

// Checked 2026-12-21 against cdc.gov/howrightnow, 988.ca and findahelpline.com.
export type HelpLine = { title: string; line: string; actions: { label: string; url: string }[] };
export const HELP_LINES: HelpLine[] = [
  { title: 'Thinking about suicide or hurting yourself', line: 'Call or text 988 in the US or Canada. It’s free, private and open day and night.', actions: [{ label: 'Call 988', url: 'tel:988' }, { label: 'Text 988', url: 'sms:988' }] },
  { title: 'In danger right now', line: 'Call 911, or your local emergency number.', actions: [{ label: 'Call 911', url: 'tel:911' }] },
  { title: 'Someone is hurting you', line: 'US Domestic Violence Hotline: 800-799-7233, or text START to 88788.', actions: [{ label: 'Call', url: 'tel:18007997233' }, { label: 'Text', url: 'sms:88788' }] },
  { title: 'Outside the US and Canada', line: 'Find a free helpline in your country at findahelpline.com.', actions: [{ label: 'Find a helpline', url: 'https://findahelpline.com' }] },
];
