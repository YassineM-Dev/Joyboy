/* ══════════════════════════════════════════════════════════════════
   JOYBOY STORE — PRODUCT CATALOGUE, PAYMENTS, DISCOUNTS, COUPONS & REVIEWS
   ══════════════════════════════════════════════════════════════════ */
window.JB_PRODUCTS = [
  /* ── Premiere Pro ─────────────────────────────────────────────── */
  { id: 'v1', category: 'premiere', title: 'V1', desc: 'Professional Quality Method.', price: '20$ | 60 DT', badge: 'POPULAR', image: 'Quality/V1.webp' },
  { id: 'v1-1', category: 'premiere', title: 'V1.1', desc: 'Old Quality Method.', price: '18$ | 55 DT', image: 'Quality/V1.1.webp' },
  { id: 'v2', category: 'premiere', title: 'V2', desc: 'Ultimate Version.', price: '20$ | 60 DT', image: 'Quality/V2.webp' },
  { id: 'v2-1', category: 'premiere', title: 'V2.1', desc: 'Professional Quality Method.', price: '15$ | 45 DT', image: 'Quality/V2.1.webp' },
  { id: 'v3', category: 'premiere', title: 'V3', desc: 'Premium Editing Quality.', price: '20$ | 60 DT', image: 'Quality/V3.webp' },
  { id: 'v3-1', category: 'premiere', title: 'V3.1', desc: 'Premium Editing Quality.', price: '25$ | 75 DT', badge: 'BEST', badgeStyle: 'hot', featured: true, image: 'Quality/V3.1.webp' },
  { id: 'v4', category: 'premiere', title: 'V4', desc: 'Advanced Premiere Method.', price: '20$ | 60 DT', image: 'Quality/V4.webp' },
  { id: 'v4-1', category: 'premiere', title: 'V4.1', desc: 'Updated Version.', price: '15$ | 45 DT', image: 'Quality/V4.1.webp' },
  { id: 'v5', category: 'premiere', title: 'V5', desc: 'Special Gift when you buy more than one quality.', price: 'Gift', badge: 'GIFT', badgeStyle: 'gift', image: 'Quality/V5.webp' },
  { id: 'v5-1', category: 'premiere', title: 'V5.1', desc: 'Optimized Method.', price: '15$ | 45 DT', image: 'Quality/V5.1.webp' },
  { id: 'v6', category: 'premiere', title: 'V6', desc: 'Budget Version.', price: '10$ | 30 DT', image: 'Quality/V6.webp' },
  { id: 'v7', category: 'premiere', title: 'V7', desc: 'Professional Quality.', price: '15$ | 45 DT', image: 'Quality/V7.webp' },
  { id: 'v7-1', category: 'premiere', title: 'V7.1', desc: 'Best Quality.', price: '20$ | 60 DT', image: 'Quality/V7.1.webp' },

  /* ── After Effects ────────────────────────────────────────────── */
  { id: 'ae-best', category: 'aftereffects', title: 'AE Best CC', desc: 'Professional Quality Method.', price: '25$ | 75 DT', badge: 'TOP', featured: true, image: 'Quality/After Effect Best CC.webp' },
  { id: 'ae-4k', category: 'aftereffects', title: 'AE 4K CC', desc: '4K Quality Method.', price: '20$ | 60 DT', image: 'Quality/After Effect 4K CC.webp' },
  { id: 'ae-cold', category: 'aftereffects', title: 'AE COLD CC', desc: 'Cold Quality Method.', price: '15$ | 45 DT', image: 'Quality/After Cold CC.webp' },
  { id: 'ae-joyboy', category: 'aftereffects', title: 'AE JOYBOY CC', desc: 'Joyboy Quality Method.', price: '25$ | 75 DT', badge: 'NEW', badgeStyle: 'hot', image: 'Quality/After Cold CC.webp' },
  { id: 'ae-line', category: 'aftereffects', title: 'Line Transition By Joyboy', desc: 'Line Transition With Your Custom Name.', price: '5$ | 15 DT', badge: 'NEW', badgeStyle: 'hot', image: 'Quality/Line.webp' },
  { id: 'ae-shake', category: 'aftereffects', title: 'Shakes By Joyboy', desc: 'Pack Of Ultimate Shakes! +70 Shake.', price: '5$ | 15 DT', badge: 'NEW', badgeStyle: 'hot', image: 'Quality/Shake.webp' },
  { id: 'ae-zoom', category: 'aftereffects', title: 'Zooms By Joyboy', desc: 'Pack Of Ultimate Zooms! +50 Zoom.', price: '5$ | 15 DT', badge: 'NEW', badgeStyle: 'hot', image: 'Quality/Zoom.webp' },
  { id: 'ae-shatter', category: 'aftereffects', title: 'Shatters By Joyboy', desc: 'Pack Of Ultimate Shatters! +10 Shatter.', price: '5$ | 15 DT', badge: 'NEW', badgeStyle: 'hot', image: 'Quality/Shatter.webp' },

  /* ── Packs ────────────────────────────────────────────────────── */
  { id: 'pack-pp', category: 'packs', title: 'Premiere Pro Full Pack', desc: 'Contains 20+ Quality presets, effects and more.', price: '150$ | 450 DT', badge: 'VALUE', image: 'Quality/Premiere Pro Pack.webp' },
  { id: 'pack-ae', category: 'packs', title: 'After Effect Full Pack', desc: 'Contains 100+ CC, shakes, zooms, transitions and more.', price: '100$ | 300 DT', image: 'Quality/After Effect Pack.webp' },
  { id: 'pack-full', category: 'packs', title: 'Full Pack', desc: 'The complete Joyboy Team full pack.', price: '250$ | 750 DT', badge: 'ULTIMATE', badgeStyle: 'hot', featured: true, image: 'Quality/Full Pack.webp' },

  /* ── AI (Original Official Price $20/mo + 10% = 22$ | 66 DT) ──── */
  { id: 'ai-google-one', category: 'ai', title: 'Google One (Gemini)', desc: 'Google One AI Premium (2TB + Gemini Advanced) — Official price +10%.', price: '22$ | 66 DT', badge: 'POPULAR', featured: true, icon: 'fab fa-google', amount: 'GEMINI', caption: 'Google One Pack' },
  { id: 'ai-chatgpt', category: 'ai', title: 'ChatGPT', desc: 'ChatGPT Plus subscription with full access to advanced OpenAI models — Official price +10%.', price: '22$ | 66 DT', badge: 'HOT', badgeStyle: 'hot', icon: 'fas fa-robot', amount: 'GPT', caption: 'ChatGPT Plus' },
  { id: 'ai-claude', category: 'ai', title: 'Claude', desc: 'Claude Pro subscription for advanced AI reasoning, writing and coding — Official price +10%.', price: '22$ | 66 DT', badge: 'NEW', badgeStyle: 'hot', icon: 'fas fa-brain', amount: 'CLAUDE', caption: 'Claude Pro' },

  /* ── Free Fire Diamonds (Official Price + 10%) ────────────────── */
  { id: 'ff-100', category: 'diamond', title: '100 Diamonds', desc: 'Free Fire official top-up — 100 diamonds (Official price +10%).', price: '1.1$ | 3.5 DT', badge: 'POPULAR', icon: 'fas fa-gem', amount: '100', caption: 'Diamonds' },
  { id: 'ff-310', category: 'diamond', title: '310 Diamonds', desc: 'Free Fire official top-up — 310 diamonds (Official price +10%).', price: '3.3$ | 10 DT', icon: 'fas fa-gem', amount: '310', caption: 'Diamonds' },
  { id: 'ff-520', category: 'diamond', title: '520 Diamonds', desc: 'Free Fire official top-up — 520 diamonds (Official price +10%).', price: '5.5$ | 17 DT', icon: 'fas fa-gem', amount: '520', caption: 'Diamonds' },
  { id: 'ff-1060', category: 'diamond', title: '1060 Diamonds', desc: 'Free Fire official top-up — 1060 diamonds (Official price +10%).', price: '11$ | 34 DT', badge: 'BEST VALUE', badgeStyle: 'hot', featured: true, icon: 'fas fa-gem', amount: '1060', caption: 'Diamonds' },
  { id: 'ff-2180', category: 'diamond', title: '2180 Diamonds', desc: 'Free Fire official top-up — 2180 diamonds (Official price +10%).', price: '22$ | 68 DT', icon: 'fas fa-gem', amount: '2180', caption: 'Diamonds' },

  /* ── Discord (Official Price $10 + 10% = 11$ | 33 DT) ─────────── */
  { id: 'dc-nitro', category: 'discord', title: 'Discord Nitro', desc: 'Full Nitro subscription activated on your own account (Official price +10%).', price: '11$ | 33 DT', badge: 'POPULAR', featured: true, icon: 'fab fa-discord', caption: 'Nitro', amount: '' },
  { id: 'dc-boost', category: 'discord', title: 'Server Boost 14', desc: '14 server boosts — pushes your server straight to level 3 (Official price +10%).', price: '11$ | 33 DT', icon: 'fab fa-discord', caption: 'Boost x14' }
];

