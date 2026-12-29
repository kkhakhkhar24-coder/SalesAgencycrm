/**
 * Decimal-safe monetary calculations using integer paise for INR.
 * 1 INR = 100 paise.
 */

export function toPaise(rupees: number | string | null | undefined): number {
  const num = Number(rupees ?? 0);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

export function fromPaise(paise: number | null | undefined): number {
  const num = Number(paise ?? 0);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num) / 100;
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatINR(rupees: number | null | undefined): string {
  const num = Number(rupees ?? 0);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(num) ? num : 0);
}

export function formatPaiseINR(paise: number | null | undefined): string {
  return formatINR(fromPaise(paise));
}

export function formatNumber(num: number | null | undefined, maxDecimals = 2): string {
  const value = Number(num ?? 0);
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  }).format(Number.isFinite(value) ? value : 0);
}

export interface LineItemInput {
  quantity: number;
  rate: number; // in rupees
  discountPercent?: number;
  discountAmount?: number; // in rupees (overrides percent if > 0)
  taxRate?: number; // GST % e.g., 0, 5, 12, 18, 28
  cessRate?: number; // Optional compensation cess % for tobacco/regulated products
}

export interface LineItemResult {
  grossPaise: number;
  discountPaise: number;
  taxablePaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  cessPaise: number;
  taxPaise: number;
  totalPaise: number;
  // Rupee convenience values
  gross: number;
  discount: number;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  cess: number;
  tax: number;
  total: number;
}

export function calculateLineItem(
  input: LineItemInput,
  isInterState = false
): LineItemResult {
  const qty = Number(input.quantity || 0);
  const ratePaise = toPaise(input.rate);
  const grossPaise = Math.round(qty * ratePaise);

  let discountPaise = 0;
  if (input.discountAmount && input.discountAmount > 0) {
    discountPaise = Math.min(toPaise(input.discountAmount), grossPaise);
  } else if (input.discountPercent && input.discountPercent > 0) {
    const pct = Math.min(Math.max(input.discountPercent, 0), 100);
    discountPaise = Math.round((grossPaise * pct) / 100);
  }

  const taxablePaise = Math.max(0, grossPaise - discountPaise);
  const taxRate = Math.max(0, Number(input.taxRate || 0));
  const cessRate = Math.max(0, Number(input.cessRate || 0));

  const gstPaise = Math.round((taxablePaise * taxRate) / 100);
  const cessPaise = Math.round((taxablePaise * cessRate) / 100);

  let cgstPaise = 0;
  let sgstPaise = 0;
  let igstPaise = 0;

  if (isInterState) {
    igstPaise = gstPaise;
  } else {
    cgstPaise = Math.floor(gstPaise / 2);
    sgstPaise = gstPaise - cgstPaise;
  }

  const taxPaise = cgstPaise + sgstPaise + igstPaise + cessPaise;
  const totalPaise = taxablePaise + taxPaise;

  return {
    grossPaise,
    discountPaise,
    taxablePaise,
    cgstPaise,
    sgstPaise,
    igstPaise,
    cessPaise,
    taxPaise,
    totalPaise,
    gross: fromPaise(grossPaise),
    discount: fromPaise(discountPaise),
    taxable: fromPaise(taxablePaise),
    cgst: fromPaise(cgstPaise),
    sgst: fromPaise(sgstPaise),
    igst: fromPaise(igstPaise),
    cess: fromPaise(cessPaise),
    tax: fromPaise(taxPaise),
    total: fromPaise(totalPaise),
  };
}

export interface DocumentTotalsResult {
  subtotalPaise: number;
  discountTotalPaise: number;
  taxableTotalPaise: number;
  cgstTotalPaise: number;
  sgstTotalPaise: number;
  igstTotalPaise: number;
  cessTotalPaise: number;
  taxTotalPaise: number;
  roundOffPaise: number;
  grandTotalPaise: number;
  subtotal: number;
  discountTotal: number;
  taxableTotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  cessTotal: number;
  taxTotal: number;
  roundOff: number;
  grandTotal: number;
}

