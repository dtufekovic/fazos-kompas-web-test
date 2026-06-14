import {
  AddressBook,
  Briefcase,
  Buildings,
  CalendarCheck,
  ChartLineUp,
  ChatCircleDots,
  ClipboardText,
  Compass,
  FileText,
  GraduationCap,
  IdentificationCard,
  LockKey,
  Robot,
  ShieldCheck,
  Sparkle,
  Student,
  UsersThree,
  VideoCamera
} from "@phosphor-icons/react";

export type Role =
  | "student"
  | "poslodavac"
  | "mentor"
  | "alumni"
  | "administrator"
  | "savjetnik";

export type ModuleKey =
  | "nadzorna"
  | "profil"
  | "cv"
  | "praksa"
  | "ai"
  | "video"
  | "passport"
  | "breakpoint"
  | "poruke"
  | "community"
  | "gdpr"
  | "talenti"
  | "pipeline"
  | "oglasi"
  | "analitika"
  | "dnevnici"
  | "mentorstvo"
  | "poslovi"
  | "prijave"
  | "poslodavci"
  | "tvrtka"
  | "upravljanje"
  | "intervencije";

export type DemoAccount = {
  role: Role;
  title: string;
  description: string;
  email: string;
  password: string;
  name: string;
  meta: string;
  image?: string;
  icon: typeof Student;
  modules: ModuleKey[];
};

export const accounts: Record<Role, DemoAccount> = {
  student: {
    role: "student",
    title: "Student",
    description: "Izgradi profil, pronađi praksu i pripremi se za prvi posao.",
    email: "student@fazos.hr",
    password: "demo123",
    name: "Ivan Horvat",
    meta: "Agroekonomika · 3. godina",
    image: "/assets/ivan-horvat.png",
    icon: Student,
    modules: [
      "nadzorna",
      "profil",
      "cv",
      "poslovi",
      "prijave",
      "poslodavci",
      "praksa",
      "ai",
      "video",
      "passport",
      "breakpoint",
      "poruke",
      "community",
      "gdpr"
    ]
  },
  poslodavac: {
    role: "poslodavac",
    title: "Poslodavac",
    description: "Pronađi talente, upravljaj oglasima i vodi kandidatov put.",
    email: "poslodavac@zito.hr",
    password: "demo123",
    name: "Žito d.o.o.",
    meta: "Partner poslodavac",
    icon: Buildings,
    modules: [
      "nadzorna",
      "talenti",
      "pipeline",
      "oglasi",
      "video",
      "poruke",
      "tvrtka",
      "analitika",
      "gdpr"
    ]
  },
  mentor: {
    role: "mentor",
    title: "Mentor",
    description: "Prati stručnu praksu, odobravaj zapise i usmjeravaj studente.",
    email: "mentor@fazos.hr",
    password: "demo123",
    name: "prof. dr. sc. Marko Kovač",
    meta: "Mentor stručne prakse",
    image: "/assets/marko-kovac.png",
    icon: GraduationCap,
    modules: ["nadzorna", "dnevnici", "mentorstvo", "poruke", "gdpr"]
  },
  alumni: {
    role: "alumni",
    title: "Alumni",
    description: "Razvijaj karijeru, traži posao i podrži nove generacije.",
    email: "alumni@fazos.hr",
    password: "demo123",
    name: "Ana Babić",
    meta: "Podravka Agri · otvorena za prilike",
    image: "/assets/ana-babic.png",
    icon: UsersThree,
    modules: [
      "nadzorna",
      "profil",
      "cv",
      "poslovi",
      "prijave",
      "poslodavci",
      "ai",
      "passport",
      "mentorstvo",
      "community",
      "poruke",
      "gdpr"
    ]
  },
  administrator: {
    role: "administrator",
    title: "Administrator",
    description: "Upravljaj sustavom, privolama i analitikom fakulteta.",
    email: "admin@fazos.hr",
    password: "demo123",
    name: "FAZOS administracija",
    meta: "Administrator sustava",
    icon: ShieldCheck,
    modules: ["nadzorna", "upravljanje", "analitika", "oglasi", "breakpoint", "community", "gdpr", "poruke"]
  },
  savjetnik: {
    role: "savjetnik",
    title: "Karijerni savjetnik",
    description: "Prepoznaj studente kojima treba podrška i predloži intervencije.",
    email: "savjetnik@fazos.hr",
    password: "demo123",
    name: "Marija Jurić",
    meta: "Centar za razvoj karijera",
    icon: Compass,
    modules: ["nadzorna", "intervencije", "poruke", "analitika", "gdpr"]
  }
};

