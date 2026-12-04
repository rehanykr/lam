export type PropertyType = 'House' | 'Commercial' | 'Industrial';
export type RoofType = 'Sloped' | 'Flat' | 'Not sure';
export type MaterialInterest = 'Shingles' | 'Stone-coated' | 'Need guidance';

export interface QuoteFormData {
  property: PropertyType | '';
  roof: RoofType | '';
  material: MaterialInterest | '';
  area: string;
  pincode: string;
  name: string;
}

export const QUICK_AREA_RANGES = [
  'Under 500',
  '500-1,000',
  '1,000-2,500',
  '2,500+',
] as const;

export const PHONE_E164 = '+917306156061';
export const PHONE_DISPLAY = '+91 73061 56061';
export const EMAIL_ADDRESS = 'lamdecroofings@gmail.com';
export const EMAIL_HREF = `mailto:${EMAIL_ADDRESS}`;
export const WHATSAPP_NUMBER = '917306156061';
export const WHATSAPP_DIRECT_URL = `https://wa.me/${WHATSAPP_NUMBER}`;
export const LEGAL_BUSINESS_NAME = 'Lamdec';
export const REGISTERED_ADDRESS =
  '10/152M,N, Opp. Chandrika Press, Kavungal - Munduparamba Bypass Road, Munduparamba, Manjeri, Malappuram, Kerala, 676509';
export const GST_NUMBER = '32CEZPT7630C2Z3';

export function validatePincode(rawPincode: string): { valid: boolean; error?: string } {
  const trimmed = rawPincode.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter your 6-digit property pincode.' };
  }
  if (!/^\d+$/.test(trimmed)) {
    return { valid: false, error: 'Pincode must contain numbers only (0–9).' };
  }
  if (trimmed.startsWith('0')) {
    return { valid: false, error: 'Indian pincodes cannot start with 0. First digit must be 1 to 9.' };
  }
  if (trimmed.length !== 6) {
    return { valid: false, error: 'Please enter all 6 digits of your pincode.' };
  }
  if (!/^[1-9][0-9]{5}$/.test(trimmed)) {
    return { valid: false, error: 'Please enter a valid 6-digit Indian pincode (starting with 1–9).' };
  }
  return { valid: true };
}

export const MAX_NAME_LENGTH = 80;

export function stripHtmlChars(value: string): string {
  return value.replace(/[<>]/g, '').trim();
}

export function validateArea(rawArea: string): { valid: boolean; error?: string } {
  const trimmed = rawArea.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'Please enter an approximate roof area in sq ft or select a range below.',
    };
  }
  if ((QUICK_AREA_RANGES as readonly string[]).includes(trimmed)) {
    return { valid: true };
  }
  const normalized = trimmed.replace(/,/g, '');
  if (!/^\d+(?:\.\d+)?$/.test(normalized)) {
    return {
      valid: false,
      error: 'Please enter a positive number in sq ft or choose one of the quick ranges.',
    };
  }
  const numeric = Number(normalized);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return {
      valid: false,
      error: 'Please enter a positive number in sq ft or choose one of the quick ranges.',
    };
  }
  if (numeric > 1000000) {
    return {
      valid: false,
      error: 'Please enter a realistic roof area or select 2,500+.',
    };
  }
  return { valid: true };
}

export function validateName(rawName: string): { valid: boolean; error?: string } {
  const trimmed = rawName.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter your name so we know whom to address.' };
  }
  if (/[<>]/.test(trimmed)) {
    return { valid: false, error: 'Please enter plain text without < or > characters.' };
  }
  if (trimmed.length < 2) {
    return { valid: false, error: 'Please enter at least 2 characters for your name.' };
  }
  if (trimmed.length > MAX_NAME_LENGTH) {
    return {
      valid: false,
      error: `Please enter a name of ${MAX_NAME_LENGTH} characters or fewer.`,
    };
  }
  return { valid: true };
}

