(function() {
    'use strict';

    // ── Safe Clipboard Helper ──
    function fallbackCopy(text) {
        try {
            var ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
        } catch (e) {}
    }

    function copyTextSafe(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            return navigator.clipboard.writeText(text).catch(function() {
                fallbackCopy(text);
            });
        }
        fallbackCopy(text);
        return Promise.resolve();
    }
    window.JBCopyText = copyTextSafe;

    // ── Toast Helper ──
    var storeToast = document.getElementById('storeToast');
    var toastTimer = null;
    window.JBToast = function(message, isError) {
        if (!storeToast) return;
        storeToast.textContent = message;
        storeToast.className = 'store-toast show' + (isError ? ' error' : '');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(function() {
            storeToast.className = 'store-toast';
        }, 2800);
    };

    function formatNum(n) {
        var r = Math.round(n * 100) / 100;
        return r % 1 === 0 ? r.toFixed(0) : r.toFixed(2);
    }

    function formatDualTotal(usd, dt) {
        var parts = [];
        if (usd > 0) parts.push(formatNum(usd) + '$');
        if (dt > 0) parts.push(formatNum(dt) + ' DT');
        return parts.join(' | ') || '—';
    }

    // ── Configurable Discord Invite, Announcement & Promo Strip ──
    var authCfg = window.JBAuth ? window.JBAuth.getConfig() : {};
    var discordLinks = document.querySelectorAll('[data-discord-link]');
    var buyUrl = window.JBStore.getBuyUrl();
    for (var dl = 0; dl < discordLinks.length; dl++) {
        discordLinks[dl].href = buyUrl;
    }

    var annBar = document.getElementById('storeAnnouncement');
    var annText = document.getElementById('storeAnnouncementText');
    if (annBar && annText && authCfg.storeAnnouncement) {
        annText.textContent = authCfg.storeAnnouncement;
        annBar.hidden = false;
    }

    var activeCoupons = window.JBStore.loadCoupons ? window.JBStore.loadCoupons() : [];
    var promoCopyBtn = document.getElementById('promoCopyBtn');
    var promoCopyCode = document.getElementById('promoCopyCode');
    var promoCopyPct = document.getElementById('promoCopyPct');
    if (promoCopyBtn && activeCoupons.length) {
        var topCoupon = activeCoupons[0];
        promoCopyBtn.hidden = false;
        if (promoCopyCode) promoCopyCode.textContent = topCoupon.code;
        if (promoCopyPct) promoCopyPct.textContent = '-' + topCoupon.percent + '%';
        promoCopyBtn.addEventListener('click', function() {
            copyTextSafe(topCoupon.code);
            window.JBToast('Promo code "' + topCoupon.code + '" copied (-' + topCoupon.percent + '%)!');
        });
    }

    // ── Loading Screen (snappy) ──
    var loader = document.getElementById('loader');
    var loaderPercent = document.getElementById('loader-percent');
    var loaderFill = document.getElementById('loader-fill');
    var loadProgress = 0;
    var loadDone = false;
    var loadTick = null;

    function finishLoading() {
        if (loadDone) return;
        loadDone = true;
        if (loadTick) clearInterval(loadTick);
        if (loaderPercent) loaderPercent.textContent = '100%';
        if (loaderFill) loaderFill.style.width = '100%';
        setTimeout(function() {
            if (loader) loader.classList.add('hidden');
        }, 200);
    }

    loadTick = setInterval(function() {
        loadProgress = Math.min(100, loadProgress + Math.floor(Math.random() * 10) + 7);
        if (loaderPercent) loaderPercent.textContent = loadProgress + '%';
        if (loaderFill) loaderFill.style.width = loadProgress + '%';
        if (loadProgress >= 100) finishLoading();
    }, 26);

    window.addEventListener('load', function() {
        setTimeout(finishLoading, 340);
    });
    setTimeout(finishLoading, 3000);

    // ── Mount Full Storefront ──
    var allProducts = window.JBStore.mount(document);
    var visibleCount = 0;
    for (var vc = 0; vc < allProducts.length; vc++) {
        if (!allProducts[vc].hidden) visibleCount++;
    }
    var heroProdCount = document.getElementById('heroProductCount');
    if (heroProdCount && visibleCount > 0) {
        heroProdCount.textContent = visibleCount + '+ Products';
    }

    // ── Hero Featured Spotlight Carousel (InfinityStoreTN-inspired) ──
    (function initHeroSpotlight() {
        var box = document.getElementById('heroSpotlight');
        if (!box) return;
        var slides = [];
        for (var i = 0; i < allProducts.length; i++) {
            if (!allProducts[i].hidden && !allProducts[i].outOfStock && allProducts[i].featured) {
                slides.push(allProducts[i]);
            }
        }
        if (!slides.length) {
            for (var j = 0; j < allProducts.length && slides.length < 4; j++) {
                if (!allProducts[j].hidden && !allProducts[j].outOfStock) slides.push(allProducts[j]);
            }
        }
        if (!slides.length) return;

        var bgEl = document.getElementById('spotlightBg');
        var catEl = document.getElementById('spotlightCat');
        var typeEl = document.getElementById('spotlightType');
        var badgeEl = document.getElementById('spotlightBadge');
        var titleEl = document.getElementById('spotlightTitle');
        var subEl = document.getElementById('spotlightSub');
        var priceEl = document.getElementById('spotlightPrice');
        var extraEl = document.getElementById('spotlightExtra');
        var buyBtn = document.getElementById('spotlightBuyBtn');
        var detailsBtn = document.getElementById('spotlightDetailsBtn');
        var dotsWrap = document.getElementById('spotDots');
        var prevBtn = document.getElementById('spotPrev');
        var nextBtn = document.getElementById('spotNext');
        var currentIdx = 0;
        var autoTimer = null;

        function renderSlide(idx) {
            currentIdx = (idx + slides.length) % slides.length;
            var raw = slides[currentIdx];
            var eff = window.JBStore.getEffectiveProduct(raw);
            if (!eff) return;

            box.setAttribute('data-spot-cat', eff.category || 'website');
            if (eff.image) {
                bgEl.style.backgroundImage = 'linear-gradient(90deg, rgba(9,9,13,0.95) 0%, rgba(9,9,13,0.72) 55%, rgba(9,9,13,0.35) 100%), url("' + eff.image + '")';
            } else {
                bgEl.style.backgroundImage = '';
            }
            catEl.textContent = eff.categoryLabel;
            typeEl.textContent = window.JBStore.getDeliveryTypeLabel ? window.JBStore.getDeliveryTypeLabel(raw) : 'Digital';
            if (eff.badge) {
                badgeEl.textContent = eff.badge;
                badgeEl.hidden = false;
            } else {
                badgeEl.hidden = true;
            }
            titleEl.textContent = eff.title;
            subEl.textContent = eff.caption || eff.categoryLabel;
            priceEl.textContent = eff.price;
            if (eff.extra) {
                extraEl.textContent = eff.extra;
                extraEl.hidden = false;
            } else {
                extraEl.hidden = true;
            }

            if (dotsWrap) {
                var btns = dotsWrap.querySelectorAll('.spot-dot');
                for (var d = 0; d < btns.length; d++) {
                    btns[d].classList.toggle('active', d === currentIdx);
                }
            }
        }

        if (dotsWrap) {
            dotsWrap.innerHTML = '';
            for (var k = 0; k < slides.length; k++) {
                (function(targetIdx) {
                    var dot = document.createElement('button');
                    dot.type = 'button';
                    dot.className = 'spot-dot' + (targetIdx === 0 ? ' active' : '');
                    dot.setAttribute('aria-label', 'Slide ' + (targetIdx + 1));
                    dot.addEventListener('click', function() {
                        renderSlide(targetIdx);
                        restartAuto();
                    });
                    dotsWrap.appendChild(dot);
                })(k);
            }
        }

        function restartAuto() {
            if (autoTimer) clearInterval(autoTimer);
            autoTimer = setInterval(function() {
                if (!document.hidden) renderSlide(currentIdx + 1);
            }, 6000);
        }

        if (prevBtn) prevBtn.addEventListener('click', function() { renderSlide(currentIdx - 1); restartAuto(); });
        if (nextBtn) nextBtn.addEventListener('click', function() { renderSlide(currentIdx + 1); restartAuto(); });
        if (buyBtn) {
            buyBtn.addEventListener('click', function() {
                var eff = window.JBStore.getEffectiveProduct(slides[currentIdx]);
                if (!eff) return;
                window.JBOpenOrderModal({
                    id: eff.id,
                    title: eff.title,
                    category: eff.categoryLabel,
                    categoryId: eff.category,
                    price: eff.price,
                    isGift: eff.isGift
                });
            });
        }
        if (detailsBtn) {
            detailsBtn.addEventListener('click', function() {
                window.JBOpenProductModal(slides[currentIdx].id);
            });
        }

        renderSlide(0);
        restartAuto();
    })();

    // ── Particles ──
    var canvas = document.getElementById('particles');
    var ctx = canvas.getContext('2d');
    var particles = [];
    var isAnimating = true;

    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    function Particle() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 1.5 + 0.3;
        this.speedX = (Math.random() - 0.5) * 0.5;
        this.speedY = (Math.random() - 0.5) * 0.5;
        this.opacity = Math.random() * 0.4 + 0.1;
    }
    Particle.prototype.update = function() {
        this.x += this.speedX;
        this.y += this.speedY;
        if (this.x > canvas.width) this.x = 0;
        if (this.x < 0) this.x = canvas.width;
        if (this.y > canvas.height) this.y = 0;
        if (this.y < 0) this.y = canvas.height;
    };
    Particle.prototype.draw = function() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 30, 30, ' + this.opacity + ')';
        ctx.fill();
    };

    var count = Math.min(50, Math.floor(window.innerWidth / 24));
    for (var i = 0; i < count; i++) particles.push(new Particle());

    function animateParticles() {
        if (!isAnimating) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (var pIdx = 0; pIdx < particles.length; pIdx++) {
            particles[pIdx].update();
            particles[pIdx].draw();
        }
        for (var a = 0; a < particles.length; a++) {
            for (var b = a + 1; b < particles.length; b++) {
                var dx = particles[a].x - particles[b].x;
                var dy = particles[a].y - particles[b].y;
                var d = Math.sqrt(dx * dx + dy * dy);
                if (d < 120) {
                    ctx.beginPath();
                    ctx.strokeStyle = 'rgba(255, 0, 0, ' + (0.08 * (1 - d / 120)) + ')';
                    ctx.lineWidth = 0.4;
                    ctx.moveTo(particles[a].x, particles[a].y);
                    ctx.lineTo(particles[b].x, particles[b].y);
                    ctx.stroke();
                }
            }
        }
        requestAnimationFrame(animateParticles);
    }
    animateParticles();

    document.addEventListener('visibilitychange', function() {
        isAnimating = !document.hidden;
        if (isAnimating) animateParticles();
    });

    // ── Scroll Reveal ──
    function activateReveals(root) {
        var targets = (root || document).querySelectorAll('.reveal');
        for (var r = 0; r < targets.length; r++) {
            targets[r].classList.add('active');
        }
    }

    var revealEls = document.querySelectorAll('.reveal');
    var revealObserver = null;
    if ('IntersectionObserver' in window) {
        revealObserver = new IntersectionObserver(function(entries) {
            for (var e = 0; e < entries.length; e++) {
                if (entries[e].isIntersecting) {
                    entries[e].target.classList.add('active');
                    revealObserver.unobserve(entries[e].target);
                }
            }
        }, { threshold: 0.01, rootMargin: '120px 0px 120px 0px' });
        for (var rv = 0; rv < revealEls.length; rv++) {
            revealObserver.observe(revealEls[rv]);
        }
    } else {
        activateReveals(document);
    }

    // ── Header Scroll, Scroll Progress, Nav Scroll-Spy & Back to Top ──
    var header = document.getElementById('header');
    var backToTop = document.getElementById('backToTop');
    var scrollProgress = document.getElementById('scrollProgress');
    var navLinks = document.querySelectorAll('#nav .nav-link');
    var spyIds = ['hero', 'quality-methods', 'reviews', 'payment', 'faq'];

    function updateNavScrollSpy() {
        if (!navLinks.length) return;
        var scrollPos = (window.scrollY || 0) + 150;
        var activeId = 'hero';
        for (var s = 0; s < spyIds.length; s++) {
            var secEl = document.getElementById(spyIds[s]);
            if (secEl && secEl.offsetTop <= scrollPos) activeId = spyIds[s];
        }
        for (var n = 0; n < navLinks.length; n++) {
            navLinks[n].classList.toggle('active', navLinks[n].getAttribute('data-section') === activeId);
        }
    }

    window.addEventListener('scroll', function() {
        var y = window.scrollY || 0;
        header.classList.toggle('scrolled', y > 40);
        backToTop.classList.toggle('visible', y > 500);
        if (scrollProgress) {
            var docH = document.documentElement.scrollHeight - window.innerHeight;
            var pct = docH > 0 ? Math.min(100, Math.max(0, (y / docH) * 100)) : 0;
            scrollProgress.style.width = pct + '%';
        }
        updateNavScrollSpy();
    }, { passive: true });
    updateNavScrollSpy();

    backToTop.addEventListener('click', function() {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // ── Redesigned Slide-Over Mobile Drawer ──
    var menuToggle = document.getElementById('menuToggle');
    var mobileNavBackdrop = document.getElementById('mobileNavBackdrop');
    var mobileNav = document.getElementById('mobileNav');
    var mobileNavClose = document.getElementById('mobileNavClose');

    function setMobileMenu(open) {
        menuToggle.classList.toggle('active', open);
        mobileNav.classList.toggle('open', open);
        if (mobileNavBackdrop) {
            mobileNavBackdrop.classList.toggle('active', open);
            mobileNavBackdrop.setAttribute('aria-hidden', open ? 'false' : 'true');
        }
        menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        document.body.style.overflow = open ? 'hidden' : '';
    }
    menuToggle.addEventListener('click', function() {
        setMobileMenu(!mobileNav.classList.contains('open'));
    });
    if (mobileNavClose) {
        mobileNavClose.addEventListener('click', function() { setMobileMenu(false); });
    }
    if (mobileNavBackdrop) {
        mobileNavBackdrop.addEventListener('click', function(ev) {
            if (ev.target === mobileNavBackdrop) setMobileMenu(false);
        });
    }
    var mobileLinks = mobileNav.querySelectorAll('a');
    for (var m = 0; m < mobileLinks.length; m++) {
        mobileLinks[m].addEventListener('click', function() { setMobileMenu(false); });
    }
    var mobileCatChips = mobileNav.querySelectorAll('[data-mobile-cat]');
    for (var mc = 0; mc < mobileCatChips.length; mc++) {
        mobileCatChips[mc].addEventListener('click', function() {
            var cat = this.getAttribute('data-mobile-cat') || 'all';
            setMobileMenu(false);
            window.JBSelectCategory(cat);
        });
    }

    // ── Category Filter, Search, Favorites & Sort ──
    var filterBtns = document.querySelectorAll('.filter-btn');
    var qualitySections = document.querySelectorAll('.quality');
    var storeSearch = document.getElementById('storeSearch');
    var quickSearchBtn = document.getElementById('quickSearchBtn');
    var searchClearBtn = document.getElementById('searchClearBtn');
    var storeSort = document.getElementById('storeSort');
    var storeResultsBar = document.getElementById('storeResultsBar');
    var storeResultsText = document.getElementById('storeResultsText');
    var storeEmptyState = document.getElementById('storeEmptyState');
    var storeEmptyTitle = document.getElementById('storeEmptyTitle');
    var storeEmptyDesc = document.getElementById('storeEmptyDesc');
    var currentFilter = 'all';

    var gridsAll = document.querySelectorAll('[data-grid]');
    for (var gi = 0; gi < gridsAll.length; gi++) {
        var gCards = gridsAll[gi].querySelectorAll('.card');
        for (var ci = 0; ci < gCards.length; ci++) {
            gCards[ci].setAttribute('data-orig-index', String(ci));
        }
    }

    function updateCategoryCounts() {
        var totals = { all: 0 };
        for (var p = 0; p < allProducts.length; p++) {
            if (allProducts[p].hidden) continue;
            totals.all++;
            totals[allProducts[p].category] = (totals[allProducts[p].category] || 0) + 1;
        }
        var favs = window.JBAuth ? window.JBAuth.getWishlist() : [];
        totals.favorites = favs.length;

        var countNodes = document.querySelectorAll('[data-count]');
        for (var i = 0; i < countNodes.length; i++) {
            var key = countNodes[i].getAttribute('data-count');
            countNodes[i].textContent = String(totals[key] || 0);
        }
    }

    // ── Collapsible Category Dropdowns (Products hidden until opened) ──
    function setSectionOpen(section, isOpen) {
        if (!section) return;
        section.classList.toggle('open', !!isOpen);
        var hdr = section.querySelector('.quality-header');
        if (hdr) hdr.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        if (isOpen) activateReveals(section);
    }

    for (var qsIdx = 0; qsIdx < qualitySections.length; qsIdx++) {
        (function(sec) {
            var hdr = sec.querySelector('.quality-header');
            if (!hdr) return;
            hdr.addEventListener('click', function() {
                setSectionOpen(sec, !sec.classList.contains('open'));
            });
        })(qualitySections[qsIdx]);
    }

    function applyFiltersAndSort(preserveOpen) {
        var query = storeSearch ? storeSearch.value.trim().toLowerCase() : '';
        var sortMode = storeSort ? storeSort.value : 'default';
        var favIds = window.JBAuth ? window.JBAuth.getWishlist() : [];

        if (searchClearBtn) searchClearBtn.hidden = !query;

        for (var j = 0; j < filterBtns.length; j++) {
            var isAct = filterBtns[j].getAttribute('data-filter') === currentFilter;
            filterBtns[j].classList.toggle('active', isAct);
            if (isAct && window.innerWidth <= 900 && filterBtns[j].scrollIntoView) {
                try { filterBtns[j].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch (e) {}
            }
        }

        var totalVisible = 0;

        for (var k = 0; k < qualitySections.length; k++) {
            var section = qualitySections[k];
            var cat = section.getAttribute('data-category');
            var catMatch = (currentFilter === 'all' || currentFilter === 'favorites' || cat === currentFilter);
            if (!catMatch) {
                section.style.display = 'none';
                setSectionOpen(section, false);
                continue;
            }

            var grid = section.querySelector('[data-grid]');
            if (!grid) continue;

            var cards = Array.prototype.slice.call(grid.querySelectorAll('.card'));
            if (sortMode === 'price-asc' || sortMode === 'price-desc') {
                cards.sort(function(a, b) {
                    var pa = parseFloat(a.getAttribute('data-price-num') || '0');
                    var pb = parseFloat(b.getAttribute('data-price-num') || '0');
                    return sortMode === 'price-asc' ? (pa - pb) : (pb - pa);
                });
            } else {
                cards.sort(function(a, b) {
                    return parseInt(a.getAttribute('data-orig-index') || '0', 10) - parseInt(b.getAttribute('data-orig-index') || '0', 10);
                });
            }

            var visibleInGrid = 0;
            for (var c = 0; c < cards.length; c++) {
                grid.appendChild(cards[c]);
                var hay = cards[c].getAttribute('data-title') || '';
                var pid = cards[c].getAttribute('data-product-id') || '';
                var matchesQuery = !query || hay.indexOf(query) !== -1;
                var matchesFav = currentFilter !== 'favorites' || favIds.indexOf(pid) !== -1;
                if (matchesQuery && matchesFav) {
                    cards[c].style.display = '';
                    visibleInGrid++;
                    totalVisible++;
                } else {
                    cards[c].style.display = 'none';
                }
            }

            if ((query || currentFilter === 'favorites') && visibleInGrid === 0) {
                section.style.display = 'none';
                setSectionOpen(section, false);
            } else {
                section.style.display = '';
                if (preserveOpen !== true) {
                    var shouldAutoOpen = !!(query || currentFilter !== 'all');
                    setSectionOpen(section, shouldAutoOpen);
                }
            }
        }

        var isFiltered = !!(query || currentFilter !== 'all' || sortMode !== 'default');
        if (storeResultsBar) {
            storeResultsBar.hidden = !isFiltered || totalVisible === 0;
            if (!storeResultsBar.hidden && storeResultsText) {
                storeResultsText.textContent = 'Showing ' + totalVisible + ' product' + (totalVisible === 1 ? '' : 's');
            }
        }

        if (storeEmptyState) {
            storeEmptyState.hidden = totalVisible > 0;
            if (totalVisible === 0) {
                if (currentFilter === 'favorites' && !query) {
                    storeEmptyTitle.textContent = 'No saved favorites yet';
                    storeEmptyDesc.textContent = 'Tap the heart icon on any product to save it here.';
                } else {
                    storeEmptyTitle.textContent = 'No matching products';
                    storeEmptyDesc.textContent = 'Nothing matched "' + storeSearch.value.trim() + '".';
                }
            }
        }
    }

    window.JBSelectCategory = function(catId) {
        currentFilter = catId || 'all';
        applyFiltersAndSort();
        var target = document.getElementById('quality-methods');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    function jumpToSearch() {
        var sec = document.getElementById('quality-methods');
        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (storeSearch) {
            setTimeout(function() {
                storeSearch.focus();
                storeSearch.select();
            }, 250);
        }
    }

    if (quickSearchBtn) quickSearchBtn.addEventListener('click', jumpToSearch);

    document.querySelectorAll('[data-footer-cat]').forEach(function(link) {
        link.addEventListener('click', function(ev) {
            ev.preventDefault();
            window.JBSelectCategory(this.getAttribute('data-footer-cat'));
        });
    });

    function resetAllFilters() {
        currentFilter = 'all';
        if (storeSearch) storeSearch.value = '';
        if (storeSort) storeSort.value = 'default';
        applyFiltersAndSort();
    }

    for (var fb = 0; fb < filterBtns.length; fb++) {
        filterBtns[fb].addEventListener('click', function() {
            currentFilter = this.getAttribute('data-filter') || 'all';
            applyFiltersAndSort();
        });
    }
    if (storeSearch) storeSearch.addEventListener('input', function() { applyFiltersAndSort(false); });
    if (searchClearBtn) {
        searchClearBtn.addEventListener('click', function() {
            storeSearch.value = '';
            storeSearch.focus();
            applyFiltersAndSort();
        });
    }
    if (storeSort) storeSort.addEventListener('change', function() { applyFiltersAndSort(true); });
    var resetInline = document.getElementById('resetFiltersInline');
    var resetEmpty = document.getElementById('resetFiltersBtn');
    if (resetInline) resetInline.addEventListener('click', resetAllFilters);
    if (resetEmpty) resetEmpty.addEventListener('click', resetAllFilters);

    // ── Currency Switcher (persisted) ──
    var currBtns = document.querySelectorAll('.curr-btn');
    function setCurrencyView(mode) {
        for (var ci2 = 0; ci2 < currBtns.length; ci2++) {
            currBtns[ci2].classList.toggle('active', currBtns[ci2].getAttribute('data-curr') === mode);
        }
        document.body.setAttribute('data-currency-view', mode);
        try { window.localStorage.setItem('joyboy_currency_v1', mode); } catch (e) {}
    }
    for (var cb = 0; cb < currBtns.length; cb++) {
        currBtns[cb].addEventListener('click', function() {
            setCurrencyView(this.getAttribute('data-curr') || 'both');
        });
    }
    try {
        var savedCurr = window.localStorage.getItem('joyboy_currency_v1');
        if (savedCurr === 'usd' || savedCurr === 'dt' || savedCurr === 'both') setCurrencyView(savedCurr);
    } catch (e) {}

    // Unhide filtered sections when clicking direct anchor links
    var anchorLinks = document.querySelectorAll('a[href="#websites"], a[href="#ai"], a[href="#discord"], a[href="#quality-methods"]');
    for (var al = 0; al < anchorLinks.length; al++) {
        anchorLinks[al].addEventListener('click', function() {
            var href = this.getAttribute('href');
            if (href === '#websites' || href === '#ai' || href === '#discord') {
                var targetSec = document.getElementById(href.slice(1));
                if (targetSec && targetSec.style.display === 'none') {
                    currentFilter = 'all';
                    applyFiltersAndSort();
                }
            }
        });
    }

    // ── Image Lightbox Helper (called from Product Detail zoom) ──
    var lightboxKeyHandler = null;
    function closeLightbox(overlay) {
        overlay.classList.remove('active');
        if (lightboxKeyHandler) {
            document.removeEventListener('keydown', lightboxKeyHandler);
            lightboxKeyHandler = null;
        }
        setTimeout(function() {
            if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
        }, 250);
    }

    function openImageLightbox(src, altText) {
        if (!src) return;
        if (lightboxKeyHandler) {
            document.removeEventListener('keydown', lightboxKeyHandler);
            lightboxKeyHandler = null;
        }
        var overlay = document.createElement('div');
        overlay.className = 'lightbox';
        var inner = document.createElement('div');
        inner.className = 'lightbox-inner';
        var fullImg = document.createElement('img');
        fullImg.src = src;
        fullImg.alt = altText || '';
        fullImg.addEventListener('click', function(ev) { ev.stopPropagation(); });
        var closeBtn = document.createElement('button');
        closeBtn.className = 'lightbox-close';
        closeBtn.type = 'button';
        closeBtn.setAttribute('aria-label', 'Close preview');
        closeBtn.innerHTML = '<i class="fas fa-times" aria-hidden="true"></i>';
        inner.appendChild(fullImg);
        inner.appendChild(closeBtn);
        overlay.appendChild(inner);
        document.body.appendChild(overlay);
        setTimeout(function() { overlay.classList.add('active'); }, 10);
        overlay.addEventListener('click', function() { closeLightbox(overlay); });
        lightboxKeyHandler = function(ev) { if (ev.key === 'Escape') closeLightbox(overlay); };
        document.addEventListener('keydown', lightboxKeyHandler);
    }

    // ── Recharge Card Fee Calculator (+25%) ──
    var feeAmount = document.getElementById('feeAmount');
    var feeResult = document.getElementById('feeResult');
    function updateFee() {
        var value = parseFloat(feeAmount.value);
        if (!isFinite(value) || value <= 0) {
            feeResult.textContent = '—';
            return;
        }
        feeResult.textContent = formatNum(value * 1.25) + ' DT';
    }
    if (feeAmount && feeResult) {
        feeAmount.addEventListener('input', updateFee);
        updateFee();
    }

    // ── FAQ Accordion ──
    var faqQuestions = document.querySelectorAll('.faq-question');
    for (var fq = 0; fq < faqQuestions.length; fq++) {
        faqQuestions[fq].addEventListener('click', function() {
            var item = this.parentNode;
            var isOpen = item.classList.contains('open');
            item.classList.toggle('open', !isOpen);
            this.setAttribute('aria-expanded', !isOpen ? 'true' : 'false');
        });
    }

    // ══════════════════════════════════════════════════════════
    // WISHLIST / FAVORITES
    // ══════════════════════════════════════════════════════════
    function syncWishlistHearts() {
        var favs = window.JBAuth ? window.JBAuth.getWishlist() : [];
        var btns = document.querySelectorAll('.card-fav-btn');
        for (var i = 0; i < btns.length; i++) {
            var pid = btns[i].getAttribute('data-fav-id');
            var active = favs.indexOf(pid) !== -1;
            btns[i].classList.toggle('active', active);
            btns[i].setAttribute('aria-label', active ? 'Remove from favorites' : 'Add to favorites');
            btns[i].innerHTML = '<i class="' + (active ? 'fas' : 'far') + ' fa-heart" aria-hidden="true"></i>';
        }
        if (currentDetailProduct) syncProductModalFav(currentDetailProduct.id);
        updateCategoryCounts();
        if (currentFilter === 'favorites') applyFiltersAndSort();
    }

    window.JBToggleWishlist = function(productId) {
        if (!window.JBAuth) return;
        var res = window.JBAuth.toggleWishlist(productId);
        syncWishlistHearts();
        renderAccountDrawerContent();
        window.JBToast(res.added ? 'Saved to favorites!' : 'Removed from favorites');
    };

    // ══════════════════════════════════════════════════════════
    // PRODUCT DETAIL / QUICK VIEW MODAL
    // ══════════════════════════════════════════════════════════
    var productModal = document.getElementById('productModal');
    var productModalClose = document.getElementById('productModalClose');
    var pdMedia = document.getElementById('pdMedia');
    var pdCategory = document.getElementById('pdCategory');
    var pdStock = document.getElementById('pdStock');
    var pdTitle = document.getElementById('pdTitle');
    var pdDesc = document.getElementById('pdDesc');
    var pdPriceBox = document.getElementById('pdPriceBox');
    var pdIncludes = document.getElementById('pdIncludes');
    var pdQtyRow = document.getElementById('pdQtyRow');
    var pdQtyDec = document.getElementById('pdQtyDec');
    var pdQtyInc = document.getElementById('pdQtyInc');
    var pdQtyVal = document.getElementById('pdQtyVal');
    var pdBuyNow = document.getElementById('pdBuyNow');
    var pdBuyText = document.getElementById('pdBuyText');
    var pdAddToCart = document.getElementById('pdAddToCart');
    var pdFavBtn = document.getElementById('pdFavBtn');
    var pdFavText = document.getElementById('pdFavText');
    var pdShareBtn = document.getElementById('pdShareBtn');
    var pdRelatedWrap = document.getElementById('pdRelatedWrap');
    var pdRelatedGrid = document.getElementById('pdRelatedGrid');
    var currentDetailProduct = null;
    var currentDetailQty = 1;

    function syncProductModalFav(productId) {
        if (!pdFavBtn || !pdFavText) return;
        var favs = window.JBAuth ? window.JBAuth.getWishlist() : [];
        var active = favs.indexOf(productId) !== -1;
        pdFavBtn.classList.toggle('active', active);
        pdFavBtn.querySelector('i').className = (active ? 'fas' : 'far') + ' fa-heart';
        pdFavText.textContent = active ? 'Saved' : 'Save';
    }

    window.JBOpenProductModal = function(productId) {
        var prod = window.JBStore.findById(productId);
        if (!prod) return;
        var eff = window.JBStore.getEffectiveProduct(prod);
        currentDetailProduct = eff;
        currentDetailQty = 1;
        pdQtyVal.textContent = '1';

        pdMedia.innerHTML = '';
        if (eff.image) {
            var img = document.createElement('img');
            img.src = eff.image;
            img.alt = eff.title;
            img.title = 'Click to zoom';
            img.addEventListener('click', function() { openImageLightbox(eff.image, eff.title); });
            pdMedia.appendChild(img);
            var zoomTag = document.createElement('span');
            zoomTag.className = 'pd-zoom-hint';
            zoomTag.innerHTML = '<i class="fas fa-magnifying-glass-plus"></i> Click to zoom';
            pdMedia.appendChild(zoomTag);
        } else {
            var tile = document.createElement('div');
            tile.className = 'pd-art-box cat-' + (eff.category || 'default');
            tile.innerHTML = '<div class="art-icon-ring"><i class="' + eff.icon + '"></i></div>' +
                (eff.amount ? '<div class="art-tile-figure">' + eff.amount + '</div>' : '') +
                (eff.caption ? '<div class="art-tile-caption">' + eff.caption + '</div>' : '');
            pdMedia.appendChild(tile);
        }

        pdCategory.textContent = eff.categoryLabel.toUpperCase();
        pdStock.textContent = eff.outOfStock ? 'Out of Stock' : 'In Stock';
        pdStock.className = 'pd-stock-pill ' + (eff.outOfStock ? 'oos' : 'in');
        pdTitle.textContent = eff.title;
        pdDesc.textContent = eff.desc || 'Premium verified digital service delivered via Discord.';

        pdPriceBox.innerHTML = '';
        if (eff.isGift) {
            pdPriceBox.innerHTML = '<span class="pd-price-main gift"><i class="fas fa-gift"></i> Free Bonus Gift (2+ qualities)</span>';
        } else if (eff.discount) {
            pdPriceBox.innerHTML =
                '<span class="pd-price-old"></span>' +
                '<span class="pd-price-main disc"></span>' +
                '<span class="pd-save-pill">-' + eff.discount.percent + '%</span>';
            pdPriceBox.querySelector('.pd-price-old').textContent = eff.rawPrice;
            pdPriceBox.querySelector('.pd-price-main').textContent = eff.price;
        } else {
            pdPriceBox.innerHTML = '<span class="pd-price-main"></span>';
            pdPriceBox.querySelector('.pd-price-main').textContent = eff.price;
        }

        pdIncludes.innerHTML = '';
        var inc = window.JBStore.getCategoryIncludes(eff.category);
        for (var i = 0; i < inc.length; i++) {
            var li = document.createElement('li');
            li.innerHTML = '<i class="fas fa-check-circle" aria-hidden="true"></i> <span></span>';
            li.querySelector('span').textContent = inc[i];
            pdIncludes.appendChild(li);
        }

        var disableBuy = eff.outOfStock;
        pdQtyRow.hidden = eff.isGift || disableBuy;
        pdAddToCart.hidden = eff.isGift || disableBuy;
        pdBuyNow.disabled = disableBuy;
        pdBuyText.textContent = disableBuy ? 'Sold Out' : (eff.isGift ? 'Claim Free Gift' : 'Buy Now');

        syncProductModalFav(eff.id);

        /* Related items */
        var related = window.JBStore.getRelatedProducts(eff.id, 3);
        pdRelatedGrid.innerHTML = '';
        pdRelatedWrap.hidden = related.length === 0;
        for (var r = 0; r < related.length; r++) {
            (function(relProd) {
                var relEff = window.JBStore.getEffectiveProduct(relProd);
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'pd-related-card';
                btn.innerHTML = '<strong></strong><span></span>';
                btn.querySelector('strong').textContent = relEff.title;
                btn.querySelector('span').textContent = relEff.price;
                btn.addEventListener('click', function() {
                    window.JBOpenProductModal(relProd.id);
                });
                pdRelatedGrid.appendChild(btn);
            })(related[r]);
        }

        productModal.classList.add('active');
        productModal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    };

    function closeProductModal() {
        productModal.classList.remove('active');
        productModal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    }

    productModalClose.addEventListener('click', closeProductModal);
    productModal.addEventListener('click', function(ev) {
        if (ev.target === productModal) closeProductModal();
    });
    pdQtyDec.addEventListener('click', function() {
        currentDetailQty = Math.max(1, currentDetailQty - 1);
        pdQtyVal.textContent = String(currentDetailQty);
    });
    pdQtyInc.addEventListener('click', function() {
        currentDetailQty = Math.min(20, currentDetailQty + 1);
        pdQtyVal.textContent = String(currentDetailQty);
    });
    pdAddToCart.addEventListener('click', function() {
        if (!currentDetailProduct) return;
        window.JBAddToCart(currentDetailProduct.id, currentDetailQty);
        closeProductModal();
        openCartDrawer();
    });
    pdBuyNow.addEventListener('click', function() {
        if (!currentDetailProduct || currentDetailProduct.outOfStock) return;
        var item = currentDetailProduct;
        var qty = currentDetailQty;
        closeProductModal();
        if (qty > 1 && !item.isGift) {
            window.JBAddToCart(item.id, qty);
            openCartDrawer();
            return;
        }
        window.JBOpenOrderModal({
            id: item.id,
            title: item.title,
            category: item.categoryLabel,
            categoryId: item.category,
            price: item.price,
            isGift: item.isGift
        });
    });
    pdFavBtn.addEventListener('click', function() {
        if (currentDetailProduct) window.JBToggleWishlist(currentDetailProduct.id);
    });
    pdShareBtn.addEventListener('click', function() {
        if (!currentDetailProduct) return;
        var shareUrl = window.location.origin + window.location.pathname + '?product=' + encodeURIComponent(currentDetailProduct.id);
        copyTextSafe(shareUrl);
        window.JBToast('Product link copied!');
    });

    // ══════════════════════════════════════════════════════════
    // CUSTOMER REVIEWS MODAL
    // ══════════════════════════════════════════════════════════
    var reviewModal = document.getElementById('reviewModal');
    var reviewModalClose = document.getElementById('reviewModalClose');
    var openReviewModalBtn = document.getElementById('openReviewModalBtn');
    var reviewForm = document.getElementById('reviewForm');
    var revAuthor = document.getElementById('revAuthor');
    var revProduct = document.getElementById('revProduct');
    var revText = document.getElementById('revText');
    var revError = document.getElementById('revError');
    var starPickBtns = document.querySelectorAll('.star-pick');
    var selectedStars = 5;

    function syncStarPicker() {
        for (var i = 0; i < starPickBtns.length; i++) {
            var val = parseInt(starPickBtns[i].getAttribute('data-star'), 10);
            starPickBtns[i].classList.toggle('active', val <= selectedStars);
        }
    }
    for (var sp = 0; sp < starPickBtns.length; sp++) {
        starPickBtns[sp].addEventListener('click', function() {
            selectedStars = parseInt(this.getAttribute('data-star'), 10) || 5;
            syncStarPicker();
        });
    }

    function openReviewModal() {
        var u = window.JBAuth ? window.JBAuth.getUser() : null;
        revAuthor.value = u ? (u.handle || u.name || '') : '';
        revProduct.value = '';
        revText.value = '';
        revError.textContent = '';
        selectedStars = 5;
        syncStarPicker();
        reviewModal.classList.add('active');
        reviewModal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        (revAuthor.value ? revProduct : revAuthor).focus();
    }

    function closeReviewModal() {
        reviewModal.classList.remove('active');
        reviewModal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    }

    if (openReviewModalBtn) openReviewModalBtn.addEventListener('click', openReviewModal);
    if (reviewModalClose) reviewModalClose.addEventListener('click', closeReviewModal);
    if (reviewModal) {
        reviewModal.addEventListener('click', function(ev) {
            if (ev.target === reviewModal) closeReviewModal();
        });
    }
    if (reviewForm) {
        reviewForm.addEventListener('submit', function(ev) {
            ev.preventDefault();
            var author = revAuthor.value.trim();
            var prod = revProduct.value.trim() || 'JOYBOY Store';
            var txt = revText.value.trim();
            if (!author) { revError.textContent = 'Enter your name or Discord username.'; revAuthor.focus(); return; }
            if (txt.length < 6) { revError.textContent = 'Write a short review (at least 6 characters).'; revText.focus(); return; }
            window.JBStore.addUserReview({ author: author, product: prod, payment: 'Verified Client', rating: selectedStars, text: txt });
            window.JBStore.mountReviews(document);
            closeReviewModal();
            window.JBToast('Thank you! Your review is live.');
        });
    }

    // ══════════════════════════════════════════════════════════
    // CUSTOMER AUTH (GOOGLE & DISCORD) + ACCOUNT DRAWER
    // ══════════════════════════════════════════════════════════
    var authHeaderBtn = document.getElementById('authHeaderBtn');
    var mobileAuthBtn = document.getElementById('mobileAuthBtn');
    var mobileAuthLabel = document.getElementById('mobileAuthLabel');
    var mobileAuthSub = document.getElementById('mobileAuthSub');
    var authModal = document.getElementById('authModal');
    var authModalClose = document.getElementById('authModalClose');
    var authProviderStep = document.getElementById('authProviderStep');
    var authQuickForm = document.getElementById('authQuickForm');
    var authQuickBack = document.getElementById('authQuickBack');
    var authQuickProviderPill = document.getElementById('authQuickProviderPill');
    var authQuickPrimaryLabel = document.getElementById('authQuickPrimaryLabel');
    var authQuickPrimary = document.getElementById('authQuickPrimary');
    var authQuickSecondaryLabel = document.getElementById('authQuickSecondaryLabel');
    var authQuickSecondary = document.getElementById('authQuickSecondary');
    var authQuickError = document.getElementById('authQuickError');
    var authQuickSubmitText = document.getElementById('authQuickSubmitText');
    var quickProviderMode = 'discord';

    var accountDrawerBackdrop = document.getElementById('accountDrawerBackdrop');
    var accountDrawerClose = document.getElementById('accountDrawerClose');
    var accountAvatar = document.getElementById('accountAvatar');
    var accountName = document.getElementById('accountName');
    var accountProviderPill = document.getElementById('accountProviderPill');
    var accountSub = document.getElementById('accountSub');
    var accountDiscordHandle = document.getElementById('accountDiscordHandle');
    var accountSaveHandle = document.getElementById('accountSaveHandle');
    var acctOrdersCount = document.getElementById('acctOrdersCount');
    var acctFavsCount = document.getElementById('acctFavsCount');
    var acctTabOrders = document.getElementById('acctTabOrders');
    var acctTabFavorites = document.getElementById('acctTabFavorites');
    var acctTabs = document.querySelectorAll('.account-tab');

    function formatCustomerTicketLine() {
        var u = window.JBAuth ? window.JBAuth.getUser() : null;
        if (!u) return '';
        var parts = [];
        if (u.name) parts.push(u.name);
        if (u.handle) parts.push('Discord: ' + u.handle);
        else if (u.email) parts.push(u.email);
        return parts.length ? '\n• Customer: ' + parts.join(' | ') : '';
    }

    function openAuthModal() {
        authProviderStep.hidden = false;
        authQuickForm.hidden = true;
        authQuickError.textContent = '';
        authModal.classList.add('active');
        authModal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    }

    function closeAuthModal() {
        authModal.classList.remove('active');
        authModal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    }

    function showQuickLoginForm(provider) {
        quickProviderMode = provider;
        authProviderStep.hidden = true;
        authQuickForm.hidden = false;
        authQuickError.textContent = '';
        authQuickPrimary.value = '';
        authQuickSecondary.value = '';

        if (provider === 'discord') {
            authQuickProviderPill.innerHTML = '<i class="fab fa-discord"></i> Discord';
            authQuickProviderPill.className = 'auth-quick-pill discord';
            authQuickPrimaryLabel.textContent = 'Discord Username';
            authQuickPrimary.type = 'text';
            authQuickPrimary.placeholder = '@your_username';
            authQuickSecondaryLabel.textContent = 'Display Name (optional)';
            authQuickSecondary.placeholder = 'e.g. Joyboy';
            authQuickSubmitText.textContent = 'Continue with Discord';
        } else {
            authQuickProviderPill.innerHTML = '<i class="fab fa-google"></i> Google';
            authQuickProviderPill.className = 'auth-quick-pill google';
            authQuickPrimaryLabel.textContent = 'Google Email';
            authQuickPrimary.type = 'email';
            authQuickPrimary.placeholder = 'you@gmail.com';
            authQuickSecondaryLabel.textContent = 'Full Name (optional)';
            authQuickSecondary.placeholder = 'Your name';
            authQuickSubmitText.textContent = 'Continue with Google';
        }
        authQuickPrimary.focus();
    }

    document.getElementById('btnLoginGoogle').addEventListener('click', function() {
        if (window.JBAuth.isLiveProvider('google')) {
            window.JBAuth.startGoogleOAuth();
            return;
        }
        showQuickLoginForm('google');
    });

    document.getElementById('btnLoginDiscord').addEventListener('click', function() {
        if (window.JBAuth.isLiveProvider('discord')) {
            window.JBAuth.startDiscordOAuth();
            return;
        }
        showQuickLoginForm('discord');
    });

    authQuickBack.addEventListener('click', function() {
        authQuickForm.hidden = true;
        authProviderStep.hidden = false;
        authQuickError.textContent = '';
    });

    authQuickForm.addEventListener('submit', function(ev) {
        ev.preventDefault();
        var primary = authQuickPrimary.value.trim();
        var secondary = authQuickSecondary.value.trim();
        var payload = quickProviderMode === 'discord'
            ? { handle: primary, name: secondary }
            : { email: primary, name: secondary };
        var result = window.JBAuth.signInQuick(quickProviderMode, payload);
        if (!result.ok) {
            authQuickError.textContent = result.error;
            authQuickPrimary.focus();
            return;
        }
        closeAuthModal();
        window.JBToast('Welcome, ' + result.user.name + '!');
    });

    authModalClose.addEventListener('click', closeAuthModal);
    authModal.addEventListener('click', function(ev) {
        if (ev.target === authModal) closeAuthModal();
    });

    function openAccountDrawer() {
        renderAccountDrawerContent();
        accountDrawerBackdrop.classList.add('active');
        accountDrawerBackdrop.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    }

    function closeAccountDrawer() {
        accountDrawerBackdrop.classList.remove('active');
        accountDrawerBackdrop.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    }

    accountDrawerClose.addEventListener('click', closeAccountDrawer);
    accountDrawerBackdrop.addEventListener('click', function(ev) {
        if (ev.target === accountDrawerBackdrop) closeAccountDrawer();
    });

    for (var at = 0; at < acctTabs.length; at++) {
        acctTabs[at].addEventListener('click', function() {
            var target = this.getAttribute('data-acct-tab');
            for (var t2 = 0; t2 < acctTabs.length; t2++) {
                acctTabs[t2].classList.toggle('active', acctTabs[t2] === this);
            }
            acctTabOrders.hidden = target !== 'orders';
            acctTabFavorites.hidden = target !== 'favorites';
        });
    }

    accountSaveHandle.addEventListener('click', function() {
        var val = accountDiscordHandle.value.trim();
        if (val && val.charAt(0) !== '@') val = '@' + val;
        accountDiscordHandle.value = val;
        window.JBAuth.updateUserProfile({ handle: val });
        window.JBToast('Discord username saved!');
    });

    document.getElementById('accountSignOutBtn').addEventListener('click', function() {
        window.JBAuth.signOut();
        closeAccountDrawer();
        window.JBToast('Signed out');
    });

    function renderAccountDrawerContent() {
        var user = window.JBAuth ? window.JBAuth.getUser() : null;
        if (!user) return;

        accountAvatar.src = user.avatar || '';
        accountName.textContent = user.name;
        accountProviderPill.className = 'provider-pill ' + user.provider;
        accountProviderPill.innerHTML = user.provider === 'discord'
            ? '<i class="fab fa-discord"></i> Discord'
            : '<i class="fab fa-google"></i> Google';
        accountSub.textContent = user.email || user.handle || 'Signed in';
        accountDiscordHandle.value = user.handle || '';

        var orders = window.JBAuth.getOrders();
        acctOrdersCount.textContent = String(orders.length);
        acctTabOrders.innerHTML = '';
        if (!orders.length) {
            acctTabOrders.innerHTML = '<div class="drawer-empty"><i class="fas fa-receipt"></i><p>No orders yet.</p></div>';
        } else {
            for (var oi = 0; oi < orders.length; oi++) {
                (function(ord) {
                    var card = document.createElement('div');
                    card.className = 'history-card';
                    var dateStr = ord.createdAt ? new Date(ord.createdAt).toLocaleDateString() : '';
                    card.innerHTML =
                        '<div class="history-top"><strong></strong><span></span></div>' +
                        '<div class="history-items"></div>' +
                        '<div class="history-bottom"><span class="history-total"></span><button type="button" class="history-copy-btn"><i class="fas fa-copy"></i> Copy Ticket</button></div>';
                    card.querySelector('.history-top strong').textContent = ord.id || 'Order';
                    card.querySelector('.history-top span').textContent = dateStr + (ord.payment ? ' • ' + ord.payment : '');
                    card.querySelector('.history-items').textContent = ord.summary || '';
                    card.querySelector('.history-total').textContent = ord.total || '';
                    card.querySelector('.history-copy-btn').addEventListener('click', function() {
                        if (ord.ticket) {
                            copyTextSafe(ord.ticket);
                            window.JBToast('Ticket copied!');
                        }
                    });
                    acctTabOrders.appendChild(card);
                })(orders[oi]);
            }
        }

        var favIds = window.JBAuth.getWishlist();
        acctFavsCount.textContent = String(favIds.length);
        acctTabFavorites.innerHTML = '';
        var validFavs = [];
        for (var fi = 0; fi < favIds.length; fi++) {
            var found = window.JBStore.findById(favIds[fi]);
            if (found && !found.hidden) validFavs.push(found);
        }
        if (!validFavs.length) {
            acctTabFavorites.innerHTML = '<div class="drawer-empty"><i class="far fa-heart"></i><p>No saved items yet.</p></div>';
        } else {
            for (var vj = 0; vj < validFavs.length; vj++) {
                (function(prod) {
                    var eff = window.JBStore.getEffectiveProduct(prod);
                    var row = document.createElement('div');
                    row.className = 'fav-drawer-row';
                    row.innerHTML =
                        '<div class="fav-drawer-info"><strong></strong><span></span></div>' +
                        '<div class="fav-drawer-actions">' +
                        '<button type="button" class="fav-act-btn add" title="Add to cart"><i class="fas fa-cart-plus"></i></button>' +
                        '<button type="button" class="fav-act-btn rem" title="Remove"><i class="fas fa-trash"></i></button>' +
                        '</div>';
                    row.querySelector('strong').textContent = eff.title;
                    row.querySelector('span').textContent = eff.price;
                    var addBtn = row.querySelector('.add');
                    if (eff.isGift || eff.outOfStock) {
                        addBtn.hidden = true;
                    } else {
                        addBtn.addEventListener('click', function() {
                            window.JBAddToCart(prod.id, 1);
                        });
                    }
                    row.querySelector('.rem').addEventListener('click', function() {
                        window.JBToggleWishlist(prod.id);
                    });
                    acctTabFavorites.appendChild(row);
                })(validFavs[vj]);
            }
        }
    }

    function renderAuthHeader(user) {
        if (user) {
            authHeaderBtn.className = 'auth-header-btn signed-in';
            authHeaderBtn.setAttribute('aria-label', 'Open account profile');
            authHeaderBtn.innerHTML = '';

            var avatarWrap = document.createElement('span');
            avatarWrap.className = 'auth-avatar-wrap';
            var img = document.createElement('img');
            img.src = user.avatar || '';
            img.alt = user.name;
            avatarWrap.appendChild(img);
            var badge = document.createElement('span');
            badge.className = 'auth-provider-dot ' + user.provider;
            badge.innerHTML = user.provider === 'discord'
                ? '<i class="fab fa-discord"></i>'
                : '<i class="fab fa-google"></i>';
            avatarWrap.appendChild(badge);
            authHeaderBtn.appendChild(avatarWrap);

            var nameSpan = document.createElement('span');
            nameSpan.className = 'auth-user-name';
            nameSpan.textContent = user.name;
            authHeaderBtn.appendChild(nameSpan);

            if (mobileAuthLabel) mobileAuthLabel.textContent = user.name;
            if (mobileAuthSub) mobileAuthSub.textContent = user.handle || user.email || 'View Profile & Orders';
        } else {
            authHeaderBtn.className = 'auth-header-btn';
            authHeaderBtn.setAttribute('aria-label', 'Sign in with Google or Discord');
            authHeaderBtn.innerHTML = '<i class="fas fa-user-circle" aria-hidden="true"></i><span>Sign In</span>';
            if (mobileAuthLabel) mobileAuthLabel.textContent = 'Sign In';
            if (mobileAuthSub) mobileAuthSub.textContent = 'Google or Discord';
        }
        syncWishlistHearts();
        if (typeof refreshOrderModalDetails === 'function') refreshOrderModalDetails();
        if (typeof renderCartDrawer === 'function') renderCartDrawer();
    }

    authHeaderBtn.addEventListener('click', function() {
        if (window.JBAuth.getUser()) openAccountDrawer();
        else openAuthModal();
    });
    if (mobileAuthBtn) {
        mobileAuthBtn.addEventListener('click', function() {
            setMobileMenu(false);
            if (window.JBAuth.getUser()) openAccountDrawer();
            else openAuthModal();
        });
    }
    window.JBAuth.onChange(renderAuthHeader);

    // ══════════════════════════════════════════════════════════
    // MULTI-ITEM SHOPPING CART + V5 GIFT TRACKER + COUPONS
    // ══════════════════════════════════════════════════════════
    var cart = window.JBAuth ? window.JBAuth.getCart() : [];
    var cartCoupon = null;
    var cartToggleBtn = document.getElementById('cartToggleBtn');
    var mobileCartBtn = document.getElementById('mobileCartBtn');
    var cartBadge = document.getElementById('cartBadge');
    var mobileCartCount = document.getElementById('mobileCartCount');
    var cartDrawerBackdrop = document.getElementById('cartDrawerBackdrop');
    var cartDrawerClose = document.getElementById('cartDrawerClose');
    var cartItemsList = document.getElementById('cartItemsList');
    var cartCheckoutBox = document.getElementById('cartCheckoutBox');
    var cartOrigRow = document.getElementById('cartOrigRow');
    var cartOrigText = document.getElementById('cartOrigText');
    var cartSubtotalText = document.getElementById('cartSubtotalText');
    var cartGiftRow = document.getElementById('cartGiftRow');
    var v5GiftTracker = document.getElementById('v5GiftTracker');
    var v5GiftLabel = document.getElementById('v5GiftLabel');
    var v5GiftFill = document.getElementById('v5GiftFill');
    var cartCouponInput = document.getElementById('cartCouponInput');
    var cartCouponApply = document.getElementById('cartCouponApply');
    var cartCouponStatus = document.getElementById('cartCouponStatus');
    var cartExtraWrap = document.getElementById('cartExtraWrap');
    var cartExtraLabel = document.getElementById('cartExtraLabel');
    var cartExtraInput = document.getElementById('cartExtraInput');
    var cartPaySelect = document.getElementById('cartPaySelect');
    var cartPayInfo = document.getElementById('cartPayInfo');
    var cartTicketMsg = document.getElementById('cartTicketMsg');
    var cartCopyAndOpen = document.getElementById('cartCopyAndOpen');
    var cartCopyBtnText = document.getElementById('cartCopyBtnText');
    var cartClearBtn = document.getElementById('cartClearBtn');

    function persistCart() {
        if (window.JBAuth) window.JBAuth.saveCart(cart);
    }

    function getCartTotals() {
        var totalQty = 0;
        var origUsd = 0;
        var origDt = 0;
        var qualityQty = 0;
        var needsWebsiteInfo = false;
        var needsAccount = false;
        var resolved = [];
        var safeCart = Array.isArray(cart) ? cart : [];

        for (var i = 0; i < safeCart.length; i++) {
            var p = window.JBStore.findById(safeCart[i].id);
            if (!p || p.hidden || p.outOfStock) continue;
            var eff = window.JBStore.getEffectiveProduct(p);
            var qty = Math.max(1, parseInt(safeCart[i].qty, 10) || 1);
            totalQty += qty;
            origUsd += eff.usd * qty;
            origDt += eff.dt * qty;
            if (p.category === 'premiere' || p.category === 'aftereffects') qualityQty += qty;
            if (p.category === 'website') needsWebsiteInfo = true;
            if (p.category === 'ai' || p.category === 'discord') needsAccount = true;
            resolved.push({ product: p, eff: eff, qty: qty });
        }

        var factor = (cartCoupon && cartCoupon.percent > 0) ? (1 - cartCoupon.percent / 100) : 1;
        var finalUsd = Math.round(origUsd * factor * 100) / 100;
        var finalDt = Math.round(origDt * factor * 100) / 100;

        return {
            items: resolved,
            totalQty: totalQty,
            origUsd: Math.round(origUsd * 100) / 100,
            origDt: Math.round(origDt * 100) / 100,
            totalUsd: finalUsd,
            totalDt: finalDt,
            qualityQty: qualityQty,
            v5Unlocked: qualityQty >= 2,
            needsWebsiteInfo: needsWebsiteInfo,
            needsAccount: needsAccount
        };
    }

    function populatePaymentSelect(selectEl) {
        if (!selectEl) return;
        var prev = selectEl.value;
        var payments = window.JBStore.loadPayments();
        selectEl.innerHTML = '';
        for (var i = 0; i < payments.length; i++) {
            if (payments[i].hidden) continue;
            var opt = document.createElement('option');
            opt.value = payments[i].id;
            opt.textContent = payments[i].title + (payments[i].tag ? ' — ' + payments[i].tag : '');
            if (payments[i].id === prev) opt.selected = true;
            selectEl.appendChild(opt);
        }
    }

    function renderCartPayAndTicket(totals) {
        var payments = window.JBStore.loadPayments();
        var selectedId = cartPaySelect.value;
        var chosen = null;
        for (var i = 0; i < payments.length; i++) {
            if (payments[i].id === selectedId) { chosen = payments[i]; break; }
        }
        if (!chosen && payments.length) chosen = payments[0];

        cartPayInfo.innerHTML = '';
        var feeNote = '';
        if (chosen) {
            var line = document.createElement('div');
            line.className = 'order-pay-detail-line';
            line.innerHTML = '<span>Send to / Details:</span> <strong></strong>';
            line.querySelector('strong').textContent = chosen.detail || chosen.title;
            cartPayInfo.appendChild(line);

            if (chosen.fee && /25%/.test(chosen.fee) && totals.totalDt > 0) {
                var cardAmt = formatNum(totals.totalDt * 1.25) + ' DT';
                var feeBox = document.createElement('div');
                feeBox.className = 'order-pay-fee-alert';
                feeBox.textContent = '+25% recharge fee applies: Buy a recharge card of ' + cardAmt;
                cartPayInfo.appendChild(feeBox);
                feeNote = ' (Recharge card +25% fee: ' + cardAmt + ')';
            }
        }

        var itemLines = [];
        for (var j = 0; j < totals.items.length; j++) {
            var it = totals.items[j];
            itemLines.push('  - ' + it.qty + 'x ' + it.eff.title + ' (' + it.eff.price + ')');
        }
        if (totals.v5Unlocked) {
            itemLines.push('  - 1x V5 Quality Method (FREE BONUS GIFT)');
        }

        var totalStr = formatDualTotal(totals.totalUsd, totals.totalDt);
        var couponLine = cartCoupon ? ('\n• Promo Code: ' + cartCoupon.code + ' (-' + cartCoupon.percent + '%)') : '';
        var extraVal = cartExtraInput ? cartExtraInput.value.trim() : '';
        var extraLine = extraVal ? ('\n• Details (Project/Account): ' + extraVal) : '';

        cartTicketMsg.value =
            'Hello JOYBOY! I would like to place an order:\n' +
            itemLines.join('\n') +
            couponLine + '\n' +
            '• Total: ' + totalStr + feeNote + '\n' +
            '• Payment Method: ' + (chosen ? chosen.title : 'Discord Ticket') +
            extraLine +
            formatCustomerTicketLine();
    }

    function renderCartDrawer() {
        if (!cartItemsList) return;
        var totals = getCartTotals();

        if (cartBadge) {
            cartBadge.textContent = String(totals.totalQty);
            cartBadge.hidden = totals.totalQty === 0;
        }
        if (mobileCartCount) mobileCartCount.textContent = String(totals.totalQty);

        var cartBtns = document.querySelectorAll('.add-cart-btn');
        for (var b = 0; b < cartBtns.length; b++) {
            var cid = cartBtns[b].getAttribute('data-cart-add');
            var inCart = false;
            for (var k = 0; k < totals.items.length; k++) {
                if (totals.items[k].product.id === cid) { inCart = true; break; }
            }
            cartBtns[b].classList.toggle('in-cart', inCart);
            cartBtns[b].innerHTML = inCart
                ? '<i class="fas fa-check" aria-hidden="true"></i>'
                : '<i class="fas fa-cart-plus" aria-hidden="true"></i>';
        }

        if (totals.qualityQty > 0) {
            v5GiftTracker.hidden = false;
            v5GiftTracker.classList.toggle('unlocked', totals.v5Unlocked);
            v5GiftFill.style.width = totals.v5Unlocked ? '100%' : '50%';
            v5GiftLabel.textContent = totals.v5Unlocked
                ? 'V5 Quality Method unlocked FREE with your order!'
                : 'Add 1 more quality method to unlock V5 FREE!';
        } else {
            v5GiftTracker.hidden = true;
        }

        cartItemsList.innerHTML = '';
        if (!totals.items.length) {
            cartCheckoutBox.hidden = true;
            cartItemsList.innerHTML =
                '<div class="drawer-empty">' +
                '<i class="fas fa-shopping-bag"></i>' +
                '<p>Your cart is empty. Add products to bundle them in one ticket — buy 2+ quality methods to get V5 free!</p>' +
                '</div>';
            return;
        }

        cartCheckoutBox.hidden = false;

        if (cartExtraWrap) {
            var showExtra = totals.needsWebsiteInfo || totals.needsAccount;
            cartExtraWrap.hidden = !showExtra;
            if (showExtra && cartExtraLabel) {
                cartExtraLabel.textContent = totals.needsWebsiteInfo && totals.needsAccount
                    ? 'Website Brand / Target Account (optional)'
                    : (totals.needsWebsiteInfo ? 'Website Brand / Style Note (optional)' : 'Target Account Email / Discord Server (optional)');
            }
        }

        for (var i = 0; i < totals.items.length; i++) {
            (function(entry) {
                var row = document.createElement('div');
                row.className = 'cart-item-row';
                row.innerHTML =
                    '<div class="cart-item-info"><strong></strong><span></span></div>' +
                    '<div class="cart-qty-controls">' +
                    '<button type="button" class="qty-btn dec" aria-label="Decrease quantity">&minus;</button>' +
                    '<span class="qty-val"></span>' +
                    '<button type="button" class="qty-btn inc" aria-label="Increase quantity">+</button>' +
                    '<button type="button" class="qty-btn del" aria-label="Remove item"><i class="fas fa-trash"></i></button>' +
                    '</div>';
                row.querySelector('.cart-item-info strong').textContent = entry.eff.title;
                row.querySelector('.cart-item-info span').textContent = entry.eff.price;
                row.querySelector('.qty-val').textContent = String(entry.qty);

                row.querySelector('.dec').addEventListener('click', function() { updateCartQty(entry.product.id, -1); });
                row.querySelector('.inc').addEventListener('click', function() { updateCartQty(entry.product.id, 1); });
                row.querySelector('.del').addEventListener('click', function() { removeFromCart(entry.product.id); });
                cartItemsList.appendChild(row);
            })(totals.items[i]);
        }

        if (cartCoupon && (totals.origUsd !== totals.totalUsd || totals.origDt !== totals.totalDt)) {
            cartOrigRow.hidden = false;
            cartOrigText.textContent = formatDualTotal(totals.origUsd, totals.origDt);
        } else {
            cartOrigRow.hidden = true;
        }
        cartSubtotalText.textContent = formatDualTotal(totals.totalUsd, totals.totalDt);
        cartGiftRow.hidden = !totals.v5Unlocked;

        if (!cartPaySelect.options.length) populatePaymentSelect(cartPaySelect);
        renderCartPayAndTicket(totals);
    }

    function updateCartQty(productId, delta) {
        for (var i = 0; i < cart.length; i++) {
            if (cart[i].id === productId) {
                cart[i].qty = (parseInt(cart[i].qty, 10) || 1) + delta;
                if (cart[i].qty <= 0) cart.splice(i, 1);
                break;
            }
        }
        persistCart();
        renderCartDrawer();
    }

    function removeFromCart(productId) {
        for (var i = cart.length - 1; i >= 0; i--) {
            if (cart[i].id === productId) cart.splice(i, 1);
        }
        persistCart();
        renderCartDrawer();
    }

    window.JBAddToCart = function(productId, qtyToAdd) {
        var prod = window.JBStore.findById(productId);
        if (!prod || prod.outOfStock) return;
        var addN = Math.max(1, parseInt(qtyToAdd, 10) || 1);
        var existing = null;
        for (var i = 0; i < cart.length; i++) {
            if (cart[i].id === productId) { existing = cart[i]; break; }
        }
        if (existing) existing.qty = (parseInt(existing.qty, 10) || 1) + addN;
        else cart.push({ id: productId, qty: addN });
        persistCart();
        renderCartDrawer();
        window.JBToast('Added "' + prod.title + '" to cart');
    };

    function openCartDrawer() {
        populatePaymentSelect(cartPaySelect);
        renderCartDrawer();
        cartDrawerBackdrop.classList.add('active');
        cartDrawerBackdrop.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    }

    function closeCartDrawer() {
        cartDrawerBackdrop.classList.remove('active');
        cartDrawerBackdrop.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    }

    cartToggleBtn.addEventListener('click', openCartDrawer);
    if (mobileCartBtn) {
        mobileCartBtn.addEventListener('click', function() {
            setMobileMenu(false);
            openCartDrawer();
        });
    }
    cartDrawerClose.addEventListener('click', closeCartDrawer);
    cartDrawerBackdrop.addEventListener('click', function(ev) {
        if (ev.target === cartDrawerBackdrop) closeCartDrawer();
    });
    cartPaySelect.addEventListener('change', function() { renderCartPayAndTicket(getCartTotals()); });
    if (cartExtraInput) {
        cartExtraInput.addEventListener('input', function() { renderCartPayAndTicket(getCartTotals()); });
    }

    if (cartCouponApply) {
        cartCouponApply.addEventListener('click', function() {
            var raw = (cartCouponInput.value || '').trim();
            if (!raw) {
                cartCoupon = null;
                cartCouponStatus.hidden = true;
                renderCartDrawer();
                return;
            }
            var found = window.JBStore.validateCoupon(raw);
            cartCouponStatus.hidden = false;
            if (!found) {
                cartCoupon = null;
                cartCouponStatus.className = 'coupon-status err';
                cartCouponStatus.textContent = 'Invalid or expired promo code.';
                renderCartDrawer();
                return;
            }
            cartCoupon = found;
            cartCouponStatus.className = 'coupon-status ok';
            cartCouponStatus.textContent = 'Applied ' + found.code + ' (-' + found.percent + '% OFF)!';
            renderCartDrawer();
            window.JBToast('Promo ' + found.code + ' applied (-' + found.percent + '%)!');
        });
    }

    cartClearBtn.addEventListener('click', function() {
        cart = [];
        cartCoupon = null;
        if (cartCouponInput) cartCouponInput.value = '';
        if (cartCouponStatus) cartCouponStatus.hidden = true;
        persistCart();
        renderCartDrawer();
        window.JBToast('Cart cleared');
    });

    cartCopyAndOpen.addEventListener('click', function() {
        var totals = getCartTotals();
        if (!totals.items.length) return;
        var msg = cartTicketMsg.value;
        copyTextSafe(msg);
        var summary = totals.items.map(function(x) { return x.qty + 'x ' + x.eff.title; }).join(', ') +
            (totals.v5Unlocked ? ' + V5 Gift' : '');
        var payOpt = cartPaySelect.options[cartPaySelect.selectedIndex];
        window.JBAuth.addOrder({
            summary: summary,
            total: cartSubtotalText.textContent,
            payment: payOpt ? payOpt.textContent.split('—')[0].trim() : 'Discord',
            ticket: msg
        });
        cartCopyBtnText.textContent = 'Copied! Opening Discord...';
        window.JBToast('Order ticket copied & saved!');
        setTimeout(function() {
            window.open(window.JBStore.getBuyUrl(), '_blank', 'noopener,noreferrer');
            cartCopyBtnText.textContent = 'Copy Order & Open Discord';
            closeCartDrawer();
        }, 420);
    });

    // ══════════════════════════════════════════════════════════
    // SMART QUICK ORDER & TICKET BUILDER MODAL
    // ══════════════════════════════════════════════════════════
    var orderModal = document.getElementById('orderModal');
    var orderModalClose = document.getElementById('orderModalClose');
    var orderProdName = document.getElementById('orderProdName');
    var orderProdCat = document.getElementById('orderProdCat');
    var orderProdPrice = document.getElementById('orderProdPrice');
    var orderAccountRow = document.getElementById('orderAccountRow');
    var orderAccountText = document.getElementById('orderAccountText');
    var orderExtraWrap = document.getElementById('orderExtraWrap');
    var orderExtraLabel = document.getElementById('orderExtraLabel');
    var orderExtraInput = document.getElementById('orderExtraInput');
    var orderCouponWrap = document.getElementById('orderCouponWrap');
    var orderCouponInput = document.getElementById('orderCouponInput');
    var orderCouponApply = document.getElementById('orderCouponApply');
    var orderCouponStatus = document.getElementById('orderCouponStatus');
    var orderPaySelect = document.getElementById('orderPaySelect');
    var orderPayInfo = document.getElementById('orderPayInfo');
    var orderTicketMsg = document.getElementById('orderTicketMsg');
    var orderCopyAndOpen = document.getElementById('orderCopyAndOpen');
    var orderCopyBtnText = document.getElementById('orderCopyBtnText');
    var orderMoveToCart = document.getElementById('orderMoveToCart');
    var currentOrderItem = null;
    var orderCoupon = null;

    function extractDtAmount(priceStr) {
        var raw = String(priceStr || '');
        var m = raw.match(/(\d+(?:\.\d+)?)\s*DT/i);
        return m ? parseFloat(m[1]) : 0;
    }

    function refreshOrderModalDetails() {
        if (!currentOrderItem) return;
        var user = window.JBAuth ? window.JBAuth.getUser() : null;
        if (user) {
            orderAccountRow.hidden = false;
            orderAccountText.textContent = user.name + (user.handle ? ' (' + user.handle + ')' : '');
        } else {
            orderAccountRow.hidden = true;
        }

        var displayPrice = currentOrderItem.price;
        if (!currentOrderItem.isGift && orderCoupon && orderCoupon.percent > 0) {
            displayPrice = window.JBStore.applyDiscountToPrice(currentOrderItem.price, orderCoupon.percent);
        }
        orderProdPrice.textContent = displayPrice;

        var payments = window.JBStore.loadPayments();
        var selectedId = orderPaySelect.value;
        var chosen = null;
        for (var i = 0; i < payments.length; i++) {
            if (payments[i].id === selectedId) { chosen = payments[i]; break; }
        }
        if (!chosen && payments.length) chosen = payments[0];

        orderPayInfo.innerHTML = '';
        var feeNoteText = '';
        if (chosen) {
            var detailLine = document.createElement('div');
            detailLine.className = 'order-pay-detail-line';
            detailLine.innerHTML = '<span>Send to / Details:</span> <strong></strong>';
            detailLine.querySelector('strong').textContent = chosen.detail || chosen.title;
            orderPayInfo.appendChild(detailLine);

            var dtVal = extractDtAmount(displayPrice);
            if (chosen.fee && /25%/.test(chosen.fee) && dtVal > 0) {
                var feeFormatted = formatNum(dtVal * 1.25) + ' DT';
                var feeBox = document.createElement('div');
                feeBox.className = 'order-pay-fee-alert';
                feeBox.textContent = '+25% recharge fee applies: Buy a recharge card of ' + feeFormatted;
                orderPayInfo.appendChild(feeBox);
                feeNoteText = ' (Recharge card +25% fee: ' + feeFormatted + ')';
            }
        }

        var payLabel = chosen ? chosen.title : 'Discord Ticket';
        var couponLine = (!currentOrderItem.isGift && orderCoupon) ? ('\n• Promo Code: ' + orderCoupon.code + ' (-' + orderCoupon.percent + '%)') : '';
        var extraVal = orderExtraInput ? orderExtraInput.value.trim() : '';
        var extraLine = extraVal ? ('\n• ' + (currentOrderItem.categoryId === 'website' ? 'Project Info' : 'Target Account / Server') + ': ' + extraVal) : '';

        orderTicketMsg.value =
            'Hello JOYBOY! I would like to order:\n' +
            '• Product: ' + currentOrderItem.title + ' (' + currentOrderItem.category + ')\n' +
            '• Price: ' + displayPrice + feeNoteText +
            couponLine + '\n' +
            '• Payment Method: ' + payLabel +
            extraLine +
            formatCustomerTicketLine();
    }

    window.JBOpenOrderModal = function(item) {
        currentOrderItem = item;
        orderCoupon = null;
        if (orderCouponInput) orderCouponInput.value = '';
        if (orderCouponStatus) orderCouponStatus.hidden = true;
        if (orderCouponWrap) orderCouponWrap.hidden = !!item.isGift;

        orderProdName.textContent = item.title;
        orderProdCat.textContent = item.category;
        orderProdPrice.textContent = item.price;
        orderMoveToCart.hidden = !!item.isGift;

        var needsExtra = item.categoryId === 'website' || item.categoryId === 'ai' || item.categoryId === 'discord';
        if (orderExtraWrap) {
            orderExtraWrap.hidden = !needsExtra;
            if (needsExtra) {
                var u = window.JBAuth ? window.JBAuth.getUser() : null;
                if (item.categoryId === 'website') {
                    orderExtraLabel.textContent = 'Website Name / Style Note (optional)';
                    orderExtraInput.placeholder = 'e.g. Brand name, colors, features...';
                    orderExtraInput.value = '';
                } else {
                    orderExtraLabel.textContent = 'Target Account Email / Discord (optional)';
                    orderExtraInput.placeholder = 'email@gmail.com or @discord';
                    orderExtraInput.value = u ? (item.categoryId === 'discord' ? (u.handle || '') : (u.email || '')) : '';
                }
            }
        }

        populatePaymentSelect(orderPaySelect);
        refreshOrderModalDetails();
        orderModal.classList.add('active');
        orderModal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    };

    function closeOrderModal() {
        orderModal.classList.remove('active');
        orderModal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    }

    orderPaySelect.addEventListener('change', refreshOrderModalDetails);
    if (orderExtraInput) orderExtraInput.addEventListener('input', refreshOrderModalDetails);
    if (orderCouponApply) {
        orderCouponApply.addEventListener('click', function() {
            var raw = (orderCouponInput.value || '').trim();
            if (!raw) {
                orderCoupon = null;
                orderCouponStatus.hidden = true;
                refreshOrderModalDetails();
                return;
            }
            var found = window.JBStore.validateCoupon(raw);
            orderCouponStatus.hidden = false;
            if (!found) {
                orderCoupon = null;
                orderCouponStatus.className = 'coupon-status err';
                orderCouponStatus.textContent = 'Invalid promo code.';
                refreshOrderModalDetails();
                return;
            }
            orderCoupon = found;
            orderCouponStatus.className = 'coupon-status ok';
            orderCouponStatus.textContent = 'Applied ' + found.code + ' (-' + found.percent + '% OFF)!';
            refreshOrderModalDetails();
            window.JBToast('Promo ' + found.code + ' applied!');
        });
    }

    orderModalClose.addEventListener('click', closeOrderModal);
    orderModal.addEventListener('click', function(e) {
        if (e.target === orderModal) closeOrderModal();
    });

    orderMoveToCart.addEventListener('click', function() {
        if (!currentOrderItem || !currentOrderItem.id) return;
        window.JBAddToCart(currentOrderItem.id, 1);
        closeOrderModal();
        openCartDrawer();
    });

    orderCopyAndOpen.addEventListener('click', function() {
        var msg = orderTicketMsg.value;
        copyTextSafe(msg);
        if (currentOrderItem && window.JBAuth) {
            var payOpt = orderPaySelect.options[orderPaySelect.selectedIndex];
            window.JBAuth.addOrder({
                summary: '1x ' + currentOrderItem.title,
                total: orderProdPrice.textContent,
                payment: payOpt ? payOpt.textContent.split('—')[0].trim() : 'Discord',
                ticket: msg
            });
        }
        orderCopyBtnText.textContent = 'Copied! Opening Discord...';
        window.JBToast('Order copied! Paste it in your Discord ticket.');
        setTimeout(function() {
            window.open(window.JBStore.getBuyUrl(), '_blank', 'noopener,noreferrer');
            orderCopyBtnText.textContent = 'Copy Order & Open Discord';
            closeOrderModal();
        }, 420);
    });

    // ── Global Keyboard Shortcuts (Escape & '/' Search) ──
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            if (mobileNav.classList.contains('open')) setMobileMenu(false);
            if (productModal.classList.contains('active')) closeProductModal();
            if (reviewModal.classList.contains('active')) closeReviewModal();
            if (orderModal.classList.contains('active')) closeOrderModal();
            if (authModal.classList.contains('active')) closeAuthModal();
            if (cartDrawerBackdrop.classList.contains('active')) closeCartDrawer();
            if (accountDrawerBackdrop.classList.contains('active')) closeAccountDrawer();
            return;
        }
        if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
            var tag = (document.activeElement && document.activeElement.tagName) || '';
            if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
                e.preventDefault();
                jumpToSearch();
            }
        }
    });

    // ── Initial UI Sync + OAuth Callback + Deep Links ──
    renderAuthHeader(window.JBAuth.getUser());
    updateCategoryCounts();
    renderCartDrawer();

    window.JBAuth.handleOAuthCallback().then(function(res) {
        if (!res || !res.handled) return;
        if (res.ok && res.user) {
            window.JBToast('Signed in via ' + (res.user.provider === 'discord' ? 'Discord' : 'Google') + ' as ' + res.user.name + '!');
        } else if (res.error) {
            window.JBToast(res.error, true);
        }
    });

    // Deep links: ?product=<id> or ?cat=<category>
    try {
        var qs = new URLSearchParams(window.location.search);
        var deepProd = qs.get('product');
        var deepCat = qs.get('cat');
        if (deepProd && window.JBStore.findById(deepProd)) {
            setTimeout(function() { window.JBOpenProductModal(deepProd); }, 350);
        } else if (deepCat) {
            setTimeout(function() { window.JBSelectCategory(deepCat); }, 350);
        }
    } catch (e) {}
})();
