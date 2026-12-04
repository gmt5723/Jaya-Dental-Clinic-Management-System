// Jaya Dental Clinic - UI Components & Helpers
const UI = {
  // Toast notifications
  toast(message, type = 'success', duration = 3500) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    const bgColors = {
      success: 'bg-emerald-800 text-white border-emerald-700',
      error: 'bg-rose-800 text-white border-rose-700',
      warning: 'bg-amber-800 text-white border-amber-700',
      info: 'bg-sage-800 text-white border-sage-700'
    };
    const icons = {
      success: '<i data-lucide="check-circle" class="w-5 h-5 text-mint-300"></i>',
      error: '<i data-lucide="alert-circle" class="w-5 h-5 text-rose-300"></i>',
      warning: '<i data-lucide="alert-triangle" class="w-5 h-5 text-amber-300"></i>',
      info: '<i data-lucide="info" class="w-5 h-5 text-sage-300"></i>'
    };

    toast.className = `flex items-center space-x-3 px-4 py-3 rounded-2xl shadow-xl border pointer-events-auto transition-all duration-300 transform translate-y-2 opacity-0 text-sm font-medium ${bgColors[type] || bgColors.info}`;
    toast.innerHTML = `
      <div class="shrink-0">${icons[type] || icons.info}</div>
      <div class="flex-1">${message}</div>
      <button onclick="this.parentElement.remove()" class="text-white/70 hover:text-white p-1">
        <i data-lucide="x" class="w-4 h-4"></i>
      </button>
    `;

    container.appendChild(toast);
    if (window.lucide) lucide.createIcons({ root: toast });

    requestAnimationFrame(() => {
      toast.classList.remove('translate-y-2', 'opacity-0');
    });

    setTimeout(() => {
      toast.classList.add('opacity-0', 'translate-y-2');
      setTimeout(() => toast.remove(), 300);
    }, duration);
  },

  // Modal Dialog (Responsive & Scroll-Safe for 320px+ Phones to Desktop)
  modal({ title, bodyHtml, confirmText = 'Confirm', cancelText = 'Cancel', onConfirm, isDanger = false }) {
    const container = document.getElementById('modal-container');
    const modalEl = document.createElement('div');
    modalEl.className = 'fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-stone-900/50 backdrop-blur-xs transition-opacity';
    modalEl.innerHTML = `
      <div class="bg-white rounded-t-3xl sm:rounded-3xl max-w-lg w-full max-h-[92vh] flex flex-col shadow-2xl border border-stone-100 transform transition-transform scale-100 overflow-hidden">
        <div class="flex items-center justify-between border-b border-stone-100 px-5 py-4 shrink-0">
          <h3 class="text-base sm:text-lg font-bold text-stone-900 pr-2 leading-tight">${title}</h3>
          <button class="close-modal p-2 text-stone-400 hover:text-stone-700 rounded-full hover:bg-stone-100 shrink-0" aria-label="Close modal">
            <i data-lucide="x" class="w-5 h-5"></i>
          </button>
        </div>
        <div class="text-sm text-stone-600 space-y-3 p-5 overflow-y-auto flex-1">
          ${bodyHtml}
        </div>
        <div class="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 sm:gap-3 px-5 py-4 border-t border-stone-100 bg-stone-50/70 shrink-0 pb-safe">
          ${cancelText ? `
            <button class="cancel-modal w-full sm:w-auto px-4 py-2.5 text-sm font-semibold text-stone-700 bg-white border border-stone-200 hover:bg-stone-100 rounded-xl transition-colors">
              ${cancelText}
            </button>
          ` : ''}
          ${confirmText ? `
            <button class="confirm-modal w-full sm:w-auto px-5 py-2.5 text-sm font-semibold rounded-xl text-white transition-colors shadow-sm ${isDanger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-maroon-800 hover:bg-maroon-900'}">
              ${confirmText}
            </button>
          ` : ''}
        </div>
      </div>
    `;

    container.appendChild(modalEl);
    if (window.lucide) lucide.createIcons({ root: modalEl });

    const close = () => modalEl.remove();
    modalEl.querySelector('.close-modal').onclick = close;
    const cancelBtn = modalEl.querySelector('.cancel-modal');
    if (cancelBtn) cancelBtn.onclick = close;
    const confirmBtn = modalEl.querySelector('.confirm-modal');
    if (confirmBtn) {
      confirmBtn.onclick = async () => {
        if (confirmBtn.disabled) return;
        const originalText = confirmBtn.innerHTML;
        confirmBtn.disabled = true;
        confirmBtn.classList.add('opacity-70', 'cursor-wait');
        confirmBtn.innerHTML = 'Saving...';
        try {
          if (onConfirm) {
            const keepOpen = await onConfirm(modalEl);
            if (keepOpen) {
              confirmBtn.disabled = false;
              confirmBtn.classList.remove('opacity-70', 'cursor-wait');
              confirmBtn.innerHTML = originalText;
              return;
            }
          }
          close();
        } catch (err) {
          confirmBtn.disabled = false;
          confirmBtn.classList.remove('opacity-70', 'cursor-wait');
          confirmBtn.innerHTML = originalText;
        }
      };
    }
  },

  // FDI Tooth Master Catalog
  FDI: {
    // 32 Permanent Teeth
    permanent: [
      // Upper Right (Quadrant 1)
      { num: '18', name: 'Upper Right Third Molar (Wisdom)', type: 'molar', arch: 'upper', quad: 1 },
      { num: '17', name: 'Upper Right Second Molar', type: 'molar', arch: 'upper', quad: 1 },
      { num: '16', name: 'Upper Right First Molar', type: 'molar', arch: 'upper', quad: 1 },
      { num: '15', name: 'Upper Right Second Premolar', type: 'premolar', arch: 'upper', quad: 1 },
      { num: '14', name: 'Upper Right First Premolar', type: 'premolar', arch: 'upper', quad: 1 },
      { num: '13', name: 'Upper Right Canine', type: 'canine', arch: 'upper', quad: 1 },
      { num: '12', name: 'Upper Right Lateral Incisor', type: 'incisor', arch: 'upper', quad: 1 },
      { num: '11', name: 'Upper Right Central Incisor', type: 'incisor', arch: 'upper', quad: 1 },
      // Upper Left (Quadrant 2)
      { num: '21', name: 'Upper Left Central Incisor', type: 'incisor', arch: 'upper', quad: 2 },
      { num: '22', name: 'Upper Left Lateral Incisor', type: 'incisor', arch: 'upper', quad: 2 },
      { num: '23', name: 'Upper Left Canine', type: 'canine', arch: 'upper', quad: 2 },
      { num: '24', name: 'Upper Left First Premolar', type: 'premolar', arch: 'upper', quad: 2 },
      { num: '25', name: 'Upper Left Second Premolar', type: 'premolar', arch: 'upper', quad: 2 },
      { num: '26', name: 'Upper Left First Molar', type: 'molar', arch: 'upper', quad: 2 },
      { num: '27', name: 'Upper Left Second Molar', type: 'molar', arch: 'upper', quad: 2 },
      { num: '28', name: 'Upper Left Third Molar (Wisdom)', type: 'molar', arch: 'upper', quad: 2 },
      // Lower Left (Quadrant 3)
      { num: '38', name: 'Lower Left Third Molar (Wisdom)', type: 'molar', arch: 'lower', quad: 3 },
      { num: '37', name: 'Lower Left Second Molar', type: 'molar', arch: 'lower', quad: 3 },
      { num: '36', name: 'Lower Left First Molar', type: 'molar', arch: 'lower', quad: 3 },
      { num: '35', name: 'Lower Left Second Premolar', type: 'premolar', arch: 'lower', quad: 3 },
      { num: '34', name: 'Lower Left First Premolar', type: 'premolar', arch: 'lower', quad: 3 },
      { num: '33', name: 'Lower Left Canine', type: 'canine', arch: 'lower', quad: 3 },
      { num: '32', name: 'Lower Left Lateral Incisor', type: 'incisor', arch: 'lower', quad: 3 },
      { num: '31', name: 'Lower Left Central Incisor', type: 'incisor', arch: 'lower', quad: 3 },
      // Lower Right (Quadrant 4)
      { num: '41', name: 'Lower Right Central Incisor', type: 'incisor', arch: 'lower', quad: 4 },
      { num: '42', name: 'Lower Right Lateral Incisor', type: 'incisor', arch: 'lower', quad: 4 },
      { num: '43', name: 'Lower Right Canine', type: 'canine', arch: 'lower', quad: 4 },
      { num: '44', name: 'Lower Right First Premolar', type: 'premolar', arch: 'lower', quad: 4 },
      { num: '45', name: 'Lower Right Second Premolar', type: 'premolar', arch: 'lower', quad: 4 },
      { num: '46', name: 'Lower Right First Molar', type: 'molar', arch: 'lower', quad: 4 },
      { num: '47', name: 'Lower Right Second Molar', type: 'molar', arch: 'lower', quad: 4 },
      { num: '48', name: 'Lower Right Third Molar (Wisdom)', type: 'molar', arch: 'lower', quad: 4 }
    ],

    // 20 Primary Teeth (Deciduous)
    primary: [
      // Upper Right (Quadrant 5)
      { num: '55', name: 'Primary Upper Right Second Molar', type: 'molar', arch: 'upper', quad: 5 },
      { num: '54', name: 'Primary Upper Right First Molar', type: 'molar', arch: 'upper', quad: 5 },
      { num: '53', name: 'Primary Upper Right Canine', type: 'canine', arch: 'upper', quad: 5 },
      { num: '52', name: 'Primary Upper Right Lateral Incisor', type: 'incisor', arch: 'upper', quad: 5 },
      { num: '51', name: 'Primary Upper Right Central Incisor', type: 'incisor', arch: 'upper', quad: 5 },
      // Upper Left (Quadrant 6)
      { num: '61', name: 'Primary Upper Left Central Incisor', type: 'incisor', arch: 'upper', quad: 6 },
      { num: '62', name: 'Primary Upper Left Lateral Incisor', type: 'incisor', arch: 'upper', quad: 6 },
      { num: '63', name: 'Primary Upper Left Canine', type: 'canine', arch: 'upper', quad: 6 },
      { num: '64', name: 'Primary Upper Left First Molar', type: 'molar', arch: 'upper', quad: 6 },
      { num: '65', name: 'Primary Upper Left Second Molar', type: 'molar', arch: 'upper', quad: 6 },
      // Lower Left (Quadrant 7)
      { num: '75', name: 'Primary Lower Left Second Molar', type: 'molar', arch: 'lower', quad: 7 },
      { num: '74', name: 'Primary Lower Left First Molar', type: 'molar', arch: 'lower', quad: 7 },
      { num: '73', name: 'Primary Lower Left Canine', type: 'canine', arch: 'lower', quad: 7 },
      { num: '72', name: 'Primary Lower Left Lateral Incisor', type: 'incisor', arch: 'lower', quad: 7 },
      { num: '71', name: 'Primary Lower Left Central Incisor', type: 'incisor', arch: 'lower', quad: 7 },
      // Lower Right (Quadrant 8)
      { num: '81', name: 'Primary Lower Right Central Incisor', type: 'incisor', arch: 'lower', quad: 8 },
      { num: '82', name: 'Primary Lower Right Lateral Incisor', type: 'incisor', arch: 'lower', quad: 8 },
      { num: '83', name: 'Primary Lower Right Canine', type: 'canine', arch: 'lower', quad: 8 },
      { num: '84', name: 'Primary Lower Right First Molar', type: 'molar', arch: 'lower', quad: 8 },
      { num: '85', name: 'Primary Lower Right Second Molar', type: 'molar', arch: 'lower', quad: 8 }
    ],

    getDetails(toothNum) {
      const all = [...this.permanent, ...this.primary];
      return all.find(t => String(t.num) === String(toothNum)) || { num: toothNum, name: `Tooth ${toothNum}`, type: 'tooth' };
    }
  },

  // Condition Catalog & Multi-channel Accessibility Badges
  // "Do not use colour alone to distinguish clinical conditions; include labels or symbols for accessibility."
  CONDITIONS: {
    'Healthy': { code: 'HLT', symbol: '●', label: 'Healthy', class: 'cond-badge-HLT', color: '#10B981', border: '#A7F3D0' },
    'Caries': { code: 'CAR', symbol: '▲', label: 'Caries / Decay', class: 'cond-badge-CAR', color: '#EF4444', border: '#FECACA' },
    'Existing Filling': { code: 'FIL', symbol: '■', label: 'Filling', class: 'cond-badge-FIL', color: '#3B82F6', border: '#BFDBFE' },
    'Root Canal Treated': { code: 'RCT', symbol: '⚡', label: 'RCT Done', class: 'cond-badge-RCT', color: '#8B5CF6', border: '#DDD6FE' },
    'Crown': { code: 'CRN', symbol: '👑', label: 'Crown', class: 'cond-badge-CRN', color: '#F59E0B', border: '#FDE68A' },
    'Bridge': { code: 'BRG', symbol: '═', label: 'Bridge', class: 'cond-badge-BRG', color: '#0D9488', border: '#99F6E4' },
    'Missing': { code: 'MIS', symbol: '✕', label: 'Missing', class: 'cond-badge-MIS', color: '#6B7280', border: '#D1D5DB' },
    'Extraction Required': { code: 'EXT', symbol: '▼', label: 'Needs Extraction', class: 'cond-badge-EXT', color: '#F97316', border: '#FED7AA' },
    'Implant': { code: 'IMP', symbol: '⚓', label: 'Implant', class: 'cond-badge-IMP', color: '#06B6D4', border: '#A5F3FC' },
    'Fracture': { code: 'FRC', symbol: '↯', label: 'Fracture', class: 'cond-badge-FRC', color: '#E11D48', border: '#FECDD3' },
    'Other': { code: 'OBS', symbol: '◎', label: 'Observation', class: 'cond-badge-OBS', color: '#64748B', border: '#CBD5E1' }
  },

  renderConditionBadge(conditionName, status = '') {
    const meta = this.CONDITIONS[conditionName] || this.CONDITIONS['Other'];
    const statusText = status ? ` • ${status}` : '';
    return `
      <span class="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-bold ${meta.class}">
        <span class="font-mono">${meta.symbol}</span>
        <span>[${meta.code}]</span>
        <span>${meta.label}${statusText}</span>
      </span>
    `;
  }
};
