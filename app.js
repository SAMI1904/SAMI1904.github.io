(function () {
  'use strict';

  // --- Theme Persistence ---
  const root = document.documentElement;
  const themeToggle = document.getElementById('themeToggle');
  const themeIcon = document.getElementById('themeIcon');
  const themeLabel = document.getElementById('themeLabel');

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    if (themeIcon) themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
    if (themeLabel) themeLabel.textContent = theme === 'dark' ? 'Light' : 'Dark';
    try {
      localStorage.setItem('shalini_portfolio_theme', theme);
    } catch (_) {
      // Ignore storage failures in restricted contexts.
    }
  }

  let initialTheme = 'dark';
  try {
    const saved = localStorage.getItem('shalini_portfolio_theme');
    if (saved === 'light' || saved === 'dark') initialTheme = saved;
  } catch (_) {}
  applyTheme(initialTheme);

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
    });
  }

  // --- Mobile Drawer & Scroll Spy ---
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  if (mobileMenuBtn && mobileDrawer) {
    mobileMenuBtn.addEventListener('click', () => {
      mobileDrawer.classList.toggle('open');
    });
    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => mobileDrawer.classList.remove('open'));
    });
  }

  const navLinks = Array.from(document.querySelectorAll('.nav-links .nav-link'));
  const observedSections = navLinks
    .map((a) => document.querySelector(a.getAttribute('href')))
    .filter(Boolean);

  if ('IntersectionObserver' in window && observedSections.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = '#' + entry.target.id;
          navLinks.forEach((l) => l.classList.toggle('active', l.getAttribute('href') === id));
        });
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );
    observedSections.forEach((sec) => observer.observe(sec));
  }

  // --- Sandbox 1: HITL Exception Triage Simulator ---
  const EXCEPTION_PRESETS = [
    {
      id: 'EXC-2026-8841',
      label: 'High-Value Cross-Border Wire Sanctions Flag ($142,000)',
      market: 'UK / CH',
      category: 'aml_sanctions',
      amountUsd: 142000,
      modelConfidence: 0.94,
      baselineMinutes: 26,
      predictedQueue: 'Financial Crime & Sanctions Desk',
      summary: 'Beneficiary entity name partially matches PEP/sanctions alias on CHF -> GBP wire.',
    },
    {
      id: 'EXC-2026-8842',
      label: 'Swiss Wealth Missing UBO Document (Client Onboarding)',
      market: 'CH',
      category: 'kyc_ubo_gap',
      amountUsd: 0,
      modelConfidence: 0.91,
      baselineMinutes: 19,
      predictedQueue: 'Wealth Onboarding Verification Bot',
      summary: 'Holding company structure uploaded without certified Ultimate Beneficial Owner annex.',
    },
    {
      id: 'EXC-2026-8843',
      label: 'Duplicate SEPA Settlement Batch ($18,450)',
      market: 'EU / UK',
      category: 'duplicate_settlement',
      amountUsd: 18450,
      modelConfidence: 0.89,
      baselineMinutes: 15,
      predictedQueue: 'Payments Reconciliation Auto-Hold',
      summary: 'Idempotency key mismatch detected across two SEPA clearing messages within 90s.',
    },
    {
      id: 'EXC-2026-8844',
      label: 'Advisory Call Suitability Mismatch',
      market: 'CH',
      category: 'regulatory_breach',
      amountUsd: 85000,
      modelConfidence: 0.88,
      baselineMinutes: 24,
      predictedQueue: 'Wealth Suitability Compliance Desk',
      summary: 'Transcript NLP detected structured product recommendation exceeding client risk profile.',
    },
    {
      id: 'EXC-2026-8845',
      label: 'Minor FX Fee Posting Discrepancy ($42)',
      market: 'UK',
      category: 'fee_rounding_variance',
      amountUsd: 42,
      modelConfidence: 0.96,
      baselineMinutes: 11,
      predictedQueue: 'Automated Ledger Adjustment',
      summary: '4-decimal FX spread rounding produced $42 fee variance against retail tier schedule.',
    },
    {
      id: 'EXC-2026-8846',
      label: 'Routine Address Verification Update',
      market: 'UK',
      category: 'kyc_profile_refresh',
      amountUsd: 0,
      modelConfidence: 0.78,
      baselineMinutes: 12,
      predictedQueue: 'KYC Profile Auto-Sync',
      summary: 'Utility bill OCR extraction completed with blurred postcode digits (low OCR certainty).',
    },
  ];

  const MANDATORY_HITL_CATEGORIES = new Set(['aml_sanctions', 'regulatory_breach']);
  const HIGH_VALUE_THRESHOLD = 50000;

  const presetSelect = document.getElementById('presetSelect');
  const thresholdSlider = document.getElementById('thresholdSlider');
  const thresholdVal = document.getElementById('thresholdVal');
  const strictGuardrail = document.getElementById('strictGuardrail');
  const eventPreview = document.getElementById('eventPreview');
  const decisionPanel = document.getElementById('decisionPanel');

  if (presetSelect) {
    EXCEPTION_PRESETS.forEach((p, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = p.label;
      presetSelect.appendChild(opt);
    });
  }

  function formatUsd(n) {
    return '$' + Math.round(n).toLocaleString('en-US');
  }

  function renderTriage() {
    if (!presetSelect || !thresholdSlider || !strictGuardrail || !eventPreview || !decisionPanel) return;
    const ev = EXCEPTION_PRESETS[Number(presetSelect.value) || 0];
    const cutoffPct = Number(thresholdSlider.value);
    const cutoff = cutoffPct / 100;
    const enforceStrict = strictGuardrail.checked;

    thresholdVal.textContent = cutoffPct + '%';

    eventPreview.innerHTML = `
      <div><strong>${ev.id}</strong> — ${ev.summary}</div>
      <div class="event-kv">
        <div><span>Market:</span> <strong>${ev.market}</strong></div>
        <div><span>Category:</span> <strong>${ev.category}</strong></div>
        <div><span>Exposure:</span> <strong>${formatUsd(ev.amountUsd)}</strong></div>
        <div><span>LLM Confidence:</span> <strong>${Math.round(ev.modelConfidence * 100)}%</strong></div>
      </div>
    `;

    const reasons = [];
    let decision = 'AUTO-ROUTED';
    let badgeClass = 'badge-auto';
    let sla = '15 min (Automated)';
    let handleDelta = `-${Math.max(1, ev.baselineMinutes - 1)} min (${ev.baselineMinutes}m → 1m)`;

    const isMandatoryCategory = MANDATORY_HITL_CATEGORIES.has(ev.category);
    const isHighValue = ev.amountUsd >= HIGH_VALUE_THRESHOLD;

    if (enforceStrict && (isMandatoryCategory || isHighValue)) {
      if (isMandatoryCategory) {
        reasons.push(`Policy Gate: category "${ev.category}" requires mandatory human sign-off.`);
      }
      if (isHighValue) {
        reasons.push(`Exposure Gate: ${formatUsd(ev.amountUsd)} >= ${formatUsd(HIGH_VALUE_THRESHOLD)} threshold.`);
      }
      decision = isMandatoryCategory ? 'CRITICAL COMPLIANCE HOLD' : 'HITL QUEUE';
      badgeClass = isMandatoryCategory ? 'badge-hold' : 'badge-hitl';
      sla = isMandatoryCategory ? '30 min (Priority Compliance)' : '2 hrs (Ops Reviewer)';
      handleDelta = `-${Math.round(ev.baselineMinutes * 0.45)} min (AI pre-triage brief)`;
    } else if (ev.modelConfidence < cutoff) {
      reasons.push(
        `Confidence Gate: LLM confidence (${Math.round(ev.modelConfidence * 100)}%) < threshold (${cutoffPct}%).`
      );
      decision = 'HITL QUEUE';
      badgeClass = 'badge-hitl';
      sla = '4 hrs (Standard Ops Queue)';
      handleDelta = `-${Math.round(ev.baselineMinutes * 0.4)} min (AI pre-filled context)`;
    } else {
      reasons.push(
        `Confidence Gate Passed: ${Math.round(ev.modelConfidence * 100)}% >= ${cutoffPct}% threshold.`
      );
      if (!enforceStrict && (isMandatoryCategory || isHighValue)) {
        reasons.push('Warning: Strict Regulatory Guardrail disabled—high-risk event routed without human gate.');
      } else {
        reasons.push('All risk & monetary exposure checks passed for touchless execution.');
      }
    }

    const auditPayload = {
      event_id: ev.id,
      market: ev.market,
      category: ev.category,
      llm_confidence: ev.modelConfidence,
      policy_threshold: cutoff,
      strict_guardrail: enforceStrict,
      routing_decision: decision,
      target_queue: ev.predictedQueue,
      sla_target: sla,
    };

    decisionPanel.innerHTML = `
      <div class="decision-top">
        <span class="badge ${badgeClass}">${decision}</span>
        <span class="role-date">SLA: ${sla}</span>
      </div>
      <div style="font-size:0.85rem;color:var(--text-muted);display:flex;justify-content:space-between;">
        <span>Model Confidence vs Threshold (${cutoffPct}%)</span>
        <strong style="color:var(--text);font-family:var(--font-mono);">${Math.round(ev.modelConfidence * 100)}%</strong>
      </div>
      <div class="meter-track">
        <div class="meter-fill" style="width:${Math.round(ev.modelConfidence * 100)}%;"></div>
      </div>
      <div style="font-size:0.86rem;margin-bottom:10px;">
        <strong>Target Queue:</strong> ${ev.predictedQueue}<br />
        <strong>Handle-Time Impact:</strong> <span style="color:var(--emerald);font-family:var(--font-mono);">${handleDelta}</span>
      </div>
      <ul class="trace-list">
        ${reasons.map((r) => `<li>${r}</li>`).join('')}
      </ul>
      <pre class="code-box">${JSON.stringify(auditPayload, null, 2)}</pre>
    `;
  }

  if (presetSelect && thresholdSlider && strictGuardrail) {
    presetSelect.addEventListener('change', renderTriage);
    thresholdSlider.addEventListener('input', renderTriage);
    strictGuardrail.addEventListener('change', renderTriage);
    renderTriage();
  }

  // --- Sandbox 2: AI Automation ROI & Capacity Calculator ---
  const roiVolume = document.getElementById('roiVolume');
  const roiAht = document.getElementById('roiAht');
  const roiRework = document.getElementById('roiRework');
  const roiLift = document.getElementById('roiLift');
  const roiCost = document.getElementById('roiCost');
  const roiOutput = document.getElementById('roiOutput');

  function renderRoi() {
    if (!roiVolume || !roiAht || !roiRework || !roiLift || !roiCost || !roiOutput) return;
    const volume = Number(roiVolume.value);
    const aht = Number(roiAht.value);
    const reworkPct = Number(roiRework.value) / 100;
    const liftPct = Number(roiLift.value) / 100;
    const hourlyCost = Number(roiCost.value);

    document.getElementById('roiVolumeVal').textContent = volume.toLocaleString('en-US') + ' cases/mo';
    document.getElementById('roiAhtVal').textContent = aht + ' min';
    document.getElementById('roiReworkVal').textContent = Math.round(reworkPct * 100) + '%';
    document.getElementById('roiLiftVal').textContent = Math.round(liftPct * 100) + '%';
    document.getElementById('roiCostVal').textContent = '$' + hourlyCost + '/hr';

    const annualCases = volume * 12;
    const effectiveTouches = 1 + reworkPct;
    const baselineHours = (annualCases * effectiveTouches * aht) / 60;
    const baselineCost = baselineHours * hourlyCost;

    // Touchless cases avoid manual touch; remaining HITL cases drop rework by 40% and handle time by 25% via AI brief
    const hitlShare = 1 - liftPct;
    const postRework = reworkPct * 0.6;
    const postAht = aht * 0.75;
    const postHours = (annualCases * hitlShare * (1 + postRework) * postAht) / 60;
    const aiRunCost = annualCases * 0.04; // ~$0.04/case LLM + orchestration inference allowance
    const postCost = postHours * hourlyCost + aiRunCost;

    const annualSavings = Math.max(0, baselineCost - postCost);
    const hoursSaved = Math.max(0, baselineHours - postHours);
    const fteUnlocked = hoursSaved / 1920; // 1,920 productive hrs/FTE/yr
    const reworkHoursBaseline = (annualCases * reworkPct * aht) / 60;
    const reworkHoursPost = (annualCases * hitlShare * postRework * postAht) / 60;
    const reworkHoursEliminated = Math.max(0, reworkHoursBaseline - reworkHoursPost);
    const threeYearValue = annualSavings * 3;
    const aiRatioPct = baselineCost > 0 ? Math.min(100, Math.round((postCost / baselineCost) * 100)) : 0;

    roiOutput.innerHTML = `
      <div class="roi-metrics">
        <div class="kpi-tile">
          <div class="kpi-val accent-emerald">${formatUsd(annualSavings)}</div>
          <div class="kpi-label">Net Annualized Savings</div>
        </div>
        <div class="kpi-tile">
          <div class="kpi-val accent-sky">${fteUnlocked.toFixed(1)} FTEs</div>
          <div class="kpi-label">Annual Ops Capacity Unlocked</div>
        </div>
        <div class="kpi-tile">
          <div class="kpi-val">${Math.round(reworkHoursEliminated).toLocaleString('en-US')} hrs</div>
          <div class="kpi-label">Rework Hours Eliminated / Yr</div>
        </div>
        <div class="kpi-tile">
          <div class="kpi-val accent-emerald">${formatUsd(threeYearValue)}</div>
          <div class="kpi-label">3-Year Cumulative Value</div>
        </div>
      </div>

      <div class="bar-compare">
        <div>
          <div class="bar-row-head">
            <span>Baseline Manual Cost / Yr</span>
            <strong style="font-family:var(--font-mono);">${formatUsd(baselineCost)}</strong>
          </div>
          <div class="bar-track"><div class="bar-fill-manual" style="width:100%;"></div></div>
        </div>
        <div>
          <div class="bar-row-head">
            <span>AI + HITL Operating Cost / Yr (incl. inference)</span>
            <strong style="font-family:var(--font-mono);color:var(--emerald);">${formatUsd(postCost)} (${aiRatioPct}%)</strong>
          </div>
          <div class="bar-track"><div class="bar-fill-ai" style="width:${aiRatioPct}%;"></div></div>
        </div>
      </div>
    `;
  }

  [roiVolume, roiAht, roiRework, roiLift, roiCost].forEach((el) => {
    if (el) el.addEventListener('input', renderRoi);
  });
  renderRoi();

  // --- Case Study Filters & Details ---
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
  const caseCards = Array.from(document.querySelectorAll('.case-card'));

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-filter');
      filterBtns.forEach((b) => b.classList.toggle('active', b === btn));
      caseCards.forEach((card) => {
        const cat = card.getAttribute('data-category');
        card.classList.toggle('hidden', target !== 'all' && cat !== target);
      });
    });
  });

  document.querySelectorAll('.toggle-case').forEach((btn) => {
    btn.addEventListener('click', () => {
      const details = btn.nextElementSibling;
      if (!details) return;
      const isOpen = details.classList.toggle('open');
      btn.textContent = isOpen ? 'Hide Architecture & Controls' : 'Inspect Architecture & Controls';
    });
  });
})();
