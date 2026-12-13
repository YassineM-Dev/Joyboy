/* ══════════════════════════════════════════════════════════════════
   JOYBOY STORE — PRODUCT, CATEGORY, COUPON, REVIEW & PAYMENT ENGINE
   Reads published store data from products-data.js and mounts all
   dynamic sections into Store/index.html.
   ══════════════════════════════════════════════════════════════════ */
window.JBStore = (function () {
    'use strict';

    var DEFAULT_BUY_URL = 'https://discord.gg/jHq6Ye6Qhj';

    var CATEGORIES = [
        { id: 'website', name: 'Website Creation', short: 'Portfolio & Store Sites', icon: 'fas fa-code', accent: 'emerald' },
        { id: 'discord', name: 'Discord', short: 'Server Setup, Nitro & Boosts', icon: 'fab fa-discord', accent: 'blurple' },
        { id: 'ai', name: 'AI Plans', short: 'Gemini, GPT & Claude', icon: 'fas fa-robot', accent: 'cyan' },
        { id: 'premiere', name: 'Premiere Pro', short: 'Quality Presets', icon: 'fas fa-film', accent: 'red' },
        { id: 'aftereffects', name: 'After Effects', short: 'CC, Shakes & FX', icon: 'fas fa-wand-magic-sparkles', accent: 'orange' },
        { id: 'packs', name: 'Full Packs', short: 'All-in-One Bundles', icon: 'fas fa-box-open', accent: 'gold' }
    ];

    var CATEGORY_INCLUDES = {
        premiere: [
            'Instant download link after payment verification',
            'Step-by-step Premiere Pro setup & render settings',
            'Buy 2+ quality methods to get V5 Quality FREE'
        ],
        aftereffects: [
            'Instant download link after payment verification',
            'Ready-to-use After Effects presets & transitions',
            'Buy 2+ quality methods to get V5 Quality FREE'
        ],
        packs: [
            'Complete bundle download with lifetime access',
            'Priority support & setup help inside Discord',
            'Huge savings compared to individual presets'
        ],
        ai: [
            '100% official subscription activated safely',
            'Fast 5–15 min delivery directly on your account',
            'Full access to Pro / Premium AI features'
        ],
        website: [
            'Custom modern dark UI tailored to your brand',
            '100% responsive across mobile, tablet & PC',
            'Fast delivery, revisions & online hosting setup'
        ],
        discord: [
            'Custom channels, roles, tickets & full bots setup',
            '100% official Discord Nitro & Level 3 Server Boosts',
            'Fast activation & live support inside your ticket'
        ]
    };

    function getBuyUrl() {
        if (window.JB_AUTH_CONFIG && window.JB_AUTH_CONFIG.discordInviteUrl) {
            return String(window.JB_AUTH_CONFIG.discordInviteUrl).trim() || DEFAULT_BUY_URL;
        }
        return DEFAULT_BUY_URL;
    }

    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined && text !== null && text !== '') node.textContent = String(text);
        return node;
    }

    function clone(list) {
        return JSON.parse(JSON.stringify(list));
    }

    function categoryExists(id) {
        for (var i = 0; i < CATEGORIES.length; i++) {
            if (CATEGORIES[i].id === id) return true;
        }
        return false;
    }

    function categoryName(id) {
        for (var i = 0; i < CATEGORIES.length; i++) {
            if (CATEGORIES[i].id === id) return CATEGORIES[i].name;
        }
        return id;
    }

    function getCategoryIncludes(id) {
        return CATEGORY_INCLUDES[id] || CATEGORY_INCLUDES.premiere;
    }

    /* ── Data Access ─────────────────────────────────────────────── */

    function load() {
        return clone(window.JB_PRODUCTS || []);
    }

    function findById(id) {
        var list = window.JB_PRODUCTS || [];
        for (var i = 0; i < list.length; i++) {
            if (list[i].id === id) return list[i];
        }
        return null;
    }

    function loadPayments() {
        return clone(window.JB_PAYMENTS || []);
    }

    function loadDiscounts() {
        var raw = window.JB_DISCOUNTS || [];
        var out = [];
        for (var i = 0; i < raw.length; i++) {
            var d = raw[i];
            if (!d || typeof d !== 'object') continue;
            var target = String(d.target || '');
            var pct = Number(d.percent);
            if ((target !== 'all' && !categoryExists(target)) || !isFinite(pct) || pct <= 0 || pct >= 100) continue;
            out.push({
                target: target,
                percent: Math.min(99, Math.max(1, Math.round(pct))),
                label: typeof d.label === 'string' ? d.label.trim() : ''
            });
        }
        return out;
    }

    function loadCoupons() {
        var raw = window.JB_COUPONS || [];
        var out = [];
        for (var i = 0; i < raw.length; i++) {
            var c = raw[i];
            if (!c || typeof c !== 'object' || c.active === false) continue;
            var code = String(c.code || '').trim().toUpperCase();
            var pct = Math.round(Number(c.percent) || 0);
            if (!code || pct < 1 || pct > 90) continue;
            out.push({
                id: String(c.id || code),
                code: code,
                percent: pct,
                label: String(c.label || ('-' + pct + '% Promo')).trim()
            });
        }
        return out;
    }

    function validateCoupon(rawCode) {
        var clean = String(rawCode || '').trim().toUpperCase();
        if (!clean) return null;
        var list = loadCoupons();
        for (var i = 0; i < list.length; i++) {
            if (list[i].code === clean) return list[i];
        }
        return null;
    }

    function loadReviews() {
        var published = clone(window.JB_REVIEWS || []);
        var userAdded = [];
        try {
            var raw = window.localStorage.getItem('joyboy_user_reviews_v1');
            if (raw) {
                var parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) userAdded = parsed;
            }
        } catch (e) {}
        return userAdded.concat(published);
    }

    function addUserReview(rev) {
        var list = [];
        try {
            var raw = window.localStorage.getItem('joyboy_user_reviews_v1');
            if (raw) {
                var parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) list = parsed;
            }
        } catch (e) {}
        var entry = {
            id: 'urev-' + Date.now().toString(36),
            author: String(rev.author || 'Customer').slice(0, 50),
            product: String(rev.product || 'JOYBOY Store').slice(0, 60),
            payment: String(rev.payment || 'Verified').slice(0, 30),
            rating: Math.min(5, Math.max(1, Math.round(Number(rev.rating) || 5))),
            text: String(rev.text || '').trim().slice(0, 260)
        };
        list.unshift(entry);
        if (list.length > 20) list = list.slice(0, 20);
        try {
            window.localStorage.setItem('joyboy_user_reviews_v1', JSON.stringify(list));
        } catch (e) {}
        return entry;
    }

    /* ── Pricing & Discounts ─────────────────────────────────────── */

    function getDiscountForCategory(category, discountsList) {
        var discounts = discountsList || loadDiscounts();
        var allRule = null;
        for (var i = 0; i < discounts.length; i++) {
            if (discounts[i].target === category && discounts[i].percent > 0) return discounts[i];
            if (discounts[i].target === 'all' && discounts[i].percent > 0) allRule = discounts[i];
        }
        return allRule;
    }

    function applyDiscountToPrice(priceStr, percent) {
        var raw = String(priceStr || '').trim();
        if (!raw || raw.toLowerCase() === 'gift') return raw;
        var pct = Number(percent);
        if (!isFinite(pct) || pct <= 0 || pct >= 100) return raw;
        return raw.replace(/\d+(?:\.\d+)?/g, function (match) {
            var num = parseFloat(match);
            if (!isFinite(num)) return match;
            return String(Math.round(num * (1 - pct / 100) * 100) / 100);
        });
    }

    function parsePriceParts(priceStr) {
        var raw = String(priceStr || '').trim();
        if (!raw || raw.toLowerCase() === 'gift') {
            return { usd: 0, dt: 0, isGift: raw.toLowerCase() === 'gift' };
        }
        var usdMatch = raw.match(/(\d+(?:\.\d+)?)\s*\$|\$\s*(\d+(?:\.\d+)?)/);
        var dtMatch = raw.match(/(\d+(?:\.\d+)?)\s*DT/i);
        return {
            usd: usdMatch ? (parseFloat(usdMatch[1] || usdMatch[2]) || 0) : 0,
            dt: dtMatch ? (parseFloat(dtMatch[1]) || 0) : 0,
            isGift: false
        };
    }

    function parseNumericUsd(priceStr) {
        var raw = String(priceStr || '').trim();
        if (!raw || raw.toLowerCase() === 'gift') return 0;
        var m = raw.match(/(\d+(?:\.\d+)?)/);
        return m ? parseFloat(m[1]) : 0;
    }

    function getEffectiveProduct(p, discountsList) {
        if (!p) return null;
        var rawPrice = String(p.price || '').trim();
        var gift = rawPrice.toLowerCase() === 'gift';
        var discount = (!gift && rawPrice) ? getDiscountForCategory(p.category, discountsList) : null;
        var finalPrice = (discount && !gift) ? applyDiscountToPrice(rawPrice, discount.percent) : rawPrice;
        var parts = parsePriceParts(finalPrice);
        return {
            id: p.id,
            title: p.title,
            category: p.category,
            categoryLabel: categoryName(p.category),
            extra: p.extra || '',
            desc: p.desc || '',
            image: p.image || '',
            icon: p.icon || 'fas fa-box-open',
            amount: p.amount || '',
            caption: p.caption || '',
            badge: p.badge || '',
            badgeStyle: p.badgeStyle || '',
            featured: !!p.featured,
            outOfStock: !!p.outOfStock,
            rawPrice: rawPrice,
            price: gift ? 'Gift' : finalPrice,
            discount: discount,
            isGift: gift,
            usd: parts.usd,
            dt: parts.dt
        };
    }

    function getRelatedProducts(productId, limit) {
        var current = findById(productId);
        if (!current) return [];
        var list = load();
        var out = [];
        for (var i = 0; i < list.length; i++) {
            var item = list[i];
            if (item.hidden || item.id === productId || item.category !== current.category) continue;
            out.push(item);
            if (out.length >= (limit || 3)) break;
        }
        return out;
    }

    /* ── Category Hub & Trending ─────────────────────────────────── */

    function mountCategoryHub(root, list, discounts) {
        var hub = (root || document).querySelector('[data-category-hub]');
        if (!hub) return;
        hub.innerHTML = '';

        for (var c = 0; c < CATEGORIES.length; c++) {
            (function (cat) {
                var count = 0;
                var minUsd = Infinity;
                var minDt = Infinity;
                for (var i = 0; i < list.length; i++) {
                    var p = list[i];
                    if (p.hidden || p.category !== cat.id) continue;
                    count++;
                    var eff = getEffectiveProduct(p, discounts);
                    if (!eff.isGift && eff.usd > 0 && eff.usd < minUsd) minUsd = eff.usd;
                    if (!eff.isGift && eff.dt > 0 && eff.dt < minDt) minDt = eff.dt;
                }

                var tile = document.createElement('button');
                tile.type = 'button';
                tile.className = 'cat-hub-card reveal ' + cat.accent;
                tile.setAttribute('data-hub-cat', cat.id);

                var top = el('div', 'cat-hub-top');
                var iconWrap = el('div', 'cat-hub-icon');
                var ic = el('i', cat.icon);
                ic.setAttribute('aria-hidden', 'true');
                iconWrap.appendChild(ic);
                top.appendChild(iconWrap);
                top.appendChild(el('span', 'cat-hub-count', count + ' items'));
                tile.appendChild(top);

                tile.appendChild(el('h3', '', cat.name));
                tile.appendChild(el('p', '', cat.short));

                var foot = el('div', 'cat-hub-foot');
                var fromText = isFinite(minDt)
                    ? ('From ' + minUsd + '$ | ' + minDt + ' DT')
                    : 'Explore';
                foot.appendChild(el('span', 'cat-hub-price', fromText));
                var arrow = el('i', 'fas fa-arrow-right');
                arrow.setAttribute('aria-hidden', 'true');
                foot.appendChild(arrow);
                tile.appendChild(foot);

                tile.addEventListener('click', function () {
                    if (typeof window.JBSelectCategory === 'function') {
                        window.JBSelectCategory(cat.id);
                    }
                });
                hub.appendChild(tile);
            })(CATEGORIES[c]);
        }
    }

    function mountTrending(root, list, discounts) {
        var grid = (root || document).querySelector('[data-trending-grid]');
        if (!grid) return;
        grid.innerHTML = '';

        var featured = [];
        for (var i = 0; i < list.length; i++) {
            if (!list[i].hidden && list[i].featured) featured.push(list[i]);
        }
        if (featured.length < 4) {
            for (var j = 0; j < list.length && featured.length < 6; j++) {
                if (!list[j].hidden && list[j].badge && featured.indexOf(list[j]) === -1) {
                    featured.push(list[j]);
                }
            }
        }
        var shown = featured.slice(0, 6);
        for (var k = 0; k < shown.length; k++) {
            grid.appendChild(buildCard(shown[k], discounts, true));
        }
    }

    function mountReviews(root) {
        var grid = (root || document).querySelector('[data-reviews-grid]');
        if (!grid) return;
        grid.innerHTML = '';
        var reviews = loadReviews();

        for (var i = 0; i < reviews.length; i++) {
            var r = reviews[i];
            var card = el('div', 'review-card reveal active');

            var head = el('div', 'review-head');
            var av = el('div', 'review-avatar', (r.author || 'J').charAt(0).toUpperCase());
            head.appendChild(av);

            var meta = el('div', 'review-meta');
            var nameRow = el('div', 'review-author-row');
            nameRow.appendChild(el('strong', '', r.author || 'Customer'));
            var ver = el('span', 'review-verified');
            ver.innerHTML = '<i class="fas fa-circle-check" aria-hidden="true"></i> Verified';
            nameRow.appendChild(ver);
            meta.appendChild(nameRow);
            meta.appendChild(el('span', 'review-product', (r.product || 'Order') + (r.payment ? ' • ' + r.payment : '')));
            head.appendChild(meta);

            var stars = el('div', 'review-stars');
            var count = Math.min(5, Math.max(1, Number(r.rating) || 5));
            stars.setAttribute('aria-label', count + ' out of 5 stars');
            var starHtml = '';
            for (var s = 0; s < 5; s++) {
                starHtml += '<i class="' + (s < count ? 'fas' : 'far') + ' fa-star" aria-hidden="true"></i>';
            }
            stars.innerHTML = starHtml;
            head.appendChild(stars);

            card.appendChild(head);
            card.appendChild(el('p', 'review-text', r.text || ''));
            grid.appendChild(card);
        }
    }

    /* ── Payment Cards ───────────────────────────────────────────── */

    function getDeliveryTypeLabel(p) {
        if (!p) return 'Digital';
        if (p.category === 'website') return 'Custom Site';
        if (p.category === 'ai') return 'Official Plan';
        if (p.category === 'discord') {
            return (p.id === 'dc-nitro' || p.id === 'dc-boost') ? 'Official Plan' : 'Server Setup';
        }
        return 'Instant Pack';
    }

    function buildPaymentCard(m) {
        var card = el('div', 'payment-card compact-pay-card reveal');

        var top = el('div', 'pay-mini-top');
        var iconWrap = el('div', 'payment-icon' + (m.accent ? ' ' + m.accent : ''));
        var icon = el('i', m.icon || 'fas fa-credit-card');
        icon.setAttribute('aria-hidden', 'true');
        iconWrap.appendChild(icon);
        top.appendChild(iconWrap);

        var headMeta = el('div', 'pay-mini-meta');
        var titleRow = el('div', 'pay-mini-title-row');
        titleRow.appendChild(el('h3', '', m.title));
        if (m.fee) {
            var shortFee = /25%/.test(m.fee) ? '+25%' : m.fee;
            titleRow.appendChild(el('span', 'payment-fee-mini', shortFee));
        }
        headMeta.appendChild(titleRow);
        if (m.tag) headMeta.appendChild(el('span', 'payment-tag', m.tag));
        top.appendChild(headMeta);
        card.appendChild(top);

        if (m.detail) {
            var detailBox = el('div', 'payment-detail');
            detailBox.appendChild(el('span', 'payment-detail-text', m.detail));

            var copyBtn = document.createElement('button');
            copyBtn.type = 'button';
            copyBtn.className = 'payment-copy-btn';
            copyBtn.title = 'Copy';
            copyBtn.setAttribute('aria-label', 'Copy ' + m.title + ' details');
            var copyIcon = el('i', 'fas fa-copy');
            copyIcon.setAttribute('aria-hidden', 'true');
            copyBtn.appendChild(copyIcon);
            copyBtn.addEventListener('click', function () {
                if (typeof window.JBCopyText === 'function') {
                    window.JBCopyText(m.detail);
                } else if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(m.detail).catch(function () {});
                }
                copyIcon.className = 'fas fa-check';
                copyBtn.classList.add('copied');
                if (typeof window.JBToast === 'function') {
                    window.JBToast('Copied ' + m.title + ' details!');
                }
                setTimeout(function () {
                    copyIcon.className = 'fas fa-copy';
                    copyBtn.classList.remove('copied');
                }, 1600);
            });
            detailBox.appendChild(copyBtn);
            card.appendChild(detailBox);
        }

        return card;
    }

    function mountPayments(root) {
        var scope = root || document;
        var grids = scope.querySelectorAll('[data-payment-grid], .payment-grid');
        var payments = loadPayments();

        for (var g = 0; g < grids.length; g++) {
            var grid = grids[g];
            var count = 0;
            while (grid.firstChild) grid.removeChild(grid.firstChild);

            for (var i = 0; i < payments.length; i++) {
                if (payments[i].hidden) continue;
                grid.appendChild(buildPaymentCard(payments[i]));
                count++;
            }

            if (!count) {
                grid.appendChild(el('p', 'cards-empty', 'No payment methods configured yet.'));
            }
        }
        return payments;
    }

    /* ── Product Cards ───────────────────────────────────────────── */

    function buildPreview(p) {
        var preview = el('div', 'preview');
        preview.setAttribute('data-open-detail', p.id);

        if (p.image) {
            var img = document.createElement('img');
            img.alt = p.title + ' preview';
            img.loading = 'lazy';
            img.decoding = 'async';
            var reveal = function () {
                img.classList.add('loaded');
                img.setAttribute('data-loaded', 'true');
                preview.classList.add('loaded');
            };
            var handleError = function () {
                preview.classList.add('loaded', 'art-tile');
                preview.innerHTML = '';
                var fallbackIcon = el('i', p.icon || 'fas fa-box-open');
                fallbackIcon.setAttribute('aria-hidden', 'true');
                preview.appendChild(fallbackIcon);
                if (p.amount) preview.appendChild(el('div', 'art-tile-figure', p.amount));
                if (p.caption) preview.appendChild(el('div', 'art-tile-caption', p.caption));
            };
            img.addEventListener('load', reveal);
            img.addEventListener('error', handleError);
            img.src = p.image;
            if (img.complete && img.naturalWidth) reveal();
            preview.appendChild(img);

            var typePill = el('span', 'card-type-pill', getDeliveryTypeLabel(p));
            preview.appendChild(typePill);

            var overlay = el('div', 'preview-overlay');
            overlay.innerHTML = '<span class="preview-pill"><i class="fas fa-eye" aria-hidden="true"></i> Quick View</span>';
            preview.appendChild(overlay);
            return preview;
        }

        preview.className = 'preview art-tile cat-' + (p.category || 'default');
        var ring = el('div', 'art-icon-ring');
        var icon = el('i', p.icon || 'fas fa-box-open');
        icon.setAttribute('aria-hidden', 'true');
        ring.appendChild(icon);
        preview.appendChild(ring);
        if (p.amount) preview.appendChild(el('div', 'art-tile-figure', p.amount));
        if (p.caption) preview.appendChild(el('div', 'art-tile-caption', p.caption));
        preview.appendChild(el('span', 'card-type-pill', getDeliveryTypeLabel(p)));
        var tileOverlay = el('div', 'preview-overlay');
        tileOverlay.innerHTML = '<span class="preview-pill"><i class="fas fa-eye" aria-hidden="true"></i> Details</span>';
        preview.appendChild(tileOverlay);
        return preview;
    }

    function renderFormattedPrice(container, priceText) {
        if (String(priceText || '').indexOf('|') !== -1) {
            var parts = String(priceText).split('|');
            container.appendChild(el('span', 'price-usd', parts[0].trim()));
            container.appendChild(el('span', 'price-sep', '|'));
            container.appendChild(el('span', 'price-dt', parts.slice(1).join('|').trim()));
        } else {
            container.textContent = priceText || '';
        }
    }

    function buildCard(p, discountsList, isTrendingCard) {
        var card = el('div', 'card reveal' + (p.outOfStock ? ' is-oos' : '') + (isTrendingCard ? ' trending-card' : ''));
        var eff = getEffectiveProduct(p, discountsList);
        var wishlist = window.JBAuth ? window.JBAuth.getWishlist() : [];
        var isFav = wishlist.indexOf(p.id) !== -1;

        card.setAttribute('data-product-id', p.id);
        card.setAttribute('data-category', p.category);
        card.setAttribute('data-title', (p.title + ' ' + (p.desc || '') + ' ' + eff.categoryLabel).toLowerCase());
        card.setAttribute('data-price-num', String(parseNumericUsd(eff.price)));

        if (eff.discount) {
            var discText = '-' + eff.discount.percent + '%' + (eff.discount.label ? ' ' + eff.discount.label : '');
            card.appendChild(el('div', 'card-discount-badge', discText));
        }

        if (p.outOfStock) {
            card.appendChild(el('div', 'card-badge oos', 'OUT OF STOCK'));
        } else if (p.badge) {
            card.appendChild(el('div', 'card-badge' + (p.badgeStyle ? ' ' + p.badgeStyle : ''), p.badge));
        }

        var favBtn = document.createElement('button');
        favBtn.type = 'button';
        favBtn.className = 'card-fav-btn' + (isFav ? ' active' : '');
        favBtn.setAttribute('data-fav-id', p.id);
        favBtn.setAttribute('aria-label', isFav ? 'Remove from favorites' : 'Add to favorites');
        favBtn.title = isFav ? 'Remove from favorites' : 'Save to favorites';
        favBtn.innerHTML = '<i class="' + (isFav ? 'fas' : 'far') + ' fa-heart" aria-hidden="true"></i>';
        favBtn.addEventListener('click', function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            if (typeof window.JBToggleWishlist === 'function') window.JBToggleWishlist(p.id);
        });
        card.appendChild(favBtn);

        var previewEl = buildPreview(p);
        previewEl.addEventListener('click', function () {
            if (typeof window.JBOpenProductModal === 'function') {
                window.JBOpenProductModal(p.id);
            }
        });
        card.appendChild(previewEl);

        var body = el('div', 'card-body');

        var titleRow = el('div', 'card-title-row');
        var heading = el('h3', 'card-title-link', p.title);
        heading.addEventListener('click', function () {
            if (typeof window.JBOpenProductModal === 'function') {
                window.JBOpenProductModal(p.id);
            }
        });
        titleRow.appendChild(heading);

        var stockDot = el('span', 'card-stock-dot ' + (p.outOfStock ? 'oos' : 'in'));
        stockDot.title = p.outOfStock ? 'Out of stock' : 'In stock • 5-15m delivery';
        titleRow.appendChild(stockDot);
        body.appendChild(titleRow);

        if (p.extra) {
            body.appendChild(el('div', 'card-extra', p.extra));
        }

        var footer = el('div', 'card-footer');
        var priceWrap = el('div', 'price-wrap');

        if (eff.isGift) {
            var giftPrice = el('span', 'price gift-price');
            var giftIcon = el('i', 'fas fa-gift');
            giftIcon.setAttribute('aria-hidden', 'true');
            giftPrice.appendChild(giftIcon);
            giftPrice.appendChild(document.createTextNode(' Gift'));
            priceWrap.appendChild(giftPrice);
        } else if (eff.discount) {
            var oldPrice = el('span', 'price-old');
            renderFormattedPrice(oldPrice, eff.rawPrice);
            priceWrap.appendChild(oldPrice);

            var newPrice = el('span', 'price discounted-price');
            renderFormattedPrice(newPrice, eff.price);
            priceWrap.appendChild(newPrice);
        } else {
            var price = el('span', 'price');
            renderFormattedPrice(price, eff.rawPrice);
            priceWrap.appendChild(price);
        }
        footer.appendChild(priceWrap);

        var actionsWrap = el('div', 'card-footer-actions');

        if (!eff.isGift && !p.outOfStock) {
            var addCartBtn = document.createElement('button');
            addCartBtn.type = 'button';
            addCartBtn.className = 'add-cart-btn';
            addCartBtn.setAttribute('data-cart-add', p.id);
            addCartBtn.setAttribute('aria-label', 'Add ' + p.title + ' to cart');
            addCartBtn.title = 'Add to Cart';
            addCartBtn.innerHTML = '<i class="fas fa-cart-plus" aria-hidden="true"></i>';
            addCartBtn.addEventListener('click', function (ev) {
                ev.preventDefault();
                ev.stopPropagation();
                if (typeof window.JBAddToCart === 'function') window.JBAddToCart(p.id);
            });
            actionsWrap.appendChild(addCartBtn);
        }

        if (p.outOfStock) {
            var oosBtn = el('span', 'buy-btn disabled', 'Sold Out');
            actionsWrap.appendChild(oosBtn);
        } else {
            var buy = document.createElement('a');
            buy.href = getBuyUrl();
            buy.target = '_blank';
            buy.rel = 'noopener noreferrer';
            buy.className = 'buy-btn';
            buy.appendChild(document.createTextNode(eff.isGift ? 'Claim ' : 'Buy '));
            var arrow = el('i', 'fas fa-arrow-right');
            arrow.setAttribute('aria-hidden', 'true');
            buy.appendChild(arrow);
            buy.addEventListener('click', function (ev) {
                if (typeof window.JBOpenOrderModal === 'function') {
                    ev.preventDefault();
                    window.JBOpenOrderModal({
                        id: p.id,
                        title: p.title,
                        category: eff.categoryLabel,
                        categoryId: p.category,
                        price: eff.price,
                        isGift: eff.isGift
                    });
                }
            });
            actionsWrap.appendChild(buy);
        }
        footer.appendChild(actionsWrap);

        body.appendChild(footer);
        card.appendChild(body);
        return card;
    }

    function mount(root) {
        var scope = root || document;
        var grids = scope.querySelectorAll('[data-grid]');
        var list = load();
        var discounts = loadDiscounts();

        mountCategoryHub(scope, list, discounts);
        mountTrending(scope, list, discounts);

        var filterBar = scope.querySelector('.filter-bar');
        var existingBanner = scope.querySelector('.store-discount-banner');
        if (existingBanner && existingBanner.parentNode) {
            existingBanner.parentNode.removeChild(existingBanner);
        }
        if (filterBar && discounts.length) {
            var banner = el('div', 'store-discount-banner reveal active');
            var parts = [];
            for (var d = 0; d < discounts.length; d++) {
                var targetLabel = discounts[d].target === 'all'
                    ? 'ALL STORE'
                    : categoryName(discounts[d].target).toUpperCase();
                var tag = discounts[d].label ? ' (' + discounts[d].label + ')' : '';
                parts.push('-' + discounts[d].percent + '% OFF ON ' + targetLabel + tag);
            }
            var fireIcon = el('i', 'fas fa-fire');
            fireIcon.setAttribute('aria-hidden', 'true');
            banner.appendChild(fireIcon);
            banner.appendChild(el('span', '', parts.join('  •  ')));
            filterBar.parentNode.insertBefore(banner, filterBar);
        }

        for (var g = 0; g < grids.length; g++) {
            var grid = grids[g];
            var wanted = grid.getAttribute('data-grid');
            var count = 0;

            while (grid.firstChild) grid.removeChild(grid.firstChild);

            for (var i = 0; i < list.length; i++) {
                if (list[i].category !== wanted || list[i].hidden) continue;
                grid.appendChild(buildCard(list[i], discounts, false));
                count++;
            }

            if (!count) {
                grid.appendChild(el('p', 'cards-empty', 'No products available in this category right now.'));
            }
        }

        mountPayments(scope);
        mountReviews(scope);
        return list;
    }

    return {
        get BUY_URL() { return getBuyUrl(); },
        getBuyUrl: getBuyUrl,
        CATEGORIES: CATEGORIES,
        categoryName: categoryName,
        getDeliveryTypeLabel: getDeliveryTypeLabel,
        getCategoryIncludes: getCategoryIncludes,
        load: load,
        findById: findById,
        loadPayments: loadPayments,
        loadDiscounts: loadDiscounts,
        loadCoupons: loadCoupons,
        validateCoupon: validateCoupon,
        loadReviews: loadReviews,
        addUserReview: addUserReview,
        getDiscountForCategory: getDiscountForCategory,
        applyDiscountToPrice: applyDiscountToPrice,
        parsePriceParts: parsePriceParts,
        getEffectiveProduct: getEffectiveProduct,
        getRelatedProducts: getRelatedProducts,
        mount: mount,
        mountPayments: mountPayments,
        mountReviews: mountReviews
    };
})();
