/* =====================================================================
   Asresh Kuricheti — portfolio interactions
   Vanilla JS, no dependencies. Progressive-enhancement friendly:
   if any of this fails, the CSS leaves all content fully visible.
   ===================================================================== */
(function () {
  'use strict';

  var header = document.getElementById('header');
  var menuBtn = document.getElementById('menu-btn');
  var mobileMenu = document.getElementById('mobile-menu');
  var scrim = document.getElementById('menu-scrim');
  var body = document.body;
  var pageRoot = document.documentElement;
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------------------------------------------------------------
     1) Scroll-aware header and reading progress.
  --------------------------------------------------------------- */
  var showcase = document.getElementById('build-showcase');
  if (header) {
    var lastY = Math.max(0, window.scrollY);
    var headerFrame = null;

    function updateHeader() {
      headerFrame = null;
      var y = Math.max(0, window.scrollY);
      var travel = pageRoot.scrollHeight - pageRoot.clientHeight;
      var progress = travel > 0 ? Math.min(1, y / travel) : 0;

      header.style.setProperty('--reading-progress', progress.toFixed(4));
      header.classList.toggle('scrolled', y > 50);
      header.classList.toggle('over-chip', !!showcase && showcase.getBoundingClientRect().bottom > header.offsetHeight);
      if (y <= 200 || reducedMotion.matches || body.classList.contains('menu-open')) {
        header.classList.remove('nav-hidden');
      } else if (y !== lastY) {
        header.classList.toggle('nav-hidden', y > lastY);
      }
      lastY = y;
    }

    function scheduleHeader() {
      if (headerFrame === null) headerFrame = window.requestAnimationFrame(updateHeader);
    }

    window.addEventListener('scroll', scheduleHeader, { passive: true });
    window.addEventListener('resize', scheduleHeader);
    window.addEventListener('pageshow', scheduleHeader);
    if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', scheduleHeader);
    else if (reducedMotion.addListener) reducedMotion.addListener(scheduleHeader);
    if ('ResizeObserver' in window) new ResizeObserver(scheduleHeader).observe(body);
    updateHeader();
  }

  /* ---------------------------------------------------------------
     2) Stagger the hero and reveal sections. Keep artwork visible on entry.
  --------------------------------------------------------------- */
  if ('IntersectionObserver' in window) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var item = entry.target;
        if (!entry.isIntersecting || !item.classList.contains('reveal-pending')) return;
        showReveal(item, !reducedMotion.matches && !item.contains(document.activeElement));
      });
    });

    function showReveal(item, animate) {
      revealObserver.unobserve(item);
      item.classList.remove('reveal-pending', 'reveal-in');
      if (!animate) return;

      item.classList.add('reveal-in');
    }

    function revealHashTarget() {
      var id;
      try { id = decodeURIComponent(window.location.hash.slice(1)); } catch (_) { return; }
      var target = document.getElementById(id);
      if (!target) return;
      var item = target.closest('.reveal-pending, .reveal-in') || target.querySelector('.numbered-heading.reveal-pending');
      if (item) showReveal(item, false);
    }

    document.querySelectorAll('.reveal:not(.projects-grid)').forEach(function (item) {
      item.classList.add('reveal-pending');
      revealObserver.observe(item);
    });

    document.addEventListener('focusin', function (event) {
      var item = event.target.closest('.reveal-pending, .reveal-in');
      if (item) showReveal(item, false);
    });
    function finishReveal(event) {
      if (event.animationName === 'portfolio-reveal') event.target.classList.remove('reveal-in');
    }
    document.addEventListener('animationend', finishReveal);
    document.addEventListener('animationcancel', finishReveal);
    window.addEventListener('hashchange', revealHashTarget);
    revealHashTarget();
  }
  pageRoot.classList.add('js');

  /* Keep the scroll scenes and on-screen 3D models in sync. */
  var projectMotionQuery = window.matchMedia('(prefers-reduced-motion: no-preference)');
  var visiblePreviews = new Set();
  var pinnedScenes = new Map();
  var projectModels = new Map();
  var pictureFrame = 0;
  var motionPaused = false;
  var viewer = document.querySelector('.model-viewer');
  var viewerStage = viewer.querySelector('.viewer-stage');
  var viewerGuide = viewer.querySelector('.viewer-guide');
  var viewerShow = viewer.querySelector('.viewer-show');
  var full = viewer.querySelector('.viewer-full');
  var enlarged = null;
  var orbit = 0;
  var pointerX = null;

  var elapsed = 0;
  var lastFrame = null;
  var dirty = true;
  function clamp(value) { return Math.max(0, Math.min(1, value)); }

  function updatePictures(now) {
    pictureFrame = 0;
    if (document.hidden) return;
    var animate = projectMotionQuery.matches && !motionPaused;
    // Allow 60 fps for an individual UHD scene and 30 for ambient grid motion.
    var frameInterval = (enlarged && viewerStage.clientWidth >= 720) || visiblePreviews.has(showcaseFrame) ? 15 : 32;
    if (!dirty && lastFrame !== null && now - lastFrame < frameInterval) {
      pictureFrame = requestAnimationFrame(updatePictures);
      return;
    }
    if (animate && lastFrame !== null) elapsed += Math.min(100, now - lastFrame) / 1000;
    lastFrame = now;
    dirty = false;
    var viewport = window.innerHeight;
    if (enlarged) {
      enlarged.draw(.5, elapsed, viewerStage.clientWidth, viewerStage.clientHeight, orbit,
        document.fullscreenElement === viewerShow);
      if (animate) pictureFrame = requestAnimationFrame(updatePictures);
      else lastFrame = null;
      return;
    }
    var poses = [];
    var running = false;
    visiblePreviews.forEach(function (stage) {
      var pin = pinnedScenes.get(stage);
      var bounds = stage.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      var track = pin ? pin.track.getBoundingClientRect() : null;
      var model = projectModels.get(stage);
      if (!model) {
        if (pin && pin.chip) running = pin.chip.update(now, track, bounds, animate) || running;
        return;
      }
      var onScreen = bounds.bottom > 0 && bounds.top < viewport;
      running = running || onScreen;
      if (!onScreen && model.active) return;
      // The camera traverses the whole visible interval including time spent sticky.
      var extra = pin ? Math.max(0, track.height - pin.frame.getBoundingClientRect().height) : 0;
      var position = clamp((viewport - (track || bounds).top) / (viewport + bounds.height + extra));
      if (animate || model.progress === undefined) model.progress = animate ? position : .5;
      poses.push({ model: model, progress: model.progress,
        width: model.picture.clientWidth, height: model.picture.clientHeight });
    });
    poses.forEach(function (pose) {
      var model = pose.model;
      if (!model.active) {
        model.active = window.PortfolioModels.create(model.options);
        if (!model.active) return;
        model.picture.appendChild(model.active.element);
      }
      model.active.draw(pose.progress, elapsed, pose.width, pose.height);
    });
    if (animate && running) pictureFrame = requestAnimationFrame(updatePictures);
    else lastFrame = null;
  }

  function queuePictureUpdate() {
    dirty = true;
    if (!pictureFrame && (visiblePreviews.size || enlarged) && !document.hidden) {
      pictureFrame = requestAnimationFrame(updatePictures);
    }
  }

  var previewObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var stage = entry.target;
        if (entry.isIntersecting) {
          visiblePreviews.add(stage);
        } else {
          visiblePreviews.delete(stage);
          var pin = pinnedScenes.get(stage);
          if (pin && pin.chip) pin.chip.sleep();
          var model = projectModels.get(stage);
          if (model && model.active) {
            model.active.element.remove();
            model.active = null;
          }
        }
      });
      queuePictureUpdate();
    }, { rootMargin: '140px 0px' })
    : null;

  if (previewObserver) {
    window.addEventListener('scroll', function () {
      if (projectMotionQuery.matches && !motionPaused) queuePictureUpdate();
    }, { passive: true });
    window.addEventListener('resize', queuePictureUpdate, { passive: true });
    window.addEventListener('pageshow', queuePictureUpdate);
    document.addEventListener('visibilitychange', queuePictureUpdate);

    var motionPreference = 'portfolio-project-motion';
    try {
      motionPaused = window.localStorage.getItem(motionPreference) === 'paused';
    } catch (_) {
      // Keep the control usable when storage is unavailable.
    }

    var motionButtons = Array.prototype.map.call(document.querySelectorAll('.project-subject, .showcase-controls, .viewer-motion, .screen-motion'), function (subject) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'project-motion-toggle';
      button.addEventListener('click', function () {
        motionPaused = !motionPaused;
        applyMotionPreference();
        try {
          window.localStorage.setItem(motionPreference, motionPaused ? 'paused' : 'playing');
        } catch (_) {
          // The preference still applies on this page.
        }
      });
      subject.appendChild(button);
      return button;
    });

    function applyMotionPreference() {
      // A paused intro should occupy just one screen. When the scroll track
      // changes length, keep both the inspected part and later projects in place.
      var ready = showcaseFrame && showcase.classList.contains('chip-ready');
      if (ready) {
        var before = showcase.getBoundingClientRect();
        var exit = before.bottom - showcaseFrame.offsetHeight;
        var fraction = Number(showcase.style.getPropertyValue('--showcase-progress'));
      }
      document.documentElement.classList.toggle('project-motion-paused', motionPaused);
      motionButtons.forEach(function (button) {
        button.textContent = motionPaused ? 'Resume animations' : 'Pause animations';
      });
      if (ready) {
        var after = showcase.getBoundingClientRect();
        var travel = after.height - showcaseFrame.offsetHeight;
        var top = exit < 0 ? exit - travel : -fraction * travel;
        window.scrollBy({ top: after.top - top, behavior: 'instant' });
      }
      queuePictureUpdate();
    }

    document.documentElement.classList.add('project-scroll-ready');
    if (projectMotionQuery.addEventListener) projectMotionQuery.addEventListener('change', queuePictureUpdate);
    else if (projectMotionQuery.addListener) projectMotionQuery.addListener(queuePictureUpdate);
    applyMotionPreference();
  }

  // Native dialog handles focus return, tab trapping and Escape. Use one
  // enlarged canvas and suspend rendering of everything underneath it.
  viewer.querySelector('.viewer-close').addEventListener('click', function () { viewer.close(); });
  viewer.addEventListener('click', function (event) {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', function () {
    enlarged = null;
    pointerX = null;
    viewerStage.replaceChildren();
    viewerGuide.replaceChildren();
    queuePictureUpdate();
  });
  if (document.fullscreenEnabled && viewerShow.requestFullscreen) {
    full.hidden = false;
    full.addEventListener('click', function () {
      viewerShow.requestFullscreen().catch(function () {
        full.hidden = true;
      });
    });
    var exitFull = viewer.querySelector('.viewer-exit');
    exitFull.addEventListener('click', function () {
      if (document.fullscreenElement === viewerShow) document.exitFullscreen();
    });
    document.addEventListener('fullscreenchange', function () {
      if (viewer.open) (document.fullscreenElement === viewerShow ? exitFull : full).focus({preventScroll:true});
      queuePictureUpdate();
    });
  }
  viewer.addEventListener('keydown', function (event) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    orbit += event.key === 'ArrowRight' ? .2 : -.2;
    queuePictureUpdate();
  });
  viewerStage.addEventListener('pointerdown', function (event) {
    if (!event.isPrimary) return;
    viewerStage.setPointerCapture(event.pointerId);
    pointerX = event.clientX;
  });
  viewerStage.addEventListener('pointermove', function (event) {
    if (pointerX === null || !viewerStage.hasPointerCapture(event.pointerId)) return;
    orbit -= (event.clientX - pointerX) * 5 / viewerStage.clientWidth;
    pointerX = event.clientX;
    queuePictureUpdate();
  });
  viewerStage.addEventListener('lostpointercapture', function () { pointerX = null; });

  function addExpandButton(stage, options) {
    if (!viewer.showModal) return;
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'model-expand';
    button.title = 'Watch the 4K walkthrough';
    button.setAttribute('aria-label', 'Watch the 4K walkthrough of ' + options.title);
    button.setAttribute('aria-haspopup', 'dialog');
    button.innerHTML = '<span>4K</span><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6"/></svg>';
    button.addEventListener('click', function () {
      var steps = window.SceneGuide.build(viewerGuide, options, function (index) {
        enlarged.seek(index, elapsed);
        queuePictureUpdate();
      });
      enlarged = window.PortfolioModels.create(Object.assign({}, options, {uhd:true, guideBar:steps}));
      if (!enlarged) {
        viewerGuide.replaceChildren();
        return;
      }
      orbit = 0;
      viewerStage.appendChild(enlarged.element);
      viewer.querySelector('#model-title').textContent = options.title;
      viewer.showModal();
      queuePictureUpdate();
    });
    stage.removeAttribute('aria-hidden');
    stage.appendChild(button);
  }

  function watchModel(stage, heading, featured) {
    var section = stage.closest('section');
    var sectionId = section ? section.id : 'rtl';
    var title = heading.textContent.trim();
    var seed = 2166136261;
    (sectionId + ':' + title).split('').forEach(function (character) {
      seed ^= character.charCodeAt(0);
      seed = Math.imul(seed, 16777619);
    });

    var picture = document.createElement('div');
    picture.className = 'project-picture';
    stage.classList.add('project-preview');
    stage.appendChild(picture);
    stage.hidden = false;
    projectModels.set(stage, {
      picture: picture,
      active: null,
      options: { section: sectionId, title: title, seed: seed >>> 0, featured: featured }
    });
    var options = projectModels.get(stage).options;
    if (window.SceneGuide) {
      options.guideBar = window.SceneGuide.build(stage, options);
      addExpandButton(stage, options);
    }
    previewObserver.observe(stage);
  }

  if (previewObserver && window.PortfolioModels && document.createElement('canvas').getContext('2d')) {
    document.documentElement.classList.add('project-models-ready');

    document.querySelectorAll('.projects-grid .project-card').forEach(function (card) {
      var heading = card.querySelector('.card-title');
      if (!heading) return;
      var figure = document.createElement('figure');
      figure.className = 'project-art';
      figure.setAttribute('aria-hidden', 'true');
      card.prepend(figure);
      watchModel(figure, heading, false);
    });

    document.querySelectorAll('.featured-visual').forEach(function (stage) {
      var track = stage.closest('.featured');
      var frame = stage.closest('.featured-frame');
      var heading = frame && frame.querySelector('.featured-title');
      if (!track || !heading) return;
      pinnedScenes.set(stage, { track: track, frame: frame });
      watchModel(stage, heading, true);
    });
  }

  var showcaseFrame = showcase && showcase.querySelector('.showcase-stage');
  if (previewObserver && showcaseFrame && window.ChipShowcase) {
    showcase.classList.add('chip-ready');
    showcaseFrame.querySelector('.skip-intro').addEventListener('click', function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
      var bio = document.getElementById('hero');
      event.preventDefault();
      history.pushState(null, '', '#hero');
      bio.scrollIntoView({ behavior: 'instant' });
      bio.focus({ preventScroll: true });
    });
    pinnedScenes.set(showcaseFrame, { track: showcase, frame: showcaseFrame, chip: window.ChipShowcase(showcaseFrame, queuePictureUpdate) });
    previewObserver.observe(showcaseFrame);
  }

  /* ---------------------------------------------------------------
     2c) Collapse the long project grids.

     The domain grids run 15-38 cards each; left open, the page is
     ~45,000px on a phone and nobody reaches section 03. Show the first
     few and put the rest behind a toggle.

     This runs at load rather than being written into index.html on
     purpose: scripts/sync.py regenerates each <ul class="projects-grid">
     wholesale between its AUTO markers, so any button committed inside
     the grid would be erased on the next sync. Doing it here also means
     that with JS off every card is still in the document.
  --------------------------------------------------------------- */
  var GRID_PREVIEW = 6;

  Array.prototype.forEach.call(document.querySelectorAll('.projects-grid'), function (grid, i) {
    var cards = Array.prototype.slice.call(grid.querySelectorAll('.project-card'));
    // Two or three cards behind a toggle isn't worth the extra click.
    if (cards.length <= GRID_PREVIEW + 2) return;

    var hidden = cards.slice(GRID_PREVIEW);
    var section = grid.parentNode;
    while (section && section.nodeName !== 'SECTION') section = section.parentNode;
    if (!grid.id) grid.id = 'grid-' + (section && section.id ? section.id : i);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'grid-more';
    btn.setAttribute('aria-controls', grid.id);

    function apply(open) {
      hidden.forEach(function (card) { card.hidden = !open; });
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open
        ? 'Show fewer'
        : 'Show all ' + cards.length + ' builds';
    }

    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      apply(!open);
      // Collapsing from the bottom of a 38-card grid would leave the
      // reader stranded in whitespace — put them back at the grid.
      if (open && grid.getBoundingClientRect().top < 0) {
        grid.scrollIntoView({ block: 'start' });
      }
    });

    apply(false);
    grid.parentNode.insertBefore(btn, grid.nextSibling);
  });

  /* ---------------------------------------------------------------
     2d) Keep the "builds shipped" stat honest: count what's actually
         on the page rather than trusting a hand-typed number. The AI
         section cross-links builds from the four domain sections, so
         it is deliberately excluded from the tally. Collapsed cards
         still count — they are hidden, not absent.
  --------------------------------------------------------------- */
  var counters = document.querySelectorAll('[data-count-projects]');

  if (counters.length) {
    var builds = 0;
    ['#rtl', '#verification', '#codesign', '#comparch', '#aisystems'].forEach(function (sel) {
      var sec = document.querySelector(sel);
      if (!sec) return;
      builds += sec.querySelectorAll('.project-card').length;
      builds += sec.querySelectorAll('.featured').length; // featured build sits outside its grid
    });
    if (builds > 1) {
      Array.prototype.forEach.call(counters, function (el) { el.textContent = builds; });
    }
  }

  /* ---------------------------------------------------------------
     3) Mobile menu.
  --------------------------------------------------------------- */
  function openMenu() {
    mobileMenu.classList.add('open');
    mobileMenu.setAttribute('aria-hidden', 'false');
    menuBtn.setAttribute('aria-expanded', 'true');
    body.classList.add('menu-open');
    scrim.hidden = false;
  }

  function closeMenu() {
    mobileMenu.classList.remove('open');
    mobileMenu.setAttribute('aria-hidden', 'true');
    menuBtn.setAttribute('aria-expanded', 'false');
    body.classList.remove('menu-open');
    scrim.hidden = true;
  }

  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      if (mobileMenu.classList.contains('open')) closeMenu();
      else openMenu();
    });
  }
  if (scrim) scrim.addEventListener('click', closeMenu);

  if (mobileMenu) {
    mobileMenu.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeMenu();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && mobileMenu.classList.contains('open')) {
      closeMenu();
      menuBtn.focus();
    }
  });

  // Close the mobile menu if the viewport grows past the mobile breakpoint.
  var mq = window.matchMedia('(min-width: 769px)');
  var onMq = function (e) { if (e.matches) closeMenu(); };
  if (mq.addEventListener) mq.addEventListener('change', onMq);
  else if (mq.addListener) mq.addListener(onMq); // older Safari
})();