export function formatQuoteWhatsAppMessage(data: QuoteFormData): string {
  const cleanArea = stripHtmlChars(data.area).replace(/\s*sq\.?\s*ft\.?$/i, '');
  const cleanName = stripHtmlChars(data.name).slice(0, MAX_NAME_LENGTH);
  const cleanPincode = stripHtmlChars(data.pincode);
  return `Hello Lamdec Roofings, I'd like a quote. Property: ${data.property}. Roof: ${data.roof}. Material: ${data.material}. Area: ${cleanArea} sq ft. Pincode: ${cleanPincode}. Name: ${cleanName}`;
}

export function buildWhatsAppQuoteUrl(data: QuoteFormData): string {
  const message = formatQuoteWhatsAppMessage(data);
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function buildGoogleMapsSearchUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query.trim())}`;
}

export function buildGoogleMapsEmbedUrl(query: string): string {
  return `https://maps.google.com/maps?q=${encodeURIComponent(query.trim())}&t=&z=13&ie=UTF8&iwloc=&output=embed`;
}

export interface ShingleBrand {
  id: string;
  name: string;
  origin?: string;
  highlights: string[];
  photoLabel: string;
  photoAlt: string;
  photoSrc?: string;
  photoWebpSrcSet?: string;
  photoJpegSrcSet?: string;
  photoSizes?: string;
  photoWidth?: number;
  photoHeight?: number;
  photoObjectPositionClass?: string;
  aspectRatio: string;
}

const BRAND_PHOTO_SIZES =
  '(min-width: 1200px) 747px, (min-width: 1024px) calc(66.66vw - 56px), (min-width: 640px) calc(100vw - 48px), calc(100vw - 40px)';

export const SHINGLES_BRANDS: ShingleBrand[] = [
  {
    id: 'crocotile',
    name: 'Crocotile',
    origin: 'American',
    highlights: [],
    photoLabel: 'PLACEHOLDER: Photo — Crocotile Shingle Project, Location',
    photoAlt: 'Completed domed roof installed by Lamdec using Crocotile American red shingles',
    photoSrc: '/images/brand-crocotile-1200.jpg',
    photoWebpSrcSet: '/images/brand-crocotile-900.webp 900w, /images/brand-crocotile-1200.webp 1200w',
    photoJpegSrcSet: '/images/brand-crocotile-900.jpg 900w, /images/brand-crocotile-1200.jpg 1200w',
    photoSizes: BRAND_PHOTO_SIZES,
    photoWidth: 1200,
    photoHeight: 1600,
    photoObjectPositionClass: 'object-[center_56%]',
    aspectRatio: '16 / 10',
  },
  {
    id: 'tork',
    name: 'Tork',
    origin: 'Russian',
    highlights: [],
    photoLabel: 'PLACEHOLDER: Photo — Tork Shingle Project, Location',
    photoAlt: 'Aerial view of a completed sloped roof installed by Lamdec using Tork Russian shingles',
    photoSrc: '/images/brand-tork-1280.jpg',
    photoWebpSrcSet: '/images/brand-tork-900.webp 900w, /images/brand-tork-1280.webp 1280w',
    photoJpegSrcSet: '/images/brand-tork-900.jpg 900w, /images/brand-tork-1280.jpg 1280w',
    photoSizes: BRAND_PHOTO_SIZES,
    photoWidth: 1280,
    photoHeight: 960,
    photoObjectPositionClass: 'object-top',
    aspectRatio: '16 / 10',
  },
];

export const SHINGLES_BENEFITS: string[] = [
  '35-year warranty',
  'Double layered gum',
  'Leak proof',
];

export const STONE_COATED_BRANDS = ['Rua Merlin', 'Crocotile'] as const;

export interface StoneCoatedPattern {
  id: string;
  name: 'Shake' | 'Shingles';
  photoLabel: string;
  photoAlt: string;
  aspectRatio: string;
}

