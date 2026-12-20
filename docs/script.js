/* ===== UniBucket Landing Page Scripts ===== */

document.addEventListener('DOMContentLoaded', () => {
  // ---------- Navbar scroll effect ----------
  const nav = document.getElementById('nav');
  const onScroll = () => {
    nav.classList.toggle('scrolled', window.scrollY > 40);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---------- Mobile nav toggle ----------
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');

  const setNavOpen = (open) => {
    navLinks.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', String(open));
  };

  if (navToggle && navLinks) {
    navToggle.setAttribute('aria-expanded', 'false');
    if (!navToggle.hasAttribute('aria-controls') && navLinks.id) {
      navToggle.setAttribute('aria-controls', navLinks.id);
    }

    navToggle.addEventListener('click', () => {
      setNavOpen(!navLinks.classList.contains('open'));
    });

    // Close mobile nav on link click
    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => setNavOpen(false));
    });

    // Close mobile nav on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) {
        setNavOpen(false);
        navToggle.focus();
      }
    });

    // Close mobile nav when clicking outside
    document.addEventListener('click', (e) => {
      if (
        navLinks.classList.contains('open') &&
        !navLinks.contains(e.target) &&
        !navToggle.contains(e.target)
      ) {
        setNavOpen(false);
      }
    });
  }

  // ---------- Comparison table horizontal scroll cue ----------
  document.querySelectorAll('.compare-table-outer').forEach(outer => {
    const wrap = outer.querySelector('.compare-table-wrap');
    if (!wrap) return;
    const updateScrollState = () => {
      const scrollable = wrap.scrollWidth > wrap.clientWidth + 2;
      const atEnd = wrap.scrollLeft + wrap.clientWidth >= wrap.scrollWidth - 2;
      outer.classList.toggle('is-scrollable', scrollable);
      outer.classList.toggle('is-scrolled-end', atEnd);
    };
    wrap.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState, { passive: true });
    updateScrollState();
  });

  // ---------- Screenshot carousel ----------
  const carouselEl = document.querySelector('.carousel');
  const slides = document.querySelectorAll('.carousel-slide');
  const dots = document.querySelectorAll('.carousel-dot');
  const prevBtn = document.querySelector('.carousel-btn.prev');
  const nextBtn = document.querySelector('.carousel-btn.next');
  let currentSlide = 0;
  let autoplayTimer;
  let isPaused = false;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function goToSlide(index) {
    if (!slides.length) return;
    const nextIndex = (index + slides.length) % slides.length;
    slides[currentSlide].classList.remove('active');
    if (dots[currentSlide]) {
      dots[currentSlide].classList.remove('active');
      dots[currentSlide].removeAttribute('aria-current');
    }
    currentSlide = nextIndex;
    slides[currentSlide].classList.add('active');
    if (dots[currentSlide]) {
      dots[currentSlide].classList.add('active');
      dots[currentSlide].setAttribute('aria-current', 'true');
    }
  }

  function nextSlide() {
    goToSlide(currentSlide + 1);
  }

  function startAutoplay() {
    if (prefersReducedMotion || isPaused || slides.length <= 1) return;
    clearInterval(autoplayTimer);
    autoplayTimer = setInterval(nextSlide, 5000);
  }

  function stopAutoplay() {
    clearInterval(autoplayTimer);
  }

  function resetAutoplay() {
    stopAutoplay();
    startAutoplay();
  }

  dots.forEach(dot => {
    dot.addEventListener('click', () => {
      goToSlide(parseInt(dot.dataset.index, 10));
      resetAutoplay();
    });
  });

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      goToSlide(currentSlide - 1);
      resetAutoplay();
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      goToSlide(currentSlide + 1);
      resetAutoplay();
    });
  }

  if (carouselEl && slides.length > 1) {
    carouselEl.addEventListener('mouseenter', () => { isPaused = true; stopAutoplay(); });
    carouselEl.addEventListener('mouseleave', () => { isPaused = false; startAutoplay(); });
    carouselEl.addEventListener('focusin', () => { isPaused = true; stopAutoplay(); });
    carouselEl.addEventListener('focusout', () => { isPaused = false; startAutoplay(); });
    carouselEl.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        goToSlide(currentSlide - 1);
        resetAutoplay();
      } else if (e.key === 'ArrowRight') {
        goToSlide(currentSlide + 1);
        resetAutoplay();
      }
    });
    if (dots[0]) dots[0].setAttribute('aria-current', 'true');
    startAutoplay();
  }

  // ---------- Scroll-triggered reveal animations ----------
  const revealElements = document.querySelectorAll('.reveal');

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );

  revealElements.forEach(el => revealObserver.observe(el));

  // ---------- Smooth scroll for anchor links ----------
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const target = document.querySelector(anchor.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // ---------- Dynamic copyright year ----------
  document.querySelectorAll('.copyright-year').forEach(el => {
    el.textContent = new Date().getFullYear();
  });

  // ---------- Auto-resolve latest release download URLs ----------
  initDownloadButtons();

  // ---------- Provider hub live search ----------
  initProviderSearch();

  // ---------- Guide table copy buttons for endpoints ----------
  initGuideCodeCopy();
});

/**
 * Progressive-enhancement filter for providers.html.
 */
