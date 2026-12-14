/**
 * AURELIS Model United Nations 2027 — Interactive Client Script
 * Handles navigation, mobile menu, committee filtering, schedule tabs,
 * briefing/resource modals, FAQ accordion, registration demo validation,
 * and subtle scroll reveal animations.
 */

'use strict';

document.addEventListener('DOMContentLoaded', () => {
  initHeaderAndScrollSpy();
  initMobileMenu();
  initCommitteeFilters();
  initScheduleTabs();
  initFaqAccordion();
  initInfoModal();
  initRegistrationDemoForm();
  initPlaceholderSocialLinks();
  initBackToTop();
  initScrollReveal();
});

/* ==========================================================================
   Illustrative Briefing & Resource Data (Demonstration Content Only)
   ========================================================================== */

const COMMITTEE_DATA = {
  unsc: {
    eyebrow: 'Security & Crisis · Illustrative Committee',
    title: 'United Nations Security Council (UNSC)',
    selectValue: 'United Nations Security Council (UNSC)',
    meta: 'Delegation Format: Double Delegation · Experience: Advanced · Illustrative Example',
    agenda: 'Protecting Maritime Trade Corridors & Critical Undersea Infrastructure',
    summary:
      'As the organ bearing primary responsibility for international peace and security, this illustrative UNSC simulation tasks delegates with drafting binding operative frameworks for maritime corridor protection and rapid crisis de-escalation.',
    focusPoints: [
      'Jurisdictional coordination across Exclusive Economic Zones and international straits',
      'Rules of engagement and multilateral naval escort mandates',
      'Sanctions oversight and diplomatic verification mechanisms'
    ]
  },
  disec: {
    eyebrow: 'General Assembly · Illustrative Committee',
    title: 'Disarmament & International Security (DISEC)',
    selectValue: 'Disarmament & International Security (DISEC)',
    meta: 'Delegation Format: Single Delegation · Experience: Intermediate · Illustrative Example',
    agenda: 'Governance of Dual-Use Autonomous Systems & Orbital Debris Mitigation',
    summary:
      'Operating under the First Committee mandate, delegates examine transparency norms, confidence-building measures, and non-binding codes of conduct for emerging security technologies.',
    focusPoints: [
      'Meaningful human control standards in autonomous defense platforms',
      'Space traffic coordination and anti-debris attribution protocols',
      'Regional verification regimes for dual-use export controls'
    ]
  },
  ecosoc: {
    eyebrow: 'Specialized & ECOSOC · Illustrative Committee',
    title: 'Economic and Social Council (ECOSOC)',
    selectValue: 'Economic and Social Council (ECOSOC)',
    meta: 'Delegation Format: Single Delegation · Experience: All Levels · Illustrative Example',
    agenda: 'Sovereign Debt Architecture Reform & Resilient Transition Financing',
    summary:
      'This illustrative ECOSOC session explores coordinated debt-restructuring instruments and concessional capital mobilization for climate-vulnerable developing economies.',
    focusPoints: [
      'Debt-for-climate swap transparency and sovereign credit frameworks',
      'Multilateral development bank capital adequacy reforms',
      'Equitable liquidity access during acute external shocks'
    ]
  },
  unhrc: {
    eyebrow: 'General Assembly · Illustrative Committee',
    title: 'United Nations Human Rights Council (UNHRC)',
    selectValue: 'United Nations Human Rights Council (UNHRC)',
    meta: 'Delegation Format: Single Delegation · Experience: Beginner-Friendly · Illustrative Example',
    agenda: 'Algorithmic Accountability & Cross-Border Protections for Displaced Persons',
    summary:
      'Delegates evaluate how automated decision systems affect civil liberties, asylum adjudication, and humanitarian protection across international borders.',
    focusPoints: [
      'Independent auditability requirements for public-sector algorithmic tools',
      'Non-refoulement safeguards and biometric data governance',
      'Universal Periodic Review follow-up mechanisms'
    ]
  },
  unep: {
    eyebrow: 'Specialized & ECOSOC · Illustrative Committee',
    title: 'United Nations Environment Programme (UNEP)',
    selectValue: 'United Nations Environment Programme (UNEP)',
    meta: 'Delegation Format: Single Delegation · Experience: Beginner-Friendly · Illustrative Example',
    agenda: 'Transboundary Freshwater Treaties & Circular Critical-Mineral Stewardship',
    summary:
      'Focusing on long-term ecological governance, this illustrative council bridges upstream-downstream basin diplomacy with environmentally accountable mineral supply chains.',
    focusPoints: [
      'Data-sharing compacts for shared river basins and aquifers',
      'Traceability and tailings remediation standards in mineral extraction',
      'Urban nature-based adaptation financing for coastal municipalities'
    ]
  },
  hcc: {
    eyebrow: 'Historical Crisis · Illustrative Committee',
    title: 'Historical Crisis: 1975 Helsinki Accords',
    selectValue: 'Historical Crisis: 1975 Helsinki Accords (HCC-75)',
    meta: 'Delegation Format: Dynamic Crisis · Experience: Advanced · Illustrative Example',
    agenda: 'Navigating European Security, Trade & Human-Dimension Baskets (1975)',
    summary:
      'Set at the culmination of the Conference on Security and Co-operation in Europe, delegates manage live crisis updates while balancing sovereign border guarantees with humanitarian diplomacy.',
    focusPoints: [
      'Basket I confidence-building measures and military observer notifications',
      'Basket II East–West scientific and industrial exchange protocols',
      'Basket III human contacts, cultural access, and diplomatic leverage'
    ]
  }
};

