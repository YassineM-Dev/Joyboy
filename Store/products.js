/* ══════════════════════════════════════════════════════════════════
   JOYBOY STORE — PRODUCT, DISCOUNT & PAYMENT RENDERER
   Reads published store data from products-data.js and mounts cards
   and payment methods into Store/index.html.
   ══════════════════════════════════════════════════════════════════ */
window.JBStore = (function () {
    'use strict';

    var DEFAULT_BUY_URL = 'https://discord.gg/jHq6Ye6Qhj';

    var CATEGORIES = [
        { id: 'premiere', name: 'Premiere Pro', icon: 'fas fa-film' },
        { id: 'aftereffects', name: 'After Effects', icon: 'fas fa-wand-magic-sparkles' },
        { id: 'packs', name: 'Packs', icon: 'fas fa-box-open' },
        { id: 'ai', name: 'AI', icon: 'fas fa-robot' },
        { id: 'diamond', name: 'Free Fire Diamonds', icon: 'fas fa-gem' },
        { id: 'discord', name: 'Discord', icon: 'fab fa-discord' }
    ];

    function getBuyUrl() {
        if (window.JB_AUTH_CONFIG && window.JB_AUTH_CONFIG.discordInviteUrl) {
            return String(window.JB_AUTH_CONFIG.discordInviteUrl).trim() || DEFAULT_BUY_URL;
        }
        return DEFAULT_BUY_URL;
    }

    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text) node.textContent = text;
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
            desc: p.desc || '',
            image: p.image || '',
            icon: p.icon || 'fas fa-box-open',
            rawPrice: rawPrice,
            price: gift ? 'Gift' : finalPrice,
            discount: discount,
            isGift: gift,
            usd: parts.usd,
            dt: parts.dt
        };
    }

    /* ── Payment Cards ───────────────────────────────────────────── */

    function buildPaymentCard(m) {
        var card = el('div', 'payment-card reveal');

        var iconWrap = el('div', 'payment-icon' + (m.accent ? ' ' + m.accent : ''));
        var icon = el('i', m.icon || 'fas fa-credit-card');
        icon.setAttribute('aria-hidden', 'true');
        iconWrap.appendChild(icon);
        card.appendChild(iconWrap);

        card.appendChild(el('h3', '', m.title));
        if (m.tag) card.appendChild(el('span', 'payment-tag', m.tag));
        if (m.desc) card.appendChild(el('p', '', m.desc));
        if (m.detail) {
            var detailBox = el('div', 'payment-detail');
            detailBox.appendChild(el('span', 'payment-detail-text', m.detail));

            var copyBtn = document.createElement('button');
            copyBtn.type = 'button';
            copyBtn.className = 'payment-copy-btn';
            copyBtn.title = 'Copy to clipboard';
            copyBtn.setAttribute('aria-label', 'Copy ' + m.title + ' payment detail');
            var copyIcon = el('i', 'fas fa-copy');
            copyIcon.setAttribute('aria-hidden', 'true');
            copyBtn.appendChild(copyIcon);
            copyBtn.addEventListener('click', function () {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(m.detail).then(function () {
                        copyIcon.className = 'fas fa-check';
                        copyBtn.classList.add('copied');
                        if (typeof window.JBToast === 'function') {
                            window.JBToast('Copied ' + m.title + ' details!');
                        }
                        setTimeout(function () {
                            copyIcon.className = 'fas fa-copy';
                            copyBtn.classList.remove('copied');
                        }, 1600);
                    }).catch(function () {});
                }
            });
            detailBox.appendChild(copyBtn);
            card.appendChild(detailBox);
        }

        if (m.fee) {
            var fee = el('div', 'payment-fee');
            var plus = el('i', 'fas fa-plus');
            plus.setAttribute('aria-hidden', 'true');
            fee.appendChild(plus);
            fee.appendChild(document.createTextNode(' ' + m.fee));
            card.appendChild(fee);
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

            var overlay = el('div', 'preview-overlay');
            overlay.innerHTML = '<i class="fas fa-eye" aria-hidden="true"></i>';
            preview.appendChild(overlay);
            return preview;
        }

        preview.className = 'preview art-tile';
        var icon = el('i', p.icon || 'fas fa-box-open');
        icon.setAttribute('aria-hidden', 'true');
        preview.appendChild(icon);
        if (p.amount) preview.appendChild(el('div', 'art-tile-figure', p.amount));
        if (p.caption) preview.appendChild(el('div', 'art-tile-caption', p.caption));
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

    function buildCard(p, discountsList) {
        var card = el('div', 'card reveal');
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

        if (p.badge) {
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

        card.appendChild(buildPreview(p));

        var body = el('div', 'card-body');
        body.appendChild(el('h3', '', p.title));
        if (p.desc) body.appendChild(el('p', '', p.desc));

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

        if (!eff.isGift) {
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
                grid.appendChild(buildCard(list[i], discounts));
                count++;
            }

            if (!count) {
                grid.appendChild(el('p', 'cards-empty', 'No products available in this category right now.'));
            }
        }

        mountPayments(scope);
        return list;
    }

    return {
        get BUY_URL() { return getBuyUrl(); },
        getBuyUrl: getBuyUrl,
        CATEGORIES: CATEGORIES,
        categoryName: categoryName,
        load: load,
        findById: findById,
        loadPayments: loadPayments,
        loadDiscounts: loadDiscounts,
        getDiscountForCategory: getDiscountForCategory,
        applyDiscountToPrice: applyDiscountToPrice,
        parsePriceParts: parsePriceParts,
        getEffectiveProduct: getEffectiveProduct,
        mount: mount,
        mountPayments: mountPayments
    };
})();
