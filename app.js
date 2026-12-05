/* Look n Inside — interactions */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EMAIL = '2sangeun@kakao.com';

  /* ---------- header ---------- */
  var header = document.getElementById('siteHeader');
  function onScroll() {
    if (!header) return;
    header.classList.toggle('is-stuck', window.scrollY > 12);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- mobile nav ---------- */
  var toggle = document.getElementById('navToggle');
  var nav = document.getElementById('nav');
  function closeNav() {
    if (!nav || !toggle) return;
    nav.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', '메뉴 열기');
    document.body.style.overflow = '';
  }
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
      document.body.style.overflow = open && window.innerWidth <= 760 ? 'hidden' : '';
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeNav();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeNav();
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 760) closeNav();
    });
  }

  /* ---------- scroll reveal ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window && !reduceMotion) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
        if (entry.target.classList.contains('stats')) countUp(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
    var statsEl = document.querySelector('.stats');
    if (statsEl) countUp(statsEl, true);
  }

  /* ---------- number count-up ---------- */
  function countUp(root, instant) {
    var nums = root.querySelectorAll('[data-count]');
    Array.prototype.forEach.call(nums, function (el) {
      var target = parseInt(el.getAttribute('data-count'), 10);
      if (isNaN(target)) return;
      if (instant || reduceMotion) { el.textContent = String(target); return; }
      var start = null;
      var duration = 1300;
      function step(ts) {
        if (start === null) start = ts;
        var p = Math.min((ts - start) / duration, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = String(Math.round(target * eased));
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = String(target);
      }
      requestAnimationFrame(step);
    });
  }

  /* ---------- active nav link ---------- */
  var sections = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
  if ('IntersectionObserver' in window && sections.length) {
    var visible = {};
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        visible[entry.target.id] = entry.isIntersecting ? entry.intersectionRatio : 0;
      });
      var bestId = null;
      var bestRatio = 0;
      Object.keys(visible).forEach(function (id) {
        if (visible[id] > bestRatio) { bestRatio = visible[id]; bestId = id; }
      });
      navLinks.forEach(function (link) {
        var isActive = bestId && link.getAttribute('href') === '#' + bestId;
        link.classList.toggle('is-active', !!isActive);
      });
    }, { rootMargin: '-45% 0px -45% 0px', threshold: [0, 0.2, 0.5, 1] });
    sections.forEach(function (s) { navObserver.observe(s); });
  }

  /* ---------- copy email ---------- */
  var copyBtn = document.getElementById('copyEmail');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var value = copyBtn.getAttribute('data-email') || EMAIL;
      var done = function () {
        var original = copyBtn.textContent;
        copyBtn.textContent = '복사됨';
        window.setTimeout(function () { copyBtn.textContent = original; }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(done).catch(function () { legacyCopy(value, done); });
      } else {
        legacyCopy(value, done);
      }
    });
  }
  function legacyCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { /* ignore */ }
    document.body.removeChild(ta);
  }

  /* ---------- year ---------- */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- inquiry form ---------- */
  var form = document.getElementById('inquiryForm');
  if (!form) return;

  var statusEl = document.getElementById('formStatus');
  var fallbackEl = document.getElementById('formFallback');
  var mailtoLink = document.getElementById('mailtoLink');
  var submitBtn = document.getElementById('submitBtn');
  var TYPE_LABEL = {
    lecture: '강의 · 출강',
    consulting: '퍼스널컬러 컨설팅',
    certification: '자격증 과정',
    kit: '진단지 · 드레이프 교구',
    etc: '그 외'
  };

  var fields = {
    name: form.querySelector('#name'),
    organization: form.querySelector('#organization'),
    contact: form.querySelector('#contactInfo'),
    type: form.querySelector('#type'),
    message: form.querySelector('#message'),
    consent: form.querySelector('#consent')
  };

  function setError(field, message) {
    var wrap = field.closest('.field');
    if (!wrap) return;
    wrap.classList.toggle('has-error', !!message);
    var msg = wrap.querySelector('.error-msg');
    if (message) {
      if (!msg) {
        msg = document.createElement('p');
        msg.className = 'error-msg';
        wrap.appendChild(msg);
      }
      msg.textContent = message;
    }
  }

  function validate() {
    var firstBad = null;
    var name = fields.name.value.trim();
    var contact = fields.contact.value.trim();
    var message = fields.message.value.trim();

    if (name.length < 1) { setError(fields.name, '이름을 입력해 주세요.'); firstBad = firstBad || fields.name; }
    else setError(fields.name, '');

    if (contact.length < 3) { setError(fields.contact, '연락받으실 이메일이나 전화번호를 입력해 주세요.'); firstBad = firstBad || fields.contact; }
    else setError(fields.contact, '');

    if (!fields.type.value) { setError(fields.type, '문의 유형을 선택해 주세요.'); firstBad = firstBad || fields.type; }
    else setError(fields.type, '');

    if (message.length < 5) { setError(fields.message, '문의 내용을 5자 이상 적어 주세요.'); firstBad = firstBad || fields.message; }
    else setError(fields.message, '');

    if (!fields.consent.checked) {
      var consentWrap = fields.consent.closest('.field');
      if (consentWrap) {
        consentWrap.classList.add('has-error');
        var cm = consentWrap.querySelector('.error-msg');
        if (!cm) {
          cm = document.createElement('p');
          cm.className = 'error-msg';
          consentWrap.appendChild(cm);
        }
        cm.textContent = '문의 응대를 위해 동의가 필요합니다.';
      }
      firstBad = firstBad || fields.consent;
    } else {
      var cw = fields.consent.closest('.field');
      if (cw) cw.classList.remove('has-error');
    }

    if (firstBad) {
      firstBad.focus({ preventScroll: false });
      setStatus('입력하지 않았거나 확인이 필요한 항목이 있습니다.', 'error');
      return null;
    }

    return {
      name: name,
      organization: fields.organization.value.trim(),
      contact: contact,
      inquiry_type: fields.type.value,
      message: message,
      website: form.querySelector('#website').value,
      source: 'look-n-inside'
    };
  }

  function setStatus(text, kind) {
    if (!statusEl) return;
    statusEl.textContent = text || '';
    statusEl.classList.remove('is-error', 'is-ok');
    if (kind) statusEl.classList.add('is-' + kind);
  }

  function buildMailto(data) {
    var subject = '[Look n Inside] ' + (TYPE_LABEL[data.inquiry_type] || '문의') + ' — ' + data.name;
    var body =
      '이름: ' + data.name + '\n' +
      '소속/기관: ' + (data.organization || '-') + '\n' +
      '연락처: ' + data.contact + '\n' +
      '문의 유형: ' + (TYPE_LABEL[data.inquiry_type] || data.inquiry_type) + '\n\n' +
      data.message + '\n';
    var href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body.slice(0, 1800));
    if (mailtoLink) mailtoLink.href = href;
    if (fallbackEl) fallbackEl.hidden = false;
    return href;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (submitBtn && submitBtn.disabled) return;

    var data = validate();
    if (!data) return;

    // honeypot: pretend success for bots, do nothing
    if (data.website) {
      setStatus('문의가 접수되었습니다. 감사합니다.', 'ok');
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.classList.add('is-loading');
    }
    setStatus('보내는 중…');

    fetch('/api/inquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (json) {
          return { ok: res.ok, status: res.status, json: json };
        });
      })
      .then(function (result) {
        if (result.ok && result.json && result.json.ok) {
          form.reset();
          setStatus('문의가 접수되었습니다. 확인 후 남겨주신 연락처로 회신드리겠습니다.', 'ok');
          if (fallbackEl) fallbackEl.hidden = true;
          return;
        }
        var code = (result.json && result.json.code) || 'error';
        if (code === 'not_configured') {
          buildMailto(data);
          setStatus('문의 저장소가 아직 연결되지 않았습니다. 아래 버튼으로 메일을 보내주시면 바로 확인하겠습니다.', 'error');
          return;
        }
        if (code === 'invalid') {
          setStatus((result.json && result.json.message) || '입력 내용을 다시 확인해 주세요.', 'error');
          return;
        }
        buildMailto(data);
        setStatus('지금은 문의를 바로 보낼 수 없습니다. 아래 버튼으로 메일을 보내주세요.', 'error');
      })
      .catch(function () {
        buildMailto(data);
        setStatus('네트워크 연결로 문의를 보내지 못했습니다. 아래 버튼으로 메일을 보내주세요.', 'error');
      })
      .then(function () {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.classList.remove('is-loading');
        }
      });
  });

  // clear an error as soon as the person edits the field
  Object.keys(fields).forEach(function (key) {
    var field = fields[key];
    if (!field) return;
    var evt = field.type === 'checkbox' || field.tagName === 'SELECT' ? 'change' : 'input';
    field.addEventListener(evt, function () {
      setError(field, '');
      var wrap = field.closest('.field');
      if (wrap) wrap.classList.remove('has-error');
    });
  });
})();