const RESOURCE_DATA = {
  handbook: {
    eyebrow: 'Illustrative Sample Guide · No Download Required',
    title: 'Delegate Handbook (Sample Outline)',
    sections: [
      {
        heading: '1. Purpose & Diplomatic Conduct',
        body: 'This illustrative handbook summarizes the decorum expected inside AURELIS committee rooms. Delegates address the dais and fellow representatives in the third person, maintain courteous engagement during unmoderated caucuses, and uphold institutional neutrality when representing an assigned member state.'
      },
      {
        heading: '2. Western Business Attire Standard',
        list: [
          'Tailored suits, blazers, dress shirts or blouses, tailored trousers, or formal skirts',
          'Subdued diplomatic colour palettes (navy, charcoal, ivory, muted neutrals)',
          'Conservative closed-toe footwear; no casual denim, sneakers, or slogan apparel'
        ]
      },
      {
        heading: '3. Portfolio Demonstration Note',
        body: 'In a live conference, this guide would include campus transit maps, emergency contacts, and venue room assignments. Here it serves as a functional sample viewer.'
      }
    ]
  },
  rop: {
    eyebrow: 'Illustrative Sample Guide · Parliamentary Reference',
    title: 'Rules of Procedure (Sample Reference)',
    sections: [
      {
        heading: 'Precedence of Points & Motions',
        list: [
          'Point of Personal Privilege — Addresses physical comfort or audibility (may interrupt speaker only if inaudible).',
          'Point of Order — Raises a procedural concern regarding rule application.',
          'Point of Parliamentary Inquiry — Seeks clarification from the Chair on procedure.',
          'Motion to Adjourn / Suspend Debate — Highest procedural precedence during active sessions.',
          'Motion for a Moderated Caucus — Specifies total duration, individual speaking time, and focused topic.',
          'Motion for an Unmoderated Caucus — Suspends formal speaking for collaborative drafting.'
        ]
      },
      {
        heading: 'Yields & Voting Majorities',
        body: 'Substantive speakers may yield remaining time to the Chair, to another delegate, or to points of information. Procedural motions typically require a simple majority, whereas draft resolutions require a simple majority unless otherwise specified by committee mandate.'
      }
    ]
  },
  'position-paper': {
    eyebrow: 'Illustrative Sample Guide · Academic Standards',
    title: 'Position Paper Guidelines (Sample Framework)',
    sections: [
      {
        heading: 'Recommended Three-Part Structure',
        list: [
          'Part I — Topic Context & Mandate: Concise framing of the agenda item and relevant UN charter articles or treaties.',
          'Part II — Member State Policy: Historical voting record, domestic initiatives, and regional partnerships of your assigned state.',
          'Part III — Actionable Proposals: Concrete, implementable operative concepts ready for working-paper negotiation.'
        ]
      },
      {
        heading: 'Formatting Benchmarks (Illustrative)',
        body: 'Standard formatting recommends 1–2 pages per committee topic, 11–12 pt serif or clean sans-serif body text, single or 1.15 line spacing, and verifiable citations from official UN organs or treaty repositories.'
      }
    ]
  },
  preparation: {
    eyebrow: 'Illustrative Sample Guide · Pre-Conference Checklist',
    title: 'Preparation Resources (Sample Checklist)',
    sections: [
      {
        heading: 'Four-Step Delegation Preparation',
        list: [
          'Read the committee mandate and identify core disagreements across regional blocs.',
          'Review past General Assembly or Security Council resolutions via official UN Digital Library archives.',
          'Draft 3–4 concise opening speech hooks (45–60 seconds) adaptable to the Primary Speakers’ List.',
          'Outline preambulatory justifications and operative verbs before arriving at Committee Session I.'
        ]
      },
      {
        heading: 'Clause Drafting Tip',
        body: 'Effective operative clauses pair a clear action verb (e.g., Recommends, Establishes, Requests) with an accountable mechanism, timeline, and realistic funding or reporting pathway.'
      }
    ]
  }
};

