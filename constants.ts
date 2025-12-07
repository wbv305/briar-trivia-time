import { ProfileColor, Soundtrack } from './types';

export const COLORS: ProfileColor[] = [
  'Pink', 'Red', 'Orange', 'Yellow', 
  'Light Green', 'Dark Green', 'Light Blue', 
  'Dark Blue', 'Light Purple', 'Dark Purple', 
  'White', 'Black'
];

export const SOUNDTRACKS: Soundtrack[] = [
  'Bell Tower', 'Chimes', 'Harp', 
  'Piano Riff', 'Ripples', 'Twinkle'
];

// Tailwind mappings for colors
export const COLOR_MAP: Record<ProfileColor, string> = {
  'Pink': 'bg-pink-500 text-white border-pink-700',
  'Red': 'bg-red-500 text-white border-red-700',
  'Orange': 'bg-orange-500 text-white border-orange-700',
  'Yellow': 'bg-yellow-400 text-black border-yellow-600',
  'Light Green': 'bg-lime-400 text-black border-lime-600',
  'Dark Green': 'bg-green-700 text-white border-green-900',
  'Light Blue': 'bg-sky-400 text-black border-sky-600',
  'Dark Blue': 'bg-blue-800 text-white border-blue-950',
  'Light Purple': 'bg-purple-400 text-white border-purple-600',
  'Dark Purple': 'bg-purple-900 text-white border-purple-950',
  'White': 'bg-white text-black border-gray-300',
  'Black': 'bg-black text-white border-gray-700',
};

// Placeholder URLs for sounds (using free reliable sources or data URIs if possible)
// In a real app, these would be local assets. We'll use some generic CDN links.
export const SOUND_URLS: Record<Soundtrack, string> = {
  'Bell Tower': 'https://actions.google.com/sounds/v1/foley/church_bell.ogg',
  'Chimes': 'https://actions.google.com/sounds/v1/cartoon/cartoon_cowbell.ogg', 
  'Harp': 'https://actions.google.com/sounds/v1/cartoon/harp_strum.ogg', // Approximate
  'Piano Riff': 'https://actions.google.com/sounds/v1/cartoon/cartoon_boing.ogg', // Placeholder for riff
  'Ripples': 'https://actions.google.com/sounds/v1/water/bubbles.ogg',
  'Twinkle': 'https://actions.google.com/sounds/v1/science_fiction/scifi_laser.ogg', // Placeholder
};

export const WRONG_ANSWER_SOUND = 'https://actions.google.com/sounds/v1/cartoon/clang_and_wobble.ogg'; 

export const TOPICS = ['Organelles', 'Sequences'] as const;
export const QUESTION_COUNTS = [5, 10, 15, 20] as const;