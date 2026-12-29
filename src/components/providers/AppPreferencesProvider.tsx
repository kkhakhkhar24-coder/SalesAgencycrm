"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { localizeEntityName } from "@/lib/i18n/names";

export type ThemeMode = "light" | "dark";
export type LanguageCode = "en" | "gu";
export type FontSizeMode = "medium" | "large" | "xlarge";

const TRANSLATIONS: Record<LanguageCode, Record<string, string>> = {
  en: {
    brandName: "Wholesale ERP",
    brandTagline: "Sales & Billing Suite",
    overview: "Overview",
    catalog: "Catalog",
    trade: "Trade",
    preferences: "Preferences",
    dashboard: "Dashboard",
    products: "Products",
    categories: "Categories",
    sales: "Sales",
    settings: "Settings",
    notifications: "Notifications",
    viewSales: "View sales",
    notifText: "Review Dashboard & Sales for real-time sales analytics and recent orders.",
    settingsTitle: "Settings",
    settingsDesc: "Manage theme, language, and your account credentials.",
    appearance: "Theme",
    appearanceDesc: "Switch between Light and Dark theme.",
    lightTheme: "Light Theme",
    darkTheme: "Dark Theme",
    language: "Language",
    languageDesc: "Choose your preferred display language.",
    english: "English",
    gujarati: "ગુજરાતી (Gujarati)",
    fontSize: "Font Size",
    fontSizeDesc: "Choose text size across the app.",
    fontMedium: "Medium",
    fontLarge: "Large",
    fontXLarge: "Extra Large",
    accountSecurity: "User ID & Password",
    accountSecurityDesc: "Update your login email (User ID) and password.",
    fullName: "Name",
    userIdEmail: "User ID (Email)",
    currentPassword: "Current Password",
    newPassword: "New Password",
    confirmPassword: "Confirm New Password",
    currentPasswordPlaceholder: "Required to change ID/password",
    newPasswordPlaceholder: "Min 6 characters",
    confirmPasswordPlaceholder: "Re-enter new password",
    saveChanges: "Save Changes",
    saving: "Saving...",
    logout: "Sign Out",

    // Dashboard
    dashboardDesc: "Overview of your products, categories, and sales.",
    refresh: "Refresh",
    newSaleInvoice: "New Sale Invoice",
    todaysSales: "Today's Sales",
    monthlySales: "Monthly Sales",
    totalSales: "Total Sales",
    monthlySalesTitle: "Monthly Sales",
    monthlySalesDesc: "Last 6 months finalized sales (INR)",
    categoryWiseSales: "Category-Wise Sales",
    categoryWiseSalesDesc: "Sales share by category",
    topSellingProducts: "Top-Selling Products",
    topSellingProductsDesc: "Highest sales products",
    recentSales: "Recent Sales",
    recentSalesDesc: "Latest sales entries",
    viewAll: "View all",
    noSalesYet: "No sales recorded yet.",
    noCategorySalesYet: "No finalized category sales yet.",
    finalizeToSeeTop: "Finalize sales to see top-selling products.",

    // Products
    productsTitle: "Products",
    productsDesc: "Manage your product catalog, categories, and pricing.",
    addProduct: "Add Product",
    editProduct: "Edit Product",
    addProductDesc: "Enter product name, category, and pricing.",
    editProductDesc: "Update product name, category, and pricing.",
    productNamePlaceholder: "e.g. Premium Paan Masala Carton",
    purchasePricePlaceholder: "e.g. 50",
    sellPricePlaceholder: "e.g. 60",
    searchProductPlaceholder: "Search product name...",
    allCategories: "All Categories",
    apply: "Apply",
    productName: "Product Name",
    category: "Category",
    purchase: "Purchase",
    sellPrice: "Sell Price",
    mrp: "MRP",
    status: "Status",
    actions: "Actions",
    inStock: "IN-STOCK",
    outOfStock: "OUT-OF-STOCK",
    purchasePriceInr: "Purchase Price (INR) *",
    sellPriceInr: "Sell Price (INR) *",
    mrpInr: "MRP (INR)",
    optional: "Optional",
    selectCategory: "Select Category",
    createProduct: "Create Product",
    updateProduct: "Update Product",
    cancel: "Cancel",
    delete: "Delete",
    deleteProductConfirm: "Are you sure you want to delete this product?",
    noProductsFound: "No products found",
    noProductsDesc: "Add products to start managing sales.",

    // Categories
    categoriesTitle: "Categories & Subcategories",
    categoriesDesc: "Manage your product categories.",
    addCategory: "Add Category",
    editCategory: "Edit Category",
    categoryNamePlaceholder: "e.g. Tobacco Products",
    searchCategoriesPlaceholder: "Search categories...",
    filter: "Filter",
    categoryName: "Category Name",
    createCategory: "Create Category",
    updateCategory: "Update Category",
    deleteCategoryConfirm: "Delete this category? Categories linked to products cannot be deleted.",
    noCategoriesFound: "No categories found",
    noCategoriesDesc: "Add a product category to get started.",

    // Sales
    salesTitle: "Sales & Billing",
    salesDesc: "Manage sales bills, edit drafts, finalize, and print.",
    noSalesTitle: "No sales invoices yet",
    noSalesDesc: "Create a sales invoice to bill and track sales.",
    deleteSaleConfirm: "Delete this draft invoice?",
    date: "Date",
    qty: "Qty",
    rate: "Rate",
    rateInr: "Rate (INR)",
    paymentMethod: "Payment Method",
    total: "Total",
    finalize: "Finalize",
    cash: "Cash",
    upi: "UPI",
    draft: "DRAFT",
    finalized: "FINALIZED",
    cancelled: "CANCELLED",
    newSalesInvoiceTitle: "New Sales Invoice",
    newSalesInvoiceDesc: "Create a sales invoice with product pricing and payment details.",
    editSalesInvoiceTitle: "Edit Sales Invoice",
    editSalesInvoiceDesc: "Update draft invoice items, date, and payment method.",
    saleDetailsTitle: "Sale Details",
    back: "Back",
    edit: "Edit",
    print: "Print",
    printBill: "Print Bill",
    invoiceLineItems: "Invoice Line Items",
    saveDraftInvoice: "Save Draft Invoice",
    updateDraftInvoice: "Update Draft Invoice",
    updating: "Updating...",
  },
  gu: {
    brandName: "હોલસેલ ઈઆરપી",
    brandTagline: "સેલ્સ અને બિલિંગ",
    overview: "ઝાંખી",
    catalog: "કેટલોગ",
    trade: "વેપાર",
    preferences: "પસંદગીઓ",
    dashboard: "ડેશબોર્ડ",
    products: "પ્રોડક્ટ્સ",
    categories: "કેટેગરીઝ",
    sales: "સેલ્સ",
    settings: "સેટિંગ્સ",
    notifications: "સૂચનાઓ",
    viewSales: "સેલ્સ જુઓ",
    notifText: "તાજેતરના ઓર્ડર અને વેચાણ જોવા માટે ડેશબોર્ડ અને સેલ્સ તપાસો.",
    settingsTitle: "સેટિંગ્સ",
    settingsDesc: "થીમ, ભાષા અને તમારું યુઝર આઈડી / પાસવર્ડ બદલો.",
    appearance: "થીમ",
    appearanceDesc: "લાઇટ અને ડાર્ક થીમ પસંદ કરો.",
    lightTheme: "લાઇટ થીમ",
    darkTheme: "ડાર્ક થીમ",
    language: "ભાષા",
    languageDesc: "તમારી પસંદગીની ભાષા પસંદ કરો.",
    english: "English",
    gujarati: "ગુજરાતી (Gujarati)",
    fontSize: "ફોન્ટ સાઇઝ",
    fontSizeDesc: "એપ માટે ટેક્સ્ટનું કદ પસંદ કરો.",
    fontMedium: "મીડિયમ",
    fontLarge: "લાર્જ",
    fontXLarge: "એક્સ્ટ્રા લાર્જ",
    accountSecurity: "યુઝર આઈડી અને પાસવર્ડ",
    accountSecurityDesc: "તમારું લોગિન ઈમેલ (યુઝર આઈડી) અને પાસવર્ડ બદલો.",
    fullName: "નામ",
    userIdEmail: "યુઝર આઈડી (ઈમેલ)",
    currentPassword: "હાલનો પાસવર્ડ",
    newPassword: "નવો પાસવર્ડ",
    confirmPassword: "નવો પાસવર્ડ ફરીથી લખો",
    currentPasswordPlaceholder: "આઈડી/પાસવર્ડ બદલવા માટે જરૂરી",
    newPasswordPlaceholder: "ઓછામાં ઓછા 6 અક્ષરો",
    confirmPasswordPlaceholder: "નવો પાસવર્ડ ફરીથી લખો",
    saveChanges: "ફેરફાર સેવ કરો",
    saving: "સેવ થઈ રહ્યું છે...",
    logout: "લોગ આઉટ",

    // Dashboard
    dashboardDesc: "તમારા પ્રોડક્ટ્સ, કેટેગરીઝ અને સેલ્સની સંપૂર્ણ વિગત.",
    refresh: "રીફ્રેશ",
    newSaleInvoice: "નવું સેલ બિલ",
    todaysSales: "આજનું વેચાણ",
    monthlySales: "માસિક વેચાણ",
    totalSales: "કુલ વેચાણ",
    monthlySalesTitle: "માસિક વેચાણ",
    monthlySalesDesc: "છેલ્લા ૬ મહિનાનું ફાઇનલાઇઝ્ડ વેચાણ (₹)",
    categoryWiseSales: "કેટેગરી મુજબ વેચાણ",
    categoryWiseSalesDesc: "કેટેગરી પ્રમાણે વેચાણનો હિસ્સો",
    topSellingProducts: "સૌથી વધુ વેચાતા પ્રોડક્ટ્સ",
    topSellingProductsDesc: "સૌથી વધુ આવક આપતા પ્રોડક્ટ્સ",
    recentSales: "તાજેતરનું વેચાણ",
    recentSalesDesc: "નવીનતમ સેલ બિલ",
    viewAll: "બધા જુઓ",
    noSalesYet: "હજુ સુધી કોઈ વેચાણ નોંધાયું નથી.",
    noCategorySalesYet: "હજુ સુધી કોઈ ફાઇનલાઇઝ્ડ કેટેગરી વેચાણ નથી.",
    finalizeToSeeTop: "ટોચના પ્રોડક્ટ્સ જોવા માટે સેલ ફાઇનલાઇઝ કરો.",

    // Products
    productsTitle: "પ્રોડક્ટ્સ",
    productsDesc: "તમારા પ્રોડક્ટ્સ, કેટેગરી અને ભાવનું સંચાલન કરો.",
    addProduct: "પ્રોડક્ટ ઉમેરો",
    editProduct: "પ્રોડક્ટ સુધારો",
    addProductDesc: "પ્રોડક્ટનું નામ, કેટેગરી અને ભાવ દાખલ કરો.",
    editProductDesc: "પ્રોડક્ટનું નામ, કેટેગરી અને ભાવ અપડેટ કરો.",
    productNamePlaceholder: "દા.ત. પ્રીમિયમ પાન મસાલા કાર્ટન",
    purchasePricePlaceholder: "દા.ત. ૫૦",
    sellPricePlaceholder: "દા.ત. ૬૦",
    searchProductPlaceholder: "પ્રોડક્ટનું નામ શોધો...",
    allCategories: "બધી કેટેગરી",
    apply: "લાગુ કરો",
    productName: "પ્રોડક્ટનું નામ",
    category: "કેટેગરી",
    purchase: "ખરીદ ભાવ",
    sellPrice: "વેચાણ ભાવ",
    mrp: "એમઆરપી",
    status: "સ્થિતિ",
    actions: "ક્રિયાઓ",
    inStock: "સ્ટોકમાં છે",
    outOfStock: "સ્ટોક નથી",
    purchasePriceInr: "ખરીદ ભાવ (₹) *",
    sellPriceInr: "વેચાણ ભાવ (₹) *",
    mrpInr: "એમઆરપી (₹)",
    optional: "વૈકલ્પિક",
    selectCategory: "કેટેગરી પસંદ કરો",
    createProduct: "પ્રોડક્ટ બનાવો",
    updateProduct: "પ્રોડક્ટ અપડેટ કરો",
    cancel: "રદ કરો",
    delete: "કાઢી નાખો",
    deleteProductConfirm: "શું તમે ખરેખર આ પ્રોડક્ટ કાઢી નાખવા માંગો છો?",
    noProductsFound: "કોઈ પ્રોડક્ટ મળ્યું નથી",
    noProductsDesc: "સેલ્સ શરૂ કરવા માટે પ્રોડક્ટ ઉમેરો.",

    // Categories
    categoriesTitle: "કેટેગરીઝ",
    categoriesDesc: "તમારી પ્રોડક્ટ કેટેગરીઝનું સંચાલન કરો.",
    addCategory: "કેટેગરી ઉમેરો",
    editCategory: "કેટેગરી સુધારો",
    categoryNamePlaceholder: "દા.ત. તમાકુ પ્રોડક્ટ્સ",
    searchCategoriesPlaceholder: "કેટેગરી શોધો...",
    filter: "ફિલ્ટર",
    categoryName: "કેટેગરીનું નામ",
    createCategory: "કેટેગરી બનાવો",
    updateCategory: "કેટેગરી અપડેટ કરો",
    deleteCategoryConfirm: "શું તમે આ કેટેગરી કાઢી નાખવા માંગો છો? પ્રોડક્ટ સાથે જોડાયેલ કેટેગરી કાઢી શકાશે નહીં.",
    noCategoriesFound: "કોઈ કેટેગરી મળી નથી",
    noCategoriesDesc: "શરૂ કરવા માટે પ્રોડક્ટ કેટેગરી ઉમેરો.",

    // Sales
    salesTitle: "સેલ્સ અને બિલિંગ",
    salesDesc: "સેલ બિલ, ડ્રાફ્ટ સુધારો, ફાઇનલાઇઝ અને પ્રિન્ટ કરો.",
    noSalesTitle: "હજુ સુધી કોઈ સેલ બિલ નથી",
    noSalesDesc: "બિલ બનાવવા માટે નવું સેલ બિલ ઉમેરો.",
    deleteSaleConfirm: "શું તમે આ ડ્રાફ્ટ બિલ કાઢી નાખવા માંગો છો?",
    date: "તારીખ",
    qty: "જથ્થો",
    rate: "ભાવ",
    rateInr: "ભાવ (₹)",
    paymentMethod: "ચુકવણીની રીત",
    total: "કુલ રકમ",
    finalize: "ફાઇનલાઇઝ",
    cash: "રોકડ",
    upi: "યુપીઆઈ",
    draft: "ડ્રાફ્ટ",
    finalized: "ફાઇનલાઇઝ્ડ",
    cancelled: "રદ",
    newSalesInvoiceTitle: "નવું સેલ બિલ",
    newSalesInvoiceDesc: "પ્રોડક્ટ, જથ્થો, ભાવ અને ચુકવણીની વિગત દાખલ કરો.",
    editSalesInvoiceTitle: "સેલ બિલ સુધારો",
    editSalesInvoiceDesc: "ડ્રાફ્ટ બિલની વિગતો અપડેટ કરો.",
    saleDetailsTitle: "બિલની વિગત",
    back: "પાછા જાઓ",
    edit: "સુધારો",
    print: "પ્રિન્ટ",
    printBill: "બિલ પ્રિન્ટ કરો",
    invoiceLineItems: "બિલની વસ્તુઓ",
    saveDraftInvoice: "ડ્રાફ્ટ બિલ સેવ કરો",
    updateDraftInvoice: "ડ્રાફ્ટ બિલ અપડેટ કરો",
    updating: "અપડેટ થઈ રહ્યું છે...",
  },
};

