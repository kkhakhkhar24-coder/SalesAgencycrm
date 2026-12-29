const GUJARATI_NAME_MAP: Record<string, string> = {
  // Categories
  "tobeco": "તમાકુ",
  "paan masala": "પાન મસાલા",
  "bidi": "બીડી",
  "supari & mouth freshener": "સોપારી અને મુખવાસ",
  "general fmcg": "જનરલ એફએમસીજી",
  "chocolates": "ચોકલેટ્સ",

  // Products
  "bagban 0.65 gm": "બાગબાન 0.65 ગ્રામ",
  "miraj tobacco pouch (10g)": "મિરાજ તમાકુ પાઉચ (10 ગ્રામ)",
  "baba 120 zarda tin (50g)": "બાબા 120 જરદા ટીન (50 ગ્રામ)",
  "gopal zarda 100g box": "ગોપાલ જરદા 100 ગ્રામ બોક્સ",
  "ratna chhap zafrani patti": "રત્ના છાપ ઝાફરાની પત્તી",
  "tulsi royal mix tin (60g)": "તુલસી રોયલ મિક્સ ટીન (60 ગ્રામ)",
  "hathi chhap tobacco packet": "હાથી છાપ તમાકુ પેકેટ",
  "chaini khaini pouch (pack of 20)": "ચૈની ખૈની પાઉચ (20નું પેક)",
  "kuber khaini carton (30 pcs)": "કુબેર ખૈની કાર્ટન (30 નંગ)",
  "moolchand zarda super": "મૂળચંદ જરદા સુપર",
  "shankar chhap tobacco bundle": "શંકર છાપ તમાકુ બંડલ",
  "rajnigandha paan masala (100g)": "રજનીગંધા પાન મસાલા (100 ગ્રામ)",
  "vimal elaichi pouch pack (30 pcs)": "વિમલ એલચી પાઉચ પેક (30 નંગ)",
  "kamla pasand box (40 pcs)": "કમલા પસંદ બોક્સ (40 નંગ)",
  "shikhar paan masala pack": "શિખર પાન મસાલા પેક",
  "pan bahar crystal tin": "પાન બહાર ક્રિસ્ટલ ટીન",
  "dilbagh paan masala pouch": "દિલબાગ પાન મસાલા પાઉચ",
  "rmd manikchand box (25 pcs)": "આરએમડી માણિકચંદ બોક્સ (25 નંગ)",
  "tansen blues paan masala": "તાનસેન બ્લુઝ પાન મસાલા",
  "signature silver paan masala": "સિગ્નેચર સિલ્વર પાન મસાલા",
  "rajshree paan masala carton": "રાજશ્રી પાન મસાલા કાર્ટન",
  "pataka bidi bundle (20 packs)": "પટાકા બીડી બંડલ (20 પેક)",
  "502 pataka special bidi": "502 પટાકા સ્પેશિયલ બીડી",
  "ganesh chhap bidi bundle": "ગણેશ છાપ બીડી બંડલ",
  "sambhaji bidi pack (25 pcs)": "સંભાજી બીડી પેક (25 નંગ)",
  "desai brothers bidi bundle": "દેસાઈ બ્રધર્સ બીડી બંડલ",
  "chhatri chhap bidi carton": "છત્રી છાપ બીડી કાર્ટન",
  "telephone bidi special bundle": "ટેલિફોન બીડી સ્પેશિયલ બંડલ",
  "kisan bidi pack (20 bundles)": "કિસાન બીડી પેક (20 બંડલ)",
  "sher chhap bidi bundle": "શેર છાપ બીડી બંડલ",
  "nirmal bidi deluxe pack": "નિર્મલ બીડી ડિલક્સ પેક",
  "pass pass mouth freshener box": "પાસ પાસ મુખવાસ બોક્સ",
  "baba elaichi silver pouch": "બાબા એલચી સિલ્વર પાઉચ",
  "chutki mouth freshener (50 pcs)": "ચુટકી મુખવાસ (50 નંગ)",
  "meethi supari jar (500g)": "મીઠી સોપારી જાર (500 ગ્રામ)",
  "roasted jeera mukhwas pack": "રોસ્ટેડ જીરા મુખવાસ પેક",
  "kesarelaichi supari pouch": "કેસર એલચી સોપારી પાઉચ",
  "nizamuddin chikni supari": "નિઝામુદ્દીન ચીકણી સોપારી",
  "center fresh mint jar (100 pcs)": "સેન્ટર ફ્રેશ મિન્ટ જાર (100 નંગ)",
  "happydent white bottle (40 pcs)": "હેપીડેન્ટ વ્હાઇટ બોટલ (40 નંગ)",
  "pulse kachcha aam jar (100 pcs)": "પલ્સ કાચા આમ જાર (100 નંગ)",
  "ship matchbox carton (600 pcs)": "શિપ માચિસ કાર્ટન (600 નંગ)",
  "home lites matchbox box (100 pcs)": "હોમ લાઇટ્સ માચિસ બોક્સ (100 નંગ)",
  "cricket pocket lighter tray (50 pcs)": "ક્રિકેટ પોકેટ લાઇટર ટ્રે (50 નંગ)",
  "tokai gas lighter pack (25 pcs)": "ટોકાઈ ગેસ લાઇટર પેક (25 નંગ)",
  "parle-g gold biscuit carton": "પાર્લે-જી ગોલ્ડ બિસ્કિટ કાર્ટન",
  "balaji wafers masala hanger": "બાલાજી વેફર્સ મસાલા હેંગર",
  "wagh bakri tea 250g pack": "વાઘ બકરી ચા 250 ગ્રામ પેક",
  "nescafe classic sachet box (50 pcs)": "નેસ્કેફે ક્લાસિક પાઉચ બોક્સ (50 નંગ)",
  "eveready aa battery pack (20 pcs)": "એવરેડી AA બેટરી પેક (20 નંગ)",
  "paper cup pack (100 pcs)": "પેપર કપ પેક (100 નંગ)",
};

const GUJ_DIGITS = ["૦", "૧", "૨", "૩", "૪", "૫", "૬", "૭", "૮", "૯"];

export function localizeEntityName(name: string | null | undefined, language: "en" | "gu"): string {
  const raw = String(name || "").trim();
  if (!raw) return "";
  if (language !== "gu") return raw;
  const translated = GUJARATI_NAME_MAP[raw.toLowerCase()] || raw;
  return translated.replace(/[0-9]/g, (d) => GUJ_DIGITS[Number(d)]);
}
