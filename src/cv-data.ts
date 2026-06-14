export type CvEntry = Record<string, string | boolean>;

export type RepeatSectionKey =
  | "experience"
  | "education"
  | "languages"
  | "digitalSkills"
  | "softSkills"
  | "professionalSkills"
  | "projects"
  | "publications"
  | "conferences"
  | "certificates"
  | "volunteering"
  | "awards"
  | "memberships"
  | "interests";

export type EuropassCvData = {
  personal: Record<string, string>;
  about: Record<string, string>;
  sections: Record<RepeatSectionKey, CvEntry[]>;
  drivingLicenses: string[];
};

export type FieldSpec = {
  key: string;
  label: string;
  type?: "text" | "date" | "textarea" | "select" | "checkbox" | "url" | "number";
  options?: string[];
  span?: 2;
  placeholder?: string;
};

export type RepeatSectionConfig = {
  key: RepeatSectionKey;
  label: string;
  singular: string;
  fields: FieldSpec[];
};

export const cefrLevels = ["A1", "A2", "B1", "B2", "C1", "C2"];
export const skillLevels = ["Osnovna", "Srednja", "Napredna", "Ekspert"];
export const drivingCategories = ["AM", "A1", "A2", "A", "B", "BE", "C1", "C", "CE", "D1", "D", "DE"];

export const repeatSectionConfigs: RepeatSectionConfig[] = [
  {
    key: "experience",
    label: "Radno iskustvo",
    singular: "radno iskustvo",
    fields: [
      { key: "position", label: "Naziv radnog mjesta" },
      { key: "employer", label: "Poslodavac" },
      { key: "location", label: "Lokacija" },
      { key: "startDate", label: "Datum početka", type: "date" },
      { key: "endDate", label: "Datum završetka", type: "date" },
      { key: "current", label: "Trenutno zaposlen", type: "checkbox" },
      { key: "responsibilities", label: "Opis odgovornosti", type: "textarea", span: 2 },
      { key: "achievements", label: "Ključna postignuća", type: "textarea", span: 2 }
    ]
  },
  {
    key: "education",
    label: "Obrazovanje i osposobljavanje",
    singular: "obrazovanje",
    fields: [
      { key: "institution", label: "Naziv ustanove" },
      { key: "program", label: "Studij / program" },
      {
        key: "level",
        label: "Razina obrazovanja",
        type: "select",
        options: ["Srednja škola", "Prijediplomski studij", "Diplomski studij", "Poslijediplomski studij", "Doktorat", "Stručno osposobljavanje"]
      },
      { key: "qualification", label: "Stečeni naziv" },
      { key: "startDate", label: "Datum početka", type: "date" },
      { key: "endDate", label: "Datum završetka", type: "date" },
      { key: "gradeAverage", label: "Prosjek ocjena", type: "number" },
      { key: "thesis", label: "Tema završnog rada" },
      { key: "details", label: "Dodatne informacije", type: "textarea", span: 2 }
    ]
  },
  {
    key: "languages",
    label: "Jezične vještine",
    singular: "jezik",
    fields: [
      { key: "language", label: "Naziv jezika" },
      { key: "listening", label: "Slušanje", type: "select", options: cefrLevels },
      { key: "reading", label: "Čitanje", type: "select", options: cefrLevels },
      { key: "interaction", label: "Govorna interakcija", type: "select", options: cefrLevels },
      { key: "production", label: "Govorna produkcija", type: "select", options: cefrLevels },
      { key: "writing", label: "Pisanje", type: "select", options: cefrLevels }
    ]
  },
  {
    key: "digitalSkills",
    label: "Digitalne vještine",
    singular: "digitalnu vještinu",
    fields: [
      { key: "name", label: "Naziv vještine", placeholder: "npr. Power BI" },
      { key: "level", label: "Razina", type: "select", options: skillLevels }
    ]
  },
  {
    key: "softSkills",
    label: "Organizacijske i komunikacijske vještine",
    singular: "vještinu",
    fields: [
      { key: "name", label: "Naziv vještine" },
      { key: "description", label: "Opis", type: "textarea" },
      { key: "evidence", label: "Dokaz / primjer primjene", type: "textarea", span: 2 }
    ]
  },
  {
    key: "professionalSkills",
    label: "Stručne kompetencije",
    singular: "kompetenciju",
    fields: [
      { key: "name", label: "Naziv kompetencije" },
      { key: "level", label: "Razina", type: "select", options: skillLevels },
      { key: "description", label: "Opis", type: "textarea", span: 2 }
    ]
  },
  {
    key: "projects",
    label: "Projekti",
    singular: "projekt",
    fields: [
      { key: "name", label: "Naziv projekta" },
      { key: "organization", label: "Organizacija" },
      { key: "role", label: "Uloga" },
      { key: "startDate", label: "Datum početka", type: "date" },
      { key: "endDate", label: "Datum završetka", type: "date" },
      { key: "link", label: "Poveznica", type: "url" },
      { key: "description", label: "Opis projekta", type: "textarea", span: 2 },
      { key: "results", label: "Ključni rezultati", type: "textarea", span: 2 }
    ]
  },
  {
    key: "publications",
    label: "Publikacije i znanstveni radovi",
    singular: "publikaciju",
    fields: [
      { key: "title", label: "Naziv rada" },
      { key: "authors", label: "Autori" },
      { key: "year", label: "Godina", type: "number" },
      {
        key: "type",
        label: "Vrsta rada",
        type: "select",
        options: ["Znanstveni članak", "Konferencijski rad", "Poster", "Knjiga", "Poglavlje knjige"]
      },
      { key: "doi", label: "DOI" },
      { key: "link", label: "Poveznica", type: "url" },
      { key: "abstract", label: "Sažetak", type: "textarea", span: 2 }
    ]
  },
  {
    key: "conferences",
    label: "Konferencije i stručni skupovi",
    singular: "događaj",
    fields: [
      { key: "name", label: "Naziv događaja" },
      { key: "organizer", label: "Organizator" },
      { key: "year", label: "Godina", type: "number" },
      {
        key: "role",
        label: "Uloga",
        type: "select",
        options: ["Sudionik", "Predavač", "Moderator", "Organizator"]
      }
    ]
  },
  {
    key: "certificates",
    label: "Certifikati i licence",
    singular: "certifikat",
    fields: [
      { key: "name", label: "Naziv certifikata" },
      { key: "institution", label: "Institucija" },
      { key: "issueDate", label: "Datum izdavanja", type: "date" },
      { key: "expiryDate", label: "Datum isteka", type: "date" },
      { key: "credentialId", label: "Broj certifikata" },
      { key: "verificationLink", label: "Poveznica za provjeru", type: "url" }
    ]
  },
  {
    key: "volunteering",
    label: "Volontersko iskustvo",
    singular: "volontersko iskustvo",
    fields: [
      { key: "organization", label: "Organizacija" },
      { key: "role", label: "Uloga" },
      { key: "period", label: "Razdoblje" },
      { key: "description", label: "Opis aktivnosti", type: "textarea", span: 2 }
    ]
  },
  {
    key: "awards",
    label: "Nagrade i priznanja",
    singular: "nagradu",
    fields: [
      { key: "name", label: "Naziv nagrade" },
      { key: "organization", label: "Organizacija" },
      { key: "year", label: "Godina", type: "number" },
      { key: "description", label: "Opis", type: "textarea", span: 2 }
    ]
  },
  {
    key: "memberships",
    label: "Članstva",
    singular: "članstvo",
    fields: [
      { key: "organization", label: "Organizacija" },
      { key: "role", label: "Funkcija" },
      { key: "period", label: "Razdoblje" }
    ]
  },
  {
    key: "interests",
    label: "Interesi i hobiji",
    singular: "interes",
    fields: [
      { key: "name", label: "Naziv interesa" },
      { key: "description", label: "Opis", type: "textarea" }
    ]
  }
];