export const moduleMeta: Record<
  ModuleKey,
  { label: string; icon: typeof Student }
> = {
  nadzorna: { label: "Nadzorna ploča", icon: Compass },
  profil: { label: "Moj profil", icon: IdentificationCard },
  cv: { label: "Moj CV", icon: FileText },
  praksa: { label: "Prakse i dnevnik", icon: ClipboardText },
  ai: { label: "AI Interview Room", icon: Robot },
  video: { label: "Video razgovor", icon: VideoCamera },
  passport: { label: "Career Passport", icon: AddressBook },
  breakpoint: { label: "Speed Dating", icon: CalendarCheck },
  poruke: { label: "Poruke", icon: ChatCircleDots },
  community: { label: "Alumni Connect", icon: UsersThree },
  gdpr: { label: "Privatnost i GDPR", icon: LockKey },
  talenti: { label: "FAZOS Talent Radar", icon: Sparkle },
  pipeline: { label: "Talent Pipeline", icon: Briefcase },
  oglasi: { label: "Oglasi", icon: Buildings },
  analitika: { label: "Analitika", icon: ChartLineUp },
  dnevnici: { label: "Dnevnici studenata", icon: ClipboardText },
  mentorstvo: { label: "Prakse i mentorstva", icon: GraduationCap },
  poslovi: { label: "Preporučeni poslovi", icon: Briefcase },
  prijave: { label: "Moje prijave", icon: ClipboardText },
  poslodavci: { label: "Poslodavci", icon: Buildings },
  tvrtka: { label: "Profil tvrtke", icon: IdentificationCard },
  upravljanje: { label: "Upravljanje sustavom", icon: ShieldCheck },
  intervencije: { label: "Intervencije", icon: GraduationCap }
};

export const employers = [
  { name: "Žito", domain: "zito.hr", color: "#134f2c" },
  { name: "Podravka Agri", domain: "podravka.hr", color: "#e1262f" },
  { name: "VUPIK", domain: "vupik.hr", color: "#006d46" },
  { name: "Belje", domain: "belje.hr", color: "#157043" },
  { name: "Agro Invest", domain: "agro-invest.hr", color: "#87b72d" }
];