/* ==========================================================================
   1. Sticky Header & Scroll Spy
   ========================================================================== */

function initHeaderAndScrollSpy() {
  const header = document.getElementById('site-header');
  const navLinks = Array.from(document.querySelectorAll('.desktop-nav .nav-link'));
  const sections = navLinks
    .map((link) => {
      const id = link.getAttribute('href');
      return id && id.startsWith('#') ? document.querySelector(id) : null;
    })
    .filter(Boolean);

  const updateHeaderState = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 24);
  };

  window.addEventListener('scroll', updateHeaderState, { passive: true });
  updateHeaderState();

  if (!('IntersectionObserver' in window) || sections.length === 0) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = `#${entry.target.id}`;
        navLinks.forEach((link) => {
          link.classList.toggle('is-active', link.getAttribute('href') === id);
        });
      });
    },
    {
      rootMargin: '-35% 0px -55% 0px',
      threshold: 0
    }
  );

  sections.forEach((sec) => observer.observe(sec));
}

/* ==========================================================================
   2. Responsive Mobile Menu
   ========================================================================== */

function initMobileMenu() {
  const toggleBtn = document.getElementById('mobile-menu-toggle');
  const drawer = document.getElementById('mobile-nav-drawer');
  if (!toggleBtn || !drawer) return;

  const drawerLinks = drawer.querySelectorAll('.mobile-nav-link');

  const setOpen = (isOpen) => {
    toggleBtn.setAttribute('aria-expanded', String(isOpen));
    toggleBtn.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
    drawer.hidden = !isOpen;
  };

  toggleBtn.addEventListener('click', () => {
    const currentlyOpen = toggleBtn.getAttribute('aria-expanded') === 'true';
    setOpen(!currentlyOpen);
  });

  drawerLinks.forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggleBtn.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggleBtn.focus();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth >= 992 && toggleBtn.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
    }
  });
}

/* ==========================================================================
   3. Committee Category Filters
   ========================================================================== */

function initCommitteeFilters() {
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
  const cards = Array.from(document.querySelectorAll('.committee-card'));
  if (filterBtns.length === 0 || cards.length === 0) return;

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter || 'all';

      filterBtns.forEach((item) => {
        const active = item === btn;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-selected', String(active));
      });

      cards.forEach((card) => {
        const match = filter === 'all' || card.dataset.category === filter;
        card.classList.toggle('is-hidden', !match);
        if (match) {
          card.classList.add('is-visible');
        }
      });
    });
  });
}

/* ==========================================================================
   4. Two-Day Schedule Tabs
   ========================================================================== */

