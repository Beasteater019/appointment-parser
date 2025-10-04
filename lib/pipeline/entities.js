import * as chrono from "chrono-node"
import Fuse from "fuse.js"



// Hinglish → English normalization
const HINGLISH_MAP = {
  // --- Time words ---
  "aaj": "today",
  "aj": "today",
  "kal": "tomorrow",        // context: usually tomorrow, but can mean yesterday
  "kal ka": "yesterday",
  "parso": "day after tomorrow",
  "raat": "night",
  "subah": "morning",
  "dopahar": "afternoon",
  "shaam": "evening",
  "savera": "morning",
  "abhi": "now",
  "turant": "immediately",
  "agli hafte": "next week",
  "agle mahine": "next month",
  "agli bar": "next time",

  // --- Common verbs ---
  "kro": "do",
  "kar": "do",
  "krna": "do",
  "chahiye": "need",
  "book kro": "book",
  "appointment banao": "book appointment",
  "fix kro": "book",

  // --- Appointment spelling variations ---
  "appointment": "appointment",
  "appointement": "appointment",
  "apointment": "appointment",
  "apntmnt": "appointment",
  "apintment": "appointment",
  "appntmnt": "appointment",
  "appoinment": "appointment",

  // --- Doctor general ---
  "doctor": "doctor",
  "dr": "doctor",
  "doc": "doctor",
  "checkup": "checkup",
  "consult": "consult",
  "consultation": "consult",

  // --- Departments ---
  "daant": "dentist",
  "daanto": "dentist",
  "dant": "dentist",
  "dentst": "dentist",
  "dent": "dentist",

  "dil": "cardiology",
  "heart": "cardiology",
  "cardio": "cardiology",

  "twacha": "dermatology",
  "skin": "dermatology",
  "derma": "dermatology",

  "kan": "ent",
  "naak": "ent",
  "gala": "ent",

  "ankh": "eye",
  "aankh": "eye",
  "eyes": "eye",
  "eye": "eye",
  "ophthal": "ophthalmology",

  "haddi": "orthopedics",
  "bones": "orthopedics",
  "fracture": "orthopedics",

  "bachhe ka doctor": "pediatrics",
  "child doctor": "pediatrics",
  "kids doctor": "pediatrics",

  "dimaag": "neurology",
  "brain doctor": "neurology",
  "neuro": "neurology",

  "dimag ka doctor": "psychiatry",
  "mansik": "psychiatry",
  "psych": "psychiatry",

  "mahila doctor": "gynecology",
  "women doctor": "gynecology",
  "gyno": "gynecology",

  "general doctor": "general medicine",
  "family doctor": "general medicine",
  "physician": "general medicine",

  
  "mujhe": "i need",
  "mera": "my",
  "mujko": "i need",
  "please": "please",
  "plz": "please",
  "plese": "please",
  "jarurat": "need",
};


const DEPARTMENTS = [
  // Core
  "General Medicine",
  "Dentistry",
  "Cardiology",
  "Dermatology",
  "ENT",
  "Ophthalmology",
  "Orthopedics",
  "Pediatrics",
  "Neurology",
  "Psychiatry",
  "Gynecology",

  // Extended Specialties
  "Urology",           
  "Nephrology",        
  "Gastroenterology",   
  "Hepatology",        
  "Pulmonology",        
  "Endocrinology",      
  "Oncology",           
  "Rheumatology",      
  "Hematology",        
  "Infectious Diseases",
  "Allergy & Immunology",

  // Surgery & Critical Care
  "General Surgery",
  "Plastic Surgery",
  "Cosmetic Surgery",
  "Neurosurgery",
  "Cardiothoracic Surgery",
  "Vascular Surgery",
  "Emergency Medicine",
  "Critical Care",

  // Women & Child
  "Obstetrics",        
  "Fertility & IVF",  
  "Neonatology",      
  "Adolescent Medicine",

  // Other common outpatient
  "Physiotherapy",
  "Occupational Therapy",
  "Speech Therapy",
  "Nutrition & Dietetics",
  "Psychology & Counselling",
  "Pain Management",
  "Sports Medicine",
  "Geriatrics",        
  "Palliative Care"    
];


// Fuzzy search setup
const fuse = new Fuse(DEPARTMENTS, { threshold: 0.35, includeScore: true })






function normalizeHinglish(text) {
  let normalized = text.toLowerCase()
  for (const [hin, eng] of Object.entries(HINGLISH_MAP)) {
    const re = new RegExp(`\\b${hin}\\b`, "gi")
    normalized = normalized.replace(re, eng)
  }
  return normalized
}