const coreCandidates = [
  {
    id: "ivan",
    name: "Ivan Horvat",
    userType: "Student",
    study: "Agroekonomika · 3. godina",
    studyProgram: "Agroekonomika",
    studyYear: "3. godina",
    interests: ["Agroanalitika", "Održiva proizvodnja", "Tržište hrane"],
    residence: "Osijek",
    county: "Osječko-baranjska",
    score: 82,
    match: 91,
    image: "/assets/ivan-horvat.png",
    skills: ["Analitika tržišta", "Excel", "Održiva poljoprivreda"],
    internship: "Žito · 120 sati",
    privacy: "Profil vidljiv partnerima",
    hasOpg: true,
    farmTypes: ["Ratarstvo", "Perad"],
    hectares: 18,
    livestock: "Perad · 1.200 komada",
    experienceYears: 2,
    availability: "Od 01.07.2026.",
    drivingLicense: "B kategorija",
    cvItems: ["Power BI projekt", "Stručna praksa u Žitu", "Certifikat digitalne poljoprivrede"],
    journalSummary: "15 dana prakse · 120 sati · ocjena mentora 4,8",
    consent: { profile: true, cv: true, journal: true }
  },
  {
    id: "lea",
    name: "Lea Marić",
    userType: "Student",
    study: "Biljna proizvodnja · 2. godina",
    studyProgram: "Biljna proizvodnja",
    studyYear: "2. godina",
    interests: ["Zaštita bilja", "GIS", "Laboratorijska istraživanja"],
    residence: "Vinkovci",
    county: "Vukovarsko-srijemska",
    score: 76,
    match: 88,
    image: "/assets/ana-babic.png",
    skills: ["Laboratorijski rad", "GIS", "Zaštita bilja"],
    internship: "Belje · 80 sati",
    privacy: "Profil vidljiv partnerima",
    hasOpg: false,
    farmTypes: ["Povrćarstvo"],
    hectares: 0,
    livestock: "Nema stočarske proizvodnje",
    experienceYears: 1,
    availability: "Odmah za praksu",
    drivingLicense: "B kategorija",
    cvItems: ["GIS karta pokusnog polja", "Laboratorijska praksa", "Engleski C1"],
    journalSummary: "10 dana prakse · 80 sati · ocjena mentora 4,6",
    consent: { profile: true, cv: false, journal: false }
  },
  {
    id: "toni",
    name: "Toni Jelić",
    userType: "Alumni",
    study: "Mehanizacija · diplomski studij",
    studyProgram: "Mehanizacija",
    studyYear: "Alumni 2022.",
    interests: ["Dronovi", "Automatizacija", "Precizna poljoprivreda"],
    residence: "Đakovo",
    county: "Osječko-baranjska",
    score: 71,
    match: 84,
    image: "/assets/marko-kovac.png",
    skills: ["Dronovi", "IoT", "Precizna poljoprivreda"],
    internship: "VUPIK · 100 sati",
    privacy: "Profil vidljiv za poslove",
    hasOpg: true,
    farmTypes: ["Svinjogojstvo", "Ratarstvo"],
    hectares: 42,
    livestock: "Svinje · 260 grla",
    experienceYears: 4,
    availability: "Otkazni rok 30 dana",
    drivingLicense: "B, C i T kategorija",
    cvItems: ["Upravljanje farmom", "Dron pilot A1/A3", "IoT nadzor mehanizacije"],
    journalSummary: "Završena praksa · 100 sati · ocjena mentora 4,4",
    consent: { profile: true, cv: true, journal: false }
  },
  {
    id: "petra",
    name: "Petra Šarić",
    userType: "Alumni",
    study: "Zootehnika · mag. ing. agr.",
    studyProgram: "Zootehnika",
    studyYear: "Alumni 2020.",
    interests: ["Dobrobit životinja", "Upravljanje farmom", "Svinjogojstvo"],
    residence: "Našice",
    county: "Osječko-baranjska",
    score: 88,
    match: 94,
    image: "/assets/ana-babic.png",
    skills: ["Svinjogojstvo", "Dobrobit životinja", "Vođenje proizvodnje"],
    internship: "Osatina grupa · 160 sati",
    privacy: "Otvorena za nove prilike",
    hasOpg: true,
    farmTypes: ["Svinjogojstvo"],
    hectares: 12,
    livestock: "Svinje · 85 grla",
    experienceYears: 5,
    availability: "Od 15.07.2026.",
    drivingLicense: "B kategorija",
    cvItems: ["Voditeljica turnusa", "HACCP certifikat", "Pet godina iskustva"],
    journalSummary: "Završena praksa · 160 sati · ocjena mentora 4,9",
    consent: { profile: true, cv: false, journal: false }
  },
  {
    id: "luka",
    name: "Luka Matić",
    userType: "Student",
    study: "Animalne znanosti · 3. godina",
    studyProgram: "Animalne znanosti",
    studyYear: "3. godina",
    interests: ["Peradarstvo", "Hranidba životinja", "Kontrola kvalitete"],
    residence: "Županja",
    county: "Vukovarsko-srijemska",
    score: 69,
    match: 87,
    image: "/assets/ivan-horvat.png",
    skills: ["Peradarstvo", "Hranidba životinja", "Kontrola kvalitete"],
    internship: "OPG demo partner · 96 sati",
    privacy: "Profil vidljiv partnerima",
    hasOpg: false,
    farmTypes: ["Perad"],
    hectares: 0,
    livestock: "Praktično iskustvo s peradi",
    experienceYears: 1,
    availability: "Studentski rad odmah",
    drivingLicense: "B kategorija",
    cvItems: ["Projekt hranidbe peradi", "Rad na obiteljskom gospodarstvu", "Excel"],
    journalSummary: "12 dana prakse · 96 sati · čeka završnu ocjenu",
    consent: { profile: true, cv: true, journal: true }
  },
  {
    id: "mia",
    name: "Mia Horvat",
    userType: "Alumni",
    study: "Agroekonomika · mag. ing. agr.",
    studyProgram: "Agroekonomika",
    studyYear: "Alumni 2019.",
    interests: ["EU projekti", "Prodaja", "Razvoj dobavljača"],
    residence: "Zagreb",
    county: "Grad Zagreb",
    score: 91,
    match: 90,
    image: "/assets/ana-babic.png",
    skills: ["Prodaja", "EU projekti", "Upravljanje dobavljačima"],
    internship: "Podravka Agri · 120 sati",
    privacy: "Otvorena za nove prilike",
    hasOpg: false,
    farmTypes: [],
    hectares: 0,
    livestock: "Nema vlastitu proizvodnju",
    experienceYears: 6,
    availability: "Otkazni rok 60 dana",
    drivingLicense: "B kategorija",
    cvItems: ["EU projekt 1,2 mil. EUR", "Razvoj mreže dobavljača", "Njemački B2"],
    journalSummary: "Arhivirana studentska praksa · ocjena 5,0",
    consent: { profile: true, cv: true, journal: false }
  }
];

