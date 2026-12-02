// Jaya Dental Clinic - Professional PDF & Printable Document Generator
const pdfGen = {
  
  // Generate Treatment Estimate Document (Print & PDF)
  generateTreatmentEstimatePdf(patient, plan) {
    const area = document.getElementById('printable-area');
    if (!area) return;

    area.innerHTML = `
      <div class="max-w-3xl mx-auto p-8 font-sans text-stone-900 bg-white">
        
        <!-- Header -->
        <div class="flex items-start justify-between border-b-2 border-emerald-800 pb-6 mb-6">
          <div class="space-y-1">
            <h1 class="text-2xl font-black tracking-tight text-emerald-900 uppercase">Jaya Dental Clinic</h1>
            <p class="text-sm font-bold text-stone-700">Dr. K. Rama Lakshmi, <span class="text-xs font-normal">B.D.S. (Reg. No: 3929)</span></p>
            <p class="text-xs text-stone-500">Tamil Nadu Dental Council Reg. No: 3929</p>
            <p class="text-xs text-stone-600 mt-1">21, Aryagowda Rd, AGS Colony, Ramakrishnapuram, West Mambalam, Chennai, Tamil Nadu 600033</p>
            <p class="text-xs text-stone-600">Email: <strong>Dentistrama@gmail.com</strong> • Phone / WhatsApp: <strong>9884065060</strong></p>
            <p class="text-[10px] text-maroon-800 font-semibold mt-0.5">Google Maps: <a href="https://maps.google.com/?q=21%2C+Aryagowda+Rd%2C+AGS+Colony%2C+Ramakrishnapuram%2C+West+Mambalam%2C+Chennai%2C+Tamil+Nadu+600033" target="_blank" class="underline text-emerald-800">Get Directions</a> • Equipped with Helios 3D Scanner • SOL Laser • Genoray OPG</p>
          </div>
          <div class="text-right">
            <span class="inline-block px-3 py-1 bg-emerald-100 text-emerald-900 font-bold text-xs uppercase tracking-wider rounded">
              Formal Treatment Estimate
            </span>
            <div class="text-xs text-stone-600 mt-2">
              <div>Estimate ID: <strong>${plan.id}</strong></div>
              <div>Issue Date: <strong>${plan.creationDate}</strong></div>
              <div>Valid Until: <strong>${plan.validUntil}</strong></div>
            </div>
          </div>
        </div>

        <!-- Patient Demographics Box -->
        <div class="bg-stone-50 p-4 rounded-xl border border-stone-200 mb-6 text-xs grid grid-cols-2 gap-4">
          <div>
            <div class="text-stone-400 font-bold uppercase text-[10px]">Patient Details:</div>
            <div class="text-sm font-bold text-stone-900 mt-0.5">${patient.name}</div>
            <div class="text-stone-600">Patient ID: <strong>${patient.id}</strong></div>
            <div class="text-stone-600">Age / Gender: <strong>${patient.age || '—'} yrs / ${patient.gender || '—'}</strong></div>
          </div>
          <div>
            <div class="text-stone-400 font-bold uppercase text-[10px]">Contact Information:</div>
            <div class="text-stone-700 mt-0.5">Phone: <strong>${patient.phone}</strong></div>
            <div class="text-stone-700">Email: <strong>${patient.email || 'Not specified'}</strong></div>
            <div class="text-stone-700">Address: <strong>${patient.address || 'Chennai'}</strong></div>
          </div>
        </div>

        <!-- Itemized Treatment Procedures -->
        <div class="mb-6">
          <table class="w-full text-left text-xs border-collapse">
            <thead>
              <tr class="border-b-2 border-stone-300 bg-stone-100 text-stone-700 font-bold uppercase text-[10px]">
                <th class="py-2.5 px-2">Tooth #</th>
                <th class="py-2.5 px-2">Category</th>
                <th class="py-2.5 px-2">Diagnosis & Recommended Procedure</th>
                <th class="py-2.5 px-2 text-center">Qty</th>
                <th class="py-2.5 px-2 text-right">Unit Price</th>
                <th class="py-2.5 px-2 text-right">Estimated Amount</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-stone-200">
              ${plan.procedures.map(p => `
                <tr>
                  <td class="py-3 px-2 font-bold text-emerald-900">${p.toothNumber}</td>
                  <td class="py-3 px-2 text-stone-600">${p.category}</td>
                  <td class="py-3 px-2">
                    <div class="font-bold text-stone-900">${p.recommendedProcedure}</div>
                    <div class="text-[11px] text-stone-500">${p.diagnosis}</div>
                  </td>
                  <td class="py-3 px-2 text-center">${p.quantity}</td>
                  <td class="py-3 px-2 text-right font-mono">₹${p.unitCost.toLocaleString()}</td>
                  <td class="py-3 px-2 text-right font-mono font-bold">₹${p.estimatedTotal.toLocaleString()}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <!-- Financial Summary -->
        <div class="flex justify-end mb-6 text-xs">
          <div class="w-72 space-y-1.5 border-t border-stone-200 pt-3">
            <div class="flex justify-between text-stone-600">
              <span>Gross Estimated Total:</span>
              <span class="font-mono font-semibold">₹${plan.subtotal.toLocaleString()}</span>
            </div>
            ${plan.discountAmount > 0 ? `
              <div class="flex justify-between text-emerald-800 font-semibold">
                <span>Authorised Courtesy Discount (${plan.discountPercent || 0}%):</span>
                <span class="font-mono">-₹${plan.discountAmount.toLocaleString()}</span>
              </div>
            ` : ''}
            <div class="flex justify-between text-sm font-black border-t-2 border-stone-800 pt-2 text-stone-900">
              <span>Net Estimated Amount:</span>
              <span class="font-mono text-emerald-900">₹${plan.finalEstimatedAmount.toLocaleString()}</span>
            </div>
          </div>
        </div>

        <!-- Doctor Notes -->
        <div class="bg-stone-50 p-3 rounded-lg border border-stone-200 text-xs mb-8">
          <span class="font-bold uppercase text-[10px] text-stone-500 block mb-1">Doctor's Clinical Notes:</span>
          <p class="text-stone-700 italic">${plan.doctorNotes || 'Estimate covers procedures listed above. Material warranties honored per manufacturer specifications.'}</p>
        </div>

        <!-- Signatures & Acceptance Declaration -->
        <div class="border-t border-stone-300 pt-6 grid grid-cols-2 gap-8 text-xs">
          <div>
            <div class="font-bold text-stone-800 mb-1">Doctor Signature:</div>
            <div class="h-12 flex items-end">
              <span class="font-serif italic text-emerald-900 text-sm font-bold">Dr. K. Rama Lakshmi</span>
            </div>
            <div class="border-t border-stone-400 pt-1 text-[11px] text-stone-500">
              Dr. K. Rama Lakshmi, BDS, MDS<br>Chief Dental Surgeon
            </div>
          </div>

          <div>
            <div class="font-bold text-stone-800 mb-1">Patient Acceptance Declaration:</div>
            <div class="h-12 flex items-end">
              ${plan.patientDecision?.status === 'Accepted' ? `
                <span class="text-emerald-800 font-bold text-xs">
                  Digitally Accepted on ${new Date(plan.patientDecision.decisionDate).toLocaleDateString()}
                </span>
              ` : `
                <span class="text-stone-300 text-xs italic">Patient signature / Digital acceptance pending</span>
              `}
            </div>
            <div class="border-t border-stone-400 pt-1 text-[10px] text-stone-500 leading-tight">
              I agree to the proposed procedures and estimated costs. Acceptance of estimate does not replace informed procedural consent.
            </div>
          </div>
        </div>

      </div>
    `;

    this.triggerPrint();
  },

  // Generate Official Payment Receipt Document
  generatePaymentReceipt(patient, payment) {
    const area = document.getElementById('printable-area');
    if (!area) return;

    area.innerHTML = `
      <div class="max-w-2xl mx-auto p-8 font-sans text-stone-900 bg-white">
        
        <!-- Header -->
        <div class="flex items-start justify-between border-b-2 border-emerald-800 pb-4 mb-4">
          <div>
            <h1 class="text-xl font-black text-emerald-900 uppercase">Jaya Dental Clinic</h1>
            <p class="text-xs font-bold text-stone-700">Dr. K. Rama Lakshmi, BDS, MDS</p>
            <p class="text-xs text-stone-500">Email: Dentistrama@gmail.com • Phone: 9884065060</p>
            <p class="text-[10px] text-stone-500">21, Aryagowda Rd, AGS Colony, Ramakrishnapuram, West Mambalam, Chennai, Tamil Nadu 600033</p>
            <p class="text-[10px] text-emerald-800 font-medium"><a href="https://maps.google.com/?q=21%2C+Aryagowda+Rd%2C+AGS+Colony%2C+Ramakrishnapuram%2C+West+Mambalam%2C+Chennai%2C+Tamil+Nadu+600033" target="_blank" class="underline">Google Maps Directions</a> • Razorpay Verified</p>
          </div>
          <div class="text-right">
            <span class="px-3 py-1 bg-emerald-100 text-emerald-900 font-bold text-xs uppercase rounded">
              Payment Receipt
            </span>
            <div class="text-xs text-stone-600 mt-2">
              <div>Receipt #: <strong>${payment.receiptNumber}</strong></div>
              <div>Date: <strong>${new Date(payment.paymentDate).toLocaleDateString()}</strong></div>
            </div>
          </div>
        </div>

        <!-- Receipt Details -->
        <div class="bg-stone-50 p-4 rounded-xl border border-stone-200 mb-6 text-xs space-y-2">
          <div class="flex justify-between">
            <span class="text-stone-500">Received with thanks from:</span>
            <span class="font-bold text-stone-900">${patient.name} (${patient.id})</span>
          </div>
          <div class="flex justify-between">
            <span class="text-stone-500">Payment Mode:</span>
            <span class="font-bold text-stone-800">${payment.paymentMethod}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-stone-500">Transaction Reference:</span>
            <span class="font-mono text-stone-800">${payment.referenceNumber}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-stone-500">Payment Description:</span>
            <span class="text-stone-800">${payment.notes}</span>
          </div>
          <div class="flex justify-between border-t border-stone-200 pt-2 text-sm font-bold">
            <span>Amount Received:</span>
            <span class="text-emerald-900 font-mono font-black text-base">₹${payment.amount.toLocaleString()}</span>
          </div>
        </div>

        <!-- Doctor Signature -->
        <div class="flex justify-end pt-8 text-xs text-right">
          <div>
            <div class="font-serif italic text-emerald-900 font-bold text-sm">Dr. K. Rama Lakshmi</div>
            <div class="border-t border-stone-400 pt-1 text-[11px] text-stone-500">Authorised Signatory</div>
          </div>
        </div>

      </div>
    `;

    this.triggerPrint();
  },

  // Generate Dental Chart Clinical Report
  generateDentalChartReport(patient, chart) {
    const area = document.getElementById('printable-area');
    if (!area) return;

    const teethList = Object.values(chart.teeth || {});

    area.innerHTML = `
      <div class="max-w-3xl mx-auto p-8 font-sans text-stone-900 bg-white">
        <div class="flex items-start justify-between border-b-2 border-emerald-800 pb-4 mb-4">
          <div>
            <h1 class="text-xl font-black text-emerald-900 uppercase">Jaya Dental Clinic</h1>
            <p class="text-xs font-bold text-stone-700">Dr. K. Rama Lakshmi, BDS, MDS • Clinical Examination Report</p>
            <p class="text-xs text-stone-500">Dentistrama@gmail.com • 9884065060 • 21, Aryagowda Rd, West Mambalam, Chennai 600033</p>
          </div>
          <div class="text-right text-xs text-stone-600">
            <div>Chart Version: <strong>V${chart.version || 1}</strong></div>
            <div>Date: <strong>${new Date(chart.recordDate).toLocaleDateString()}</strong></div>
          </div>
        </div>

        <div class="bg-stone-50 p-3 rounded-lg border border-stone-200 text-xs mb-4">
          <strong>Patient:</strong> ${patient.name} (${patient.id}) • Phone: ${patient.phone} • Age/Gender: ${patient.age || '—'} / ${patient.gender || '—'}
        </div>

        <div class="mb-4">
          <h3 class="text-xs font-bold uppercase text-stone-500 mb-2">Tooth-by-Tooth Diagnostic Breakdown:</h3>
          <table class="w-full text-left text-xs border-collapse">
            <thead>
              <tr class="border-b border-stone-300 bg-stone-100 text-stone-700 font-bold uppercase text-[10px]">
                <th class="py-2 px-2">Tooth (FDI)</th>
                <th class="py-2 px-2">Condition</th>
                <th class="py-2 px-2">Surfaces</th>
                <th class="py-2 px-2">Clinical Diagnosis</th>
                <th class="py-2 px-2">Recommended Treatment</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-stone-200">
              ${teethList.map(t => {
                const activeSurfs = Object.keys(t.surfaces || {}).filter(k => t.surfaces[k]).join(', ') || 'None';
                return `
                  <tr>
                    <td class="py-2 px-2 font-bold text-emerald-900">${t.toothNumber} (${t.fdiName})</td>
                    <td class="py-2 px-2 font-semibold">${t.condition} [${t.status}]</td>
                    <td class="py-2 px-2">${activeSurfs}</td>
                    <td class="py-2 px-2 text-stone-600">${t.diagnosisNotes || '—'}</td>
                    <td class="py-2 px-2 font-medium">${t.recommendedTreatment || '—'}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>

        ${chart.doctorNotes ? `
          <div class="p-3 bg-stone-50 rounded-lg text-xs mb-4">
            <strong>General Doctor Notes:</strong> ${chart.doctorNotes}
          </div>
        ` : ''}

        <div class="flex justify-end pt-6 text-xs text-right">
          <div>
            <div class="font-serif italic text-emerald-900 font-bold text-sm">Dr. K. Rama Lakshmi</div>
            <div class="border-t border-stone-400 pt-1 text-[11px] text-stone-500">Chief Dental Surgeon</div>
          </div>
        </div>
      </div>
    `;

    this.triggerPrint();
  },

  // Generate Official Clinic Invoice PDF / Printable Document
  generateInvoicePdf(patient, invoice) {
    const area = document.getElementById('printable-area');
    if (!area) return;

    area.innerHTML = `
      <div class="max-w-3xl mx-auto p-8 font-sans text-stone-900 bg-white">
        <div class="flex items-start justify-between border-b-2 border-emerald-800 pb-6 mb-6">
          <div class="space-y-1">
            <h1 class="text-2xl font-black tracking-tight text-emerald-900 uppercase">Jaya Dental Clinic</h1>
            <p class="text-sm font-bold text-stone-700">Dr. K. Rama Lakshmi, BDS, MDS (Reg. No: 3929)</p>
            <p class="text-xs text-stone-600">21, Aryagowda Rd, AGS Colony, Ramakrishnapuram, West Mambalam, Chennai 600033</p>
            <p class="text-xs text-stone-600">Email: Dentistrama@gmail.com • Helpline: 9884065060</p>
          </div>
          <div class="text-right">
            <span class="inline-block px-3 py-1 bg-emerald-100 text-emerald-900 font-bold text-xs uppercase rounded">
              Tax Invoice
            </span>
            <div class="text-xs text-stone-600 mt-2">
              <div>Invoice #: <strong>${invoice.invoiceNumber}</strong></div>
              <div>Issue Date: <strong>${invoice.issueDate}</strong></div>
              <div>Status: <strong>${invoice.status}</strong></div>
            </div>
          </div>
        </div>

        <div class="bg-stone-50 p-4 rounded-xl border border-stone-200 mb-6 text-xs grid grid-cols-2 gap-4">
          <div>
            <div class="text-stone-400 font-bold uppercase text-[10px]">Billed To:</div>
            <div class="text-sm font-bold text-stone-900 mt-0.5">${patient?.name || invoice.patientName}</div>
            <div class="text-stone-600">Patient ID: <strong>${patient?.id || invoice.patientId}</strong></div>
          </div>
          <div>
            <div class="text-stone-400 font-bold uppercase text-[10px]">Contact:</div>
            <div class="text-stone-700 mt-0.5">Phone: <strong>${patient?.phone || 'On file'}</strong></div>
            <div class="text-stone-700">Address: <strong>${patient?.address || 'Chennai'}</strong></div>
          </div>
        </div>

        <table class="w-full text-left text-xs border-collapse mb-6">
          <thead>
            <tr class="border-b-2 border-stone-300 bg-stone-100 text-stone-700 font-bold uppercase text-[10px]">
              <th class="py-2.5 px-2">Tooth #</th>
              <th class="py-2.5 px-2">Treatment Description</th>
              <th class="py-2.5 px-2 text-center">Qty</th>
              <th class="py-2.5 px-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-stone-200">
            ${(invoice.items || []).map(item => `
              <tr>
                <td class="py-3 px-2 font-bold">${item.toothNumber || 'General'}</td>
                <td class="py-3 px-2 font-semibold">${item.description}</td>
                <td class="py-3 px-2 text-center">${item.quantity || 1}</td>
                <td class="py-3 px-2 text-right font-mono font-bold">₹${(item.amount || 0).toLocaleString()}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="flex justify-end mb-6 text-xs">
          <div class="w-72 space-y-1.5 border-t border-stone-200 pt-3">
            <div class="flex justify-between"><span>Total Billed:</span><span class="font-mono font-bold">₹${(invoice.totalAmount || 0).toLocaleString()}</span></div>
            <div class="flex justify-between text-emerald-800"><span>Amount Paid:</span><span class="font-mono font-bold">₹${(invoice.amountPaid || 0).toLocaleString()}</span></div>
            <div class="flex justify-between text-sm font-black border-t-2 border-stone-800 pt-2"><span>Balance Due:</span><span class="font-mono">₹${(invoice.balance || 0).toLocaleString()}</span></div>
          </div>
        </div>

        <div class="flex justify-end pt-8 text-xs text-right">
          <div>
            <div class="font-serif italic text-emerald-900 font-bold text-sm">Dr. K. Rama Lakshmi</div>
            <div class="border-t border-stone-400 pt-1 text-[11px] text-stone-500">Authorised Signatory • Jaya Dental Clinic</div>
          </div>
        </div>
      </div>
    `;

    this.triggerPrint();
  },

  triggerPrint() {
    const area = document.getElementById('printable-area');
    if (!area) return;
    area.classList.remove('hidden');
    window.print();
    setTimeout(() => {
      area.classList.add('hidden');
    }, 1000);
  }
};