const DEPARTMENT_FALLBACKS = [
  // Dentistry
  { re: /\bdent(ist|istry)?\b|\bdaant\b|\bteeth?\b/i, name: "Dentistry" },

  // Cardiology
  { re: /\bcardio(logy|logist)?\b|\bdil\b|\bheart\b/i, name: "Cardiology" },

  // Dermatology (Skin)
  { re: /\bderma(tology|tologist)?\b|\bskin\b|\bchamdi\b/i, name: "Dermatology" },

  // ENT (Ear, Nose, Throat)
  { re: /\b(ent|ear[ -]?nose[ -]?throat)\b|\bkaan\b|\bnaak\b|\bgala\b/i, name: "ENT" },

  // Ophthalmology (Eye doctor)
  { re: /\bophthal(mology|mologist)?\b|\beye\b|\baankh\b|\bankh\b/i, name: "Ophthalmology" },

  // Orthopedics (Bone doctor)
  { re: /\bortho(pedic|pedics)?\b|\bbone\b|\bhaddi\b|\bhath\b|\bpaaon\b/i, name: "Orthopedics" },

  // Pediatrics (Child doctor)
  { re: /\bpedia(trics|trician)?\b|\bchild\b|\bbaby\b|\bbachch[ae]\b/i, name: "Pediatrics" },

  // Neurology (Brain doctor)
  { re: /\bneuro(logy|logist)?\b|\bbrain\b|\bdimaag\b/i, name: "Neurology" },

  // Psychiatry / Mental Health
  { re: /\bpsy(ch|chiatry|chiatrist)?\b|\bmental\b|\bdimaag ka doctor\b|\bdepression\b/i, name: "Psychiatry" },

  // Gynecology / Women’s health
  { re: /\bgyne(cology|cologist)?\b|\bobstetric(s|ian)?\b|\bwomen'?s health\b|\bpregnan(cy|t)?\b|\bbachcha paida\b/i, name: "Gynecology" },

  // Urology (Urine/Kidney/Prostate)
  { re: /\burol(ogy|ogist)?\b|\burine\b|\bkidney\b|\bbladder\b|\bprostate\b/i, name: "Urology" },

  // Nephrology (Kidney specialist)
  { re: /\bnephro(logy|logist)?\b|\bkidney\b|\brenal\b/i, name: "Nephrology" },

  // Gastroenterology (Stomach/Liver doctor)
  { re: /\bgastro(enterology|enterologist)?\b|\bstomach\b|\bpet\b|\bliver\b|\bgas\b|\bacid\b/i, name: "Gastroenterology" },

  // Hepatology (Liver doctor)
  { re: /\bhepato(logy|logist)?\b|\bliver\b/i, name: "Hepatology" },

  // Pulmonology (Lungs doctor)
  { re: /\bpulmo(nology|nologist)?\b|\blung\b|\bsaans\b|\bbreath\b|\basthma\b|\btb\b/i, name: "Pulmonology" },

  // Endocrinology (Diabetes/Thyroid)
  { re: /\bendo(crinology|crinologist)?\b|\bdiabetes\b|\bsugar\b|\bthyroid\b|\bhormone\b/i, name: "Endocrinology" },

  // Oncology (Cancer)
  { re: /\bonco(logy|logist)?\b|\bcancer\b|\btumou?r\b/i, name: "Oncology" },

  // Rheumatology (Arthritis, Autoimmune)
  { re: /\brheuma(tology|tologist)?\b|\barthritis\b|\bjoint\b/i, name: "Rheumatology" },

  // Hematology (Blood)
  { re: /\bhemato(logy|logist)?\b|\bblood\b|\banemia\b/i, name: "Hematology" },

  // Allergy & Immunology
  { re: /\ballerg(y|ies)?\b|\bimmune\b/i, name: "Allergy & Immunology" },

  // Physiotherapy
  { re: /\bphysio(therapy|therapist)?\b|\brehab\b/i, name: "Physiotherapy" },

  // Nutrition & Dietetics
  { re: /\bnutrition(ist)?\b|\bdiet(ician)?\b|\bweight\b/i, name: "Nutrition & Dietetics" },

  // Psychology / Counselling
  { re: /\bpsych(ology|ologist)?\b|\bcounsel(l?ing)?\b|\btherapy\b/i, name: "Psychology & Counselling" },

  // Geriatrics (Old age)
  { re: /\bgeriatrics?\b|\bold age\b|\bsenior\b/i, name: "Geriatrics" }
];





function computeConfidence(entities, metadata) {
  let score = 0
  const reasons = []

  // Department weight
  if (entities.department) {
    score += 0.5
    if (metadata.departmentSource === "fuzzy") {
      if (metadata.fuzzyScore > 0.25) {
        score -= 0.1
        reasons.push("Weak fuzzy department match")
      } else {
        reasons.push("Strong department match")
      }
    } else {
      reasons.push("Exact department match")
    }
  } else {
    reasons.push("Missing department")
  }

  // Date weight
  if (entities.date_phrase) {
    score += 0.3
    if (metadata.dateAmbiguous) {
      score -= 0.1
      reasons.push("Ambiguous date (multiple possible matches)")
    } else {
      reasons.push("Date identified")
    }
  } else {
    reasons.push("Missing date")
  }

  // Time weight
  if (entities.time_phrase) {
    score += 0.2
    reasons.push("Time identified")
  } else {
    reasons.push("Missing time")
  }

  // Clamp score between 0.2 and 0.95
  score = Math.min(Math.max(score, 0.2), 0.95)

  return { score, reasons }
}








export function extractEntities(rawText) {
  const txt = rawText || ""

  // 1️⃣ Normalize Hinglish to English
  const normTxt = normalizeHinglish(txt)

  // 2️⃣ Run chrono-node on normalized text
  const chronoResults = chrono.parse(normTxt)
  let date_phrase = null, time_phrase = null

  if (chronoResults.length > 0) {
    const result = chronoResults[0]
    if (result.start) {
      const d = result.start.date()
      date_phrase = d.toISOString().split("T")[0]
      const timeStr = d.toTimeString().split(" ")[0]
      if (timeStr !== "00:00:00") time_phrase = timeStr
    }
  }

  // 3️⃣ Department extraction (fuzzy + regex fallback) using normTxt
  let department = null
  let departmentSource = null
  let fuzzyScore = null

  const fuzzy = fuse.search(normTxt)
  if (fuzzy.length > 0 && fuzzy[0].score < 0.35) {
    department = fuzzy[0].item
    departmentSource = "fuzzy"
    fuzzyScore = fuzzy[0].score
  }

  if (!department) {
    for (const d of DEPARTMENT_FALLBACKS) {
      if (d.re.test(normTxt)) {
        department = d.name
        departmentSource = "regex"
        break
      }
    }
  }

  // 4️⃣ Compute confidence (your existing robust weighted method)
  const { score, reasons } = computeConfidence(
    { date_phrase, time_phrase, department },
    {
      departmentSource,
      fuzzyScore,
      dateAmbiguous: chronoResults.length > 1
    }
  )

  return {
    entities: { date_phrase, time_phrase, department },
    entities_confidence: score,
    confidence_reasons: reasons
  }
}






console.log(extractEntities("mera kal appointement book kro dentist ke liye"))
console.log(extractEntities("mujhe cardio ka appointment parso chahiye"))
console.log(extractEntities("bachhe ka doctor kal milna hai"))
console.log(extractEntities("Book me a dentist appointment next Monday at 5 pm"))
console.log(extractEntities("I need to see cardio on 2025-09-26 at 10:30am"))
console.log(extractEntities("Can I visit an eye doctor tomorrow?"))
console.log(extractEntities("Schedule dermatologist appointment at 14:00"))
console.log(extractEntities("Need a dentst apointment soon")) 







// const tests = [
//   // Dentistry
//   "mera kal appointement book kro daant doctor ke liye",
//   "Book dentist appointment tomorrow at 10am",

//   // Cardiology
//   "mujhe dil ka doctor chahiye kal",
//   "Need heart appointment next Monday",

//   // Dermatology
//   "skin doctor aaj 4 baje chahiye",
//   "Schedule dermatologist appointment Friday",

//   // ENT
//   "naak ka doctor kal",
//   "ENT appointment day after tomorrow",

//   // Ophthalmology
//   "ankh ka doctor mujhe parso chahiye",
//   "Book eye specialist appointment at 3pm",

//   // Orthopedics
//   "haddi ka doctor kal milna hai",
//   "Orthopedics appointment next week",

//   // Pediatrics
//   "bachhe ka doctor kal subah 11 baje",
//   "Need pediatrician appointment Monday",

//   // Neurology
//   "dimaag ka doctor kal",
//   "Neurologist appointment on October 10th",

//   // Psychiatry
//   "mujhe depression ke liye doctor chahiye",
//   "Book psychiatry appointment for tomorrow",

//   // Gynecology
//   "ladies doctor appointment kal",
//   "Need gynecologist visit next Friday",

//   // Urology
//   "urine ka doctor parso",
//   "Urologist appointment at 6pm",

//   // Nephrology
//   "kidney doctor kal",
//   "Nephrologist consultation tomorrow",

//   // Gastroenterology
//   "pait ka doctor chahiye",
//   "Book gastroenterologist on 15th Oct",

//   // Hepatology
//   "liver specialist chahiye",
//   "Need hepatologist appointment",

//   // Pulmonology
//   "saans ka doctor kal",
//   "Pulmonologist for asthma next week",

//   // Endocrinology
//   "sugar doctor kal ka appointment",
//   "Book endocrinologist for thyroid next Monday",

//   // Oncology
//   "cancer doctor appointment",
//   "Oncologist tomorrow",

//   // Rheumatology
//   "arthritis doctor ka appointment",
//   "Need rheumatology visit soon",

//   // Hematology
//   "blood doctor appointment chahiye",
//   "Hematologist consultation Tuesday",

//   // Allergy & Immunology
//   "allergy doctor kal",
//   "Book immunologist appointment Friday",

//   // Physiotherapy
//   "physiotherapy appointment kal",
//   "Need physio tomorrow at 5pm",

//   // Nutrition
//   "dietician chahiye",
//   "Book nutritionist visit next week",

//   // Psychology
//   "therapy appointment kal",
//   "Psychologist visit on Saturday",

//   // Geriatrics
//   "old age doctor kal",
//   "Need geriatric specialist tomorrow"
// ]