const GUJ_DIGITS = ["૦", "૧", "૨", "૩", "૪", "૫", "૬", "૭", "૮", "૯"];

function toGujaratiDigits(value: string): string {
  return value.replace(/[0-9]/g, (d) => GUJ_DIGITS[Number(d)]);
}

interface AppPreferencesContextValue {
  theme: ThemeMode;
  setTheme: (t: ThemeMode) => void;
  language: LanguageCode;
  setLanguage: (l: LanguageCode) => void;
  fontSize: FontSizeMode;
  setFontSize: (f: FontSizeMode) => void;
  t: (key: string) => string;
  localize: (name: string | null | undefined) => string;
  formatMoney: (amount: number | null | undefined) => string;
  formatDate: (date: string | Date) => string;
  formatDigits: (value: string | number) => string;
}

const AppPreferencesContext = createContext<AppPreferencesContextValue>({
  theme: "light",
  setTheme: () => {},
  language: "en",
  setLanguage: () => {},
  fontSize: "medium",
  setFontSize: () => {},
  t: (k) => k,
  localize: (n) => String(n || ""),
  formatMoney: (a) => `₹${Number(a || 0).toFixed(2)}`,
  formatDate: (d) => String(d),
  formatDigits: (v) => String(v),
});

const FONT_SIZE_PX: Record<FontSizeMode, string> = {
  medium: "15px",
  large: "16.5px",
  xlarge: "18px",
};