export const STONE_COATED_PATTERNS: StoneCoatedPattern[] = [
  {
    id: 'shake',
    name: 'Shake',
    photoLabel: 'PLACEHOLDER: Photo — Stone-Coated Shake Pattern Project, Location',
    photoAlt: 'PLACEHOLDER: Completed roof installed by Lamdec featuring Stone-Coated Shake pattern profile',
    aspectRatio: '4 / 3',
  },
  {
    id: 'shingles',
    name: 'Shingles',
    photoLabel: 'PLACEHOLDER: Photo — Stone-Coated Shingles Pattern Project, Location',
    photoAlt: 'PLACEHOLDER: Completed roof installed by Lamdec featuring Stone-Coated Shingles pattern profile',
    aspectRatio: '4 / 3',
  },
];

export const STONE_COATED_BENEFITS: string[] = [
  '50-year limited warranty (brand warranty, terms apply)',
  'Basalt stone granules',
  '130 MPH wind rating (brand rating)',
  'Leak proof',
];

export const STONE_COATED_NOTE = 'Coated screws are available.';

export interface HowWeWorkStep {
  number: string;
  title: string;
  description: string;
}

export const HOW_WE_WORK_STEPS: HowWeWorkStep[] = [
  {
    number: '01',
    title: 'Sloped roofs',
    description:
      'Shingle and stone-coated materials we supply are installed over concrete slopes. We plaster and level the surface first, giving an even base so the material sits securely and lasts.',
  },
  {
    number: '02',
    title: 'Flat roofs',
    description:
      'We build a GI pipe framework fitted with V-board, installed entirely by our own team, as a sound base for the roofing material.',
  },
  {
    number: '03',
    title: 'Our people',
    description:
      "Every project is carried out by Lamdec's own skilled labourers, with no outsourcing.",
  },
  {
    number: '04',
    title: 'Clear guidance on site',
    description:
      'An area team leader visits your property, introduces the chosen product and walks you through the work from start to finish.',
  },
];

