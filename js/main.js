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
     2) Stagger the hero and reveal sections and individual cards.
  --------------------------------------------------------------- */
  if ('IntersectionObserver' in window) {
    var revealObserver = new IntersectionObserver(function (entries) {
      var cardCounts = new Map();
      entries.forEach(function (entry) {
        var item = entry.target;
        if (!entry.isIntersecting || item.hidden || !item.classList.contains('reveal-pending')) return;

        var delay = '';
        if (item.classList.contains('project-card')) {
          var grid = item.parentElement;
          var count = cardCounts.get(grid) || 0;
          delay = Math.min(count, 2) * 55 + 'ms';
          cardCounts.set(grid, count + 1);
        }
        showReveal(item, !reducedMotion.matches && !item.contains(document.activeElement), delay);
      });
    });

    function showReveal(item, animate, delay) {
      revealObserver.unobserve(item);
      item.classList.remove('reveal-pending', 'reveal-in');
      if (!animate) return;

      if (delay) item.style.setProperty('--reveal-delay', delay);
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

    document.querySelectorAll('.reveal:not(.projects-grid), .projects-grid .project-card').forEach(function (item) {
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

  function scrollProgress(position, distance) {
    return Math.max(0, Math.min(1, position / distance)).toFixed(3);
  }

  function updatePictures() {
    pictureFrame = 0;
    var animate = projectMotionQuery.matches && !motionPaused;
    var viewport = window.innerHeight;
    var poses = [];
    // Read bounds together and only update the artwork that is on screen.
    visiblePreviews.forEach(function (stage) {
      var scene = pinnedScenes.get(stage);
      var bounds = (scene ? scene.track : stage).getBoundingClientRect();
      var progress = scrollProgress(viewport - bounds.top, viewport + bounds.height);
      var pinnedProgress = null;
      if (scene) {
        var frame = scene.frame.getBoundingClientRect();
        var travel = bounds.height - frame.height;
        if (travel > 1) pinnedProgress = scrollProgress(frame.top - bounds.top, travel);
      }
      poses.push({ stage: stage, progress: progress, scene: scene, pinnedProgress: pinnedProgress });
    });
    poses.forEach(function (pose) {
      if (animate && pose.scene) {
        var sceneProgress = pose.pinnedProgress || '0';
        pose.scene.track.style.setProperty(pose.scene.property, sceneProgress);
        pose.scene.track.toggleAttribute('data-scene-caption', Number(sceneProgress) >= pose.scene.captionThreshold);
      }
      var model = projectModels.get(pose.stage);
      if (!model) return;

      if (animate) {
        pose.stage.style.setProperty('--picture-progress', pose.progress);
        pose.stage.classList.add('project-preview-visible');
      }
      if (!model.active) {
        model.active = window.PortfolioModels.create(model.options);
        if (!model.active) return;
        model.picture.appendChild(model.active.element);
      }
      var modelProgress = animate ? Number(pose.pinnedProgress || pose.progress) : .5;
      model.active.draw(modelProgress);
    });
  }

  function queuePictureUpdate() {
    if (!pictureFrame && visiblePreviews.size) {
      pictureFrame = window.requestAnimationFrame(updatePictures);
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
          stage.classList.remove('project-preview-visible');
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

    var motionPreference = 'portfolio-project-motion';
    try {
      motionPaused = window.localStorage.getItem(motionPreference) === 'paused';
    } catch (_) {
      // Keep the control usable when storage is unavailable.
    }

    var motionButtons = Array.prototype.map.call(document.querySelectorAll('.project-subject, .showcase-controls'), function (subject) {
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
      document.documentElement.classList.toggle('project-motion-paused', motionPaused);
      motionButtons.forEach(function (button) {
        button.textContent = motionPaused ? 'Resume animations' : 'Pause animations';
      });
      queuePictureUpdate();
    }

    document.documentElement.classList.add('project-scroll-ready');
    if (projectMotionQuery.addEventListener) projectMotionQuery.addEventListener('change', queuePictureUpdate);
    else if (projectMotionQuery.addListener) projectMotionQuery.addListener(queuePictureUpdate);
    applyMotionPreference();
  }

  function watchModel(stage, heading, tags, featured) {
    var section = stage.closest('section');
    var sectionId = section ? section.id : 'rtl';
    var title = heading.textContent.trim();
    var tagNames = Array.prototype.map.call(tags, function (tag) {
      return tag.textContent.trim();
    });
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
      options: { section: sectionId, title: title, tags: tagNames, seed: seed >>> 0, featured: featured }
    });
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
      watchModel(figure, heading, card.querySelectorAll('.card-tech li'), false);
    });

    document.querySelectorAll('.featured-visual').forEach(function (stage) {
      var track = stage.closest('.featured');
      var frame = stage.closest('.featured-frame');
      var heading = frame && frame.querySelector('.featured-title');
      if (!track || !heading) return;
      pinnedScenes.set(stage, { track: track, frame: frame, property: '--featured-progress', captionThreshold: .61 });
      watchModel(stage, heading, frame.querySelectorAll('.tech-list li'), true);
    });
  }

  var showcase = document.getElementById('build-showcase');
  var showcaseFrame = showcase && showcase.querySelector('.showcase-stage');
  if (previewObserver && showcaseFrame) {
    pinnedScenes.set(showcaseFrame, { track: showcase, frame: showcaseFrame, property: '--showcase-progress', captionThreshold: .71 });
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