export function calculateDocumentTotals(
  lines: LineItemResult[],
  extraDiscountRupees = 0,
  autoRoundOff = true
): DocumentTotalsResult {
  let subtotalPaise = 0;
  let discountTotalPaise = 0;
  let taxableTotalPaise = 0;
  let cgstTotalPaise = 0;
  let sgstTotalPaise = 0;
  let igstTotalPaise = 0;
  let cessTotalPaise = 0;
  let taxTotalPaise = 0;
  let lineTotalPaise = 0;

  for (const line of lines) {
    subtotalPaise += line.grossPaise;
    discountTotalPaise += line.discountPaise;
    taxableTotalPaise += line.taxablePaise;
    cgstTotalPaise += line.cgstPaise;
    sgstTotalPaise += line.sgstPaise;
    igstTotalPaise += line.igstPaise;
    cessTotalPaise += line.cessPaise;
    taxTotalPaise += line.taxPaise;
    lineTotalPaise += line.totalPaise;
  }

  const extraDiscountPaise = Math.max(0, toPaise(extraDiscountRupees));
  discountTotalPaise += extraDiscountPaise;
  const rawGrandPaise = Math.max(0, lineTotalPaise - extraDiscountPaise);

  let grandTotalPaise = rawGrandPaise;
  let roundOffPaise = 0;
  if (autoRoundOff) {
    grandTotalPaise = Math.round(rawGrandPaise / 100) * 100;
    roundOffPaise = grandTotalPaise - rawGrandPaise;
  }

  return {
    subtotalPaise,
    discountTotalPaise,
    taxableTotalPaise,
    cgstTotalPaise,
    sgstTotalPaise,
    igstTotalPaise,
    cessTotalPaise,
    taxTotalPaise,
    roundOffPaise,
    grandTotalPaise,
    subtotal: fromPaise(subtotalPaise),
    discountTotal: fromPaise(discountTotalPaise),
    taxableTotal: fromPaise(taxableTotalPaise),
    cgstTotal: fromPaise(cgstTotalPaise),
    sgstTotal: fromPaise(sgstTotalPaise),
    igstTotal: fromPaise(igstTotalPaise),
    cessTotal: fromPaise(cessTotalPaise),
    taxTotal: fromPaise(taxTotalPaise),
    roundOff: fromPaise(roundOffPaise),
    grandTotal: fromPaise(grandTotalPaise),
  };
}

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];
const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function twoDigitsToWords(n: number): string {
  if (n < 20) return ONES[n];
  return `${TENS[Math.floor(n / 10)]}${n % 10 ? " " + ONES[n % 10] : ""}`.trim();
}

function intToIndianWords(num: number): string {
  if (num === 0) return "Zero";
  const parts: string[] = [];
  const crore = Math.floor(num / 10000000);
  num %= 10000000;
  const lakh = Math.floor(num / 100000);
  num %= 100000;
  const thousand = Math.floor(num / 1000);
  num %= 1000;
  const hundred = Math.floor(num / 100);
  num %= 100;

  if (crore > 0) parts.push(`${intToIndianWords(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (hundred > 0) parts.push(`${ONES[hundred]} Hundred`);
  if (num > 0) parts.push(twoDigitsToWords(num));
  return parts.join(" ").trim();
}

export function amountToWordsINR(rupees: number): string {
  const paiseTotal = toPaise(Math.abs(rupees));
  const whole = Math.floor(paiseTotal / 100);
  const paise = paiseTotal % 100;
  const wholeWords = intToIndianWords(whole);
  if (paise > 0) {
    return `INR ${wholeWords} Rupees and ${twoDigitsToWords(paise)} Paise Only`;
  }
  return `INR ${wholeWords} Rupees Only`;
}
