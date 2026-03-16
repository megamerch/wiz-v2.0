const PF_IMAGE_BASE = 'https://images.pfconcept.com/ProductImages_All/JPG';

export function getProductImageUrl(imageName: string, size: '500x500' | '1000x1000' = '500x500'): string {
  if (!imageName) return '';
  return `${PF_IMAGE_BASE}/${size}/${imageName}`;
}

export const PF_FEED_URL = 'http://pfconcept.com/portal/datafeed/printpricefeed_cc6ea549_c662_e299_b714_db3650bf8416_v3.json';

export const COLOR_HEX_MAP: Record<string, string> = {
  'White': '#FFFFFF',
  'Black': '#1a1a1a',
  'Red': '#DC2626',
  'Blue': '#2563EB',
  'Navy': '#1E3A5F',
  'Green': '#16A34A',
  'Yellow': '#EAB308',
  'Orange': '#EA580C',
  'Pink': '#EC4899',
  'Grey': '#6B7280',
  'Gray': '#6B7280',
  'Brown': '#92400E',
  'Beige': '#D4B896',
  'Silver': '#C0C0C0',
  'Gold': '#D4AF37',
  'Purple': '#7C3AED',
  'Turquoise': '#06B6D4',
  'Lime': '#84CC16',
  'Khaki': '#BDB76B',
  'Burgundy': '#800020',
  'Coral': '#FF7F50',
  'Cream': '#FFFDD0',
  'Ivory': '#FFFFF0',
  'Magenta': '#D946EF',
  'Olive': '#808000',
  'Teal': '#0D9488',
  'Tan': '#D2B48C',
  'Charcoal': '#36454F',
  'Maroon': '#800000',
  'Royal Blue': '#4169E1',
  'Light Blue': '#93C5FD',
  'Dark Blue': '#1E3A5F',
  'Light Green': '#86EFAC',
  'Dark Green': '#166534',
  'Light Grey': '#D1D5DB',
  'Dark Grey': '#4B5563',
  'Natural': '#F5F0E8',
  'Transparent': '#FFFFFF',
  'Multicolour': 'linear-gradient(135deg, #FF0000, #FF7F00, #FFFF00, #00FF00, #0000FF)',
};

export function resolveColorHex(colorDesc: string, colorHex?: string): string {
  if (colorHex && colorHex !== '' && colorHex !== '#') return colorHex;
  const normalized = colorDesc?.trim() || '';
  if (COLOR_HEX_MAP[normalized]) return COLOR_HEX_MAP[normalized];
  for (const [key, value] of Object.entries(COLOR_HEX_MAP)) {
    if (normalized.toLowerCase().includes(key.toLowerCase())) return value;
  }
  return '#9CA3AF';
}
