// FactoryFlow Tamil / English Localization Dictionary
// Tailored for South Indian Food Manufacturing shop-floor operations

export interface TranslationDictionary {
  [key: string]: {
    en: string;
    ta: string;
  };
}

export const TRANSLATIONS: TranslationDictionary = {
  // Brand & Nav
  appName: { en: 'FactoryFlow', ta: 'பேக்டரிஃப்ளோ' },
  appTagline: { en: 'Order-to-Audit Management System', ta: 'ஆர்டர் முதல் தணிக்கை வரை மேலாண்மை அமைப்பு' },
  dashboard: { en: 'Dashboard', ta: 'முதன்மை பலகை' },
  salesOrders: { en: 'Sales Orders', ta: 'விற்பனை ஆர்டர்கள்' },
  production: { en: 'Production & BOM', ta: 'உற்பத்தி மற்றும் மூலப்பொருள் பட்டியல்' },
  inventory: { en: 'Inventory & Stock Ledger', ta: 'சரக்கு இருப்பு & பதிவேடு' },
  invoices: { en: 'GST Invoices', ta: 'ஜிஎஸ்டி விலைப்பட்டியல்' },
  reports: { en: 'Audit & Tax Reports', ta: 'தணிக்கை மற்றும் வரி அறிக்கைகள்' },
  benchmark: { en: 'Benchmark Matrix', ta: 'ஒப்பீட்டு சோதனை அணி' },

  // Roles
  salesman: { en: 'Salesman', ta: 'விற்பனையாளர்' },
  admin: { en: 'Factory Admin', ta: 'தொழிற்சாலை நிர்வாகி' },
  productionManager: { en: 'Production Manager', ta: 'உற்பத்தி மேலாளர்' },
  auditor: { en: 'Auditor', ta: 'கணக்கு தணிக்கையாளர்' },
  owner: { en: 'Owner / MD', ta: 'உரிமையாளர்' },

  // Manufacturing Materials
  flour: { en: 'Rice & Urad Flour Mix', ta: 'அரிசி மற்றும் உளுந்து மாவு' },
  oil: { en: 'Refined Frying Oil', ta: 'சமையல் எண்ணெய்' },
  spices: { en: 'Special Spice Blend', ta: 'மசாலா கலவை' },
  pouches: { en: 'Printed Pouches (200g)', ta: 'அச்சிடப்பட்ட பைகள் (200கி)' },
  cartons: { en: 'Master Cartons', ta: 'அட்டைப்பெட்டிகள் (20 பொட்டலங்கள்)' },
  murukku: { en: 'Murukku (200g Packet)', ta: 'முறுக்கு (200கி பொட்டலம்)' },

  // Production terms
  batchRun: { en: 'Batch Run', ta: 'தொகுதி உற்பத்தி' },
  expectedYield: { en: 'Expected Yield', ta: 'எதிர்பார்க்கப்படும் விளைச்சல்' },
  actualOutput: { en: 'Actual Good Output', ta: 'உண்மையான நல்ல உற்பத்தி' },
  damagedPouches: { en: 'Damaged Pouches', ta: 'சேதமடைந்த பைகள்' },
  cartonsUsed: { en: 'Cartons Used', ta: 'பயன்படுத்தப்பட்ட பெட்டிகள்' },
  labourCost: { en: 'Direct Labour Cost', ta: 'நேரடி கூலி செலவு' },
  powerGasCost: { en: 'Gas & Power Overheads', ta: 'எரிவாயு & மின்சார செலவு' },
  costPerPacket: { en: 'Cost Per Packet', ta: 'ஒரு பொட்டலத்தின் அடக்க விலை' },
  grossMargin: { en: 'Gross Margin', ta: 'மொத்த லாப வரம்பு' },
  yieldVariance: { en: 'Yield Variance', ta: 'விளைச்சல் மாறுபாடு' },
  consumptionVariance: { en: 'Consumption Variance', ta: 'நுகர்வு மாறுபாடு' },

  // Order & Financial
  placeOrder: { en: 'Place Order', ta: 'ஆர்டர் பதிவு செய்க' },
  approve: { en: 'Approve', ta: 'ஒப்புதல் அளி' },
  reject: { en: 'Reject', ta: 'நிராகரி' },
  raiseInvoice: { en: 'Raise Invoice', ta: 'விலைப்பட்டியல் உருவாக்குக' },
  dispatch: { en: 'Dispatch', ta: 'சரக்கு அனுப்புக' },
  recordPayment: { en: 'Record Payment', ta: 'பணம் வரவு வைக்க' },
  creditNote: { en: 'Credit Note', ta: 'வரவுக் குறிப்பு' },
  cancelInvoice: { en: 'Cancel with Credit Note', ta: 'வரவுக் குறிப்புடன் ரத்து செய்' },
  shareWhatsApp: { en: 'Share via WhatsApp', ta: 'வாட்ஸ்அப் மூலம் பகிர்' },
  downloadPDF: { en: 'Download Tax Invoice PDF', ta: 'ஜிஎஸ்டி ரசீது PDF பதிவிறக்கு' },
  outstandingBalance: { en: 'Outstanding Balance', ta: 'நிலுவை தொகை' },
  creditLimit: { en: 'Credit Limit', ta: 'கடன் வரம்பு' },
  openingStock: { en: 'Opening Stock', ta: 'தொடக்க இருப்பு' },
  closingStock: { en: 'Closing Stock', ta: 'இறுதி இருப்பு' },
};

export const t = (key: keyof typeof TRANSLATIONS, lang: 'en' | 'ta' = 'en'): string => {
  if (TRANSLATIONS[key] && TRANSLATIONS[key][lang]) {
    return TRANSLATIONS[key][lang];
  }
  return String(key);
};
