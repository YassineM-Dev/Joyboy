/* ══════════════════════════════════════════════════════════════════
   JOYBOY PORTFOLIO — CONTENT RENDERER
   Loads published content from portfolio-data.js into index.html.
   ══════════════════════════════════════════════════════════════════ */
window.JBPortfolio = (function () {
    'use strict';

    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text) node.textContent = text;
        return node;
    }

    function str(value) {
        return typeof value === 'string' ? value : '';
    }

    function isArray(value) {
        return Object.prototype.toString.call(value) === '[object Array]';
    }

    function isObject(value) {
        return !!value && Object.prototype.toString.call(value) === '[object Object]';
    }

    function normalise(raw) {
        if (!isObject(raw)) return null;

        var out = {
            banner: {
                image: str(raw.banner && raw.banner.image),
                alt: str(raw.banner && raw.banner.alt) || 'Banner'
            },
            profile: {
                image: str(raw.profile && raw.profile.image),
                alt: str(raw.profile && raw.profile.alt) || 'Profile photo'
            },
            title: str(raw.title) || 'JOYBOY',
            tagline: [],
            stats: [],
            links: []
        };

        if (isArray(raw.tagline)) {
            for (var t = 0; t < raw.tagline.length; t++) {
                var item = raw.tagline[t];
                if (!isObject(item)) continue;
                out.tagline.push({ icon: str(item.icon) || 'fas fa-star', label: str(item.label) });
            }
        }

        if (isArray(raw.stats)) {
            for (var s = 0; s < raw.stats.length; s++) {
                var stat = raw.stats[s];
                if (!isObject(stat)) continue;
                out.stats.push({
                    value: Math.max(0, Math.round(Number(stat.value) || 0)),
                    label: str(stat.label)
                });
            }
        }

        if (isArray(raw.links)) {
            for (var l = 0; l < raw.links.length; l++) {
                var link = raw.links[l];
                if (!isObject(link)) continue;
                out.links.push({
                    id: str(link.id),
                    title: str(link.title),
                    subtitle: str(link.subtitle),
                    url: str(link.url),
                    icon: str(link.icon) || 'fas fa-link',
                    accent: str(link.accent),
                    footer: link.footer === true
                });
            }
        }

        return out;
    }

    function load() {
        return normalise(window.JB_PORTFOLIO) || normalise({});
    }

    function buildCard(link) {
        var card = document.createElement('a');
        card.className = 'card reveal';
        card.href = link.url || '#';
        if (/^https?:/i.test(link.url || '')) {
            card.target = '_blank';
            card.rel = 'noopener noreferrer';
        }

        card.appendChild(el('div', 'card-bg'));

        var content = el('div', 'card-content');

        var icon = el('div', 'icon' + (link.accent ? ' ' + link.accent : ''));
        var glyph = el('i', link.icon || 'fas fa-link');
        glyph.setAttribute('aria-hidden', 'true');
        icon.appendChild(glyph);
        icon.appendChild(el('div', 'icon-pulse'));
        content.appendChild(icon);

        var text = el('div', 'text');
        text.appendChild(el('h2', '', link.title));
        if (link.subtitle) text.appendChild(el('span', '', link.subtitle));
        content.appendChild(text);

        var arrow = el('i', 'fas fa-arrow-right arrow');
        arrow.setAttribute('aria-hidden', 'true');
        content.appendChild(arrow);

        card.appendChild(content);
        card.appendChild(el('div', 'card-border'));
        return card;
    }

    function mount(root) {
        var doc = root || document;
        var data = load();

        var bannerImg = doc.querySelector('.banner img');
        if (bannerImg && data.banner.image) {
            if (bannerImg.getAttribute('src') !== data.banner.image) {
                bannerImg.src = data.banner.image;
            }
            bannerImg.alt = data.banner.alt;
            var preload = doc.querySelector('link[rel="preload"][as="image"]');
            if (preload && data.banner.image.indexOf('data:') !== 0 && preload.getAttribute('href') !== data.banner.image) {
                preload.href = data.banner.image;
            }
        }

        var logoImg = doc.querySelector('.logo img');
        if (logoImg && data.profile.image) {
            if (logoImg.getAttribute('src') !== data.profile.image) {
                logoImg.src = data.profile.image;
            }
            logoImg.alt = data.profile.alt;
        }

        var nameEl = doc.querySelector('.glitch');
        if (nameEl && data.title) {
            nameEl.textContent = data.title;
            nameEl.setAttribute('data-text', data.title);
        }

        var footerBrandEl = doc.querySelector('.footer-brand');
        if (footerBrandEl && data.title) {
            footerBrandEl.textContent = data.title;
        }

        var taglineEl = doc.querySelector('.tagline');
        if (taglineEl) {
            while (taglineEl.firstChild) taglineEl.removeChild(taglineEl.firstChild);
            for (var t = 0; t < data.tagline.length; t++) {
                if (!data.tagline[t].label) continue;
                if (taglineEl.firstChild) {
                    var dot = el('span', 'dot');
                    dot.setAttribute('aria-hidden', 'true');
                    taglineEl.appendChild(dot);
                }
                var wrap = el('span', 'tagline-icon');
                var icon = el('i', data.tagline[t].icon);
                icon.setAttribute('aria-hidden', 'true');
                wrap.appendChild(icon);
                taglineEl.appendChild(wrap);
                taglineEl.appendChild(el('span', '', data.tagline[t].label));
            }
        }

        var statsEl = doc.querySelector('.stats');
        if (statsEl) {
            while (statsEl.firstChild) statsEl.removeChild(statsEl.firstChild);
            for (var s = 0; s < data.stats.length; s++) {
                if (!data.stats[s].label) continue;
                if (statsEl.firstChild) {
                    var divider = el('div', 'stat-divider');
                    divider.setAttribute('aria-hidden', 'true');
                    statsEl.appendChild(divider);
                }
                var item = el('div', 'stat-item');
                var number = el('div', 'stat-number', '0');
                number.setAttribute('data-target', String(data.stats[s].value));
                item.appendChild(number);
                item.appendChild(el('div', 'stat-label', data.stats[s].label));
                statsEl.appendChild(item);
            }
        }

        var cardsEl = doc.querySelector('.cards-wrapper');
        if (cardsEl) {
            while (cardsEl.firstChild) cardsEl.removeChild(cardsEl.firstChild);
            for (var l = 0; l < data.links.length; l++) {
                if (!data.links[l].title || !data.links[l].url) continue;
                cardsEl.appendChild(buildCard(data.links[l]));
            }
        }

        var socialsEl = doc.querySelector('.footer-socials');
        if (socialsEl) {
            while (socialsEl.firstChild) socialsEl.removeChild(socialsEl.firstChild);
            for (var f = 0; f < data.links.length; f++) {
                if (!data.links[f].footer || !data.links[f].title || !data.links[f].url) continue;
                var social = document.createElement('a');
                social.href = data.links[f].url;
                social.setAttribute('aria-label', data.links[f].title);
                if (/^https?:/i.test(data.links[f].url)) {
                    social.target = '_blank';
                    social.rel = 'noopener noreferrer';
                }
                social.appendChild(el('i', data.links[f].icon));
                socialsEl.appendChild(social);
            }
        }

        return data;
    }

    return {
        load: load,
        mount: mount
    };
})();
