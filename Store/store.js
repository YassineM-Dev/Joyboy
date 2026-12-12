(function() {
    'use strict';

    // Safe clipboard copy (works on HTTPS, localhost, and file://)
    function copyTextSafe(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            return navigator.clipboard.writeText(text).catch(function() {
                fallbackCopy(text);
            });
        }
        fallbackCopy(text);
        return Promise.resolve();
    }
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

    // ── Apply Configurable Discord Invite & Announcement ──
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
        }, 220);
    }

    loadTick = setInterval(function() {
        loadProgress = Math.min(100, loadProgress + Math.floor(Math.random() * 8) + 6);
        if (loaderPercent) loaderPercent.textContent = loadProgress + '%';
        if (loaderFill) loaderFill.style.width = loadProgress + '%';
        if (loadProgress >= 100) finishLoading();
    }, 28);

    window.addEventListener('load', function() {
        setTimeout(finishLoading, 380);
    });
    setTimeout(finishLoading, 3500);

    // ── Catalogue Mount ──
    var allProducts = window.JBStore.mount(document);
    var visibleCount = 0;
    for (var vc = 0; vc < allProducts.length; vc++) {
        if (!allProducts[vc].hidden) visibleCount++;
    }
    var heroProdCount = document.getElementById('heroProductCount');
    if (heroProdCount && visibleCount > 0) {
        heroProdCount.textContent = visibleCount + '+ Products';
    }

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

    var count = Math.min(55, Math.floor(window.innerWidth / 22));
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
    var revealEls = document.querySelectorAll('.reveal');
    function activateReveals(root) {
        var targets = (root || document).querySelectorAll('.reveal');
        for (var r = 0; r < targets.length; r++) {
            targets[r].classList.add('active');
        }
    }
    var revealObserver = null;
    if ('IntersectionObserver' in window) {
        revealObserver = new IntersectionObserver(function(entries) {
            for (var e = 0; e < entries.length; e++) {
                if (entries[e].isIntersecting) {
                    entries[e].target.classList.add('active');
                    revealObserver.unobserve(entries[e].target);
                }
            }
        }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
        for (var rv = 0; rv < revealEls.length; rv++) {
            revealObserver.observe(revealEls[rv]);
        }
    } else {
        activateReveals(document);
    }

    // ── Header Scroll & Back to Top ──
    var header = document.getElementById('header');
    var backToTop = document.getElementById('backToTop');
    window.addEventListener('scroll', function() {
        header.classList.toggle('scrolled', window.scrollY > 80);
        backToTop.classList.toggle('visible', window.scrollY > 600);
    }, { passive: true });
    backToTop.addEventListener('click', function() {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // ── Mobile Menu ──
    var menuToggle = document.getElementById('menuToggle');
    var mobileNav = document.getElementById('mobileNav');
    function setMobileMenu(open) {
        menuToggle.classList.toggle('active', open);
        mobileNav.classList.toggle('open', open);
        menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        document.body.style.overflow = open ? 'hidden' : '';
    }
    menuToggle.addEventListener('click', function() {
        setMobileMenu(!mobileNav.classList.contains('open'));
    });
    var mobileLinks = mobileNav.querySelectorAll('a');
    for (var m = 0; m < mobileLinks.length; m++) {
        mobileLinks[m].addEventListener('click', function() { setMobileMenu(false); });
    }

    // ── Category Filter, Search, Favorites & Sort ──
    var filterBtns = document.querySelectorAll('.filter-btn');
    var qualitySections = document.querySelectorAll('.quality');
    var storeSearch = document.getElementById('storeSearch');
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

    function applyFiltersAndSort() {
        var query = storeSearch ? storeSearch.value.trim().toLowerCase() : '';
        var sortMode = storeSort ? storeSort.value : 'default';
        var favIds = window.JBAuth ? window.JBAuth.getWishlist() : [];

        if (searchClearBtn) searchClearBtn.hidden = !query;

        for (var j = 0; j < filterBtns.length; j++) {
            filterBtns[j].classList.toggle('active', filterBtns[j].getAttribute('data-filter') === currentFilter);
        }

        var totalVisible = 0;

        for (var k = 0; k < qualitySections.length; k++) {
            var section = qualitySections[k];
            var cat = section.getAttribute('data-category');
            var catMatch = (currentFilter === 'all' || currentFilter === 'favorites' || cat === currentFilter);
            if (!catMatch) {
                section.style.display = 'none';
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
            } else {
                section.style.display = '';
                section.style.animation = 'fadeUp 0.4s ease forwards';
                activateReveals(section);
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
                    storeEmptyDesc.textContent = 'Tap the heart icon on any product to save it here for later.';
                } else {
                    storeEmptyTitle.textContent = 'No matching products';
                    storeEmptyDesc.textContent = 'We could not find anything matching "' + storeSearch.value.trim() + '".';
                }
            }
        }
    }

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
    if (storeSearch) storeSearch.addEventListener('input', applyFiltersAndSort);
    if (searchClearBtn) {
        searchClearBtn.addEventListener('click', function() {
            storeSearch.value = '';
            storeSearch.focus();
            applyFiltersAndSort();
        });
    }
    if (storeSort) storeSort.addEventListener('change', applyFiltersAndSort);
    var resetInline = document.getElementById('resetFiltersInline');
    var resetEmpty = document.getElementById('resetFiltersBtn');
    if (resetInline) resetInline.addEventListener('click', resetAllFilters);
    if (resetEmpty) resetEmpty.addEventListener('click', resetAllFilters);

    // ── Currency Display Switcher (persisted) ──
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

    // Anchor links unhide filtered sections
    var anchorLinks = document.querySelectorAll('a[href="#diamonds"], a[href="#ai"], a[href="#discord"], a[href="#quality-methods"]');
    for (var al = 0; al < anchorLinks.length; al++) {
        anchorLinks[al].addEventListener('click', function() {
            var href = this.getAttribute('href');
            if (href === '#diamonds' || href === '#ai' || href === '#discord') {
                var targetSec = document.getElementById(href.slice(1));
                if (targetSec && targetSec.style.display === 'none') {
                    currentFilter = 'all';
                    applyFiltersAndSort();
                }
            }
        });
    }

    // ── Image Lightbox ──
    var lightboxKeyHandler = null;
    function closeLightbox(overlay) {
        overlay.classList.remove('active');
        document.body.style.overflow = '';
        if (lightboxKeyHandler) {
            document.removeEventListener('keydown', lightboxKeyHandler);
            lightboxKeyHandler = null;
        }
        setTimeout(function() {
            if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
        }, 260);
    }
    var previews = document.querySelectorAll('.preview');
    for (var pr = 0; pr < previews.length; pr++) {
        previews[pr].addEventListener('click', function() {
            var img = this.querySelector('img');
            if (!img) return;
            if (lightboxKeyHandler) {
                document.removeEventListener('keydown', lightboxKeyHandler);
                lightboxKeyHandler = null;
            }
            var overlay = document.createElement('div');
            overlay.className = 'lightbox';
            var inner = document.createElement('div');
            inner.className = 'lightbox-inner';
            var fullImg = document.createElement('img');
            fullImg.src = img.src;
            fullImg.alt = img.alt || '';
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
            document.body.style.overflow = 'hidden';
            setTimeout(function() { overlay.classList.add('active'); }, 10);
            overlay.addEventListener('click', function() { closeLightbox(overlay); });
            lightboxKeyHandler = function(ev) { if (ev.key === 'Escape') closeLightbox(overlay); };
            document.addEventListener('keydown', lightboxKeyHandler);
        });
    }

    // ── Recharge Card Fee Calculator (+25%) ──
    var feeAmount = document.getElementById('feeAmount');
    var feeResult = document.getElementById('feeResult');
    function formatNum(n) {
        var r = Math.round(n * 100) / 100;
        return r % 1 === 0 ? r.toFixed(0) : r.toFixed(2);
    }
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
    // CUSTOMER AUTH (GOOGLE & DISCORD) + ACCOUNT DRAWER
    // ══════════════════════════════════════════════════════════
    var authHeaderBtn = document.getElementById('authHeaderBtn');
    var mobileAuthBtn = document.getElementById('mobileAuthBtn');
    var mobileAuthLabel = document.getElementById('mobileAuthLabel');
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
        window.JBToast('Discord username saved for your tickets!');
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

        /* Orders */
        var orders = window.JBAuth.getOrders();
        acctOrdersCount.textContent = String(orders.length);
        acctTabOrders.innerHTML = '';
        if (!orders.length) {
            acctTabOrders.innerHTML = '<div class="drawer-empty"><i class="fas fa-receipt"></i><p>No orders yet. Copy a ticket from any product or cart to see it here.</p></div>';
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

        /* Favorites */
        var favIds = window.JBAuth.getWishlist();
        acctFavsCount.textContent = String(favIds.length);
        acctTabFavorites.innerHTML = '';
        var validFavs = [];
        for (var fi = 0; fi < favIds.length; fi++) {
            var found = window.JBStore.findById(favIds[fi]);
            if (found && !found.hidden) validFavs.push(found);
        }
        if (!validFavs.length) {
            acctTabFavorites.innerHTML = '<div class="drawer-empty"><i class="far fa-heart"></i><p>No saved items yet. Tap the heart icon on any product to bookmark it.</p></div>';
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
                    if (eff.isGift) {
                        addBtn.hidden = true;
                    } else {
                        addBtn.addEventListener('click', function() {
                            window.JBAddToCart(prod.id);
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

            if (mobileAuthLabel) mobileAuthLabel.textContent = user.name + ' (Profile)';
        } else {
            authHeaderBtn.className = 'auth-header-btn';
            authHeaderBtn.setAttribute('aria-label', 'Sign in with Google or Discord');
            authHeaderBtn.innerHTML = '<i class="fas fa-user-circle" aria-hidden="true"></i><span>Sign In</span>';
            if (mobileAuthLabel) mobileAuthLabel.textContent = 'Sign In (Google / Discord)';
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
    // MULTI-ITEM SHOPPING CART + AUTOMATIC V5 GIFT TRACKER
    // ══════════════════════════════════════════════════════════
    var cart = window.JBAuth ? window.JBAuth.getCart() : [];
    var cartToggleBtn = document.getElementById('cartToggleBtn');
    var mobileCartBtn = document.getElementById('mobileCartBtn');
    var cartBadge = document.getElementById('cartBadge');
    var mobileCartCount = document.getElementById('mobileCartCount');
    var cartDrawerBackdrop = document.getElementById('cartDrawerBackdrop');
    var cartDrawerClose = document.getElementById('cartDrawerClose');
    var cartItemsList = document.getElementById('cartItemsList');
    var cartCheckoutBox = document.getElementById('cartCheckoutBox');
    var cartSubtotalText = document.getElementById('cartSubtotalText');
    var cartGiftRow = document.getElementById('cartGiftRow');
    var v5GiftTracker = document.getElementById('v5GiftTracker');
    var v5GiftLabel = document.getElementById('v5GiftLabel');
    var v5GiftFill = document.getElementById('v5GiftFill');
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
        var totalUsd = 0;
        var totalDt = 0;
        var qualityQty = 0;
        var resolved = [];
        var safeCart = Array.isArray(cart) ? cart : [];

        for (var i = 0; i < safeCart.length; i++) {
            var p = window.JBStore.findById(safeCart[i].id);
            if (!p || p.hidden) continue;
            var eff = window.JBStore.getEffectiveProduct(p);
            var qty = Math.max(1, parseInt(safeCart[i].qty, 10) || 1);
            totalQty += qty;
            totalUsd += eff.usd * qty;
            totalDt += eff.dt * qty;
            if (p.category === 'premiere' || p.category === 'aftereffects') {
                qualityQty += qty;
            }
            resolved.push({ product: p, eff: eff, qty: qty });
        }

        return {
            items: resolved,
            totalQty: totalQty,
            totalUsd: Math.round(totalUsd * 100) / 100,
            totalDt: Math.round(totalDt * 100) / 100,
            qualityQty: qualityQty,
            v5Unlocked: qualityQty >= 2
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
                feeNote = ' (Recharge card with +25% fee: ' + cardAmt + ')';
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

        var totalStr = (totals.totalUsd > 0 ? formatNum(totals.totalUsd) + '$' : '') +
            (totals.totalUsd > 0 && totals.totalDt > 0 ? ' | ' : '') +
            (totals.totalDt > 0 ? formatNum(totals.totalDt) + ' DT' : '');

        cartTicketMsg.value =
            'Hello JOYBOY! I would like to place an order:\n' +
            itemLines.join('\n') + '\n' +
            '• Total: ' + (totalStr || 'See items') + feeNote + '\n' +
            '• Payment Method: ' + (chosen ? chosen.title : 'Discord Ticket') +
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

        /* Update card add-to-cart visual state */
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

        /* V5 Gift Tracker */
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
                '<p>Your cart is empty. Add products to bundle them in one Discord ticket — buy 2+ quality methods to get V5 free!</p>' +
                '</div>';
            return;
        }

        cartCheckoutBox.hidden = false;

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

                row.querySelector('.dec').addEventListener('click', function() {
                    updateCartQty(entry.product.id, -1);
                });
                row.querySelector('.inc').addEventListener('click', function() {
                    updateCartQty(entry.product.id, 1);
                });
                row.querySelector('.del').addEventListener('click', function() {
                    removeFromCart(entry.product.id);
                });
                cartItemsList.appendChild(row);
            })(totals.items[i]);
        }

        var totalStr = (totals.totalUsd > 0 ? formatNum(totals.totalUsd) + '$' : '') +
            (totals.totalUsd > 0 && totals.totalDt > 0 ? ' | ' : '') +
            (totals.totalDt > 0 ? formatNum(totals.totalDt) + ' DT' : '');
        cartSubtotalText.textContent = totalStr || '—';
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

    window.JBAddToCart = function(productId) {
        var prod = window.JBStore.findById(productId);
        if (!prod) return;
        var existing = null;
        for (var i = 0; i < cart.length; i++) {
            if (cart[i].id === productId) { existing = cart[i]; break; }
        }
        if (existing) existing.qty = (parseInt(existing.qty, 10) || 1) + 1;
        else cart.push({ id: productId, qty: 1 });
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
    cartPaySelect.addEventListener('change', function() {
        renderCartPayAndTicket(getCartTotals());
    });
    cartClearBtn.addEventListener('click', function() {
        cart = [];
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
        window.JBToast('Order ticket copied & saved to history!');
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
    var orderPaySelect = document.getElementById('orderPaySelect');
    var orderPayInfo = document.getElementById('orderPayInfo');
    var orderTicketMsg = document.getElementById('orderTicketMsg');
    var orderCopyAndOpen = document.getElementById('orderCopyAndOpen');
    var orderCopyBtnText = document.getElementById('orderCopyBtnText');
    var orderMoveToCart = document.getElementById('orderMoveToCart');
    var currentOrderItem = null;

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

            var dtVal = extractDtAmount(currentOrderItem.price);
            if (chosen.fee && /25%/.test(chosen.fee) && dtVal > 0) {
                var feeFormatted = formatNum(dtVal * 1.25) + ' DT';
                var feeBox = document.createElement('div');
                feeBox.className = 'order-pay-fee-alert';
                feeBox.textContent = '+25% recharge fee applies: Buy a recharge card of ' + feeFormatted;
                orderPayInfo.appendChild(feeBox);
                feeNoteText = ' (Recharge card with +25% fee: ' + feeFormatted + ')';
            }
        }

        var payLabel = chosen ? chosen.title : 'Discord Ticket';
        orderTicketMsg.value =
            'Hello JOYBOY! I would like to order:\n' +
            '• Product: ' + currentOrderItem.title + ' (' + currentOrderItem.category + ')\n' +
            '• Price: ' + currentOrderItem.price + feeNoteText + '\n' +
            '• Payment Method: ' + payLabel +
            formatCustomerTicketLine();
    }

    window.JBOpenOrderModal = function(item) {
        currentOrderItem = item;
        orderProdName.textContent = item.title;
        orderProdCat.textContent = item.category;
        orderProdPrice.textContent = item.price;
        orderMoveToCart.hidden = !!item.isGift;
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
    orderModalClose.addEventListener('click', closeOrderModal);
    orderModal.addEventListener('click', function(e) {
        if (e.target === orderModal) closeOrderModal();
    });

    orderMoveToCart.addEventListener('click', function() {
        if (!currentOrderItem || !currentOrderItem.id) return;
        window.JBAddToCart(currentOrderItem.id);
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
                total: currentOrderItem.price,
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

    // Escape key closes whichever modal/drawer/menu is open
    document.addEventListener('keydown', function(e) {
        if (e.key !== 'Escape') return;
        if (mobileNav.classList.contains('open')) setMobileMenu(false);
        if (orderModal.classList.contains('active')) closeOrderModal();
        if (authModal.classList.contains('active')) closeAuthModal();
        if (cartDrawerBackdrop.classList.contains('active')) closeCartDrawer();
        if (accountDrawerBackdrop.classList.contains('active')) closeAccountDrawer();
    });

    // Initial UI sync (runs after every module, DOM ref & listener is ready)
    renderAuthHeader(window.JBAuth.getUser());
    updateCategoryCounts();
    renderCartDrawer();

    // Handle live Google / Discord OAuth redirect return
    window.JBAuth.handleOAuthCallback().then(function(res) {
        if (!res || !res.handled) return;
        if (res.ok && res.user) {
            window.JBToast('Signed in via ' + (res.user.provider === 'discord' ? 'Discord' : 'Google') + ' as ' + res.user.name + '!');
        } else if (res.error) {
            window.JBToast(res.error, true);
        }
    });
})();
