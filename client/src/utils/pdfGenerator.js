import { formatCurrency, formatDate, formatPhoneDisplay } from './formatters.js';

export const exportCustomerStatementPDF = (customer, transactions = [], settings = {}) => {
  const companyName = settings.companyName || 'مؤسسة التجارة والخدمات';
  const companyPhone = settings.companyPhone || '';
  const companyAddress = settings.companyAddress || '';
  const currency = settings.currency || 'جنيه';

  // Calculate totals
  const opening = Number(customer.openingBalance || 0);
  let totalGoods = 0;
  let totalPayments = 0;
  let totalAdjustments = 0;

  transactions.forEach((tx) => {
    if (tx.isDeleted) return;
    if (tx.type === 'SALE') totalGoods += Number(tx.amount || 0);
    if (tx.type === 'PAYMENT') totalPayments += Number(tx.amount || 0);
    if (tx.type === 'ADJUSTMENT') {
      const sign = tx.adjustmentSign === -1 ? -1 : 1;
      totalAdjustments += sign * Number(tx.amount || 0);
    }
  });

  const currentBalance = opening + totalGoods - totalPayments + totalAdjustments;

  // Open formatted print window with professional HTML & print CSS
  const printWindow = window.open('', '_blank', 'width=900,height=1000');
  if (!printWindow) {
    alert('يرجى السماح بالنوافذ المنبثقة لطباعة كشف الحساب');
    return;
  }

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="ar" dir="rtl">
    <head>
      <meta charset="utf-8">
      <title>كشف حساب عميل - ${customer.name}</title>
      <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap" rel="stylesheet">
      <style>
        @page {
          size: A4;
          margin: 15mm;
        }
        * {
          box-sizing: border-box;
          font-family: 'Cairo', 'Segoe UI', Tahoma, sans-serif;
        }
        body {
          direction: rtl;
          color: #1e293b;
          background: #fff;
          margin: 0;
          padding: 20px;
          font-size: 13px;
          line-height: 1.5;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 2px solid #0f2744;
          padding-bottom: 15px;
          margin-bottom: 20px;
        }
        .company-title {
          font-size: 22px;
          font-weight: 700;
          color: #0f2744;
          margin: 0 0 5px 0;
        }
        .company-info {
          font-size: 12px;
          color: #64748b;
        }
        .doc-badge {
          text-align: left;
        }
        .doc-title {
          font-size: 18px;
          font-weight: 700;
          color: #0d9488;
          margin: 0 0 4px 0;
        }
        .doc-date {
          font-size: 11px;
          color: #64748b;
        }
        .info-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 15px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 15px;
          margin-bottom: 20px;
        }
        .info-item {
          display: flex;
          margin-bottom: 4px;
        }
        .info-label {
          font-weight: 600;
          color: #475569;
          width: 120px;
        }
        .info-value {
          color: #0f172a;
          font-weight: 500;
        }
        .summary-bar {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 10px;
          margin-bottom: 20px;
        }
        .sum-box {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 6px;
          padding: 10px;
          text-align: center;
        }
        .sum-label {
          font-size: 11px;
          color: #64748b;
          margin-bottom: 4px;
        }
        .sum-value {
          font-size: 15px;
          font-weight: 700;
          color: #0f2744;
        }
        .sum-box.highlight {
          background: #f0fdfa;
          border-color: #0d9488;
        }
        .sum-box.highlight .sum-value {
          color: #0f766e;
          font-size: 17px;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 25px;
        }
        th {
          background: #0f2744;
          color: #ffffff;
          font-weight: 600;
          padding: 8px 10px;
          text-align: right;
          font-size: 12px;
        }
        td {
          padding: 8px 10px;
          border-bottom: 1px solid #e2e8f0;
          font-size: 12px;
        }
        tr:nth-child(even) td {
          background: #f8fafc;
        }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .debit { color: #b91c1c; font-weight: 600; }
        .credit { color: #047857; font-weight: 600; }
        .balance { font-weight: 700; }
        .footer {
          margin-top: 30px;
          padding-top: 15px;
          border-top: 1px dashed #cbd5e1;
          display: flex;
          justify-content: space-between;
          font-size: 12px;
          color: #64748b;
        }
        .signature-box {
          text-align: center;
          margin-top: 20px;
          width: 180px;
        }
        .sign-line {
          border-bottom: 1px solid #94a3b8;
          height: 40px;
          margin-bottom: 6px;
        }
        @media print {
          body { padding: 0; }
          .no-print { display: none; }
        }
      </style>
    </head>
    <body>
      <div class="no-print" style="margin-bottom: 15px; text-align: left;">
        <button onclick="window.print()" style="background: #0d9488; color: #fff; border: none; padding: 8px 18px; font-weight: bold; border-radius: 6px; cursor: pointer;">طباعة أو حفظ PDF</button>
      </div>

      <div class="header">
        <div>
          <h1 class="company-title">${companyName}</h1>
          <div class="company-info">${companyAddress} ${companyPhone ? ' | هاتف: ' + companyPhone : ''}</div>
        </div>
        <div class="doc-badge">
          <div class="doc-title">كشف حساب عميل</div>
          <div class="doc-date">تاريخ الإصدار: ${new Date().toLocaleDateString('ar-EG')}</div>
        </div>
      </div>

      <div class="info-grid">
        <div>
          <div class="info-item"><span class="info-label">اسم العميل:</span> <span class="info-value">${customer.name}</span></div>
          <div class="info-item"><span class="info-label">الشركة / المحل:</span> <span class="info-value">${customer.companyName || '-'}</span></div>
          <div class="info-item"><span class="info-label">رقم الهاتف:</span> <span class="info-value" dir="ltr">${formatPhoneDisplay(customer.rawPhone || customer.phone)}</span></div>
        </div>
        <div>
          <div class="info-item"><span class="info-label">تاريخ فتح الحساب:</span> <span class="info-value">${formatDate(customer.createdAt)}</span></div>
          <div class="info-item"><span class="info-label">حالة الرصيد:</span> <span class="info-value">${currentBalance > 0 ? 'مدين (مستحق عليه)' : currentBalance < 0 ? 'دائن (له رصيد)' : 'متزن (صفر)'}</span></div>
          <div class="info-item"><span class="info-label">ملاحظات:</span> <span class="info-value">${customer.notes || '-'}</span></div>
        </div>
      </div>

      <div class="summary-bar">
        <div class="sum-box">
          <div class="sum-label">الرصيد الافتتاحي</div>
          <div class="sum-value">${formatCurrency(opening, currency)}</div>
        </div>
        <div class="sum-box">
          <div class="sum-label">إجمالي البضاعة (مدين)</div>
          <div class="sum-value debit">${formatCurrency(totalGoods, currency)}</div>
        </div>
        <div class="sum-box">
          <div class="sum-label">إجمالي المدفوعات (دائن)</div>
          <div class="sum-value credit">${formatCurrency(totalPayments, currency)}</div>
        </div>
        <div class="sum-box highlight">
          <div class="sum-label">الرصيد النهائي المستحق</div>
          <div class="sum-value">${formatCurrency(currentBalance, currency)}</div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th style="width: 40px;" class="text-center">#</th>
            <th style="width: 85px;">التاريخ</th>
            <th>نوع المعاملة والبيان</th>
            <th style="width: 95px;" class="text-left">مدين (بضاعة)</th>
            <th style="width: 95px;" class="text-left">دائن (دفعة)</th>
            <th style="width: 105px;" class="text-left">الرصيد التراكمي</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="text-center">-</td>
            <td>${formatDate(customer.createdAt)}</td>
            <td><strong>رصيد افتتاحي سابق</strong></td>
            <td class="text-left">${opening > 0 ? formatCurrency(opening, '') : '-'}</td>
            <td class="text-left">${opening < 0 ? formatCurrency(Math.abs(opening), '') : '-'}</td>
            <td class="text-left balance">${formatCurrency(opening, '')}</td>
          </tr>
          ${transactions.filter(t => !t.isDeleted).map((tx, i) => {
            let typeLabel = '';
            let debit = '-';
            let credit = '-';

            if (tx.type === 'SALE') {
              typeLabel = 'بضاعة / مبيعات';
              debit = formatCurrency(tx.amount, '');
            } else if (tx.type === 'PAYMENT') {
              typeLabel = `دفعة نقدية (${tx.paymentMethod || 'نقدي'})`;
              credit = formatCurrency(tx.amount, '');
            } else if (tx.type === 'ADJUSTMENT') {
              typeLabel = `تسوية رصيد (${tx.reasonForAdjustment || 'تسوية معتمدة'})`;
              if (tx.adjustmentSign === -1) {
                credit = formatCurrency(tx.amount, '');
              } else {
                debit = formatCurrency(tx.amount, '');
              }
            }

            return `
              <tr>
                <td class="text-center">${i + 1}</td>
                <td>${formatDate(tx.date)}</td>
                <td>
                  <div><strong>${typeLabel}</strong></div>
                  ${tx.description ? `<div style="font-size: 11px; color: #64748b;">${tx.description}</div>` : ''}
                </td>
                <td class="text-left debit">${debit}</td>
                <td class="text-left credit">${credit}</td>
                <td class="text-left balance">${tx.balanceAfter !== undefined ? formatCurrency(tx.balanceAfter, '') : '-'}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>

      <div class="footer">
        <div>
          <div>ملاحظة: يعتبر هذا الكشف صحيحاً ما لم يرد أي اعتراض كتابي خلال 7 أيام من تاريخه.</div>
          <div>تم إنشاء هذا المستند آلياً بواسطة نظام إدارة أرصدة العملاء.</div>
        </div>
        <div class="signature-box">
          <div class="sign-line"></div>
          <div>توقيع وختم الإدارة المالية</div>
        </div>
      </div>
    </body>
    </html>
  `;

  printWindow.document.write(htmlContent);
  printWindow.document.close();
};