export function AppPreferencesProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("light");
  const [language, setLanguageState] = useState<LanguageCode>("en");
  const [fontSize, setFontSizeState] = useState<FontSizeMode>("medium");

  useEffect(() => {
    const savedTheme = localStorage.getItem("erp_theme") as ThemeMode | null;
    const savedLang = localStorage.getItem("erp_lang") as LanguageCode | null;
    const savedFont = localStorage.getItem("erp_font_size") as FontSizeMode | null;
    if (savedTheme === "dark" || savedTheme === "light") {
      setThemeState(savedTheme);
      document.documentElement.classList.toggle("dark", savedTheme === "dark");
    }
    if (savedLang === "gu" || savedLang === "en") {
      setLanguageState(savedLang);
      document.documentElement.lang = savedLang;
    }
    if (savedFont === "medium" || savedFont === "large" || savedFont === "xlarge") {
      setFontSizeState(savedFont);
      document.documentElement.style.fontSize = FONT_SIZE_PX[savedFont];
    }
  }, []);

  function setTheme(next: ThemeMode) {
    setThemeState(next);
    localStorage.setItem("erp_theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
  }

  function setLanguage(next: LanguageCode) {
    setLanguageState(next);
    localStorage.setItem("erp_lang", next);
    document.documentElement.lang = next;
  }

  function setFontSize(next: FontSizeMode) {
    setFontSizeState(next);
    localStorage.setItem("erp_font_size", next);
    document.documentElement.style.fontSize = FONT_SIZE_PX[next];
  }

  function t(key: string): string {
    return TRANSLATIONS[language]?.[key] || TRANSLATIONS.en[key] || key;
  }

  function localize(name: string | null | undefined): string {
    return localizeEntityName(name, language);
  }

  function formatDigits(value: string | number): string {
    const str = String(value);
    return language === "gu" ? toGujaratiDigits(str) : str;
  }

  function formatMoney(amount: number | null | undefined): string {
    const num = Number(amount ?? 0);
    const formatted = new Intl.NumberFormat(language === "gu" ? "gu-IN" : "en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number.isFinite(num) ? num : 0);
    return language === "gu" ? toGujaratiDigits(formatted) : formatted;
  }

  function formatDate(date: string | Date): string {
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return "";
    const formatted = new Intl.DateTimeFormat(language === "gu" ? "gu-IN" : "en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(d);
    return language === "gu" ? toGujaratiDigits(formatted) : formatted;
  }

  return (
    <AppPreferencesContext.Provider
      value={{
        theme,
        setTheme,
        language,
        setLanguage,
        fontSize,
        setFontSize,
        t,
        localize,
        formatMoney,
        formatDate,
        formatDigits,
      }}
    >
      {children}
    </AppPreferencesContext.Provider>
  );
}

export function usePreferences() {
  return useContext(AppPreferencesContext);
}
