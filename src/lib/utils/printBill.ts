export interface PrintableBillItem {
  productName: string;
  quantity: number;
  rate: number;
  total: number;
}

export interface PrintableBillData {
  date: string | Date;
  paymentMethod: string;
  items: PrintableBillItem[];
  grandTotal: number;
  status?: string;
  language?: "en" | "gu";
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function printBill(bill: PrintableBillData) {
  if (typeof window === "undefined") return;

  const isGu = bill.language === "gu";
  const locale = isGu ? "gu-IN" : "en-IN";
  const guDigits = ["૦", "૧", "૨", "૩", "૪", "૫", "૬", "૭", "૮", "૯"];
  const toGu = (s: string) => (isGu ? s.replace(/[0-9]/g, (d) => guDigits[Number(d)]) : s);

  const fmtMoney = (n: number) =>
    toGu(
      new Intl.NumberFormat(locale, {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(Number.isFinite(n) ? n : 0)
    );

  const formattedDate = toGu(
    new Intl.DateTimeFormat(locale, {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(bill.date))
  );

  const paymentLabel =
    bill.paymentMethod === "UPI" ? (isGu ? "યુપીઆઈ" : "UPI") : isGu ? "રોકડ" : "Cash";

  const labels = isGu
    ? {
        title: "સેલ્સ બિલ",
        date: "તારીખ:",
        payment: "ચુકવણી:",
        product: "પ્રોડક્ટ",
        qty: "જથ્થો",
        rate: "ભાવ",
        total: "કુલ રકમ",
      }
    : {
        title: "Sales Bill",
        date: "Date:",
        payment: "Payment:",
        product: "Product",
        qty: "Qty",
        rate: "Rate",
        total: "Total",
      };

  const rowsHtml = bill.items
    .map(
      (item, idx) => `
      <tr>
        <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">${escapeHtml(toGu(String(idx + 1)))}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-weight:500;">${escapeHtml(item.productName)}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;">${escapeHtml(toGu(String(item.quantity)))}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;">${escapeHtml(fmtMoney(item.rate))}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:600;">${escapeHtml(fmtMoney(item.total))}</td>
      </tr>`
    )
    .join("");

  const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(labels.title)} - ${escapeHtml(formattedDate)}</title>
    <style>
      body {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
        color: #0f172a;
        margin: 0;
        padding: 24px;
      }
      .bill {
        max-width: 720px;
        margin: 0 auto;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        padding: 24px;
      }
      .header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        border-bottom: 2px solid #0f172a;
        padding-bottom: 12px;
        margin-bottom: 16px;
      }
      .title {
        font-size: 20px;
        font-weight: 700;
        margin: 0;
      }
      .meta {
        font-size: 13px;
        color: #475569;
        text-align: right;
        line-height: 1.6;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }
      th {
        background: #f8fafc;
        text-align: left;
        padding: 8px 10px;
        border-bottom: 1px solid #cbd5e1;
        font-size: 11px;
        text-transform: uppercase;
        color: #475569;
      }
      .total-row {
        display: flex;
        justify-content: flex-end;
        margin-top: 16px;
        padding-top: 12px;
        border-top: 2px solid #0f172a;
        font-size: 16px;
        font-weight: 700;
      }
      .total-box {
        width: 240px;
        display: flex;
        justify-content: space-between;
      }
      @media print {
        body { padding: 0; }
        .bill { border: none; padding: 0; }
      }
    </style>
  </head>
  <body>
    <div class="bill">
      <div class="header">
        <div>
          <h1 class="title">${escapeHtml(labels.title)}</h1>
        </div>
        <div class="meta">
          <div><strong>${escapeHtml(labels.date)}</strong> ${escapeHtml(formattedDate)}</div>
          <div><strong>${escapeHtml(labels.payment)}</strong> ${escapeHtml(paymentLabel)}</div>
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th style="width:40px;">#</th>
            <th>${escapeHtml(labels.product)}</th>
            <th style="text-align:right;width:70px;">${escapeHtml(labels.qty)}</th>
            <th style="text-align:right;width:110px;">${escapeHtml(labels.rate)}</th>
            <th style="text-align:right;width:120px;">${escapeHtml(labels.total)}</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
      <div class="total-row">
        <div class="total-box">
          <span>${escapeHtml(labels.total)}</span>
          <span>${escapeHtml(fmtMoney(bill.grandTotal))}</span>
        </div>
      </div>
    </div>
    <script>
      window.onload = function () {
        window.focus();
        window.print();
      };
    </script>
  </body>
</html>`;

  const win = window.open("", "_blank", "width=820,height=700");
  if (!win) {
    window.print();
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}