function initScheduleTabs() {
  const tabs = Array.from(document.querySelectorAll('.schedule-tab'));
  const day1Panel = document.getElementById('schedule-day1');
  const day2Panel = document.getElementById('schedule-day2');
  if (tabs.length === 0 || !day1Panel || !day2Panel) return;

  const panels = {
    day1: day1Panel,
    day2: day2Panel
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const selectedDay = tab.dataset.day;

      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });

      Object.entries(panels).forEach(([key, panel]) => {
        const active = key === selectedDay;
        panel.hidden = !active;
        panel.classList.toggle('is-active', active);
      });
    });
  });
}

/* ==========================================================================
   5. Interactive FAQ Accordion
   ========================================================================== */

function initFaqAccordion() {
  const triggers = Array.from(document.querySelectorAll('.faq-trigger'));
  if (triggers.length === 0) return;

  triggers.forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const isExpanded = trigger.getAttribute('aria-expanded') === 'true';
      const panelId = trigger.getAttribute('aria-controls');
      const targetPanel = panelId ? document.getElementById(panelId) : null;

      // Collapse other items for a clean editorial cadence
      triggers.forEach((otherTrigger) => {
        if (otherTrigger !== trigger) {
          otherTrigger.setAttribute('aria-expanded', 'false');
          const otherId = otherTrigger.getAttribute('aria-controls');
          const otherPanel = otherId ? document.getElementById(otherId) : null;
          if (otherPanel) otherPanel.hidden = true;
        }
      });

      trigger.setAttribute('aria-expanded', String(!isExpanded));
      if (targetPanel) {
        targetPanel.hidden = isExpanded;
      }
    });
  });
}

/* ==========================================================================
   6. Briefing & Resource Modal
   ========================================================================== */

function initInfoModal() {
  const modal = document.getElementById('info-modal');
  const eyebrowEl = document.getElementById('modal-eyebrow');
  const titleEl = document.getElementById('modal-title');
  const bodyEl = document.getElementById('modal-body');
  const closeBtn = document.getElementById('modal-close-btn');
  const secondaryCloseBtn = document.getElementById('modal-secondary-close');
  const registerCta = document.getElementById('modal-register-cta');

  if (!modal || !eyebrowEl || !titleEl || !bodyEl) return;

  let lastTrigger = null;

  const openModal = (triggerEl) => {
    lastTrigger = triggerEl || null;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    if (closeBtn) closeBtn.focus();
  };

  const closeModal = () => {
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
  };

  const renderCommitteeModal = (key, triggerEl) => {
    const data = COMMITTEE_DATA[key];
    if (!data) return;

    eyebrowEl.textContent = data.eyebrow;
    titleEl.textContent = data.title;
    bodyEl.replaceChildren();

    const metaBox = document.createElement('div');
    metaBox.className = 'modal-meta-box';
    const metaStrong = document.createElement('strong');
    metaStrong.textContent = 'Illustrative Agenda: ';
    metaBox.appendChild(metaStrong);
    metaBox.appendChild(document.createTextNode(data.agenda));
    metaBox.appendChild(document.createElement('br'));
    const metaSmall = document.createElement('span');
    metaSmall.textContent = data.meta;
    metaBox.appendChild(metaSmall);

    const summaryP = document.createElement('p');
    summaryP.textContent = data.summary;

    const focusHeading = document.createElement('h3');
    focusHeading.textContent = 'Illustrative Debate Sub-Topics';

    const focusList = document.createElement('ul');
    data.focusPoints.forEach((point) => {
      const li = document.createElement('li');
      li.textContent = point;
      focusList.appendChild(li);
    });

    bodyEl.append(metaBox, summaryP, focusHeading, focusList);

    if (registerCta) {
      registerCta.hidden = false;
      registerCta.dataset.selectCommittee = data.selectValue;
    }

    openModal(triggerEl);
  };

  const renderResourceModal = (key, triggerEl) => {
    const data = RESOURCE_DATA[key];
    if (!data) return;

    eyebrowEl.textContent = data.eyebrow;
    titleEl.textContent = data.title;
    bodyEl.replaceChildren();

    data.sections.forEach((section) => {
      const h3 = document.createElement('h3');
      h3.textContent = section.heading;
      bodyEl.appendChild(h3);

      if (section.body) {
        const p = document.createElement('p');
        p.textContent = section.body;
        bodyEl.appendChild(p);
      }

      if (Array.isArray(section.list)) {
        const ul = document.createElement('ul');
        section.list.forEach((item) => {
          const li = document.createElement('li');
          li.textContent = item;
          ul.appendChild(li);
        });
        bodyEl.appendChild(ul);
      }
    });

    if (registerCta) {
      registerCta.hidden = true;
      delete registerCta.dataset.selectCommittee;
    }

    openModal(triggerEl);
  };

  document.querySelectorAll('.learn-more-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      renderCommitteeModal(btn.dataset.committee, btn);
    });
  });

  document.querySelectorAll('.resource-link').forEach((btn) => {
    btn.addEventListener('click', () => {
      renderResourceModal(btn.dataset.resource, btn);
    });
  });

  if (registerCta) {
    registerCta.addEventListener('click', () => {
      const preferred = registerCta.dataset.selectCommittee;
      const committeeSelect = document.getElementById('reg-committee');
      const form = document.getElementById('registration-form');
      const successBox = document.getElementById('registration-success');

      if (form && successBox && !successBox.hidden) {
        successBox.hidden = true;
        form.hidden = false;
      }

      if (committeeSelect && preferred) {
        committeeSelect.value = preferred;
      }

      closeModal();
    });
  }

  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (secondaryCloseBtn) secondaryCloseBtn.addEventListener('click', closeModal);

  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeModal();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modal.hidden) {
      closeModal();
    }
  });
}

