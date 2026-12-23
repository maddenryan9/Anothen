import type { ImageSourcePropType } from 'react-native';

// Lesson video thumbnails (1080x1920), made with tools/thumbnail.py from a
// frame of the video. Add a line here after generating a new one.
export const THUMBNAILS: Record<string, ImageSourcePropType> = {
  'made-new': require('../../assets/thumbnails/made-new.jpg'),
  'the-exchange': require('../../assets/thumbnails/the-exchange.jpg'),
  'adopted': require('../../assets/thumbnails/adopted.jpg'),
  'turn-around': require('../../assets/thumbnails/turn-around.jpg'),
  'fire-power': require('../../assets/thumbnails/fire-power.jpg'),
  'daily-bread': require('../../assets/thumbnails/daily-bread.jpg'),
};