const additionalStudentNames = [
  "Marko Novak",
  "Ema Kovač",
  "Filip Radić",
  "Sara Jurić",
  "David Babić",
  "Lucija Perić",
  "Josip Barišić",
  "Nika Grgić",
  "Karlo Božić",
  "Marta Vuković",
  "Ante Šimić",
  "Dora Matić",
  "Lovro Horvat",
  "Iva Rukavina",
  "Marin Knez",
  "Tea Pavlović",
  "Nikola Mandić"
];

const additionalAlumniNames = [
  "Marina Kovačević",
  "Tomislav Radić",
  "Ivana Jurić",
  "Dario Babić",
  "Katarina Perić",
  "Stjepan Barišić",
  "Helena Grgić",
  "Bruno Božić",
  "Monika Vuković",
  "Petar Šimić",
  "Andrea Matić",
  "Fran Horvat",
  "Maja Rukavina",
  "Goran Knez",
  "Kristina Pavlović",
  "Robert Mandić",
  "Sanja Lončar"
];

const candidatePrograms = [
  "Agroekonomika",
  "Biljna proizvodnja",
  "Animalne znanosti",
  "Mehanizacija",
  "Zootehnika"
];

const candidateLocations = [
  ["Osijek", "Osječko-baranjska"],
  ["Vinkovci", "Vukovarsko-srijemska"],
  ["Đakovo", "Osječko-baranjska"],
  ["Našice", "Osječko-baranjska"],
  ["Slavonski Brod", "Brodsko-posavska"],
  ["Požega", "Požeško-slavonska"],
  ["Zagreb", "Grad Zagreb"]
] as const;

const candidateImages = [
  "/assets/ivan-horvat.png",
  "/assets/ana-babic.png",
  "/assets/marko-kovac.png",
  "/assets/hr-predstavnica.png"
];

