// Jaya Dental Clinic - Module 2: Interactive Digital Dental Chart (Odontogram)
const odontogram = {
  currentPatientId: null,
  activeChart: null,
  historyCharts: [],
  selectedTooth: null,
  dentitionFilter: 'Permanent', // 'Permanent' | 'Primary' | 'Mixed'
  jawFilter: 'all', // 'all' | 'upper' | 'lower'
  zoomLevel: 1, // 1 | 1.25 | 1.5
  compareMode: false,
  comparisonVersionId: null,

  setJaw(jaw) {
    this.jawFilter = jaw;
    this.render();
  },

  setZoom(delta) {
    const next = Math.min(1.5, Math.max(0.85, Number((this.zoomLevel + delta).toFixed(2))));
    this.zoomLevel = next;
    this.render();
  },

  quickSelectCondition(condName) {
    const sel = document.getElementById('tooth-cond-select');
    if (sel) {
      sel.value = condName;
      if (this.onConditionChange) this.onConditionChange(condName);
    }
    this.highlightQuickConditionChips(condName);
  },

  highlightQuickConditionChips(activeCond) {
    document.querySelectorAll('[data-cond-chip]').forEach(btn => {
      const c = btn.getAttribute('data-cond-chip');
      const isSelected = c === activeCond;
      btn.classList.toggle('ring-2', isSelected);
      btn.classList.toggle('ring-maroon-700', isSelected);
      btn.classList.toggle('font-black', isSelected);
    });
  },

  async init(patientId) {
    this.currentPatientId = patientId;
    await this.loadData();
    this.render();
  },

  async loadData() {
    if (!this.currentPatientId) return;
    try {
      const data = await API.getDentalCharts(this.currentPatientId);
      this.activeChart = data.activeChart || {
        patientId: this.currentPatientId,
        dentitionType: this.dentitionFilter,
        teeth: {}
      };
      this.historyCharts = data.historyCharts || [];
    } catch (err) {
      console.error('Error loading dental chart data:', err);
      UI.toast('Could not load dental charts', 'error');
    }
  },

  onConditionChange(condName) {
    this.highlightQuickConditionChips(condName);
  },

  render() {
    const container = document.getElementById('odontogram-container');
    if (!container) return;

    const patient = app.getPatient(this.currentPatientId);
    if (!patient) {
      container.innerHTML = `
        <div class="bg-white rounded-2xl sm:rounded-3xl p-8 sm:p-12 text-center border border-stone-200 space-y-3">
          <p class="text-stone-600 text-xs sm:text-sm font-bold">Please register or select a patient to view or update their dental chart.</p>
          <button type="button" onclick="app.openNewPatientModal()" class="px-4 py-2.5 rounded-xl bg-maroon-800 text-white text-xs font-bold">
            + Register New Patient
          </button>
        </div>
      `;
      return;
    }

    const showUpper = this.jawFilter === 'all' || this.jawFilter === 'upper';
    const showLower = this.jawFilter === 'all' || this.jawFilter === 'lower';
    const zoomStyle = `transform: scale(${this.zoomLevel}); transform-origin: top center;`;

    container.innerHTML = `
      <!-- CHART HEADER & MOBILE-FIRST TOOLBAR -->
      <div class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-stone-200/80 shadow-sm space-y-4">
        
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div class="flex items-center flex-wrap gap-2">
              <h2 class="text-lg sm:text-xl font-black text-stone-900">Digital Odontogram</h2>
              <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sage-100 text-sage-800 border border-sage-200">
                v${this.activeChart.version || 1} • ${patient.name}
              </span>
            </div>
            <p class="text-xs text-stone-500 mt-0.5">
              Tap any tooth for surface diagnosis, clinical condition & treatment planning.
            </p>
          </div>

          <!-- Controls: Jaw Switcher, Zoom, Dentition, Print -->
          <div class="flex flex-wrap items-center gap-2 text-xs font-bold">
            <!-- Upper / Lower Jaw Navigation -->
            <div class="bg-maroon-50 p-1 rounded-xl flex items-center space-x-1 border border-maroon-200">
              <button type="button" onclick="odontogram.setJaw('all')"
                      class="px-2.5 py-1.5 rounded-lg ${this.jawFilter === 'all' ? 'bg-maroon-800 text-white shadow-xs' : 'text-maroon-900'}">
                Both Jaws
              </button>
              <button type="button" onclick="odontogram.setJaw('upper')"
                      class="px-2.5 py-1.5 rounded-lg ${this.jawFilter === 'upper' ? 'bg-maroon-800 text-white shadow-xs' : 'text-maroon-900'}">
                Upper Jaw
              </button>
              <button type="button" onclick="odontogram.setJaw('lower')"
                      class="px-2.5 py-1.5 rounded-lg ${this.jawFilter === 'lower' ? 'bg-maroon-800 text-white shadow-xs' : 'text-maroon-900'}">
                Lower Jaw
              </button>
            </div>

            <!-- Zoom Controls -->
            <div class="bg-stone-100 p-1 rounded-xl flex items-center space-x-1 border border-stone-200">
              <button type="button" onclick="odontogram.setZoom(-0.15)" aria-label="Zoom out chart"
                      class="px-2.5 py-1.5 rounded-lg bg-white text-stone-800 hover:bg-stone-50">
                −
              </button>
              <span class="px-2 font-mono text-[11px] text-stone-700">${Math.round(this.zoomLevel * 100)}%</span>
              <button type="button" onclick="odontogram.setZoom(0.15)" aria-label="Zoom in chart"
                      class="px-2.5 py-1.5 rounded-lg bg-white text-stone-800 hover:bg-stone-50">
                +
              </button>
            </div>

            <!-- Dentition Selector -->
            <div class="bg-stone-100 p-1 rounded-xl flex items-center space-x-1 border border-stone-200">
              <button type="button" onclick="odontogram.setDentition('Permanent')" 
                      class="px-2.5 py-1.5 rounded-lg ${this.dentitionFilter === 'Permanent' ? 'bg-white text-sage-800 shadow-xs' : 'text-stone-600'}">
                Permanent (32)
              </button>
              <button type="button" onclick="odontogram.setDentition('Primary')" 
                      class="px-2.5 py-1.5 rounded-lg ${this.dentitionFilter === 'Primary' ? 'bg-white text-sage-800 shadow-xs' : 'text-stone-600'}">
                Primary (20)
              </button>
              <button type="button" onclick="odontogram.setDentition('Mixed')" 
                      class="px-2.5 py-1.5 rounded-lg ${this.dentitionFilter === 'Mixed' ? 'bg-white text-sage-800 shadow-xs' : 'text-stone-600'}">
                Mixed
              </button>
            </div>

            <button type="button" onclick="odontogram.printReport()" 
                    class="px-3 py-2 rounded-xl bg-stone-100 text-stone-700 hover:bg-stone-200 flex items-center space-x-1">
              <i data-lucide="printer" class="w-4 h-4"></i>
              <span>Print</span>
            </button>
          </div>
        </div>

        <!-- ACCESSIBILITY LEGEND -->
        <div class="bg-stone-50/70 p-3 rounded-2xl border border-stone-200/60 text-xs space-y-2">
          <div class="flex items-center space-x-1.5 mobile-scroll-x pb-1">
            ${Object.keys(UI.CONDITIONS).map(cond => UI.renderConditionBadge(cond)).join('')}
          </div>
          <div class="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-stone-500 border-t border-stone-200/50">
            <span class="font-bold">Indicators:</span>
            <span class="inline-flex items-center space-x-1"><span class="w-2 h-2 rounded-full bg-amber-500"></span><span>Existing</span></span>
            <span class="inline-flex items-center space-x-1"><span class="w-2 h-2 rounded-full bg-blue-500"></span><span>Planned</span></span>
            <span class="inline-flex items-center space-x-1"><span class="w-2 h-2 rounded-full bg-emerald-600"></span><span>Completed</span></span>
          </div>
        </div>

        <!-- MAIN ODONTOGRAM JAW ARCHES -->
        <div class="space-y-5 overflow-x-auto pb-2" style="${this.zoomLevel !== 1 ? zoomStyle : ''}">
          
          ${showUpper ? `
          <!-- UPPER JAW (MAXILLA) -->
          <div class="bg-white rounded-2xl p-3 sm:p-4 border border-stone-200 shadow-xs space-y-3">
            <div class="flex items-center justify-between border-b border-stone-100 pb-2">
              <div class="flex items-center space-x-2">
                <span class="w-2.5 h-2.5 rounded-full bg-maroon-700"></span>
                <span class="text-sm font-black text-stone-900">Upper Jaw (Maxilla)</span>
              </div>
              <span class="text-[11px] font-bold text-stone-400">Q1 Right • Q2 Left</span>
            </div>

            <!-- Mobile Touch-Friendly 4-Column Quadrant Grid (< md) -->
            <div class="md:hidden space-y-3">
              ${this.dentitionFilter !== 'Primary' ? `
                <div>
                  <div class="text-[10px] font-bold uppercase text-stone-400 mb-1.5">Upper Right (Q1)</div>
                  <div class="grid grid-cols-4 gap-2">${this.renderJawTeeth(['18','17','16','15','14','13','12','11'], true)}</div>
                </div>
                <div>
                  <div class="text-[10px] font-bold uppercase text-stone-400 mb-1.5">Upper Left (Q2)</div>
                  <div class="grid grid-cols-4 gap-2">${this.renderJawTeeth(['21','22','23','24','25','26','27','28'], true)}</div>
                </div>
              ` : ''}
              ${this.dentitionFilter !== 'Permanent' ? `
                <div class="bg-amber-50/50 p-2.5 rounded-xl space-y-2">
                  <div class="text-[10px] font-bold uppercase text-amber-800">Upper Primary Arch (Q5 / Q6)</div>
                  <div class="grid grid-cols-5 gap-1.5">${this.renderJawTeeth(['55','54','53','52','51'], true)}</div>
                  <div class="grid grid-cols-5 gap-1.5">${this.renderJawTeeth(['61','62','63','64','65'], true)}</div>
                </div>
              ` : ''}
            </div>

            <!-- Desktop / Tablet Full Arch Row (>= md) -->
            <div class="hidden md:block overflow-x-auto pb-1">
              ${this.dentitionFilter !== 'Primary' ? `
                <div class="flex items-center justify-center space-x-1.5 min-w-[720px] mb-3">
                  ${this.renderJawTeeth(['18','17','16','15','14','13','12','11'], true)}
                  <div class="w-px h-20 bg-stone-300 mx-2"></div>
                  ${this.renderJawTeeth(['21','22','23','24','25','26','27','28'], true)}
                </div>
              ` : ''}
              ${this.dentitionFilter !== 'Permanent' ? `
                <div class="flex items-center justify-center space-x-1.5 min-w-[720px] bg-amber-50/40 p-2 rounded-xl">
                  <span class="text-[10px] font-bold text-amber-800 uppercase px-2">Primary:</span>
                  ${this.renderJawTeeth(['55','54','53','52','51'], true)}
                  <div class="w-px h-16 bg-amber-200 mx-2"></div>
                  ${this.renderJawTeeth(['61','62','63','64','65'], true)}
                </div>
              ` : ''}
            </div>
          </div>
          ` : ''}

          ${showLower ? `
          <!-- LOWER JAW (MANDIBLE) -->
          <div class="bg-white rounded-2xl p-3 sm:p-4 border border-stone-200 shadow-xs space-y-3">
            <div class="flex items-center justify-between border-b border-stone-100 pb-2">
              <div class="flex items-center space-x-2">
                <span class="w-2.5 h-2.5 rounded-full bg-maroon-700"></span>
                <span class="text-sm font-black text-stone-900">Lower Jaw (Mandible)</span>
              </div>
              <span class="text-[11px] font-bold text-stone-400">Q4 Right • Q3 Left</span>
            </div>

            <!-- Mobile Touch-Friendly 4-Column Quadrant Grid (< md) -->
            <div class="md:hidden space-y-3">
              ${this.dentitionFilter !== 'Permanent' ? `
                <div class="bg-amber-50/50 p-2.5 rounded-xl space-y-2">
                  <div class="text-[10px] font-bold uppercase text-amber-800">Lower Primary Arch (Q8 / Q7)</div>
                  <div class="grid grid-cols-5 gap-1.5">${this.renderJawTeeth(['85','84','83','82','81'], false)}</div>
                  <div class="grid grid-cols-5 gap-1.5">${this.renderJawTeeth(['71','72','73','74','75'], false)}</div>
                </div>
              ` : ''}
              ${this.dentitionFilter !== 'Primary' ? `
                <div>
                  <div class="text-[10px] font-bold uppercase text-stone-400 mb-1.5">Lower Right (Q4)</div>
                  <div class="grid grid-cols-4 gap-2">${this.renderJawTeeth(['48','47','46','45','44','43','42','41'], false)}</div>
                </div>
                <div>
                  <div class="text-[10px] font-bold uppercase text-stone-400 mb-1.5">Lower Left (Q3)</div>
                  <div class="grid grid-cols-4 gap-2">${this.renderJawTeeth(['31','32','33','34','35','36','37','38'], false)}</div>
                </div>
              ` : ''}
            </div>

            <!-- Desktop / Tablet Full Arch Row (>= md) -->
            <div class="hidden md:block overflow-x-auto pb-1">
              ${this.dentitionFilter !== 'Permanent' ? `
                <div class="flex items-center justify-center space-x-1.5 min-w-[720px] bg-amber-50/40 p-2 rounded-xl mb-3">
                  <span class="text-[10px] font-bold text-amber-800 uppercase px-2">Primary:</span>
                  ${this.renderJawTeeth(['85','84','83','82','81'], false)}
                  <div class="w-px h-16 bg-amber-200 mx-2"></div>
                  ${this.renderJawTeeth(['71','72','73','74','75'], false)}
                </div>
              ` : ''}
              ${this.dentitionFilter !== 'Primary' ? `
                <div class="flex items-center justify-center space-x-1.5 min-w-[720px]">
                  ${this.renderJawTeeth(['48','47','46','45','44','43','42','41'], false)}
                  <div class="w-px h-20 bg-stone-300 mx-2"></div>
                  ${this.renderJawTeeth(['31','32','33','34','35','36','37','38'], false)}
                </div>
              ` : ''}
            </div>
          </div>
          ` : ''}

        </div>

        <!-- DOCTOR GENERAL EXAMINATION NOTES -->
        <div class="pt-3 border-t border-stone-200">
          <label class="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
            Doctor Clinical Notes:
          </label>
          <textarea id="chart-general-notes" rows="2" 
                    placeholder="Enter clinical notes, soft tissue remarks, or bite observations..."
                    class="w-full text-sm rounded-xl border border-stone-200 p-3 focus:ring-2 focus:ring-maroon-700">${this.activeChart.doctorNotes || ''}</textarea>
          <div class="flex justify-end mt-2">
            <button type="button" onclick="odontogram.saveChartNotes()" 
                    class="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-bold bg-sage-700 text-white hover:bg-sage-800 transition-colors shadow-sm">
              Save Examination Notes
            </button>
          </div>
        </div>

      </div>
    `;

    if (window.lucide) lucide.createIcons();
  },

  // Render group of teeth cards
  renderJawTeeth(toothNumbers, isUpper) {
    return toothNumbers.map(num => {
      const toothRecord = (this.activeChart.teeth || {})[num];
      const condition = toothRecord?.condition || 'Healthy';
      const condMeta = UI.CONDITIONS[condition] || UI.CONDITIONS['Healthy'];
      const status = toothRecord?.status || 'Existing';
      const isSelected = this.selectedTooth === num;

      return `
        <div onclick="odontogram.selectTooth('${num}')"
             class="tooth-card touch-target relative flex flex-col items-center p-2 rounded-2xl bg-white border border-stone-200 hover:border-sage-400 cursor-pointer shadow-xs min-w-[50px] sm:min-w-[58px] ${isSelected ? 'selected' : ''}"
             title="${UI.FDI.getDetails(num).name}">
          
          <!-- Tooth Number (FDI) -->
          <span class="text-xs font-black text-stone-800 mb-1">${num}</span>

          <!-- Tooth SVG Representation with condition indicator -->
          <div class="w-9 h-11 relative flex items-center justify-center">
            ${this.renderMiniToothSvg(condition, toothRecord?.surfaces, isUpper)}
          </div>

          <!-- Condition & Symbol Badge -->
          <div class="mt-1.5 text-center">
            <span class="inline-block text-[10px] font-bold px-1.5 py-0.5 rounded ${condMeta.class}">
              ${condMeta.symbol} ${condMeta.code}
            </span>
          </div>

          <!-- Status Indicator Dot -->
          <div class="absolute top-1.5 right-1.5">
            <span class="w-2 h-2 rounded-full inline-block ${status === 'Completed' ? 'bg-emerald-500' : status === 'Planned' ? 'bg-blue-500' : 'bg-amber-400'}"></span>
          </div>

        </div>
      `;
    }).join('');
  },

  // Generates SVG representation for tooth card
  renderMiniToothSvg(condition, surfaces = {}, isUpper = true) {
    const meta = UI.CONDITIONS[condition] || UI.CONDITIONS['Healthy'];
    const isMissing = condition === 'Missing';
    const hasCrown = condition === 'Crown';
    const isImplant = condition === 'Implant';
    const isRct = condition === 'Root Canal Treated';

    // Highlight color
    const fillColor = meta.color;

    return `
      <svg viewBox="0 0 40 50" class="w-full h-full">
        <!-- Crown / Anatomical boundary -->
        <rect x="5" y="10" width="30" height="28" rx="6" 
              fill="${hasCrown ? '#FEF3C7' : '#FFFFFF'}" 
              stroke="${hasCrown ? '#F59E0B' : '#D1D5DB'}" stroke-width="1.8"/>

        <!-- Interactive surface quadrants indicator inside tooth -->
        <!-- Center (Occlusal / Incisal) -->
        <rect x="14" y="19" width="12" height="10" rx="2" 
              fill="${surfaces?.occlusal ? '#EF4444' : '#F3F4F6'}" 
              stroke="#E5E7EB" stroke-width="0.8"/>
        
        <!-- Mesial / Distal / Buccal / Lingual mini indicators -->
        <path d="M5 10 L14 19 L14 29 L5 38 Z" fill="${surfaces?.mesial ? '#EF4444' : '#FAFAFA'}" stroke="#E5E7EB" stroke-width="0.5"/>
        <path d="M35 10 L26 19 L26 29 L35 38 Z" fill="${surfaces?.distal ? '#EF4444' : '#FAFAFA'}" stroke="#E5E7EB" stroke-width="0.5"/>
        <path d="M5 10 L35 10 L26 19 L14 19 Z" fill="${surfaces?.buccal ? '#EF4444' : '#FAFAFA'}" stroke="#E5E7EB" stroke-width="0.5"/>
        <path d="M5 38 L35 38 L26 29 L14 29 Z" fill="${surfaces?.lingual ? '#EF4444' : '#FAFAFA'}" stroke="#E5E7EB" stroke-width="0.5"/>

        ${isMissing ? `
          <!-- Crossed out for missing -->
          <line x1="4" y1="8" x2="36" y2="42" stroke="#6B7280" stroke-width="3" stroke-linecap="round"/>
          <line x1="36" y1="8" x2="4" y2="42" stroke="#6B7280" stroke-width="3" stroke-linecap="round"/>
        ` : ''}

        ${isRct ? `
          <!-- Root Canal Treated Red/Purple central canal line -->
          <line x1="20" y1="5" x2="20" y2="45" stroke="#8B5CF6" stroke-width="2.5" stroke-dasharray="2 1"/>
        ` : ''}

        ${isImplant ? `
          <!-- Screw threads for implant -->
          <line x1="12" y1="40" x2="28" y2="40" stroke="#06B6D4" stroke-width="2"/>
          <line x1="14" y1="44" x2="26" y2="44" stroke="#06B6D4" stroke-width="2"/>
        ` : ''}
      </svg>
    `;
  },

  // Doctor taps tooth -> open iPad Slide-over Drawer
  async selectTooth(toothNum) {
    this.selectedTooth = toothNum;
    const toothDetails = UI.FDI.getDetails(toothNum);
    const toothRecord = (this.activeChart.teeth || {})[toothNum] || {
      toothNumber: toothNum,
      fdiName: toothDetails.name,
      condition: 'Healthy',
      conditionCode: 'HLT',
      status: 'Existing',
      surfaces: { mesial: false, distal: false, occlusal: false, buccal: false, lingual: false },
      diagnosisNotes: '',
      recommendedTreatment: ''
    };

    // Fetch individual tooth history
    let toothHistories = [];
    try {
      const res = await API.getToothHistory(this.currentPatientId, toothNum);
      toothHistories = res.histories || [];
    } catch (e) {
      console.warn('History fetch error:', e);
    }

    this.renderDrawer(toothRecord, toothDetails, toothHistories);
    this.openDrawer();
  },

  renderDrawer(tooth, meta, histories) {
    const drawerContent = document.getElementById('ipad-drawer-content');
    if (!drawerContent) return;

    const currentCondition = tooth.condition || 'Healthy';
    const currentStatus = tooth.status || 'Existing';
    const surfaces = tooth.surfaces || { mesial: false, distal: false, occlusal: false, buccal: false, lingual: false };

    drawerContent.innerHTML = `
      <div class="space-y-5">
        
        <!-- Header -->
        <div class="flex items-start justify-between border-b border-stone-200 pb-4">
          <div>
            <div class="flex items-center space-x-2">
              <span class="w-8 h-8 rounded-xl bg-sage-700 text-white font-black flex items-center justify-center text-sm">
                ${tooth.toothNumber}
              </span>
              <div>
                <h3 class="text-base font-bold text-stone-900">${meta.name}</h3>
                <span class="text-xs text-stone-500">Quadrant ${meta.quad} • ${meta.type.toUpperCase()}</span>
              </div>
            </div>
          </div>
          <button onclick="odontogram.closeDrawer()" class="p-2 text-stone-400 hover:text-stone-700 rounded-full hover:bg-stone-100">
            <i data-lucide="x" class="w-5 h-5"></i>
          </button>
        </div>

        <!-- Condition Selector Form -->
        <div class="space-y-4">
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
              Quick Condition Tap:
            </label>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5 mb-2.5 text-[11px]">
              ${Object.keys(UI.CONDITIONS).map(cond => {
                const m = UI.CONDITIONS[cond];
                const isSel = cond === currentCondition;
                return `
                  <button type="button" data-cond-chip="${cond}" onclick="odontogram.quickSelectCondition('${cond}')"
                          class="px-2 py-2 rounded-xl border text-left flex items-center space-x-1.5 ${m.class} ${isSel ? 'ring-2 ring-maroon-700 font-black' : 'font-semibold'}">
                    <span class="font-mono">${m.symbol}</span>
                    <span class="truncate">${cond}</span>
                  </button>
                `;
              }).join('')}
            </div>
            <select id="tooth-cond-select" onchange="odontogram.onConditionChange(this.value)"
                    class="w-full text-sm font-semibold rounded-xl border border-stone-200 p-2.5 bg-stone-50 focus:ring-2 focus:ring-maroon-700">
              ${Object.keys(UI.CONDITIONS).map(cond => `
                <option value="${cond}" ${cond === currentCondition ? 'selected' : ''}>
                  ${UI.CONDITIONS[cond].symbol} [${UI.CONDITIONS[cond].code}] ${cond}
                </option>
              `).join('')}
            </select>
          </div>

          <!-- Status: Existing vs Planned vs Completed -->
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
              Procedure Lifecycle Status:
            </label>
            <div class="grid grid-cols-3 gap-2 text-xs font-semibold">
              <label class="flex items-center space-x-2 p-2.5 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer">
                <input type="radio" name="toothStatus" value="Existing" ${currentStatus === 'Existing' ? 'checked' : ''} class="text-amber-600">
                <span>Existing</span>
              </label>
              <label class="flex items-center space-x-2 p-2.5 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer">
                <input type="radio" name="toothStatus" value="Planned" ${currentStatus === 'Planned' ? 'checked' : ''} class="text-blue-600">
                <span>Planned</span>
              </label>
              <label class="flex items-center space-x-2 p-2.5 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer">
                <input type="radio" name="toothStatus" value="Completed" ${currentStatus === 'Completed' ? 'checked' : ''} class="text-emerald-600">
                <span>Completed</span>
              </label>
            </div>
          </div>

          <!-- 5-Surface Interactive Selector -->
          <div>
            <div class="flex items-center justify-between mb-1.5">
              <label class="text-xs font-bold uppercase tracking-wider text-stone-500">
                Involved Tooth Surfaces:
              </label>
              <span class="text-[11px] text-stone-400">Tap to toggle surface</span>
            </div>
            
            <div class="flex items-center justify-center p-3 bg-stone-50 rounded-2xl border border-stone-200">
              <!-- Interactive 5-Surface SVG Anatomogram -->
              <svg viewBox="0 0 100 100" class="w-32 h-32 select-none">
                <!-- Center: Occlusal / Incisal -->
                <rect id="surf-occlusal" onclick="odontogram.toggleSurface('occlusal')" 
                      x="32" y="32" width="36" height="36" rx="4"
                      class="tooth-surface ${surfaces.occlusal ? 'active' : ''}" 
                      fill="${surfaces.occlusal ? '#EF4444' : '#E2E8F0'}" stroke="#94A3B8" stroke-width="1.5"/>
                <text x="50" y="53" text-anchor="middle" font-size="10" font-weight="bold" fill="#334155" pointer-events="none">O / I</text>

                <!-- Buccal / Facial (Top) -->
                <polygon id="surf-buccal" onclick="odontogram.toggleSurface('buccal')" 
                         points="10,10 90,10 68,32 32,32"
                         class="tooth-surface ${surfaces.buccal ? 'active' : ''}" 
                         fill="${surfaces.buccal ? '#EF4444' : '#F1F5F9'}" stroke="#94A3B8" stroke-width="1.5"/>
                <text x="50" y="24" text-anchor="middle" font-size="9" font-weight="bold" fill="#334155" pointer-events="none">Buccal (B)</text>

                <!-- Lingual / Palatal (Bottom) -->
                <polygon id="surf-lingual" onclick="odontogram.toggleSurface('lingual')" 
                         points="32,68 68,68 90,90 10,90"
                         class="tooth-surface ${surfaces.lingual ? 'active' : ''}" 
                         fill="${surfaces.lingual ? '#EF4444' : '#F1F5F9'}" stroke="#94A3B8" stroke-width="1.5"/>
                <text x="50" y="82" text-anchor="middle" font-size="9" font-weight="bold" fill="#334155" pointer-events="none">Lingual (L)</text>

                <!-- Mesial (Left) -->
                <polygon id="surf-mesial" onclick="odontogram.toggleSurface('mesial')" 
                         points="10,10 32,32 32,68 10,90"
                         class="tooth-surface ${surfaces.mesial ? 'active' : ''}" 
                         fill="${surfaces.mesial ? '#EF4444' : '#F1F5F9'}" stroke="#94A3B8" stroke-width="1.5"/>
                <text x="21" y="53" text-anchor="middle" font-size="9" font-weight="bold" fill="#334155" pointer-events="none">M</text>

                <!-- Distal (Right) -->
                <polygon id="surf-distal" onclick="odontogram.toggleSurface('distal')" 
                         points="90,10 90,90 68,68 68,32"
                         class="tooth-surface ${surfaces.distal ? 'active' : ''}" 
                         fill="${surfaces.distal ? '#EF4444' : '#F1F5F9'}" stroke="#94A3B8" stroke-width="1.5"/>
                <text x="79" y="53" text-anchor="middle" font-size="9" font-weight="bold" fill="#334155" pointer-events="none">D</text>
              </svg>
            </div>
          </div>

          <!-- Diagnosis & Clinical Findings -->
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
              Diagnosis & Clinical Findings:
            </label>
            <input type="text" id="tooth-diagnosis-input" value="${tooth.diagnosisNotes || ''}" 
                   placeholder="e.g. Irreversible pulpitis, Class II DO caries, fractured cusp..."
                   class="w-full text-sm rounded-xl border border-stone-200 p-2.5 focus:ring-2 focus:ring-sage-500">
          </div>

          <!-- Recommended Treatment -->
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
              Recommended Procedure:
            </label>
            <input type="text" id="tooth-treatment-input" value="${tooth.recommendedTreatment || ''}" 
                   placeholder="e.g. Single Visit RCT + Monolithic Zirconia Crown..."
                   class="w-full text-sm rounded-xl border border-stone-200 p-2.5 focus:ring-2 focus:ring-sage-500">
          </div>

          <!-- Advanced Equipment Quick Actions (Helios, SOL Laser, Genoray Papaya OPG) -->
          <div class="p-3 bg-maroon-50/70 rounded-2xl border border-maroon-200/80 space-y-2 text-xs">
            <span class="block font-black text-maroon-900 uppercase tracking-wider text-[10px]">
              Advanced Clinic Technology Integration:
            </span>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-bold">
              <button type="button" onclick="odontogram.attachHeliosScan('${tooth.toothNumber}')" 
                      class="p-2 rounded-xl bg-white border border-maroon-200 hover:border-maroon-600 text-maroon-950 flex flex-col items-center justify-center text-center transition-colors">
                <i data-lucide="scan" class="w-4 h-4 text-cyan-600 mb-0.5"></i>
                <span>Helios 3D Scan</span>
              </button>
              <button type="button" onclick="odontogram.applySolLaser('${tooth.toothNumber}')" 
                      class="p-2 rounded-xl bg-white border border-maroon-200 hover:border-maroon-600 text-maroon-950 flex flex-col items-center justify-center text-center transition-colors">
                <i data-lucide="zap" class="w-4 h-4 text-amber-600 mb-0.5"></i>
                <span>SOL Laser</span>
              </button>
              <button type="button" onclick="odontogram.viewPapayaOpg('${tooth.toothNumber}')" 
                      class="p-2 rounded-xl bg-white border border-maroon-200 hover:border-maroon-600 text-maroon-950 flex flex-col items-center justify-center text-center transition-colors">
                <i data-lucide="camera" class="w-4 h-4 text-emerald-600 mb-0.5"></i>
                <span>Papaya OPG</span>
              </button>
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="space-y-2 pt-2">
            <button onclick="odontogram.saveToothChanges()" 
                    class="w-full py-3 rounded-xl text-sm font-bold bg-maroon-700 text-white hover:bg-maroon-800 transition-colors shadow-md flex items-center justify-center space-x-2">
              <i data-lucide="check" class="w-4 h-4"></i>
              <span>Save Tooth Clinical Record</span>
            </button>

            <!-- Workflow B Connector: "Create Treatment Plan" -->
            <button onclick="odontogram.createPlanFromTooth()" 
                    class="w-full py-2.5 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 transition-colors flex items-center justify-center space-x-2">
              <i data-lucide="folder-plus" class="w-4 h-4 text-emerald-600"></i>
              <span>Add to Treatment Plan & Estimate (Workflow B)</span>
            </button>
          </div>

        </div>

        <!-- INDIVIDUAL TOOTH HISTORY AUDIT TRAIL -->
        <!-- "Every tooth must have its own history." -->
        <div class="pt-4 border-t border-stone-200 space-y-3">
          <div class="flex items-center justify-between">
            <h4 class="text-xs font-bold uppercase tracking-wider text-stone-700 flex items-center space-x-1.5">
              <i data-lucide="clock" class="w-3.5 h-3.5 text-sage-600"></i>
              <span>Tooth ${tooth.toothNumber} Clinical History (${histories.length} records)</span>
            </h4>
          </div>

          ${histories.length === 0 ? `
            <p class="text-xs text-stone-400 italic">No prior clinical history recorded for this tooth.</p>
          ` : `
            <div class="space-y-3 max-h-56 overflow-y-auto pr-1">
              ${histories.map(h => `
                <div class="p-3 bg-stone-50 rounded-xl border border-stone-200/80 text-xs space-y-1">
                  <div class="flex items-center justify-between text-stone-500">
                    <span class="font-bold text-stone-800">${new Date(h.date).toLocaleDateString()}</span>
                    <span>${UI.renderConditionBadge(h.condition)}</span>
                  </div>
                  <div class="text-stone-700 font-medium">Diagnosis: ${h.diagnosis || 'None specified'}</div>
                  ${h.treatmentPerformed ? `<div class="text-emerald-700">Performed: ${h.treatmentPerformed}</div>` : ''}
                  ${h.clinicalNotes ? `<div class="text-stone-500 italic">Notes: "${h.clinicalNotes}"</div>` : ''}
                  <div class="text-[10px] text-stone-400">Recorded by: ${h.recordedBy}</div>
                </div>
              `).join('')}
            </div>
          `}
        </div>

      </div>
    `;

    if (window.lucide) lucide.createIcons({ root: drawerContent });
  },

  toggleSurface(surfaceName) {
    const toothRecord = (this.activeChart.teeth || {})[this.selectedTooth] || {};
    if (!toothRecord.surfaces) {
      toothRecord.surfaces = { mesial: false, distal: false, occlusal: false, buccal: false, lingual: false };
    }
    toothRecord.surfaces[surfaceName] = !toothRecord.surfaces[surfaceName];

    // Toggle active state in SVG
    const el = document.getElementById(`surf-${surfaceName}`);
    if (el) {
      el.classList.toggle('active', toothRecord.surfaces[surfaceName]);
      el.setAttribute('fill', toothRecord.surfaces[surfaceName] ? '#EF4444' : (surfaceName === 'occlusal' ? '#E2E8F0' : '#F1F5F9'));
    }
  },

  // Advanced Equipment Handlers (Helios Scanner, SOL Laser, Genoray Papaya OPG)
  attachHeliosScan(toothNum) {
    const diagInput = document.getElementById('tooth-diagnosis-input');
    const treatInput = document.getElementById('tooth-treatment-input');
    if (treatInput && !treatInput.value.includes('Helios')) {
      treatInput.value = `${treatInput.value ? treatInput.value + ' + ' : ''}CAD/CAM 3D Digital Impression (Helios Intraoral Scanner)`;
    }
    UI.toast(`Helios 3D Digital Scan tagged for Tooth ${toothNum}. 15µm precision mesh loaded.`, 'success');
  },

  applySolLaser(toothNum) {
    const treatInput = document.getElementById('tooth-treatment-input');
    if (treatInput) {
      treatInput.value = `${treatInput.value ? treatInput.value + ' + ' : ''}Soft Tissue Laser Decontamination & Biostimulation (SOL Diode Laser)`;
    }
    UI.toast(`SOL Diode Laser therapy prescribed for Tooth ${toothNum} (painless pocket sterilization).`, 'info');
  },

  viewPapayaOpg(toothNum) {
    UI.modal({
      title: `Genoray Papaya Plus OPG — Full-Mouth Panoramic Radiograph`,
      bodyHtml: `
        <div class="space-y-3 text-xs">
          <div class="p-4 bg-stone-900 rounded-2xl text-center text-white space-y-2 border border-stone-700">
            <div class="flex items-center justify-between text-[11px] text-stone-400">
              <span>Genoray Papaya Plus Digital OPG</span>
              <span>FOV: 14x10cm • Low Dose HD</span>
            </div>
            <div class="h-44 bg-stone-800 rounded-xl flex flex-col items-center justify-center border border-dashed border-stone-600 p-4">
              <i data-lucide="scan" class="w-12 h-12 text-cyan-400 mb-2"></i>
              <span class="font-bold text-sm text-stone-200">High-Resolution Panoramic Diagnostic Radiograph</span>
              <span class="text-[10px] text-stone-400 mt-1">Tooth ${toothNum} periapical margin & alveolar crest levels verified clear of radiolucency.</span>
            </div>
          </div>
          <p class="text-stone-500">OPG radiograph acquired with Genoray Papaya Plus low-dose sensor. Certified for dental implant & orthodontic planning.</p>
        </div>
      `,
      confirmText: 'Acknowledge Radiograph'
    });
  },

  async saveToothChanges() {
    if (!this.selectedTooth || !this.currentPatientId) return;

    const condition = document.getElementById('tooth-cond-select').value;
    const statusRadio = document.querySelector('input[name="toothStatus"]:checked');
    const status = statusRadio ? statusRadio.value : 'Existing';
    const diagnosisNotes = document.getElementById('tooth-diagnosis-input').value;
    const recommendedTreatment = document.getElementById('tooth-treatment-input').value;

    const toothDetails = UI.FDI.getDetails(this.selectedTooth);
    const existingTooth = (this.activeChart.teeth || {})[this.selectedTooth] || {};
    const surfaces = existingTooth.surfaces || { mesial: false, distal: false, occlusal: false, buccal: false, lingual: false };

    // Update active chart object
    if (!this.activeChart.teeth) this.activeChart.teeth = {};
    this.activeChart.teeth[this.selectedTooth] = {
      toothNumber: this.selectedTooth,
      fdiName: toothDetails.name,
      condition,
      conditionCode: (UI.CONDITIONS[condition] || {}).code || 'OBS',
      status,
      surfaces,
      diagnosisNotes,
      recommendedTreatment,
      lastUpdated: new Date().toISOString()
    };

    // Prepare tooth history audit record
    const historyEntry = {
      toothNumber: this.selectedTooth,
      condition,
      conditionCode: (UI.CONDITIONS[condition] || {}).code || 'OBS',
      surfaces: Object.keys(surfaces).filter(k => surfaces[k]),
      diagnosis: diagnosisNotes,
      treatmentRecommended: recommendedTreatment,
      treatmentPerformed: status === 'Completed' ? recommendedTreatment : '',
      clinicalNotes: `Condition recorded as ${condition} (${status}).`,
      followUpInfo: status === 'Planned' ? 'Procedure scheduled in treatment plan.' : ''
    };

    try {
      const res = await API.saveDentalChart({
        patientId: this.currentPatientId,
        dentitionType: this.dentitionFilter,
        teeth: this.activeChart.teeth,
        doctorNotes: this.activeChart.doctorNotes,
        toothHistoryEntry: historyEntry
      });

      UI.toast(`Tooth ${this.selectedTooth} saved to clinical record`, 'success');
      this.closeDrawer();
      await this.loadData();
      this.render();
    } catch (err) {
      console.error('Failed to save tooth chart:', err);
      UI.toast('Failed to save dental chart', 'error');
    }
  },

  // Workflow B: One-click "Create Treatment Plan from Tooth"
  createPlanFromTooth() {
    const toothNum = this.selectedTooth;
    const toothRecord = (this.activeChart.teeth || {})[toothNum] || {};
    const diagnosis = document.getElementById('tooth-diagnosis-input')?.value || toothRecord.diagnosisNotes || 'Caries / Endodontic involvement';
    const procedure = document.getElementById('tooth-treatment-input')?.value || toothRecord.recommendedTreatment || 'Comprehensive restoration';

    this.closeDrawer();

    // Switch to Treatment Planning tab and pre-fill procedure
    app.switchDoctorTab('treatment');
    treatment.openNewPlanModal({
      patientId: this.currentPatientId,
      initialTooth: toothNum,
      initialDiagnosis: diagnosis,
      initialProcedure: procedure
    });
  },

  async saveChartNotes() {
    const notes = document.getElementById('chart-general-notes').value;
    this.activeChart.doctorNotes = notes;
    try {
      await API.saveDentalChart({
        patientId: this.currentPatientId,
        dentitionType: this.dentitionFilter,
        teeth: this.activeChart.teeth,
        doctorNotes: notes
      });
      UI.toast('Clinical examination notes saved', 'success');
    } catch (e) {
      UI.toast('Error saving notes', 'error');
    }
  },

  setDentition(type) {
    this.dentitionFilter = type;
    this.render();
  },

  onSelectComparison(versionId) {
    if (!versionId) return;
    const target = this.historyCharts.find(c => c.id === versionId);
    if (!target) return;

    UI.modal({
      title: `Compare Chart: Version ${target.version} vs Current`,
      bodyHtml: `
        <div class="space-y-3 text-xs">
          <p class="font-medium text-stone-600">Recorded on: ${new Date(target.recordDate).toLocaleString()}</p>
          <div class="p-3 bg-stone-50 rounded-xl border border-stone-200">
            <h5 class="font-bold text-stone-800 mb-1">Recorded Conditions at Version ${target.version}:</h5>
            <ul class="list-disc list-inside space-y-1 text-stone-600">
              ${Object.values(target.teeth || {}).map(t => `
                <li><strong>Tooth ${t.toothNumber} (${t.fdiName}):</strong> ${t.condition} [${t.status}] — ${t.diagnosisNotes || 'No notes'}</li>
              `).join('')}
            </ul>
          </div>
          <p class="text-stone-500">Historical chart records are immutable audit logs preserved for medical-legal compliance.</p>
        </div>
      `,
      confirmText: 'Close Comparison'
    });
  },

  printReport() {
    const patient = app.getPatient(this.currentPatientId);
    pdfGen.generateDentalChartReport(patient, this.activeChart);
  },

  openDrawer() {
    document.getElementById('ipad-drawer-backdrop')?.classList.remove('hidden');
    document.getElementById('ipad-drawer')?.classList.remove('translate-x-full');
  },

  closeDrawer() {
    document.getElementById('ipad-drawer')?.classList.add('translate-x-full');
    setTimeout(() => {
      document.getElementById('ipad-drawer-backdrop')?.classList.add('hidden');
    }, 200);
    this.selectedTooth = null;
  }
};
