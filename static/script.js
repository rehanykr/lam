/* Lamdec Roofings — Static Site Controller (GSAP + ScrollTrigger + Lenis on shared clock) */
(function () {
  'use strict';

  var gsapRef = window.gsap;
  var ScrollTriggerRef = window.ScrollTrigger;
  var LenisCtor = window.Lenis;

  if (gsapRef && ScrollTriggerRef) {
    gsapRef.registerPlugin(ScrollTriggerRef);
    gsapRef.config({ force3D: true });
    ScrollTriggerRef.config({ ignoreMobileResize: true });
  }

  /* -------------------------------------------------------------------------- */
  /* Constants & Quote Domain Logic (mirrors src/utils/quoteLogic.ts)           */
  /* -------------------------------------------------------------------------- */
  var PHONE_NUMBER_WA = '917306156061';
  var MAX_NAME_LENGTH = 80;
  var QUICK_AREA_RANGES = ['Under 500', '500-1,000', '1,000-2,500', '2,500+'];
  var PROPERTY_OPTIONS = ['House', 'Commercial', 'Industrial'];
  var ROOF_OPTIONS = ['Sloped', 'Flat', 'Not sure'];
  var MATERIAL_OPTIONS = ['Shingles', 'Stone-coated', 'Need guidance'];
  var TOTAL_STEPS = 7;

  var OFFICES_DATA = [
    {
      id: 'malappuram',
      city: 'Malappuram',
      officeName: 'Lamdec Roofings \u2014 Malappuram Office',
      address: 'Kavungal - Munduparamba Bypass Rd, Up Hill, Malappuram, Keralam 676509',
      phoneDisplay: '+91 70129 09375',
      phoneHref: 'tel:+917012909375',
      mapQuery: 'Kavungal - Munduparamba Bypass Rd, Up Hill, Malappuram, Keralam 676509',
    },
    {
      id: 'nadapuram',
      city: 'Nadapuram',
      officeName: 'Lamdec Roofings \u2014 Nadapuram Office',
      address: 'P O, Chelakkad, Nadapuram, Kallachi, Keralam 673506',
      phoneDisplay: '+91 81299 09477',
      phoneHref: 'tel:+918129909477',
      mapQuery: 'LAMDEC Roofing, P O, Chelakkad, Nadapuram, Kallachi, Keralam 673506',
    },
  ];

  function isReducedMotionPreferred() {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function stripHtmlChars(value) {
    return String(value || '').replace(/[<>]/g, '').trim();
  }

  function validateArea(rawArea) {
    var trimmed = String(rawArea || '').trim();
    if (!trimmed) {
      return {
        valid: false,
        error: 'Please enter an approximate roof area in sq ft or select a range below.',
      };
    }
    if (QUICK_AREA_RANGES.indexOf(trimmed) !== -1) {
      return { valid: true };
    }
    var normalized = trimmed.replace(/,/g, '');
    if (!/^\d+(?:\.\d+)?$/.test(normalized)) {
      return {
        valid: false,
        error: 'Please enter a positive number in sq ft or choose one of the quick ranges.',
      };
    }
    var numeric = Number(normalized);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      return {
        valid: false,
        error: 'Please enter a positive number in sq ft or choose one of the quick ranges.',
      };
    }
    if (numeric > 1000000) {
      return {
        valid: false,
        error: 'Please enter a realistic roof area or select 2,500+.',
      };
    }
    return { valid: true };
  }

  function validatePincode(rawPincode) {
    var trimmed = String(rawPincode || '').trim();
    if (!trimmed) {
      return { valid: false, error: 'Please enter your 6-digit property pincode.' };
    }
    if (!/^\d+$/.test(trimmed)) {
      return { valid: false, error: 'Pincode must contain numbers only (0\u20139).' };
    }
    if (trimmed.charAt(0) === '0') {
      return {
        valid: false,
        error: 'Indian pincodes cannot start with 0. First digit must be 1 to 9.',
      };
    }
    if (trimmed.length !== 6) {
      return { valid: false, error: 'Please enter all 6 digits of your pincode.' };
    }
    if (!/^[1-9][0-9]{5}$/.test(trimmed)) {
      return {
        valid: false,
        error: 'Please enter a valid 6-digit Indian pincode (starting with 1\u20139).',
      };
    }
    return { valid: true };
  }

  function validateName(rawName) {
    var trimmed = String(rawName || '').trim();
    if (!trimmed) {
      return { valid: false, error: 'Please enter your name so we know whom to address.' };
    }
    if (/[<>]/.test(trimmed)) {
      return { valid: false, error: 'Please enter plain text without < or > characters.' };
    }
    if (trimmed.length < 2) {
      return { valid: false, error: 'Please enter at least 2 characters for your name.' };
    }
    if (trimmed.length > MAX_NAME_LENGTH) {
      return {
        valid: false,
        error: 'Please enter a name of ' + MAX_NAME_LENGTH + ' characters or fewer.',
      };
    }
    return { valid: true };
  }

  function formatQuoteWhatsAppMessage(data) {
    var cleanArea = stripHtmlChars(data.area).replace(/\s*sq\.?\s*ft\.?$/i, '');
    var cleanName = stripHtmlChars(data.name).slice(0, MAX_NAME_LENGTH);
    var cleanPincode = stripHtmlChars(data.pincode);
    return (
      "Hello Lamdec Roofings, I'd like a quote. Property: " +
      data.property +
      '. Roof: ' +
      data.roof +
      '. Material: ' +
      data.material +
      '. Area: ' +
      cleanArea +
      ' sq ft. Pincode: ' +
      cleanPincode +
      '. Name: ' +
      cleanName
    );
  }

  function buildWhatsAppQuoteUrl(data) {
    var message = formatQuoteWhatsAppMessage(data);
    return 'https://wa.me/' + PHONE_NUMBER_WA + '?text=' + encodeURIComponent(message);
  }

  function buildGoogleMapsSearchUrl(query) {
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(String(query).trim());
  }

  function buildGoogleMapsEmbedUrl(query) {
    return (
      'https://maps.google.com/maps?q=' +
      encodeURIComponent(String(query).trim()) +
      '&t=&z=13&ie=UTF8&iwloc=&output=embed'
    );
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function blurActiveElement() {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
  }

  /* -------------------------------------------------------------------------- */
  /* Photo Effects & Frame Load Registry (mirrors src/utils/usePhotoEffects.ts) */
  /* -------------------------------------------------------------------------- */
  var frameLoadRegistry = new WeakMap();
  var skeletonIdleTimers = new WeakMap();

  function getOrCreateLoadEntry(frameEl) {
    var entry = frameLoadRegistry.get(frameEl);
    if (!entry) {
      entry = {
        loaded: frameEl.dataset.photoMediaReady === 'true',
        listeners: [],
      };
      frameLoadRegistry.set(frameEl, entry);
    }
    return entry;
  }

  function isFrameMediaLoaded(frameEl) {
    if (!frameEl) return false;
    if (frameEl.dataset.photoMediaReady === 'true') return true;
    var entry = frameLoadRegistry.get(frameEl);
    return Boolean(entry && entry.loaded);
  }

  function markFrameMediaLoaded(frameEl) {
    if (!frameEl) return;
    var entry = getOrCreateLoadEntry(frameEl);
    frameEl.dataset.photoMediaReady = 'true';
    if (entry.loaded) return;
    entry.loaded = true;

    var callbacks = entry.listeners.slice();
    entry.listeners.length = 0;
    for (var i = 0; i < callbacks.length; i++) {
      callbacks[i]();
    }
  }

  function whenFrameMediaLoaded(frameEl, cb) {
    if (!frameEl) return function () {};
    if (isFrameMediaLoaded(frameEl)) {
      cb();
      return function () {};
    }
    var entry = getOrCreateLoadEntry(frameEl);
    entry.listeners.push(cb);
    return function () {
      var idx = entry.listeners.indexOf(cb);
      if (idx !== -1) entry.listeners.splice(idx, 1);
    };
  }

  function completeSkeletonHandoff(targetEl) {
    if (!targetEl) return;
    var hostEl = targetEl.matches('.photo-skeleton-host')
      ? targetEl
      : targetEl.querySelector('.photo-skeleton-host');
    if (!hostEl) return;

    hostEl.dataset.photoRevealed = 'true';
    hostEl.dataset.photoLoaded = 'true';

    if (hostEl.dataset.photoSkeletonIdle === 'true') return;

    var existingTimer = skeletonIdleTimers.get(hostEl);
    if (existingTimer !== undefined) {
      window.clearTimeout(existingTimer);
    }

    var timerId = window.setTimeout(function () {
      skeletonIdleTimers.delete(hostEl);
      if (hostEl.isConnected && hostEl.dataset.photoRevealed === 'true') {
        hostEl.dataset.photoSkeletonIdle = 'true';
      }
    }, 350);
    skeletonIdleTimers.set(hostEl, timerId);
  }

  function setPhotoRevealInitialState(targetEl) {
    if (!gsapRef || !targetEl) return;
    if (isReducedMotionPreferred()) {
      gsapRef.set(targetEl, { opacity: 0, clearProps: 'transform,willChange' });
    } else {
      gsapRef.set(targetEl, {
        opacity: 0,
        y: 14,
        scale: 1.015,
        force3D: true,
      });
    }
  }

  /* -------------------------------------------------------------------------- */
  /* Post-Load Image & Iframe Preloader (mirrors src/utils/imagePreloader.ts)   */
  /* -------------------------------------------------------------------------- */
  var GROUP_RANK = {
    services: 0,
    materials: 1,
    'how-we-work': 2,
    'our-work': 3,
    rest: 4,
    locations: 5,
  };
  var DEFAULT_LOGO_SRC = 'images/lamdec-logo.webp';
  var MAX_CONCURRENT = 4;
  var IDLE_FALLBACK_TIMEOUT_MS = 150;
  var IFRAME_LOAD_TIMEOUT_MS = 10000;
  var PRELOAD_ROOT_MARGIN = '1000px 0px';

  var registeredConfigs = new WeakMap();
  var registeredIframeConfigs = new WeakMap();
  var decodePromises = new WeakMap();
  var iframeLoadPromises = new WeakMap();
  var queuedSet = new WeakSet();
  var unlockedSections = new WeakSet();
  var observedSections = new WeakSet();

  var sectionObserver = null;
  var pendingQueue = [];
  var activeEntries = new Set();
  var nextOrder = 0;
  var activeCount = 0;
  var activeImageCount = 0;
  var postLoadInitiated = false;
  var postLoadStarted = false;
  var pumpScheduled = false;
  var logoPromise = null;
  var heroFirstSlidePromise = null;
  var heroChainPromise = null;

  function isSaveDataEnabled() {
    if (typeof navigator === 'undefined') return false;
    var conn = navigator.connection;
    return Boolean(conn && conn.saveData);
  }

  function getSectionForElement(el) {
    return el.closest('section') || el;
  }

  function ensureSectionObserver() {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      return null;
    }
    if (!sectionObserver) {
      sectionObserver = new IntersectionObserver(
        function (entries) {
          var unlockedAny = false;
          for (var i = 0; i < entries.length; i++) {
            var entry = entries[i];
            if (entry.isIntersecting || entry.intersectionRatio > 0) {
              unlockedSections.add(entry.target);
              sectionObserver.unobserve(entry.target);
              unlockedAny = true;
            }
          }
          if (unlockedAny && postLoadStarted) {
            schedulePump();
          }
        },
        { rootMargin: PRELOAD_ROOT_MARGIN, threshold: 0 }
      );
    }
    return sectionObserver;
  }

  var skeletonObserver = null;
  var observedSkeletonHosts = new WeakSet();

  function ensureSkeletonObserver() {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      return null;
    }
    if (!skeletonObserver) {
      skeletonObserver = new IntersectionObserver(
        function (entries) {
          for (var i = 0; i < entries.length; i++) {
            var entry = entries[i];
            var host = entry.target;
            if (
              host.dataset.photoLoaded === 'true' ||
              host.dataset.photoRevealed === 'true' ||
              host.dataset.photoSkeletonIdle === 'true'
            ) {
              delete host.dataset.photoInView;
              skeletonObserver.unobserve(host);
              continue;
            }
            if (entry.isIntersecting || entry.intersectionRatio > 0) {
              host.dataset.photoInView = 'true';
            } else {
              delete host.dataset.photoInView;
            }
          }
        },
        { rootMargin: '250px 0px', threshold: 0 }
      );
    }
    return skeletonObserver;
  }

  function observeSkeletonHostForElement(el) {
    var host = el && el.closest ? el.closest('.photo-skeleton-host') : null;
    if (!host || observedSkeletonHosts.has(host)) return;
    if (
      host.dataset.photoLoaded === 'true' ||
      host.dataset.photoRevealed === 'true' ||
      host.dataset.photoSkeletonIdle === 'true'
    ) {
      return;
    }
    observedSkeletonHosts.add(host);
    var observer = ensureSkeletonObserver();
    if (!observer) {
      host.dataset.photoInView = 'true';
      return;
    }
    observer.observe(host);
  }

  function observeSectionForElement(el) {
    observeSkeletonHostForElement(el);
    var sectionEl = getSectionForElement(el);
    if (!sectionEl) return null;
    if (unlockedSections.has(sectionEl)) return sectionEl;

    var observer = ensureSectionObserver();
    if (!observer) {
      unlockedSections.add(sectionEl);
      return sectionEl;
    }

    if (!observedSections.has(sectionEl)) {
      observedSections.add(sectionEl);
      observer.observe(sectionEl);
    }
    return sectionEl;
  }

  function unlockSectionForPreload(targetSelectorOrEl) {
    if (!targetSelectorOrEl) return;
    var el =
      typeof targetSelectorOrEl === 'string'
        ? document.querySelector(targetSelectorOrEl)
        : targetSelectorOrEl;
    if (!el) return;
    var sectionEl = el.closest('section') || el;
    unlockedSections.add(sectionEl);
    if (sectionObserver) sectionObserver.unobserve(sectionEl);
    if (postLoadStarted) {
      schedulePump();
    }
  }

  function isEntrySectionUnlocked(entry) {
    if (!entry.sectionEl) return true;
    if (unlockedSections.has(entry.sectionEl)) return true;
    if (typeof IntersectionObserver === 'undefined') return true;
    return false;
  }

  function isEntryHiddenTab(entry) {
    return Boolean(entry.el.closest('[aria-hidden="true"]'));
  }

  function scheduleIdleTask(cb) {
    if (typeof window.requestIdleCallback === 'function') {
      var idleId = window.requestIdleCallback(function () {
        cb();
      }, { timeout: IDLE_FALLBACK_TIMEOUT_MS });
      return function () {
        if (typeof window.cancelIdleCallback === 'function') {
          window.cancelIdleCallback(idleId);
        }
      };
    }
    var timerId = window.setTimeout(cb, IDLE_FALLBACK_TIMEOUT_MS);
    return function () {
      window.clearTimeout(timerId);
    };
  }

  function hydrateImageElement(imgEl, config, highPriority) {
    if (!config || imgEl.dataset.fallbackApplied === 'true') return;
    if (imgEl.getAttribute('src')) return;

    var parent = imgEl.parentElement;
    if (parent && parent.tagName === 'PICTURE') {
      var webpSource = parent.querySelector('source[type="image/webp"]');
      if (webpSource && config.webpSrcSet) {
        if (config.sizes) webpSource.sizes = config.sizes;
        webpSource.srcset = config.webpSrcSet;
      }
      var jpegSource = parent.querySelector('source[type="image/jpeg"]');
      if (jpegSource && config.jpegSrcSet) {
        if (config.sizes) jpegSource.sizes = config.sizes;
        jpegSource.srcset = config.jpegSrcSet;
      }
    }

    imgEl.decoding = 'async';
    if (highPriority && 'fetchPriority' in imgEl) {
      imgEl.fetchPriority = 'high';
    }
    if (config.sizes) imgEl.sizes = config.sizes;
    if (config.jpegSrcSet) imgEl.srcset = config.jpegSrcSet;
    imgEl.src = config.src;
  }

  function ensureLogoPreloaded(url) {
    if (typeof window === 'undefined' || typeof Image === 'undefined') {
      return Promise.resolve();
    }
    if (logoPromise) return logoPromise;

    var domLogoImg = document.querySelector('header .logo-slot-svg');
    if (domLogoImg && domLogoImg.getAttribute('src')) {
      logoPromise = loadAndDecodeImage(domLogoImg, undefined, true).catch(function () {});
      return logoPromise;
    }

    logoPromise = new Promise(function (resolve) {
      var preloader = new Image();
      preloader.decoding = 'async';
      if ('fetchPriority' in preloader) {
        preloader.fetchPriority = 'high';
      }
      var finish = function () {
        preloader.removeEventListener('load', finish);
        preloader.removeEventListener('error', finish);
        if (preloader.naturalWidth > 0 && typeof preloader.decode === 'function') {
          preloader.decode().catch(function () {}).then(resolve, resolve);
        } else {
          resolve();
        }
      };
      preloader.addEventListener('load', finish, { once: true });
      preloader.addEventListener('error', finish, { once: true });
      preloader.src = url || DEFAULT_LOGO_SRC;
      if (preloader.complete) finish();
    }).catch(function () {});
    return logoPromise;
  }

  function loadAndDecodeImage(imgEl, configOverride, highPriority) {
    if (configOverride) {
      registeredConfigs.set(imgEl, configOverride);
    }

    var existing = decodePromises.get(imgEl);
    if (existing) return existing;

    var promise = Promise.resolve()
      .then(function () {
        var config = configOverride || registeredConfigs.get(imgEl);
        if (imgEl.dataset.fallbackApplied === 'true') {
          return undefined;
        }
        if (!imgEl.getAttribute('src') && config) {
          hydrateImageElement(imgEl, config, highPriority);
        }
        if (!imgEl.complete) {
          return new Promise(function (resolve) {
            var finish = function () {
              imgEl.removeEventListener('load', finish);
              imgEl.removeEventListener('error', finish);
              resolve();
            };
            imgEl.addEventListener('load', finish, { once: true });
            imgEl.addEventListener('error', finish, { once: true });
          });
        }
        return undefined;
      })
      .then(function () {
        var latestConfig = registeredConfigs.get(imgEl) || configOverride;
        if (imgEl.dataset.fallbackApplied === 'true') return undefined;
        if (imgEl.naturalWidth === 0) {
          if (latestConfig && latestConfig.onError) latestConfig.onError(imgEl);
          return undefined;
        }
        if (typeof imgEl.decode === 'function') {
          return imgEl.decode().catch(function () {}).then(function () {
            if (latestConfig && latestConfig.onDecoded) latestConfig.onDecoded(imgEl);
          });
        }
        if (latestConfig && latestConfig.onDecoded) latestConfig.onDecoded(imgEl);
        return undefined;
      });

    decodePromises.set(imgEl, promise);
    return promise;
  }

  function loadIframeElement(iframeEl, configOverride) {
    if (configOverride) {
      registeredIframeConfigs.set(iframeEl, configOverride);
    }

    var existing = iframeLoadPromises.get(iframeEl);
    if (existing) return existing;

    var config = configOverride || registeredIframeConfigs.get(iframeEl);
    if (!config) {
      var resolved = Promise.resolve();
      iframeLoadPromises.set(iframeEl, resolved);
      return resolved;
    }

    var alreadyHadSrc = Boolean(iframeEl.getAttribute('src'));

    var promise = new Promise(function (resolve) {
      if (iframeEl.dataset.loaded === 'true') {
        resolve(true);
        return;
      }

      var settled = false;
      var timeoutId = 0;

      var finish = function (ok) {
        if (settled) return;
        settled = true;
        if (timeoutId) window.clearTimeout(timeoutId);
        iframeEl.removeEventListener('load', onLoad);
        iframeEl.removeEventListener('error', onError);
        resolve(ok);
      };

      var onLoad = function () {
        finish(true);
      };
      var onError = function () {
        finish(false);
      };

      iframeEl.addEventListener('load', onLoad, { once: true });
      iframeEl.addEventListener('error', onError, { once: true });

      timeoutId = window.setTimeout(function () {
        finish(true);
      }, IFRAME_LOAD_TIMEOUT_MS);

      if (!alreadyHadSrc && config.src) {
        iframeEl.src = config.src;
      }
    }).then(function (loaded) {
      if (loaded) {
        if (config.onLoaded) config.onLoaded(iframeEl);
      } else {
        if (config.onError) config.onError(iframeEl);
      }
    });

    iframeLoadPromises.set(iframeEl, promise);
    return promise;
  }

  function sortQueue() {
    pendingQueue.sort(function (a, b) {
      var rankDiff = GROUP_RANK[a.group] - GROUP_RANK[b.group];
      if (rankDiff !== 0) return rankDiff;
      var subDiff = a.subPriority - b.subPriority;
      if (subDiff !== 0) return subDiff;
      return a.order - b.order;
    });
  }

  function schedulePump() {
    if (!postLoadStarted || pumpScheduled) return;
    if (activeCount >= MAX_CONCURRENT || pendingQueue.length === 0) return;

    pumpScheduled = true;
    scheduleIdleTask(function () {
      pumpScheduled = false;
      pump();
    });
  }

  function getMinActiveImageGroupRank() {
    var minRank = Infinity;
    activeEntries.forEach(function (entry) {
      if (entry.kind === 'image') {
        var rank = GROUP_RANK[entry.group];
        if (rank < minRank) minRank = rank;
      }
    });
    return minRank;
  }

  function hasUnlockedVisibleImagesQueuedOrActive() {
    var hasVisibleActive = false;
    activeEntries.forEach(function (active) {
      if (active.kind === 'image' && !isEntryHiddenTab(active)) {
        hasVisibleActive = true;
      }
    });
    if (hasVisibleActive) return true;
    for (var i = 0; i < pendingQueue.length; i++) {
      var queued = pendingQueue[i];
      if (queued.kind === 'image' && isEntrySectionUnlocked(queued) && !isEntryHiddenTab(queued)) {
        return true;
      }
    }
    return false;
  }

  function findNextEligibleIndex() {
    var saveData = isSaveDataEnabled();
    var visibleBusy = hasUnlockedVisibleImagesQueuedOrActive();
    var minActiveRank = activeImageCount > 0 ? getMinActiveImageGroupRank() : Infinity;

    for (var i = 0; i < pendingQueue.length; i++) {
      var candidate = pendingQueue[i];
      if (!isEntrySectionUnlocked(candidate)) continue;

      var hiddenTab = isEntryHiddenTab(candidate);
      if (hiddenTab && (saveData || visibleBusy)) {
        continue;
      }

      if (candidate.kind === 'iframe') {
        var hasUnlockedQueuedImages = pendingQueue.some(function (e) {
          return (
            e.kind === 'image' &&
            isEntrySectionUnlocked(e) &&
            (!isEntryHiddenTab(e) || (!saveData && !visibleBusy))
          );
        });
        if (hasUnlockedQueuedImages || activeImageCount > 0 || activeCount > 0) {
          continue;
        }
        if (hiddenTab && saveData) continue;
      } else if (activeImageCount > 0 && GROUP_RANK[candidate.group] > minActiveRank) {
        continue;
      }

      return i;
    }

    return -1;
  }

  function pump() {
    while (activeCount < MAX_CONCURRENT && pendingQueue.length > 0) {
      var nextIdx = findNextEligibleIndex();
      if (nextIdx === -1) break;

      var entry = pendingQueue.splice(nextIdx, 1)[0];
      if (!entry) break;
      activeEntries.add(entry);
      activeCount++;
      if (entry.kind === 'image') {
        activeImageCount++;
      }

      (function (activeEntry) {
        var task =
          activeEntry.kind === 'iframe'
            ? loadIframeElement(activeEntry.el)
            : loadAndDecodeImage(activeEntry.el);
        task.finally(function () {
          activeEntries.delete(activeEntry);
          activeCount--;
          if (activeEntry.kind === 'image') {
            activeImageCount--;
          }
          schedulePump();
        });
      })(entry);
    }
  }

  function registerHeroImages(imgEls, configs) {
    for (var r = 0; r < imgEls.length; r++) {
      if (imgEls[r] && configs[r]) {
        registeredConfigs.set(imgEls[r], configs[r]);
      }
    }

    var logoTask = ensureLogoPreloaded();
    var firstImg = imgEls[0];
    var firstConfig = configs[0];

    if (!firstImg || !firstConfig) {
      heroFirstSlidePromise = logoTask;
      heroChainPromise = logoTask;
      return function () {};
    }

    var cancelled = false;
    var firstPromise = loadAndDecodeImage(firstImg, firstConfig, true);
    heroFirstSlidePromise = firstPromise;

    heroChainPromise = Promise.all([logoTask, firstPromise]).then(function () {
      if (cancelled) return undefined;
      var remainingTasks = [];
      for (var i = 1; i < imgEls.length; i++) {
        if (imgEls[i] && configs[i]) {
          remainingTasks.push(loadAndDecodeImage(imgEls[i], configs[i], true));
        }
      }
      return remainingTasks.length > 0 ? Promise.all(remainingTasks) : undefined;
    });

    return function () {
      cancelled = true;
    };
  }

  function registerPostLoadImage(imgEl, group, config, subPriority) {
    var priority = typeof subPriority === 'number' ? subPriority : 0;
    registeredConfigs.set(imgEl, config);

    if (!queuedSet.has(imgEl) && !decodePromises.has(imgEl)) {
      queuedSet.add(imgEl);
      var sectionEl = observeSectionForElement(imgEl);
      pendingQueue.push({
        kind: 'image',
        el: imgEl,
        group: group,
        subPriority: priority,
        order: nextOrder++,
        sectionEl: sectionEl,
      });
      sortQueue();
      if (postLoadStarted) {
        schedulePump();
      }
    }

    return function () {
      pendingQueue = pendingQueue.filter(function (entry) {
        return entry.el !== imgEl;
      });
      queuedSet.delete(imgEl);
    };
  }

  function registerPostLoadIframe(iframeEl, group, config, subPriority) {
    var priority = typeof subPriority === 'number' ? subPriority : 0;
    registeredIframeConfigs.set(iframeEl, config);

    if (!queuedSet.has(iframeEl) && !iframeLoadPromises.has(iframeEl)) {
      queuedSet.add(iframeEl);
      observeSkeletonHostForElement(iframeEl);
      var sectionEl = observeSectionForElement(iframeEl);
      pendingQueue.push({
        kind: 'iframe',
        el: iframeEl,
        group: group,
        subPriority: priority,
        order: nextOrder++,
        sectionEl: sectionEl,
      });
      sortQueue();
      if (postLoadStarted) {
        schedulePump();
      }
    }

    return function () {
      pendingQueue = pendingQueue.filter(function (entry) {
        return entry.el !== iframeEl;
      });
      queuedSet.delete(iframeEl);
    };
  }

  function prioritizeImage(imgEl) {
    if (!imgEl) return Promise.resolve();
    pendingQueue = pendingQueue.filter(function (entry) {
      return entry.el !== imgEl;
    });
    return loadAndDecodeImage(imgEl, undefined, true);
  }

  function prioritizeIframe(iframeEl) {
    if (!iframeEl) return Promise.resolve();
    pendingQueue = pendingQueue.filter(function (entry) {
      return entry.el !== iframeEl;
    });
    return loadIframeElement(iframeEl);
  }

  function collectRemainingDocumentImages() {
    var allImgs = document.querySelectorAll('img');
    allImgs.forEach(function (imgEl) {
      if (registeredConfigs.has(imgEl) || decodePromises.has(imgEl) || queuedSet.has(imgEl)) {
        return;
      }
      queuedSet.add(imgEl);
      var sectionEl = observeSectionForElement(imgEl);
      pendingQueue.push({
        kind: 'image',
        el: imgEl,
        group: 'rest',
        subPriority: 10,
        order: nextOrder++,
        sectionEl: sectionEl,
      });
    });
    sortQueue();
  }

  function beginPostLoadPreloading() {
    if (postLoadInitiated || postLoadStarted) return;
    postLoadInitiated = true;

    var waitHero = Promise.all([
      ensureLogoPreloaded().catch(function () {}),
      (heroChainPromise || heroFirstSlidePromise || Promise.resolve()).catch(function () {}),
    ]);
    waitHero.then(function () {
      postLoadStarted = true;
      collectRemainingDocumentImages();
      sortQueue();
      pump();
    });
  }

  function initPostLoadImagePreloader() {
    document.querySelectorAll('.photo-skeleton-host').forEach(function (host) {
      observeSkeletonHostForElement(host);
    });
    var priorityBarrier = Promise.all([
      ensureLogoPreloaded().catch(function () {}),
      (heroChainPromise || heroFirstSlidePromise || Promise.resolve()).catch(function () {}),
    ]);
    priorityBarrier.then(function () {
      scheduleIdleTask(function () {
        beginPostLoadPreloading();
      });
    });
  }

  /* -------------------------------------------------------------------------- */
  /* Shared Clock: Lenis + GSAP ScrollTrigger                                   */
  /* -------------------------------------------------------------------------- */
  var lenisInstance = null;

  function setupSharedScrollEngine() {
    var reduced = isReducedMotionPreferred();

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        if (ScrollTriggerRef) ScrollTriggerRef.refresh();
      });
    }

    if (reduced || !LenisCtor) {
      return;
    }

    lenisInstance = new LenisCtor({
      lerp: 0.1,
      smoothWheel: true,
      syncTouch: false,
    });

    if (ScrollTriggerRef) {
      lenisInstance.on('scroll', ScrollTriggerRef.update);
    }

    if (gsapRef && gsapRef.ticker) {
      gsapRef.ticker.add(function (time) {
        lenisInstance.raf(time * 1000);
      });
      gsapRef.ticker.lagSmoothing(0);
    }
  }

  function navigateToSelector(selector) {
    var targetEl = document.querySelector(selector);
    if (!targetEl) return;

    unlockSectionForPreload(targetEl);

    if (lenisInstance) {
      lenisInstance.scrollTo(targetEl, { offset: -72 });
    } else {
      var top = targetEl.getBoundingClientRect().top + window.scrollY - 72;
      window.scrollTo({ top: top, behavior: 'smooth' });
    }
  }

  /* Global Scroll Lock Coordination */
  var mobileMenuOpenState = false;
  var quoteWizardOpenState = false;
  var inlineStepState = 1;

  function syncScrollAndLenisLock() {
    var isInlineMobileFullscreen = window.innerWidth < 640 && inlineStepState >= 2;
    var shouldLock = mobileMenuOpenState || quoteWizardOpenState || isInlineMobileFullscreen;
    document.body.style.overflow = shouldLock ? 'hidden' : '';
    if (lenisInstance) {
      if (shouldLock) {
        lenisInstance.stop();
      } else {
        lenisInstance.start();
      }
    }
  }

  /* -------------------------------------------------------------------------- */
  /* Slideshow Controller (mirrors src/utils/useRightwardSlideshow.ts)          */
  /* -------------------------------------------------------------------------- */
  var SLIDESHOW_INTERVAL_MS = 3000;
  var HOLD_THRESHOLD_MS = 200;
  var TAP_MAX_MOVEMENT_PX = 10;

  function buildBrandedSlideFallbackSvg(width, height, label) {
    var w = width || 1600;
    var h = height || 900;
    var lbl = label || 'Lamdec Roofing';
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      w +
      '" height="' +
      h +
      '" viewBox="0 0 ' +
      w +
      ' ' +
      h +
      '" role="img" aria-label="' +
      escapeHtml(lbl) +
      '">' +
      '<rect width="' +
      w +
      '" height="' +
      h +
      '" fill="#D9D2C5"/>' +
      '<line x1="0" y1="' +
      h +
      '" x2="' +
      w +
      '" y2="0" stroke="#C7BEB0" stroke-width="1"/>' +
      '<line x1="0" y1="0" x2="' +
      w +
      '" y2="' +
      h +
      '" stroke="#C7BEB0" stroke-width="1"/>' +
      '</svg>';
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  }

  function createRightwardSlideshow(opts) {
    var containerEl = opts.containerEl;
    var indicatorsRootEl = opts.indicatorsRootEl || containerEl;
    var slides = opts.slides;
    var slideCount = slides.length;
    var preloadGroup = opts.preloadGroup;
    var preloadSubPriorityOffset = opts.preloadSubPriorityOffset || 0;
    var staggerOffsetMs = opts.staggerOffsetMs || 0;
    var activeSlideClass = opts.activeSlideClass || 'hero-slide--active';
    var underSlideClass = opts.underSlideClass || 'hero-slide--under';
    var activeIndicatorClass = opts.activeIndicatorClass;
    var activeCaptionClass = opts.activeCaptionClass || null;
    var eagerFirstSlide = Boolean(opts.eagerFirstSlide);
    var isActiveTab = opts.isActiveTab !== undefined ? Boolean(opts.isActiveTab) : true;
    var onSlideActivated = opts.onSlideActivated || null;

    if (!containerEl) return { setActiveTab: function () {} };

    containerEl.dataset.photoManaged = 'true';

    var imgEls = Array.prototype.slice.call(containerEl.querySelectorAll('.hero-slide-img'));
    var captionEls = [];
    if (activeCaptionClass) {
      var allCaptionNodes = containerEl.querySelectorAll('.hero-slide-caption');
      if (allCaptionNodes.length === slideCount) {
        captionEls = Array.prototype.slice.call(allCaptionNodes);
      } else {
        for (var c = 0; c < slideCount; c++) {
          captionEls.push(containerEl.querySelector('[data-slide-caption="' + c + '"]'));
        }
      }
    }
    var indicatorBtnEls = Array.prototype.slice.call(
      indicatorsRootEl.querySelectorAll('[data-slide-indicator]')
    );
    var indicatorLineEls = indicatorBtnEls.map(function (btn) {
      return btn.querySelector('span');
    });

    var activeIndex = 0;
    var desiredIndex = 0;
    var selectionEpoch = 0;
    var loadedSlides = [];
    for (var k = 0; k < slideCount; k++) loadedSlides.push(false);

    var timerId = null;
    var holdTimerId = null;
    var transitionCleanupTimerId = null;
    var isHolding = false;
    var hasStartedOnce = false;
    var isInView = eagerFirstSlide;
    var isTabVisible = !document.hidden;
    var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    var prefersReduced = motionQuery.matches;

    var pointerState = {
      x: 0,
      y: 0,
      startTime: 0,
      pointerId: -1,
      active: false,
      movedBeyondThreshold: false,
      isHoldPaused: false,
    };

    function clearSlideTimer() {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    }

    function clearHoldTimer() {
      if (holdTimerId !== null) {
        window.clearTimeout(holdTimerId);
        holdTimerId = null;
      }
    }

    function clearTransitionCleanupTimer() {
      if (transitionCleanupTimerId !== null) {
        window.clearTimeout(transitionCleanupTimerId);
        transitionCleanupTimerId = null;
      }
    }

    function setSlideReady(index, imgEl) {
      loadedSlides[index] = true;
      var targetImg = imgEl || imgEls[index];
      if (targetImg && targetImg.dataset.slideLoaded !== 'true') {
        targetImg.dataset.slideLoaded = 'true';
      }
      if (index === 0 || index === activeIndex) {
        if (preloadGroup !== 'hero') {
          containerEl.dataset.photoLoaded = 'true';
          containerEl.dataset.photoSkeletonIdle = 'true';
        }
        markFrameMediaLoaded(containerEl);
      }
    }

    function markSlideLoadedAndDecoded(index, imgEl) {
      var targetImg = imgEl || imgEls[index];
      if (loadedSlides[index]) {
        setSlideReady(index, targetImg);
        return;
      }
      if (!targetImg) {
        setSlideReady(index, null);
        return;
      }
      loadAndDecodeImage(targetImg).then(
        function () {
          setSlideReady(index, targetImg);
        },
        function () {
          setSlideReady(index, targetImg);
        }
      );
    }

    function handleSlideImageError(index, imgEl) {
      var targetImg = imgEl || imgEls[index];
      if (!targetImg) {
        setSlideReady(index, null);
        return;
      }
      if (targetImg.dataset.fallbackApplied === 'true') {
        setSlideReady(index, targetImg);
        return;
      }
      targetImg.dataset.fallbackApplied = 'true';

      var parentEl = targetImg.parentElement;
      if (parentEl && parentEl.tagName === 'PICTURE') {
        var sources = parentEl.querySelectorAll('source');
        sources.forEach(function (sourceEl) {
          sourceEl.removeAttribute('srcset');
          sourceEl.removeAttribute('sizes');
        });
      }
      targetImg.removeAttribute('srcset');
      targetImg.removeAttribute('sizes');

      var w = targetImg.width || 1600;
      var h = targetImg.height || 900;
      var fallbackLabel = targetImg.alt || 'Lamdec Roofing';
      targetImg.src = buildBrandedSlideFallbackSvg(w, h, fallbackLabel);
      setSlideReady(index, targetImg);
    }

    function isSlideLoaded(index) {
      if (loadedSlides[index]) {
        var img = imgEls[index];
        if (img && img.dataset.slideLoaded !== 'true') {
          img.dataset.slideLoaded = 'true';
        }
        return true;
      }
      var imgEl = imgEls[index];
      if (imgEl && imgEl.getAttribute('src') && imgEl.complete && imgEl.naturalWidth > 0) {
        markSlideLoadedAndDecoded(index, imgEl);
        return false;
      }
      return false;
    }

    function applyIndicatorSelectionDom(targetIndex) {
      for (var i = 0; i < slideCount; i++) {
        var isTarget = i === targetIndex;
        var lineEl = indicatorLineEls[i];
        if (lineEl) {
          lineEl.classList.toggle(activeIndicatorClass, isTarget);
        }
        var btnEl = indicatorBtnEls[i];
        if (btnEl) {
          if (isTarget) {
            btnEl.setAttribute('aria-current', 'true');
          } else {
            btnEl.removeAttribute('aria-current');
          }
        }
      }
    }

    function applySlideDomState(targetIndex) {
      var prevIndex = activeIndex;
      desiredIndex = targetIndex;
      if (targetIndex === prevIndex) {
        applyIndicatorSelectionDom(targetIndex);
        return;
      }
      activeIndex = targetIndex;
      clearTransitionCleanupTimer();

      var targetImg = imgEls[targetIndex];
      var needsOpacityReset =
        targetImg &&
        (targetImg.classList.contains(underSlideClass) ||
          targetImg.classList.contains(activeSlideClass));

      if (needsOpacityReset && targetImg) {
        targetImg.classList.remove(underSlideClass, activeSlideClass, 'slide--transitioning');
        void targetImg.offsetWidth;
      }

      for (var i = 0; i < slideCount; i++) {
        var isTarget = i === targetIndex;
        var isUnder = i === prevIndex;
        var imgEl = imgEls[i];
        if (imgEl) {
          imgEl.classList.toggle(underSlideClass, isUnder);
          imgEl.classList.toggle(activeSlideClass, isTarget);
          imgEl.classList.toggle('slide--transitioning', isTarget || isUnder);
        }

        var captionEl = captionEls[i];
        if (captionEl && activeCaptionClass) {
          captionEl.classList.toggle(activeCaptionClass, isTarget);
          captionEl.setAttribute('aria-hidden', isTarget ? 'false' : 'true');
        }

        var lineEl = indicatorLineEls[i];
        if (lineEl) {
          lineEl.classList.toggle(activeIndicatorClass, isTarget);
        }

        var btnEl = indicatorBtnEls[i];
        if (btnEl) {
          if (isTarget) {
            btnEl.setAttribute('aria-current', 'true');
          } else {
            btnEl.removeAttribute('aria-current');
          }
        }
      }

      transitionCleanupTimerId = window.setTimeout(function () {
        transitionCleanupTimerId = null;
        for (var i = 0; i < slideCount; i++) {
          var img = imgEls[i];
          if (!img) continue;
          img.classList.remove('slide--transitioning');
          if (i !== activeIndex) {
            img.classList.remove(underSlideClass);
          }
        }
      }, 550);

      if (isSlideLoaded(targetIndex)) {
        markFrameMediaLoaded(containerEl);
      }

      if (onSlideActivated) onSlideActivated(targetIndex);
    }

    function resetToFirstSlide() {
      clearTransitionCleanupTimer();
      selectionEpoch += 1;
      activeIndex = 0;
      desiredIndex = 0;
      for (var i = 0; i < slideCount; i++) {
        var isFirst = i === 0;
        var imgEl = imgEls[i];
        if (imgEl) {
          imgEl.classList.remove(underSlideClass, 'slide--transitioning');
          imgEl.classList.toggle(activeSlideClass, isFirst);
        }
        var captionEl = captionEls[i];
        if (captionEl && activeCaptionClass) {
          captionEl.classList.toggle(activeCaptionClass, isFirst);
          captionEl.setAttribute('aria-hidden', isFirst ? 'false' : 'true');
        }
        var lineEl = indicatorLineEls[i];
        if (lineEl) {
          lineEl.classList.toggle(activeIndicatorClass, isFirst);
        }
        var btnEl = indicatorBtnEls[i];
        if (btnEl) {
          if (isFirst) {
            btnEl.setAttribute('aria-current', 'true');
          } else {
            btnEl.removeAttribute('aria-current');
          }
        }
      }
      if (isSlideLoaded(0)) {
        markFrameMediaLoaded(containerEl);
      }
      if (onSlideActivated) onSlideActivated(0);
    }

    function scheduleNextTick(useInitialStagger) {
      clearSlideTimer();

      if (prefersReduced || !isActiveTab || !isInView || !isTabVisible || isHolding) {
        return;
      }

      var delay = useInitialStagger
        ? SLIDESHOW_INTERVAL_MS + staggerOffsetMs
        : SLIDESHOW_INTERVAL_MS;

      timerId = window.setTimeout(function () {
        timerId = null;
        if (prefersReduced || !isActiveTab || !isInView || !isTabVisible || isHolding) {
          return;
        }

        var desiredNext = (activeIndex + 1) % slideCount;
        if (isSlideLoaded(desiredNext)) {
          applySlideDomState(desiredNext);
          scheduleNextTick(false);
        } else {
          if (preloadGroup !== 'hero' && document.readyState === 'complete') {
            prioritizeImage(imgEls[desiredNext]);
          }
          timerId = window.setTimeout(function () {
            timerId = null;
            scheduleNextTick(false);
          }, 500);
        }
      }, delay);
    }

    function selectSlide(index, e) {
      if (e) e.stopPropagation();
      if (index < 0 || index >= slideCount) return;

      clearHoldTimer();
      clearSlideTimer();
      isHolding = false;
      pointerState.active = false;

      selectionEpoch += 1;
      var epoch = selectionEpoch;
      desiredIndex = index;
      applyIndicatorSelectionDom(index);
      if (onSlideActivated) onSlideActivated(index);

      var targetImg = imgEls[index];
      if (targetImg && !isSlideLoaded(index)) {
        prioritizeImage(targetImg).then(function () {
          if (selectionEpoch !== epoch) return;
          setSlideReady(index, targetImg);
          applySlideDomState(index);
          scheduleNextTick(false);
        });
      } else {
        if (targetImg) {
          loadAndDecodeImage(targetImg);
        }
        setSlideReady(index, targetImg);
        applySlideDomState(index);
        scheduleNextTick(false);
      }
    }

    function advanceNextOnTap() {
      var desiredNext = (desiredIndex + 1) % slideCount;
      selectSlide(desiredNext);
    }

    /* Wire native load/error events & preloader registration */
    var configs = slides.map(function (slide, idx) {
      return {
        src: slide.src,
        webpSrcSet: slide.webpSrcSet,
        jpegSrcSet: slide.jpegSrcSet,
        sizes: slide.sizes,
        onDecoded: function (el) {
          setSlideReady(idx, el);
        },
        onError: function (el) {
          handleSlideImageError(idx, el);
        },
      };
    });

    imgEls.forEach(function (imgEl, idx) {
      if (!imgEl) return;
      imgEl.addEventListener('load', function () {
        if (!imgEl.getAttribute('src')) return;
        markSlideLoadedAndDecoded(idx, imgEl);
      });
      imgEl.addEventListener('error', function () {
        handleSlideImageError(idx, imgEl);
      });
      if (imgEl.getAttribute('src') && imgEl.complete && imgEl.naturalWidth > 0) {
        markSlideLoadedAndDecoded(idx, imgEl);
      }
    });

    if (preloadGroup === 'hero') {
      registerHeroImages(imgEls, configs);
    } else {
      for (var s = 0; s < slideCount; s++) {
        if (imgEls[s] && configs[s]) {
          var subPriority =
            s === 0 ? preloadSubPriorityOffset : 100 + preloadSubPriorityOffset * 10 + s;
          registerPostLoadImage(
            imgEls[s],
            preloadGroup,
            configs[s],
            subPriority
          );
        }
      }
    }

    /* Bind indicator buttons */
    indicatorBtnEls.forEach(function (btnEl, idx) {
      btnEl.addEventListener('click', function (e) {
        selectSlide(idx, e);
      });
    });

    /* Bind pointer hold/tap & keyboard navigation */
    containerEl.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      if (e.target && e.target.closest && e.target.closest('[data-slideshow-ignore-tap]')) return;

      clearHoldTimer();
      isHolding = false;

      pointerState.x = e.clientX;
      pointerState.y = e.clientY;
      pointerState.startTime = performance.now();
      pointerState.pointerId = e.pointerId;
      pointerState.active = true;
      pointerState.movedBeyondThreshold = false;
      pointerState.isHoldPaused = false;

      holdTimerId = window.setTimeout(function () {
        holdTimerId = null;
        if (!pointerState.active || pointerState.movedBeyondThreshold) return;
        pointerState.isHoldPaused = true;
        isHolding = true;
        clearSlideTimer();
      }, HOLD_THRESHOLD_MS);
    });

    containerEl.addEventListener('pointermove', function (e) {
      if (!pointerState.active || pointerState.pointerId !== e.pointerId) return;
      var dist = Math.hypot(e.clientX - pointerState.x, e.clientY - pointerState.y);
      if (dist >= TAP_MAX_MOVEMENT_PX) {
        pointerState.movedBeyondThreshold = true;
        clearHoldTimer();
        if (pointerState.isHoldPaused || isHolding) {
          pointerState.isHoldPaused = false;
          isHolding = false;
          scheduleNextTick(false);
        }
      }
    });

    containerEl.addEventListener('pointerup', function (e) {
      if (!pointerState.active || pointerState.pointerId !== e.pointerId) return;
      pointerState.active = false;
      clearHoldTimer();

      if (e.target && e.target.closest && e.target.closest('[data-slideshow-ignore-tap]')) {
        isHolding = false;
        scheduleNextTick(false);
        return;
      }

      var dist = Math.hypot(e.clientX - pointerState.x, e.clientY - pointerState.y);
      var elapsed = performance.now() - pointerState.startTime;
      var wasHold = pointerState.isHoldPaused || elapsed >= HOLD_THRESHOLD_MS;
      var wasScroll = pointerState.movedBeyondThreshold || dist >= TAP_MAX_MOVEMENT_PX;

      pointerState.isHoldPaused = false;
      isHolding = false;

      if (wasScroll) {
        if (timerId === null) scheduleNextTick(false);
        return;
      }
      if (wasHold) {
        scheduleNextTick(false);
        return;
      }
      advanceNextOnTap();
    });

    function releasePointerAndResume() {
      clearHoldTimer();
      var neededResume = pointerState.active || pointerState.isHoldPaused || isHolding;
      pointerState.active = false;
      pointerState.isHoldPaused = false;
      isHolding = false;
      if (neededResume) {
        scheduleNextTick(false);
      }
    }

    containerEl.addEventListener('pointercancel', releasePointerAndResume);
    containerEl.addEventListener('pointerleave', releasePointerAndResume);

    containerEl.addEventListener('contextmenu', function (e) {
      if (e.target && e.target.closest && e.target.closest('[data-slideshow-ignore-tap]')) return;
      e.preventDefault();
    });

    if (opts.enableKeyboard) {
      containerEl.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          advanceNextOnTap();
        }
      });
    }

    if (eagerFirstSlide && !prefersReduced) {
      hasStartedOnce = true;
      scheduleNextTick(true);
    }

    if (typeof IntersectionObserver !== 'undefined') {
      var inViewObserver = new IntersectionObserver(
        function (entries) {
          var entry = entries[0];
          if (!entry) return;
          var isAtLeast30 = entry.intersectionRatio >= 0.3;
          isInView = isAtLeast30;

          if (isAtLeast30) {
            if (preloadGroup !== 'hero' && isActiveTab) {
              prioritizeImage(imgEls[0]);
            }
            var isFirstStart = !hasStartedOnce;
            hasStartedOnce = true;
            scheduleNextTick(isFirstStart);
          } else {
            clearHoldTimer();
            isHolding = false;
            pointerState.active = false;
            clearSlideTimer();
          }
        },
        { threshold: [0, 0.3, 0.5, 1.0] }
      );
      inViewObserver.observe(containerEl);
    } else {
      isInView = true;
      scheduleNextTick(true);
    }

    motionQuery.addEventListener('change', function (e) {
      prefersReduced = e.matches;
      if (e.matches) {
        clearSlideTimer();
      } else {
        scheduleNextTick(false);
      }
    });

    document.addEventListener('visibilitychange', function () {
      isTabVisible = !document.hidden;
      if (isTabVisible) {
        isHolding = false;
        pointerState.active = false;
        scheduleNextTick(false);
      } else {
        clearHoldTimer();
        isHolding = false;
        pointerState.active = false;
        clearSlideTimer();
      }
    });

    return {
      setActiveTab: function (nextActive) {
        var wasActive = isActiveTab;
        isActiveTab = Boolean(nextActive);
        if (!isActiveTab) {
          clearHoldTimer();
          clearSlideTimer();
          isHolding = false;
          pointerState.active = false;
          pointerState.isHoldPaused = false;
          resetToFirstSlide();
        } else {
          if (!wasActive && preloadGroup !== 'hero') {
            prioritizeImage(imgEls[0]);
          }
          scheduleNextTick(true);
        }
      },
      setTabIndex: function (tabIdx) {
        containerEl.tabIndex = tabIdx;
        indicatorBtnEls.forEach(function (btn) {
          btn.tabIndex = tabIdx;
        });
      },
    };
  }

  /* -------------------------------------------------------------------------- */
  /* Header & Mobile Menu Controller (mirrors src/components/Header.tsx)        */
  /* -------------------------------------------------------------------------- */
  function setupHeader() {
    var headerRoot = document.getElementById('site-header');
    var headerBar = document.getElementById('header-bar');
    var menuDialog = document.getElementById('mobile-fullscreen-menu');
    var menuToggleBtn = document.getElementById('mobile-menu-toggle');
    var labelOpen = document.getElementById('mobile-menu-label-open');
    var labelClose = document.getElementById('mobile-menu-label-close');
    var menuIcon = document.getElementById('mobile-menu-btn-icon');
    var menuPath = document.getElementById('mobile-menu-btn-path');
    var mobileQuoteBtn = document.getElementById('mobile-menu-quote-btn');

    if (!headerRoot || !headerBar || !menuDialog || !menuToggleBtn) return;

    var isMenuOpen = false;
    var isAnimating = false;
    var lastScrollY = Math.max(0, window.scrollY);
    var accumulatedDelta = 0;
    var isHidden = false;
    var servicesTop = Number.POSITIVE_INFINITY;
    var wasScrolled = null;
    var maxScrollY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    function setHeaderHidden(nextHidden) {
      if (isHidden === nextHidden) return;
      isHidden = nextHidden;
      headerRoot.setAttribute('data-header-hidden', nextHidden ? 'true' : 'false');
    }

    function syncLayoutMetrics() {
      var servicesEl = document.getElementById('services');
      if (servicesEl) {
        servicesTop = servicesEl.getBoundingClientRect().top + window.scrollY;
      }
      maxScrollY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    }

    function handleScroll() {
      var currentScrollY = Math.max(0, window.scrollY);
      var delta = currentScrollY - lastScrollY;
      lastScrollY = currentScrollY;

      var isScrolled = currentScrollY > 40;
      if (isScrolled !== wasScrolled) {
        wasScrolled = isScrolled;
        headerBar.classList.toggle('header-liquid-glass--scrolled', isScrolled);
      }

      if (isMenuOpen || headerRoot.matches(':focus-within')) {
        accumulatedDelta = 0;
        setHeaderHidden(false);
        return;
      }

      if (currentScrollY < servicesTop || currentScrollY >= maxScrollY - 2) {
        accumulatedDelta = 0;
        setHeaderHidden(false);
        return;
      }

      if (delta === 0) return;

      if ((delta > 0 && accumulatedDelta < 0) || (delta < 0 && accumulatedDelta > 0)) {
        accumulatedDelta = 0;
      }

      accumulatedDelta += delta;

      if (accumulatedDelta >= 28) {
        accumulatedDelta = 28;
        setHeaderHidden(true);
      } else if (accumulatedDelta <= -14) {
        accumulatedDelta = -14;
        setHeaderHidden(false);
      }
    }

    var metricsRafId = 0;
    function scheduleMetricsSync() {
      if (metricsRafId) return;
      metricsRafId = window.requestAnimationFrame(function () {
        metricsRafId = 0;
        syncLayoutMetrics();
      });
    }

    syncLayoutMetrics();
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', scheduleMetricsSync, { passive: true });
    headerRoot.addEventListener('focusin', function () {
      accumulatedDelta = 0;
      setHeaderHidden(false);
    });

    if (typeof ResizeObserver !== 'undefined') {
      var ro = new ResizeObserver(scheduleMetricsSync);
      ro.observe(document.documentElement);
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleMetricsSync);
    }

    function updateToggleUi(open) {
      menuToggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuToggleBtn.setAttribute(
        'aria-label',
        open ? 'Close navigation menu' : 'Open navigation menu'
      );
      if (labelOpen && labelClose) {
        labelOpen.setAttribute('aria-hidden', open ? 'true' : 'false');
        labelOpen.classList.toggle('mobile-menu-btn-label--hidden', open);
        labelOpen.classList.toggle('mobile-menu-btn-label--visible', !open);
        labelClose.setAttribute('aria-hidden', open ? 'false' : 'true');
        labelClose.classList.toggle('mobile-menu-btn-label--visible', open);
        labelClose.classList.toggle('mobile-menu-btn-label--hidden', !open);
      }
      if (menuIcon && menuPath) {
        menuIcon.classList.toggle('mobile-menu-btn-icon--open', open);
        menuPath.setAttribute(
          'd',
          open ? 'M3 3L11 11M11 3L3 11' : 'M2 4.5H12M2 9.5H12'
        );
      }
    }

    function openMobileMenu() {
      if (isAnimating || isMenuOpen) return;

      isMenuOpen = true;
      mobileMenuOpenState = true;
      accumulatedDelta = 0;
      setHeaderHidden(false);
      menuDialog.setAttribute('aria-hidden', 'false');
      menuDialog.style.display = 'flex';
      updateToggleUi(true);
      syncScrollAndLenisLock();

      var prefersReduced = isReducedMotionPreferred();
      var links = menuDialog.querySelectorAll('.mobile-menu-link');
      var dividers = menuDialog.querySelectorAll('.mobile-menu-divider');
      var footerBlock = menuDialog.querySelector('.mobile-menu-footer');

      window.requestAnimationFrame(function () {
        if (!gsapRef || prefersReduced) {
          if (gsapRef) {
            gsapRef.set(menuDialog, { opacity: 1, y: 0 });
            gsapRef.set(links, { opacity: 1, y: 0 });
            gsapRef.set(dividers, { scaleX: 1 });
            if (footerBlock) gsapRef.set(footerBlock, { opacity: 1, y: 0 });
          } else {
            menuDialog.style.opacity = '1';
          }
          var first = menuDialog.querySelector('a[href], button:not([disabled])');
          if (first) first.focus();
          return;
        }

        gsapRef.killTweensOf(menuDialog);
        gsapRef.killTweensOf(links);
        gsapRef.killTweensOf(dividers);
        if (footerBlock) gsapRef.killTweensOf(footerBlock);

        isAnimating = true;
        gsapRef.fromTo(
          menuDialog,
          { opacity: 0, y: -16 },
          { opacity: 1, y: 0, duration: 0.4, ease: 'power3.out' }
        );
        gsapRef.fromTo(
          links,
          { opacity: 0, y: 16 },
          { opacity: 1, y: 0, duration: 0.4, stagger: 0.06, delay: 0.1, ease: 'power2.out' }
        );
        gsapRef.fromTo(
          dividers,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.4,
            stagger: 0.06,
            delay: 0.1,
            ease: 'power2.out',
            onComplete: function () {
              isAnimating = false;
              var first = menuDialog.querySelector('a[href], button:not([disabled])');
              if (first) first.focus();
            },
          }
        );
        if (footerBlock) {
          gsapRef.fromTo(
            footerBlock,
            { opacity: 0, y: 12 },
            { opacity: 1, y: 0, duration: 0.35, delay: 0.25, ease: 'power2.out' }
          );
        }
      });
    }

    function closeMobileMenu(opts) {
      if (!isMenuOpen) return;
      var returnFocus = !opts || opts.returnFocus !== false;
      var afterClose = opts && opts.afterClose;

      isMenuOpen = false;
      menuDialog.setAttribute('aria-hidden', 'true');
      updateToggleUi(false);

      var prefersReduced = isReducedMotionPreferred();
      if (!gsapRef || prefersReduced) {
        isAnimating = false;
        mobileMenuOpenState = false;
        lastScrollY = Math.max(0, window.scrollY);
        accumulatedDelta = 0;
        menuDialog.style.display = 'none';
        syncScrollAndLenisLock();
        if (returnFocus) menuToggleBtn.focus();
        if (afterClose) afterClose();
        return;
      }

      isAnimating = true;
      var links = menuDialog.querySelectorAll('.mobile-menu-link');
      var dividers = menuDialog.querySelectorAll('.mobile-menu-divider');
      var footerBlock = menuDialog.querySelector('.mobile-menu-footer');

      gsapRef.killTweensOf(menuDialog);
      gsapRef.killTweensOf(links);
      gsapRef.killTweensOf(dividers);
      if (footerBlock) gsapRef.killTweensOf(footerBlock);

      gsapRef.to(links, { opacity: 0, duration: 0.2, ease: 'power2.out' });
      if (footerBlock) {
        gsapRef.to(footerBlock, { opacity: 0, duration: 0.2, ease: 'power2.out' });
      }
      gsapRef.to(menuDialog, {
        opacity: 0,
        y: -16,
        duration: 0.3,
        delay: 0.2,
        ease: 'power2.inOut',
        onComplete: function () {
          isAnimating = false;
          mobileMenuOpenState = false;
          lastScrollY = Math.max(0, window.scrollY);
          accumulatedDelta = 0;
          menuDialog.style.display = 'none';
          syncScrollAndLenisLock();
          if (returnFocus) menuToggleBtn.focus();
          if (afterClose) afterClose();
        },
      });
    }

    menuToggleBtn.addEventListener('click', function () {
      if (isMenuOpen) {
        closeMobileMenu({ returnFocus: true });
      } else {
        openMobileMenu();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (!isMenuOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMobileMenu({ returnFocus: true });
      } else if (e.key === 'Tab') {
        var dialogFocusable = Array.prototype.slice.call(
          menuDialog.querySelectorAll('a[href], button:not([disabled])')
        );
        var focusable = [menuToggleBtn].concat(dialogFocusable);
        if (focusable.length === 0) return;
        var first = focusable[0];
        var last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    document.querySelectorAll('[data-nav-href]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        if (e.detail > 0) link.blur();
        navigateToSelector(link.getAttribute('data-nav-href'));
      });
    });

    document.querySelectorAll('[data-mobile-nav-href]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        var href = link.getAttribute('data-mobile-nav-href');
        closeMobileMenu({
          returnFocus: false,
          afterClose: function () {
            navigateToSelector(href);
          },
        });
      });
    });

    if (mobileQuoteBtn) {
      mobileQuoteBtn.addEventListener('click', function () {
        openQuoteWizardModal(mobileQuoteBtn);
        closeMobileMenu({ returnFocus: false });
      });
    }
  }

  /* -------------------------------------------------------------------------- */
  /* Hero Setup: Gradient Fade, Reveal, Slideshow                               */
  /* -------------------------------------------------------------------------- */
  function setupHero() {
    var heroEl = document.getElementById('top');
    var pEl = document.getElementById('hero-intro-paragraph');
    var panelEl = document.getElementById('hero-slideshow-panel');
    var liveRegion = panelEl ? panelEl.querySelector('[data-slideshow-live]') : null;

    var HERO_CAPTIONS = [
      'Tirur, Malappuram \u00B7 Sloped roof, Shingles',
      'Mayanad, Calicut \u00B7 Sloped roof, Stone-coated',
      'Panangangara, Malappuram \u00B7 Flat roof, Stone-coated',
      'Aluva, Ernakulam \u00B7 Sloped roof, Shingles',
    ];
    var HERO_SIZES =
      '(max-width: 639px) calc(100vw - 40px), (max-width: 1023px) calc(100vw - 48px), (max-width: 1440px) calc(100vw - 64px), 1376px';

    if (heroEl && pEl) {
      var getLayoutTopWithin = function (el, ancestor) {
        var top = 0;
        var curr = el;
        while (curr && curr !== ancestor) {
          top += curr.offsetTop;
          curr = curr.offsetParent;
        }
        return top;
      };

      var lastFadeStart = '';
      var fadeRafId = 0;

      var updateFadeStart = function () {
        var pTopInHero = getLayoutTopWithin(pEl, heroEl);
        var pHeight = pEl.offsetHeight;
        var targetRel = pHeight * 0.5;
        var textNode = pEl.firstChild;
        if (textNode && textNode.nodeType === 3) {
          var fullText = textNode.textContent || '';
          var targetIndex = fullText.indexOf('installed');
          if (targetIndex !== -1) {
            var range = document.createRange();
            range.setStart(textNode, targetIndex);
            range.setEnd(textNode, targetIndex + 'installed'.length);
            var wordRect = range.getBoundingClientRect();
            var pRect = pEl.getBoundingClientRect();
            var wordTopRel = wordRect.top - pRect.top;
            if (wordTopRel >= wordRect.height * 0.7) {
              targetRel = wordTopRel;
            }
          }
        }
        var fadeStartPx = Math.max(0, pTopInHero + targetRel - 9);
        var nextValue = fadeStartPx.toFixed(1) + 'px';
        if (nextValue !== lastFadeStart) {
          lastFadeStart = nextValue;
          heroEl.style.setProperty('--hero-fade-start', nextValue);
        }
      };

      var scheduleFadeUpdate = function () {
        if (fadeRafId) return;
        fadeRafId = window.requestAnimationFrame(function () {
          fadeRafId = 0;
          updateFadeStart();
        });
      };

      updateFadeStart();
      if (typeof ResizeObserver !== 'undefined') {
        var ro = new ResizeObserver(scheduleFadeUpdate);
        ro.observe(heroEl);
        ro.observe(pEl);
      }
      window.addEventListener('resize', scheduleFadeUpdate, { passive: true });
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(scheduleFadeUpdate).catch(function () {});
      }
    }

    if (heroEl && panelEl && gsapRef) {
      var textItems = heroEl.querySelectorAll('.hero-reveal-item');
      var reduced = isReducedMotionPreferred();

      if (reduced) {
        gsapRef.fromTo(
          textItems,
          { opacity: 0 },
          {
            opacity: 1,
            duration: 0.25,
            stagger: 0.03,
            ease: 'power1.out',
            overwrite: 'auto',
            clearProps: 'transform,willChange',
          }
        );
      } else {
        gsapRef.set(textItems, { opacity: 0, y: 14, force3D: true, willChange: 'transform, opacity' });
        var textTl = gsapRef.timeline();
        textTl.to(
          textItems,
          {
            opacity: 1,
            duration: 0.65,
            stagger: 0.05,
            ease: 'power1.out',
            overwrite: 'auto',
          },
          0
        );
        textTl.to(
          textItems,
          {
            y: 0,
            duration: 0.65,
            stagger: 0.05,
            ease: 'power2.out',
            force3D: true,
            overwrite: 'auto',
            onComplete: function () {
              gsapRef.set(textItems, { clearProps: 'willChange,transform' });
            },
          },
          0
        );
      }

      setPhotoRevealInitialState(panelEl);

      whenFrameMediaLoaded(panelEl, function () {
        if (reduced) {
          gsapRef.set(panelEl, { willChange: 'opacity' });
          gsapRef.to(panelEl, {
            opacity: 1,
            duration: 0.25,
            ease: 'power1.out',
            overwrite: 'auto',
            onStart: function () {
              completeSkeletonHandoff(panelEl);
            },
            onComplete: function () {
              gsapRef.set(panelEl, { clearProps: 'willChange' });
            },
          });
          return;
        }

        gsapRef.set(panelEl, { willChange: 'transform, opacity' });
        var panelTl = gsapRef.timeline();
        panelTl.to(
          panelEl,
          {
            opacity: 1,
            duration: 0.65,
            ease: 'power1.out',
            overwrite: 'auto',
            onStart: function () {
              completeSkeletonHandoff(panelEl);
            },
          },
          0
        );
        panelTl.to(
          panelEl,
          {
            y: 0,
            scale: 1,
            duration: 0.65,
            ease: 'power2.out',
            force3D: true,
            overwrite: 'auto',
            onComplete: function () {
              gsapRef.set(panelEl, { clearProps: 'willChange,transform' });
            },
          },
          0
        );
      });
    }

    if (panelEl) {
      createRightwardSlideshow({
        containerEl: panelEl,
        indicatorsRootEl: panelEl,
        preloadGroup: 'hero',
        staggerOffsetMs: 0,
        activeSlideClass: 'hero-slide--active',
        underSlideClass: 'hero-slide--under',
        activeIndicatorClass: 'hero-indicator-line--active',
        activeCaptionClass: 'hero-caption--active',
        eagerFirstSlide: true,
        enableKeyboard: true,
        slides: [
          {
            src: 'images/hero-1.jpg',
            webpSrcSet: 'images/hero-1-900.webp 900w, images/hero-1-1280.webp 1280w, images/hero-1-1600.webp 1600w',
            jpegSrcSet: 'images/hero-1-900.jpg 900w, images/hero-1-1280.jpg 1280w, images/hero-1-1600.jpg 1600w',
            sizes: HERO_SIZES,
          },
          {
            src: 'images/hero-2-opt-1280.jpg',
            webpSrcSet: 'images/hero-2-opt-900.webp 900w, images/hero-2-opt-1280.webp 1280w',
            jpegSrcSet: 'images/hero-2-opt-900.jpg 900w, images/hero-2-opt-1280.jpg 1280w',
            sizes: HERO_SIZES,
          },
          {
            src: 'images/hero-3.jpg',
            webpSrcSet: 'images/hero-3-900.webp 900w, images/hero-3-1280.webp 1280w, images/hero-3-1600.webp 1600w',
            jpegSrcSet: 'images/hero-3-900.jpg 900w, images/hero-3-1280.jpg 1280w, images/hero-3-1600.jpg 1600w',
            sizes: HERO_SIZES,
          },
          {
            src: 'images/hero-4.jpg',
            webpSrcSet: 'images/hero-4-900.webp 900w, images/hero-4-1280.webp 1280w, images/hero-4-1600.webp 1600w',
            jpegSrcSet: 'images/hero-4-900.jpg 900w, images/hero-4-1280.jpg 1280w, images/hero-4-1600.jpg 1600w',
            sizes: HERO_SIZES,
          },
        ],
        onSlideActivated: function (index) {
          if (liveRegion) {
            liveRegion.textContent = 'Slide ' + (index + 1) + ' of 4: ' + HERO_CAPTIONS[index];
          }
        },
      });
    }
  }

  /* -------------------------------------------------------------------------- */
  /* Services Section                                                           */
  /* -------------------------------------------------------------------------- */
  function setupServicesSection() {
    var SERVICE_SLIDE_SIZES =
      '(min-width: 1200px) 544px, (min-width: 1024px) calc(50vw - 56px), (min-width: 640px) calc(100vw - 48px), calc(100vw - 40px)';

    var configs = [
      {
        slotId: 'service-slideshow-01',
        indicatorsSel: '[data-testid="service-indicators-01"]',
        staggerOffsetMs: 750,
        slides: [
          {
            src: 'images/shingles-1.jpg',
            webpSrcSet: 'images/shingles-1-900.webp 900w, images/shingles-1-1280.webp 1280w, images/shingles-1-1600.webp 1600w',
            jpegSrcSet: 'images/shingles-1-900.jpg 900w, images/shingles-1-1280.jpg 1280w, images/shingles-1-1600.jpg 1600w',
            sizes: SERVICE_SLIDE_SIZES,
          },
          {
            src: 'images/shingles-2-1280.jpg',
            webpSrcSet: 'images/shingles-2-900.webp 900w, images/shingles-2-1280.webp 1280w',
            jpegSrcSet: 'images/shingles-2-900.jpg 900w, images/shingles-2-1280.jpg 1280w',
            sizes: SERVICE_SLIDE_SIZES,
          },
          {
            src: 'images/shingles-3.jpg',
            webpSrcSet: 'images/shingles-3-900.webp 900w, images/shingles-3-1280.webp 1280w, images/shingles-3-1600.webp 1600w',
            jpegSrcSet: 'images/shingles-3-900.jpg 900w, images/shingles-3-1280.jpg 1280w, images/shingles-3-1600.jpg 1600w',
            sizes: SERVICE_SLIDE_SIZES,
          },
          {
            src: 'images/shingles-4.jpg',
            webpSrcSet: 'images/shingles-4-900.webp 900w, images/shingles-4-1280.webp 1280w, images/shingles-4-1600.webp 1600w',
            jpegSrcSet: 'images/shingles-4-900.jpg 900w, images/shingles-4-1280.jpg 1280w, images/shingles-4-1600.jpg 1600w',
            sizes: SERVICE_SLIDE_SIZES,
          },
        ],
      },
      {
        slotId: 'service-slideshow-02',
        indicatorsSel: '[data-testid="service-indicators-02"]',
        staggerOffsetMs: 1500,
        slides: [
          {
            src: 'images/stone-coated-4.jpg',
            webpSrcSet: 'images/stone-coated-4-900.webp 900w, images/stone-coated-4-1600.webp 1280w',
            jpegSrcSet: 'images/stone-coated-4-900.jpg 900w, images/stone-coated-4-1600.jpg 1280w',
            sizes: SERVICE_SLIDE_SIZES,
          },
          {
            src: 'images/stone-coated-2.jpg',
            webpSrcSet: 'images/stone-coated-2-900.webp 900w, images/stone-coated-2-1600.webp 909w',
            jpegSrcSet: 'images/stone-coated-2-900.jpg 900w, images/stone-coated-2-1600.jpg 909w',
            sizes: SERVICE_SLIDE_SIZES,
          },
          {
            src: 'images/stone-coated-3.jpg',
            webpSrcSet: 'images/stone-coated-3-900.webp 900w, images/stone-coated-3-1600.webp 986w',
            jpegSrcSet: 'images/stone-coated-3-900.jpg 900w, images/stone-coated-3-1600.jpg 986w',
            sizes: SERVICE_SLIDE_SIZES,
          },
          {
            src: 'images/stone-coated-1.jpg',
            webpSrcSet: 'images/stone-coated-1-900.webp 900w, images/stone-coated-1-1600.webp 918w',
            jpegSrcSet: 'images/stone-coated-1-900.jpg 900w, images/stone-coated-1-1600.jpg 918w',
            sizes: SERVICE_SLIDE_SIZES,
          },
        ],
      },
      {
        slotId: 'service-slideshow-03',
        indicatorsSel: '[data-testid="service-indicators-03"]',
        staggerOffsetMs: 2250,
        activeCaptionClass: 'hero-caption--active',
        slides: [
          {
            src: 'images/gutter-install-1024.jpg',
            webpSrcSet: 'images/gutter-install-900.webp 900w, images/gutter-install-1024.webp 1024w',
            jpegSrcSet: 'images/gutter-install-900.jpg 900w, images/gutter-install-1024.jpg 1024w',
            sizes: SERVICE_SLIDE_SIZES,
          },
          {
            src: 'images/gutter-colours-1600.jpg',
            webpSrcSet: 'images/gutter-colours-900.webp 900w, images/gutter-colours-1600.webp 1600w',
            jpegSrcSet: 'images/gutter-colours-900.jpg 900w, images/gutter-colours-1600.jpg 1600w',
            sizes: SERVICE_SLIDE_SIZES,
          },
        ],
      },
      {
        slotId: 'service-slideshow-04',
        indicatorsSel: '[data-testid="service-indicators-04"]',
        staggerOffsetMs: 3000,
        slides: [
          {
            src: 'images/ceiling-1.jpg',
            webpSrcSet: 'images/ceiling-1-900.webp 768w',
            jpegSrcSet: 'images/ceiling-1-900.jpg 768w',
            sizes: SERVICE_SLIDE_SIZES,
          },
          {
            src: 'images/ceiling-2.jpg',
            webpSrcSet: 'images/ceiling-2-900.webp 684w',
            jpegSrcSet: 'images/ceiling-2-900.jpg 684w',
            sizes: SERVICE_SLIDE_SIZES,
          },
          {
            src: 'images/ceiling-3.jpg',
            webpSrcSet: 'images/ceiling-3-900.webp 768w',
            jpegSrcSet: 'images/ceiling-3-900.jpg 768w',
            sizes: SERVICE_SLIDE_SIZES,
          },
        ],
      },
    ];

    configs.forEach(function (cfg, idx) {
      var containerEl = document.getElementById(cfg.slotId);
      var indicatorsRoot = document.querySelector(cfg.indicatorsSel);
      if (containerEl) {
        createRightwardSlideshow({
          containerEl: containerEl,
          indicatorsRootEl: indicatorsRoot,
          preloadGroup: 'services',
          preloadSubPriorityOffset: idx,
          staggerOffsetMs: cfg.staggerOffsetMs,
          activeSlideClass: 'hero-slide--active',
          underSlideClass: 'hero-slide--under',
          activeIndicatorClass: 'service-indicator-line--active',
          activeCaptionClass: cfg.activeCaptionClass || null,
          eagerFirstSlide: false,
          slides: cfg.slides,
        });
      }
    });

    /* Scroll reveal on service rows */
    var sectionEl = document.getElementById('services');
    if (sectionEl && gsapRef && ScrollTriggerRef) {
      var rows = sectionEl.querySelectorAll('.service-row');
      var reduced = isReducedMotionPreferred();
      rows.forEach(function (row) {
        var divider = row.querySelector('.service-row-divider');
        var textBlock = row.querySelector('.service-text-block');
        var targets = [divider, textBlock].filter(Boolean);
        if (targets.length === 0) return;

        if (reduced) {
          gsapRef.fromTo(
            targets,
            { opacity: 0 },
            {
              opacity: 1,
              duration: 0.25,
              ease: 'power1.out',
              scrollTrigger: { trigger: row, start: 'top 85%', once: true },
            }
          );
        } else {
          gsapRef.set(targets, { opacity: 0, y: 14, force3D: true });
          ScrollTriggerRef.create({
            trigger: row,
            start: 'top 85%',
            once: true,
            onEnter: function () {
              gsapRef.to(targets, {
                opacity: 1,
                duration: 0.68,
                stagger: 0.05,
                ease: 'power1.out',
                overwrite: 'auto',
              });
              gsapRef.to(targets, {
                y: 0,
                duration: 0.72,
                stagger: 0.05,
                ease: 'power2.out',
                force3D: true,
                overwrite: 'auto',
                clearProps: 'transform,willChange',
              });
            },
          });
        }
      });
    }
  }

  /* -------------------------------------------------------------------------- */
  /* PhotoPlaceholder Registration (Crocotile & Tork)                           */
  /* -------------------------------------------------------------------------- */
  function setupPhotoPlaceholders() {
    var figures = document.querySelectorAll('figure[data-post-load-image]');
    figures.forEach(function (figureEl, index) {
      var imgEl = figureEl.querySelector('img');
      if (!imgEl) return;

      var markLoaded = function () {
        figureEl.dataset.photoLoaded = 'true';
        figureEl.dataset.photoSkeletonIdle = 'true';
        markFrameMediaLoaded(figureEl);
      };

      if (imgEl.getAttribute('src') && imgEl.complete && imgEl.naturalWidth > 0) {
        markLoaded();
        loadAndDecodeImage(imgEl);
      } else {
        var src = imgEl.getAttribute('src') || imgEl.dataset.src;
        if (src) {
          registerPostLoadImage(
            imgEl,
            'materials',
            {
              src: src,
              webpSrcSet: imgEl.dataset.webpSrcset || undefined,
              jpegSrcSet: imgEl.dataset.jpegSrcset || undefined,
              sizes: imgEl.getAttribute('sizes') || undefined,
              onDecoded: markLoaded,
              onError: markLoaded,
            },
            index
          );
        }
      }

      imgEl.addEventListener('load', function () {
        if (!imgEl.getAttribute('src')) return;
        loadAndDecodeImage(imgEl).then(markLoaded);
      });
      imgEl.addEventListener('error', markLoaded);
    });
  }

  /* -------------------------------------------------------------------------- */
  /* Permanently Mounted Segmented Pill Helper                                  */
  /* -------------------------------------------------------------------------- */
  function bindSegmentedPill(opts) {
    var pillEl = opts.pillEl;
    var animClass = opts.animClass;
    var getActiveBtn = opts.getActiveBtn;

    function updatePillPosition(animate) {
      var targetBtn = getActiveBtn();
      if (!targetBtn || !pillEl) return;
      var x = targetBtn.offsetLeft;
      var width = targetBtn.offsetWidth;

      if (!animate) {
        pillEl.classList.remove(animClass);
        pillEl.style.width = width + 'px';
        pillEl.style.transform = 'translateX(' + x + 'px) translateZ(0)';
        void pillEl.offsetWidth;
        pillEl.classList.add(animClass);
      } else {
        pillEl.classList.add(animClass);
        pillEl.style.width = width + 'px';
        pillEl.style.transform = 'translateX(' + x + 'px) translateZ(0)';
      }
    }

    updatePillPosition(false);
    var pillRafId = 0;
    var lastPillViewportWidth = window.innerWidth;
    window.addEventListener(
      'resize',
      function () {
        var w = window.innerWidth;
        if (w === lastPillViewportWidth) return;
        lastPillViewportWidth = w;
        if (pillRafId) return;
        pillRafId = window.requestAnimationFrame(function () {
          pillRafId = 0;
          updatePillPosition(false);
        });
      },
      { passive: true }
    );
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        updatePillPosition(false);
      });
    }

    return updatePillPosition;
  }

  /* -------------------------------------------------------------------------- */
  /* Materials Section                                                          */
  /* -------------------------------------------------------------------------- */
  function setupMaterialsSection() {
    var sectionEl = document.getElementById('materials');
    var tablistEl = document.getElementById('materials-tablist');
    var shinglesTab = document.getElementById('tab-shingles');
    var stoneTab = document.getElementById('tab-stone-coated');
    var pillEl = document.getElementById('materials-pill');
    var shinglesPanel = document.getElementById('panel-shingles');
    var stonePanel = document.getElementById('panel-stone-coated');
    if (!sectionEl || !shinglesTab || !stoneTab || !pillEl || !shinglesPanel || !stonePanel) return;

    var shinglesInner = shinglesPanel.querySelector('.materials-tabpanel-inner');
    var stoneInner = stonePanel.querySelector('.materials-tabpanel-inner');

    var STONE_COATED_PATTERN_SIZES =
      '(min-width: 1200px) 544px, (min-width: 768px) calc(50vw - 44px), calc(100vw - 40px)';

    /* Stone-coated Pattern Slideshows */
    var shakeCtrl = createRightwardSlideshow({
      containerEl: document.getElementById('pattern-slideshow-shake'),
      indicatorsRootEl: document.querySelector('[data-testid="stone-coated-pattern-indicators-shake"]'),
      preloadGroup: 'materials',
      preloadSubPriorityOffset: 10,
      staggerOffsetMs: 250,
      activeSlideClass: 'hero-slide--active',
      underSlideClass: 'hero-slide--under',
      activeIndicatorClass: 'service-indicator-line--active',
      eagerFirstSlide: false,
      isActiveTab: false,
      enableKeyboard: true,
      slides: [
        {
          src: 'images/stone-shake-1-1280.jpg',
          webpSrcSet: 'images/stone-shake-1-900.webp 900w, images/stone-shake-1-1280.webp 1280w',
          jpegSrcSet: 'images/stone-shake-1-900.jpg 900w, images/stone-shake-1-1280.jpg 1280w',
          sizes: STONE_COATED_PATTERN_SIZES,
        },
        {
          src: 'images/stone-shake-2-1280.jpg',
          webpSrcSet: 'images/stone-shake-2-900.webp 900w, images/stone-shake-2-1280.webp 1280w',
          jpegSrcSet: 'images/stone-shake-2-900.jpg 900w, images/stone-shake-2-1280.jpg 1280w',
          sizes: STONE_COATED_PATTERN_SIZES,
        },
        {
          src: 'images/stone-shake-3-1280.jpg',
          webpSrcSet: 'images/stone-shake-3-900.webp 900w, images/stone-shake-3-1280.webp 1280w',
          jpegSrcSet: 'images/stone-shake-3-900.jpg 900w, images/stone-shake-3-1280.jpg 1280w',
          sizes: STONE_COATED_PATTERN_SIZES,
        },
      ],
      onSlideActivated: function (idx) {
        var alts = [
          'Stone-coated shake variant \u2014 Dual Grey',
          'Stone-coated shake variant \u2014 Dual Red',
          'Stone-coated shake variant \u2014 Dual Brown',
        ];
        var live = document.querySelector('#pattern-slideshow-shake [data-slideshow-live]');
        if (live) live.textContent = alts[idx] || '';
      },
    });

    var shinglesCtrl = createRightwardSlideshow({
      containerEl: document.getElementById('pattern-slideshow-shingles'),
      indicatorsRootEl: document.querySelector('[data-testid="stone-coated-pattern-indicators-shingles"]'),
      preloadGroup: 'materials',
      preloadSubPriorityOffset: 15,
      staggerOffsetMs: 1850,
      activeSlideClass: 'hero-slide--active',
      underSlideClass: 'hero-slide--under',
      activeIndicatorClass: 'service-indicator-line--active',
      eagerFirstSlide: false,
      isActiveTab: false,
      enableKeyboard: true,
      slides: [
        {
          src: 'images/stone-shingles-1-1023.jpg',
          webpSrcSet: 'images/stone-shingles-1-900.webp 900w, images/stone-shingles-1-1023.webp 1023w',
          jpegSrcSet: 'images/stone-shingles-1-900.jpg 900w, images/stone-shingles-1-1023.jpg 1023w',
          sizes: STONE_COATED_PATTERN_SIZES,
        },
        {
          src: 'images/stone-shingles-2-1023.jpg',
          webpSrcSet: 'images/stone-shingles-2-900.webp 900w, images/stone-shingles-2-1023.webp 1023w',
          jpegSrcSet: 'images/stone-shingles-2-900.jpg 900w, images/stone-shingles-2-1023.jpg 1023w',
          sizes: STONE_COATED_PATTERN_SIZES,
        },
        {
          src: 'images/stone-shingles-3-1023.jpg',
          webpSrcSet: 'images/stone-shingles-3-900.webp 900w, images/stone-shingles-3-1023.webp 1023w',
          jpegSrcSet: 'images/stone-shingles-3-900.jpg 900w, images/stone-shingles-3-1023.jpg 1023w',
          sizes: STONE_COATED_PATTERN_SIZES,
        },
        {
          src: 'images/stone-shingles-4-1023.jpg',
          webpSrcSet: 'images/stone-shingles-4-900.webp 900w, images/stone-shingles-4-1023.webp 1023w',
          jpegSrcSet: 'images/stone-shingles-4-900.jpg 900w, images/stone-shingles-4-1023.jpg 1023w',
          sizes: STONE_COATED_PATTERN_SIZES,
        },
        {
          src: 'images/stone-shingles-5-1023.jpg',
          webpSrcSet: 'images/stone-shingles-5-900.webp 900w, images/stone-shingles-5-1023.webp 1023w',
          jpegSrcSet: 'images/stone-shingles-5-900.jpg 900w, images/stone-shingles-5-1023.jpg 1023w',
          sizes: STONE_COATED_PATTERN_SIZES,
        },
      ],
      onSlideActivated: function (idx) {
        var alts = [
          'Stone-coated shingles variant \u2014 Emerald Green',
          'Stone-coated shingles variant \u2014 Dual Brown',
          'Stone-coated shingles variant \u2014 Monaco Red',
          'Stone-coated shingles variant \u2014 Atlantic Blue',
          'Stone-coated shingles variant \u2014 Granite Black',
        ];
        var live = document.querySelector('#pattern-slideshow-shingles [data-slideshow-live]');
        if (live) live.textContent = alts[idx] || '';
      },
    });

    var activeTab = 'shingles';
    var isAnimating = false;
    var tabHeights = { shingles: 0, 'stone-coated': 0 };
    var minPanelHeight = 0;
    var lastViewportWidth = window.innerWidth;
    var scrollRevealTweens = [];

    function measurePanelHeight(tab) {
      if (window.innerWidth < 768) {
        if (minPanelHeight !== 0) {
          minPanelHeight = 0;
          shinglesPanel.style.minHeight = '';
          stonePanel.style.minHeight = '';
        }
        return;
      }

      var panelEl = tab === 'shingles' ? shinglesPanel : stonePanel;
      var innerEl = tab === 'shingles' ? shinglesInner : stoneInner;
      if (!panelEl || !innerEl) return;

      var computed = window.getComputedStyle(panelEl);
      var paddingTop = parseFloat(computed.paddingTop) || 0;
      var paddingBottom = parseFloat(computed.paddingBottom) || 0;
      var naturalHeight = Math.ceil(innerEl.offsetHeight + paddingTop + paddingBottom);

      if (naturalHeight > 0) {
        tabHeights[tab] = naturalHeight;
        var taller = Math.max(tabHeights.shingles, tabHeights['stone-coated']);
        if (taller !== minPanelHeight) {
          minPanelHeight = taller;
          shinglesPanel.style.minHeight = taller + 'px';
          stonePanel.style.minHeight = taller + 'px';
        }
      }
    }

    measurePanelHeight('shingles');
    var matResizeRafId = 0;
    window.addEventListener(
      'resize',
      function () {
        var currentWidth = window.innerWidth;
        if (currentWidth === lastViewportWidth) return;
        lastViewportWidth = currentWidth;
        var other = activeTab === 'shingles' ? 'stone-coated' : 'shingles';
        tabHeights[other] = 0;
        if (matResizeRafId) return;
        matResizeRafId = window.requestAnimationFrame(function () {
          matResizeRafId = 0;
          measurePanelHeight(activeTab);
        });
      },
      { passive: true }
    );
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        measurePanelHeight(activeTab);
      });
    }

    /* Initial ScrollTrigger reveals on Shingles text blocks */
    if (gsapRef && ScrollTriggerRef) {
      var reducedInit = isReducedMotionPreferred();
      var brandArticles = shinglesPanel.querySelectorAll('.material-brand-article');
      brandArticles.forEach(function (article) {
        var textCol = article.querySelector('.material-brand-text');
        if (!textCol) return;
        if (reducedInit) {
          var t = gsapRef.fromTo(
            textCol,
            { opacity: 0 },
            {
              opacity: 1,
              duration: 0.25,
              ease: 'power1.out',
              scrollTrigger: { trigger: article, start: 'top 85%', once: true },
            }
          );
          if (t.scrollTrigger) scrollRevealTweens.push(t.scrollTrigger);
        } else {
          gsapRef.set(textCol, { opacity: 0, y: 14, force3D: true });
          var st = ScrollTriggerRef.create({
            trigger: article,
            start: 'top 85%',
            once: true,
            onEnter: function () {
              gsapRef.to(textCol, {
                opacity: 1,
                duration: 0.68,
                ease: 'power1.out',
                overwrite: 'auto',
              });
              gsapRef.to(textCol, {
                y: 0,
                duration: 0.72,
                ease: 'power2.out',
                force3D: true,
                overwrite: 'auto',
                clearProps: 'transform,willChange',
              });
            },
          });
          scrollRevealTweens.push(st);
        }
      });
    }

    var updatePill = bindSegmentedPill({
      pillEl: pillEl,
      animClass: 'materials-segmented-pill--animated',
      getActiveBtn: function () {
        return activeTab === 'shingles' ? shinglesTab : stoneTab;
      },
    });

    function commitPanelSwitch(nextTab, direction) {
      var isShingles = nextTab === 'shingles';
      var activePanelEl = isShingles ? shinglesPanel : stonePanel;
      var inactivePanelEl = isShingles ? stonePanel : shinglesPanel;

      inactivePanelEl.style.display = 'none';
      inactivePanelEl.setAttribute('aria-hidden', 'true');
      activePanelEl.style.display = 'block';
      activePanelEl.setAttribute('aria-hidden', 'false');

      shakeCtrl.setActiveTab(!isShingles);
      shinglesCtrl.setActiveTab(!isShingles);
      shakeCtrl.setTabIndex(!isShingles ? 0 : -1);
      shinglesCtrl.setTabIndex(!isShingles ? 0 : -1);

      measurePanelHeight(nextTab);

      scrollRevealTweens.forEach(function (st) {
        st.kill(false);
      });
      scrollRevealTweens.length = 0;

      var reduced = isReducedMotionPreferred();
      if (gsapRef && !reduced && direction !== null) {
        var inactiveItems = inactivePanelEl.querySelectorAll('.material-stagger-item');
        gsapRef.killTweensOf(inactivePanelEl);
        gsapRef.killTweensOf(inactiveItems);
        gsapRef.set(inactivePanelEl, { opacity: 0, x: 0 });
        if (inactiveItems.length > 0) {
          gsapRef.set(inactiveItems, { clearProps: 'transform,opacity,willChange' });
        }

        var staggerItems = activePanelEl.querySelectorAll('.material-stagger-item');
        gsapRef.killTweensOf(activePanelEl);
        gsapRef.killTweensOf(staggerItems);

        gsapRef.fromTo(
          activePanelEl,
          { opacity: 1, x: direction * 16, force3D: true },
          {
            opacity: 1,
            x: 0,
            duration: 0.28,
            ease: 'power2.out',
            force3D: true,
            clearProps: 'transform',
            onComplete: function () {
              isAnimating = false;
            },
          }
        );

        if (staggerItems.length > 0) {
          gsapRef.fromTo(
            staggerItems,
            { opacity: 0, y: 10, force3D: true },
            {
              opacity: 1,
              y: 0,
              duration: 0.45,
              stagger: 0.05,
              ease: 'power2.out',
              force3D: true,
              clearProps: 'transform,willChange',
            }
          );
        }
      } else {
        if (gsapRef) {
          gsapRef.set(activePanelEl, { clearProps: 'transform,opacity' });
          var items = activePanelEl.querySelectorAll('.material-stagger-item');
          if (items.length > 0) gsapRef.set(items, { clearProps: 'transform,opacity,willChange' });
        }
        isAnimating = false;
      }

      if (ScrollTriggerRef) ScrollTriggerRef.refresh();
    }

    function triggerTabSwitch(nextTab, moveFocus) {
      if (nextTab === activeTab || isAnimating) return;

      var currentPanel = activeTab === 'shingles' ? shinglesPanel : stonePanel;
      activeTab = nextTab;

      var isShingles = nextTab === 'shingles';
      shinglesTab.setAttribute('aria-selected', isShingles ? 'true' : 'false');
      shinglesTab.tabIndex = isShingles ? 0 : -1;
      shinglesTab.classList.toggle('materials-tab-btn--active', isShingles);
      shinglesTab.classList.toggle('materials-tab-btn--inactive', !isShingles);

      stoneTab.setAttribute('aria-selected', !isShingles ? 'true' : 'false');
      stoneTab.tabIndex = !isShingles ? 0 : -1;
      stoneTab.classList.toggle('materials-tab-btn--active', !isShingles);
      stoneTab.classList.toggle('materials-tab-btn--inactive', isShingles);

      updatePill(!isReducedMotionPreferred());
      if (moveFocus) {
        (isShingles ? shinglesTab : stoneTab).focus();
      }

      if (!gsapRef || isReducedMotionPreferred()) {
        gsapRef && gsapRef.killTweensOf(currentPanel);
        if (gsapRef) {
          gsapRef.set(currentPanel, { clearProps: 'transform,opacity' });
        }
        commitPanelSwitch(nextTab, null);
        return;
      }

      isAnimating = true;
      var direction = nextTab === 'stone-coated' ? 1 : -1;
      var currentItems = currentPanel.querySelectorAll('.material-stagger-item');
      gsapRef.killTweensOf(currentPanel);
      gsapRef.killTweensOf(currentItems);

      gsapRef.to(currentPanel, {
        opacity: 0,
        x: -direction * 12,
        duration: 0.14,
        ease: 'power2.out',
        onComplete: function () {
          commitPanelSwitch(nextTab, direction);
        },
      });
    }

    shinglesTab.addEventListener('click', function () {
      triggerTabSwitch('shingles', false);
    });
    stoneTab.addEventListener('click', function () {
      triggerTabSwitch('stone-coated', false);
    });

    if (tablistEl) {
      tablistEl.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          triggerTabSwitch(activeTab === 'shingles' ? 'stone-coated' : 'shingles', true);
        } else if (e.key === 'Home') {
          e.preventDefault();
          triggerTabSwitch('shingles', true);
        } else if (e.key === 'End') {
          e.preventDefault();
          triggerTabSwitch('stone-coated', true);
        }
      });
    }
  }

  /* -------------------------------------------------------------------------- */
  /* How We Work Section                                                        */
  /* -------------------------------------------------------------------------- */
  function setupHowWeWorkSection() {
    var sectionEl = document.getElementById('how-we-work');
    if (!sectionEl || !gsapRef || !ScrollTriggerRef) return;

    var items = sectionEl.querySelectorAll('.how-step-item');
    if (isReducedMotionPreferred()) {
      gsapRef.set(items, { opacity: 1, y: 0 });
      return;
    }

    gsapRef.set(items, { opacity: 0, y: 14, force3D: true });
    ScrollTriggerRef.create({
      trigger: sectionEl,
      start: 'top 85%',
      once: true,
      onEnter: function () {
        gsapRef.to(items, {
          opacity: 1,
          duration: 0.68,
          stagger: 0.05,
          ease: 'power1.out',
          overwrite: 'auto',
        });
        gsapRef.to(items, {
          y: 0,
          duration: 0.72,
          stagger: 0.05,
          ease: 'power2.out',
          force3D: true,
          overwrite: 'auto',
          clearProps: 'transform,willChange',
        });
      },
    });
  }

  /* -------------------------------------------------------------------------- */
  /* Our Work (Gallery) Section                                                 */
  /* -------------------------------------------------------------------------- */
  function setupOurWorkSection() {
    var sectionEl = document.getElementById('our-work');
    var tablistEl = document.getElementById('our-work-tablist');
    var slopedTab = document.getElementById('tab-gallery-sloped');
    var flatTab = document.getElementById('tab-gallery-flat');
    var pillEl = document.getElementById('our-work-pill');
    var gridEl = document.getElementById('panel-gallery-items');
    var slopedPane = document.getElementById('our-work-pane-sloped');
    var flatPane = document.getElementById('our-work-pane-flat');

    if (!sectionEl || !slopedTab || !flatTab || !pillEl || !gridEl || !slopedPane || !flatPane) return;

    var GALLERY_SLIDE_SIZES =
      '(max-width: 639px) calc(100vw - 40px), (max-width: 1023px) min(calc(100vw - 48px), 64vh), min(calc(100vw - 64px), 64vh)';

    var slopedCtrl = createRightwardSlideshow({
      containerEl: document.getElementById('our-work-slideshow-sloped'),
      preloadGroup: 'our-work',
      preloadSubPriorityOffset: 0,
      staggerOffsetMs: 400,
      activeSlideClass: 'hero-slide--active',
      underSlideClass: 'hero-slide--under',
      activeIndicatorClass: 'service-indicator-line--active',
      eagerFirstSlide: false,
      isActiveTab: true,
      enableKeyboard: true,
      slides: [
        {
          src: 'images/work-sloped-1-1600.jpg',
          webpSrcSet: 'images/work-sloped-1-900.webp 900w, images/work-sloped-1-1280.webp 1280w, images/work-sloped-1-1600.webp 1600w',
          jpegSrcSet: 'images/work-sloped-1-900.jpg 900w, images/work-sloped-1-1280.jpg 1280w, images/work-sloped-1-1600.jpg 1600w',
          sizes: GALLERY_SLIDE_SIZES,
        },
        {
          src: 'images/work-sloped-2-1600.jpg',
          webpSrcSet: 'images/work-sloped-2-900.webp 900w, images/work-sloped-2-1280.webp 1280w, images/work-sloped-2-1600.webp 1600w',
          jpegSrcSet: 'images/work-sloped-2-900.jpg 900w, images/work-sloped-2-1280.jpg 1280w, images/work-sloped-2-1600.jpg 1600w',
          sizes: GALLERY_SLIDE_SIZES,
        },
      ],
      onSlideActivated: function (idx) {
        var alts = [
          'Aerial view of a residential sloped roof with burgundy architectural shingles installed by Lamdec',
          'Green architectural shingle sloped roof installation with dormer and white fascia by Lamdec',
        ];
        var live = document.querySelector('#our-work-slideshow-sloped [data-slideshow-live]');
        if (live) live.textContent = alts[idx] || '';
      },
    });

    var flatCtrl = createRightwardSlideshow({
      containerEl: document.getElementById('our-work-slideshow-flat'),
      preloadGroup: 'our-work',
      preloadSubPriorityOffset: 2,
      staggerOffsetMs: 1100,
      activeSlideClass: 'hero-slide--active',
      underSlideClass: 'hero-slide--under',
      activeIndicatorClass: 'service-indicator-line--active',
      eagerFirstSlide: false,
      isActiveTab: false,
      enableKeyboard: true,
      slides: [
        {
          src: 'images/work-flat-1-960.jpg',
          webpSrcSet: 'images/work-flat-1-900.webp 900w, images/work-flat-1-960.webp 960w',
          jpegSrcSet: 'images/work-flat-1-900.jpg 900w, images/work-flat-1-960.jpg 960w',
          sizes: GALLERY_SLIDE_SIZES,
        },
        {
          src: 'images/work-flat-2-1200.jpg',
          webpSrcSet: 'images/work-flat-2-900.webp 900w, images/work-flat-2-1200.webp 1200w',
          jpegSrcSet: 'images/work-flat-2-900.jpg 900w, images/work-flat-2-1200.jpg 1200w',
          sizes: GALLERY_SLIDE_SIZES,
        },
      ],
      onSlideActivated: function (idx) {
        var alts = [
          'Flat roof conversion with dark architectural shingles and open GI steel truss work by Lamdec',
          'Completed flat roof conversion with steel truss overhang, dormers, and dark brown stone-coated roofing by Lamdec',
        ];
        var live = document.querySelector('#our-work-slideshow-flat [data-slideshow-live]');
        if (live) live.textContent = alts[idx] || '';
      },
    });

    var activeTab = 'sloped';
    var tabHeights = { sloped: 0, flat: 0 };
    var minGridHeight = 0;
    var lastViewportWidth = window.innerWidth;

    function measureGridHeight(tab) {
      var prevMinHeight = gridEl.style.minHeight;
      var needsReset = Boolean(prevMinHeight && prevMinHeight !== '0px');
      if (needsReset) gridEl.style.minHeight = '0px';
      var naturalHeight = Math.ceil(gridEl.offsetHeight);
      if (needsReset) gridEl.style.minHeight = prevMinHeight;

      if (naturalHeight > 0) {
        tabHeights[tab] = naturalHeight;
        var taller = Math.max(tabHeights.sloped, tabHeights.flat);
        if (taller !== minGridHeight) {
          minGridHeight = taller;
          gridEl.style.minHeight = taller + 'px';
        }
      }
    }

    measureGridHeight('sloped');
    var galleryResizeRafId = 0;
    window.addEventListener(
      'resize',
      function () {
        var currentWidth = window.innerWidth;
        if (currentWidth === lastViewportWidth) return;
        lastViewportWidth = currentWidth;
        var other = activeTab === 'sloped' ? 'flat' : 'sloped';
        tabHeights[other] = 0;
        if (galleryResizeRafId) return;
        galleryResizeRafId = window.requestAnimationFrame(function () {
          galleryResizeRafId = 0;
          measureGridHeight(activeTab);
        });
      },
      { passive: true }
    );
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        measureGridHeight(activeTab);
      });
    }

    if (gsapRef && ScrollTriggerRef) {
      var headerItems = sectionEl.querySelectorAll('.gallery-header-reveal');
      if (headerItems.length > 0) {
        if (isReducedMotionPreferred()) {
          gsapRef.fromTo(
            headerItems,
            { opacity: 0 },
            {
              opacity: 1,
              duration: 0.25,
              ease: 'power1.out',
              scrollTrigger: { trigger: gridEl, start: 'top 85%', once: true },
            }
          );
        } else {
          gsapRef.set(headerItems, { opacity: 0, y: 14, force3D: true });
          ScrollTriggerRef.create({
            trigger: gridEl,
            start: 'top 85%',
            once: true,
            onEnter: function () {
              gsapRef.to(headerItems, {
                opacity: 1,
                duration: 0.68,
                stagger: 0.05,
                ease: 'power1.out',
                overwrite: 'auto',
              });
              gsapRef.to(headerItems, {
                y: 0,
                duration: 0.72,
                stagger: 0.05,
                ease: 'power2.out',
                force3D: true,
                overwrite: 'auto',
                clearProps: 'transform,willChange',
              });
            },
          });
        }
      }
    }

    var updatePill = bindSegmentedPill({
      pillEl: pillEl,
      animClass: 'our-work-segmented-pill--animated',
      getActiveBtn: function () {
        return activeTab === 'sloped' ? slopedTab : flatTab;
      },
    });

    function triggerTabSwitch(nextTab, moveFocus) {
      if (nextTab === activeTab) return;
      activeTab = nextTab;
      var isSloped = nextTab === 'sloped';

      slopedTab.setAttribute('aria-selected', isSloped ? 'true' : 'false');
      slopedTab.tabIndex = isSloped ? 0 : -1;
      slopedTab.classList.toggle('our-work-tab-btn--active', isSloped);
      slopedTab.classList.toggle('our-work-tab-btn--inactive', !isSloped);

      flatTab.setAttribute('aria-selected', !isSloped ? 'true' : 'false');
      flatTab.tabIndex = !isSloped ? 0 : -1;
      flatTab.classList.toggle('our-work-tab-btn--active', !isSloped);
      flatTab.classList.toggle('our-work-tab-btn--inactive', isSloped);

      gridEl.setAttribute(
        'aria-labelledby',
        isSloped ? 'tab-gallery-sloped' : 'tab-gallery-flat'
      );

      slopedPane.dataset.activeTab = isSloped ? 'true' : 'false';
      slopedPane.setAttribute('aria-hidden', isSloped ? 'false' : 'true');
      slopedPane.style.display = isSloped ? 'block' : 'none';
      slopedPane.style.opacity = isSloped ? '1' : '0';
      slopedPane.style.pointerEvents = isSloped ? 'auto' : 'none';
      slopedPane.classList.toggle('our-work-tab-pane--active', isSloped);
      slopedPane.classList.toggle('our-work-tab-pane--inactive', !isSloped);

      flatPane.dataset.activeTab = !isSloped ? 'true' : 'false';
      flatPane.setAttribute('aria-hidden', !isSloped ? 'false' : 'true');
      flatPane.style.display = !isSloped ? 'block' : 'none';
      flatPane.style.opacity = !isSloped ? '1' : '0';
      flatPane.style.pointerEvents = !isSloped ? 'auto' : 'none';
      flatPane.classList.toggle('our-work-tab-pane--active', !isSloped);
      flatPane.classList.toggle('our-work-tab-pane--inactive', isSloped);

      slopedCtrl.setActiveTab(isSloped);
      flatCtrl.setActiveTab(!isSloped);
      slopedCtrl.setTabIndex(isSloped ? 0 : -1);
      flatCtrl.setTabIndex(!isSloped ? 0 : -1);

      measureGridHeight(nextTab);
      updatePill(!isReducedMotionPreferred());

      if (moveFocus) {
        (isSloped ? slopedTab : flatTab).focus();
      }
    }

    slopedTab.addEventListener('click', function () {
      triggerTabSwitch('sloped', false);
    });
    flatTab.addEventListener('click', function () {
      triggerTabSwitch('flat', false);
    });
    if (tablistEl) {
      tablistEl.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          triggerTabSwitch(activeTab === 'sloped' ? 'flat' : 'sloped', true);
        } else if (e.key === 'Home') {
          e.preventDefault();
          triggerTabSwitch('sloped', true);
        } else if (e.key === 'End') {
          e.preventDefault();
          triggerTabSwitch('flat', true);
        }
      });
    }
  }

  /* -------------------------------------------------------------------------- */
  /* Locations Section                                                          */
  /* -------------------------------------------------------------------------- */
  function setupLocationsSection() {
    var sectionEl = document.getElementById('locations');
    var tablistEl = document.getElementById('locations-tablist');
    var malappuramTab = document.getElementById('tab-office-malappuram');
    var nadapuramTab = document.getElementById('tab-office-nadapuram');
    var pillEl = document.getElementById('locations-pill');
    var panelEl = document.getElementById('panel-office-location');
    var detailsCol = document.getElementById('locations-details-col');
    var mapCardEl = document.getElementById('locations-map-card');
    var mapSkeletonEl = document.getElementById('locations-map-skeleton');
    var officeNameEl = document.getElementById('loc-office-name');
    var officeAddressEl = document.getElementById('loc-office-address');
    var officePhoneEl = document.getElementById('loc-office-phone');
    var officeMapsLinkEl = document.getElementById('loc-office-maps-link');
    var mapQueryEl = document.getElementById('loc-map-query');
    var mapCityEl = document.getElementById('loc-map-city');
    var malappuramIframe = document.getElementById('location-map-malappuram');
    var nadapuramIframe = document.getElementById('location-map-nadapuram');

    if (
      !sectionEl ||
      !malappuramTab ||
      !nadapuramTab ||
      !pillEl ||
      !panelEl ||
      !detailsCol ||
      !malappuramIframe ||
      !nadapuramIframe
    ) {
      return;
    }

    var iframeMap = {
      malappuram: malappuramIframe,
      nadapuram: nadapuramIframe,
    };
    var loadedMaps = { malappuram: false, nadapuram: false };
    var activeTab = 'malappuram';
    var activeMapTab = 'malappuram';
    var isAnimating = false;
    var tabHeights = { malappuram: 0, nadapuram: 0 };
    var minPanelHeight = 0;
    var lastViewportWidth = window.innerWidth;

    function syncMapState() {
      ['malappuram', 'nadapuram'].forEach(function (officeId) {
        var iframe = iframeMap[officeId];
        var isActiveMap = activeMapTab === officeId;
        var isLoaded = Boolean(loadedMaps[officeId]);

        iframe.dataset.loaded = isLoaded ? 'true' : 'false';
        iframe.setAttribute('aria-hidden', isActiveMap ? 'false' : 'true');
        iframe.tabIndex = isActiveMap ? 0 : -1;

        iframe.classList.toggle('location-map-iframe--active', isActiveMap);
        iframe.classList.toggle('location-map-iframe--inactive', !isActiveMap);
        iframe.classList.toggle('location-map-iframe--visible', isActiveMap && isLoaded);
        iframe.classList.toggle('location-map-iframe--hidden', !(isActiveMap && isLoaded));
      });

      if (mapSkeletonEl) {
        var activeLoaded = Boolean(loadedMaps[activeMapTab]);
        mapSkeletonEl.dataset.photoLoaded = activeLoaded ? 'true' : 'false';
        if (activeLoaded) {
          completeSkeletonHandoff(mapSkeletonEl);
        }
      }
    }

    OFFICES_DATA.forEach(function (office, index) {
      var officeId = office.id;
      var iframe = iframeMap[officeId];
      var markLoaded = function () {
        if (!iframe.getAttribute('src') && !loadedMaps[officeId]) {
          /* Wait until src is assigned before marking loaded via DOM events */
        }
        loadedMaps[officeId] = true;
        syncMapState();
      };

      iframe.addEventListener('load', function () {
        if (iframe.getAttribute('src')) markLoaded();
      });
      iframe.addEventListener('error', function () {
        if (iframe.getAttribute('src')) markLoaded();
      });

      registerPostLoadIframe(
        iframe,
        'locations',
        {
          src: buildGoogleMapsEmbedUrl(office.mapQuery),
          onLoaded: markLoaded,
          onError: markLoaded,
        },
        index
      );
    });

    function measurePanelHeight(tab) {
      var prevMinHeight = panelEl.style.minHeight;
      var needsReset = Boolean(prevMinHeight && prevMinHeight !== '0px');
      if (needsReset) panelEl.style.minHeight = '0px';
      var naturalHeight = Math.ceil(panelEl.offsetHeight);
      if (needsReset) panelEl.style.minHeight = prevMinHeight;

      if (naturalHeight > 0) {
        tabHeights[tab] = naturalHeight;
        var taller = Math.max(tabHeights.malappuram, tabHeights.nadapuram);
        if (taller !== minPanelHeight) {
          minPanelHeight = taller;
          panelEl.style.minHeight = taller + 'px';
        }
      }
    }

    measurePanelHeight('malappuram');
    var locResizeRafId = 0;
    window.addEventListener(
      'resize',
      function () {
        var currentWidth = window.innerWidth;
        if (currentWidth === lastViewportWidth) return;
        lastViewportWidth = currentWidth;
        var other = activeTab === 'malappuram' ? 'nadapuram' : 'malappuram';
        tabHeights[other] = 0;
        if (locResizeRafId) return;
        locResizeRafId = window.requestAnimationFrame(function () {
          locResizeRafId = 0;
          measurePanelHeight(activeTab);
        });
      },
      { passive: true }
    );
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        measurePanelHeight(activeTab);
      });
    }

    /* Initial ScrollTrigger reveal on office details */
    if (gsapRef && ScrollTriggerRef) {
      var reducedInit = isReducedMotionPreferred();
      var detailItems = detailsCol.querySelectorAll('.location-detail-item');
      var dividers = detailsCol.querySelectorAll('.location-detail-divider');
      if (reducedInit) {
        gsapRef.fromTo(
          [detailItems, dividers],
          { opacity: 0 },
          {
            opacity: 1,
            duration: 0.25,
            ease: 'power1.out',
            scrollTrigger: { trigger: panelEl, start: 'top 85%', once: true },
          }
        );
      } else {
        gsapRef.set(detailItems, { opacity: 0, y: 14, force3D: true });
        if (dividers.length > 0) gsapRef.set(dividers, { scaleX: 0, force3D: true });
        ScrollTriggerRef.create({
          trigger: panelEl,
          start: 'top 85%',
          once: true,
          onEnter: function () {
            gsapRef.to(detailItems, {
              opacity: 1,
              duration: 0.68,
              stagger: 0.05,
              ease: 'power1.out',
              overwrite: 'auto',
            });
            gsapRef.to(detailItems, {
              y: 0,
              duration: 0.72,
              stagger: 0.05,
              ease: 'power2.out',
              force3D: true,
              overwrite: 'auto',
              clearProps: 'transform,willChange',
            });
            if (dividers.length > 0) {
              gsapRef.to(dividers, {
                scaleX: 1,
                duration: 0.72,
                ease: 'power2.out',
                force3D: true,
                clearProps: 'transform',
              });
            }
          },
        });
      }
    }

    var updatePill = bindSegmentedPill({
      pillEl: pillEl,
      animClass: 'locations-segmented-pill--animated',
      getActiveBtn: function () {
        return activeTab === 'malappuram' ? malappuramTab : nadapuramTab;
      },
    });

    function updateOfficeDetailsDom(office) {
      if (officeNameEl) officeNameEl.textContent = office.officeName;
      if (officeAddressEl) officeAddressEl.textContent = office.address;
      if (officePhoneEl) {
        officePhoneEl.href = office.phoneHref;
        officePhoneEl.setAttribute(
          'aria-label',
          'Call ' + office.officeName + ' on ' + office.phoneDisplay
        );
        officePhoneEl.textContent = 'Call ' + office.phoneDisplay;
      }
      if (officeMapsLinkEl) {
        officeMapsLinkEl.href = buildGoogleMapsSearchUrl(office.address);
      }
      if (mapQueryEl) mapQueryEl.textContent = office.mapQuery;
      if (mapCityEl) mapCityEl.textContent = office.city;
      panelEl.setAttribute('aria-labelledby', 'tab-office-' + office.id);
    }

    function commitOfficeSwitch(nextTab) {
      var office =
        OFFICES_DATA.find(function (o) {
          return o.id === nextTab;
        }) || OFFICES_DATA[0];
      updateOfficeDetailsDom(office);
      measurePanelHeight(nextTab);

      var newItems = detailsCol.querySelectorAll('.location-detail-item');
      var dividers = detailsCol.querySelectorAll('.location-detail-divider');
      if (gsapRef) {
        gsapRef.killTweensOf(detailsCol);
        gsapRef.killTweensOf(newItems);
        gsapRef.killTweensOf(dividers);
      }

      if (gsapRef && !isReducedMotionPreferred() && newItems.length > 0) {
        if (dividers.length > 0) {
          gsapRef.fromTo(
            dividers,
            { scaleX: 0 },
            { scaleX: 1, duration: 0.5, ease: 'power3.out', clearProps: 'transform' }
          );
        }
        gsapRef.fromTo(
          newItems,
          { opacity: 0, x: -24 },
          {
            opacity: 1,
            x: 0,
            duration: 0.5,
            stagger: 0.07,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            onComplete: function () {
              isAnimating = false;
            },
          }
        );
      } else {
        if (gsapRef) {
          if (dividers.length > 0) gsapRef.set(dividers, { clearProps: 'transform,opacity' });
          if (newItems.length > 0) gsapRef.set(newItems, { clearProps: 'transform,opacity' });
        }
        isAnimating = false;
      }
      if (ScrollTriggerRef) ScrollTriggerRef.refresh();
    }

    function triggerTabSwitch(nextTab, moveFocus) {
      if (nextTab === activeTab || isAnimating) return;
      activeTab = nextTab;
      activeMapTab = nextTab;
      syncMapState();
      prioritizeIframe(iframeMap[nextTab]);

      var isMalappuram = nextTab === 'malappuram';
      malappuramTab.setAttribute('aria-selected', isMalappuram ? 'true' : 'false');
      malappuramTab.tabIndex = isMalappuram ? 0 : -1;
      malappuramTab.classList.toggle('locations-tab-btn--active', isMalappuram);
      malappuramTab.classList.toggle('locations-tab-btn--inactive', !isMalappuram);

      nadapuramTab.setAttribute('aria-selected', !isMalappuram ? 'true' : 'false');
      nadapuramTab.tabIndex = !isMalappuram ? 0 : -1;
      nadapuramTab.classList.toggle('locations-tab-btn--active', !isMalappuram);
      nadapuramTab.classList.toggle('locations-tab-btn--inactive', isMalappuram);

      updatePill(!isReducedMotionPreferred());
      if (moveFocus) {
        (isMalappuram ? malappuramTab : nadapuramTab).focus();
      }

      if (!gsapRef || isReducedMotionPreferred()) {
        var items = detailsCol.querySelectorAll('.location-detail-item');
        var divs = detailsCol.querySelectorAll('.location-detail-divider');
        if (gsapRef) {
          gsapRef.killTweensOf(detailsCol);
          gsapRef.killTweensOf(items);
          gsapRef.killTweensOf(divs);
          gsapRef.set(items, { clearProps: 'transform,opacity' });
          gsapRef.set(divs, { clearProps: 'transform,opacity' });
        }
        commitOfficeSwitch(nextTab);
        return;
      }

      isAnimating = true;
      var currentItems = detailsCol.querySelectorAll('.location-detail-item');
      var currentDivs = detailsCol.querySelectorAll('.location-detail-divider');
      gsapRef.killTweensOf(detailsCol);
      gsapRef.killTweensOf(currentItems);
      gsapRef.killTweensOf(currentDivs);

      gsapRef.to(currentItems, {
        opacity: 0,
        duration: 0.15,
        ease: 'power2.out',
        onComplete: function () {
          commitOfficeSwitch(nextTab);
        },
      });
    }

    malappuramTab.addEventListener('click', function () {
      triggerTabSwitch('malappuram', false);
    });
    nadapuramTab.addEventListener('click', function () {
      triggerTabSwitch('nadapuram', false);
    });
    if (tablistEl) {
      tablistEl.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          triggerTabSwitch(activeTab === 'malappuram' ? 'nadapuram' : 'malappuram', true);
        } else if (e.key === 'Home') {
          e.preventDefault();
          triggerTabSwitch('malappuram', true);
        } else if (e.key === 'End') {
          e.preventDefault();
          triggerTabSwitch('nadapuram', true);
        }
      });
    }
  }

  /* -------------------------------------------------------------------------- */
  /* Footer & Privacy Notice Disclosure (mirrors src/components/Footer.tsx)     */
  /* -------------------------------------------------------------------------- */
  var privacyOpenState = false;
  var setPrivacyOpenFn = null;

  function setupFooter() {
    var yearEl = document.getElementById('copyright-year');
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }

    var toggleBtn = document.getElementById('footer-privacy-toggle');
    var chevronEl = document.getElementById('footer-privacy-chevron');
    var panelEl = document.getElementById('footer-privacy-panel');
    var listEl = document.getElementById('footer-privacy-list');
    var policyLink = document.getElementById('footer-privacy-policy-link');

    if (!toggleBtn || !panelEl || !listEl) return;

    function syncPrivacyHeight() {
      var listHeight = listEl.scrollHeight;
      panelEl.style.height = privacyOpenState ? listHeight + 16 + 'px' : '0px';
    }

    function setPrivacyOpen(nextOpen) {
      privacyOpenState = Boolean(nextOpen);
      toggleBtn.setAttribute('aria-expanded', privacyOpenState ? 'true' : 'false');
      if (chevronEl) {
        chevronEl.classList.toggle('footer-privacy-chevron--open', privacyOpenState);
      }
      panelEl.setAttribute('aria-hidden', privacyOpenState ? 'false' : 'true');
      panelEl.classList.toggle('footer-privacy-panel--open', privacyOpenState);
      panelEl.style.opacity = privacyOpenState ? '1' : '0';
      panelEl.style.visibility = privacyOpenState ? 'visible' : 'hidden';
      syncPrivacyHeight();
    }

    setPrivacyOpenFn = setPrivacyOpen;

    toggleBtn.addEventListener('click', function () {
      setPrivacyOpen(!privacyOpenState);
    });

    if (policyLink) {
      policyLink.addEventListener('click', function (e) {
        e.preventDefault();
        openPrivacySection();
      });
    }

    if (typeof ResizeObserver !== 'undefined') {
      var ro = new ResizeObserver(syncPrivacyHeight);
      ro.observe(listEl);
    }
  }

  function openPrivacySection() {
    if (setPrivacyOpenFn) setPrivacyOpenFn(true);
    window.setTimeout(function () {
      navigateToSelector('#privacy');
    }, 50);
  }

  /* -------------------------------------------------------------------------- */
  /* Sticky Call / WhatsApp Contact Sheet (mirrors StickyContactSheet.tsx)      */
  /* -------------------------------------------------------------------------- */
  var contactSheetOpen = false;
  var setContactSheetOpenFn = null;

  function setupStickyContactSheet() {
    var containerEl = document.getElementById('sticky-contact-container');
    var scrimEl = document.getElementById('sticky-contact-scrim');
    var popupEl = document.getElementById('sticky-contact-popup');
    var callItem = document.getElementById('sticky-contact-call-item');
    var whatsappItem = document.getElementById('sticky-contact-whatsapp-item');
    var callLink = document.getElementById('sticky-contact-call-link');
    var whatsappLink = document.getElementById('sticky-contact-whatsapp-link');
    var mainBtn = document.getElementById('sticky-contact-main-btn');
    var labelContact = document.getElementById('sticky-label-contact');
    var labelClose = document.getElementById('sticky-label-close');
    var iconPhone = document.getElementById('sticky-icon-phone');
    var iconClose = document.getElementById('sticky-icon-close');

    if (
      !containerEl ||
      !scrimEl ||
      !popupEl ||
      !callItem ||
      !whatsappItem ||
      !callLink ||
      !whatsappLink ||
      !mainBtn
    ) {
      return;
    }

    var timeline = null;
    var hasOpenedOnce = false;

    function updateButtonVisuals(isOpen) {
      mainBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      popupEl.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
      callLink.tabIndex = isOpen ? 0 : -1;
      whatsappLink.tabIndex = isOpen ? 0 : -1;

      if (labelContact && labelClose) {
        labelContact.setAttribute('aria-hidden', isOpen ? 'true' : 'false');
        labelContact.style.opacity = isOpen ? '0' : '1';
        labelClose.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
        labelClose.style.opacity = isOpen ? '1' : '0';
      }
      if (iconPhone && iconClose) {
        iconPhone.style.opacity = isOpen ? '0' : '1';
        iconPhone.style.transform = isOpen ? 'rotate(90deg)' : 'rotate(0deg)';
        iconClose.style.opacity = isOpen ? '1' : '0';
        iconClose.style.transform = isOpen ? 'rotate(0deg)' : 'rotate(-90deg)';
      }
    }

    function setContactSheetOpen(nextOpen) {
      if (contactSheetOpen === Boolean(nextOpen)) return;
      contactSheetOpen = Boolean(nextOpen);
      updateButtonVisuals(contactSheetOpen);

      if (timeline) {
        timeline.kill();
        timeline = null;
      }

      var reduced = isReducedMotionPreferred();

      if (contactSheetOpen) {
        hasOpenedOnce = true;

        if (!gsapRef || reduced) {
          scrimEl.style.opacity = '1';
          scrimEl.style.visibility = 'visible';
          scrimEl.style.pointerEvents = 'auto';
          popupEl.style.visibility = 'visible';
          popupEl.style.pointerEvents = 'auto';
          [callItem, whatsappItem].forEach(function (el) {
            el.style.opacity = '1';
            el.style.transform = 'translateY(0) scale(1)';
          });
          callLink.focus();
          return;
        }

        gsapRef.set(scrimEl, { visibility: 'visible', pointerEvents: 'auto' });
        gsapRef.set(popupEl, { visibility: 'visible', pointerEvents: 'auto' });
        gsapRef.set([callItem, whatsappItem], { willChange: 'transform, opacity' });

        var openTl = gsapRef.timeline({
          onComplete: function () {
            gsapRef.set([callItem, whatsappItem], { willChange: 'auto' });
            callLink.focus();
          },
        });
        openTl.to(scrimEl, { opacity: 1, duration: 0.3, ease: 'power2.out' }, 0);
        openTl.fromTo(
          [callItem, whatsappItem],
          { y: 20, scale: 0.85, opacity: 0 },
          { y: 0, scale: 1, opacity: 1, duration: 0.45, stagger: 0.06, ease: 'power3.out' },
          0
        );
        timeline = openTl;
      } else {
        var shouldReturnFocus = hasOpenedOnce;

        if (!gsapRef || reduced || !hasOpenedOnce) {
          scrimEl.style.opacity = '0';
          scrimEl.style.visibility = 'hidden';
          scrimEl.style.pointerEvents = 'none';
          popupEl.style.visibility = 'hidden';
          popupEl.style.pointerEvents = 'none';
          [callItem, whatsappItem].forEach(function (el) {
            el.style.opacity = '0';
            el.style.transform = 'translateY(20px) scale(0.85)';
          });
          if (shouldReturnFocus) mainBtn.focus();
          return;
        }

        gsapRef.set([whatsappItem, callItem], { willChange: 'transform, opacity' });
        var closeTl = gsapRef.timeline({
          onComplete: function () {
            gsapRef.set(scrimEl, { visibility: 'hidden', pointerEvents: 'none' });
            gsapRef.set(popupEl, { visibility: 'hidden', pointerEvents: 'none' });
            gsapRef.set([callItem, whatsappItem], { willChange: 'auto' });
            if (shouldReturnFocus) mainBtn.focus();
          },
        });
        closeTl.to(scrimEl, { opacity: 0, duration: 0.25, ease: 'power1.inOut' }, 0);
        closeTl.to(
          [whatsappItem, callItem],
          {
            y: 20,
            scale: 0.85,
            opacity: 0,
            duration: 0.25,
            stagger: 0.04,
            ease: 'power1.inOut',
          },
          0
        );
        timeline = closeTl;
      }
    }

    setContactSheetOpenFn = setContactSheetOpen;

    mainBtn.addEventListener('click', function () {
      setContactSheetOpen(!contactSheetOpen);
    });
    scrimEl.addEventListener('click', function () {
      setContactSheetOpen(false);
    });
    popupEl.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('a')) {
        window.requestAnimationFrame(function () {
          setContactSheetOpen(false);
        });
      }
    });

    document.addEventListener('keydown', function (e) {
      if (contactSheetOpen && e.key === 'Escape') {
        e.preventDefault();
        setContactSheetOpen(false);
      }
    });

    function handleOutside(e) {
      if (!contactSheetOpen) return;
      if (e.target && !containerEl.contains(e.target)) {
        setContactSheetOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside, { passive: true });
  }

  /* -------------------------------------------------------------------------- */
  /* Shared RadioGroup Arrow Key Helper                                         */
  /* -------------------------------------------------------------------------- */
  function handleRadioGroupKeyDown(e, options, currentVal) {
    if (
      e.key !== 'ArrowRight' &&
      e.key !== 'ArrowDown' &&
      e.key !== 'ArrowLeft' &&
      e.key !== 'ArrowUp'
    ) {
      return;
    }
    e.preventDefault();
    var buttons = Array.prototype.slice.call(
      e.currentTarget.querySelectorAll('button[role="radio"]')
    );
    if (buttons.length === 0) return;
    var activeIndex = buttons.indexOf(document.activeElement);
    var currentIndex =
      activeIndex >= 0 ? activeIndex : Math.max(0, options.indexOf(currentVal));
    var delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
    var nextIndex = (currentIndex + delta + options.length) % options.length;
    if (buttons[nextIndex]) buttons[nextIndex].focus();
  }

  /* -------------------------------------------------------------------------- */
  /* Quote Wizard Helpers & Markup Builders (Steps 1–7)                         */
  /* -------------------------------------------------------------------------- */
  function buildReviewRowsHtml(formData) {
    var rows = [
      { label: 'Property', value: formData.property, targetStep: 1 },
      { label: 'Roof', value: formData.roof, targetStep: 2 },
      { label: 'Material', value: formData.material, targetStep: 3 },
      { label: 'Area', value: formData.area + ' sq ft', targetStep: 4 },
      { label: 'Pincode', value: formData.pincode, targetStep: 5 },
      { label: 'Name', value: formData.name, targetStep: 6 },
    ];
    return rows
      .map(function (row) {
        return (
          '<div class="wizard-review-row">' +
          '<div>' +
          '<dt class="wizard-review-dt">' +
          escapeHtml(row.label) +
          '</dt>' +
          '<dd class="wizard-review-dd">' +
          escapeHtml(row.value) +
          '</dd>' +
          '</div>' +
          '<button type="button" data-wizard-edit-step="' +
          row.targetStep +
          '" class="wizard-review-edit-btn">Edit</button>' +
          '</div>'
        );
      })
      .join('');
  }

  /* -------------------------------------------------------------------------- */
  /* Inline Quote Wizard (Section 05)                                           */
  /* -------------------------------------------------------------------------- */
  function setupInlineQuoteWizard() {
    var sectionEl = document.getElementById('quote-section');
    var containerEl = document.getElementById('inline-quote-container');
    if (!sectionEl || !containerEl) return;

    var formData = {
      property: '',
      roof: '',
      material: '',
      area: '',
      pincode: '',
      name: '',
    };
    var errorText = '';
    var currentStepSelection = null;
    var hoverReady = false;
    var hasInteracted = false;
    var lastPointerPos = null;
    var focusTimer = 0;

    function setInlineHoverReady(ready) {
      hoverReady = ready;
      sectionEl.classList.toggle('wizard-hover-ready', hoverReady);
    }

    sectionEl.addEventListener(
      'pointerdown',
      function (e) {
        lastPointerPos = { x: e.clientX, y: e.clientY };
      },
      true
    );

    sectionEl.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || hoverReady) return;
      if (
        lastPointerPos &&
        Math.abs(e.clientX - lastPointerPos.x) <= 1 &&
        Math.abs(e.clientY - lastPointerPos.y) <= 1
      ) {
        return;
      }
      lastPointerPos = null;
      setInlineHoverReady(true);
    });

    function renderStepBodyContent(step) {
      if (step === 2) {
        return (
          '<div class="wizard-step-content">' +
          '<div>' +
          '<p class="wizard-step-kicker">Roof Structure</p>' +
          '<h2 id="quote-section-heading" tabindex="-1" class="wizard-step-title">What is the roof type?</h2>' +
          '</div>' +
          '<div role="radiogroup" aria-labelledby="quote-section-heading" data-inline-radiogroup="roof" class="wizard-options-list">' +
          ROOF_OPTIONS.map(function (opt) {
            return (
              '<button type="button" role="radio" aria-checked="false" aria-label="' +
              escapeHtml(opt) +
              '" data-inline-choice="' +
              escapeHtml(opt) +
              '" class="glass-wizard-option wizard-choice-btn">' +
              '<span class="wizard-choice-label">' +
              escapeHtml(opt) +
              '</span>' +
              '<span class="wizard-choice-sub">Select</span>' +
              '</button>'
            );
          }).join('') +
          '</div>' +
          '</div>'
        );
      }

      if (step === 3) {
        return (
          '<div class="wizard-step-content">' +
          '<div>' +
          '<p class="wizard-step-kicker">Material Interest</p>' +
          '<h2 id="quote-section-heading" tabindex="-1" class="wizard-step-title">Which roofing material are you considering?</h2>' +
          '</div>' +
          '<div role="radiogroup" aria-labelledby="quote-section-heading" data-inline-radiogroup="material" class="wizard-options-list">' +
          MATERIAL_OPTIONS.map(function (opt) {
            return (
              '<button type="button" role="radio" aria-checked="false" aria-label="' +
              escapeHtml(opt) +
              '" data-inline-choice="' +
              escapeHtml(opt) +
              '" class="glass-wizard-option wizard-choice-btn">' +
              '<span class="wizard-choice-label">' +
              escapeHtml(opt) +
              '</span>' +
              '<span class="wizard-choice-sub">Select</span>' +
              '</button>'
            );
          }).join('') +
          '</div>' +
          '</div>'
        );
      }

      if (step === 4) {
        return (
          '<form id="inline-wizard-area-form" class="wizard-step-content" novalidate>' +
          '<div>' +
          '<p class="wizard-step-kicker">Approximate Area</p>' +
          '<h2 id="quote-section-heading" tabindex="-1" class="wizard-step-title">Approximate roof area in sq ft</h2>' +
          '</div>' +
          '<div class="wizard-field-group">' +
          '<div>' +
          '<label for="inline-wizard-area-input" class="wizard-field-label">Enter area in sq ft (or select a quick range below)</label>' +
          '<input id="inline-wizard-area-input" type="text" inputmode="numeric" required value="' +
          escapeHtml(formData.area) +
          '" placeholder="e.g. 1800" aria-invalid="' +
          (errorText ? 'true' : 'false') +
          '" class="wizard-text-input" />' +
          '</div>' +
          '<div>' +
          '<span class="wizard-quick-range-label">Quick-range selection (sq ft)</span>' +
          '<div class="wizard-quick-range-grid">' +
          QUICK_AREA_RANGES.map(function (range) {
            return (
              '<button type="button" aria-pressed="false" data-inline-range="' +
              escapeHtml(range) +
              '" class="glass-wizard-option wizard-quick-range-btn">' +
              escapeHtml(range) +
              '</button>'
            );
          }).join('') +
          '</div>' +
          '</div>' +
          '<p id="inline-wizard-error" role="alert" class="wizard-error-text"' +
          (errorText ? '' : ' hidden') +
          '>' +
          escapeHtml(errorText) +
          '</p>' +
          '</div>' +
          '<div class="wizard-submit-wrap">' +
          '<button type="submit" class="wizard-submit-btn">Continue</button>' +
          '</div>' +
          '</form>'
        );
      }

      if (step === 5) {
        return (
          '<form id="inline-wizard-pincode-form" class="wizard-step-content" novalidate>' +
          '<div>' +
          '<p class="wizard-step-kicker">Property Location</p>' +
          '<h2 id="quote-section-heading" tabindex="-1" class="wizard-step-title">What is the 6-digit property pincode?</h2>' +
          '</div>' +
          '<div class="wizard-input-group">' +
          '<label for="inline-wizard-pincode-input" class="wizard-field-label wizard-field-label--tight">6-digit Indian Pincode (first digit 1\u20139)</label>' +
          '<input id="inline-wizard-pincode-input" type="text" inputmode="numeric" required pattern="^[1-9][0-9]{5}$" maxlength="6" value="' +
          escapeHtml(formData.pincode) +
          '" placeholder="e.g. 676505" aria-invalid="' +
          (errorText ? 'true' : 'false') +
          '"' +
          (errorText ? ' aria-describedby="inline-pincode-error-msg"' : '') +
          ' class="wizard-text-input wizard-text-input--pincode" />' +
          '<p id="inline-pincode-error-msg" role="alert" class="wizard-error-text"' +
          (errorText ? '' : ' hidden') +
          '>' +
          escapeHtml(errorText) +
          '</p>' +
          '</div>' +
          '<div class="wizard-submit-wrap">' +
          '<button type="submit" class="wizard-submit-btn">Continue</button>' +
          '</div>' +
          '</form>'
        );
      }

      if (step === 6) {
        return (
          '<form id="inline-wizard-name-form" class="wizard-step-content" novalidate>' +
          '<div>' +
          '<p class="wizard-step-kicker">Your Details</p>' +
          '<h2 id="quote-section-heading" tabindex="-1" class="wizard-step-title">What is your name?</h2>' +
          '</div>' +
          '<div class="wizard-input-group">' +
          '<label for="inline-wizard-name-input" class="wizard-field-label wizard-field-label--tight">Full Name</label>' +
          '<input id="inline-wizard-name-input" type="text" required minlength="2" maxlength="80" autocomplete="name" value="' +
          escapeHtml(formData.name) +
          '" placeholder="Enter your name" aria-invalid="' +
          (errorText ? 'true' : 'false') +
          '" class="wizard-text-input" />' +
          '<p id="inline-wizard-error" role="alert" class="wizard-error-text"' +
          (errorText ? '' : ' hidden') +
          '>' +
          escapeHtml(errorText) +
          '</p>' +
          '</div>' +
          '<div class="wizard-submit-wrap">' +
          '<button type="submit" class="wizard-submit-btn">Review Quote Request</button>' +
          '</div>' +
          '</form>'
        );
      }

      /* Step 7 */
      var waUrl = buildWhatsAppQuoteUrl(formData);
      var waPreview = formatQuoteWhatsAppMessage(formData);
      return (
        '<div class="wizard-review-content">' +
        '<div>' +
        '<p class="wizard-review-kicker">Review &amp; Send</p>' +
        '<h2 id="quote-section-heading" tabindex="-1" class="wizard-review-title">Review your details</h2>' +
        '</div>' +
        '<dl class="wizard-review-list">' +
        buildReviewRowsHtml(formData) +
        '</dl>' +
        '<div class="wizard-preview-box">' +
        '<span class="wizard-preview-heading">Ready WhatsApp Message:</span>' +
        '<p class="wizard-preview-copy">' +
        escapeHtml(waPreview) +
        '</p>' +
        '</div>' +
        '<p class="wizard-inline-consent">' +
        'By tapping Send, you agree to share these details with Lamdec Roofings on WhatsApp so we can prepare your quote. ' +
        '<button type="button" id="inline-wizard-privacy-btn" class="wizard-inline-privacy-btn">See our Privacy page.</button>' +
        '</p>' +
        '<div class="wizard-send-stack">' +
        '<a href="' +
        escapeHtml(waUrl) +
        '" target="_blank" rel="noopener noreferrer" class="wizard-whatsapp-btn">Send on WhatsApp</a>' +
        '<p class="wizard-send-caption">WhatsApp will open with your message ready. Tap Send to share it with us.</p>' +
        '</div>' +
        '</div>'
      );
    }

    function bindInlineStepHandlers(step) {
      if (step === 1) {
        var rg1 = containerEl.querySelector('[role="radiogroup"]');
        if (rg1) {
          rg1.addEventListener('keydown', function (e) {
            handleRadioGroupKeyDown(e, PROPERTY_OPTIONS, formData.property);
          });
        }
        containerEl.querySelectorAll('[data-inline-property]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var val = btn.getAttribute('data-inline-property');
            currentStepSelection = val;
            btn.classList.add('glass-wizard-option--selected');
            btn.setAttribute('aria-checked', 'true');
            formData.property = val;
            goToInlineStep(2, 'forward');
          });
        });
        return;
      }

      var backBtn = document.getElementById('inline-wizard-back-btn');
      var closeBtn = document.getElementById('inline-wizard-close-btn');
      if (backBtn) {
        backBtn.addEventListener('click', function () {
          goToInlineStep(step - 1, 'back');
        });
      }
      if (closeBtn) {
        closeBtn.addEventListener('click', function () {
          goToInlineStep(1, 'back');
        });
      }

      if (step === 2) {
        var rg2 = containerEl.querySelector('[data-inline-radiogroup="roof"]');
        if (rg2) {
          rg2.addEventListener('keydown', function (e) {
            handleRadioGroupKeyDown(e, ROOF_OPTIONS, formData.roof);
          });
        }
        containerEl.querySelectorAll('[data-inline-choice]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var val = btn.getAttribute('data-inline-choice');
            currentStepSelection = val;
            formData.roof = val;
            goToInlineStep(3, 'forward');
          });
        });
      } else if (step === 3) {
        var rg3 = containerEl.querySelector('[data-inline-radiogroup="material"]');
        if (rg3) {
          rg3.addEventListener('keydown', function (e) {
            handleRadioGroupKeyDown(e, MATERIAL_OPTIONS, formData.material);
          });
        }
        containerEl.querySelectorAll('[data-inline-choice]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var val = btn.getAttribute('data-inline-choice');
            currentStepSelection = val;
            formData.material = val;
            goToInlineStep(4, 'forward');
          });
        });
      } else if (step === 4) {
        var areaForm = document.getElementById('inline-wizard-area-form');
        var areaInput = document.getElementById('inline-wizard-area-input');
        var errEl4 = document.getElementById('inline-wizard-error');
        var rangeBtns = containerEl.querySelectorAll('[data-inline-range]');

        function syncQuickRangeButtons() {
          rangeBtns.forEach(function (btn) {
            var range = btn.getAttribute('data-inline-range');
            var active = currentStepSelection === range;
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
            btn.classList.toggle('glass-wizard-option--selected', active);
          });
        }

        if (areaInput) {
          areaInput.addEventListener('input', function () {
            currentStepSelection = null;
            formData.area = areaInput.value;
            syncQuickRangeButtons();
            if (errorText) {
              errorText = '';
              if (errEl4) {
                errEl4.textContent = '';
                errEl4.hidden = true;
              }
              areaInput.setAttribute('aria-invalid', 'false');
            }
          });
        }

        rangeBtns.forEach(function (btn) {
          btn.addEventListener('click', function () {
            var range = btn.getAttribute('data-inline-range');
            currentStepSelection = range;
            formData.area = range;
            if (areaInput) areaInput.value = range;
            syncQuickRangeButtons();
            errorText = '';
            if (errEl4) {
              errEl4.textContent = '';
              errEl4.hidden = true;
            }
            if (areaInput) areaInput.setAttribute('aria-invalid', 'false');
          });
        });

        if (areaForm) {
          areaForm.addEventListener('submit', function (e) {
            e.preventDefault();
            var res = validateArea(formData.area);
            if (!res.valid) {
              errorText = res.error || 'Please enter a valid area.';
              if (errEl4) {
                errEl4.textContent = errorText;
                errEl4.hidden = false;
              }
              if (areaInput) areaInput.setAttribute('aria-invalid', 'true');
              return;
            }
            goToInlineStep(5, 'forward');
          });
        }
      } else if (step === 5) {
        var pinForm = document.getElementById('inline-wizard-pincode-form');
        var pinInput = document.getElementById('inline-wizard-pincode-input');
        var errEl5 = document.getElementById('inline-pincode-error-msg');
        if (pinInput) {
          pinInput.addEventListener('input', function () {
            formData.pincode = pinInput.value;
            if (errorText) {
              errorText = '';
              if (errEl5) {
                errEl5.textContent = '';
                errEl5.hidden = true;
              }
              pinInput.setAttribute('aria-invalid', 'false');
              pinInput.removeAttribute('aria-describedby');
            }
          });
        }
        if (pinForm) {
          pinForm.addEventListener('submit', function (e) {
            e.preventDefault();
            var res = validatePincode(formData.pincode);
            if (!res.valid) {
              errorText = res.error || 'Please enter a valid 6-digit pincode.';
              if (errEl5) {
                errEl5.textContent = errorText;
                errEl5.hidden = false;
              }
              if (pinInput) {
                pinInput.setAttribute('aria-invalid', 'true');
                pinInput.setAttribute('aria-describedby', 'inline-pincode-error-msg');
              }
              return;
            }
            goToInlineStep(6, 'forward');
          });
        }
      } else if (step === 6) {
        var nameForm = document.getElementById('inline-wizard-name-form');
        var nameInput = document.getElementById('inline-wizard-name-input');
        var errEl6 = document.getElementById('inline-wizard-error');
        if (nameInput) {
          nameInput.addEventListener('input', function () {
            formData.name = nameInput.value;
            if (errorText) {
              errorText = '';
              if (errEl6) {
                errEl6.textContent = '';
                errEl6.hidden = true;
              }
              nameInput.setAttribute('aria-invalid', 'false');
            }
          });
        }
        if (nameForm) {
          nameForm.addEventListener('submit', function (e) {
            e.preventDefault();
            var res = validateName(formData.name);
            if (!res.valid) {
              errorText = res.error || 'Please enter your name.';
              if (errEl6) {
                errEl6.textContent = errorText;
                errEl6.hidden = false;
              }
              if (nameInput) nameInput.setAttribute('aria-invalid', 'true');
              return;
            }
            goToInlineStep(7, 'forward');
          });
        }
      } else if (step === 7) {
        containerEl.querySelectorAll('[data-wizard-edit-step]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var target = Number(btn.getAttribute('data-wizard-edit-step'));
            goToInlineStep(target, 'back');
          });
        });
        var privacyBtn = document.getElementById('inline-wizard-privacy-btn');
        if (privacyBtn) {
          privacyBtn.addEventListener('click', function () {
            if (window.innerWidth < 640) {
              goToInlineStep(1, 'back');
            }
            openPrivacySection();
          });
        }
      }
    }

    function goToInlineStep(nextStep, direction) {
      hasInteracted = true;
      blurActiveElement();
      currentStepSelection = null;
      setInlineHoverReady(false);
      errorText = '';
      inlineStepState = nextStep;
      syncScrollAndLenisLock();

      var reduced = isReducedMotionPreferred();
      var enterClass = reduced
        ? 'wizard-slide-idle'
        : direction === 'forward'
        ? 'wizard-slide-enter-forward'
        : 'wizard-slide-enter-back';
      var progressPct = Math.round((nextStep / TOTAL_STEPS) * 100);

      if (nextStep === 1) {
        containerEl.innerHTML =
          '<div class="inline-step1-wrap ' +
          enterClass +
          '">' +
          '<div class="inline-step1-header">' +
          '<span class="inline-step1-eyebrow">05 &middot; GET YOUR QUOTE IN 1 MINUTE</span>' +
          '<h2 id="quote-section-heading" tabindex="-1" class="inline-step1-heading">What kind of building is it?</h2>' +
          '</div>' +
          '<div role="radiogroup" aria-labelledby="quote-section-heading" class="inline-step1-options-grid">' +
          PROPERTY_OPTIONS.map(function (opt) {
            return (
              '<button type="button" role="radio" aria-checked="false" aria-label="' +
              escapeHtml(opt) +
              '" data-inline-property="' +
              escapeHtml(opt) +
              '" class="glass-wizard-option inline-step1-option-btn">' +
              escapeHtml(opt) +
              '</button>'
            );
          }).join('') +
          '</div>' +
          '<div class="inline-step1-progress-track" role="progressbar" aria-valuenow="' +
          progressPct +
          '" aria-valuemin="0" aria-valuemax="100" aria-label="Quote wizard progress">' +
          '<div class="wizard-progress-fill" style="transform: scaleX(' +
          1 / TOTAL_STEPS +
          ')"></div>' +
          '</div>' +
          '</div>';
      } else {
        containerEl.innerHTML =
          '<div data-lenis-prevent role="region" aria-labelledby="quote-section-heading" class="glass-wizard-panel inline-wizard-panel">' +
          '<div class="wizard-header-wrap">' +
          '<div class="wizard-fluted-accent">' +
          '<div class="wizard-header-left">' +
          '<button type="button" id="inline-wizard-back-btn" aria-label="Go to previous step" class="glass-wizard-option wizard-nav-pill-btn">Back</button>' +
          '<span class="wizard-step-badge">Step 0' +
          nextStep +
          ' of 0' +
          TOTAL_STEPS +
          '</span>' +
          '</div>' +
          '<button type="button" id="inline-wizard-close-btn" aria-label="Close quote wizard" class="glass-wizard-option wizard-nav-pill-btn wizard-inline-close-btn">Close</button>' +
          '</div>' +
          '<div class="wizard-progress-track" role="progressbar" aria-valuenow="' +
          progressPct +
          '" aria-valuemin="0" aria-valuemax="100" aria-label="Quote wizard progress">' +
          '<div class="wizard-progress-fill" style="transform: scaleX(' +
          progressPct / 100 +
          ')"></div>' +
          '</div>' +
          '</div>' +
          '<div id="inline-wizard-step-body" data-lenis-prevent class="wizard-step-body ' +
          enterClass +
          '">' +
          '<div class="wizard-step-body-inner">' +
          renderStepBodyContent(nextStep) +
          '</div>' +
          '</div>' +
          '<div class="wizard-footer-bar">' +
          '<span>Lamdec Roofings &middot; +91 73061 56061</span>' +
          '<span>Direct WhatsApp enquiry</span>' +
          '</div>' +
          '</div>';
      }

      bindInlineStepHandlers(nextStep);

      var stepBodyEl = document.getElementById('inline-wizard-step-body');
      var animTargetEl = nextStep === 1 ? containerEl.querySelector('.inline-step1-wrap') : stepBodyEl;
      if (stepBodyEl) stepBodyEl.scrollTop = 0;

      if (!reduced && animTargetEl) {
        window.requestAnimationFrame(function () {
          window.requestAnimationFrame(function () {
            animTargetEl.classList.remove('wizard-slide-enter-forward', 'wizard-slide-enter-back');
            animTargetEl.classList.add('wizard-slide-idle');
          });
        });
      }

      if (hasInteracted) {
        blurActiveElement();
        if (focusTimer) window.clearTimeout(focusTimer);
        focusTimer = window.setTimeout(function () {
          var h = document.getElementById('quote-section-heading');
          if (h) h.focus({ preventScroll: true });
        }, 30);
      }
    }

    bindInlineStepHandlers(1);

    window.addEventListener('resize', syncScrollAndLenisLock);
    document.addEventListener('keydown', function (e) {
      if (
        inlineStepState >= 2 &&
        e.key === 'Escape' &&
        window.innerWidth < 640 &&
        !quoteWizardOpenState
      ) {
        e.preventDefault();
        goToInlineStep(1, 'back');
      }
    });
  }

  /* -------------------------------------------------------------------------- */
  /* Modal Quote Wizard (mirrors src/components/QuoteWizardModal.tsx)           */
  /* -------------------------------------------------------------------------- */
  var openQuoteWizardModal = function () {};

  function setupModalQuoteWizard() {
    var hostEl = document.getElementById('quote-wizard-modal-host');
    if (!hostEl) return;

    var step = 1;
    var formData = {
      property: '',
      roof: '',
      material: '',
      area: '',
      pincode: '',
      name: '',
    };
    var errorText = '';
    var currentStepSelection = null;
    var hoverReady = false;
    var isAnimating = false;
    var isClosing = false;
    var triggerEl = null;
    var lastPointerPos = null;
    var focusTimer = 0;

    function setModalHoverReady(ready) {
      hoverReady = ready;
      var dialog = hostEl.querySelector('.modal-wizard-panel');
      if (dialog) dialog.classList.toggle('wizard-hover-ready', hoverReady);
    }

    function restoreTriggerFocus() {
      if (triggerEl && typeof triggerEl.focus === 'function') {
        triggerEl.focus({ preventScroll: true });
        if (document.activeElement === triggerEl) return;
      }
      var fallbackBtn = document.querySelector('button[aria-controls="mobile-fullscreen-menu"]');
      if (fallbackBtn) fallbackBtn.focus({ preventScroll: true });
    }

    function unmountModal(afterClose) {
      isAnimating = false;
      isClosing = false;
      quoteWizardOpenState = false;
      hostEl.innerHTML = '';
      syncScrollAndLenisLock();
      if (afterClose) {
        afterClose();
      } else {
        restoreTriggerFocus();
      }
    }

    function requestClose(afterClose) {
      if (isAnimating || isClosing || !quoteWizardOpenState) return;
      var scrimEl = hostEl.querySelector('.quote-wizard-scrim');
      var dialogEl = hostEl.querySelector('.modal-wizard-panel');
      var reduced = isReducedMotionPreferred();

      if (!gsapRef || reduced || !scrimEl || !dialogEl) {
        unmountModal(afterClose);
        return;
      }

      isAnimating = true;
      isClosing = true;
      var isMobile = window.innerWidth < 640;
      var step1Items = dialogEl.querySelectorAll('.wizard-step1-item');

      gsapRef.killTweensOf(scrimEl);
      gsapRef.killTweensOf(dialogEl);
      gsapRef.killTweensOf(step1Items);

      gsapRef.to(scrimEl, { opacity: 0, duration: 0.3, ease: 'power2.inOut' });
      gsapRef.to(dialogEl, {
        opacity: 0,
        y: isMobile ? 48 : 24,
        duration: 0.3,
        ease: 'power2.inOut',
        onComplete: function () {
          unmountModal(afterClose);
        },
      });
    }

    function renderModalStepContent(currentStep) {
      if (currentStep === 1) {
        return (
          '<div class="wizard-step-content">' +
          '<div class="wizard-step1-item">' +
          '<p class="wizard-step-kicker">Property Type</p>' +
          '<h2 id="quote-wizard-title" tabindex="-1" class="wizard-step-title">What kind of property are we roofing?</h2>' +
          '</div>' +
          '<div class="wizard-options-list">' +
          PROPERTY_OPTIONS.map(function (opt) {
            return (
              '<button type="button" aria-pressed="false" data-modal-choice="' +
              escapeHtml(opt) +
              '" class="wizard-step1-item glass-wizard-option wizard-choice-btn">' +
              '<span class="wizard-choice-label">' +
              escapeHtml(opt) +
              '</span>' +
              '<span class="wizard-choice-sub">Select</span>' +
              '</button>'
            );
          }).join('') +
          '</div>' +
          '</div>'
        );
      }

      if (currentStep === 2) {
        return (
          '<div class="wizard-step-content">' +
          '<div>' +
          '<p class="wizard-step-kicker">Roof Structure</p>' +
          '<h2 id="quote-wizard-title" tabindex="-1" class="wizard-step-title">What is the roof type?</h2>' +
          '</div>' +
          '<div class="wizard-options-list">' +
          ROOF_OPTIONS.map(function (opt) {
            return (
              '<button type="button" aria-pressed="false" data-modal-choice="' +
              escapeHtml(opt) +
              '" class="glass-wizard-option wizard-choice-btn">' +
              '<span class="wizard-choice-label">' +
              escapeHtml(opt) +
              '</span>' +
              '<span class="wizard-choice-sub">Select</span>' +
              '</button>'
            );
          }).join('') +
          '</div>' +
          '</div>'
        );
      }

      if (currentStep === 3) {
        return (
          '<div class="wizard-step-content">' +
          '<div>' +
          '<p class="wizard-step-kicker">Material Interest</p>' +
          '<h2 id="quote-wizard-title" tabindex="-1" class="wizard-step-title">Which roofing material are you considering?</h2>' +
          '</div>' +
          '<div class="wizard-options-list">' +
          MATERIAL_OPTIONS.map(function (opt) {
            return (
              '<button type="button" aria-pressed="false" data-modal-choice="' +
              escapeHtml(opt) +
              '" class="glass-wizard-option wizard-choice-btn">' +
              '<span class="wizard-choice-label">' +
              escapeHtml(opt) +
              '</span>' +
              '<span class="wizard-choice-sub">Select</span>' +
              '</button>'
            );
          }).join('') +
          '</div>' +
          '</div>'
        );
      }

      if (currentStep === 4) {
        return (
          '<form id="modal-wizard-area-form" class="wizard-step-content" novalidate>' +
          '<div>' +
          '<p class="wizard-step-kicker">Approximate Area</p>' +
          '<h2 id="quote-wizard-title" tabindex="-1" class="wizard-step-title">Approximate roof area in sq ft</h2>' +
          '</div>' +
          '<div class="wizard-field-group">' +
          '<div>' +
          '<label for="wizard-area-input" class="wizard-field-label">Enter area in sq ft (or select a quick range below)</label>' +
          '<input id="wizard-area-input" type="text" inputmode="numeric" required value="' +
          escapeHtml(formData.area) +
          '" placeholder="e.g. 1800" aria-invalid="' +
          (errorText ? 'true' : 'false') +
          '" class="wizard-text-input" />' +
          '</div>' +
          '<div>' +
          '<span class="wizard-quick-range-label">Quick-range selection (sq ft)</span>' +
          '<div class="wizard-quick-range-grid">' +
          QUICK_AREA_RANGES.map(function (range) {
            return (
              '<button type="button" aria-pressed="false" data-modal-range="' +
              escapeHtml(range) +
              '" class="glass-wizard-option wizard-quick-range-btn">' +
              escapeHtml(range) +
              '</button>'
            );
          }).join('') +
          '</div>' +
          '</div>' +
          '<p id="modal-wizard-error" role="alert" class="wizard-error-text"' +
          (errorText ? '' : ' hidden') +
          '>' +
          escapeHtml(errorText) +
          '</p>' +
          '</div>' +
          '<div class="wizard-submit-wrap">' +
          '<button type="submit" class="wizard-submit-btn">Continue</button>' +
          '</div>' +
          '</form>'
        );
      }

      if (currentStep === 5) {
        return (
          '<form id="modal-wizard-pincode-form" class="wizard-step-content" novalidate>' +
          '<div>' +
          '<p class="wizard-step-kicker">Property Location</p>' +
          '<h2 id="quote-wizard-title" tabindex="-1" class="wizard-step-title">What is the 6-digit property pincode?</h2>' +
          '</div>' +
          '<div class="wizard-input-group">' +
          '<label for="wizard-pincode-input" class="wizard-field-label wizard-field-label--tight">6-digit Indian Pincode (first digit 1\u20139)</label>' +
          '<input id="wizard-pincode-input" type="text" inputmode="numeric" required pattern="^[1-9][0-9]{5}$" maxlength="6" value="' +
          escapeHtml(formData.pincode) +
          '" placeholder="e.g. 676505" aria-invalid="' +
          (errorText ? 'true' : 'false') +
          '"' +
          (errorText ? ' aria-describedby="pincode-error-msg"' : '') +
          ' class="wizard-text-input wizard-text-input--pincode" />' +
          '<p id="pincode-error-msg" role="alert" class="wizard-error-text"' +
          (errorText ? '' : ' hidden') +
          '>' +
          escapeHtml(errorText) +
          '</p>' +
          '</div>' +
          '<div class="wizard-submit-wrap">' +
          '<button type="submit" class="wizard-submit-btn">Continue</button>' +
          '</div>' +
          '</form>'
        );
      }

      if (currentStep === 6) {
        return (
          '<form id="modal-wizard-name-form" class="wizard-step-content" novalidate>' +
          '<div>' +
          '<p class="wizard-step-kicker">Your Details</p>' +
          '<h2 id="quote-wizard-title" tabindex="-1" class="wizard-step-title">What is your name?</h2>' +
          '</div>' +
          '<div class="wizard-input-group">' +
          '<label for="wizard-name-input" class="wizard-field-label wizard-field-label--tight">Full Name</label>' +
          '<input id="wizard-name-input" type="text" required minlength="2" maxlength="80" autocomplete="name" value="' +
          escapeHtml(formData.name) +
          '" placeholder="Enter your name" aria-invalid="' +
          (errorText ? 'true' : 'false') +
          '" class="wizard-text-input" />' +
          '<p id="modal-wizard-error" role="alert" class="wizard-error-text"' +
          (errorText ? '' : ' hidden') +
          '>' +
          escapeHtml(errorText) +
          '</p>' +
          '</div>' +
          '<div class="wizard-submit-wrap">' +
          '<button type="submit" class="wizard-submit-btn">Review Quote Request</button>' +
          '</div>' +
          '</form>'
        );
      }

      /* Step 7 */
      var waUrl = buildWhatsAppQuoteUrl(formData);
      var waPreview = formatQuoteWhatsAppMessage(formData);
      return (
        '<div class="wizard-review-content">' +
        '<div>' +
        '<p class="wizard-review-kicker">Review &amp; Send</p>' +
        '<h2 id="quote-wizard-title" tabindex="-1" class="wizard-review-title">Review your details</h2>' +
        '</div>' +
        '<dl class="wizard-review-list">' +
        buildReviewRowsHtml(formData) +
        '</dl>' +
        '<div class="wizard-preview-box">' +
        '<span class="wizard-preview-heading">Ready WhatsApp Message:</span>' +
        '<p class="wizard-preview-copy">' +
        escapeHtml(waPreview) +
        '</p>' +
        '</div>' +
        '<div class="wizard-send-stack">' +
        '<p class="wizard-modal-consent">' +
        'By sending, you agree to our ' +
        '<a href="#privacy" id="modal-wizard-privacy-link" class="wizard-modal-privacy-link">Privacy Notice</a>.' +
        '</p>' +
        '<a href="' +
        escapeHtml(waUrl) +
        '" target="_blank" rel="noopener noreferrer" class="wizard-whatsapp-btn">Send on WhatsApp</a>' +
        '<p class="wizard-send-caption">WhatsApp will open with your message ready. Tap Send to share it with us.</p>' +
        '</div>' +
        '</div>'
      );
    }

    function updateModalStepChrome(currentStep) {
      var headerLeft = hostEl.querySelector('.wizard-header-left');
      var progressTrack = hostEl.querySelector('.wizard-progress-track');
      var progressFill = hostEl.querySelector('.wizard-progress-fill');
      var pct = Math.round((currentStep / TOTAL_STEPS) * 100);

      if (headerLeft) {
        headerLeft.innerHTML =
          (currentStep > 1
            ? '<button type="button" id="modal-wizard-back-btn" aria-label="Go to previous step" class="glass-wizard-option wizard-nav-pill-btn">Back</button>'
            : '') +
          '<span class="wizard-step-badge">Step 0' +
          currentStep +
          ' of 0' +
          TOTAL_STEPS +
          '</span>';
        var backBtn = document.getElementById('modal-wizard-back-btn');
        if (backBtn) {
          backBtn.addEventListener('click', function () {
            if (step > 1) goToStep(step - 1);
          });
        }
      }
      if (progressTrack) progressTrack.setAttribute('aria-valuenow', String(pct));
      if (progressFill) progressFill.style.transform = 'scaleX(' + pct / 100 + ')';
    }

    function bindModalStepHandlers(currentStep) {
      var stepBody = document.getElementById('modal-wizard-step-body');
      if (!stepBody) return;

      if (currentStep === 1) {
        stepBody.querySelectorAll('[data-modal-choice]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var val = btn.getAttribute('data-modal-choice');
            currentStepSelection = val;
            formData.property = val;
            goToStep(2);
          });
        });
      } else if (currentStep === 2) {
        stepBody.querySelectorAll('[data-modal-choice]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var val = btn.getAttribute('data-modal-choice');
            currentStepSelection = val;
            formData.roof = val;
            goToStep(3);
          });
        });
      } else if (currentStep === 3) {
        stepBody.querySelectorAll('[data-modal-choice]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var val = btn.getAttribute('data-modal-choice');
            currentStepSelection = val;
            formData.material = val;
            goToStep(4);
          });
        });
      } else if (currentStep === 4) {
        var areaForm = document.getElementById('modal-wizard-area-form');
        var areaInput = document.getElementById('wizard-area-input');
        var errEl4 = document.getElementById('modal-wizard-error');
        var rangeBtns = stepBody.querySelectorAll('[data-modal-range]');

        function syncModalRangeButtons() {
          rangeBtns.forEach(function (btn) {
            var r = btn.getAttribute('data-modal-range');
            var active = currentStepSelection === r;
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
            btn.classList.toggle('glass-wizard-option--selected', active);
          });
        }

        if (areaInput) {
          areaInput.addEventListener('input', function () {
            currentStepSelection = null;
            formData.area = areaInput.value;
            syncModalRangeButtons();
            if (errorText) {
              errorText = '';
              if (errEl4) {
                errEl4.textContent = '';
                errEl4.hidden = true;
              }
              areaInput.setAttribute('aria-invalid', 'false');
            }
          });
        }

        rangeBtns.forEach(function (btn) {
          btn.addEventListener('click', function () {
            var r = btn.getAttribute('data-modal-range');
            currentStepSelection = r;
            formData.area = r;
            if (areaInput) areaInput.value = r;
            syncModalRangeButtons();
            errorText = '';
            if (errEl4) {
              errEl4.textContent = '';
              errEl4.hidden = true;
            }
            if (areaInput) areaInput.setAttribute('aria-invalid', 'false');
          });
        });

        if (areaForm) {
          areaForm.addEventListener('submit', function (e) {
            e.preventDefault();
            var res = validateArea(formData.area);
            if (!res.valid) {
              errorText = res.error || 'Please enter a valid area.';
              if (errEl4) {
                errEl4.textContent = errorText;
                errEl4.hidden = false;
              }
              if (areaInput) areaInput.setAttribute('aria-invalid', 'true');
              return;
            }
            goToStep(5);
          });
        }
      } else if (currentStep === 5) {
        var pinForm = document.getElementById('modal-wizard-pincode-form');
        var pinInput = document.getElementById('wizard-pincode-input');
        var errEl5 = document.getElementById('pincode-error-msg');
        if (pinInput) {
          pinInput.addEventListener('input', function () {
            formData.pincode = pinInput.value;
            if (errorText) {
              errorText = '';
              if (errEl5) {
                errEl5.textContent = '';
                errEl5.hidden = true;
              }
              pinInput.setAttribute('aria-invalid', 'false');
              pinInput.removeAttribute('aria-describedby');
            }
          });
        }
        if (pinForm) {
          pinForm.addEventListener('submit', function (e) {
            e.preventDefault();
            var res = validatePincode(formData.pincode);
            if (!res.valid) {
              errorText = res.error || 'Please enter a valid 6-digit pincode.';
              if (errEl5) {
                errEl5.textContent = errorText;
                errEl5.hidden = false;
              }
              if (pinInput) {
                pinInput.setAttribute('aria-invalid', 'true');
                pinInput.setAttribute('aria-describedby', 'pincode-error-msg');
              }
              return;
            }
            goToStep(6);
          });
        }
      } else if (currentStep === 6) {
        var nameForm = document.getElementById('modal-wizard-name-form');
        var nameInput = document.getElementById('wizard-name-input');
        var errEl6 = document.getElementById('modal-wizard-error');
        if (nameInput) {
          nameInput.addEventListener('input', function () {
            formData.name = nameInput.value;
            if (errorText) {
              errorText = '';
              if (errEl6) {
                errEl6.textContent = '';
                errEl6.hidden = true;
              }
              nameInput.setAttribute('aria-invalid', 'false');
            }
          });
        }
        if (nameForm) {
          nameForm.addEventListener('submit', function (e) {
            e.preventDefault();
            var res = validateName(formData.name);
            if (!res.valid) {
              errorText = res.error || 'Please enter your name.';
              if (errEl6) {
                errEl6.textContent = errorText;
                errEl6.hidden = false;
              }
              if (nameInput) nameInput.setAttribute('aria-invalid', 'true');
              return;
            }
            goToStep(7);
          });
        }
      } else if (currentStep === 7) {
        stepBody.querySelectorAll('[data-wizard-edit-step]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var target = Number(btn.getAttribute('data-wizard-edit-step'));
            goToStep(target);
          });
        });
        var pLink = document.getElementById('modal-wizard-privacy-link');
        if (pLink) {
          pLink.addEventListener('click', function (e) {
            e.preventDefault();
            requestClose(function () {
              openPrivacySection();
            });
          });
        }
      }
    }

    function goToStep(nextStep) {
      blurActiveElement();
      currentStepSelection = null;
      setModalHoverReady(false);
      errorText = '';
      step = nextStep;

      updateModalStepChrome(step);

      var bodyInner = hostEl.querySelector('.wizard-step-body-inner');
      var stepBody = document.getElementById('modal-wizard-step-body');
      if (bodyInner) {
        bodyInner.innerHTML = renderModalStepContent(step);
      }
      if (stepBody) stepBody.scrollTop = 0;

      bindModalStepHandlers(step);

      blurActiveElement();
      if (focusTimer) window.clearTimeout(focusTimer);
      focusTimer = window.setTimeout(function () {
        var h = document.getElementById('quote-wizard-title');
        if (h) h.focus({ preventScroll: true });
      }, 40);
    }

    openQuoteWizardModal = function (sourceEl) {
      if (isAnimating || quoteWizardOpenState) return;
      triggerEl =
        sourceEl ||
        (document.activeElement instanceof HTMLElement ? document.activeElement : null);

      isClosing = false;
      currentStepSelection = null;
      hoverReady = false;
      errorText = '';
      quoteWizardOpenState = true;
      syncScrollAndLenisLock();

      var pct = Math.round((step / TOTAL_STEPS) * 100);
      hostEl.innerHTML =
        '<div data-lenis-prevent class="wizard-modal-backdrop">' +
        '<div aria-hidden="true" class="quote-wizard-scrim"></div>' +
        '<div data-lenis-prevent role="dialog" aria-modal="true" aria-labelledby="quote-wizard-title" class="glass-wizard-panel modal-wizard-panel">' +
        '<div class="wizard-header-wrap">' +
        '<div class="wizard-fluted-accent">' +
        '<div class="wizard-header-left"></div>' +
        '<button type="button" id="modal-wizard-close-btn" aria-label="Close quote wizard" class="glass-wizard-option wizard-nav-pill-btn">Close</button>' +
        '</div>' +
        '<div class="wizard-progress-track" role="progressbar" aria-valuenow="' +
        pct +
        '" aria-valuemin="0" aria-valuemax="100" aria-label="Quote wizard progress">' +
        '<div class="wizard-progress-fill" style="transform: scaleX(' +
        pct / 100 +
        ')"></div>' +
        '</div>' +
        '</div>' +
        '<div id="modal-wizard-step-body" data-lenis-prevent class="wizard-step-body">' +
        '<div class="wizard-step-body-inner">' +
        renderModalStepContent(step) +
        '</div>' +
        '</div>' +
        '<div class="wizard-footer-bar">' +
        '<span>Lamdec Roofings &middot; +91 73061 56061</span>' +
        '<span>Direct WhatsApp enquiry</span>' +
        '</div>' +
        '</div>' +
        '</div>';

      updateModalStepChrome(step);
      bindModalStepHandlers(step);

      var backdrop = hostEl.querySelector('.wizard-modal-backdrop');
      var scrimEl = hostEl.querySelector('.quote-wizard-scrim');
      var dialogEl = hostEl.querySelector('.modal-wizard-panel');
      var closeBtn = document.getElementById('modal-wizard-close-btn');

      if (backdrop) {
        backdrop.addEventListener('click', function (e) {
          if (e.target === backdrop) requestClose();
        });
      }
      if (scrimEl) {
        scrimEl.addEventListener('click', function () {
          requestClose();
        });
      }
      if (closeBtn) {
        closeBtn.addEventListener('click', function () {
          requestClose();
        });
      }
      if (dialogEl) {
        dialogEl.addEventListener(
          'pointerdown',
          function (e) {
            lastPointerPos = { x: e.clientX, y: e.clientY };
          },
          true
        );
        dialogEl.addEventListener('pointermove', function (e) {
          if (e.pointerType !== 'mouse' || hoverReady) return;
          if (
            lastPointerPos &&
            Math.abs(e.clientX - lastPointerPos.x) <= 1 &&
            Math.abs(e.clientY - lastPointerPos.y) <= 1
          ) {
            return;
          }
          lastPointerPos = null;
          setModalHoverReady(true);
        });
      }

      /* Entrance animation */
      var reduced = isReducedMotionPreferred();
      if (gsapRef && !reduced && scrimEl && dialogEl) {
        var step1Items = dialogEl.querySelectorAll('.wizard-step1-item');
        gsapRef.killTweensOf(scrimEl);
        gsapRef.killTweensOf(dialogEl);
        gsapRef.killTweensOf(step1Items);

        isAnimating = true;
        var initialY = window.innerWidth < 640 ? 48 : 24;

        gsapRef.set(scrimEl, { opacity: 0 });
        gsapRef.set(dialogEl, { opacity: 0, y: initialY });
        if (step1Items.length > 0) gsapRef.set(step1Items, { opacity: 0, y: 16 });

        gsapRef.to(scrimEl, { opacity: 1, duration: 0.5, ease: 'power3.out' });
        gsapRef.to(dialogEl, {
          opacity: 1,
          y: 0,
          duration: 0.5,
          ease: 'power3.out',
          onComplete: function () {
            if (step1Items.length === 0) isAnimating = false;
          },
        });
        if (step1Items.length > 0) {
          gsapRef.to(step1Items, {
            opacity: 1,
            y: 0,
            duration: 0.45,
            stagger: 0.06,
            delay: 0.06,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            onComplete: function () {
              isAnimating = false;
            },
          });
        }
      }

      blurActiveElement();
      if (focusTimer) window.clearTimeout(focusTimer);
      focusTimer = window.setTimeout(function () {
        var h = document.getElementById('quote-wizard-title');
        if (h) h.focus({ preventScroll: true });
      }, 40);
    };

    document.addEventListener('keydown', function (e) {
      if (!quoteWizardOpenState) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        requestClose();
      } else if (e.key === 'Tab') {
        var dialogEl = hostEl.querySelector('.modal-wizard-panel');
        if (!dialogEl) return;
        var focusable = dialogEl.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        var first = focusable[0];
        var last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    document.querySelectorAll('[data-open-quote]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openQuoteWizardModal(btn);
      });
    });

    /* Support ?autostart=1 or #quote-wizard */
    var params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' || window.location.hash === '#quote-wizard') {
      openQuoteWizardModal(null);
    }
  }

  /* -------------------------------------------------------------------------- */
  /* Initialize Application on DOMContentLoaded                                 */
  /* -------------------------------------------------------------------------- */
  function initApp() {
    setupSharedScrollEngine();
    setupHeader();
    setupHero();
    setupServicesSection();
    setupPhotoPlaceholders();
    setupMaterialsSection();
    setupHowWeWorkSection();
    setupOurWorkSection();
    setupLocationsSection();
    setupFooter();
    setupInlineQuoteWizard();
    setupModalQuoteWizard();

    var heroContactBtn = document.getElementById('hero-contact-btn');
    if (heroContactBtn) {
      heroContactBtn.addEventListener('click', function () {
        if (setContactSheetOpenFn) setContactSheetOpenFn(true);
      });
    }
    setupStickyContactSheet();

    initPostLoadImagePreloader();

    if (ScrollTriggerRef) {
      ScrollTriggerRef.refresh();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})();