/* ══════════════════════════════════════════════════════════════════
   JOYBOY STORE — PAYMENT METHODS
   ══════════════════════════════════════════════════════════════════ */
window.JB_PAYMENTS = [
  {
    id: 'orange',
    title: 'Orange',
    tag: 'Carte de recharge',
    desc: 'Buy an Orange recharge card covering the order plus the fee, then send the code in your ticket.',
    detail: 'Carte de recharge Orange',
    fee: '25% fees on the order amount',
    icon: 'fas fa-mobile-screen-button',
    accent: 'orange'
  },
  {
    id: 'ooredoo',
    title: 'Ooredoo',
    tag: 'Carte de recharge',
    desc: 'Buy an Ooredoo recharge card covering the order plus the fee and send the code in your ticket.',
    detail: 'Carte de recharge Ooredoo',
    fee: '25% fees on the order amount',
    icon: 'fas fa-sim-card',
    accent: 'ooredoo'
  },
  {
    id: 'd17',
    title: 'D17',
    tag: 'La Poste Tunisienne',
    desc: 'Top up the D17 wallet below and keep the transaction ID. Zero extra fees.',
    detail: '23621140',
    fee: '',
    icon: 'fas fa-wallet',
    accent: 'd17'
  },
  {
    id: 'binance',
    title: 'Binance',
    tag: 'Binance Pay / USDT',
    desc: 'Instant transfer via Binance Pay or USDT with zero fees. Send the screenshot in your ticket.',
    detail: 'Binance ID in Discord ticket',
    fee: '',
    icon: 'fas fa-coins',
    accent: 'binance'
  },
  {
    id: 'bank',
    title: 'Virement Bancaire',
    tag: 'Bank Transfer',
    desc: 'Bank transfer (virement) — RIB/account details sent directly inside your ticket.',
    detail: 'Details in Discord ticket',
    fee: '',
    icon: 'fas fa-building-columns',
    accent: 'bank'
  },
  {
    id: 'visa',
    title: 'Visa / Mastercard',
    tag: 'Card Payment',
    desc: 'Secure card payment link delivered inside your Discord ticket on request.',
    detail: 'Link delivered via Discord',
    fee: '',
    icon: 'fab fa-cc-visa',
    accent: 'visa'
  }
];