function initProviderSearch() {
  const input = document.getElementById('providerSearch');
  if (!input) return;

  const groups = Array.from(document.querySelectorAll('[data-provider-group]'));
  const countEl = document.getElementById('providerSearchCount');
  const emptyEl = document.getElementById('providerEmptyState');
  const emptyQueryEl = document.getElementById('providerEmptyQuery');
  const clearBtn = document.getElementById('providerSearchClear');
  const total = document.querySelectorAll('.provider-hub-card').length;

  const applyFilter = () => {
    const q = input.value.trim().toLowerCase();
    let visible = 0;

    groups.forEach(group => {
      const cards = Array.from(group.querySelectorAll('.provider-hub-card'));
      let groupVisible = 0;
      cards.forEach(card => {
        let match = true;
        if (q) {
          const title = (card.querySelector('h3')?.textContent || '').toLowerCase();
          const badge = (card.querySelector('.provider-badge')?.textContent || '').toLowerCase();
          const codes = Array.from(card.querySelectorAll('code')).map(c => c.textContent.toLowerCase()).join(' ');
          const desc = (card.querySelector('p')?.textContent || '').toLowerCase();
          const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const wordMatch = new RegExp(`\\b${escaped}`, 'i');
          match =
            title.includes(q) ||
            badge.includes(q) ||
            codes.includes(q) ||
            wordMatch.test(desc);
        }
        card.hidden = !match;
        if (match) {
          groupVisible += 1;
          visible += 1;
        }
      });
      group.hidden = groupVisible === 0;
    });

    if (countEl) {
      countEl.textContent = q ? `${visible} of ${total} providers` : `${total} providers`;
    }
    if (emptyEl) {
      emptyEl.hidden = visible > 0;
      if (emptyQueryEl) emptyQueryEl.textContent = input.value.trim();
    }
  };

  input.addEventListener('input', applyFilter);
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      input.value = '';
      applyFilter();
      input.focus();
    });
  }
}

/**
 * Adds a lightweight copy button next to endpoint URLs in provider guide tables.
 */
function initGuideCodeCopy() {
  const codes = document.querySelectorAll('.guide-table td code');
  if (!codes.length || !navigator.clipboard) return;

  codes.forEach(code => {
    const text = code.textContent.trim();
    if (!/^https?:\/\//i.test(text)) return;

    const wrapper = document.createElement('span');
    wrapper.className = 'guide-code-cell';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'guide-copy-btn';
    btn.textContent = 'Copy';
    btn.setAttribute('aria-label', `Copy ${text}`);

    btn.addEventListener('click', () => {
      navigator.clipboard.writeText(text).then(() => {
        btn.textContent = 'Copied';
        btn.classList.add('copied');
        setTimeout(() => {
          btn.textContent = 'Copy';
          btn.classList.remove('copied');
        }, 1600);
      }).catch(() => {});
    });

    code.parentNode.insertBefore(wrapper, code);
    wrapper.appendChild(code);
    wrapper.appendChild(btn);
  });
}

/**
 * Automatically fetch the latest release assets from GitHub and bind direct download
 * links to Windows, macOS, and Linux download buttons.
 */
function initDownloadButtons() {
  const winBtn = document.getElementById('download-win');
  const macArmBtn = document.getElementById('download-mac-arm64');
  const macX64Btn = document.getElementById('download-mac-x64');
  const linuxBtn = document.getElementById('download-linux');
  const linuxDebBtn = document.getElementById('download-linux-deb');
  const linuxRpmBtn = document.getElementById('download-linux-rpm');

  // If download buttons are not present on this page, exit early
  if (!winBtn && !macArmBtn && !macX64Btn && !linuxBtn && !linuxDebBtn && !linuxRpmBtn) return;

  const RELEASES_API = 'https://api.github.com/repos/LinkFuture/linkfuture.github.io/releases/latest';

  fetch(RELEASES_API)
    .then(res => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then(release => {
      const assets = release.assets || [];
      if (!assets.length) return;

      // Helper to find asset by pattern
      const findAssetUrl = (predicate) => {
        const item = assets.find(predicate);
        return item ? item.browser_download_url : null;
      };

      // Windows: prefer x64 install.exe
      const winUrl =
        findAssetUrl(a => a.name.includes('win-x64') && a.name.endsWith('-install.exe')) ||
        findAssetUrl(a => a.name.includes('win') && a.name.endsWith('-install.exe')) ||
        findAssetUrl(a => a.name.includes('win') && a.name.endsWith('.exe') && !a.name.endsWith('.blockmap'));

      // macOS: bind Apple Silicon (arm64) and Intel (x64) explicitly
      const macArmUrl = findAssetUrl(a => a.name.includes('mac-arm64') && a.name.endsWith('.dmg'));
      const macX64Url = findAssetUrl(a => a.name.includes('mac-x64') && a.name.endsWith('.dmg'));

      // Linux: bind AppImage, .deb, and .rpm explicitly
      const linuxAppImageUrl = findAssetUrl(a => a.name.endsWith('.AppImage'));
      const linuxDebUrl = findAssetUrl(a => a.name.endsWith('.deb'));
      const linuxRpmUrl = findAssetUrl(a => a.name.endsWith('.rpm'));

      if (winBtn && winUrl) winBtn.href = winUrl;
      if (macArmBtn && macArmUrl) macArmBtn.href = macArmUrl;
      if (macX64Btn && macX64Url) macX64Btn.href = macX64Url;
      if (linuxBtn && linuxAppImageUrl) linuxBtn.href = linuxAppImageUrl;
      if (linuxDebBtn && linuxDebUrl) linuxDebBtn.href = linuxDebUrl;
      if (linuxRpmBtn && linuxRpmUrl) linuxRpmBtn.href = linuxRpmUrl;
    })
    .catch(err => {
      // Gracefully fall back to the release page link already in href
      console.warn('Could not auto-resolve direct download links from latest release:', err);
    });
}
