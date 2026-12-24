export const urduMonths = {
  January: "جنوری",
  February: "فروری",
  March: "مارچ",
  April: "اپریل",
  May: "مئی",
  June: "جون",
  July: "جولائی",
  August: "اگست",
  September: "ستمبر",
  October: "اکتوبر",
  November: "نومبر",
  December: "دسمبر",
};

export const urduDays = {
  Sunday: "اتوار",
  Monday: "پیر",
  Tuesday: "منگل",
  Wednesday: "بدھ",
  Thursday: "جمعرات",
  Friday: "جمعہ",
  Saturday: "سنیچر",
};

export const hijriMonthsUrdu = {
  default: {
    muharram: "محرم",
    safar: "صفر",
    "rabi i": "ربیع الاول",
    "rabi al-awwal": "ربیع الاول",
    "rabi al-awal": "ربیع الاول",
    "rabi ii": "ربیع الثانی",
    "rabi al-thani": "ربیع الثانی",
    "rabi al-akhir": "ربیع الثانی",
    "jumada i": "جمادی الاول",
    "jumada al-ula": "جمادی الاول",
    "jumada ii": "جمادی الثانی",
    "jumada al-thani": "جمادی الثانی",
    "jumada al-akhirah": "جمادی الثانی",
    rajab: "رجب",
    shaban: "شعبان",
    ramadan: "رمضان",
    shawwal: "شوال",
    "dhu al-qadah": "ذو القعدہ",
    "dhu al-qidah": "ذو القعدہ",
    "dhul qadah": "ذو القعدہ",
    "dhul qidah": "ذو القعدہ",
    "dhu al-hijjah": "ذو الحجہ",
    "dhul hijjah": "ذو الحجہ",
  },
};

export const normalizeDateString = (s) => {
  return s
    .normalize("NFD")
    .replace(/[^a-zA-Z -]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
};

export const formatHijriDateUrdu = (hijriStr) => {
  if (!hijriStr) return "";

  const clean = hijriStr.replace(/\bAH\b/gi, "").trim();
  const parts = clean.split(/\s+/);
  if (parts.length < 3) {
    return clean;
  }

  const day = parts[0];
  const year = parts[parts.length - 1];
  const month = parts.slice(1, -1).join(" ");

  const normalizedMonth = normalizeDateString(month);
  const urduMonth = hijriMonthsUrdu.default[normalizedMonth] || month;
  return `${day} ${urduMonth} ${year}`;
};