/* ══════════════════════════════════════════════════════════════════
   JOYBOY STORE — ACTIVE DISCOUNTS
   ══════════════════════════════════════════════════════════════════ */
window.JB_DISCOUNTS = [];

/* ══════════════════════════════════════════════════════════════════
   JOYBOY STORE — PROMO / COUPON CODES
   ══════════════════════════════════════════════════════════════════ */
window.JB_COUPONS = [
  { id: 'cp-joyboy10', code: 'JOYBOY10', percent: 10, label: 'Welcome 10% OFF', active: true }
];

/* ══════════════════════════════════════════════════════════════════
   JOYBOY STORE — VERIFIED CUSTOMER REVIEWS / VOUCHES
   ══════════════════════════════════════════════════════════════════ */
window.JB_REVIEWS = [
  { id: 'rev-1', author: 'Rayen_FX', product: 'V3.1 & V5 Gift', payment: 'D17', rating: 5, text: 'Best Premiere quality preset in Tunisia. Got V5 free right away, clean 4K render on TikTok!' },
  { id: 'rev-2', author: 'Mehdi_FF', product: '1060 Diamonds', payment: 'D17', rating: 5, text: 'Top-up arrived in under 5 minutes using only my UID. 100% legit and fast support.' },
  { id: 'rev-3', author: 'Aymen.ae', product: 'AE Best CC + Shakes', payment: 'Binance', rating: 5, text: 'Insane shakes and color correction. Paid via Binance Pay and received the pack instantly.' },
  { id: 'rev-4', author: 'Sami_Dev', product: 'ChatGPT Plus', payment: 'D17', rating: 5, text: 'Official activation directly on my account, zero issues and way easier to pay in DT.' },
  { id: 'rev-5', author: 'Nour_Editz', product: 'Discord Nitro', payment: 'Orange', rating: 5, text: 'Super trustworthy seller! Nitro activated in 10 minutes with zero problems.' },
  { id: 'rev-6', author: 'Kamel_120fps', product: 'Google One (Gemini)', payment: 'Binance', rating: 5, text: 'Smooth transaction, great communication on Discord, definitely buying again.' }
];
