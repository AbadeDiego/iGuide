import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { color } from './theme';

const paths = {
  wave: 'M3 10v4m4-8v12m5-16v20m5-16v12m4-8v4',
  compass: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Zm-6-3-1.7 4.3L9 15l1.7-4.3L15 9Z',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Zm-9-5v5l3 2',
  down: 'm6 9 6 6 6-6',
  pin: 'M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0ZM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  locate: 'M12 2v3m0 14v3M2 12h3m14 0h3M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  list: 'M9 6h11M9 12h11M9 18h11M4 6h.1M4 12h.1M4 18h.1',
  map: 'm3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15',
  headphone: 'M3 14v-3a9 9 0 0 1 18 0v3M3 14a2 2 0 0 1 2-2h2v8H5a2 2 0 0 1-2-2v-4Zm18 0a2 2 0 0 0-2-2h-2v8h2a2 2 0 0 0 2-2v-4Z',
  chevron: 'm9 6 6 6-6 6',
  back: 'm11 5-7 7 7 7M4 12h16',
  play: 'm9 5 11 7-11 7V5Z',
  pause: 'M9 5v14m6-14v14',
  lock: 'M7 11V7a5 5 0 1 1 10 0v4M5 11h14v10H5z',
  check: 'm5 12 4 4L19 6',
  close: 'm6 6 12 12M18 6 6 18',
  bell: 'M8 18h8m-6 3h4m-9-4c2-2 2-4 2-7a5 5 0 1 1 10 0c0 3 0 5 2 7H5Z',
  book: 'M4 5h6l2 2 2-2h6v14h-6l-2 2-2-2H4V5Zm8 2v14',
  brand: 'M4 12c0-4.4 3.6-8 8-8s8 3.6 8 8c0 4-4.7 7.4-8 9-3.3-1.6-8-5-8-9Zm5 0a3 3 0 1 1 6 0m-6 0v2m6-2v2',
  stop: 'M6 6h12v12H6z'
};

export function Icon({ name, size = 22, tint = color.navy }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
    {name === 'info' ? <>
      <Circle cx="12" cy="12" r="9" stroke={tint} strokeWidth="1.8" fill="none" />
      <Path d="M12 11v5m0-8h.01" stroke={tint} strokeWidth="2" strokeLinecap="round"/>
    </> : <Path d={paths[name]} fill={name === 'play' ? tint : 'none'} stroke={tint} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />}
  </Svg>;
}