export interface GalleryItem {
  id: string;
  category: 'sloped' | 'flat';
  photoLabel: string;
  photoAlt: string;
  location: string;
  roofType: string;
  material: string;
  aspectClass: string;
  spanClass: string;
}

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'sloped-1',
    category: 'sloped',
    photoLabel: 'PLACEHOLDER: Photo — Project 01, Location',
    photoAlt: 'PLACEHOLDER: Sloped concrete roof with architectural shingles installed by Lamdec team',
    location: 'PLACEHOLDER: Location (e.g. Malappuram, Kerala)',
    roofType: 'PLACEHOLDER: Sloped concrete roof',
    material: 'PLACEHOLDER: Architectural Shingles',
    aspectClass: 'aspect-[16/10]',
    spanClass: 'md:col-span-7',
  },
  {
    id: 'sloped-2',
    category: 'sloped',
    photoLabel: 'PLACEHOLDER: Photo — Project 02, Location',
    photoAlt: 'PLACEHOLDER: Sloped residential roof with stone-coated profile installed by Lamdec',
    location: 'PLACEHOLDER: Location (e.g. Kozhikode, Kerala)',
    roofType: 'PLACEHOLDER: Sloped residential roof',
    material: 'PLACEHOLDER: Stone-Coated Shake',
    aspectClass: 'aspect-[4/5]',
    spanClass: 'md:col-span-5',
  },
  {
    id: 'sloped-3',
    category: 'sloped',
    photoLabel: 'PLACEHOLDER: Photo — Project 03, Location',
    photoAlt: 'PLACEHOLDER: Multi-gable sloped roof finished by Lamdec labourers',
    location: 'PLACEHOLDER: Location (e.g. Thrissur, Kerala)',
    roofType: 'PLACEHOLDER: Multi-pitched sloped roof',
    material: 'PLACEHOLDER: Shingles',
    aspectClass: 'aspect-[4/3]',
    spanClass: 'md:col-span-5',
  },
  {
    id: 'sloped-4',
    category: 'sloped',
    photoLabel: 'PLACEHOLDER: Photo — Project 04, Location',
    photoAlt: 'PLACEHOLDER: Commercial sloped roof installation by Lamdec across South India',
    location: 'PLACEHOLDER: Location (e.g. Coimbatore, Tamil Nadu)',
    roofType: 'PLACEHOLDER: Commercial sloped roof',
    material: 'PLACEHOLDER: Stone-Coated Shingles',
    aspectClass: 'aspect-[16/9]',
    spanClass: 'md:col-span-7',
  },
  {
    id: 'flat-1',
    category: 'flat',
    photoLabel: 'PLACEHOLDER: Photo — Flat Roof Project 01, Location',
    photoAlt: 'PLACEHOLDER: Flat roof converted with GI pipe framework and V-board base by Lamdec team',
    location: 'PLACEHOLDER: Location (e.g. Nadapuram, Kerala)',
    roofType: 'PLACEHOLDER: Flat roof with GI pipe & V-board truss',
    material: 'PLACEHOLDER: Stone-Coated Shake',
    aspectClass: 'aspect-[16/10]',
    spanClass: 'md:col-span-7',
  },
  {
    id: 'flat-2',
    category: 'flat',
    photoLabel: 'PLACEHOLDER: Photo — Flat Roof Project 02, Location',
    photoAlt: 'PLACEHOLDER: Commercial flat roof structural framing and shingle roofing by Lamdec',
    location: 'PLACEHOLDER: Location (e.g. Kannur, Kerala)',
    roofType: 'PLACEHOLDER: Flat commercial terrace roof',
    material: 'PLACEHOLDER: Architectural Shingles',
    aspectClass: 'aspect-[4/5]',
    spanClass: 'md:col-span-5',
  },
  {
    id: 'flat-3',
    category: 'flat',
    photoLabel: 'PLACEHOLDER: Photo — Flat Roof Project 03, Location',
    photoAlt: 'PLACEHOLDER: Industrial flat roof conversion with GI framework by Lamdec',
    location: 'PLACEHOLDER: Location (e.g. Mangaluru, Karnataka)',
    roofType: 'PLACEHOLDER: Industrial flat span',
    material: 'PLACEHOLDER: Stone-Coated Shingles',
    aspectClass: 'aspect-[4/3]',
    spanClass: 'md:col-span-5',
  },
  {
    id: 'flat-4',
    category: 'flat',
    photoLabel: 'PLACEHOLDER: Photo — Flat Roof Project 04, Location',
    photoAlt: 'PLACEHOLDER: Residential flat terrace converted into weather-resistant roof by Lamdec',
    location: 'PLACEHOLDER: Location (e.g. Palakkad, Kerala)',
    roofType: 'PLACEHOLDER: Residential flat roof',
    material: 'PLACEHOLDER: Shingles',
    aspectClass: 'aspect-[16/9]',
    spanClass: 'md:col-span-7',
  },
];

export interface OfficeLocation {
  id: 'malappuram' | 'nadapuram';
  city: string;
  officeName: string;
  address: string;
  phoneDisplay: string;
  phoneHref: string;
  mapQuery: string;
  mapUrl?: string;
}

export const OFFICES_DATA: OfficeLocation[] = [
  {
    id: 'malappuram',
    city: 'Malappuram',
    officeName: 'Lamdec Roofings — Malappuram Office',
    address: 'Kavungal - Munduparamba Bypass Rd, Up Hill, Malappuram, Keralam 676509',
    phoneDisplay: '+91 70129 09375',
    phoneHref: 'tel:+917012909375',
    mapQuery: 'Kavungal - Munduparamba Bypass Rd, Up Hill, Malappuram, Keralam 676509',
  },
  {
    id: 'nadapuram',
    city: 'Nadapuram',
    officeName: 'Lamdec Roofings — Nadapuram Office',
    address: 'P O, Chelakkad, Nadapuram, Kallachi, Keralam 673506',
    phoneDisplay: '+91 81299 09477',
    phoneHref: 'tel:+918129909477',
    mapQuery: 'LAMDEC Roofing, P O, Chelakkad, Nadapuram, Kallachi, Keralam 673506',
    mapUrl: 'https://maps.app.goo.gl/erNkygojoCxutnmK8',
  },
];
