(function() {
    'use strict';

    // ── Content ──
    // Applied before anything is bound below, so the counters, the card
    // tilt effect and the reveal observer all see the final markup.
    window.JBPortfolio.mount(document);

    // ── Scroll Reveal ──
    var reveals = document.querySelectorAll('.reveal');
    function checkReveal() {
        for (var i = 0; i < reveals.length; i++) {
            var top = reveals[i].getBoundingClientRect().top;
            if (top < window.innerHeight - 60) {
                reveals[i].classList.add('active');
            }
        }
    }
    window.addEventListener('scroll', checkReveal, { passive: true });

    // ── Counter Animation ──
    var statsObserved = false;
    var statsObserver = null;

    function animateCounters() {
        var counters = document.querySelectorAll('.stat-number');
        for (var i = 0; i < counters.length; i++) {
            var target = parseInt(counters[i].getAttribute('data-target'), 10) || 0;
            var increment = target / 60;
            var el = counters[i];
            (function(el, target, increment) {
                var current = 0;
                function step() {
                    current += increment;
                    if (current >= target) {
                        el.textContent = target.toLocaleString() + '+';
                    } else {
                        el.textContent = Math.floor(current).toLocaleString() + '+';
                        requestAnimationFrame(step);
                    }
                }
                step();
            })(el, target, increment);
        }
    }

    function observeStats() {
        if (statsObserved || statsObserver) return;
        var statsSection = document.querySelector('.stats');
        if (!statsSection) return;
        if ('IntersectionObserver' in window) {
            statsObserver = new IntersectionObserver(function(entries) {
                if (entries[0].isIntersecting && !statsObserved) {
                    statsObserved = true;
                    animateCounters();
                    statsObserver.disconnect();
                }
            }, { threshold: 0.5 });
            statsObserver.observe(statsSection);
        } else {
            statsObserved = true;
            animateCounters();
        }
    }

    // ── Loading Screen ──
    var loader = document.getElementById('loader');
    var loaderPercent = document.getElementById('loader-percent');
    var loaderFill = document.getElementById('loader-fill');
    var mainContent = document.getElementById('main');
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
            if (mainContent) mainContent.classList.add('visible');
            checkReveal();
            observeStats();
        }, 350);
    }

    loadTick = setInterval(function() {
        loadProgress = Math.min(100, loadProgress + Math.floor(Math.random() * 5) + 3);
        if (loaderPercent) loaderPercent.textContent = loadProgress + '%';
        if (loaderFill) loaderFill.style.width = loadProgress + '%';
        if (loadProgress >= 100) finishLoading();
    }, 35);

    window.addEventListener('load', function() {
        setTimeout(finishLoading, 1200);
    });
    // Hard safety net: a slow or broken asset must never lock the page behind the loader
    setTimeout(finishLoading, 6000);

    // ── Particle System ──
    var canvas = document.getElementById('particles');
    var ctx = canvas.getContext('2d');
    var particles = [];
    var mouse = { x: null, y: null };
    var isAnimating = true;

    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    window.addEventListener('mousemove', function(e) {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
    }, { passive: true });

    function Particle() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 2 + 0.5;
        this.speedX = (Math.random() - 0.5) * 0.8;
        this.speedY = (Math.random() - 0.5) * 0.8;
        this.opacity = Math.random() * 0.5 + 0.2;
    }

    Particle.prototype.update = function() {
        this.x += this.speedX;
        this.y += this.speedY;
        if (this.x > canvas.width) this.x = 0;
        if (this.x < 0) this.x = canvas.width;
        if (this.y > canvas.height) this.y = 0;
        if (this.y < 0) this.y = canvas.height;

        if (mouse.x !== null) {
            var dx = mouse.x - this.x;
            var dy = mouse.y - this.y;
            var dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 120) {
                this.x -= dx * 0.02;
                this.y -= dy * 0.02;
            }
        }
    };

    Particle.prototype.draw = function() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 40, 40, ' + this.opacity + ')';
        ctx.fill();
    };

    var particleCount = Math.min(80, Math.floor(window.innerWidth / 15));
    for (var i = 0; i < particleCount; i++) {
        particles.push(new Particle());
    }

    function connectParticles() {
        for (var a = 0; a < particles.length; a++) {
            for (var b = a + 1; b < particles.length; b++) {
                var dx = particles[a].x - particles[b].x;
                var dy = particles[a].y - particles[b].y;
                var dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 150) {
                    ctx.beginPath();
                    ctx.strokeStyle = 'rgba(255, 0, 0, ' + (0.15 * (1 - dist / 150)) + ')';
                    ctx.lineWidth = 0.5;
                    ctx.moveTo(particles[a].x, particles[a].y);
                    ctx.lineTo(particles[b].x, particles[b].y);
                    ctx.stroke();
                }
            }
        }
    }

    function animate() {
        if (!isAnimating) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (var i = 0; i < particles.length; i++) {
            particles[i].update();
            particles[i].draw();
        }
        connectParticles();
        requestAnimationFrame(animate);
    }
    animate();

    // Pause animation when page is hidden to save performance
    document.addEventListener('visibilitychange', function() {
        isAnimating = !document.hidden;
        if (isAnimating) animate();
    });

    // ── Tilt Effect on Cards ──
    var cards = document.querySelectorAll('.card');
    for (var i = 0; i < cards.length; i++) {
        (function(card) {
            card.addEventListener('mousemove', function(e) {
                var rect = card.getBoundingClientRect();
                var x = e.clientX - rect.left;
                var y = e.clientY - rect.top;
                var centerX = rect.width / 2;
                var centerY = rect.height / 2;
                var rotateX = (y - centerY) / 15;
                var rotateY = (centerX - x) / 15;
                card.style.transition = 'transform 0.1s ease-out, box-shadow 0.4s ease';
                card.style.transform = 'perspective(1000px) rotateX(' + rotateX + 'deg) rotateY(' + rotateY + 'deg) translateY(-5px)';
            }, { passive: true });
            card.addEventListener('mouseleave', function() {
                card.style.transition = 'transform 0.4s ease, box-shadow 0.4s ease';
                card.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) translateY(0)';
            });
        })(cards[i]);
    }

    // ── Image Fade-in on Load ──
    var allImages = document.querySelectorAll('.banner img, .logo img');
    for (var i = 0; i < allImages.length; i++) {
        (function(img) {
            function markLoaded() {
                img.classList.add('loaded');
            }
            if (img.complete && img.naturalWidth > 0) {
                markLoaded();
            } else {
                img.addEventListener('load', markLoaded);
                img.addEventListener('error', markLoaded);
            }
        })(allImages[i]);
    }

    // ── Background Music ──
    var bgMusic = document.getElementById('bgMusic');
    var musicToggle = document.getElementById('musicToggle');
    var musicMuted = false;
    var musicUnlockArmed = false;

    try {
        musicMuted = window.localStorage.getItem('joyboyMusicMuted') === '1';
    } catch (err) {
        musicMuted = false;
    }

    function setMusicState(playing) {
        if (!musicToggle) return;
        musicToggle.classList.toggle('playing', playing);
        musicToggle.setAttribute('aria-pressed', playing ? 'true' : 'false');
        musicToggle.setAttribute('aria-label', playing ? 'Pause background music' : 'Play background music');
    }

    function saveMusicState() {
        try {
            window.localStorage.setItem('joyboyMusicMuted', musicMuted ? '1' : '0');
        } catch (err) {
            /* private mode - state simply is not remembered */
        }
    }

    function armMusicUnlock() {
        if (musicUnlockArmed) return;
        musicUnlockArmed = true;

        function unlock() {
            document.removeEventListener('pointerdown', unlock);
            document.removeEventListener('keydown', unlock);
            document.removeEventListener('touchstart', unlock);
            musicUnlockArmed = false;
            playMusic();
        }

        document.addEventListener('pointerdown', unlock);
        document.addEventListener('keydown', unlock);
        document.addEventListener('touchstart', unlock);
    }

    function playMusic() {
        if (!bgMusic || musicMuted) return;
        var attempt = bgMusic.play();
        if (attempt && typeof attempt.catch === 'function') {
            attempt.catch(function() {
                // Browser blocked autoplay: start on the first user gesture instead.
                setMusicState(false);
                armMusicUnlock();
            });
        }
    }

    function initMusic() {
        if (!bgMusic) return;
        if (bgMusic.readyState === 0) {
            bgMusic.preload = 'metadata';
            bgMusic.load();
        }
        if (!musicMuted) {
            playMusic();
        }
    }

    if (bgMusic && musicToggle) {
        bgMusic.volume = 0.55;

        function markMusicReady() {
            musicToggle.classList.add('is-ready');
        }

        // Only show the control once a real audio file is available.
        bgMusic.addEventListener('loadedmetadata', markMusicReady);
        bgMusic.addEventListener('canplay', markMusicReady);
        bgMusic.addEventListener('error', function() {
            musicToggle.classList.remove('is-ready');
        });
        bgMusic.addEventListener('play', function() { setMusicState(true); });
        bgMusic.addEventListener('pause', function() { setMusicState(false); });

        musicToggle.addEventListener('click', function() {
            if (bgMusic.paused) {
                musicMuted = false;
                playMusic();
            } else {
                musicMuted = true;
                bgMusic.pause();
            }
            saveMusicState();
        });

        // Start after the page load so the 700 KB track never competes with
        // the banner for bandwidth during the first paint.
        if (document.readyState === 'complete') {
            initMusic();
        } else {
            window.addEventListener('load', initMusic);
        }
    }

})();