/* ==========================================================================
   7. Delegate Registration
   ========================================================================== */

function initRegistrationDemoForm() {
  const form = document.getElementById('registration-form');
  const successBox = document.getElementById('registration-success');
  const summaryEl = document.getElementById('registration-summary');
  const resetBtn = document.getElementById('reset-registration-btn');

  if (!form || !successBox || !summaryEl) return;

  const fields = {
    name: {
      input: document.getElementById('reg-name'),
      error: document.getElementById('reg-name-error'),
      validate: (val) => (val.trim().length >= 2 ? '' : 'Please enter your full name (at least 2 characters).')
    },
    email: {
      input: document.getElementById('reg-email'),
      error: document.getElementById('reg-email-error'),
      validate: (val) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val.trim()) ? '' : 'Please enter a valid email address.')
    },
    institution: {
      input: document.getElementById('reg-institution'),
      error: document.getElementById('reg-institution-error'),
      validate: (val) => (val.trim().length >= 2 ? '' : 'Please enter an institution or delegation name.')
    },
    role: {
      input: document.getElementById('reg-role'),
      error: document.getElementById('reg-role-error'),
      validate: (val) => (val ? '' : 'Please select your registration capacity.')
    },
    committee: {
      input: document.getElementById('reg-committee'),
      error: document.getElementById('reg-committee-error'),
      validate: (val) => (val ? '' : 'Please choose an illustrative committee preference.')
    },
    experience: {
      input: document.getElementById('reg-experience'),
      error: document.getElementById('reg-experience-error'),
      validate: (val) => (val ? '' : 'Please select your MUN experience level.')
    },
    password: {
      input: document.getElementById('reg-password'),
      error: document.getElementById('reg-password-error'),
      validate: (val) => (val.length >= 8 ? '' : 'Use at least 8 characters for your password.')
    },
    passwordConfirm: {
      input: document.getElementById('reg-password-confirm'),
      error: document.getElementById('reg-password-confirm-error'),
      validate: (val) => (val === fields.password.input.value ? '' : 'Passwords do not match.')
    },
    ack: {
      input: document.getElementById('reg-demo-ack'),
      error: document.getElementById('reg-ack-error'),
      validate: (_, el) => (el.checked ? '' : 'Please agree to create your delegate account.')
    }
  };

  const setFieldError = (fieldObj, message) => {
    if (!fieldObj.input || !fieldObj.error) return;
    const group = fieldObj.input.closest('.form-group');
    fieldObj.error.textContent = message;
    if (group) {
      group.classList.toggle('has-error', Boolean(message));
    }
    fieldObj.input.setAttribute('aria-invalid', message ? 'true' : 'false');
  };

  Object.values(fields).forEach((fieldObj) => {
    if (!fieldObj.input) return;
    const eventName = fieldObj.input.type === 'checkbox' || fieldObj.input.tagName === 'SELECT' ? 'change' : 'input';
    fieldObj.input.addEventListener(eventName, () => {
      const msg = fieldObj.validate(fieldObj.input.value, fieldObj.input);
      setFieldError(fieldObj, msg);
    });
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    let firstInvalid = null;

    Object.values(fields).forEach((fieldObj) => {
      if (!fieldObj.input) return;
      const msg = fieldObj.validate(fieldObj.input.value, fieldObj.input);
      setFieldError(fieldObj, msg);
      if (msg && !firstInvalid) {
        firstInvalid = fieldObj.input;
      }
    });

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    // Check Supabase client availability
    if (!window.supabaseClient) {
      const errEl = document.getElementById('registration-error');
      if (errEl) {
        errEl.textContent = 'Supabase is not configured. Please set up supabase-config.local.js.';
        errEl.hidden = false;
      }
      return;
    }

    const name = fields.name.input.value.trim();
    const email = fields.email.input.value.trim().toLowerCase();
    const institution = fields.institution.input.value.trim();
    const role = fields.role.input.value;
    const committee = fields.committee.input.value;
    const experience = fields.experience.input.value;
    const password = fields.password.input.value;

    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating account...';

    try {
      // Step 1: Sign up with Supabase Auth
      const { data: authData, error: authError } = await window.supabaseClient.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name,
            institution,
            committee,
            experience,
            registration_capacity: role,
          },
        },
      });

      if (authError) throw authError;

      if (!authData.user) {
        throw new Error('Account creation failed. Please try again.');
      }

      // Step 2: Show success and offer to sign in
      summaryEl.replaceChildren();
      const wrapper = document.createElement('div');
      wrapper.className = 'success-summary-item';
      const dt = document.createElement('dt');
      dt.textContent = 'Status';
      const dd = document.createElement('dd');
      dd.textContent = 'Auth account created. Please check your email to confirm, then sign in.';
      wrapper.append(dt, dd);
      summaryEl.appendChild(wrapper);

      form.hidden = true;
      successBox.hidden = false;
      successBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

      // Add a "Sign In" button to the success box
      const signInBtn = document.createElement('button');
      signInBtn.type = 'button';
      signInBtn.className = 'btn btn-gold';
      signInBtn.textContent = 'Go to Sign In';
      signInBtn.addEventListener('click', () => {
        window.location.href = 'login.html';
      });
      successBox.appendChild(signInBtn);

    } catch (error) {
      console.error('Registration error:', error);
      const errEl = document.getElementById('registration-error');
      if (errEl) {
        errEl.textContent = error.message || 'Unable to create account. Please try again.';
        errEl.hidden = false;
      }
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create Delegate Account';
    }
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      form.reset();
      Object.values(fields).forEach((fieldObj) => setFieldError(fieldObj, ''));
      successBox.hidden = true;
      form.hidden = false;
      fields.name.input.focus();
    });
  }
}

/* ==========================================================================
   8. Placeholder Social Link Feedback (No Broken Links)
   ========================================================================== */

function initPlaceholderSocialLinks() {
  const buttons = document.querySelectorAll('.social-placeholder-btn');
  const noteEl = document.getElementById('social-status-note');
  if (buttons.length === 0) return;

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const channel = btn.dataset.channel || 'Social Channel';
      if (noteEl) {
        noteEl.textContent = `${channel} is an illustrative placeholder — no external account exists for this portfolio demo.`;
      }
      const contactSection = document.getElementById('contact');
      if (contactSection && btn.closest('.site-footer')) {
        contactSection.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });
}

/* ==========================================================================
   9. Back to Top
   ========================================================================== */

function initBackToTop() {
  const backToTopBtn = document.getElementById('back-to-top');
  if (!backToTopBtn) return;

  backToTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

/* ==========================================================================
   10. Subtle Scroll Reveal
   ========================================================================== */

function initScrollReveal() {
  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  if (revealEls.length === 0) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      });
    },
    {
      threshold: 0.12,
      rootMargin: '0px 0px -36px 0px'
    }
  );

  revealEls.forEach((el) => observer.observe(el));
}
