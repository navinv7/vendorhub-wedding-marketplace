import heroImg from '../assets/images/hero_wedding_mandap_1797946404412.jpg';
import venueImg from '../assets/images/vendor_venue_palace_1797946405219.jpg';
import photographerImg from '../assets/images/vendor_photographer_couple_1797946404303.jpg';
import catererImg from '../assets/images/vendor_catering_feast_1797946406610.jpg';
import floristImg from '../assets/images/vendor_florist_decor_1797946405392.jpg';
import makeupImg from '../assets/images/vendor_makeup_bridal_1797946407404.jpg';
import type { MediaKey } from '../types/marketplace';

export const MEDIA_ASSETS: Record<MediaKey, string | null> = {
  hero: heroImg,
  venue: venueImg,
  photographer: photographerImg,
  caterer: catererImg,
  florist: floristImg,
  makeup: makeupImg,
  // Styled editorial SVG/gradient artwork is rendered when null
  entertainment: null,
  planner: heroImg,
};

export const FALLBACK_LABELS: Record<MediaKey, { title: string; subtitle: string }> = {
  hero: { title: 'Grand Wedding Mandap', subtitle: 'Courtyard Celebration' },
  venue: { title: 'Heritage Banquet & Lawns', subtitle: 'Wedding Venue' },
  photographer: { title: 'Editorial Photography', subtitle: 'Wedding Stories' },
  caterer: { title: 'Royal Wedding Feast', subtitle: 'Catering & Culinary' },
  florist: { title: 'Floral Styling', subtitle: 'Decor & Arrangements' },
  makeup: { title: 'Bridal Artistry', subtitle: 'Makeup & Hairstyling' },
  entertainment: { title: 'Live Music & DJs', subtitle: 'Sangeet & Reception Sound' },
  planner: { title: 'Full-Service Planning', subtitle: 'Design & Coordination' },
};
