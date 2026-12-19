/*
 * The ten looks of Rupa V, "Hues Collection 1 — Where Ajrakh Meets Kalamkari", transcribed
 * verbatim from the page images (pages 3–12). Titles are set in title case (the PDF prints them
 * in capitals); FABRIC and DETAILS are split on the PDF's "·" separators; words hyphenated across
 * a line break are joined. Corrections, and nothing else:
 *   Look 02 details  "Gilded waist  bellishment"   → "Gilded waist embellishment" (typo, double space)
 *   Look 04 details  "Hand -block Printed Ajrakh"  → "Hand-block Printed Ajrakh"  (stray space)
 *   Look 04 description and Look 08 details: a stray leading space dropped.
 * Alt text describes garment, colours, motifs and setting of each cropped photograph.
 */

/** @typedef {{ hero: string, portrait: string, detail: string, walk: string }} LookAlts */
/** @typedef {{ number: string, title: string, description: string, fabric: string[], details: string[], season: string, alt: LookAlts }} LookText */

/** @type {LookText[]} */
export const LOOK_TEXTS = [
  {
    number: '01',
    title: 'The Pink Cape',
    description:
      'A contemporary interpretation of traditional Ajrakh, featuring a hand-block printed silk wrap bodice with fluid, floor-length cape sleeves. Paired with tailored ivory wide-leg trousers, the silhouette balances heritage craftsmanship with modern elegance.',
    fabric: ['Hand-block printed Ajrakh silk', 'Tailored cotton-linen'],
    details: ['Wrap bodice', 'Flowing cape sleeves', 'Wide-leg trousers'],
    season: 'spring-summer',
    alt: {
      hero: 'Full-length view on concrete steps of a raspberry-pink hand-block printed Ajrakh off-shoulder wrap bodice with floor-length cape sleeves edged in diamond medallion borders, worn with ivory wide-leg trousers and white pumps.',
      portrait:
        'Portrait against a travertine wall: the off-shoulder sweetheart wrap bodice in pink Ajrakh silk with small orange, gold and blue florals, split cape sleeves falling from the shoulders.',
      detail:
        'Detail of the pink wrap bodice and its printed waist band, the cape sleeve bordered with orange and teal diamond medallions, over ivory trousers.',
      walk: 'The model walks through a stone colonnade, pink cape sleeves flaring behind her over ivory wide-leg trousers.',
    },
  },
  {
    number: '02',
    title: 'Gilded Tailoring',
    description:
      'Where traditional geometry meets contemporary power dressing. A geometric hand-block printed Ajrakh jumpsuit is elevated with structured black tailoring, sculptural gold waist detailing and ornate metallic accents.',
    fabric: ['Hand-blocked Ajrakh silk', 'Tailored wool'],
    details: ['Geometric print', 'Structured blazer', 'Gilded waist embellishment'],
    season: 'spring-summer',
    alt: {
      hero: 'Full-length view on concrete steps of a geometric hand-block printed Ajrakh jumpsuit in orange, violet, teal and blue tiles on beige, with a stacked gold chain waist, black ankle cuffs, gold anklets and an oversized black blazer.',
      portrait:
        "Portrait against travertine: a black tailored blazer over the jumpsuit's black-edged sweetheart neckline, a layered gold choker and chains, gold hoop earrings.",
      detail:
        'Detail of the gilded chain waist and the multicolour geometric Ajrakh print, a hand in the pocket with gold bangles beside the black blazer.',
      walk: 'The model walks through a stone colonnade in the printed jumpsuit, black blazer, gold waist and nude heels.',
    },
  },
  {
    number: '03',
    title: 'Botanical Suiting',
    description:
      'A bold exploration of heritage motifs and contemporary tailoring. This chartreuse wool-blend suit features traditional Kalamkari-inspired bird and floral motifs, complemented by a structured silhouette and a sleek leather belt.',
    fabric: ['Wool-blend Kalamkari Print'],
    details: ['Tailored blazer', 'Straight-leg trousers', 'Leather belt', 'Statement motifs'],
    season: 'autumn-winter',
    alt: {
      hero: 'Full-length view by a concrete stair of a chartreuse wool-blend suit printed with black Kalamkari cartouches of birds and flowers and pale polka dots, cinched with a black leather belt, with a black handbag and strappy sandals.',
      portrait:
        "Portrait against travertine: the chartreuse blazer's notched lapels printed with black cartouches enclosing yellow, coral and blue Kalamkari birds.",
      detail:
        'Detail of the black leather belt and a flap pocket, Kalamkari bird motifs on black cartouches over chartreuse wool with small dots and pink stars.',
      walk: 'The model walks through a stone colonnade in the belted chartreuse Kalamkari suit, carrying a black handbag.',
    },
  },
  {
    number: '04',
    title: 'Crimson Lattice Maxi',
    description:
      'This flowing cotton-silk maxi features vibrant hand-block printed Ajrakh-inspired motifs, elevated by an intricate crimson lattice yoke, voluminous bishop sleeves and a statement pink belt. A striking balance of traditional craftsmanship and modern femininity.',
    fabric: ['Cotton-Silk Blend'],
    details: [
      'Hand-block Printed Ajrakh',
      'Crimson Lattice Yoke',
      'Bishop Sleeves',
      'Statement Belt',
      'Front Slit',
    ],
    season: 'spring-summer',
    alt: {
      hero: 'Full-length view by concrete steps of a cream cotton-silk maxi dress printed with orange, red and green Ajrakh-inspired paisleys, with a crimson lattice high-neck yoke, bishop sleeves, a pink belt, a front slit and black ankle boots.',
      portrait:
        'Portrait against travertine: the crimson open-lattice yoke and high collar above the cream paisley print, gold drop earrings.',
      detail:
        'Detail of the pink belt with a round gold buckle across the cream bodice, rows of orange and green paisley motifs and a cuffed bishop sleeve.',
      walk: 'The model walks through a stone colonnade in the crimson-yoked paisley maxi, the front slit opening over sheer black tights.',
    },
  },
  {
    number: '05',
    title: 'Plum Monochrome',
    description:
      'A study in understated elegance, where intricate Ajrakh geometry meets contemporary tailoring. A richly patterned silk blouse with a handcrafted floral collar accent is paired with sculpted plum trousers and a coordinating fine-wool overcoat, creating a sophisticated monochromatic silhouette.',
    fabric: ['Hand-block Printed Ajrakh Silk', 'Fine Wool'],
    details: [
      'Geometric Print Blouse',
      'Floral Collar Accent',
      'Tailored Plum Trousers',
      'Coordinating Overcoat',
    ],
    season: 'autumn-winter',
    alt: {
      hero: 'Full-length view by concrete steps of a purple silk blouse printed with crimson Ajrakh diamond medallions and a floral accent at the collar, plum pleated trousers, a plum overcoat over the arm, sunglasses and black boots.',
      portrait:
        'Portrait against travertine: the high-collared purple Ajrakh blouse with a red diamond lattice and a red and gold flower at the collar, dark sunglasses.',
      detail:
        "Detail of the blouse's crimson and lavender diamond medallions and small red flowers on purple, beside the belt loop and pleat of the plum trousers.",
      walk: 'The model walks through a stone colonnade in the purple printed blouse and plum trousers, an overcoat folded over one arm.',
    },
  },
  {
    number: '06',
    title: 'Sovereign Paisley',
    description:
      'An expression of modern royalty, where traditional craftsmanship meets contemporary ceremonial dressing. This statement longline coat features intricate golden brocade, ornate paisley borders and delicate floral embroidery, paired with tailored black trousers and sculptural gold neck detailing.',
    fabric: ['Silk Brocade', 'Hand-Embroidered Ajrakh'],
    details: [
      'Longline Brocade Coat',
      'Ornate Paisley Borders',
      'Floral Embroidery',
      'Sculptural Neckpiece',
      'Tailored Trousers',
    ],
    season: 'festive',
    alt: {
      hero: 'A silver-haired model descends stone steps in a longline golden-yellow silk brocade coat scattered with pink florets, a red paisley and floral vines embroidered near the hem, a sculptural gold branch neckpiece and black trousers.',
      portrait:
        'Portrait against travertine: the yellow brocade coat open at the chest, tone-on-tone scrollwork and pink florets, a gold branch-like neckpiece at the collar.',
      detail:
        "Detail of the coat's front edge and hem: a large red and orange paisley, green vines and red buds embroidered on yellow brocade above a narrow geometric border.",
      walk: 'The model walks through a stone colonnade in the longline brocade coat with paisley-embroidered borders, black trousers and polished shoes.',
    },
  },
  {
    number: '07',
    title: 'Terracotta Bloom',
    description:
      'A celebration of understated elegance and artisanal geometry. This contemporary mini dress showcases intricate hand-block Ajrakh-inspired motifs in warm terracotta against a soft sand base. A sheer high-neck yoke, sculptural puff sleeves and delicate tie details bring a romantic dimension to the silhouette.',
    fabric: ['Lightweight Cotton-Silk Blend'],
    details: [
      'Geometric Ajrakh Print',
      'Sheer High-Neck Yoke',
      'Voluminous Tie-Sleeves',
      'Fitted Waist',
      'A-Line Mini Silhouette',
    ],
    season: 'spring-summer',
    alt: {
      hero: 'A model by a concrete stair in a sand-coloured mini dress hand-block printed with terracotta Ajrakh geometry of rosettes, diamonds and lotus medallions, with a sheer high-neck yoke, puff tie-sleeves, a fitted waist and pearl earrings.',
      portrait:
        'Portrait against travertine: the sheer high-neck yoke with a printed mandarin collar and button, terracotta geometric bands across the bodice and puff sleeves.',
      detail:
        'Detail of the printed waistband, a pleat of the A-line skirt and a gathered sleeve tied at the wrist, terracotta diamonds and rosettes on sand.',
      walk: 'The model walks through a stone colonnade in the terracotta-printed mini dress and matching printed heels.',
    },
  },
  {
    number: '08',
    title: 'Nocturne Drape',
    description:
      'An exploration of heritage through a contemporary urban lens. A richly coloured Ajrakh-inspired tunic featuring vibrant ornamental motifs is layered beneath an oversized deep-plum wool overcoat with a sculptural hood. Paired with sleek leather trousers and lace-up boots, the look brings together artisanal expression and modern winter dressing.',
    fabric: ['Wool', 'Ajrakh Block-Printed Textile', 'Leather'],
    details: [
      'Oversized Hooded Overcoat',
      'Ornamental Ajrakh Tunic',
      'High Neckline',
      'Leather Trousers',
      'Combat Boots',
    ],
    season: 'autumn-winter',
    alt: {
      hero: 'Full-length view by concrete steps of an oversized deep-plum wool overcoat with a sculptural hood over a purple high-neck tunic printed with pink, turquoise and blue Ajrakh ornaments, black leather trousers and lace-up boots.',
      portrait:
        "Portrait against travertine: the plum hood framing the face, the tunic's high neckline and a pink, turquoise and blue ornamental Ajrakh motif on deep purple.",
      detail:
        'Detail of stacked ornamental Ajrakh motifs in pink, turquoise, royal blue and copper on the purple tunic, between the open wool overcoat and black leather trousers.',
      walk: 'The model walks through a stone colonnade in the hooded plum overcoat, printed tunic, leather trousers and combat boots.',
    },
  },
  {
    number: '09',
    title: 'Ochre Reverie',
    description:
      'A warm interplay of colour, craftsmanship and contemporary layering. This coordinated Ajrakh ensemble features delicate leaf motifs in rich maroon, paired with a structured mustard wool overcoat. The contrast of earthy natural dyes and refined tailoring creates a modern interpretation of heritage dressing.',
    fabric: ['Hand-Loomed Cotton', 'Wool Overcoat'],
    details: [
      'Natural Ochre & Madder Dyes',
      'Leaf Motif Coordinates',
      'Tailored Longline Coat',
      'Wide-Leg Trousers',
    ],
    season: 'spring-summer',
    alt: {
      hero: 'Full-length view by concrete steps of a maroon Ajrakh bandeau top and cropped wide-leg trousers printed with ochre leaf motifs, under a structured mustard wool longline coat, with green suede heels.',
      portrait:
        "Portrait against travertine: the mustard wool coat's notched lapels open over a maroon bandeau with ochre leaf motifs, gold hoop earrings.",
      detail:
        "Detail of the maroon leaf-motif trousers and bandeau with a strip of bare waist, the mustard coat's button and a hand in its pocket.",
      walk: 'The model walks through a stone colonnade in the mustard overcoat over the maroon and ochre leaf-print co-ord.',
    },
  },
  {
    number: '10',
    title: 'Mehfil Bloom',
    description:
      'A vibrant celebration of contemporary Indian menswear, this statement black cotton kurta features striking hand-embroidered floral and geometric motifs in vivid hues of blue, vermilion and yellow. Paired with fluid vermilion dhoti trousers, the look brings together traditional craftsmanship and a youthful, modern festive spirit.',
    fabric: ['Cotton', 'Hand-Embroidered Details'],
    details: [
      'Mandarin Collar',
      'Multicolour Floral Embroidery',
      'Embroidered Cuffs',
      'Draped Dhoti Trousers',
    ],
    season: 'festive',
    alt: {
      hero: 'Full-length view by concrete steps of a black cotton kurta with a mandarin collar, embroidered from shoulder to hem with blue, vermilion and yellow flowers around a yellow eight-point star, gold embroidered cuffs, vermilion draped dhoti trousers and white sneakers.',
      portrait:
        'Portrait against travertine: the black mandarin-collar kurta with a cascade of blue, red and yellow embroidered flowers and a yellow star medallion beside the button placket.',
      detail:
        'Detail of the multicolour floral embroidery and yellow star flower on black cotton, a gold-embroidered cuff and a fold of the vermilion dhoti.',
      walk: 'The model walks through a stone colonnade in the embroidered black kurta, vermilion dhoti trousers and white sneakers.',
    },
  },
];