export const cvNavigation = [
  { id: "personal", label: "Osobni podaci" },
  { id: "about", label: "O meni" },
  ...repeatSectionConfigs.map((section) => ({ id: section.key, label: section.label })),
  { id: "driving", label: "Vozačka dozvola" }
] as const;

const entry = (values: CvEntry): CvEntry => ({ id: crypto.randomUUID(), ...values });

export const createEmptyEntry = (config: RepeatSectionConfig): CvEntry => {
  const values: CvEntry = { id: crypto.randomUUID() };
  config.fields.forEach((field) => {
    values[field.key] = field.type === "checkbox" ? false : field.options?.[0] ?? "";
  });
  return values;
};

export const defaultEuropassCvData: EuropassCvData = {
  personal: {
    firstName: "Ivan",
    lastName: "Horvat",
    email: "student@fazos.hr",
    phone: "+385 91 555 0142",
    address: "Ulica kralja Zvonimira 12",
    city: "Osijek",
    postalCode: "31000",
    country: "Hrvatska",
    birthDate: "2002-04-18",
    birthPlace: "Osijek",
    nationality: "Hrvatsko",
    linkedin: "https://linkedin.com/in/ivan-horvat",
    website: ""
  },
  about: {
    summary: "Student agroekonomike usmjeren na analitiku tržišta, održivu poljoprivredu i razvoj agribiznisa.",
    goals: "Razvijati podatkovno utemeljena rješenja za učinkovitiju i održiviju poljoprivrednu proizvodnju.",
    keyCompetencies: "Analiza podataka, Power BI, agroekonomika, timski rad, poslovna komunikacija",
    targetPosition: "Junior analitičar u agribiznisu"
  },
  sections: {
    experience: [
      entry({
        position: "Praktikant u odjelu agroanalitike",
        employer: "Žito d.o.o.",
        location: "Osijek",
        startDate: "2026-04-01",
        endDate: "2026-06-15",
        current: true,
        responsibilities: "Analiza tržišnih podataka, priprema izvještaja i podrška timu nabave.",
        achievements: "Automatizirao tjedni izvještaj i skratio pripremu podataka za 30%."
      })
    ],
    education: [
      entry({
        institution: "Fakultet agrobiotehničkih znanosti Osijek",
        program: "Agroekonomika",
        level: "Diplomski studij",
        qualification: "mag. ing. agr.",
        startDate: "2023-10-01",
        endDate: "2026-09-30",
        gradeAverage: "4.4",
        thesis: "Primjena poslovne analitike u upravljanju poljoprivrednim poduzećem",
        details: "Fokus na financijskoj analizi, marketingu i održivom upravljanju."
      })
    ],
    languages: [
      entry({ language: "Hrvatski", listening: "C2", reading: "C2", interaction: "C2", production: "C2", writing: "C2" }),
      entry({ language: "Engleski", listening: "B2", reading: "C1", interaction: "B2", production: "B2", writing: "B2" })
    ],
    digitalSkills: [
      entry({ name: "Microsoft Excel", level: "Napredna" }),
      entry({ name: "Power BI", level: "Napredna" }),
      entry({ name: "ChatGPT i Copilot", level: "Napredna" })
    ],
    softSkills: [
      entry({
        name: "Timska suradnja",
        description: "Jasna komunikacija i pouzdano izvršavanje dogovorenih zadataka.",
        evidence: "Koordinacija studentskog projektnog tima od pet članova."
      })
    ],
    professionalSkills: [
      entry({ name: "Agroekonomika", level: "Napredna", description: "Analiza poslovanja i tržišta u agrarnom sektoru." }),
      entry({ name: "Financijska analiza", level: "Srednja", description: "Izrada pokazatelja, planova i usporednih analiza." })
    ],
    projects: [
      entry({
        name: "Digitalni model troškova proizvodnje",
        organization: "FAZOS Osijek",
        role: "Voditelj analitike",
        startDate: "2025-10-01",
        endDate: "2026-02-28",
        link: "",
        description: "Studentski projekt modeliranja troškova ratarske proizvodnje.",
        results: "Izrađen Power BI pregled s pet scenarija cijena inputa."
      })
    ],
    publications: [],
    conferences: [
      entry({ name: "Dani agrarne ekonomije", organizer: "FAZOS Osijek", year: "2026", role: "Sudionik" })
    ],
    certificates: [
      entry({
        name: "Digitalna poljoprivreda",
        institution: "FAZOS Osijek",
        issueDate: "2026-03-12",
        expiryDate: "",
        credentialId: "FAZOS-DP-2026-118",
        verificationLink: ""
      })
    ],
    volunteering: [
      entry({ organization: "Studentski zbor FAZOS-a", role: "Volonter", period: "2024. – 2026.", description: "Podrška organizaciji stručnih radionica i dana karijera." })
    ],
    awards: [],
    memberships: [
      entry({ organization: "Klub studenata agroekonomike", role: "Član", period: "2023. – danas" })
    ],
    interests: [
      entry({ name: "Pametna poljoprivreda", description: "Praćenje primjene senzora, dronova i analitike u proizvodnji." })
    ]
  },
  drivingLicenses: ["B"]
};

export function calculateLanguageLevel(language: CvEntry) {
  const values = ["listening", "reading", "interaction", "production", "writing"]
    .map((key) => cefrLevels.indexOf(String(language[key])))
    .filter((value) => value >= 0);
  if (!values.length) return "Nije procijenjeno";
  return cefrLevels[Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)];
}

export function calculateCvCompleteness(data: EuropassCvData) {
  const requiredPersonal = ["firstName", "lastName", "email", "phone"];
  const personalFilled = requiredPersonal.filter((key) => data.personal[key]?.trim()).length;
  const aboutFilled = ["summary", "goals", "keyCompetencies"].filter((key) => data.about[key]?.trim()).length;
  const importantSections: RepeatSectionKey[] = ["experience", "education", "languages", "digitalSkills", "professionalSkills", "projects", "certificates"];
  const sectionsFilled = importantSections.filter((key) => data.sections[key].length > 0).length;
  return Math.round(((personalFilled + aboutFilled + sectionsFilled) / (requiredPersonal.length + 3 + importantSections.length)) * 100);
}

export function cvFullName(data: EuropassCvData) {
  return `${data.personal.firstName} ${data.personal.lastName}`.trim() || "Europass kandidat";
}