function createCandidate(name: string, index: number, userType: "Student" | "Alumni") {
  const program = candidatePrograms[index % candidatePrograms.length];
  const [residence, county] = candidateLocations[index % candidateLocations.length];
  const hasOpg = index % 3 !== 1;
  const raisesPigs = index % 5 === 0;
  const raisesPoultry = index % 4 === 0;
  const farmTypes = [
    ...(raisesPigs ? ["Svinjogojstvo"] : []),
    ...(raisesPoultry ? ["Perad"] : []),
    ...(hasOpg && !raisesPigs && !raisesPoultry ? [index % 2 === 0 ? "Ratarstvo" : "Povrćarstvo"] : [])
  ];
  const studyYear = userType === "Student" ? `${(index % 3) + 1}. godina` : `Alumni ${2017 + (index % 8)}.`;
  const skillsByProgram: Record<string, string[]> = {
    Agroekonomika: ["Excel", "Financijska analiza", "Agrotržište"],
    "Biljna proizvodnja": ["GIS", "Zaštita bilja", "Održiva proizvodnja"],
    "Animalne znanosti": ["Hranidba životinja", "Kontrola kvalitete", "Dobrobit životinja"],
    Mehanizacija: ["Dronovi", "IoT", "Precizna poljoprivreda"],
    Zootehnika: ["Upravljanje farmom", "HACCP", "Stočna proizvodnja"]
  };
  const skills = skillsByProgram[program];

  return {
    id: `${userType === "Student" ? "student" : "alumni"}-${index + 1}`,
    name,
    userType,
    study: userType === "Student" ? `${program} · ${studyYear}` : `${program} · mag. ing. agr.`,
    studyProgram: program,
    studyYear,
    interests: [skills[0], skills[2], index % 2 === 0 ? "Digitalna poljoprivreda" : "Razvoj agribiznisa"],
    residence,
    county,
    score: 66 + ((index * 7) % 31),
    match: 72 + ((index * 5) % 26),
    image: candidateImages[index % candidateImages.length],
    skills,
    internship: `${["Žito", "Belje", "VUPIK", "Podravka Agri", "Osatina grupa"][index % 5]} · ${80 + (index % 6) * 16} sati`,
    privacy: userType === "Student" ? "Profil vidljiv partnerima" : "Otvoren/a za nove prilike",
    hasOpg,
    farmTypes,
    hectares: hasOpg ? 6 + index * 2 : 0,
    livestock: raisesPigs
      ? `Svinje · ${40 + index * 12} grla`
      : raisesPoultry
        ? `Perad · ${500 + index * 150} komada`
        : hasOpg
          ? "Biljna proizvodnja bez stoke"
          : "Nema vlastitu proizvodnju",
    experienceYears: userType === "Student" ? index % 3 : 2 + (index % 7),
    availability: userType === "Student" ? "Dostupan/na za praksu i studentski rad" : "Otvoren/a za razgovor",
    drivingLicense: index % 4 === 0 ? "B i T kategorija" : "B kategorija",
    cvItems: [
      `${program} projekt`,
      `${skills[0]} praktično iskustvo`,
      userType === "Student" ? "Aktivna stručna praksa" : `${2 + (index % 7)} godina radnog iskustva`
    ],
    journalSummary: userType === "Student"
      ? `${10 + (index % 8)} dana prakse · ${80 + (index % 6) * 16} sati · mentorska ocjena ${(4.1 + (index % 8) / 10).toFixed(1)}`
      : `Arhivirana stručna praksa · potvrđen alumni status`,
    consent: {
      profile: true,
      cv: index % 4 !== 1,
      journal: userType === "Student" && index % 3 === 0
    }
  };
}

const additionalStudents = additionalStudentNames.map((name, index) => createCandidate(name, index, "Student"));
const additionalAlumni = additionalAlumniNames.map((name, index) => createCandidate(name, index, "Alumni"));

export const candidates = [...coreCandidates, ...additionalStudents, ...additionalAlumni];

