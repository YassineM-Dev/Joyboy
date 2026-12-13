/* ══════════════════════════════════════════════════════════════════
   JOYBOY STORE — DIRECT GOOGLE & DISCORD OAUTH 2.0
   Zero-backend browser OAuth for GitHub Pages & localhost.
   ══════════════════════════════════════════════════════════════════ */
window.JBAuth = (function () {
    'use strict';

    var USER_KEY = 'joyboy_user_v1';
    var STATE_KEY = 'joyboy_oauth_state_v1';
    var ORDERS_PREFIX = 'joyboy_orders_v1_';
    var WISHLIST_PREFIX = 'joyboy_wishlist_v1_';
    var CART_KEY = 'joyboy_cart_v1';
    var listeners = [];

    function getConfig() {
        var raw = window.JB_AUTH_CONFIG || {};
        return {
            googleClientId: String(raw.googleClientId || '').trim(),
            discordClientId: String(raw.discordClientId || '').trim(),
            discordInviteUrl: String(raw.discordInviteUrl || 'https://discord.gg/jHq6Ye6Qhj').trim(),
            storeAnnouncement: String(raw.storeAnnouncement || '').trim(),
            firebaseDbUrl: String(raw.firebaseDbUrl || '').trim().replace(/\/+$/, '')
        };
    }

    function isHttpOrigin() {
        return /^https?:$/i.test(window.location.protocol);
    }

    function getRedirectUri() {
        var path = window.location.pathname || '/';
        if (/\/index\.html$/i.test(path)) {
            return window.location.origin + path;
        }
        if (path.charAt(path.length - 1) === '/') {
            return window.location.origin + path + 'index.html';
        }
        return window.location.origin + path;
    }

    function isLiveProvider(provider) {
        var cfg = getConfig();
        if (!isHttpOrigin()) return false;
        if (provider === 'google') return !!cfg.googleClientId;
        if (provider === 'discord') return !!cfg.discordClientId;
        return false;
    }

    function randomState(provider) {
        var bytes = new Uint8Array(16);
        if (window.crypto && window.crypto.getRandomValues) {
            window.crypto.getRandomValues(bytes);
        } else {
            for (var i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
        }
        var hex = '';
        for (var j = 0; j < bytes.length; j++) hex += ('0' + bytes[j].toString(16)).slice(-2);
        return provider + ':' + hex;
    }

    function saveState(state) {
        try { window.sessionStorage.setItem(STATE_KEY, state); } catch (e) {}
    }

    function readAndClearState() {
        try {
            var val = window.sessionStorage.getItem(STATE_KEY) || '';
            window.sessionStorage.removeItem(STATE_KEY);
            return val;
        } catch (e) {
            return '';
        }
    }

    function getUser() {
        try {
            var raw = window.localStorage.getItem(USER_KEY);
            if (!raw) return null;
            var user = JSON.parse(raw);
            return (user && typeof user === 'object' && user.id && user.name) ? user : null;
        } catch (e) {
            return null;
        }
    }

    function syncAccountRecord(user) {
        if (!user || !user.id) return;
        var payload = {
            id: String(user.id).slice(0, 120),
            provider: user.provider === 'discord' ? 'discord' : 'google',
            name: String(user.name || '').slice(0, 120),
            handle: String(user.handle || '').slice(0, 120),
            email: String(user.email || '').slice(0, 160),
            avatar: String(user.avatar || '').slice(0, 2000),
            verified: !!user.verified,
            signedInAt: user.signedInAt || new Date().toISOString(),
            lastSeenAt: new Date().toISOString(),
            ordersCount: getOrders().length
        };

        var cfg = getConfig();
        if (cfg.firebaseDbUrl && /^https:\/\//i.test(cfg.firebaseDbUrl)) {
            var safeKey = payload.id.replace(/[.#$\[\]\/]/g, '_');
            try {
                fetch(cfg.firebaseDbUrl + '/accounts/' + encodeURIComponent(safeKey) + '.json', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload),
                    keepalive: true
                }).catch(function () {});
            } catch (e) {}
        }

        if (isHttpOrigin() && (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost')) {
            try {
                fetch('/api/public/account-sync', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload),
                    keepalive: true
                }).catch(function () {});
            } catch (e) {}
        }
    }

    function syncCurrentUser() {
        var existing = getUser();
        if (existing) syncAccountRecord(existing);
    }

    function saveUser(user) {
        try { window.localStorage.setItem(USER_KEY, JSON.stringify(user)); } catch (e) {}
        mergeGuestWishlist(user);
        syncAccountRecord(user);
        notify(user);
        return user;
    }

    function updateUserProfile(patch) {
        var current = getUser();
        if (!current) return null;
        return saveUser(Object.assign({}, current, patch || {}));
    }

    function signOut() {
        try { window.localStorage.removeItem(USER_KEY); } catch (e) {}
        notify(null);
    }

    function onChange(fn) {
        if (typeof fn === 'function') listeners.push(fn);
    }

    function notify(user) {
        for (var i = 0; i < listeners.length; i++) {
            try { listeners[i](user); } catch (e) {}
        }
    }

    function makeInitialAvatar(name, provider) {
        var initials = String(name || 'JB')
            .trim()
            .replace(/^@/, '')
            .split(/\s+/)
            .slice(0, 2)
            .map(function (p) { return p.charAt(0).toUpperCase(); })
            .join('') || 'JB';
        var bg1 = provider === 'discord' ? '#5865F2' : '#EA4335';
        var bg2 = provider === 'discord' ? '#4752C4' : '#B91C1C';
        var svg =
            '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">' +
            '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0%" stop-color="' + bg1 + '"/>' +
            '<stop offset="100%" stop-color="' + bg2 + '"/>' +
            '</linearGradient></defs>' +
            '<rect width="96" height="96" rx="48" fill="url(#g)"/>' +
            '<text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" ' +
            'fill="#fff" font-family="Poppins,Segoe UI,sans-serif" font-size="36" font-weight="700">' +
            initials.replace(/[<>&"]/g, '') +
            '</text></svg>';
        return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
    }

    function discordAvatarUrl(u) {
        if (u && u.avatar && u.id) {
            var ext = String(u.avatar).indexOf('a_') === 0 ? 'gif' : 'png';
            return 'https://cdn.discordapp.com/avatars/' + encodeURIComponent(u.id) + '/' + encodeURIComponent(u.avatar) + '.' + ext + '?size=128';
        }
        var idx = 0;
        try {
            if (u && u.id && typeof BigInt === 'function') {
                idx = Number((BigInt(u.id) >> BigInt(22)) % BigInt(6));
            }
        } catch (e) {
            idx = 0;
        }
        return 'https://cdn.discordapp.com/embed/avatars/' + idx + '.png';
    }

    /* ── Direct OAuth2 Redirects ────────────────────────────────── */

    function startGoogleOAuth() {
        var cfg = getConfig();
        if (!isLiveProvider('google')) return false;
        var state = randomState('google');
        saveState(state);
        var params = new URLSearchParams({
            client_id: cfg.googleClientId,
            redirect_uri: getRedirectUri(),
            response_type: 'token',
            scope: 'openid email profile',
            prompt: 'select_account',
            state: state
        });
        window.location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + params.toString();
        return true;
    }

    function startDiscordOAuth() {
        var cfg = getConfig();
        if (!isLiveProvider('discord')) return false;
        var state = randomState('discord');
        saveState(state);
        var params = new URLSearchParams({
            client_id: cfg.discordClientId,
            redirect_uri: getRedirectUri(),
            response_type: 'token',
            scope: 'identify email',
            state: state
        });
        window.location.href = 'https://discord.com/oauth2/authorize?' + params.toString();
        return true;
    }

    /* ── Quick Profile Fallback (before Client IDs are added) ───── */

    function signInQuick(provider, details) {
        var p = provider === 'discord' ? 'discord' : 'google';
        var rawName = String((details && details.name) || '').trim();
        var rawEmail = String((details && details.email) || '').trim();
        var rawHandle = String((details && details.handle) || '').trim();

        if (p === 'discord') {
            var cleanHandle = rawHandle || rawName;
            if (!cleanHandle) return { ok: false, error: 'Enter your Discord username.' };
            var handle = cleanHandle.charAt(0) === '@' ? cleanHandle : '@' + cleanHandle;
            var displayName = rawName || cleanHandle.replace(/^@/, '');
            return {
                ok: true,
                user: saveUser({
                    id: 'dc_' + cleanHandle.toLowerCase().replace(/[^a-z0-9_.-]/g, '') + '_' + Date.now().toString(36),
                    provider: 'discord',
                    name: displayName,
                    handle: handle,
                    email: rawEmail,
                    avatar: makeInitialAvatar(displayName, 'discord'),
                    verified: false,
                    signedInAt: new Date().toISOString()
                })
            };
        }

        if (!rawEmail || rawEmail.indexOf('@') === -1) {
            return { ok: false, error: 'Enter a valid Google email.' };
        }
        var gName = rawName || rawEmail.split('@')[0];
        var gHandle = rawHandle ? (rawHandle.charAt(0) === '@' ? rawHandle : '@' + rawHandle) : '';
        return {
            ok: true,
            user: saveUser({
                id: 'gg_' + rawEmail.toLowerCase().replace(/[^a-z0-9]/g, '_'),
                provider: 'google',
                name: gName,
                handle: gHandle,
                email: rawEmail,
                avatar: makeInitialAvatar(gName, 'google'),
                verified: false,
                signedInAt: new Date().toISOString()
            })
        };
    }

    /* ── OAuth Callback Handler ─────────────────────────────────── */

    function stripHash() {
        try {
            if (window.history && window.history.replaceState) {
                window.history.replaceState(null, document.title, window.location.pathname + window.location.search);
            } else {
                window.location.hash = '';
            }
        } catch (e) {}
    }

    function handleOAuthCallback() {
        var hash = window.location.hash || '';
        if (hash.indexOf('access_token=') === -1 && hash.indexOf('error=') === -1) {
            return Promise.resolve({ handled: false });
        }

        var params = new URLSearchParams(hash.replace(/^#/, ''));
        var oauthError = params.get('error');
        var accessToken = params.get('access_token');
        var returnedState = params.get('state') || '';

        stripHash();

        if (oauthError) {
            return Promise.resolve({
                handled: true,
                ok: false,
                error: params.get('error_description') || 'Sign-in cancelled.'
            });
        }
        if (!accessToken) return Promise.resolve({ handled: false });

        var expectedState = readAndClearState();
        if (expectedState && returnedState !== expectedState) {
            return Promise.resolve({ handled: true, ok: false, error: 'Security check failed. Try again.' });
        }

        var provider = returnedState.indexOf('discord:') === 0 ? 'discord' : 'google';

        if (provider === 'discord') {
            return fetch('https://discord.com/api/v10/users/@me', {
                headers: { Authorization: 'Bearer ' + accessToken }
            })
                .then(function (res) {
                    if (!res.ok) throw new Error('Discord login failed.');
                    return res.json();
                })
                .then(function (data) {
                    var displayName = data.global_name || data.username || 'Discord User';
                    var user = saveUser({
                        id: 'discord_' + String(data.id),
                        provider: 'discord',
                        name: displayName,
                        handle: data.username ? '@' + data.username : '',
                        email: data.email || '',
                        avatar: discordAvatarUrl(data),
                        verified: true,
                        signedInAt: new Date().toISOString()
                    });
                    return { handled: true, ok: true, user: user };
                })
                .catch(function (err) {
                    return { handled: true, ok: false, error: err && err.message ? err.message : 'Discord login failed.' };
                });
        }

        return fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: 'Bearer ' + accessToken }
        })
            .then(function (res) {
                if (!res.ok) throw new Error('Google login failed.');
                return res.json();
            })
            .then(function (data) {
                var displayName = data.name || (data.email ? data.email.split('@')[0] : 'Google User');
                var prev = getUser();
                var preservedHandle = (prev && prev.id === 'google_' + String(data.sub) && prev.handle) ? prev.handle : '';
                var user = saveUser({
                    id: 'google_' + String(data.sub),
                    provider: 'google',
                    name: displayName,
                    handle: preservedHandle,
                    email: data.email || '',
                    avatar: data.picture || makeInitialAvatar(displayName, 'google'),
                    verified: true,
                    signedInAt: new Date().toISOString()
                });
                return { handled: true, ok: true, user: user };
            })
            .catch(function (err) {
                return { handled: true, ok: false, error: err && err.message ? err.message : 'Google login failed.' };
            });
    }

    /* ── Wishlist, Cart & Orders ────────────────────────────────── */

    function ownerId(user) {
        var u = user || getUser();
        return u && u.id ? u.id : 'guest';
    }

    function readJson(key, fallback) {
        try {
            var raw = window.localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch (e) {
            return fallback;
        }
    }

    function writeJson(key, val) {
        try { window.localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
    }

    function mergeGuestWishlist(user) {
        if (!user || !user.id) return;
        var guestList = readJson(WISHLIST_PREFIX + 'guest', []);
        if (!Array.isArray(guestList) || !guestList.length) return;
        var userKey = WISHLIST_PREFIX + user.id;
        var merged = readJson(userKey, []);
        if (!Array.isArray(merged)) merged = [];
        for (var i = 0; i < guestList.length; i++) {
            if (merged.indexOf(guestList[i]) === -1) merged.push(guestList[i]);
        }
        writeJson(userKey, merged);
    }

    function getWishlist() {
        var list = readJson(WISHLIST_PREFIX + ownerId(), []);
        return Array.isArray(list) ? list : [];
    }

    function toggleWishlist(productId) {
        var list = getWishlist();
        var idx = list.indexOf(productId);
        var added = idx === -1;
        if (added) list.push(productId);
        else list.splice(idx, 1);
        writeJson(WISHLIST_PREFIX + ownerId(), list);
        return { added: added, list: list };
    }

    function getOrders() {
        var list = readJson(ORDERS_PREFIX + ownerId(), []);
        return Array.isArray(list) ? list : [];
    }

    function addOrder(order) {
        var list = getOrders();
        var entry = Object.assign({
            id: 'ORD-' + Date.now().toString(36).toUpperCase(),
            createdAt: new Date().toISOString()
        }, order || {});
        list.unshift(entry);
        if (list.length > 30) list = list.slice(0, 30);
        writeJson(ORDERS_PREFIX + ownerId(), list);
        var current = getUser();
        if (current) syncAccountRecord(current);
        return entry;
    }

    function getCart() {
        var list = readJson(CART_KEY, []);
        return Array.isArray(list) ? list : [];
    }

    function saveCart(items) {
        writeJson(CART_KEY, Array.isArray(items) ? items : []);
    }

    setTimeout(syncCurrentUser, 150);

    return {
        getConfig: getConfig,
        isLiveProvider: isLiveProvider,
        getRedirectUri: getRedirectUri,
        getUser: getUser,
        syncCurrentUser: syncCurrentUser,
        updateUserProfile: updateUserProfile,
        signOut: signOut,
        onChange: onChange,
        startGoogleOAuth: startGoogleOAuth,
        startDiscordOAuth: startDiscordOAuth,
        signInQuick: signInQuick,
        handleOAuthCallback: handleOAuthCallback,
        getWishlist: getWishlist,
        toggleWishlist: toggleWishlist,
        getOrders: getOrders,
        addOrder: addOrder,
        getCart: getCart,
        saveCart: saveCart
    };
})();
