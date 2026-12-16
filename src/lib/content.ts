export const ANNOUNCEMENTS = [
  {
    id: 'holiday-bundles',
    text: 'Holiday bundles are live. FREE shipping on all orders!',
    href: '/products/vovelle-projector-kit',
  },
  {
    id: 'goodie-bag',
    text: 'Mix any 2+ wing designs & unlock a FREE VOVELLE Goodie Bag + up to 60% off!',
    href: '/products/vovelle-projector-kit#buy',
  },
];

export const TRUST_FEATURES = [
  { id: 'designs', label: '4 wing designs', icon: 'sparkles' },
  { id: 'leash', label: 'Matching leash included', icon: 'gift' },
  { id: 'adjustable', label: 'Adjustable collar', icon: 'sliders' },
  { id: 'water', label: 'Water resistant', icon: 'droplets' },
  { id: 'usb', label: 'USB rechargeable', icon: 'battery' },
] as const;

export const GALLERY_MEDIA = [
  {
    id: 'gal-1',
    src: '/images/products/gallery-1-red.png',
    alt: 'VOVELLE Red Devil neon wing projection at night',
    variantName: 'Red Devil',
  },
  {
    id: 'gal-2',
    src: '/images/products/gallery-2-walk.png',
    alt: 'Dog walking at night with VOVELLE glowing wing projection',
    variantName: 'Red Devil',
  },
  {
    id: 'gal-3',
    src: '/images/products/gallery-3-husky.png',
    alt: 'Siberian Husky night walk with Blue Angel electric feathers',
    variantName: 'Blue Angel',
  },
  {
    id: 'gal-4',
    src: '/images/products/gallery-4-pink.png',
    alt: 'Golden Retriever wearing VOVELLE Pink Angel neon feathers',
    variantName: 'Pink Angel',
  },
  {
    id: 'gal-5',
    src: '/images/products/gallery-5-usa.png',
    alt: 'Golden Retriever on wet street with USA glowing stars and stripes wings',
    variantName: 'USA',
  },
];

export const HOME_FAQS = [
  {
    q: 'What does it actually do?',
    a: 'Two tiny precision LED projectors sit cleanly on either side of the collar. Switch them on and they cast a vivid pair of glowing wings onto the ground around your dog. The wings glide with your dog on every single step.',
  },
  {
    q: 'Will it show up in daylight?',
    a: "No. It's a true optical light projection, so it comes alive at dusk and after dark. The darker the street, the sharper the wings glow. In daylight, it's a refined matte-black leather-look collar with a brushed gold buckle.",
  },
  {
    q: 'What comes in the box?',
    a: 'One adjustable black leather-look collar with a gold buckle, dual integrated LED wing projectors in your chosen design, a matching black leash, and a USB charging cable.',
  },
  {
    q: 'Is it waterproof?',
    a: "It's IPX4 water resistant, so rain drizzle, damp grass, or wet sidewalks are completely fine. It isn't designed for full submersion, swimming, or baths.",
  },
];

export const PRODUCT_FAQS = [
  ...HOME_FAQS,
  {
    q: 'Which designs can I get?',
    a: 'Four signature editions. Red Devil projects crimson demon wings trailing glowing chains. Blue Angel and Pink Angel project crisp feathered angel wings. USA projects red, white, and blue stars and stripes. Each design is its own dedicated collar, and you can freely mix designs inside any multi-collar bundle.',
  },
  {
    q: 'Will it fit my dog?',
    a: 'Yes for most medium and large breeds. The collar adjusts smoothly from 12 to 23 inches (30–58 cm) — fitting Labs, Goldens, Huskies, Pit Bulls, Shepherds, Beagles, Frenchies, Aussies, and similar breeds.',
  },
  {
    q: 'How do the bundles work?',
    a: '1 collar is $49.99. 2 collars drop to $36 each ($72 total), 3 collars drop to $34 each ($102 total), and 4 collars drop to $32 each ($128 total). Pick a wing design for every collar — bundle savings and your Free Goodie Bag (on 2+ collars) apply automatically.',
  },
  {
    q: 'How do I charge it?',
    a: 'By USB cable (included right in the box). Zero disposable batteries to buy — just plug in between night walks.',
  },
  {
    q: 'Is this a safety light?',
    a: "It's a head-turning nocturnal accessory first. The glowing wings definitely make your dog much easier to spot after dark, though we still recommend keeping your usual reflective gear near heavy traffic.",
  },
  {
    q: "What if it's not right?",
    a: 'Every order is backed by our 90-Day Satisfaction Guarantee. Reach out via our Contact page or support@vovelle.shop and we will take care of an exchange or full refund.',
  },
];

export const COMPARISON_ROWS = [
  { feature: 'Glows after dark', vovelle: true, regular: true },
  { feature: 'Projects full wings on the ground', vovelle: true, regular: false },
  { feature: 'Four signature wing designs', vovelle: true, regular: false },
  {
    feature: 'Leather-look band, brushed gold buckle',
    vovelle: true,
    regular: 'Usually a nylon strip',
  },
  { feature: 'Matching black leash in the box', vovelle: true, regular: 'Rarely' },
  { feature: 'Strangers stop to ask where you got it', vovelle: true, regular: false },
];

export const PAYMENT_METHODS_LIST = [
  'Visa',
  'Mastercard',
  'Amex',
  'Apple Pay',
  'Google Pay',
  'PayPal',
  'Shop Pay',
  'Discover',
];