export const employments = [
  {
    id: "e1",
    person: "Ana Babić",
    userType: "Alumni",
    studyProgram: "Agroekonomika",
    graduationYear: 2021,
    employer: "Podravka Agri",
    position: "Voditeljica razvoja dobavljača",
    sector: "Prehrambena industrija",
    location: "Koprivnica",
    county: "Koprivničko-križevačka",
    startDate: "01.09.2022.",
    contract: "Neodređeno",
    status: "Zaposlena"
  },
  {
    id: "e2",
    person: "Toni Jelić",
    userType: "Alumni",
    studyProgram: "Mehanizacija",
    graduationYear: 2022,
    employer: "VUPIK",
    position: "Specijalist precizne poljoprivrede",
    sector: "Primarna poljoprivreda",
    location: "Vukovar",
    county: "Vukovarsko-srijemska",
    startDate: "15.02.2023.",
    contract: "Neodređeno",
    status: "Zaposlen"
  },
  {
    id: "e3",
    person: "Petra Šarić",
    userType: "Alumni",
    studyProgram: "Zootehnika",
    graduationYear: 2020,
    employer: "Osatina grupa",
    position: "Voditeljica svinjogojske proizvodnje",
    sector: "Stočarstvo",
    location: "Semeljci",
    county: "Osječko-baranjska",
    startDate: "01.03.2021.",
    contract: "Neodređeno",
    status: "Zaposlena"
  },
  {
    id: "e4",
    person: "Marko Radić",
    userType: "Alumni",
    studyProgram: "Biljna proizvodnja",
    graduationYear: 2023,
    employer: "Belje",
    position: "Agronom biljne proizvodnje",
    sector: "Ratarstvo",
    location: "Beli Manastir",
    county: "Osječko-baranjska",
    startDate: "01.10.2023.",
    contract: "Određeno",
    status: "Zaposlen"
  },
  {
    id: "e5",
    person: "Lucija Kovač",
    userType: "Alumni",
    studyProgram: "Animalne znanosti",
    graduationYear: 2024,
    employer: "Žito",
    position: "Stručnjakinja hranidbe",
    sector: "Stočarstvo",
    location: "Osijek",
    county: "Osječko-baranjska",
    startDate: "15.07.2024.",
    contract: "Neodređeno",
    status: "Zaposlena"
  },
  {
    id: "e6",
    person: "Ivan Horvat",
    userType: "Student",
    studyProgram: "Agroekonomika",
    graduationYear: 2026,
    employer: "Žito",
    position: "Student praktikant",
    sector: "Agroanalitika",
    location: "Osijek",
    county: "Osječko-baranjska",
    startDate: "20.05.2026.",
    contract: "Stručna praksa",
    status: "Praksa"
  },
  {
    id: "e7",
    person: "Mia Horvat",
    userType: "Alumni",
    studyProgram: "Agroekonomika",
    graduationYear: 2019,
    employer: "Agro Invest",
    position: "Voditeljica EU projekata",
    sector: "Savjetovanje",
    location: "Zagreb",
    county: "Grad Zagreb",
    startDate: "10.01.2024.",
    contract: "Neodređeno",
    status: "Zaposlena"
  },
  {
    id: "e8",
    person: "Luka Matić",
    userType: "Student",
    studyProgram: "Animalne znanosti",
    graduationYear: 2027,
    employer: "OPG demo partner",
    position: "Student praktikant",
    sector: "Peradarstvo",
    location: "Županja",
    county: "Vukovarsko-srijemska",
    startDate: "02.06.2026.",
    contract: "Stručna praksa",
    status: "Praksa"
  }
];

export const jobs = [
  {
    id: "job-1",
    employer: "Žito",
    title: "Junior analitičar agro tržišta",
    location: "Osijek",
    type: "Puno radno vrijeme",
    match: 93
  },
  {
    id: "job-2",
    employer: "Podravka Agri",
    title: "Specijalist razvoja dobavljača",
    location: "Koprivnica · hibridno",
    type: "Puno radno vrijeme",
    match: 89
  },
  {
    id: "job-3",
    employer: "Belje",
    title: "Koordinator održive proizvodnje",
    location: "Beli Manastir",
    type: "Puno radno vrijeme",
    match: 86
  }
];

export const interviewQuestions = [
  "Dobar dan, Ivane. Za početak, možete li nam ukratko reći nešto o sebi i zašto vas zanima rad u našoj tvrtki?",
  "Opišite situaciju u kojoj ste analizom podataka došli do korisnog zaključka.",
  "Koje trendove trenutačno smatrate najvažnijima za hrvatsku poljoprivredu?",
  "Kako pristupate zadatku kada nemate sve potrebne informacije?",
  "Koje biste pitanje vi postavili budućem voditelju tima?"
];

export const speedQuestions = [
  "U jednoj minuti: što vas čini zanimljivim kandidatom?",
  "Koju biste konkretnu vrijednost mogli donijeti našem timu u prvih 90 dana?",
  "Koji vam je karijerni cilj za sljedeće dvije godine?"
];
