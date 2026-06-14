import { type CSSProperties, FormEvent, ReactNode, useEffect, useRef, useState } from "react";
import {
  AddressBook,
  ArrowLeft,
  ArrowRight,
  Bell,
  Briefcase,
  Buildings,
  CalendarCheck,
  Camera,
  CameraSlash,
  CaretDown,
  ChartLineUp,
  ChatCircleDots,
  Check,
  CheckCircle,
  ClipboardText,
  Clock,
  Compass,
  DownloadSimple,
  Envelope,
  Eye,
  FileArrowUp,
  FilePdf,
  FileText,
  Funnel,
  Gear,
  GraduationCap,
  Heart,
  House,
  IdentificationCard,
  Image as ImageIcon,
  List,
  LockKey,
  MapPin,
  MagnifyingGlass,
  Microphone,
  MicrophoneSlash,
  Moon,
  PaperPlaneTilt,
  PencilSimple,
  Phone,
  PhoneDisconnect,
  Plus,
  QrCode,
  Robot,
  ShieldCheck,
  SignOut,
  Sparkle,
  SpinnerGap,
  Star,
  Student,
  Sun,
  Trash,
  TrendUp,
  Trophy,
  UploadSimple,
  UserCircle,
  UsersThree,
  VideoCamera,
  X
} from "@phosphor-icons/react";
import { jsPDF } from "jspdf";
import { QRCodeSVG } from "qrcode.react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import {
  accounts,
  candidates,
  employments,
  employers,
  interviewQuestions,
  jobs,
  moduleMeta,
  speedQuestions,
  type ModuleKey,
  type Role
} from "./data";
import { EuropassCvGenerator } from "./EuropassCvGenerator";

type ToastState = { text: string; type?: "success" | "info" | "warning" } | null;
type PassportItem = {
  id: string;
  title: string;
  description: string;
  date: string;
  type: string;
};

type AccessStatus = "none" | "requested" | "granted";
type VerificationStatus = "none" | "requested" | "responded";

type DemoState = {
  score: number;
  xp: number;
  studentPhoto: string;
  alumniPhoto: string;
  cvVersions: string[];
  practice: {
    checkedIn: boolean;
    checkedOut: boolean;
    gps: string;
    description: string;
    tools: string;
    skills: string;
    imageName: string;
    saved: boolean;
    submitted: boolean;
    approved: boolean;
    mentorComment: string;
    mentorScores: Record<string, number>;
    finalGrade: number;
    finalRecommendation: string;
  };
  passport: PassportItem[];
  notifications: { id: string; text: string; read: boolean }[];
  aiInterviewDone: boolean;
  speedDatingDone: boolean;
  videoDone: boolean;
  breakpointRegistered: boolean;
  breakpointSlot: string;
  privacyShield: boolean;
  blockedEmployer: boolean;
  openToWork: boolean;
  hiddenCv: boolean;
  consents: Record<string, boolean>;
  applications: string[];
  applicationStatuses: Record<string, string>;
  pipeline: Record<string, string>;
  candidateMeta: Record<string, { rating: number; notes: string; tags: string[]; favorite: boolean }>;
  scheduledInterviews: {
    id: string;
    candidateId: string;
    candidateName: string;
    date: string;
    time: string;
    type: string;
    location: string;
    status: string;
  }[];
  candidateAccess: Record<string, { cv: AccessStatus; journal: AccessStatus }>;
  candidateChecks: Record<string, { status: VerificationStatus; requestedAt?: string; response?: string; coordinator?: string }>;
  mentorRecommendations: {
    id: string;
    candidateId: string;
    candidateName: string;
    targetRole: string;
    employer: string;
    note: string;
    status: string;
  }[];
  eventPosts: { id: string; author: string; text: string; likes: number; liked: boolean }[];
  mentorshipRequested: boolean;
  createdAds: {
    id: string;
    title: string;
    type: string;
    active: boolean;
    location: string;
    workMode: string;
    description: string;
    skills: string[];
    views: number;
    applications: number;
    publishedAt: string;
  }[];
  companyProfile: {
    name: string;
    tagline: string;
    description: string;
    website: string;
    location: string;
    industry: string;
    benefits: string;
  };
  cvData: {
    name: string;
    email: string;
    phone: string;
    summary: string;
    education: string;
    experience: string;
    skills: string;
    languages: string;
    certificates: string;
  };
};

const initialState: DemoState = {
  score: 67,
  xp: 1280,
  studentPhoto: "/assets/ivan-horvat.png",
  alumniPhoto: "/assets/ana-babic.png",
  cvVersions: ["Europass CV · 04.06.2026."],
  practice: {
    checkedIn: false,
    checkedOut: false,
    gps: "Lokacija nije potvrđena",
    description: "",
    tools: "",
    skills: "",
    imageName: "",
    saved: false,
    submitted: false,
    approved: false,
    mentorComment: "",
    mentorScores: {
      stručnost: 4,
      inicijativa: 4,
      odgovornost: 5,
      komunikacija: 4,
      timskiRad: 5
    },
    finalGrade: 0,
    finalRecommendation: ""
  },
  passport: [
    {
      id: "p1",
      title: "Radionica: Kako napisati CV",
      description: "Centar za razvoj karijera · potvrđeno sudjelovanje",
      date: "03.06.2026.",
      type: "Radionica"
    },
    {
      id: "p2",
      title: "Stručna praksa u Žitu",
      description: "Agroekonomska analiza i rad s podacima",
      date: "20.05.2026.",
      type: "Praksa"
    }
  ],
  notifications: [
    { id: "n1", text: "Žito je pregledalo vaš profil.", read: false },
    { id: "n2", text: "Nova radionica CV-a dostupna je za prijavu.", read: false }
  ],
  aiInterviewDone: false,
  speedDatingDone: false,
  videoDone: false,
  breakpointRegistered: false,
  breakpointSlot: "",
  privacyShield: false,
  blockedEmployer: false,
  openToWork: true,
  hiddenCv: false,
  consents: {
    sustav: true,
    poslodavci: true,
    ai: true,
    mentorstvo: true,
    alumni: true,
    breakpoint: true,
    gps: true,
    fotografije: true
  },
  applications: ["job-1"],
  applicationStatuses: { "job-1": "Pozvan na intervju" },
  pipeline: { ivan: "Prijavljen", lea: "Pregledan", toni: "Pozvan na intervju", petra: "U užem izboru", luka: "Intervju odrađen", mia: "Ponuda poslana" },
  candidateMeta: {
    ivan: { rating: 4, notes: "Snažan analitički profil. Provjeriti dostupnost od srpnja.", tags: ["Power BI", "Praksa"], favorite: true },
    lea: { rating: 4, notes: "Odličan GIS potencijal.", tags: ["GIS", "Biljna proizvodnja"], favorite: false },
    toni: { rating: 5, notes: "Iskusan u preciznoj poljoprivredi.", tags: ["IoT", "Dronovi"], favorite: true },
    petra: { rating: 5, notes: "Voditeljsko iskustvo u svinjogojstvu.", tags: ["Svinjogojstvo", "Alumni"], favorite: true },
    luka: { rating: 3, notes: "Potrebna završna mentorska evaluacija.", tags: ["Peradarstvo"], favorite: false },
    mia: { rating: 5, notes: "Snažno projektno i prodajno iskustvo.", tags: ["EU projekti", "Prodaja"], favorite: true }
  },
  scheduledInterviews: [
    { id: "int-1", candidateId: "toni", candidateName: "Toni Jelić", date: "2026-06-17", time: "10:00", type: "Online intervju", location: "FAZOS Video Room", status: "Potvrđeno" },
    { id: "int-2", candidateId: "petra", candidateName: "Petra Šarić", date: "2026-06-18", time: "13:30", type: "Fizički intervju", location: "Žito d.o.o., Osijek", status: "Čeka potvrdu" }
  ],
  candidateAccess: {
    ivan: { cv: "granted", journal: "granted" },
    lea: { cv: "none", journal: "none" },
    toni: { cv: "granted", journal: "none" },
    petra: { cv: "none", journal: "none" },
    luka: { cv: "granted", journal: "granted" },
    mia: { cv: "granted", journal: "none" }
  },
  candidateChecks: {},
  mentorRecommendations: [],
  eventPosts: [
    {
      id: "post1",
      author: "Ana Babić",
      text: "Danas sam studentima predstavila kako izgleda razvoj dobavljača u agribiznisu. Hvala FAZOS-u na sjajnoj energiji!",
      likes: 28,
      liked: false
    },
    {
      id: "post2",
      author: "Centar za razvoj karijera",
      text: "Otvorene su prijave za FAZOS Career Breakpoint. Rezervirajte svoj speed dating termin.",
      likes: 41,
      liked: false
    }
  ],
  mentorshipRequested: false,
  createdAds: [
    {
      id: "ad-1",
      title: "Praksa u odjelu agroanalitike",
      type: "Praksa",
      active: true,
      location: "Osijek",
      workMode: "Hibridno",
      description: "Analiza tržišnih i proizvodnih podataka uz mentorsku podršku.",
      skills: ["Excel", "Power BI", "Analitika tržišta"],
      views: 482,
      applications: 28,
      publishedAt: "02.06.2026."
    },
    {
      id: "ad-2",
      title: "Junior stručnjak nabave",
      type: "Posao",
      active: true,
      location: "Osijek",
      workMode: "Na lokaciji",
      description: "Podrška nabavi, dobavljačima i analizi troškova.",
      skills: ["Excel", "Pregovaranje", "Agroekonomika"],
      views: 361,
      applications: 19,
      publishedAt: "05.06.2026."
    }
  ],
  companyProfile: {
    name: "Žito d.o.o.",
    tagline: "Znanje, tehnologija i održiva proizvodnja.",
    description: "Jedna od vodećih poljoprivrednih i prehrambenih kompanija u regiji, usmjerena na razvoj ljudi, tehnologije i održivih proizvodnih procesa.",
    website: "https://www.zito.hr",
    location: "Osijek",
    industry: "Poljoprivreda i prehrambena industrija",
    benefits: "Mentorstvo, stručne edukacije, razvoj karijere, hibridni rad za odabrane pozicije"
  },
  cvData: {
    name: "Ivan Horvat",
    email: "student@fazos.hr",
    phone: "+385 91 555 0142",
    summary:
      "Student agroekonomike usmjeren na analitiku tržišta, održivu proizvodnju i razvoj agribiznisa.",
    education: "FAZOS Osijek · Agroekonomika · 2023. – danas",
    experience: "Žito d.o.o. · stručna praksa · analiza tržišnih podataka",
    skills: "Excel, Power BI, analiza podataka, održiva poljoprivreda",
    languages: "Hrvatski C2, Engleski B2, Njemački A2",
    certificates: "Digitalna poljoprivreda · FAZOS, 2026."
  }
};

function loadDemoState(): DemoState {
  try {
    const stored = localStorage.getItem("fazos-kompas-state");
    if (!stored) return initialState;
    const parsed = JSON.parse(stored) as Partial<DemoState>;
    const stageMigration: Record<string, string> = {
      "Novi kandidat": "Prijavljen",
      "U razmatranju": "Pregledan",
      "Pozvan na razgovor": "Pozvan na intervju",
      "Zaposlen": "Prihvaćen/Zaposlen"
    };
    const migratedPipeline = Object.fromEntries(
      Object.entries({ ...initialState.pipeline, ...parsed.pipeline }).map(([id, stage]) => [id, stageMigration[stage] ?? stage])
    );
    const normalizedAds = (parsed.createdAds ?? initialState.createdAds).map((ad, index) => ({
      id: ad.id ?? `legacy-ad-${index}`,
      title: ad.title,
      type: ad.type,
      active: ad.active,
      location: ad.location ?? "Osijek",
      workMode: ad.workMode ?? "Na lokaciji",
      description: ad.description ?? "Prilika za razvoj karijere u agribiznisu.",
      skills: ad.skills ?? ["Agribiznis", "Komunikacija"],
      views: ad.views ?? 120 + index * 70,
      applications: ad.applications ?? 8 + index * 4,
      publishedAt: ad.publishedAt ?? "01.06.2026."
    }));
    return {
      ...initialState,
      ...parsed,
      practice: {
        ...initialState.practice,
        ...parsed.practice,
        mentorScores: {
          ...initialState.practice.mentorScores,
          ...parsed.practice?.mentorScores
        }
      },
      consents: { ...initialState.consents, ...parsed.consents },
      candidateAccess: { ...initialState.candidateAccess, ...parsed.candidateAccess },
      candidateChecks: { ...initialState.candidateChecks, ...parsed.candidateChecks },
      candidateMeta: { ...initialState.candidateMeta, ...parsed.candidateMeta },
      applicationStatuses: { ...initialState.applicationStatuses, ...parsed.applicationStatuses },
      companyProfile: { ...initialState.companyProfile, ...parsed.companyProfile },
      pipeline: migratedPipeline,
      createdAds: normalizedAds,
      cvData: { ...initialState.cvData, ...parsed.cvData }
    };
  } catch {
    return initialState;
  }
}

export function App() {
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [userRole, setUserRole] = useState<Role | null>(null);
  const [activeModule, setActiveModule] = useState<ModuleKey>("nadzorna");
  const [state, setState] = useState<DemoState>(loadDemoState);
  const [toast, setToast] = useState<ToastState>(null);
  const [darkMode, setDarkMode] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem("fazos-kompas-state", JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const notify = (text: string, type: "success" | "info" | "warning" = "success") =>
    setToast({ text, type });

  const navigate = (module: ModuleKey) => {
    if (!userRole || !accounts[userRole].modules.includes(module)) {
      notify("Ovaj modul nije dostupan vašoj ulozi.", "warning");
      return;
    }
    setActiveModule(module);
    setMobileNav(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const login = (role: Role) => {
    setUserRole(role);
    setSelectedRole(null);
    setActiveModule("nadzorna");
    notify(`Prijavljeni ste kao ${accounts[role].title.toLowerCase()}.`);
  };

  const logout = () => {
    setUserRole(null);
    setSelectedRole(null);
    setActiveModule("nadzorna");
    setNotificationsOpen(false);
  };

  if (!userRole) {
    return (
      <div className={darkMode ? "app dark" : "app"}>
        {selectedRole ? (
          <LoginScreen
            role={selectedRole}
            onBack={() => setSelectedRole(null)}
            onLogin={() => login(selectedRole)}
            darkMode={darkMode}
            toggleTheme={() => setDarkMode((value) => !value)}
          />
        ) : (
          <RoleSelector
            onSelect={setSelectedRole}
            darkMode={darkMode}
            toggleTheme={() => setDarkMode((value) => !value)}
          />
        )}
      </div>
    );
  }

  const account = accounts[userRole];
  const unread = state.notifications.filter((item) => !item.read).length;

  return (
    <div className={darkMode ? "app dark" : "app"}>
      <aside className={mobileNav ? "sidebar sidebar-open" : "sidebar"}>
        <div className="sidebar-brand">
          <img src="/assets/fazos-logo.svg" alt="FAZOS" />
          <div>
            <strong>KOMPAS</strong>
            <span>Karijerna platforma</span>
          </div>
          <button className="icon-button close-nav" onClick={() => setMobileNav(false)} aria-label="Zatvori izbornik">
            <X />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Glavna navigacija">
          {account.modules.map((module) => {
            const meta = moduleMeta[module];
            const Icon = meta.icon;
            return (
              <button
                key={module}
                className={activeModule === module ? "nav-item active" : "nav-item"}
                onClick={() => navigate(module)}
              >
                <Icon weight={activeModule === module ? "fill" : "regular"} />
                <span>{meta.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-user">
          <Avatar account={account} src={userRole === "student" ? state.studentPhoto : userRole === "alumni" ? state.alumniPhoto : account.image} />
          <div className="sidebar-user-copy">
            <strong>{account.name}</strong>
            <span>{account.title}</span>
          </div>
          <button className="icon-button" onClick={logout} title="Odjava">
            <SignOut />
          </button>
        </div>
      </aside>

      {mobileNav && <button className="nav-backdrop" onClick={() => setMobileNav(false)} aria-label="Zatvori navigaciju" />}

      <div className="app-main">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu" onClick={() => setMobileNav(true)} aria-label="Otvori izbornik">
              <List />
            </button>
            <div>
              <span className="eyebrow">{account.title}</span>
              <h1>{moduleMeta[activeModule].label}</h1>
            </div>
          </div>
          <div className="topbar-actions">
            <button className="icon-button" onClick={() => setDarkMode((value) => !value)} title="Promijeni temu">
              {darkMode ? <Sun /> : <Moon />}
            </button>
            <div className="notification-wrap">
              <button
                className="icon-button notification-button"
                onClick={() => setNotificationsOpen((value) => !value)}
                title="Obavijesti"
              >
                <Bell />
                {unread > 0 && <span className="notification-count">{unread}</span>}
              </button>
              {notificationsOpen && (
                <div className="notification-panel">
                  <div className="panel-heading">
                    <strong>Obavijesti</strong>
                    <button
                      className="text-button"
                      onClick={() =>
                        setState((current) => ({
                          ...current,
                          notifications: current.notifications.map((item) => ({ ...item, read: true }))
                        }))
                      }
                    >
                      Označi pročitano
                    </button>
                  </div>
                  {state.notifications.slice(0, 5).map((item) => (
                    <div className={item.read ? "notification-item" : "notification-item unread"} key={item.id}>
                      <span />
                      <p>{item.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button className="profile-chip" onClick={() => navigate(account.modules.includes("profil") ? "profil" : "nadzorna")}>
              <Avatar account={account} src={userRole === "student" ? state.studentPhoto : userRole === "alumni" ? state.alumniPhoto : account.image} />
              <span>{account.name.split(" ")[0]}</span>
              <CaretDown />
            </button>
          </div>
        </header>

        <main className="content">
          <RoleModule
            role={userRole}
            module={activeModule}
            state={state}
            setState={setState}
            navigate={navigate}
            notify={notify}
          />
        </main>
      </div>

      {toast && (
        <div className={`toast toast-${toast.type ?? "success"}`}>
          <CheckCircle weight="fill" />
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}

function RoleSelector({
  onSelect,
  darkMode,
  toggleTheme
}: {
  onSelect: (role: Role) => void;
  darkMode: boolean;
  toggleTheme: () => void;
}) {
  return (
    <main className="auth-page">
      <div className="auth-leaf auth-leaf-one" />
      <div className="auth-leaf auth-leaf-two" />
      <header className="auth-header">
        <div className="auth-logo">
          <img src="/assets/fazos-logo.svg" alt="FAZOS" />
          <div>
            <strong>FAZOS KOMPAS</strong>
            <span>Od prvog dana studija do prvog zaposlenja.</span>
          </div>
        </div>
        <button className="icon-button auth-theme" onClick={toggleTheme} aria-label="Promijeni temu">
          {darkMode ? <Sun /> : <Moon />}
        </button>
      </header>

      <section className="auth-content">
        <span className="hero-tag"><Sparkle weight="fill" /> Vaš karijerni smjer počinje ovdje</span>
        <h1>Dobrodošli u <em>FAZOS KOMPAS</em></h1>
        <p>Odaberite svoju ulogu i nastavite s prijavom.</p>

        <div className="role-grid">
          {(Object.values(accounts) as (typeof accounts)[Role][]).map((account) => {
            const Icon = account.icon;
            return (
              <article className="role-card" key={account.role}>
                <span className="role-icon"><Icon weight="duotone" /></span>
                <h2>{account.title}</h2>
                <p>{account.description}</p>
                <button className="button button-secondary button-full" onClick={() => onSelect(account.role)}>
                  Nastavi kao {account.title.toLowerCase()}
                  <ArrowRight />
                </button>
              </article>
            );
          })}
        </div>

        <div className="auth-proof">
          <div><ShieldCheck weight="duotone" /><span><strong>Privatnost po dizajnu</strong>Vi upravljate svojim podacima.</span></div>
          <div><Sparkle weight="duotone" /><span><strong>AI podrška</strong>Personalizirani savjeti na hrvatskom.</span></div>
          <div><Briefcase weight="duotone" /><span><strong>Stvarne prilike</strong>Povezivanje s vodećim poslodavcima.</span></div>
        </div>
      </section>
    </main>
  );
}

function LoginScreen({
  role,
  onBack,
  onLogin,
  darkMode,
  toggleTheme
}: {
  role: Role;
  onBack: () => void;
  onLogin: () => void;
  darkMode: boolean;
  toggleTheme: () => void;
}) {
  const account = accounts[role];
  const RoleIcon = account.icon;
  const [email, setEmail] = useState(account.email);
  const [password, setPassword] = useState(account.password);
  const [error, setError] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [registration, setRegistration] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    studyProgram: "Agroekonomika",
    studyYear: role === "student" ? "1. godina" : "Alumni 2026.",
    residence: "Osijek",
    interests: "",
    hasOpg: false,
    raisesPigs: false,
    raisesPoultry: false
  });
  const registrationAvailable = role === "student" || role === "alumni";

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (authMode === "register" && registrationAvailable) {
      if (!registration.firstName || !registration.lastName || !registration.email || !registration.password) {
        setError("Unesite ime, prezime, e-mail i lozinku za dovršetak registracije.");
        return;
      }
      localStorage.setItem(
        "fazos-registration-profile",
        JSON.stringify({
          ...registration,
          role,
          farmTypes: [
            ...(registration.raisesPigs ? ["Svinjogojstvo"] : []),
            ...(registration.raisesPoultry ? ["Perad"] : [])
          ],
          createdAt: new Date().toISOString()
        })
      );
      setError("");
      onLogin();
      return;
    }
    if (email !== account.email || password !== account.password) {
      setError(
        "Vaš korisnički račun nije povezan s odabranom ulogom. Molimo odaberite ispravnu ulogu ili kontaktirajte administratora."
      );
      return;
    }
    onLogin();
  };

  return (
    <main className="login-page">
      <section className="login-visual">
        <div className="login-brand">
          <img src="/assets/fazos-logo.svg" alt="FAZOS" />
          <strong>FAZOS KOMPAS</strong>
        </div>
        <div className="login-copy">
          <span className="hero-tag light"><Compass weight="fill" /> Od studija do karijere</span>
          <h1>Mjesto gdje se znanje pretvara u priliku.</h1>
          <p>Jedan profil. Jedan Career Passport. Sve prilike na jednom mjestu.</p>
        </div>
        <div className="login-quote">
          <span>“</span>
          <p>Praksa od prvog dana. Karijera koja ima budućnost.</p>
        </div>
      </section>

      <section className="login-form-side">
        <button className="icon-button login-theme" onClick={toggleTheme} aria-label="Promijeni temu">
          {darkMode ? <Sun /> : <Moon />}
        </button>
        <button className="back-button" onClick={onBack}><ArrowLeft /> Promijeni ulogu</button>
        <form className={`login-form ${authMode === "register" ? "registration-form" : ""}`} onSubmit={submit}>
          <span className="role-icon large"><RoleIcon weight="duotone" /></span>
          {registrationAvailable && (
            <div className="auth-mode-switch">
              <button type="button" className={authMode === "login" ? "active" : ""} onClick={() => { setAuthMode("login"); setError(""); }}>Prijava</button>
              <button type="button" className={authMode === "register" ? "active" : ""} onClick={() => { setAuthMode("register"); setError(""); }}>Registracija</button>
            </div>
          )}
          <span className="eyebrow">{authMode === "register" ? "Novi korisnički račun" : "Prijava za ulogu"}</span>
          <h2>{authMode === "register" ? `Registracija · ${account.title}` : account.title}</h2>
          <p>{authMode === "register" ? "Izradite profil koji povezuje obrazovanje, interese i prilike za zapošljavanje." : "Prijavite se svojim FAZOS KOMPAS računom."}</p>

          {authMode === "login" ? (
            <>
              <label>
                E-mail adresa
                <span className="input-wrap"><Envelope /><input value={email} onChange={(event) => setEmail(event.target.value)} /></span>
              </label>
              <label>
                Lozinka
                <span className="input-wrap"><LockKey /><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} /></span>
              </label>
            </>
          ) : (
            <>
              <div className="registration-grid">
                <label>Ime<input value={registration.firstName} onChange={(event) => setRegistration((current) => ({ ...current, firstName: event.target.value }))} /></label>
                <label>Prezime<input value={registration.lastName} onChange={(event) => setRegistration((current) => ({ ...current, lastName: event.target.value }))} /></label>
                <label>E-mail<input type="email" value={registration.email} onChange={(event) => setRegistration((current) => ({ ...current, email: event.target.value }))} /></label>
                <label>Lozinka<input type="password" value={registration.password} onChange={(event) => setRegistration((current) => ({ ...current, password: event.target.value }))} /></label>
                <label>Smjer
                  <select value={registration.studyProgram} onChange={(event) => setRegistration((current) => ({ ...current, studyProgram: event.target.value }))}>
                    <option>Agroekonomika</option>
                    <option>Biljna proizvodnja</option>
                    <option>Animalne znanosti</option>
                    <option>Mehanizacija</option>
                    <option>Zootehnika</option>
                  </select>
                </label>
                <label>{role === "student" ? "Godina studija" : "Alumni generacija"}
                  <select value={registration.studyYear} onChange={(event) => setRegistration((current) => ({ ...current, studyYear: event.target.value }))}>
                    {role === "student"
                      ? ["1. godina", "2. godina", "3. godina", "Diplomski studij"].map((item) => <option key={item}>{item}</option>)
                      : ["Alumni 2026.", "Alumni 2025.", "Alumni 2024.", "Alumni 2023.", "Alumni 2022.", "Alumni 2021."].map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>
                <label>Mjesto stanovanja<input value={registration.residence} onChange={(event) => setRegistration((current) => ({ ...current, residence: event.target.value }))} /></label>
                <label>Karijerni interesi<input value={registration.interests} onChange={(event) => setRegistration((current) => ({ ...current, interests: event.target.value }))} placeholder="npr. dronovi, EU projekti" /></label>
              </div>
              <section className="registration-private-data">
                <div><ShieldCheck weight="duotone" /><span><strong>Podaci za Talent Radar</strong><small>Poslodavac ih koristi samo u filtriranju kandidata uz vašu privolu. Ne prikazuju se u CV-u ni u izvozu.</small></span></div>
                <label className="registration-opg">Imate li vlastiti OPG?
                  <select value={registration.hasOpg ? "Da" : "Ne"} onChange={(event) => setRegistration((current) => ({ ...current, hasOpg: event.target.value === "Da" }))}><option>Ne</option><option>Da</option></select>
                </label>
                <div className="registration-production">
                  <label><input type="checkbox" checked={registration.raisesPigs} onChange={(event) => setRegistration((current) => ({ ...current, raisesPigs: event.target.checked }))} /> Uzgajam svinje</label>
                  <label><input type="checkbox" checked={registration.raisesPoultry} onChange={(event) => setRegistration((current) => ({ ...current, raisesPoultry: event.target.checked }))} /> Uzgajam perad</label>
                </div>
              </section>
            </>
          )}
          {error && <div className="form-error">{error}</div>}
          <button className="button button-primary button-full" type="submit">{authMode === "register" ? "Izradi demo račun" : "Prijavi se"} <ArrowRight /></button>

          {authMode === "login" && <div className="demo-account">
            <div><Sparkle weight="fill" /><strong>Demo račun</strong></div>
            <p><b>{account.name}</b><br />{account.email}<br />Lozinka: demo123</p>
            <button
              type="button"
              className="button button-soft button-full"
              onClick={() => {
                setEmail(account.email);
                setPassword(account.password);
                setError("");
                onLogin();
              }}
            >
              Prijavi demo račun
            </button>
          </div>}
        </form>
      </section>
    </main>
  );
}

function RoleModule({
  role,
  module,
  state,
  setState,
  navigate,
  notify
}: {
  role: Role;
  module: ModuleKey;
  state: DemoState;
  setState: (state: DemoState | ((current: DemoState) => DemoState)) => void;
  navigate: (module: ModuleKey) => void;
  notify: (text: string, type?: "success" | "info" | "warning") => void;
}) {
  if (module === "nadzorna") {
    return <Dashboard role={role} state={state} navigate={navigate} notify={notify} setState={setState} />;
  }
  if (module === "profil") {
    return <ProfileView role={role} state={state} setState={setState} notify={notify} navigate={navigate} />;
  }
  if (module === "cv") {
    return <CvView role={role} state={state} setState={setState} notify={notify} />;
  }
  if (module === "praksa") {
    return <PracticeView state={state} setState={setState} notify={notify} />;
  }
  if (module === "dnevnici") {
    return <MentorJournalView state={state} setState={setState} notify={notify} />;
  }
  if (module === "ai") {
    return <AiCenter state={state} setState={setState} notify={notify} role={role} />;
  }
  if (module === "video") {
    return <VideoRoom role={role} state={state} setState={setState} notify={notify} />;
  }
  if (module === "passport") {
    return <PassportView role={role} state={state} notify={notify} />;
  }
  if (module === "breakpoint") {
    return <BreakpointView state={state} setState={setState} notify={notify} />;
  }
  if (module === "poruke") {
    return <MessagesView role={role} notify={notify} />;
  }
  if (module === "community") {
    return <CommunityView role={role} state={state} setState={setState} notify={notify} />;
  }
  if (module === "gdpr") {
    return <PrivacyView role={role} state={state} setState={setState} notify={notify} />;
  }
  if (module === "talenti") {
    return <TalentView state={state} setState={setState} notify={notify} navigate={navigate} />;
  }
  if (module === "pipeline") {
    return <PipelineView state={state} setState={setState} notify={notify} />;
  }
  if (module === "oglasi") {
    return <AdsView state={state} setState={setState} notify={notify} />;
  }
  if (module === "poslovi") {
    return <JobsView role={role} state={state} setState={setState} notify={notify} />;
  }
  if (module === "prijave") {
    return <ApplicationsView state={state} setState={setState} notify={notify} />;
  }
  if (module === "poslodavci") {
    return <EmployersDirectory notify={notify} />;
  }
  if (module === "tvrtka") {
    return <CompanyProfileView state={state} setState={setState} notify={notify} />;
  }
  if (module === "upravljanje") {
    return <AdminOperationsView state={state} notify={notify} />;
  }
  if (module === "mentorstvo") {
    return <MentorshipView role={role} state={state} setState={setState} notify={notify} />;
  }
  if (module === "intervencije") {
    return <InterventionsView notify={notify} />;
  }
  if (module === "analitika") {
    return <AnalyticsView role={role} state={state} notify={notify} />;
  }
  return <EmptyState />;
}

function Dashboard({
  role,
  state,
  navigate,
  notify,
  setState
}: {
  role: Role;
  state: DemoState;
  navigate: (module: ModuleKey) => void;
  notify: (text: string, type?: "success" | "info" | "warning") => void;
  setState: (state: DemoState | ((current: DemoState) => DemoState)) => void;
}) {
  if (role === "student") return <StudentDashboard state={state} navigate={navigate} />;
  if (role === "poslodavac") return <EmployerDashboard state={state} navigate={navigate} />;
  if (role === "mentor") return <MentorDashboard state={state} navigate={navigate} />;
  if (role === "alumni") return <AlumniDashboard state={state} navigate={navigate} setState={setState} notify={notify} />;
  if (role === "administrator") return <AdminDashboard state={state} navigate={navigate} />;
  return <AdvisorDashboard navigate={navigate} notify={notify} />;
}

function StudentDashboard({ state, navigate }: { state: DemoState; navigate: (module: ModuleKey) => void }) {
  return (
    <div className="page-stack">
      <section className="dashboard-hero">
        <div className="hero-user">
          <img src={state.studentPhoto} alt="Ivan Horvat" />
          <div>
            <span className="eyebrow light-text">Dobrodošao natrag</span>
            <h2>Ivane, tvoj sljedeći korak je blizu.</h2>
            <p>Profil ti je 82% dovršen. Dovrši CV i potvrdi današnji dan prakse.</p>
            <div className="hero-actions">
              <button className="button button-lime" onClick={() => navigate("cv")}><FileText /> Generiraj CV</button>
              <button className="button button-glass" onClick={() => navigate("praksa")}><ClipboardText /> Otvori dnevnik</button>
            </div>
          </div>
        </div>
        <ReadinessGauge score={state.score} />
      </section>

      <section className="metric-grid four">
        <MetricCard icon={<IdentificationCard />} label="Profil dovršen" value="82%" note="Još 2 koraka" />
        <MetricCard icon={<FileText />} label="CV status" value={`${state.cvVersions.length} verzije`} note="Ažurirano danas" />
        <MetricCard icon={<Clock />} label="Praksa" value="72 / 120 h" note={state.practice.approved ? "Zapis odobren" : "3 dana za potvrdu"} />
        <MetricCard icon={<Trophy />} label="XP i razina" value={`${state.xp} XP`} note="Razina 4 · Istraživač" />
      </section>

      <section className="two-column">
        <Card title="Tvoj plan za ovaj tjedan" action="Otvori Passport" onAction={() => navigate("passport")}>
          <div className="task-list">
            <Task done={state.cvVersions.length > 1} title="Generiraj novu verziju Europass CV-a" meta="+15 bodova spremnosti" onClick={() => navigate("cv")} />
            <Task done={state.practice.submitted} title="Pošalji dnevnik prakse mentoru" meta="+20 bodova nakon odobrenja" onClick={() => navigate("praksa")} />
            <Task done={state.aiInterviewDone} title="Završi AI intervju za Žito" meta="+15 bodova spremnosti" onClick={() => navigate("ai")} />
          </div>
        </Card>

        <Card title="AI savjet dana" className="ai-advice">
          <div className="ai-orb"><Robot weight="duotone" /></div>
          <p>Profil ti je snažan u analitici. U CV dodaj mjerljiv rezultat s prakse i pokreni HR intervju kako bi uvježbao predstavljanje iskustva.</p>
          <button className="button button-primary" onClick={() => navigate("ai")}>Pitaj AI Career Coacha <ArrowRight /></button>
        </Card>
      </section>

      <section>
        <SectionHeading eyebrow="Prilike za tebe" title="Preporučeno prema tvom profilu" action="Pregledaj sve" onAction={() => navigate("breakpoint")} />
        <div className="opportunity-grid">
          {jobs.slice(0, 3).map((job) => (
            <OpportunityCard key={job.id} employer={job.employer} title={job.title} meta={`${job.location} · ${job.type}`} match={job.match} />
          ))}
        </div>
      </section>
    </div>
  );
}

function EmployerDashboard({ state, navigate }: { state: DemoState; navigate: (module: ModuleKey) => void }) {
  const shortlisted = Object.values(state.pipeline).filter((stage) => stage === "U užem izboru").length;
  return (
    <div className="page-stack">
      <section className="welcome-row">
        <div>
          <span className="eyebrow">Žito d.o.o. · Partner poslodavac</span>
          <h2>Dobri kandidati ne čekaju dugo.</h2>
          <p>AI je pronašao 8 novih kandidata koji odgovaraju vašim aktivnim oglasima.</p>
        </div>
        <button className="button button-primary" onClick={() => navigate("oglasi")}><Plus /> Objavi novu priliku</button>
      </section>
      <section className="metric-grid four">
        <MetricCard icon={<UsersThree />} label="Dostupni kandidati" value="126" note="+14 ovaj tjedan" />
        <MetricCard icon={<Briefcase />} label="Aktivni oglasi" value={`${state.createdAds.filter((ad) => ad.active).length}`} note="34 prijave" />
        <MetricCard icon={<VideoCamera />} label="Zakazani intervjui" value={`${state.scheduledInterviews.length}`} note="Online i fizički" />
        <MetricCard icon={<Star />} label="Prosječni Employer Fit" value="87%" note={`${shortlisted + 4} kandidata u užem izboru`} />
      </section>
      <section className="two-column wide-left">
        <Card title="AI preporučeni kandidati" action="Otvori Talent Radar" onAction={() => navigate("talenti")}>
          <div className="candidate-list compact">
            {candidates.map((candidate) => (
              <button className="candidate-row" key={candidate.id} onClick={() => navigate("talenti")}>
                <img src={candidate.image} alt={candidate.name} />
                <span><strong>{candidate.name}</strong><small>{candidate.study}</small></span>
                <span className="match-pill">{candidate.match}% match</span>
              </button>
            ))}
          </div>
        </Card>
        <Card title="Brzi pregled pipelinea">
          <div className="pipeline-summary">
            {["Prijavljen", "Pregledan", "Pozvan na intervju", "U užem izboru"].map((stage, index) => (
              <button key={stage} onClick={() => navigate("pipeline")}>
                <span>{[12, 8, 5, shortlisted + 4][index]}</span>
                <small>{stage}</small>
              </button>
            ))}
          </div>
        </Card>
      </section>
      <Card title="Učinak oglasa" action="Detaljna analitika" onAction={() => navigate("analitika")}>
        <MiniBarChart />
      </Card>
    </div>
  );
}

function MentorDashboard({ state, navigate }: { state: DemoState; navigate: (module: ModuleKey) => void }) {
  return (
    <div className="page-stack">
      <section className="welcome-row">
        <div>
          <span className="eyebrow">Mentor stručne prakse</span>
          <h2>Dobar dan, profesore Kovač.</h2>
          <p>{state.practice.submitted ? "Ivan Horvat poslao je novi zapis dnevnika na pregled." : "Svi trenutačni zapisi pregledani su."}</p>
        </div>
        <button className="button button-primary" onClick={() => navigate("dnevnici")}><ClipboardText /> Pregledaj dnevnike</button>
      </section>
      <section className="metric-grid four">
        <MetricCard icon={<Student />} label="Studenti" value="12" note="4 aktivne prakse" />
        <MetricCard icon={<ClipboardText />} label="Za pregled" value={state.practice.submitted && !state.practice.approved ? "1" : "0"} note="Današnji zapisi" />
        <MetricCard icon={<MapPin />} label="GPS potvrde" value="96%" note="Uredno evidentirano" />
        <MetricCard icon={<GraduationCap />} label="Evaluacije" value="3" note="Rok do 20.06." />
      </section>
      <Card title="Zapisi koji traže vašu pažnju">
        <div className="journal-preview">
          <img src="/assets/ivan-horvat.png" alt="Ivan Horvat" />
          <div>
            <strong>Ivan Horvat · Žito d.o.o.</strong>
            <p>{state.practice.description || "Student još nije poslao novi opis aktivnosti."}</p>
            <div className="inline-badges">
              <span className={state.practice.gps === "Lokacija potvrđena" ? "status success" : "status"}>{state.practice.gps}</span>
              <span className="status">{state.practice.imageName ? "Fotografija priložena" : "Bez fotografije"}</span>
            </div>
          </div>
          <button className="button button-secondary" onClick={() => navigate("dnevnici")}>Otvori zapis <ArrowRight /></button>
        </div>
      </Card>
    </div>
  );
}

function AlumniDashboard({
  state,
  navigate,
  setState,
  notify
}: {
  state: DemoState;
  navigate: (module: ModuleKey) => void;
  setState: (state: DemoState | ((current: DemoState) => DemoState)) => void;
  notify: (text: string) => void;
}) {
  return (
    <div className="page-stack">
      <section className="dashboard-hero alumni-hero">
        <div className="hero-user">
          <img src={state.alumniPhoto} alt="Ana Babić" />
          <div>
            <span className="eyebrow light-text">Alumni karijerni profil</span>
            <h2>Ana, tvoje iskustvo otvara nova vrata.</h2>
            <p>Tri posla imaju više od 85% podudarnosti s tvojim profilom.</p>
            <div className="hero-actions">
              <button className="button button-lime" onClick={() => navigate("poslovi")}><Briefcase /> Pregledaj poslove</button>
              <button className="button button-glass" onClick={() => navigate("cv")}><FileText /> Ažuriraj CV</button>
            </div>
          </div>
        </div>
        <label className="open-work-toggle">
          <span>{state.openToWork ? "Otvorena za nove prilike" : "Nisam otvorena za prilike"}</span>
          <input
            type="checkbox"
            checked={state.openToWork}
            onChange={(event) => {
              setState((current) => ({ ...current, openToWork: event.target.checked }));
              notify(event.target.checked ? "Status 'Otvorena za nove prilike' je uključen." : "Status dostupnosti je skriven.");
            }}
          />
          <i />
        </label>
      </section>
      <section className="metric-grid four">
        <MetricCard icon={<FileText />} label="CV status" value={`${state.cvVersions.length} verzije`} note={state.hiddenCv ? "Skriven poslodavcu" : "Vidljiv partnerima"} />
        <MetricCard icon={<Briefcase />} label="Preporučeni poslovi" value="3" note="Match iznad 85%" />
        <MetricCard icon={<GraduationCap />} label="Mentorstvo" value={state.mentorshipRequested ? "Aktivno" : "Dostupno"} note="2 pitanja studenata" />
        <MetricCard icon={<ShieldCheck />} label="Privacy Shield" value={state.privacyShield ? "Uključen" : "Isključen"} note="Podravka Agri" />
      </section>
      <section>
        <SectionHeading eyebrow="AI preporuke" title="Poslovi za sljedeći karijerni korak" action="Svi poslovi" onAction={() => navigate("poslovi")} />
        <div className="opportunity-grid">
          {jobs.map((job) => (
            <OpportunityCard key={job.id} employer={job.employer} title={job.title} meta={`${job.location} · ${job.type}`} match={job.match} />
          ))}
        </div>
      </section>
    </div>
  );
}

function AdminDashboard({ state, navigate }: { state: DemoState; navigate: (module: ModuleKey) => void }) {
  return (
    <div className="page-stack">
      <section className="welcome-row">
        <div>
          <span className="eyebrow">Pregled sustava · 14.06.2026.</span>
          <h2>FAZOS KOMPAS radi punim ritmom.</h2>
          <p>Aktivnost je 18% viša nego prošli mjesec. Otvorena su dva GDPR zahtjeva.</p>
        </div>
        <button className="button button-primary" onClick={() => navigate("analitika")}><ChartLineUp /> Otvori analitiku</button>
      </section>
      <section className="metric-grid four">
        <MetricCard icon={<UsersThree />} label="Praćeni korisnici" value="2.486" note="+118 ovaj mjesec" />
        <MetricCard icon={<Briefcase />} label="Zaposleni alumni" value="68%" note="Unutar 12 mjeseci" />
        <MetricCard icon={<Buildings />} label="Poslodavci alumni korisnika" value="86" note="31 grad i općina" />
        <MetricCard icon={<LockKey />} label="GDPR zahtjevi" value="2" note="Obrada unutar roka" />
      </section>
      <section className="two-column">
        <Card title="Aktivnost po modulima">
          <MiniBarChart />
        </Card>
        <Card title="Status sustava">
          <div className="system-list">
            {[
              ["Prijava i uloge", "Operativno"],
              ["CV generator", "Operativno"],
              ["AI Career Center", "Operativno"],
              ["Video razgovori", "Operativno"],
              ["GDPR servis", "Operativno"]
            ].map(([label, status]) => (
              <div key={label}><span><CheckCircle weight="fill" /> {label}</span><strong>{status}</strong></div>
            ))}
          </div>
        </Card>
      </section>
      <Card title="Nedavne aktivnosti" action="Pregled audit loga" onAction={() => navigate("analitika")}>
        <DataTable
          headers={["Vrijeme", "Korisnik", "Aktivnost", "Status"]}
          rows={[
            ["14.06. 12:42", "Ivan Horvat", "Generiran CV", "Uspješno"],
            ["14.06. 12:36", "Žito d.o.o.", "Pregled Candidate 360", "Evidentirano"],
            ["14.06. 12:14", "Ana Babić", "Promijenjena privola", "Evidentirano"],
            ["14.06. 11:58", "Marko Kovač", "Odobren dnevnik prakse", state.practice.approved ? "Uspješno" : "Demo zapis"]
          ]}
        />
      </Card>
    </div>
  );
}

function AdvisorDashboard({ navigate, notify }: { navigate: (module: ModuleKey) => void; notify: (text: string) => void }) {
  return (
    <div className="page-stack">
      <section className="welcome-row">
        <div>
          <span className="eyebrow">Centar za razvoj karijera</span>
          <h2>Prava podrška u pravom trenutku.</h2>
          <p>AI je izdvojio 18 studenata kojima bi ciljana intervencija mogla najviše pomoći.</p>
        </div>
        <button className="button button-primary" onClick={() => navigate("intervencije")}><GraduationCap /> Pregledaj intervencije</button>
      </section>
      <section className="metric-grid four">
        <MetricCard icon={<TrendUp />} label="Nizak readiness score" value="18" note="Prioritet za kontakt" />
        <MetricCard icon={<FileText />} label="Bez CV-a" value="43" note="-8 od prošlog tjedna" />
        <MetricCard icon={<Briefcase />} label="Bez prakse" value="67" note="2. i 3. godina" />
        <MetricCard icon={<CalendarCheck />} label="Konzultacije" value="7" note="Sljedećih 5 dana" />
      </section>
      <Card title="Preporučene intervencije">
        <div className="intervention-list">
          {[
            ["Luka Matić", "Score 29 · nema CV ni praksu", "Individualne konzultacije"],
            ["Petra Šarić", "Score 41 · profil 48%", "Radionica izrade CV-a"],
            ["Nikola Barić", "Score 46 · intervju nije završen", "AI intervju + povratna informacija"]
          ].map(([name, reason, action]) => (
            <div className="intervention-row" key={name}>
              <span className="avatar-initial">{name.split(" ").map((part) => part[0]).join("")}</span>
              <span><strong>{name}</strong><small>{reason}</small></span>
              <button className="button button-secondary" onClick={() => notify(`Preporuka "${action}" poslana je studentu ${name}.`)}>{action}</button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function ProfileView({
  role,
  state,
  setState,
  notify,
  navigate
}: {
  role: Role;
  state: DemoState;
  setState: (state: DemoState | ((current: DemoState) => DemoState)) => void;
  notify: (text: string) => void;
  navigate: (module: ModuleKey) => void;
}) {
  const isAlumni = role === "alumni";
  const photo = isAlumni ? state.alumniPhoto : state.studentPhoto;
  const name = isAlumni ? "Ana Babić" : "Ivan Horvat";
  const fileRef = useRef<HTMLInputElement>(null);

  const handlePhoto = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const value = String(reader.result);
      setState((current) => ({
        ...current,
        score: Math.min(100, current.score + (isAlumni ? 0 : 10)),
        [isAlumni ? "alumniPhoto" : "studentPhoto"]: value
      }));
      notify("Fotografija je uspješno spremljena i bit će uključena u vaš CV.");
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="page-stack">
      <section className="profile-header-card">
        <div className="profile-photo-wrap">
          <img src={photo} alt={name} />
          <button onClick={() => fileRef.current?.click()} aria-label="Promijeni fotografiju"><Camera weight="fill" /></button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(event) => handlePhoto(event.target.files?.[0])} />
        </div>
        <div className="profile-intro">
          <span className="eyebrow">{isAlumni ? "Alumni profil" : "Studentski profil"}</span>
          <h2>{name}</h2>
          <p>{isAlumni ? "Voditeljica projekata · Podravka Agri" : "Agroekonomika · 3. godina preddiplomskog studija"}</p>
          <div className="inline-badges">
            <span className="status success"><CheckCircle weight="fill" /> Identitet potvrđen</span>
            <span className="status"><Eye /> Profil vidljiv partnerima</span>
          </div>
        </div>
        <div className="profile-actions">
          <button className="button button-secondary" onClick={() => fileRef.current?.click()}><UploadSimple /> Promijeni fotografiju</button>
          <button
            className="button button-ghost danger"
            onClick={() => {
              setState((current) => ({
                ...current,
                [isAlumni ? "alumniPhoto" : "studentPhoto"]: ""
              }));
              notify("Profilna fotografija je uklonjena.");
            }}
          ><Trash /> Ukloni</button>
        </div>
      </section>

      <section className="two-column wide-left">
        <Card title="Osobni i profesionalni podaci">
          <div className="form-grid">
            <label>Ime i prezime<input defaultValue={name} /></label>
            <label>E-mail<input defaultValue={isAlumni ? "alumni@fazos.hr" : "student@fazos.hr"} /></label>
            <label>Telefon<input defaultValue="+385 91 555 0142" /></label>
            <label>Lokacija<input defaultValue={isAlumni ? "Koprivnica" : "Osijek"} /></label>
            <label className="span-two">Profesionalni sažetak<textarea defaultValue={isAlumni ? "Voditeljica projekata s iskustvom u agribiznisu, razvoju dobavljača i održivosti." : state.cvData.summary} /></label>
          </div>
          <div className="card-footer-actions">
            <button className="button button-primary" onClick={() => notify("Promjene profila su spremljene.")}><Check /> Spremi promjene</button>
          </div>
        </Card>
        <div className="side-stack">
          <Card title="Dovršenost profila">
            <div className="completion-ring"><span>82%</span></div>
            <p className="muted center">Dodajte još projekt i jednu preporuku za potpuno dovršen profil.</p>
          </Card>
          <Card title="Povezani dokumenti">
            <button className="document-link" onClick={() => navigate("cv")}><FilePdf /><span><strong>Europass CV</strong><small>{state.cvVersions[0]}</small></span><ArrowRight /></button>
            <button className="document-link" onClick={() => navigate("passport")}><IdentificationCard /><span><strong>Career Passport</strong><small>{state.passport.length} aktivnosti</small></span><ArrowRight /></button>
          </Card>
        </div>
      </section>
    </div>
  );
}

function CvView({
  role,
  state,
  setState,
  notify
}: {
  role: Role;
  state: DemoState;
  setState: (state: DemoState | ((current: DemoState) => DemoState)) => void;
  notify: (text: string) => void;
}) {
  const photo = role === "alumni" ? state.alumniPhoto : state.studentPhoto;
  const recordGeneratedVersion = (label: string) => {
    const date = new Intl.DateTimeFormat("hr-HR").format(new Date());
    setState((current) => ({
      ...current,
      score: Math.min(100, current.score + 3),
      xp: current.xp + 30,
      cvVersions: [`${label} · ${date}.`, ...current.cvVersions],
      notifications: [
        { id: `n-${Date.now()}`, text: `${label} uspješno je generiran iz Europass profila.`, read: false },
        ...current.notifications
      ]
    }));
  };

  return (
    <EuropassCvGenerator
      photo={photo}
      versions={state.cvVersions}
      notify={notify}
      onGenerated={recordGeneratedVersion}
    />
  );
}

function LegacyCvView({
  role,
  state,
  setState,
  notify
}: {
  role: Role;
  state: DemoState;
  setState: (state: DemoState | ((current: DemoState) => DemoState)) => void;
  notify: (text: string) => void;
}) {
  const [tab, setTab] = useState<"uredi" | "pregled" | "povijest" | "analiza">("uredi");
  const isAlumni = role === "alumni";
  const photo = isAlumni ? state.alumniPhoto : state.studentPhoto;
  const [analysis, setAnalysis] = useState(false);
  const [loading, setLoading] = useState(false);

  const setField = (field: keyof DemoState["cvData"], value: string) =>
    setState((current) => ({ ...current, cvData: { ...current.cvData, [field]: value } }));

  const generatePdf = () => {
    setLoading(true);
    window.setTimeout(() => {
      const doc = new jsPDF();
      doc.setFillColor(6, 60, 37);
      doc.rect(0, 0, 210, 42, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(23);
      doc.text(state.cvData.name, 18, 21);
      doc.setFontSize(10);
      doc.text("Europass zivotopis · FAZOS KOMPAS", 18, 30);
      doc.setTextColor(20, 35, 26);
      doc.setFontSize(12);
      let y = 55;
      [
        ["KONTAKT", `${state.cvData.email} | ${state.cvData.phone}`],
        ["PROFIL", state.cvData.summary],
        ["OBRAZOVANJE", state.cvData.education],
        ["ISKUSTVO", state.cvData.experience],
        ["VJESTINE", state.cvData.skills],
        ["JEZICI", state.cvData.languages],
        ["CERTIFIKATI", state.cvData.certificates],
        ["CAREER PASSPORT", state.passport.map((item) => item.title).join(" | ")]
      ].forEach(([title, text]) => {
        doc.setTextColor(0, 103, 54);
        doc.setFontSize(10);
        doc.text(title, 18, y);
        y += 7;
        doc.setTextColor(30, 40, 34);
        doc.setFontSize(11);
        const lines = doc.splitTextToSize(text, 170);
        doc.text(lines, 18, y);
        y += lines.length * 6 + 8;
      });
      doc.save(`Europass-CV-${state.cvData.name.replace(" ", "-")}.pdf`);
      const date = new Intl.DateTimeFormat("hr-HR").format(new Date());
      setState((current) => ({
        ...current,
        score: Math.min(100, current.score + 15),
        xp: current.xp + 120,
        cvVersions: [`Europass CV · ${date}.`, ...current.cvVersions],
        passport: [
          {
            id: `cv-${Date.now()}`,
            title: "Generiran Europass CV",
            description: "Nova verzija CV-a spremljena je u profesionalni profil.",
            date: `${date}.`,
            type: "CV"
          },
          ...current.passport
        ],
        notifications: [
          { id: `n-${Date.now()}`, text: "Vaš Europass CV je uspješno generiran.", read: false },
          ...current.notifications
        ]
      }));
      setLoading(false);
      setTab("pregled");
      notify("Vaš Europass CV je uspješno generiran.");
    }, 700);
  };

  return (
    <div className="page-stack">
      <section className="module-intro">
        <div>
          <span className="eyebrow">Europass CV generator</span>
          <h2>Vaša priča, jasno predstavljena.</h2>
          <p>Uredite podatke, pregledajte rezultat i preuzmite profesionalni PDF.</p>
        </div>
        <button className="button button-primary" onClick={generatePdf} disabled={loading}>
          {loading ? <SpinnerGap className="spin" /> : <FilePdf />} Generiraj Europass CV
        </button>
      </section>

      {isAlumni && (
        <div className="alumni-cv-banner">
          <FileArrowUp />
          <div><strong>Imate postojeći CV?</strong><span>Učitajte PDF ili DOCX i analizirajte ga pomoću AI-a.</span></div>
          <label className="button button-secondary">Učitaj CV<input type="file" accept=".pdf,.doc,.docx" hidden onChange={(event) => event.target.files?.[0] && notify(`CV "${event.target.files[0].name}" je učitan.`)} /></label>
        </div>
      )}

      <div className="tabs">
        <button className={tab === "uredi" ? "active" : ""} onClick={() => setTab("uredi")}><PencilSimple /> Uredi podatke</button>
        <button className={tab === "pregled" ? "active" : ""} onClick={() => setTab("pregled")}><Eye /> Pregled CV-a</button>
        <button className={tab === "povijest" ? "active" : ""} onClick={() => setTab("povijest")}><Clock /> Povijest</button>
        <button className={tab === "analiza" ? "active" : ""} onClick={() => setTab("analiza")}><Robot /> AI analiza</button>
      </div>

      {tab === "uredi" && (
        <Card title="Podaci za CV">
          <div className="form-grid">
            <label>Ime i prezime<input value={state.cvData.name} onChange={(event) => setField("name", event.target.value)} /></label>
            <label>E-mail<input value={state.cvData.email} onChange={(event) => setField("email", event.target.value)} /></label>
            <label>Telefon<input value={state.cvData.phone} onChange={(event) => setField("phone", event.target.value)} /></label>
            <label>Obrazovanje<input value={state.cvData.education} onChange={(event) => setField("education", event.target.value)} /></label>
            <label className="span-two">Profesionalni sažetak<textarea value={state.cvData.summary} onChange={(event) => setField("summary", event.target.value)} /></label>
            <label className="span-two">Praksa i radno iskustvo<textarea value={state.cvData.experience} onChange={(event) => setField("experience", event.target.value)} /></label>
            <label>Vještine<textarea value={state.cvData.skills} onChange={(event) => setField("skills", event.target.value)} /></label>
            <label>Jezici<textarea value={state.cvData.languages} onChange={(event) => setField("languages", event.target.value)} /></label>
            <label className="span-two">Certifikati i projekti<textarea value={state.cvData.certificates} onChange={(event) => setField("certificates", event.target.value)} /></label>
          </div>
          <div className="card-footer-actions">
            <button className="button button-secondary" onClick={() => notify("Podaci CV-a su spremljeni u profil.")}><Check /> Spremi u profil</button>
            <button className="button button-primary" onClick={() => setTab("pregled")}><Eye /> Pregledaj CV</button>
          </div>
        </Card>
      )}

      {tab === "pregled" && <CvPreview state={state} photo={photo} onDownload={generatePdf} />}

      {tab === "povijest" && (
        <Card title="Povijest generiranih CV-eva">
          <div className="history-list">
            {state.cvVersions.map((version, index) => (
              <div key={`${version}-${index}`}>
                <span className="file-icon"><FilePdf weight="duotone" /></span>
                <span><strong>{version}</strong><small>{index === 0 ? "Aktivna verzija" : "Arhivirana verzija"}</small></span>
                <button className="button button-secondary" onClick={generatePdf}><DownloadSimple /> Preuzmi</button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === "analiza" && (
        <Card title="AI analiza CV-a" className="analysis-card">
          {!analysis ? (
            <div className="analysis-empty">
              <div className="ai-orb"><Robot weight="duotone" /></div>
              <h3>Provjerite koliko je vaš CV uvjerljiv.</h3>
              <p>AI analizira jasnoću, relevantnost, ključne riječi i mjerljive rezultate.</p>
              <button className="button button-primary" onClick={() => { setAnalysis(true); notify("AI analiza CV-a je završena."); }}><Sparkle /> Analiziraj moj CV</button>
            </div>
          ) : (
            <div className="analysis-result">
              <div className="analysis-score"><strong>86</strong><span>/ 100</span><small>Vrlo dobar CV</small></div>
              <div className="analysis-points">
                <h3>Tri preporuke s najvećim učinkom</h3>
                <p><CheckCircle weight="fill" /> Dodajte mjerljiv rezultat uz praksu u Žitu.</p>
                <p><CheckCircle weight="fill" /> Istaknite Power BI u prvoj trećini CV-a.</p>
                <p><CheckCircle weight="fill" /> Sažetak skratite na tri usmjerene rečenice.</p>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

function CvPreview({ state, photo, onDownload }: { state: DemoState; photo: string; onDownload: () => void }) {
  return (
    <div className="cv-preview-wrap">
      <div className="cv-paper">
        <header>
          <img src={photo} alt={state.cvData.name} />
          <div><span>EUROPASS</span><h2>{state.cvData.name}</h2><p>{state.cvData.email} · {state.cvData.phone}</p></div>
        </header>
        <section><h3>O meni</h3><p>{state.cvData.summary}</p></section>
        <section><h3>Obrazovanje</h3><p>{state.cvData.education}</p></section>
        <section><h3>Praksa i iskustvo</h3><p>{state.cvData.experience}</p></section>
        <div className="cv-columns">
          <section><h3>Vještine</h3><p>{state.cvData.skills}</p></section>
          <section><h3>Jezici</h3><p>{state.cvData.languages}</p></section>
        </div>
        <section><h3>Career Passport</h3><div className="cv-passport">{state.passport.slice(0, 3).map((item) => <span key={item.id}>{item.title}</span>)}</div></section>
      </div>
      <aside className="preview-actions">
        <span className="status success"><CheckCircle weight="fill" /> Spreman za generiranje</span>
        <h3>Pregled dokumenta</h3>
        <p>Provjerite podatke prije preuzimanja. Generiranje dodaje novu verziju u povijest i Career Passport.</p>
        <button className="button button-primary button-full" onClick={onDownload}><DownloadSimple /> Generiraj i preuzmi PDF</button>
      </aside>
    </div>
  );
}

function PracticeView({
  state,
  setState,
  notify
}: {
  state: DemoState;
  setState: (state: DemoState | ((current: DemoState) => DemoState)) => void;
  notify: (text: string, type?: "success" | "info" | "warning") => void;
}) {
  const practice = state.practice;
  const setPractice = (patch: Partial<DemoState["practice"]>) =>
    setState((current) => ({ ...current, practice: { ...current.practice, ...patch } }));

  const checkIn = () => {
    setPractice({ checkedIn: true, gps: "Lokacija potvrđena" });
    notify("Lokacija dolaska je potvrđena. GPS se ne prati izvan check-ina.");
  };

  const checkOut = () => {
    if (!practice.checkedIn) {
      notify("Prvo napravite check-in.", "warning");
      return;
    }
    setPractice({ checkedOut: true });
    notify("Check-out je zabilježen u 16:02.");
  };

  const submit = () => {
    if (!practice.checkedIn || !practice.description || !practice.checkedOut) {
      notify("Za slanje mentoru dovršite check-in, opis aktivnosti i check-out.", "warning");
      return;
    }
    setState((current) => ({
      ...current,
      score: Math.min(100, current.score + 5),
      practice: { ...current.practice, submitted: true, saved: true },
      notifications: [
        { id: `n-${Date.now()}`, text: "Dnevnik je poslan mentoru na pregled.", read: false },
        ...current.notifications
      ]
    }));
    notify("Dnevnik je poslan mentoru.");
  };

  return (
    <div className="page-stack">
      <section className="module-intro">
        <div><span className="eyebrow">Stručna praksa · Žito d.o.o.</span><h2>Dnevnik stručne prakse</h2><p>Petak, 12.06.2026. · Dan 9 od 15</p></div>
        <span className={practice.approved ? "status success large-status" : practice.submitted ? "status warning large-status" : "status large-status"}>
          {practice.approved ? "Mentor je odobrio zapis" : practice.submitted ? "Čeka pregled mentora" : "Nacrt"}
        </span>
      </section>

      <section className="practice-status">
        <div className={practice.checkedIn ? "time-card complete" : "time-card"}>
          <span><MapPin weight="duotone" /></span>
          <div><small>DOLAZAK</small><strong>{practice.checkedIn ? "08:03" : "--:--"}</strong><p>{practice.gps}</p></div>
          <button className="button button-secondary" onClick={checkIn} disabled={practice.checkedIn}>{practice.checkedIn ? <><Check /> Evidentirano</> : "Napravi check-in"}</button>
        </div>
        <div className={practice.checkedOut ? "time-card complete" : "time-card"}>
          <span><Clock weight="duotone" /></span>
          <div><small>ODLAZAK</small><strong>{practice.checkedOut ? "16:02" : "--:--"}</strong><p>{practice.checkedOut ? "Ukupno 7 h 59 min" : "Još nije evidentirano"}</p></div>
          <button className="button button-secondary" onClick={checkOut} disabled={practice.checkedOut}>{practice.checkedOut ? <><Check /> Evidentirano</> : "Napravi check-out"}</button>
        </div>
      </section>

      <section className="two-column wide-left">
        <Card title="Dnevni zapis">
          <div className="stacked-form">
            <label>Opis aktivnosti<textarea placeholder="Opišite što ste danas radili..." value={practice.description} onChange={(event) => setPractice({ description: event.target.value })} /></label>
            <div className="form-grid">
              <label>Korišteni alati<input placeholder="npr. Excel, Power BI" value={practice.tools} onChange={(event) => setPractice({ tools: event.target.value })} /></label>
              <label>Naučene vještine<input placeholder="npr. analiza prodaje" value={practice.skills} onChange={(event) => setPractice({ skills: event.target.value })} /></label>
            </div>
            <label>Fotografije dana
              <span className="upload-box">
                <ImageIcon />
                <strong>{practice.imageName || "Dodajte fotografiju s prakse"}</strong>
                <small>Do 10 fotografija · JPG ili PNG</small>
                <input type="file" accept="image/*" onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    setPractice({ imageName: file.name });
                    notify("Fotografija je dodana u dnevnik prakse.");
                  }
                }} />
              </span>
            </label>
          </div>
          <div className="card-footer-actions">
            <button className="button button-secondary" onClick={() => { setPractice({ saved: true }); notify("Zapis dnevnika je spremljen."); }}><Check /> Spremi zapis</button>
            <button className="button button-primary" onClick={submit} disabled={practice.submitted}><PaperPlaneTilt /> {practice.submitted ? "Poslano mentoru" : "Pošalji mentoru"}</button>
          </div>
        </Card>
        <div className="side-stack">
          <Card title="Kalendar prakse">
            <div className="calendar-strip">
              {["08.", "09.", "10.", "11.", "12."].map((day, index) => <span className={index < 4 ? "done" : "today"} key={day}><small>{["PON", "UTO", "SRI", "ČET", "PET"][index]}</small><b>{day}</b>{index < 4 && <Check />}</span>)}
            </div>
          </Card>
          <Card title="Privatnost lokacije" className="privacy-note">
            <ShieldCheck weight="duotone" />
            <p>Lokacija se provjerava samo pri check-inu i check-outu. Nema stalnog praćenja.</p>
          </Card>
          {practice.mentorComment && <Card title="Komentar mentora"><p>{practice.mentorComment}</p></Card>}
        </div>
      </section>
    </div>
  );
}

function MentorJournalView({
  state,
  setState,
  notify
}: {
  state: DemoState;
  setState: (state: DemoState | ((current: DemoState) => DemoState)) => void;
  notify: (text: string) => void;
}) {
  const mentorJournals = [
    {
      id: "ivan",
      name: "Ivan Horvat",
      image: "/assets/ivan-horvat.png",
      employer: "Žito d.o.o.",
      study: "Agroekonomika",
      date: "12.06.2026.",
      hours: "7 h 59 min",
      gps: state.practice.gps === "Lokacija potvrđena" ? state.practice.gps : "Lokacija potvrđena",
      description: state.practice.description || "Analizirao sam prodajne podatke po kategorijama proizvoda, pripremio pregled odstupanja i s mentorom definirao preporuke za sljedeći tjedan.",
      tools: state.practice.tools || "Excel, Power BI",
      skills: state.practice.skills || "Analiza podataka, poslovna komunikacija",
      imageName: state.practice.imageName || "analiza-prodaje.jpg",
      status: state.practice.approved ? "Odobreno" : state.practice.submitted ? "Čeka pregled" : "Demo zapis za pregled"
    },
    {
      id: "lea",
      name: "Lea Marić",
      image: "/assets/ana-babic.png",
      employer: "Belje",
      study: "Biljna proizvodnja",
      date: "11.06.2026.",
      hours: "8 h 00 min",
      gps: "Lokacija potvrđena",
      description: "Provela sam uzorkovanje lista, evidentirala simptome bolesti i izradila GIS oznake za dijelove pokusnog polja.",
      tools: "GIS, laboratorijska oprema",
      skills: "Zaštita bilja, precizno bilježenje",
      imageName: "uzorkovanje-lista.jpg",
      status: "Čeka pregled"
    },
    {
      id: "luka",
      name: "Luka Matić",
      image: "/assets/ivan-horvat.png",
      employer: "OPG demo partner",
      study: "Animalne znanosti",
      date: "10.06.2026.",
      hours: "8 h 05 min",
      gps: "Lokacija djelomično potvrđena",
      description: "Pratio sam hranidbu peradi, usporedio dnevnu potrošnju i evidentirao temperaturu te vlagu u objektu.",
      tools: "Senzori, evidencijska tablica",
      skills: "Peradarstvo, kontrola uvjeta",
      imageName: "perad-kontrola.jpg",
      status: "Dopuna zatražena"
    }
  ];
  const [selectedId, setSelectedId] = useState("ivan");
  const [comment, setComment] = useState(state.practice.mentorComment);
  const [recommendation, setRecommendation] = useState(state.practice.finalRecommendation);
  const [scores, setScores] = useState<Record<string, number>>(state.practice.mentorScores);
  const [recommendCandidateId, setRecommendCandidateId] = useState("ivan");
  const [recommendRole, setRecommendRole] = useState("Junior analitičar u agribiznisu");
  const [recommendEmployer, setRecommendEmployer] = useState("Partnerski poslodavci FAZOS-a");
  const [recommendNote, setRecommendNote] = useState("Kandidat pokazuje visoku odgovornost, inicijativu i sposobnost primjene stručnog znanja u praksi.");
  const selectedJournal = mentorJournals.find((journal) => journal.id === selectedId) ?? mentorJournals[0];
  const recommendationCandidate = candidates.find((candidate) => candidate.id === recommendCandidateId) ?? candidates[0];
  const scoreLabels: Record<string, string> = {
    stručnost: "Stručnost i primjena znanja",
    inicijativa: "Inicijativa i samostalnost",
    odgovornost: "Odgovornost i točnost",
    komunikacija: "Profesionalna komunikacija",
    timskiRad: "Timski rad"
  };
  const average = Number((Object.values(scores).reduce((sum, value) => sum + value, 0) / Object.values(scores).length).toFixed(1));

  const chooseJournal = (id: string) => {
    setSelectedId(id);
    if (id === "ivan") {
      setComment(state.practice.mentorComment);
      setRecommendation(state.practice.finalRecommendation);
      setScores(state.practice.mentorScores);
    } else {
      setComment("");
      setRecommendation("");
      setScores({
        stručnost: id === "lea" ? 5 : 4,
        inicijativa: 4,
        odgovornost: 5,
        komunikacija: 4,
        timskiRad: 4
      });
    }
  };

  const saveEvaluation = () => {
    if (selectedId === "ivan") {
      setState((current) => ({
        ...current,
        practice: {
          ...current.practice,
          mentorComment: comment,
          mentorScores: scores,
          finalGrade: average,
          finalRecommendation: recommendation
        }
      }));
    }
    notify(`Ocjena ${average.toLocaleString("hr-HR")} i mentorski komentar spremljeni su za studenta ${selectedJournal.name}.`);
  };

  const approve = () => {
    if (selectedId !== "ivan") {
      notify(`Zapis studenta ${selectedJournal.name} odobren je s ocjenom ${average.toLocaleString("hr-HR")}.`);
      return;
    }
    setState((current) => ({
      ...current,
      score: Math.min(100, current.score + (current.practice.approved ? 0 : 15)),
      practice: {
        ...current.practice,
        submitted: true,
        approved: true,
        mentorComment: comment || "Zapis je uredan i jasno opisuje ostvarene ishode.",
        mentorScores: scores,
        finalGrade: average,
        finalRecommendation: recommendation || "Preporučujem nastavak razvoja analitičkih i prezentacijskih kompetencija."
      },
      passport: current.practice.approved
        ? current.passport
        : [
            {
              id: `practice-${Date.now()}`,
              title: "Odobren dan stručne prakse",
              description: `Žito d.o.o. · 7 h 59 min · mentorska ocjena ${average.toLocaleString("hr-HR")}`,
              date: "12.06.2026.",
              type: "Praksa"
            },
            ...current.passport
          ],
      notifications: [
        { id: `n-${Date.now()}`, text: `Mentor je odobrio zapis dnevnika prakse ocjenom ${average.toLocaleString("hr-HR")}.`, read: false },
        ...current.notifications
      ]
    }));
    notify(`Mentor je odobrio zapis dnevnika prakse ocjenom ${average.toLocaleString("hr-HR")}.`);
  };

  const submitJobRecommendation = () => {
    if (!recommendRole.trim() || !recommendNote.trim()) {
      notify("Unesite ciljanu poziciju i obrazloženje preporuke.");
      return;
    }
    setState((current) => ({
      ...current,
      mentorRecommendations: [
        {
          id: `recommendation-${Date.now()}`,
          candidateId: recommendationCandidate.id,
          candidateName: recommendationCandidate.name,
          targetRole: recommendRole,
          employer: recommendEmployer || "Partnerski poslodavci FAZOS-a",
          note: recommendNote,
          status: "Poslano Uredu za transfer tehnologija i inovacija"
        },
        ...current.mentorRecommendations
      ],
      notifications: [
        {
          id: `n-${Date.now()}`,
          text: `Mentor je preporučio kandidata ${recommendationCandidate.name} za poziciju ${recommendRole}.`,
          read: false
        },
        ...current.notifications
      ]
    }));
    notify(`Preporuka za kandidata ${recommendationCandidate.name} uspješno je poslana.`);
  };

  return (
    <div className="page-stack">
      <section className="module-intro">
        <div><span className="eyebrow">Mentorski centar prakse</span><h2>Pregled, ocjenjivanje i završna evaluacija.</h2><p>Odaberite studenta, pregledajte dokaz rada i vrednujte ostvarene kompetencije.</p></div>
        <span className="status warning large-status">{mentorJournals.filter((journal) => journal.status.includes("Čeka") || journal.status.includes("Demo")).length} zapisa za pregled</span>
      </section>
      <section className="mentor-workbench">
        <aside className="mentor-journal-list">
          <div className="mentor-journal-list-heading"><strong>Dnevnici studenata</strong><span>{mentorJournals.length} aktivna</span></div>
          {mentorJournals.map((journal) => (
            <button className={selectedId === journal.id ? "active" : ""} key={journal.id} onClick={() => chooseJournal(journal.id)}>
              <img src={journal.image} alt={journal.name} />
              <span><strong>{journal.name}</strong><small>{journal.employer} · {journal.date}</small><em>{journal.status}</em></span>
              <ArrowRight />
            </button>
          ))}
        </aside>
        <div className="mentor-journal-detail">
          <Card title="Dnevni zapis studenta">
            <div className="journal-detail-header">
              <img src={selectedJournal.image} alt={selectedJournal.name} />
              <div><strong>{selectedJournal.name}</strong><span>{selectedJournal.employer} · {selectedJournal.study} · {selectedJournal.date}</span></div>
              <span className={selectedJournal.gps === "Lokacija potvrđena" ? "status success" : "status warning"}><MapPin weight="fill" /> {selectedJournal.gps}</span>
            </div>
            <div className="journal-content">
              <div className="journal-evidence-strip"><span><Clock /> {selectedJournal.hours}</span><span><CheckCircle /> Check-in i check-out</span><span><ImageIcon /> Fotografija priložena</span></div>
              <h4>Opis aktivnosti</h4><p>{selectedJournal.description}</p>
              <div className="detail-grid"><div><small>ALATI</small><strong>{selectedJournal.tools}</strong></div><div><small>NAUČENE VJEŠTINE</small><strong>{selectedJournal.skills}</strong></div></div>
              <div className="practice-image"><img src={selectedJournal.image} alt="Fotografija s prakse" /><span><ImageIcon /> {selectedJournal.imageName}</span></div>
            </div>
          </Card>
          <Card title="Ocjenjivanje kompetencija">
            <div className="evaluation-header">
              <div><span className="eyebrow">Automatski prosjek</span><strong>{average.toLocaleString("hr-HR")} / 5,0</strong></div>
              <span className={average >= 4.5 ? "status success" : "status"}>{average >= 4.5 ? "Izvrstan napredak" : "Dobar napredak"}</span>
            </div>
            <div className="evaluation-grid">
              {Object.entries(scoreLabels).map(([key, label]) => (
                <label key={key}>
                  <span>{label}<b>{scores[key]}</b></span>
                  <input type="range" min="1" max="5" step="1" value={scores[key]} onChange={(event) => setScores((current) => ({ ...current, [key]: Number(event.target.value) }))} />
                  <small><i>1</i><i>2</i><i>3</i><i>4</i><i>5</i></small>
                </label>
              ))}
            </div>
            <div className="stacked-form mentor-comments">
              <label>Komentar studentu<textarea value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Objasnite što je student napravio dobro i što treba poboljšati..." /></label>
              <label>Završna preporuka<textarea value={recommendation} onChange={(event) => setRecommendation(event.target.value)} placeholder="Preporuka za daljnji razvoj ili budućeg poslodavca..." /></label>
            </div>
            <div className="card-footer-actions mentor-decision-actions">
              <button className="button button-ghost" onClick={() => notify(`Zahtjev za dopunu poslan je studentu ${selectedJournal.name}.`)}><PencilSimple /> Zatraži dopunu</button>
              <button className="button button-secondary" onClick={saveEvaluation}><Check /> Spremi evaluaciju</button>
              <button className="button button-primary" onClick={approve}><CheckCircle /> Odobri zapis i ocjenu</button>
            </div>
          </Card>
        </div>
        <aside className="mentor-summary-column">
          <Card title="Sažetak prakse">
            <div className="mentor-practice-summary">
              <div><small>STUDENT</small><strong>{selectedJournal.name}</strong></div>
              <div><small>POSLODAVAC</small><strong>{selectedJournal.employer}</strong></div>
              <div><small>UKUPNO SATI</small><strong>{selectedJournal.id === "ivan" ? "72 / 120 h" : selectedJournal.id === "lea" ? "64 / 80 h" : "96 / 120 h"}</strong></div>
              <div><small>PROSJEČNA OCJENA</small><strong>{average.toLocaleString("hr-HR")} / 5,0</strong></div>
            </div>
          </Card>
          <Card title="Vidljivost evaluacije" className="privacy-note">
            <ShieldCheck weight="duotone" />
            <p>Student vidi komentar i ocjenu. Poslodavac evaluaciju i dnevnik vidi samo nakon posebne privole kandidata.</p>
          </Card>
          {selectedId === "ivan" && state.practice.approved && (
            <Card title="Status zapisa">
              <span className="status success"><CheckCircle /> Odobreno i spremljeno u Career Passport</span>
            </Card>
          )}
        </aside>
      </section>
      <Card title="Preporuka studenta ili alumnija za posao">
        <div className="mentor-recommendation-layout">
          <div className="mentor-recommendation-form">
            <div className="form-grid">
              <label>Kandidat<select value={recommendCandidateId} onChange={(event) => setRecommendCandidateId(event.target.value)}>{candidates.map((candidate) => <option value={candidate.id} key={candidate.id}>{candidate.name} · {candidate.userType} · {candidate.studyProgram}</option>)}</select></label>
              <label>Ciljana pozicija<input value={recommendRole} onChange={(event) => setRecommendRole(event.target.value)} /></label>
              <label className="span-two">Poslodavac ili skupina poslodavaca<input value={recommendEmployer} onChange={(event) => setRecommendEmployer(event.target.value)} /></label>
              <label className="span-two">Obrazloženje mentora<textarea value={recommendNote} onChange={(event) => setRecommendNote(event.target.value)} /></label>
            </div>
            <div className="card-footer-actions">
              <button className="button button-primary" onClick={submitJobRecommendation}><PaperPlaneTilt /> Pošalji preporuku Uredu</button>
            </div>
          </div>
          <aside className="recommendation-candidate-summary">
            <img src={recommendationCandidate.image} alt={recommendationCandidate.name} />
            <span className="status success">{recommendationCandidate.userType}</span>
            <h3>{recommendationCandidate.name}</h3>
            <p>{recommendationCandidate.studyProgram} · readiness {recommendationCandidate.score}</p>
            <div className="skill-tags">{recommendationCandidate.skills.slice(0, 3).map((item) => <span key={item}>{item}</span>)}</div>
          </aside>
        </div>
        {state.mentorRecommendations.length > 0 && (
          <div className="recommendation-history">
            <h4>Poslane preporuke</h4>
            {state.mentorRecommendations.slice(0, 3).map((item) => (
              <div key={item.id}><CheckCircle weight="fill" /><span><strong>{item.candidateName}</strong><small>{item.targetRole} · {item.employer}</small></span><em>{item.status}</em></div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function AiCenter({
  state,
  setState,
  notify,
  role
}: {
  state: DemoState;
  setState: (state: DemoState | ((current: DemoState) => DemoState)) => void;
  notify: (text: string, type?: "success" | "info" | "warning") => void;
  role: Role;
}) {
  const [mode, setMode] = useState<"coach" | "intervju" | "speed">("coach");
  const [coachMessages, setCoachMessages] = useState<{ from: "ai" | "user"; text: string }[]>([
    { from: "ai", text: `Bok ${role === "alumni" ? "Ana" : "Ivane"}! Ja sam tvoj AI Career Coach. Kako ti mogu pomoći?` }
  ]);
  const [coachInput, setCoachInput] = useState("");
  const [started, setStarted] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [answer, setAnswer] = useState("");
  const [finished, setFinished] = useState(false);
  const [employer, setEmployer] = useState("Žito");
  const [interviewType, setInterviewType] = useState("HR intervju");

  const questions = mode === "speed" ? speedQuestions : interviewQuestions;

  const sendCoach = (prompt?: string) => {
    const text = prompt || coachInput.trim();
    if (!text) return;
    const lower = text.toLowerCase();
    let response = "Preporučujem da prvo definirate cilj, zatim odaberete jednu konkretnu aktivnost u KOMPAS-u i nakon nje provjerite svoj Career Readiness Score.";
    if (lower.includes("cv")) response = "Za bolji CV istaknite mjerljive rezultate, prilagodite sažetak ciljanoj ulozi i dodajte Career Passport aktivnosti koje potvrđuju vaše kompetencije.";
    if (lower.includes("praksa")) response = "Prema vašem profilu najbolje odgovaraju prakse iz agroanalitike i razvoja poslovanja. Žito i Belje trenutačno imaju visoku podudarnost.";
    if (lower.includes("razgovor") || lower.includes("intervju")) response = "Pripremite odgovor u strukturi situacija – zadatak – akcija – rezultat. Zatim pokrenite AI intervju i uvježbajte odgovor naglas.";
    setCoachMessages((messages) => [...messages, { from: "user", text }, { from: "ai", text: response }]);
    setCoachInput("");
  };

  const startSimulation = () => {
    setStarted(true);
    setFinished(false);
    setQuestionIndex(0);
    setAnswers([]);
    notify(`${mode === "speed" ? "AI Speed Dating" : "AI intervju"} s tvrtkom ${employer} je pokrenut.`, "info");
  };

  const sendAnswer = () => {
    if (!answer.trim()) {
      notify("Upišite odgovor prije nastavka.", "warning");
      return;
    }
    setAnswers((items) => [...items, answer.trim()]);
    setAnswer("");
    if (questionIndex < questions.length - 1) {
      setQuestionIndex((index) => index + 1);
    } else {
      finishSimulation();
    }
  };

  const finishSimulation = () => {
    setFinished(true);
    setStarted(false);
    const isSpeed = mode === "speed";
    setState((current) => ({
      ...current,
      score: Math.min(100, current.score + (isSpeed ? 5 : 15)),
      xp: current.xp + (isSpeed ? 80 : 120),
      aiInterviewDone: isSpeed ? current.aiInterviewDone : true,
      speedDatingDone: isSpeed ? true : current.speedDatingDone,
      passport: [
        {
          id: `ai-${Date.now()}`,
          title: isSpeed ? `AI Speed Dating · ${employer}` : `AI intervju · ${employer}`,
          description: isSpeed ? "Match Score 87% · Fit Score 84%" : "Ukupna ocjena 84/100 · komunikacija 88",
          date: "14.06.2026.",
          type: isSpeed ? "Speed Dating" : "AI intervju"
        },
        ...current.passport
      ]
    }));
    notify(isSpeed ? "AI Speed Dating simulacija je završena. Rezultat je spremljen u Career Passport." : "AI intervju je završen i spremljen u Career Passport.");
  };

  return (
    <div className="page-stack">
      <section className="module-intro">
        <div><span className="eyebrow">AI Career Center</span><h2>Vježbaj sigurno. Nastupi spremno.</h2><p>Personalizirana karijerna podrška na hrvatskom jeziku.</p></div>
        <span className="ai-live"><span /> Mock AI servis aktivan</span>
      </section>
      <div className="feature-tabs">
        <button className={mode === "coach" ? "active" : ""} onClick={() => setMode("coach")}><Robot /> AI Career Coach</button>
        <button className={mode === "intervju" ? "active" : ""} onClick={() => { setMode("intervju"); setStarted(false); setFinished(false); }}><ChatCircleDots /> AI intervju</button>
        <button className={mode === "speed" ? "active" : ""} onClick={() => { setMode("speed"); setStarted(false); setFinished(false); }}><Clock /> AI Speed Dating</button>
      </div>

      {mode === "coach" ? (
        <section className="ai-chat-layout">
          <div className="chat-card">
            <div className="chat-header"><div className="ai-avatar"><Robot weight="duotone" /></div><div><strong>KOMPAS AI Career Coach</strong><span>Aktivan sada</span></div></div>
            <div className="chat-messages">
              {coachMessages.map((message, index) => <div key={index} className={`message ${message.from}`}><p>{message.text}</p><small>{message.from === "ai" ? "KOMPAS AI" : "Vi"} · 12:{40 + index}</small></div>)}
            </div>
            <form className="chat-input" onSubmit={(event) => { event.preventDefault(); sendCoach(); }}>
              <input value={coachInput} onChange={(event) => setCoachInput(event.target.value)} placeholder="Postavite pitanje o svojoj karijeri..." />
              <button type="submit"><PaperPlaneTilt weight="fill" /></button>
            </form>
          </div>
          <aside className="prompt-panel">
            <h3>Česta pitanja</h3>
            {["Kako poboljšati CV?", "Koja praksa odgovara mom profilu?", "Kako se pripremiti za razgovor?", "Kako povećati Career Readiness Score?"].map((prompt) => <button key={prompt} onClick={() => sendCoach(prompt)}>{prompt}<ArrowRight /></button>)}
          </aside>
        </section>
      ) : (
        <section className="simulation-layout">
          {!started && !finished && (
            <Card title={mode === "speed" ? "Postavke Speed Dating simulacije" : "Postavke AI intervjua"}>
              <div className="simulation-setup">
                <div className="form-grid">
                  <label>Poslodavac<select value={employer} onChange={(event) => setEmployer(event.target.value)}>{employers.map((item) => <option key={item.name}>{item.name}</option>)}</select></label>
                  <label>{mode === "speed" ? "Trajanje" : "Vrsta intervjua"}<select value={mode === "speed" ? interviewType : interviewType} onChange={(event) => setInterviewType(event.target.value)}>
                    {(mode === "speed" ? ["3 minute", "5 minuta", "10 minuta"] : ["Razgovor za stručnu praksu", "Razgovor za prvi posao", "HR intervju", "Stručni intervju", "Razgovor s direktorom"]).map((item) => <option key={item}>{item}</option>)}
                  </select></label>
                </div>
                <div className="simulation-illustration"><Robot weight="duotone" /><p>AI preuzima ulogu HR predstavnika tvrtke {employer} i vodi razgovor pitanje po pitanje.</p></div>
                <button className="button button-primary" onClick={startSimulation}><Sparkle /> Započni simulaciju</button>
              </div>
            </Card>
          )}
          {started && (
            <div className="interview-chat">
              <div className="interview-progress"><span>Pitanje {questionIndex + 1} od {questions.length}</span><div><i style={{ width: `${((questionIndex + 1) / questions.length) * 100}%` }} /></div><button className="text-button" onClick={finishSimulation}>Završi ranije</button></div>
              <div className="interviewer">
                <img src="/assets/hr-predstavnica.png" alt="HR predstavnica" />
                <div><strong>Marina · {employer}</strong><span>AI simulacija · {interviewType}</span></div>
              </div>
              <div className="interview-question"><ChatCircleDots weight="fill" /><p>{questions[questionIndex]}</p></div>
              {answers.length > 0 && <div className="answers-log">{answers.map((item, index) => <p key={index}><span>Vaš odgovor {index + 1}</span>{item}</p>)}</div>}
              <label className="answer-box">Odgovorite na pitanje<textarea value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Upišite odgovor kao da ste na stvarnom razgovoru..." /><button className="button button-primary" onClick={sendAnswer}>{questionIndex === questions.length - 1 ? "Završi i analiziraj" : "Pošalji i nastavi"} <ArrowRight /></button></label>
            </div>
          )}
          {finished && <InterviewReport speed={mode === "speed"} employer={employer} onRestart={startSimulation} />}
        </section>
      )}
    </div>
  );
}

function InterviewReport({ speed, employer, onRestart }: { speed: boolean; employer: string; onRestart: () => void }) {
  return (
    <Card title={speed ? "Rezultat AI Speed Datinga" : "Izvještaj AI intervjua"} className="report-card">
      <div className="report-header">
        <div className="report-score"><strong>{speed ? "87" : "84"}</strong><span>{speed ? "% Match Score" : "/ 100 ukupno"}</span></div>
        <div><span className="eyebrow">{employer}</span><h3>{speed ? "Odlična početna podudarnost" : "Vrlo uvjerljiv nastup"}</h3><p>{speed ? "Vaše iskustvo i motivacija dobro odgovaraju kulturi i ulozi." : "Odgovori su bili strukturirani i relevantni. Najviše prostora za napredak je u poznavanju poslodavca."}</p></div>
      </div>
      <div className="score-bars">
        {(speed ? [["Fit Score", 84], ["Motivacija", 92], ["Relevantnost", 86], ["Jasnoća", 88]] : [["Komunikacija", 88], ["Stručna relevantnost", 82], ["Motivacija", 91], ["Samopouzdanje", 80], ["Poznavanje poslodavca", 72]]).map(([label, value]) => <div key={String(label)}><span>{label}<b>{value}</b></span><i><em style={{ width: `${value}%` }} /></i></div>)}
      </div>
      <div className="report-tip"><Sparkle weight="fill" /><p><strong>Sljedeći korak:</strong> Istražite dva aktualna projekta tvrtke {employer} i pripremite jedno pitanje o tome kako tim mjeri uspjeh.</p></div>
      <div className="card-footer-actions"><button className="button button-secondary" onClick={onRestart}>Ponovi simulaciju</button><button className="button button-primary"><CheckCircle /> Spremljeno u Career Passport</button></div>
    </Card>
  );
}

function VideoRoom({
  role,
  state,
  setState,
  notify
}: {
  role: Role;
  state: DemoState;
  setState: (state: DemoState | ((current: DemoState) => DemoState)) => void;
  notify: (text: string) => void;
}) {
  const [camera, setCamera] = useState(true);
  const [microphone, setMicrophone] = useState(true);
  const [ended, setEnded] = useState(false);
  const [seconds, setSeconds] = useState(183);
  const [messages, setMessages] = useState<string[]>(["Drago mi je da smo se upoznali. Možemo početi kada ste spremni."]);
  const [message, setMessage] = useState("");
  const [notes, setNotes] = useState("Kandidat jasno opisuje iskustvo s analizom podataka.");

  useEffect(() => {
    if (ended) return;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [ended]);

  const time = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  const endCall = () => {
    setEnded(true);
    setState((current) => ({
      ...current,
      videoDone: true,
      score: Math.min(100, current.score + 5)
    }));
    notify("Razgovor je završen. Sažetak je spreman.");
  };

  const savePassport = () => {
    setState((current) => ({
      ...current,
      passport: [
        {
          id: `video-${Date.now()}`,
          title: "Video razgovor · Žito",
          description: `Trajanje ${time} · dogovoren nastavak selekcije`,
          date: "14.06.2026.",
          type: "Video razgovor"
        },
        ...current.passport
      ]
    }));
    notify("Video razgovor je spremljen u Career Passport.");
  };

  if (ended) {
    return (
      <div className="page-stack">
        <section className="call-summary">
          <span className="summary-icon"><CheckCircle weight="fill" /></span>
          <span className="eyebrow">Razgovor završen</span>
          <h2>Hvala na razgovoru.</h2>
          <p>Sažetak i dogovoreni sljedeći koraci spremni su za pregled.</p>
          <div className="summary-metrics"><div><small>TRAJANJE</small><strong>{time}</strong></div><div><small>SUGOVORNIK</small><strong>Marina · Žito</strong></div><div><small>STATUS</small><strong>Sljedeći krug</strong></div></div>
        </section>
        <section className="two-column">
          <Card title="AI sažetak razgovora">
            <p>Kandidat je jasno predstavio motivaciju za agroanalitiku, naveo relevantno iskustvo s prakse i postavio dobro pitanje o radu tima. Poslodavac će poslati praktični zadatak do 16.06.2026.</p>
          </Card>
          <Card title="Dogovoreni sljedeći koraci">
            <div className="task-list"><Task done title="Žito šalje praktični zadatak" meta="Do 16.06.2026." /><Task done={false} title="Kandidat vraća analizu" meta="Rok 19.06.2026." /></div>
          </Card>
        </section>
        <div className="center-actions">
          <button className="button button-secondary" onClick={() => notify("Zahvalna poruka poslana je HR predstavnici.")}><PaperPlaneTilt /> Pošalji zahvalnu poruku</button>
          <button className="button button-primary" onClick={savePassport}><IdentificationCard /> Spremi u Career Passport</button>
        </div>
      </div>
    );
  }

  return (
    <div className="video-page">
      <div className="video-topline">
        <div><span className="live-dot" /> Razgovor u tijeku · Junior analitičar agro tržišta</div>
        <strong>{time}</strong>
        <span className="connection"><i /> Veza stabilna</span>
      </div>
      <div className="video-layout">
        <section className="video-stage">
          <div className={camera ? "video-tile main-video" : "video-tile main-video camera-off"}>
            {camera ? <img src={role === "poslodavac" ? "/assets/ivan-horvat.png" : "/assets/hr-predstavnica.png"} alt="Sugovornik" /> : <div className="camera-placeholder"><UserCircle /><span>Kamera isključena</span></div>}
            <span className="video-name">{role === "poslodavac" ? "Ivan Horvat · Kandidat" : "Marina Jurić · Žito"}</span>
          </div>
          <div className="video-tile self-video">
            <img src={role === "poslodavac" ? "/assets/hr-predstavnica.png" : "/assets/ivan-horvat.png"} alt="Vi" />
            <span className="video-name">Vi</span>
          </div>
          <div className="video-controls">
            <button className={microphone ? "" : "off"} onClick={() => { setMicrophone((value) => !value); notify(microphone ? "Mikrofon isključen." : "Mikrofon uključen."); }}>{microphone ? <Microphone /> : <MicrophoneSlash />}<span>{microphone ? "Mikrofon" : "Uključi mikrofon"}</span></button>
            <button className={camera ? "" : "off"} onClick={() => { setCamera((value) => !value); notify(camera ? "Kamera isključena." : "Kamera uključena."); }}>{camera ? <Camera /> : <CameraSlash />}<span>{camera ? "Kamera" : "Uključi kameru"}</span></button>
            <button className="hangup" onClick={endCall}><PhoneDisconnect weight="fill" /><span>Završi razgovor</span></button>
          </div>
        </section>
        <aside className="video-sidebar">
          <div className="video-tabs"><button className="active">Chat</button><button>Bilješke</button></div>
          <div className="video-chat">
            {messages.map((item, index) => <div className={index % 2 ? "video-message mine" : "video-message"} key={index}><p>{item}</p><small>{index % 2 ? "Vi" : "Marina"} · 12:{42 + index}</small></div>)}
          </div>
          <form className="chat-input compact" onSubmit={(event) => { event.preventDefault(); if (!message.trim()) return; setMessages((items) => [...items, message]); setMessage(""); notify("Poruka je poslana."); }}>
            <input value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Napišite poruku..." /><button><PaperPlaneTilt weight="fill" /></button>
          </form>
          <label className="notes-box">Bilješke razgovora<textarea value={notes} onChange={(event) => setNotes(event.target.value)} /><button onClick={() => notify("Bilješke razgovora su spremljene.")}>Spremi bilješke</button></label>
        </aside>
      </div>
    </div>
  );
}

function PassportView({ role, state, notify }: { role: Role; state: DemoState; notify: (text: string) => void }) {
  const isAlumni = role === "alumni";
  const account = accounts[isAlumni ? "alumni" : "student"];
  const contact = isAlumni
    ? {
        firstName: "Ana",
        lastName: "Babić",
        phone: "+385 91 555 0102",
        email: account.email,
        title: "FAZOS alumni · Agroekonomika",
        organization: "FAZOS Alumni Connect",
        city: "Koprivnica",
        url: "https://www.fazos.unios.hr"
      }
    : {
        firstName: "Ivan",
        lastName: "Horvat",
        phone: "+385 91 555 0101",
        email: account.email,
        title: "Student agroekonomike · 3. godina",
        organization: "Fakultet agrobiotehničkih znanosti Osijek",
        city: "Osijek",
        url: "https://www.fazos.unios.hr"
      };
  const fullName = `${contact.firstName} ${contact.lastName}`;
  const vCard = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${contact.lastName};${contact.firstName};;;`,
    `FN:${fullName}`,
    `ORG:${contact.organization}`,
    `TITLE:${contact.title}`,
    `TEL;TYPE=CELL:${contact.phone}`,
    `EMAIL;TYPE=INTERNET:${contact.email}`,
    `ADR;TYPE=WORK:;;FAZOS;${contact.city};;;Hrvatska`,
    `URL:${contact.url}`,
    "NOTE:Kontakt podijeljen putem FAZOS KOMPAS digitalne vizitke.",
    "END:VCARD"
  ].join("\r\n");
  const contactFilename = `${fullName.replace(/\s+/g, "-")}-FAZOS-kontakt.vcf`;

  const downloadContact = () => {
    const url = URL.createObjectURL(new Blob([vCard], { type: "text/vcard;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = contactFilename;
    link.click();
    URL.revokeObjectURL(url);
    notify("Kontakt vizitka je otvorena za dodavanje u imenik mobilnog telefona.");
  };

  const shareContact = async () => {
    const file = new File([vCard], contactFilename, { type: "text/vcard" });
    if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
      try {
        await navigator.share({
          title: `FAZOS kontakt · ${fullName}`,
          text: `${fullName} · ${contact.title}`,
          files: [file]
        });
        notify("Digitalna vizitka je podijeljena.");
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        downloadContact();
        return;
      }
    }
    downloadContact();
  };

  const download = () => {
    const doc = new jsPDF();
    doc.setFillColor(6, 60, 37);
    doc.rect(0, 0, 210, 45, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.text("CAREER PASSPORT", 18, 23);
    doc.setFontSize(11);
    doc.text(`${fullName} · FAZOS KOMPAS`, 18, 33);
    let y = 60;
    state.passport.forEach((item) => {
      doc.setTextColor(0, 103, 54);
      doc.setFontSize(12);
      doc.text(item.title, 18, y);
      doc.setTextColor(50, 60, 54);
      doc.setFontSize(10);
      doc.text(`${item.date} | ${item.type}`, 18, y + 6);
      doc.text(doc.splitTextToSize(item.description, 170), 18, y + 13);
      y += 30;
    });
    doc.save(`Career-Passport-${fullName.replace(/\s+/g, "-")}.pdf`);
    notify("Career Passport PDF je preuzet.");
  };

  return (
    <div className="page-stack">
      <section className="passport-hero">
        <div><span className="eyebrow light-text">Digitalni trag razvoja</span><h2>Career Passport</h2><p>Provjerene aktivnosti, iskustva i postignuća koja pokazuju više od ocjena.</p></div>
        <div className="passport-actions"><button className="button button-glass" onClick={() => notify("Sigurna poveznica za poslodavca kopirana je u međuspremnik.")}><Eye /> Podijeli s poslodavcem</button><button className="button button-lime" onClick={download}><DownloadSimple /> Preuzmi PDF</button></div>
      </section>
      <section className="passport-summary">
        <div><Trophy weight="duotone" /><span><strong>{state.xp} XP</strong><small>Razina 4 · Istraživač</small></span></div>
        <div><IdentificationCard weight="duotone" /><span><strong>{state.passport.length} aktivnosti</strong><small>3 vrste iskustva</small></span></div>
        <div><ShieldCheck weight="duotone" /><span><strong>Provjeren profil</strong><small>FAZOS potvrda</small></span></div>
      </section>
      <section>
        <SectionHeading eyebrow="QR vizitka" title="Dodavanje kontakta jednim skeniranjem" />
        <div className="digital-business-card">
          <div className="business-card-identity">
            <img src={isAlumni ? state.alumniPhoto : state.studentPhoto} alt={fullName} />
            <div>
              <span className="eyebrow">FAZOS KOMPAS kontakt</span>
              <h3>{fullName}</h3>
              <p>{contact.title}</p>
              <div className="business-card-details">
                <span><Envelope /> {contact.email}</span>
                <span><Phone /> {contact.phone}</span>
                <span><MapPin /> {contact.city}</span>
              </div>
              <div className="business-card-actions">
                <button className="button button-primary" onClick={downloadContact}><AddressBook /> Dodaj u kontakte</button>
                <button className="button button-secondary" onClick={shareContact}><PaperPlaneTilt /> Podijeli vizitku</button>
              </div>
            </div>
          </div>
          <div className="business-card-qr">
            <div><QRCodeSVG value={vCard} size={184} level="M" fgColor="#063c25" bgColor="#ffffff" /></div>
            <strong><QrCode /> Skeniraj za kontakt</strong>
            <small>Poslodavac skenira kamerom i sprema kontakt u imenik. CV i privatni podaci o OPG-u nisu dio QR koda.</small>
          </div>
        </div>
      </section>
      <section>
        <SectionHeading eyebrow="Timeline" title="Vaš razvoj kroz iskustva" />
        <div className="timeline">
          {state.passport.map((item, index) => (
            <article key={item.id}>
              <div className="timeline-marker"><span>{index + 1}</span></div>
              <div className="timeline-card"><div><span className="passport-type">{item.type}</span><small>{item.date}</small></div><h3>{item.title}</h3><p>{item.description}</p><span className="verified"><CheckCircle weight="fill" /> Potvrđeno u sustavu</span></div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function BreakpointView({
  state,
  setState,
  notify
}: {
  state: DemoState;
  setState: (state: DemoState | ((current: DemoState) => DemoState)) => void;
  notify: (text: string) => void;
}) {
  return (
    <div className="page-stack">
      <section className="event-hero">
        <div className="event-date"><strong>24</strong><span>RUJ<br />2026.</span></div>
        <div><span className="eyebrow light-text">FAZOS Career Breakpoint</span><h2>Jedan dan. Petnaest poslodavaca. Vaš sljedeći korak.</h2><p>Speed dating, radionice, razgovori i networking u prostoru FAZOS-a.</p></div>
        <button className={state.breakpointRegistered ? "button button-glass" : "button button-lime"} onClick={() => { setState((current) => ({ ...current, breakpointRegistered: true, xp: current.xp + (current.breakpointRegistered ? 0 : 100) })); notify("Uspješno ste prijavljeni na Career Breakpoint. QR ulaznica je spremna."); }}>{state.breakpointRegistered ? <><Check /> Prijavljeni ste</> : "Prijavi se na događaj"}</button>
      </section>
      {state.breakpointRegistered && (
        <section className="ticket-card">
          <div className="ticket-copy"><span className="status success"><CheckCircle weight="fill" /> Ulaznica aktivna</span><h3>Ivan Horvat</h3><p>FAZOS Career Breakpoint · 24.09.2026. · 09:00</p><small>Pokažite QR kod na ulazu. Kod sadrži samo identifikator događaja i profil koji ste odobrili.</small></div>
          <div className="qr-wrap"><QRCodeSVG value="FAZOS-KOMPAS-EVENT-IVAN-HORVAT-2026" size={128} fgColor="#063c25" /><span><QrCode /> Digitalna ulaznica</span></div>
        </section>
      )}
      <section className="two-column wide-left">
        <Card title="Rezervirajte Speed Dating termin">
          <div className="slot-list">
            {["Žito · 10:30", "Podravka Agri · 11:15", "Belje · 13:00", "VUPIK · 14:20"].map((slot) => <button className={state.breakpointSlot === slot ? "selected" : ""} key={slot} onClick={() => { setState((current) => ({ ...current, breakpointSlot: slot })); notify(`Rezerviran je termin: ${slot}.`); }}><EmployerLogo name={slot.split(" · ")[0]} /><span><strong>{slot.split(" · ")[0]}</strong><small>{slot.split(" · ")[1]} · 10 minuta</small></span>{state.breakpointSlot === slot ? <CheckCircle weight="fill" /> : <ArrowRight />}</button>)}
          </div>
        </Card>
        <Card title="Agenda">
          <div className="agenda">
            {[["09:00", "Otvaranje i predstavljanje poslodavaca"], ["10:00", "Speed Dating blok I"], ["12:00", "Radionica: Kako se predstaviti u 60 sekundi"], ["14:00", "Speed Dating blok II"], ["16:00", "Alumni networking"]].map(([time, title]) => <div key={time}><strong>{time}</strong><span>{title}</span></div>)}
          </div>
        </Card>
      </section>
    </div>
  );
}

function MessagesView({ role, notify }: { role: Role; notify: (text: string) => void }) {
  const contactsByRole: Record<Role, { name: string; meta: string; image: string }[]> = {
    student: [
      { name: "prof. Marko Kovač", meta: "Mentor · 1 nova poruka", image: "/assets/marko-kovac.png" },
      { name: "Marina · Žito", meta: "Poslodavac", image: "/assets/hr-predstavnica.png" },
      { name: "Ana Babić", meta: "Alumni mentorica", image: "/assets/ana-babic.png" }
    ],
    poslodavac: [
      { name: "Ivan Horvat", meta: "Kandidat · nova poruka", image: "/assets/ivan-horvat.png" },
      { name: "FAZOS Career centar", meta: "Partner podrška", image: "/assets/marko-kovac.png" }
    ],
    mentor: [
      { name: "Ivan Horvat", meta: "Student · stručna praksa", image: "/assets/ivan-horvat.png" },
      { name: "FAZOS administracija", meta: "Sustav", image: "/assets/hr-predstavnica.png" }
    ],
    alumni: [
      { name: "Luka Matić", meta: "Student · pitanje za mentoricu", image: "/assets/ivan-horvat.png" },
      { name: "Marina · Žito", meta: "Poslodavac", image: "/assets/hr-predstavnica.png" }
    ],
    administrator: [
      { name: "Centar za razvoj karijera", meta: "Interna grupa", image: "/assets/hr-predstavnica.png" },
      { name: "Žito d.o.o.", meta: "Partner poslodavac", image: "/assets/marko-kovac.png" }
    ],
    savjetnik: [
      { name: "Luka Matić", meta: "Student · potrebna intervencija", image: "/assets/ivan-horvat.png" },
      { name: "prof. Marko Kovač", meta: "Mentor", image: "/assets/marko-kovac.png" }
    ]
  };
  const contacts = contactsByRole[role];
  const [active, setActive] = useState(contacts[0]);
  const [messages, setMessages] = useState([
    { from: "them", text: "Dobar dan! Javljam se vezano uz sljedeći korak u KOMPAS-u.", time: "10:32" },
    { from: "me", text: "Dobar dan, hvala na poruci. Dostupan sam danas poslijepodne.", time: "10:36" }
  ]);
  const [input, setInput] = useState("");
  const [template, setTemplate] = useState("Poziv na intervju");
  const [automaticMessages, setAutomaticMessages] = useState(true);
  const templates: Record<string, string> = {
    "Poziv na intervju": "Dobar dan, želimo vas pozvati na razgovor za poziciju. Molimo potvrdite odgovara li vam predloženi termin.",
    "Zahtjev za dokumente": "Molimo vas da prije sljedećeg koraka ažurirate CV i potvrdite dostupnost za početak rada.",
    "Povratna informacija": "Hvala na sudjelovanju u selekcijskom postupku. Uskoro ćemo vam poslati povratnu informaciju.",
    "Ponuda": "Drago nam je obavijestiti vas da vam želimo predstaviti ponudu za suradnju."
  };

  return (
    <div className={role === "poslodavac" ? "messages-page-stack" : ""}>
      {role === "poslodavac" && (
        <section className="message-automation-bar">
          <div><span className="eyebrow">Predlošci i automatizacija</span><strong>Brža komunikacija s kandidatima</strong></div>
          <select value={template} onChange={(event) => setTemplate(event.target.value)}>{Object.keys(templates).map((item) => <option key={item}>{item}</option>)}</select>
          <button className="button button-secondary" onClick={() => setInput(templates[template])}><FileText /> Umetni predložak</button>
          <label className="automation-toggle"><input type="checkbox" checked={automaticMessages} onChange={(event) => { setAutomaticMessages(event.target.checked); notify(`Automatske poruke su ${event.target.checked ? "uključene" : "isključene"}.`); }} /><span /><b>Automatske statusne poruke</b></label>
        </section>
      )}
      <div className="messages-layout">
      <aside className="conversation-list">
        <div className="conversation-search"><Funnel /><input placeholder="Pretraži razgovore..." /></div>
        {contacts.map((contact) => <button className={active.name === contact.name ? "active" : ""} key={contact.name} onClick={() => setActive(contact)}><img src={contact.image} alt={contact.name} /><span><strong>{contact.name}</strong><small>{contact.meta}</small></span><i /></button>)}
      </aside>
      <section className="conversation">
        <header><img src={active.image} alt={active.name} /><div><strong>{active.name}</strong><span><i /> Aktivan/a</span></div><button className="button button-secondary" onClick={() => notify("Career Passport podijeljen je u razgovoru.")}><IdentificationCard /> Pošalji Passport</button></header>
        <div className="conversation-messages">
          <div className="date-divider">Danas</div>
          {messages.map((message, index) => <div className={`message ${message.from === "me" ? "user" : "ai"}`} key={index}><p>{message.text}</p><small>{message.time}</small></div>)}
        </div>
        <form className="conversation-input" onSubmit={(event) => { event.preventDefault(); if (!input.trim()) return; setMessages((items) => [...items, { from: "me", text: input, time: new Date().toLocaleTimeString("hr-HR", { hour: "2-digit", minute: "2-digit" }) }]); setInput(""); notify("Poruka je poslana."); }}>
          <button type="button" onClick={() => notify("Odaberite datoteku za privitak.")}><Plus /></button>
          <input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Napišite poruku..." />
          <button type="submit"><PaperPlaneTilt weight="fill" /></button>
        </form>
      </section>
      </div>
    </div>
  );
}

function CommunityView({
  role,
  state,
  setState,
  notify
}: {
  role: Role;
  state: DemoState;
  setState: (state: DemoState | ((current: DemoState) => DemoState)) => void;
  notify: (text: string) => void;
}) {
  const [post, setPost] = useState("");
  const author = role === "alumni" ? "Ana Babić" : "Ivan Horvat";
  const image = role === "alumni" ? state.alumniPhoto : state.studentPhoto;
  const publish = () => {
    if (!post.trim()) return;
    setState((current) => ({
      ...current,
      eventPosts: [{ id: `post-${Date.now()}`, author, text: post, likes: 0, liked: false }, ...current.eventPosts]
    }));
    setPost("");
    notify("Objava je podijeljena s FAZOS zajednicom.");
  };
  return (
    <div className="community-layout">
      <main>
        <Card title="Podijelite s FAZOS zajednicom">
          <div className="new-post"><img src={image} alt={author} /><textarea value={post} onChange={(event) => setPost(event.target.value)} placeholder="Podijelite uspjeh, pitanje ili priliku..." /></div>
          <div className="post-actions"><button><ImageIcon /> Fotografija</button><button><Briefcase /> Prilika</button><button className="button button-primary" onClick={publish}>Objavi</button></div>
        </Card>
        <div className="feed">
          {state.eventPosts.map((item) => (
            <article className="feed-post" key={item.id}>
              <header><img src={item.author === "Ana Babić" ? "/assets/ana-babic.png" : "/assets/hr-predstavnica.png"} alt={item.author} /><span><strong>{item.author}</strong><small>FAZOS Community · prije 2 h</small></span></header>
              <p>{item.text}</p>
              <footer>
                <button className={item.liked ? "liked" : ""} onClick={() => setState((current) => ({ ...current, eventPosts: current.eventPosts.map((postItem) => postItem.id === item.id ? { ...postItem, liked: !postItem.liked, likes: postItem.likes + (postItem.liked ? -1 : 1) } : postItem) }))}><Heart weight={item.liked ? "fill" : "regular"} /> {item.likes}</button>
                <button onClick={() => notify("Polje za komentar je otvoreno.")}><ChatCircleDots /> Komentiraj</button>
                <button onClick={() => notify("Objava je podijeljena.")}><PaperPlaneTilt /> Podijeli</button>
              </footer>
            </article>
          ))}
        </div>
      </main>
      <aside className="community-side">
        <Card title="Tematske zajednice">
          {["Agroekonomika", "Digitalna poljoprivreda", "Alumni mreža", "Erasmus iskustva"].map((group, index) => <button className="community-group" key={group} onClick={() => notify(`Otvorena je zajednica: ${group}.`)}><UsersThree /><span><strong>{group}</strong><small>{[184, 126, 238, 74][index]} članova</small></span><ArrowRight /></button>)}
        </Card>
      </aside>
    </div>
  );
}

function PrivacyView({
  role,
  state,
  setState,
  notify
}: {
  role: Role;
  state: DemoState;
  setState: (state: DemoState | ((current: DemoState) => DemoState)) => void;
  notify: (text: string) => void;
}) {
  const consentLabels: Record<string, string> = {
    sustav: "Korištenje sustava",
    poslodavci: "Prikaz profila poslodavcima",
    ai: "AI analiza",
    mentorstvo: "Mentorstvo",
    alumni: "Alumni mreža",
    breakpoint: "Career Breakpoint događaji",
    gps: "GPS check-in",
    fotografije: "Fotografije dnevnika prakse"
  };
  return (
    <div className="page-stack">
      <section className="privacy-hero">
        <ShieldCheck weight="duotone" />
        <div><span className="eyebrow">Career Privacy Shield</span><h2>Vaši podaci. Vaša odluka.</h2><p>Jasno vidite što je spremljeno, tko ima pristup i kada je profil pregledan.</p></div>
        {(role === "alumni" || role === "student") && <label className="shield-toggle"><span>{state.privacyShield ? "Shield uključen" : "Uključi Privacy Shield"}</span><input type="checkbox" checked={state.privacyShield} onChange={(event) => { setState((current) => ({ ...current, privacyShield: event.target.checked })); notify(event.target.checked ? "Career Privacy Shield je uključen." : "Career Privacy Shield je isključen."); }} /><i /></label>}
      </section>
      <section className="metric-grid three">
        <MetricCard icon={<Eye />} label="Pregledi profila" value="14" note="Posljednjih 30 dana" />
        <MetricCard icon={<ShieldCheck />} label="Aktivne privole" value={`${Object.values(state.consents).filter(Boolean).length} / 8`} note="Možete ih promijeniti" />
        <MetricCard icon={<LockKey />} label="Vidljivost profila" value={state.privacyShield ? "Ograničena" : "Partneri"} note={state.blockedEmployer ? "1 poslodavac blokiran" : "Nema blokiranih"} />
      </section>
      <section className="two-column wide-left">
        <Card title="Upravljanje privolama">
          <div className="consent-list">
            {Object.entries(consentLabels).map(([key, label]) => (
              <label key={key}><span><strong>{label}</strong><small>{key === "gps" ? "Samo pri check-inu i check-outu" : "Privolu možete povući u bilo kojem trenutku"}</small></span><input type="checkbox" checked={state.consents[key]} onChange={(event) => { setState((current) => ({ ...current, consents: { ...current.consents, [key]: event.target.checked } })); notify(event.target.checked ? "Privola je uspješno uključena." : "Privola je uspješno povučena."); }} /><i /></label>
            ))}
          </div>
        </Card>
        <div className="side-stack">
          {(role === "alumni" || role === "student") && (
            <Card title="Vidljivost poslodavcima">
              <p className="muted">Trenutačni poslodavac ne smije vidjeti traženje novih prilika, CV ni AI rezultate.</p>
              <label className="block-employer"><span><EmployerLogo name="Podravka Agri" /><span><strong>Podravka Agri</strong><small>Trenutačni poslodavac</small></span></span><input type="checkbox" checked={state.blockedEmployer} onChange={(event) => { setState((current) => ({ ...current, blockedEmployer: event.target.checked, hiddenCv: event.target.checked })); notify(event.target.checked ? "Trenutačni poslodavac je blokiran za karijerne aktivnosti." : "Blokada poslodavca je uklonjena."); }} /><i /></label>
            </Card>
          )}
          <Card title="Vaša GDPR prava">
            <div className="vertical-actions">
              <button className="button button-secondary button-full" onClick={() => notify("Vaši podaci su spremni za izvoz.")}><DownloadSimple /> Izvezi moje podatke</button>
              <button className="button button-ghost danger button-full" onClick={() => notify("Zahtjev za brisanje je zaprimljen. Administrator će potvrditi identitet.")}><Trash /> Zatraži brisanje</button>
            </div>
          </Card>
        </div>
      </section>
      <Card title="Tko je pregledao profil">
        <DataTable headers={["Organizacija", "Svrha", "Datum", "Pristup"]} rows={[["Žito d.o.o.", "Prijava na praksu", "13.06.2026.", "CV, profil, Passport"], ["FAZOS mentor", "Praćenje prakse", "12.06.2026.", "Dnevnik prakse"], ["Centar za karijere", "Karijerno savjetovanje", "10.06.2026.", "Profil i score"]]} />
      </Card>
    </div>
  );
}

function TalentView({
  state,
  setState,
  notify,
  navigate
}: {
  state: DemoState;
  setState: (state: DemoState | ((current: DemoState) => DemoState)) => void;
  notify: (text: string) => void;
  navigate: (module: ModuleKey) => void;
}) {
  const [selected, setSelected] = useState<(typeof candidates)[number] | null>(null);
  const [search, setSearch] = useState("");
  const [minScore, setMinScore] = useState(70);
  const [userType, setUserType] = useState("Svi");
  const [studyProgram, setStudyProgram] = useState("Svi smjerovi");
  const [studyYear, setStudyYear] = useState("Sve godine");
  const [county, setCounty] = useState("Sve županije");
  const [opg, setOpg] = useState("Sve");
  const [pigFarming, setPigFarming] = useState(false);
  const [poultry, setPoultry] = useState(false);
  const [skill, setSkill] = useState("");
  const [interest, setInterest] = useState("");
  const [sortBy, setSortBy] = useState("cv-match");
  const [selectedAdId, setSelectedAdId] = useState(state.createdAds[0]?.id ?? "");
  const selectedAd = state.createdAds.find((ad) => ad.id === selectedAdId) ?? state.createdAds[0];

  const studyPrograms = Array.from(new Set(candidates.map((candidate) => candidate.studyProgram)));
  const studyYears = Array.from(new Set(candidates.map((candidate) => candidate.studyYear)));
  const counties = Array.from(new Set(candidates.map((candidate) => candidate.county)));
  const candidateCvText = (candidate: (typeof candidates)[number]) =>
    [
      candidate.name,
      candidate.userType,
      candidate.study,
      candidate.studyProgram,
      candidate.studyYear,
      candidate.interests.join(" "),
      candidate.residence,
      candidate.county,
      candidate.skills.join(" "),
      candidate.cvItems.join(" "),
      candidate.farmTypes.join(" "),
      candidate.livestock,
      candidate.internship,
      candidate.availability,
      candidate.drivingLicense,
      candidate.journalSummary
    ].join(" ").toLowerCase();

  const calculateCvRelevance = (candidate: (typeof candidates)[number]) => {
    const cvText = candidateCvText(candidate);
    const queryTokens = search.toLowerCase().split(/\s+/).filter((token) => token.length > 1);
    const queryMatches = queryTokens.filter((token) => cvText.includes(token)).length;
    let relevance = Math.round(candidate.match * 0.52 + candidate.score * 0.32);
    relevance += Math.min(12, queryMatches * 4);
    if (skill && candidate.skills.some((item) => item.toLowerCase().includes(skill.toLowerCase()))) relevance += 6;
    if (studyProgram !== "Svi smjerovi" && candidate.studyProgram === studyProgram) relevance += 4;
    if (studyYear !== "Sve godine" && candidate.studyYear === studyYear) relevance += 3;
    if (county !== "Sve županije" && candidate.county === county) relevance += 3;
    if (interest && candidate.interests.some((item) => item.toLowerCase().includes(interest.toLowerCase()))) relevance += 4;
    if (opg === "Ima OPG" && candidate.hasOpg) relevance += 3;
    if (pigFarming && candidate.farmTypes.includes("Svinjogojstvo")) relevance += 4;
    if (poultry && candidate.farmTypes.includes("Perad")) relevance += 4;
    const adRequirements = selectedAd?.skills ?? [];
    relevance += Math.min(12, adRequirements.filter((requirement) => cvText.includes(requirement.toLowerCase())).length * 4);
    return Math.min(99, relevance);
  };

  const getMatchDetails = (candidate: (typeof candidates)[number]) => {
    const cvText = candidateCvText(candidate);
    const requirements = selectedAd?.skills?.length ? selectedAd.skills : ["Agribiznis", "Komunikacija", "Excel"];
    const satisfied = requirements.filter((requirement) => cvText.includes(requirement.toLowerCase()));
    const missing = requirements.filter((requirement) => !cvText.includes(requirement.toLowerCase()));
    const fit = calculateCvRelevance(candidate);
    return {
      fit,
      satisfied,
      missing,
      recommendation: fit >= 88 ? "Pozvati" : fit >= 74 ? "Razmotriti" : "Nije prioritet"
    };
  };

  const visible = candidates.filter((candidate) => {
    const searchable = candidateCvText(candidate);
    return (
      candidate.score >= minScore &&
      searchable.includes(search.toLowerCase()) &&
      (userType === "Svi" || candidate.userType === userType) &&
      (studyProgram === "Svi smjerovi" || candidate.studyProgram === studyProgram) &&
      (studyYear === "Sve godine" || candidate.studyYear === studyYear) &&
      (county === "Sve županije" || candidate.county === county) &&
      (opg === "Sve" || candidate.hasOpg === (opg === "Ima OPG")) &&
      (!pigFarming || candidate.farmTypes.includes("Svinjogojstvo")) &&
      (!poultry || candidate.farmTypes.includes("Perad")) &&
      (!skill || candidate.skills.some((item) => item.toLowerCase().includes(skill.toLowerCase()))) &&
      (!interest || candidate.interests.some((item) => item.toLowerCase().includes(interest.toLowerCase())))
    );
  }).map((candidate) => ({ ...candidate, cvRelevance: calculateCvRelevance(candidate), matchDetails: getMatchDetails(candidate) }))
    .sort((a, b) => {
      if (sortBy === "readiness") return b.score - a.score;
      if (sortBy === "experience") return b.experienceYears - a.experienceYears;
      if (sortBy === "name") return a.name.localeCompare(b.name, "hr");
      return b.cvRelevance - a.cvRelevance;
    });

  const clearFilters = () => {
    setSearch("");
    setMinScore(60);
    setUserType("Svi");
    setStudyProgram("Svi smjerovi");
    setStudyYear("Sve godine");
    setCounty("Sve županije");
    setOpg("Sve");
    setPigFarming(false);
    setPoultry(false);
    setSkill("");
    setInterest("");
    setSortBy("cv-match");
  };

  return (
    <div className="page-stack">
      <section className="module-intro">
        <div><span className="eyebrow">Talent Radar · studenti i alumni</span><h2>Pretražite potencijal, iskustvo i poljoprivredni profil.</h2><p>Profesionalni kriteriji analiziraju CV, a OPG i proizvodni kriteriji zaseban profil za zapošljavanje koji kandidat dijeli uz privolu.</p></div>
        <button className="button button-secondary" onClick={() => notify("Filtri su spremljeni kao novi Talent Radar prikaz.")}><Sparkle /> Spremi pretragu</button>
      </section>
      <section className="advanced-filters">
        <div className="talent-search">
          <MagnifyingGlass />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Pretraži ime, CV stavku, kompetenciju, mjesto ili vrstu proizvodnje..."
          />
          <span>{visible.length} rezultata</span>
        </div>
        <div className="filter-grid">
          <label>AI matching za oglas<select value={selectedAdId} onChange={(event) => setSelectedAdId(event.target.value)}>{state.createdAds.filter((ad) => ad.active).map((ad) => <option value={ad.id} key={ad.id}>{ad.title}</option>)}</select></label>
          <label>Vrsta kandidata<select value={userType} onChange={(event) => setUserType(event.target.value)}><option>Svi</option><option>Student</option><option>Alumni</option></select></label>
          <label>Završeni / aktualni smjer<select value={studyProgram} onChange={(event) => setStudyProgram(event.target.value)}><option>Svi smjerovi</option>{studyPrograms.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label>Godina / alumni generacija<select value={studyYear} onChange={(event) => setStudyYear(event.target.value)}><option>Sve godine</option>{studyYears.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label>Područje stanovanja<select value={county} onChange={(event) => setCounty(event.target.value)}><option>Sve županije</option>{counties.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label>Vlastiti OPG<select value={opg} onChange={(event) => setOpg(event.target.value)}><option>Sve</option><option>Ima OPG</option><option>Nema OPG</option></select></label>
          <label>Minimalni readiness<select value={minScore} onChange={(event) => setMinScore(Number(event.target.value))}><option value="60">60+</option><option value="70">70+</option><option value="80">80+</option><option value="90">90+</option></select></label>
          <label>Kompetencija<input value={skill} onChange={(event) => setSkill(event.target.value)} placeholder="npr. GIS, svinjogojstvo" /></label>
          <label>Karijerni interes<input value={interest} onChange={(event) => setInterest(event.target.value)} placeholder="npr. EU projekti, dronovi" /></label>
          <label>Sortiranje rezultata<select value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="cv-match">Najbolje CV podudaranje</option><option value="readiness">Najviši readiness</option><option value="experience">Najviše iskustva</option><option value="name">Ime kandidata</option></select></label>
        </div>
        <div className="production-filters">
          <span><Funnel /> Posebni proizvodni kriteriji</span>
          <label><input type="checkbox" checked={pigFarming} onChange={(event) => setPigFarming(event.target.checked)} /><i /> Iskustvo u svinjogojstvu</label>
          <label><input type="checkbox" checked={poultry} onChange={(event) => setPoultry(event.target.checked)} /><i /> Iskustvo s peradi</label>
          <span className="cv-search-source"><FileText /> Izvor: CV + odvojeni podaci profila za zapošljavanje uz privolu</span>
          <button className="text-button" onClick={clearFilters}>Očisti sve filtre</button>
        </div>
      </section>
      <div className="talent-grid">
        {visible.map((candidate) => (
          <article className="talent-card" key={candidate.id}>
            <div className="candidate-portrait"><img src={candidate.image} alt={candidate.name} /><span>{candidate.cvRelevance}% CV Match</span></div>
            <div className="candidate-copy">
              <div className="candidate-type-row"><span className="status success">{candidate.userType}</span><span><MapPin /> {candidate.residence}</span></div>
              <h3>{candidate.name}</h3>
              <p>{candidate.study}</p>
              <div className="candidate-agri-facts">
                <span><Buildings /> {candidate.hasOpg ? `OPG · ${candidate.hectares} ha` : "Nema OPG"}</span>
                <span><ClipboardText /> {candidate.farmTypes.length ? candidate.farmTypes.join(", ") : "Poslovni profil"}</span>
              </div>
              <div className="candidate-ai-decision"><span className={candidate.matchDetails.recommendation === "Pozvati" ? "status success" : candidate.matchDetails.recommendation === "Razmotriti" ? "status warning" : "status"}>{candidate.matchDetails.recommendation}</span><small>{candidate.matchDetails.satisfied.length}/{(selectedAd?.skills ?? []).length || 3} traženih stavki</small></div>
              <div className="skill-tags">{candidate.skills.slice(0, 3).map((candidateSkill) => <span key={candidateSkill}>{candidateSkill}</span>)}</div>
              <div className="candidate-scores"><span><small>Readiness</small><strong>{candidate.score}</strong></span><span><small>Iskustvo</small><strong>{candidate.experienceYears} g.</strong></span><span><small>Praksa</small><strong>{candidate.internship.split(" · ")[1]}</strong></span></div>
            </div>
            <div className="candidate-actions"><button className="button button-primary" onClick={() => setSelected(candidate)}>Otvori Candidate 360</button><button className={state.candidateMeta[candidate.id]?.favorite ? "icon-button favorite-active" : "icon-button"} title="Spremi kandidata" onClick={() => { setState((current) => ({ ...current, candidateMeta: { ...current.candidateMeta, [candidate.id]: { ...(current.candidateMeta[candidate.id] ?? { rating: 0, notes: "", tags: [], favorite: false }), favorite: !current.candidateMeta[candidate.id]?.favorite } } })); notify(`${candidate.name} ${state.candidateMeta[candidate.id]?.favorite ? "uklonjen/a je iz favorita" : "spremljen/a je u favorite"}.`); }}><Star weight={state.candidateMeta[candidate.id]?.favorite ? "fill" : "regular"} /></button></div>
          </article>
        ))}
      </div>
      {!visible.length && <Card><EmptyState title="Nema kandidata za odabrane kriterije." text="Promijenite područje, smjer, proizvodni kriterij ili minimalni readiness score." /></Card>}
      {selected && <CandidateModal candidate={selected} selectedAd={selectedAd} matchDetails={getMatchDetails(selected)} state={state} setState={setState} notify={notify} onClose={() => setSelected(null)} onPipeline={() => { setState((current) => ({ ...current, pipeline: { ...current.pipeline, [selected.id]: "U užem izboru" } })); notify(`Kandidat je premješten u fazu: U užem izboru.`); setSelected(null); }} onVideo={() => { setSelected(null); navigate("video"); notify(`Poziv na video razgovor poslan je kandidatu ${selected.name}.`); }} />}
    </div>
  );
}

function CandidateModal({
  candidate,
  selectedAd,
  matchDetails,
  state,
  setState,
  notify,
  onClose,
  onPipeline,
  onVideo
}: {
  candidate: (typeof candidates)[number];
  selectedAd?: DemoState["createdAds"][number];
  matchDetails: { fit: number; satisfied: string[]; missing: string[]; recommendation: string };
  state: DemoState;
  setState: (state: DemoState | ((current: DemoState) => DemoState)) => void;
  notify: (text: string) => void;
  onClose: () => void;
  onPipeline: () => void;
  onVideo: () => void;
}) {
  const [showCv, setShowCv] = useState(false);
  const [showJournal, setShowJournal] = useState(false);
  const access = state.candidateAccess[candidate.id] ?? { cv: "none", journal: "none" };
  const verification = state.candidateChecks[candidate.id] ?? { status: "none" as VerificationStatus };

  const setAccess = (document: "cv" | "journal", status: AccessStatus) => {
    setState((current) => ({
      ...current,
      candidateAccess: {
        ...current.candidateAccess,
        [candidate.id]: {
          ...(current.candidateAccess[candidate.id] ?? { cv: "none", journal: "none" }),
          [document]: status
        }
      }
    }));
  };

  const requestAccess = (document: "cv" | "journal") => {
    setAccess(document, "requested");
    notify(`Zahtjev za pristup ${document === "cv" ? "CV-u" : "dnevniku rada"} poslan je kandidatu ${candidate.name}.`);
  };

  const grantAccess = (document: "cv" | "journal") => {
    setAccess(document, "granted");
    notify(`${candidate.name} je dao/la privolu za pregled ${document === "cv" ? "CV-a" : "dnevnika rada"}.`);
  };

  const requestAdditionalCheck = () => {
    const requestedAt = new Intl.DateTimeFormat("hr-HR", { dateStyle: "short", timeStyle: "short" }).format(new Date());
    setState((current) => ({
      ...current,
      candidateChecks: {
        ...current.candidateChecks,
        [candidate.id]: { status: "requested", requestedAt }
      }
    }));
    notify(`Zahtjev za dodatnu provjeru kandidata ${candidate.name} poslan je Uredu za transfer tehnologija i inovacija.`);
  };

  const simulateCoordinatorResponse = () => {
    const response =
      candidate.userType === "Student"
        ? `${candidate.name} ima aktivan status studenta, uredno izvršava obveze stručne prakse (${candidate.journalSummary}) i mentor ga/je ocjenjuje kao odgovornu osobu spremnu za daljnji selekcijski postupak.`
        : `${candidate.name} ima potvrđen alumni status FAZOS-a. U dostupnim evidencijama praksa i stručne aktivnosti su uredno zaključene, a profil odgovara nastavku selekcijskog postupka uz standardnu provjeru poslodavca.`;
    setState((current) => ({
      ...current,
      candidateChecks: {
        ...current.candidateChecks,
        [candidate.id]: {
          ...current.candidateChecks[candidate.id],
          status: "responded",
          response,
          coordinator: "Koordinator stručne prakse · Ured za transfer tehnologija i inovacija"
        }
      },
      notifications: [
        { id: `n-${Date.now()}`, text: `Ured je odgovorio na dodatnu provjeru kandidata ${candidate.name}.`, read: false },
        ...current.notifications
      ]
    }));
    notify(`Zaprimljena je povratna informacija koordinatora za kandidata ${candidate.name}.`);
  };

  const downloadCandidateCv = () => {
    const doc = new jsPDF();
    doc.setFillColor(6, 60, 37);
    doc.rect(0, 0, 210, 40, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.text(candidate.name, 18, 22);
    doc.setFontSize(10);
    doc.text(`${candidate.studyProgram} | Candidate 360`, 18, 31);
    doc.setTextColor(30, 45, 35);
    let y = 55;
    [
      ["PROFIL", `${candidate.userType}, ${candidate.residence}, ${candidate.experienceYears} godina iskustva`],
      ["KOMPETENCIJE", candidate.skills.join(", ")],
      ["CV STAVKE", candidate.cvItems.join(" | ")],
      ["PRAKSA", candidate.internship]
    ].forEach(([title, value]) => {
      doc.setTextColor(0, 103, 54);
      doc.setFontSize(10);
      doc.text(title, 18, y);
      doc.setTextColor(40, 50, 44);
      doc.setFontSize(11);
      doc.text(doc.splitTextToSize(value, 170), 18, y + 7);
      y += 25;
    });
    doc.save(`CV-${candidate.name.replace(" ", "-")}.pdf`);
    notify(`CV kandidata ${candidate.name} je preuzet.`);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section className="candidate-modal" onClick={(event) => event.stopPropagation()}>
        <button className="modal-close" onClick={onClose}><X /></button>
        <header><img src={candidate.image} alt={candidate.name} /><div><span className="eyebrow">Candidate 360 · {candidate.userType}</span><h2>{candidate.name}</h2><p>{candidate.study} · {candidate.residence}</p><div className="inline-badges"><span className="status success">{candidate.score} readiness</span><span className="status">{candidate.match}% AI Match</span><span className="status"><ShieldCheck /> Profilna privola aktivna</span></div></div></header>
        <div className="candidate-modal-grid">
          <div><h4>Kompetencije</h4><div className="skill-tags">{candidate.skills.map((skill) => <span key={skill}>{skill}</span>)}</div></div>
          <div><h4>Poljoprivredni profil</h4><p>{candidate.hasOpg ? `Vlastiti OPG · ${candidate.hectares} ha` : "Nema registrirani OPG"}<br />{candidate.livestock}<br />{candidate.farmTypes.join(", ") || "Bez vlastite proizvodnje"}</p></div>
          <div><h4>Iskustvo i dostupnost</h4><p>{candidate.experienceYears} godina iskustva<br />Dostupnost: {candidate.availability}<br />Vozačka: {candidate.drivingLicense}</p></div>
          <div><h4>Ključne CV stavke</h4><p>{candidate.cvItems.join(" · ")}</p></div>
        </div>
        <section className="candidate-fit-analysis">
          <div className="candidate-fit-score"><strong>{matchDetails.fit}%</strong><span>Employer Fit Score</span><small>{selectedAd?.title ?? "Aktivni oglas"}</small></div>
          <div className="candidate-fit-details">
            <span className={matchDetails.recommendation === "Pozvati" ? "status success" : matchDetails.recommendation === "Razmotriti" ? "status warning" : "status"}>AI preporuka: {matchDetails.recommendation}</span>
            <div><strong>Zadovoljava</strong>{matchDetails.satisfied.length ? matchDetails.satisfied.map((item) => <span key={item}><CheckCircle weight="fill" /> {item}</span>) : <span>Nema izravno potvrđenih uvjeta.</span>}</div>
            <div className="missing"><strong>Nedostaje ili nije potvrđeno</strong>{matchDetails.missing.length ? matchDetails.missing.map((item) => <span key={item}><X /> {item}</span>) : <span><CheckCircle weight="fill" /> Svi ključni uvjeti su potvrđeni.</span>}</div>
          </div>
        </section>
        <section className="consent-documents">
          <DocumentAccessCard
            title="Životopis kandidata"
            description="Obrazovanje, radno iskustvo, certifikati, projekti i kompetencije."
            status={access.cv}
            icon={<FileText />}
            onRequest={() => requestAccess("cv")}
            onGrant={() => grantAccess("cv")}
            onOpen={() => setShowCv((value) => !value)}
          />
          <DocumentAccessCard
            title="Dnevnik stručne prakse"
            description="Dnevni zapisi, sati, GPS potvrde, aktivnosti i mentorska ocjena."
            status={access.journal}
            icon={<ClipboardText />}
            onRequest={() => requestAccess("journal")}
            onGrant={() => grantAccess("journal")}
            onOpen={() => setShowJournal((value) => !value)}
          />
        </section>
        {showCv && access.cv === "granted" && (
          <section className="candidate-document-preview">
            <div><span className="eyebrow">CV pregled uz privolu</span><h3>{candidate.name}</h3><p>{candidate.cvItems.join(" · ")}</p><div className="skill-tags">{candidate.skills.map((item) => <span key={item}>{item}</span>)}</div></div>
            <button className="button button-secondary" onClick={downloadCandidateCv}><DownloadSimple /> Preuzmi CV</button>
          </section>
        )}
        {showJournal && access.journal === "granted" && (
          <section className="candidate-document-preview journal">
            <div><span className="eyebrow">Dnevnik rada uz privolu</span><h3>{candidate.journalSummary}</h3><p>Aktivnosti: analiza proizvodnih podataka, obilazak pogona, rad s mentorom i završni izvještaj. GPS dolasci potvrđeni su samo pri check-inu i check-outu.</p></div>
            <span className="status success"><CheckCircle /> Mentor verificirao</span>
          </section>
        )}
        <section className={`candidate-verification ${verification.status}`}>
          <div className="candidate-verification-heading">
            <span><Buildings /></span>
            <div>
              <span className="eyebrow">Ured za transfer tehnologija i inovacija</span>
              <h3>Dodatna provjera statusa i stručne prakse</h3>
              <p>Koordinator stručne prakse daje poslodavcu službenu povratnu informaciju u granicama dopuštene obrade podataka.</p>
            </div>
          </div>
          {verification.status === "none" && <button className="button button-secondary" onClick={requestAdditionalCheck}><ShieldCheck /> Zatraži dodatnu provjeru kandidata</button>}
          {verification.status === "requested" && (
            <div className="verification-requested">
              <span className="status warning"><Clock /> Zahtjev u obradi</span>
              <p>Poslano {verification.requestedAt}. U stvarnom sustavu odgovor daje ovlašteni koordinator.</p>
              <button className="button button-soft" onClick={simulateCoordinatorResponse}><ChatCircleDots /> Prikaži demo odgovor koordinatora</button>
            </div>
          )}
          {verification.status === "responded" && (
            <div className="verification-response">
              <span className="status success"><CheckCircle /> Provjera završena</span>
              <p>{verification.response}</p>
              <small>{verification.coordinator}</small>
            </div>
          )}
        </section>
        <div className="candidate-modal-actions"><button className="button button-secondary" onClick={onVideo}><VideoCamera /> Pozovi na video razgovor</button><button className="button button-primary" onClick={onPipeline}><Star /> Dodaj u uži izbor</button></div>
      </section>
    </div>
  );
}

function DocumentAccessCard({
  title,
  description,
  status,
  icon,
  onRequest,
  onGrant,
  onOpen
}: {
  title: string;
  description: string;
  status: AccessStatus;
  icon: ReactNode;
  onRequest: () => void;
  onGrant: () => void;
  onOpen: () => void;
}) {
  return (
    <article className={`document-access ${status}`}>
      <span className="document-access-icon">{icon}</span>
      <div>
        <span className="eyebrow">{status === "granted" ? "Privola odobrena" : status === "requested" ? "Zahtjev poslan" : "Potrebna privola"}</span>
        <h4>{title}</h4>
        <p>{description}</p>
      </div>
      {status === "none" && <button className="button button-secondary" onClick={onRequest}><LockKey /> Zatraži pristup</button>}
      {status === "requested" && <button className="button button-soft" onClick={onGrant}><CheckCircle /> Simuliraj odobrenje</button>}
      {status === "granted" && <button className="button button-primary" onClick={onOpen}><Eye /> Otvori dokument</button>}
    </article>
  );
}

function PipelineView({
  state,
  setState,
  notify
}: {
  state: DemoState;
  setState: (state: DemoState | ((current: DemoState) => DemoState)) => void;
  notify: (text: string) => void;
}) {
  const stages = ["Prijavljen", "Pregledan", "U užem izboru", "Pozvan na intervju", "Intervju odrađen", "Ponuda poslana", "Prihvaćen/Zaposlen", "Odbijen"];
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [interviewDate, setInterviewDate] = useState("2026-06-20");
  const [interviewTime, setInterviewTime] = useState("10:00");
  const [interviewType, setInterviewType] = useState("Online intervju");
  const [interviewLocation, setInterviewLocation] = useState("FAZOS Video Room");
  const selectedCandidate = candidates.find((candidate) => candidate.id === selectedCandidateId) ?? null;

  const move = (id: string, stage: string) => {
    setState((current) => ({ ...current, pipeline: { ...current.pipeline, [id]: stage } }));
    notify(`Kandidat je premješten u fazu: ${stage}.`);
  };

  const updateMeta = (id: string, patch: Partial<DemoState["candidateMeta"][string]>) =>
    setState((current) => ({
      ...current,
      candidateMeta: {
        ...current.candidateMeta,
        [id]: { ...(current.candidateMeta[id] ?? { rating: 0, notes: "", tags: [], favorite: false }), ...patch }
      }
    }));

  const scheduleInterview = () => {
    if (!selectedCandidate) return;
    setState((current) => ({
      ...current,
      pipeline: { ...current.pipeline, [selectedCandidate.id]: "Pozvan na intervju" },
      scheduledInterviews: [
        {
          id: `int-${Date.now()}`,
          candidateId: selectedCandidate.id,
          candidateName: selectedCandidate.name,
          date: interviewDate,
          time: interviewTime,
          type: interviewType,
          location: interviewLocation,
          status: "Čeka potvrdu"
        },
        ...current.scheduledInterviews
      ]
    }));
    notify(`Intervju s kandidatom ${selectedCandidate.name} zakazan je za ${interviewDate} u ${interviewTime}.`);
  };

  return (
    <div className="page-stack pipeline-page">
      <section className="module-intro"><div><span className="eyebrow">ATS Talent Pipeline</span><h2>Od prijave do zaposlenja.</h2><p>Osam faza selekcije, interne ocjene, bilješke, oznake i zakazivanje intervjua.</p></div><span className="status success">{Object.keys(state.pipeline).length} aktivnih kandidata</span></section>
      <div className="pipeline-board">
        {stages.map((stage) => (
          <section className="pipeline-column" key={stage}>
            <header><span>{stage}</span><b>{candidates.filter((candidate) => state.pipeline[candidate.id] === stage).length}</b></header>
            {candidates.filter((candidate) => state.pipeline[candidate.id] === stage).map((candidate) => (
              <article className="ats-candidate-card" key={candidate.id}>
                <button className="ats-card-open" onClick={() => setSelectedCandidateId(candidate.id)}>
                  <div><img src={candidate.image} alt={candidate.name} /><span><strong>{candidate.name}</strong><small>{candidate.match}% AI match</small></span></div>
                  <Star weight={state.candidateMeta[candidate.id]?.favorite ? "fill" : "regular"} />
                </button>
                <p>{candidate.study}</p>
                <div className="ats-card-rating"><span>Ocjena {state.candidateMeta[candidate.id]?.rating ?? 0}/5</span><small>{state.candidateMeta[candidate.id]?.tags?.slice(0, 2).join(" · ")}</small></div>
                <select value={stage} onChange={(event) => move(candidate.id, event.target.value)}>{stages.map((item) => <option key={item}>{item}</option>)}</select>
              </article>
            ))}
          </section>
        ))}
      </div>
      <Card title="Zakazani intervjui">
        <div className="interview-schedule-list">
          {state.scheduledInterviews.map((interview) => (
            <div key={interview.id}><CalendarCheck /><span><strong>{interview.candidateName}</strong><small>{interview.type} · {interview.date} u {interview.time} · {interview.location}</small></span><em className="status warning">{interview.status}</em></div>
          ))}
        </div>
      </Card>
      {selectedCandidate && (
        <div className="modal-backdrop" onClick={() => setSelectedCandidateId(null)}>
          <section className="candidate-modal ats-detail-modal" onClick={(event) => event.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedCandidateId(null)}><X /></button>
            <header><img src={selectedCandidate.image} alt={selectedCandidate.name} /><div><span className="eyebrow">ATS kartica kandidata</span><h2>{selectedCandidate.name}</h2><p>{selectedCandidate.study} · {selectedCandidate.match}% AI match</p></div></header>
            <div className="form-grid ats-meta-form">
              <label>Interna ocjena<select value={state.candidateMeta[selectedCandidate.id]?.rating ?? 0} onChange={(event) => updateMeta(selectedCandidate.id, { rating: Number(event.target.value) })}>{[0, 1, 2, 3, 4, 5].map((value) => <option value={value} key={value}>{value ? `${value} / 5` : "Bez ocjene"}</option>)}</select></label>
              <label>Interne oznake<input value={(state.candidateMeta[selectedCandidate.id]?.tags ?? []).join(", ")} onChange={(event) => updateMeta(selectedCandidate.id, { tags: event.target.value.split(",").map((item) => item.trim()).filter(Boolean) })} /></label>
              <label className="span-two">Interne bilješke<textarea value={state.candidateMeta[selectedCandidate.id]?.notes ?? ""} onChange={(event) => updateMeta(selectedCandidate.id, { notes: event.target.value })} /></label>
            </div>
            <button className={state.candidateMeta[selectedCandidate.id]?.favorite ? "button button-soft" : "button button-secondary"} onClick={() => updateMeta(selectedCandidate.id, { favorite: !state.candidateMeta[selectedCandidate.id]?.favorite })}><Star weight={state.candidateMeta[selectedCandidate.id]?.favorite ? "fill" : "regular"} /> {state.candidateMeta[selectedCandidate.id]?.favorite ? "Spremljen kandidat" : "Spremi u favorite"}</button>
            <div className="ats-interview-box">
              <h3>Zakaži intervju</h3>
              <div className="form-grid">
                <label>Vrsta<select value={interviewType} onChange={(event) => { setInterviewType(event.target.value); setInterviewLocation(event.target.value === "Online intervju" ? "FAZOS Video Room" : "Žito d.o.o., Osijek"); }}><option>Online intervju</option><option>Fizički intervju</option></select></label>
                <label>Datum<input type="date" value={interviewDate} onChange={(event) => setInterviewDate(event.target.value)} /></label>
                <label>Vrijeme<input type="time" value={interviewTime} onChange={(event) => setInterviewTime(event.target.value)} /></label>
                <label>Lokacija / poveznica<input value={interviewLocation} onChange={(event) => setInterviewLocation(event.target.value)} /></label>
              </div>
              <button className="button button-primary" onClick={scheduleInterview}><CalendarCheck /> Zakaži i pošalji poziv</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function AdsView({
  state,
  setState,
  notify
}: {
  state: DemoState;
  setState: (state: DemoState | ((current: DemoState) => DemoState)) => void;
  notify: (text: string) => void;
}) {
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [type, setType] = useState("Oglas za posao");
  const [location, setLocation] = useState("Osijek");
  const [workMode, setWorkMode] = useState("Na lokaciji");
  const [description, setDescription] = useState("Tražimo motiviranog kandidata zainteresiranog za razvoj agribiznisa i rad s podacima.");
  const [skills, setSkills] = useState("Excel, komunikacija, agribiznis");
  const publish = () => {
    if (!title.trim()) return;
    setState((current) => ({
      ...current,
      createdAds: [
        {
          id: `ad-${Date.now()}`,
          title,
          type,
          active: true,
          location,
          workMode,
          description,
          skills: skills.split(",").map((item) => item.trim()).filter(Boolean),
          views: 0,
          applications: 0,
          publishedAt: new Intl.DateTimeFormat("hr-HR").format(new Date())
        },
        ...current.createdAds
      ]
    }));
    setCreating(false);
    setTitle("");
    notify(`${type} "${title}" je objavljena.`);
  };
  return (
    <div className="page-stack">
      <section className="module-intro"><div><span className="eyebrow">Talent Acquisition · oglasi</span><h2>Objavite priliku koja privlači prave ljude.</h2><p>Posao, praksa, studentski posao, pripravništvo, stipendija ili projektni zadatak.</p></div><button className="button button-primary" onClick={() => setCreating(true)}><Plus /> Objavi novu priliku</button></section>
      <div className="ad-list">
        {state.createdAds.map((ad) => {
          const conversion = ad.views ? ((ad.applications / ad.views) * 100).toFixed(1) : "0,0";
          return <Card key={ad.id}><div className="ad-row"><EmployerLogo name="Žito" /><div><span className={ad.active ? "status success" : "status"}>{ad.type}</span><h3>{ad.title}</h3><p>{ad.location} · {ad.workMode} · objavljeno {ad.publishedAt}</p><div className="skill-tags">{ad.skills.map((item) => <span key={item}>{item}</span>)}</div></div><div className="ad-stats"><span><strong>{ad.views}</strong><small>pregleda</small></span><span><strong>{ad.applications}</strong><small>prijava</small></span><span><strong>{conversion}%</strong><small>konverzija</small></span></div><div className="ad-row-actions"><button className="button button-secondary" onClick={() => notify(`Analitika oglasa "${ad.title}": ${ad.views} pregleda, ${ad.applications} prijava i ${conversion}% konverzije.`)}><ChartLineUp /> Analitika</button><button className="text-button" onClick={() => setState((current) => ({ ...current, createdAds: current.createdAds.map((item) => item.id === ad.id ? { ...item, active: !item.active } : item) }))}>{ad.active ? "Pauziraj" : "Aktiviraj"}</button></div></div></Card>;
        })}
      </div>
      {creating && <div className="modal-backdrop" onClick={() => setCreating(false)}><section className="candidate-modal ad-creation-modal" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setCreating(false)}><X /></button><span className="eyebrow">Nova prilika</span><h2>Objavite oglas</h2><div className="form-grid"><label>Vrsta prilike<select value={type} onChange={(event) => setType(event.target.value)}><option>Oglas za posao</option><option>Stručna praksa</option><option>Studentski posao</option><option>Pripravništvo</option><option>Stipendija</option><option>Projektni zadatak</option></select></label><label>Naziv<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="npr. Junior analitičar agribiznisa" /></label><label>Lokacija<input value={location} onChange={(event) => setLocation(event.target.value)} /></label><label>Način rada<select value={workMode} onChange={(event) => setWorkMode(event.target.value)}><option>Na lokaciji</option><option>Hibridno</option><option>Rad na daljinu</option></select></label><label className="span-two">Ključne vještine<input value={skills} onChange={(event) => setSkills(event.target.value)} placeholder="Odvojite zarezom" /></label><label className="span-two">Opis<textarea value={description} onChange={(event) => setDescription(event.target.value)} /></label></div><div className="card-footer-actions"><button className="button button-secondary" onClick={() => setCreating(false)}>Odustani</button><button className="button button-primary" onClick={publish}><PaperPlaneTilt /> Objavi oglas</button></div></section></div>}
    </div>
  );
}

function JobsView({
  role,
  state,
  setState,
  notify
}: {
  role: Role;
  state: DemoState;
  setState: (state: DemoState | ((current: DemoState) => DemoState)) => void;
  notify: (text: string) => void;
}) {
  return (
    <div className="page-stack">
      <section className="module-intro"><div><span className="eyebrow">{role === "student" ? "Oglasi i preporuke za studente" : "Poslovi za alumni korisnike"}</span><h2>{role === "student" ? "Prakse, studentski poslovi i prvi korak u karijeri." : "Iskustvo koje imate. Prilike koje želite."}</h2><p>Preporuke su prilagođene vašem CV-u, interesima, Student Readiness rezultatu i postavkama privatnosti.</p></div></section>
      <div className="job-list">
        {jobs.map((job) => {
          const applied = state.applications.includes(job.id);
          return <article className="job-card" key={job.id}><EmployerLogo name={job.employer} /><div className="job-main"><span className="match-pill">{job.match}% Employer Fit Score</span><h3>{job.title}</h3><p>{job.employer} · {job.location}</p><div className="skill-tags"><span>Upravljanje projektima</span><span>Agribiznis</span><span>Održivost</span></div></div><div className="job-actions"><button className="button button-secondary" onClick={() => notify(`Otvoreni su detalji pozicije "${job.title}".`)}>Detalji</button><button className="button button-primary" disabled={applied} onClick={() => { setState((current) => ({ ...current, applications: [...current.applications, job.id], applicationStatuses: { ...current.applicationStatuses, [job.id]: "Prijava poslana" } })); notify(`Prijava za posao "${job.title}" je poslana.`); }}>{applied ? <><Check /> Prijavljeno</> : "Prijavi se"}</button></div></article>;
        })}
      </div>
    </div>
  );
}

function ApplicationsView({
  state,
  setState,
  notify
}: {
  state: DemoState;
  setState: (state: DemoState | ((current: DemoState) => DemoState)) => void;
  notify: (text: string) => void;
}) {
  const stageOrder = ["Prijava poslana", "Pregledana", "U užem izboru", "Pozvan na intervju", "Ponuda"];
  return (
    <div className="page-stack">
      <section className="module-intro"><div><span className="eyebrow">Moje prijave</span><h2>Uvijek znate koji je sljedeći korak.</h2><p>Status prijave, razgovori i poruke poslodavca na jednom mjestu.</p></div></section>
      <div className="application-list">
        {state.applications.map((jobId) => {
          const job = jobs.find((item) => item.id === jobId);
          if (!job) return null;
          const status = state.applicationStatuses[jobId] ?? "Prijava poslana";
          const activeIndex = Math.max(0, stageOrder.indexOf(status));
          return (
            <article className="application-card" key={jobId}>
              <div className="application-card-heading"><EmployerLogo name={job.employer} /><div><span className="eyebrow">{job.employer}</span><h3>{job.title}</h3><p>{job.location}</p></div><span className="status success">{status}</span></div>
              <div className="application-steps">{stageOrder.map((stage, index) => <span className={index <= activeIndex ? "done" : ""} key={stage}><i>{index < activeIndex ? <Check /> : index + 1}</i><small>{stage}</small></span>)}</div>
              <div className="card-footer-actions"><button className="button button-secondary" onClick={() => notify(`Otvorena je komunikacija s poslodavcem ${job.employer}.`)}><ChatCircleDots /> Poruke</button><button className="button button-ghost danger" onClick={() => { setState((current) => ({ ...current, applications: current.applications.filter((id) => id !== jobId) })); notify(`Prijava za "${job.title}" je povučena.`); }}>Povuci prijavu</button></div>
            </article>
          );
        })}
      </div>
      {!state.applications.length && <Card><EmptyState title="Još nemate aktivnih prijava." text="Otvorite preporučene poslove i pošaljite prvu prijavu." /></Card>}
    </div>
  );
}

function EmployersDirectory({ notify }: { notify: (text: string) => void }) {
  return (
    <div className="page-stack">
      <section className="module-intro"><div><span className="eyebrow">FAZOS poslodavci</span><h2>Upoznajte organizacije koje traže FAZOS talente.</h2><p>Employer branding profili, aktivne prilike, područja rada i mogućnosti razvoja.</p></div></section>
      <div className="employer-directory-grid">
        {employers.map((employer, index) => (
          <article className="employer-directory-card" key={employer.name}>
            <EmployerLogo name={employer.name} />
            <span className="status success">FAZOS partner</span>
            <h3>{employer.name}</h3>
            <p>{["Poljoprivreda i prehrambena industrija", "Razvoj dobavljača i agribiznis", "Primarna proizvodnja i tehnologija"][index % 3]}</p>
            <div><span>{2 + index} aktivne prilike</span><span>{82 + index * 3}% prosječni fit</span></div>
            <button className="button button-secondary button-full" onClick={() => notify(`Otvoren je employer branding profil tvrtke ${employer.name}.`)}>Pogledaj profil <ArrowRight /></button>
          </article>
        ))}
      </div>
    </div>
  );
}

function CompanyProfileView({
  state,
  setState,
  notify
}: {
  state: DemoState;
  setState: (state: DemoState | ((current: DemoState) => DemoState)) => void;
  notify: (text: string) => void;
}) {
  const update = (key: keyof DemoState["companyProfile"], value: string) =>
    setState((current) => ({ ...current, companyProfile: { ...current.companyProfile, [key]: value } }));
  return (
    <div className="page-stack">
      <section className="company-brand-hero">
        <EmployerLogo name="Žito" />
        <div><span className="eyebrow">Employer branding profil</span><h2>{state.companyProfile.name}</h2><p>{state.companyProfile.tagline}</p><div className="inline-badges"><span className="status success">FAZOS partner</span><span className="status">{state.createdAds.filter((ad) => ad.active).length} aktivna oglasa</span></div></div>
      </section>
      <section className="two-column wide-left">
        <Card title="Uredi profil tvrtke">
          <div className="form-grid">
            <label>Naziv tvrtke<input value={state.companyProfile.name} onChange={(event) => update("name", event.target.value)} /></label>
            <label>Industrija<input value={state.companyProfile.industry} onChange={(event) => update("industry", event.target.value)} /></label>
            <label>Lokacija<input value={state.companyProfile.location} onChange={(event) => update("location", event.target.value)} /></label>
            <label>Web stranica<input value={state.companyProfile.website} onChange={(event) => update("website", event.target.value)} /></label>
            <label className="span-two">Employer value proposition<input value={state.companyProfile.tagline} onChange={(event) => update("tagline", event.target.value)} /></label>
            <label className="span-two">O tvrtki<textarea value={state.companyProfile.description} onChange={(event) => update("description", event.target.value)} /></label>
            <label className="span-two">Pogodnosti i razvoj zaposlenika<textarea value={state.companyProfile.benefits} onChange={(event) => update("benefits", event.target.value)} /></label>
          </div>
          <div className="card-footer-actions"><button className="button button-primary" onClick={() => notify("Employer branding profil je spremljen i objavljen kandidatima.")}><Check /> Spremi i objavi</button></div>
        </Card>
        <Card title="Kako kandidati vide profil">
          <div className="company-profile-preview"><EmployerLogo name="Žito" /><h3>{state.companyProfile.name}</h3><p>{state.companyProfile.description}</p><strong>Zašto raditi kod nas</strong><p>{state.companyProfile.benefits}</p><a href={state.companyProfile.website} target="_blank" rel="noreferrer">{state.companyProfile.website}</a></div>
        </Card>
      </section>
    </div>
  );
}

function AdminOperationsView({ state, notify }: { state: DemoState; notify: (text: string) => void }) {
  const [tab, setTab] = useState("studenti");
  return (
    <div className="page-stack">
      <section className="module-intro"><div><span className="eyebrow">Fakultetsko upravljanje</span><h2>Jedinstveni pregled ekosustava zapošljivosti.</h2><p>Studenti, poslodavci, oglasi, prijave, odobravanja, speed dating i događaji.</p></div></section>
      <section className="metric-grid four">
        <MetricCard icon={<Student />} label="Studenti i alumni" value="1.248" note="93% aktivnih profila" />
        <MetricCard icon={<Buildings />} label="Poslodavci" value="64" note="7 čeka odobrenje" />
        <MetricCard icon={<Briefcase />} label="Aktivni oglasi" value={`${state.createdAds.filter((ad) => ad.active).length + 37}`} note="Sve vrste prilika" />
        <MetricCard icon={<CalendarCheck />} label="Speed dating" value="86" note="Zakazanih termina" />
      </section>
      <div className="tabs admin-ops-tabs">
        {["studenti", "poslodavci", "oglasi", "prijave", "odobravanja", "speed dating", "eventi"].map((item) => <button className={tab === item ? "active" : ""} key={item} onClick={() => setTab(item)}>{item}</button>)}
      </div>
      {tab === "studenti" && <Card title="Svi studenti i alumni"><DataTable headers={["Kandidat", "Status", "Smjer", "Readiness", "Lokacija"]} rows={candidates.map((candidate) => [candidate.name, candidate.userType, candidate.studyProgram, String(candidate.score), candidate.residence])} /></Card>}
      {tab === "poslodavci" && <Card title="Svi poslodavci"><DataTable headers={["Poslodavac", "Status", "Aktivni oglasi", "Kandidati", "Akcija"]} rows={employers.map((employer, index) => [employer.name, index === 4 ? "Čeka odobrenje" : "Odobren", String(index + 1), String(8 + index * 4), index === 4 ? "Odobri" : "Otvori"])} action={(value) => notify(`${value}: status poslodavca je ažuriran.`)} /></Card>}
      {tab === "oglasi" && <Card title="Svi oglasi"><DataTable headers={["Oglas", "Poslodavac", "Vrsta", "Pregledi", "Prijave"]} rows={state.createdAds.map((ad) => [ad.title, "Žito d.o.o.", ad.type, String(ad.views), String(ad.applications)])} /></Card>}
      {tab === "prijave" && <Card title="Sve prijave"><DataTable headers={["Kandidat", "Oglas", "Status", "Posljednja promjena"]} rows={[["Ivan Horvat", "Junior analitičar agro tržišta", "Pozvan na intervju", "14.06.2026."], ["Lea Marić", "Praksa u biljnoj proizvodnji", "Pregledana", "13.06.2026."], ["Petra Šarić", "Voditelj proizvodnje", "Ponuda poslana", "12.06.2026."]]} /></Card>}
      {tab === "odobravanja" && <Card title="Zahtjevi za odobravanje"><DataTable headers={["Vrsta", "Podnositelj", "Datum", "Status", "Akcija"]} rows={[["Novi poslodavac", "Agro Invest", "14.06.2026.", "Čeka", "Odobri"], ["Oglas za stipendiju", "Belje", "13.06.2026.", "Čeka", "Odobri"], ["Event", "Alumni klub", "12.06.2026.", "Čeka", "Odobri"]]} action={(value) => notify(`${value}: zahtjev je odobren.`)} /></Card>}
      {tab === "speed dating" && <Card title="Speed Dating termini"><DataTable headers={["Student", "Poslodavac", "Termin", "Fit score", "Status"]} rows={[["Ivan Horvat", "Žito", "17.06. 10:00", "91%", "Potvrđeno"], ["Lea Marić", "Belje", "17.06. 10:10", "88%", "Potvrđeno"], ["Toni Jelić", "VUPIK", "17.06. 10:20", "84%", "Čeka potvrdu"]]} /></Card>}
      {tab === "eventi" && <Card title="Karijerni eventi"><DataTable headers={["Event", "Datum", "Prijavljeni", "Organizator", "Akcija"]} rows={[["FAZOS Career Breakpoint", "20.06.2026.", "186", "FAZOS", "Otvori"], ["Dan poslodavaca", "03.07.2026.", "94", "Career centar", "Otvori"], ["Alumni mentorstvo", "10.07.2026.", "42", "Alumni klub", "Otvori"]]} action={(value) => notify(`${value}: otvoreni su detalji eventa.`)} /></Card>}
    </div>
  );
}

function MentorshipView({
  role,
  state,
  setState,
  notify
}: {
  role: Role;
  state: DemoState;
  setState: (state: DemoState | ((current: DemoState) => DemoState)) => void;
  notify: (text: string) => void;
}) {
  const alumni = role === "alumni";
  const [recommendedCandidateId, setRecommendedCandidateId] = useState("ivan");
  const [recommendedRole, setRecommendedRole] = useState("Junior analitičar u agribiznisu");
  const [recommendationNote, setRecommendationNote] = useState("Preporučujem kandidata zbog odgovornosti, analitičkog pristupa i motivacije za učenje.");
  const selectedRecommendationCandidate = candidates.find((candidate) => candidate.id === recommendedCandidateId) ?? candidates[0];
  const sendAlumniRecommendation = () => {
    setState((current) => ({
      ...current,
      mentorRecommendations: [
        {
          id: `alumni-recommendation-${Date.now()}`,
          candidateId: selectedRecommendationCandidate.id,
          candidateName: selectedRecommendationCandidate.name,
          targetRole: recommendedRole,
          employer: "Alumni preporuka poslodavcima",
          note: recommendationNote,
          status: "Alumni preporuka evidentirana"
        },
        ...current.mentorRecommendations
      ]
    }));
    notify(`Preporuka za kandidata ${selectedRecommendationCandidate.name} je evidentirana.`);
  };
  return (
    <div className="page-stack">
      <section className="module-intro"><div><span className="eyebrow">Mentorstvo</span><h2>{alumni ? "Vaše iskustvo nekome može promijeniti smjer." : "Usmjeravanje koje pretvara potencijal u napredak."}</h2><p>{alumni ? "Odgovorite studentima, postavite ciljeve i podijelite iskustvo." : "Pronađite mentora prema studiju, interesima i karijernim ciljevima."}</p></div></section>
      <div className="mentor-grid">
        {[{ name: "Ana Babić", title: "Voditeljica projekata · Podravka Agri", image: "/assets/ana-babic.png", match: 94 }, { name: "prof. Marko Kovač", title: "Profesor · digitalna poljoprivreda", image: "/assets/marko-kovac.png", match: 89 }].map((mentor) => <article className="mentor-card" key={mentor.name}><img src={mentor.image} alt={mentor.name} /><span className="match-pill">{mentor.match}% podudarnost</span><h3>{mentor.name}</h3><p>{mentor.title}</p><div className="skill-tags"><span>Karijerni razvoj</span><span>Agribiznis</span></div><button className="button button-primary button-full" onClick={() => { setState((current) => ({ ...current, mentorshipRequested: true })); notify(alumni ? "Pitanje studenta je otvoreno. Možete poslati odgovor." : "Zahtjev za mentorstvo je poslan."); }}>{state.mentorshipRequested ? <><Check /> Aktivno mentorstvo</> : alumni ? "Odgovori studentu" : "Zatraži mentorstvo"}</button></article>)}
      </div>
      {alumni && (
        <Card title="Preporuči studenta ili alumnija">
          <div className="form-grid">
            <label>Kandidat<select value={recommendedCandidateId} onChange={(event) => setRecommendedCandidateId(event.target.value)}>{candidates.map((candidate) => <option value={candidate.id} key={candidate.id}>{candidate.name} · {candidate.userType}</option>)}</select></label>
            <label>Pozicija za koju ga preporučujete<input value={recommendedRole} onChange={(event) => setRecommendedRole(event.target.value)} /></label>
            <label className="span-two">Obrazloženje preporuke<textarea value={recommendationNote} onChange={(event) => setRecommendationNote(event.target.value)} /></label>
          </div>
          <div className="card-footer-actions"><button className="button button-primary" onClick={sendAlumniRecommendation}><PaperPlaneTilt /> Pošalji preporuku</button></div>
        </Card>
      )}
    </div>
  );
}

function InterventionsView({ notify }: { notify: (text: string) => void }) {
  return (
    <div className="page-stack">
      <section className="module-intro"><div><span className="eyebrow">Karijerne intervencije</span><h2>Usmjerite podršku tamo gdje najviše vrijedi.</h2><p>AI prioriteti kombiniraju readiness score, dovršenost profila i aktivnosti.</p></div><button className="button button-secondary" onClick={() => notify("AI izvještaj intervencija je preuzet.")}><DownloadSimple /> Preuzmi AI izvještaj</button></section>
      <Card title="Studenti za prioritetni kontakt">
        <DataTable headers={["Student", "Score", "Nedostaje", "Preporučena intervencija", "Akcija"]} rows={[["Luka Matić", "29", "CV, praksa", "Individualne konzultacije", "Pošalji preporuku"], ["Petra Šarić", "41", "Fotografija, CV", "Radionica CV-a", "Predloži radionicu"], ["Nikola Barić", "46", "AI intervju", "Simulacija razgovora", "Zakaži termin"], ["Mia Horvat", "49", "Praksa", "Povezivanje s Beljem", "Pošalji praksu"]]} action={(value) => notify(`${value} je uspješno evidentirano.`)} />
      </Card>
    </div>
  );
}

function AnalyticsView({ role, state, notify }: { role: Role; state: DemoState; notify: (text: string) => void }) {
  const admin = role === "administrator";
  if (admin) {
    return <EmploymentAnalytics state={state} notify={notify} />;
  }
  const data = admin ? [{ name: "Studenti", value: 1734 }, { name: "Alumni", value: 482 }, { name: "Poslodavci", value: 86 }, { name: "Mentori", value: 124 }] : [{ name: "Pregledi", value: 142 }, { name: "Prijave", value: 48 }, { name: "Intervjui", value: 17 }, { name: "Ponude", value: 6 }];
  return (
    <div className="page-stack">
      <section className="module-intro"><div><span className="eyebrow">{admin ? "Analitika fakulteta" : "Analitika učinka"}</span><h2>{admin ? "Podaci koji usmjeravaju odluke." : "Od pregleda oglasa do zaposlenja."}</h2><p>Interaktivni pregled ključnih pokazatelja u demo okruženju.</p></div><div className="inline-actions"><button className="button button-secondary" onClick={() => notify("CSV izvještaj je izvezen.")}>Izvezi CSV</button><button className="button button-primary" onClick={() => notify("PDF izvještaj je izvezen.")}><FilePdf /> Izvezi PDF</button></div></section>
      <section className="metric-grid four">
        {data.map((item, index) => <MetricCard key={item.name} icon={index % 2 ? <ChartLineUp /> : <UsersThree />} label={item.name} value={item.value.toLocaleString("hr-HR")} note={`+${[12, 8, 17, 5][index]}% prema prošlom razdoblju`} />)}
      </section>
      <section className="two-column">
        <Card title="Aktivnost po mjesecima"><AnalyticsBar admin={admin} /></Card>
        <Card title={admin ? "Korisnici po ulozi" : "Izvor kvalitetnih kandidata"}><AnalyticsPie admin={admin} /></Card>
      </section>
      <Card title={admin ? "Ključni operativni pokazatelji" : "Učinak aktivnih oglasa"}>
        <DataTable headers={admin ? ["Pokazatelj", "Vrijednost", "Promjena", "Status"] : ["Oglas", "Pregledi", "Prijave", "Konverzija"]} rows={admin ? [["Generirani CV-evi", String(state.cvVersions.length + 628), "+18%", "Dobro"], ["AI intervjui", "412", "+31%", "Rast"], ["Studenti bez prakse", "67", "-9%", "Poboljšanje"], ["GDPR zahtjevi", "2", "0%", "U roku"]] : [["Praksa u agroanalitici", "482", "28", "5,8%"], ["Junior stručnjak nabave", "361", "19", "5,3%"], ["Projekt održive proizvodnje", "204", "11", "5,4%"]]} />
      </Card>
    </div>
  );
}

function EmploymentAnalytics({ state, notify }: { state: DemoState; notify: (text: string) => void }) {
  const [search, setSearch] = useState("");
  const [employer, setEmployer] = useState("Svi poslodavci");
  const [county, setCounty] = useState("Sve županije");
  const [studyProgram, setStudyProgram] = useState("Svi smjerovi");
  const [status, setStatus] = useState("Svi statusi");
  const [graduationYear, setGraduationYear] = useState("Sve generacije");
  const [selectedEmployment, setSelectedEmployment] = useState<(typeof employments)[number] | null>(null);

  const employerOptions = Array.from(new Set(employments.map((item) => item.employer)));
  const countyOptions = Array.from(new Set(employments.map((item) => item.county)));
  const studyOptions = Array.from(new Set(employments.map((item) => item.studyProgram)));
  const yearOptions = Array.from(new Set(employments.map((item) => item.graduationYear))).sort((a, b) => b - a);

  const filtered = employments.filter((item) => {
    const query = search.toLowerCase();
    return (
      [item.person, item.employer, item.position, item.location, item.sector].join(" ").toLowerCase().includes(query) &&
      (employer === "Svi poslodavci" || item.employer === employer) &&
      (county === "Sve županije" || item.county === county) &&
      (studyProgram === "Svi smjerovi" || item.studyProgram === studyProgram) &&
      (status === "Svi statusi" || item.status === status) &&
      (graduationYear === "Sve generacije" || item.graduationYear === Number(graduationYear))
    );
  });

  const employed = filtered.filter((item) => item.status === "Zaposlen" || item.status === "Zaposlena");
  const internships = filtered.filter((item) => item.status === "Praksa");
  const employerCounts = Array.from(new Set(filtered.map((item) => item.employer)))
    .map((name) => ({
      name,
      value: filtered.filter((item) => item.employer === name).length
    }))
    .sort((a, b) => b.value - a.value);
  const studyCounts = Array.from(new Set(filtered.map((item) => item.studyProgram)))
    .map((name) => ({
      name,
      value: filtered.filter((item) => item.studyProgram === name).length
    }))
    .sort((a, b) => b.value - a.value);

  const exportCsv = () => {
    const headers = ["Osoba", "Status korisnika", "Smjer", "Godina završetka", "Poslodavac", "Pozicija", "Lokacija", "Početak", "Ugovor", "Status"];
    const rows = filtered.map((item) => [item.person, item.userType, item.studyProgram, item.graduationYear, item.employer, item.position, item.location, item.startDate, item.contract, item.status]);
    const csv = [headers, ...rows].map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(";")).join("\n");
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "FAZOS-zaposlenja.csv";
    link.click();
    URL.revokeObjectURL(url);
    notify("CSV registar zaposlenja je izvezen.");
  };

  const exportPdf = () => {
    const doc = new jsPDF({ orientation: "landscape" });
    doc.setFillColor(6, 60, 37);
    doc.rect(0, 0, 297, 30, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(19);
    doc.text("FAZOS KOMPAS - Analitika zaposlenja", 14, 18);
    doc.setTextColor(30, 45, 35);
    doc.setFontSize(10);
    doc.text(`Filtrirano zapisa: ${filtered.length} | Zaposlenja: ${employed.length} | Prakse: ${internships.length}`, 14, 40);
    let y = 52;
    filtered.slice(0, 15).forEach((item) => {
      doc.setTextColor(0, 103, 54);
      doc.text(`${item.person} - ${item.employer}`, 14, y);
      doc.setTextColor(45, 55, 48);
      doc.text(`${item.position} | ${item.location} | od ${item.startDate} | ${item.contract}`, 90, y);
      y += 9;
    });
    doc.save("FAZOS-analitika-zaposlenja.pdf");
    notify("PDF analitika zaposlenja je izvezena.");
  };

  const clearEmploymentFilters = () => {
    setSearch("");
    setEmployer("Svi poslodavci");
    setCounty("Sve županije");
    setStudyProgram("Svi smjerovi");
    setStatus("Svi statusi");
    setGraduationYear("Sve generacije");
  };

  return (
    <div className="page-stack">
      <section className="module-intro">
        <div><span className="eyebrow">Analitika ishoda studiranja</span><h2>Gdje rade studenti i alumni FAZOS-a?</h2><p>Registar zaposlenja, stručnih praksi, poslodavaca, lokacija i kretanja po generacijama.</p></div>
        <div className="inline-actions"><button className="button button-secondary" onClick={exportCsv}>Izvezi CSV</button><button className="button button-primary" onClick={exportPdf}><FilePdf /> Izvezi PDF</button></div>
      </section>

      <section className="metric-grid four">
        <MetricCard icon={<Briefcase />} label="Zaposleni u filtriranom skupu" value={`${employed.length}`} note={`${Math.round((employed.length / Math.max(filtered.length, 1)) * 100)}% evidentiranih ishoda`} />
        <MetricCard icon={<ClipboardText />} label="Aktivne stručne prakse" value={`${internships.length}`} note="Mogući budući poslodavci" />
        <MetricCard icon={<Buildings />} label="Različiti poslodavci" value={`${new Set(filtered.map((item) => item.employer)).size}`} note="U javnom i privatnom sektoru" />
        <MetricCard icon={<MapPin />} label="Područja zaposlenja" value={`${new Set(filtered.map((item) => item.county)).size}`} note="Županije u filtriranom skupu" />
      </section>

      <section className="employment-filters">
        <div className="talent-search">
          <MagnifyingGlass />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Pretraži osobu, poslodavca, poziciju, mjesto ili sektor..." />
          <span>{filtered.length} zapisa</span>
        </div>
        <div className="filter-grid employment">
          <label>Poslodavac<select value={employer} onChange={(event) => setEmployer(event.target.value)}><option>Svi poslodavci</option>{employerOptions.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label>Županija rada<select value={county} onChange={(event) => setCounty(event.target.value)}><option>Sve županije</option>{countyOptions.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label>Završeni smjer<select value={studyProgram} onChange={(event) => setStudyProgram(event.target.value)}><option>Svi smjerovi</option>{studyOptions.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label>Status<select value={status} onChange={(event) => setStatus(event.target.value)}><option>Svi statusi</option><option>Zaposlen</option><option>Zaposlena</option><option>Praksa</option></select></label>
          <label>Generacija<select value={graduationYear} onChange={(event) => setGraduationYear(event.target.value)}><option>Sve generacije</option>{yearOptions.map((item) => <option key={item}>{item}</option>)}</select></label>
          <button className="button button-secondary" onClick={clearEmploymentFilters}><Funnel /> Očisti filtre</button>
        </div>
      </section>

      <section className="two-column">
        <Card title="Broj osoba po poslodavcu">
          <EmploymentBar data={employerCounts} />
        </Card>
        <Card title="Zaposlenja i prakse po smjeru">
          <EmploymentBar data={studyCounts} horizontal />
        </Card>
      </section>

      <Card title="Registar zaposlenja i stručnih praksi">
        <div className="table-wrap employment-table">
          <table>
            <thead><tr><th>Osoba</th><th>Status</th><th>Smjer</th><th>Poslodavac i pozicija</th><th>Lokacija</th><th>Početak</th><th>Ugovor</th><th>Detalji</th></tr></thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td><strong>{item.person}</strong><small>{item.userType} · generacija {item.graduationYear}</small></td>
                  <td><span className={item.status === "Praksa" ? "status warning" : "status success"}>{item.status}</span></td>
                  <td>{item.studyProgram}</td>
                  <td><strong>{item.employer}</strong><small>{item.position}</small></td>
                  <td>{item.location}<small>{item.county}</small></td>
                  <td>{item.startDate}</td>
                  <td>{item.contract}</td>
                  <td><button className="text-button" onClick={() => setSelectedEmployment(item)}>Otvori <ArrowRight /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!filtered.length && <EmptyState title="Nema zapisa za odabrane filtre." text="Promijenite poslodavca, smjer, županiju, status ili generaciju." />}
      </Card>

      <section className="two-column">
        <Card title="Praćenje zapošljavanja nakon diplome">
          <div className="outcome-list">
            <div><span><strong>0 – 3 mjeseca</strong><small>Prvo zaposlenje nakon završetka studija</small></span><b>38%</b></div>
            <div><span><strong>4 – 6 mjeseci</strong><small>Zaposlenje unutar prvog semestra</small></span><b>21%</b></div>
            <div><span><strong>7 – 12 mjeseci</strong><small>Zaposlenje unutar godine dana</small></span><b>9%</b></div>
            <div><span><strong>Više od 12 mjeseci / bez podatka</strong><small>Potrebno dodatno praćenje</small></span><b>32%</b></div>
          </div>
        </Card>
        <Card title="Napomena o podacima" className="privacy-note">
          <ShieldCheck weight="duotone" />
          <p>Administrativna analitika prikazuje samo podatke za koje postoji pravna osnova ili privola. Osjetljivi karijerni podaci ne dijele se pojedinačnim poslodavcima.</p>
        </Card>
      </section>

      {selectedEmployment && (
        <div className="modal-backdrop" onClick={() => setSelectedEmployment(null)}>
          <section className="employment-modal" onClick={(event) => event.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedEmployment(null)}><X /></button>
            <span className="eyebrow">Evidencija karijernog ishoda</span>
            <h2>{selectedEmployment.person}</h2>
            <p>{selectedEmployment.studyProgram} · generacija {selectedEmployment.graduationYear}</p>
            <div className="employment-detail-grid">
              <div><small>POSLODAVAC</small><strong>{selectedEmployment.employer}</strong></div>
              <div><small>RADNO MJESTO</small><strong>{selectedEmployment.position}</strong></div>
              <div><small>SEKTOR</small><strong>{selectedEmployment.sector}</strong></div>
              <div><small>LOKACIJA</small><strong>{selectedEmployment.location}, {selectedEmployment.county}</strong></div>
              <div><small>POČETAK</small><strong>{selectedEmployment.startDate}</strong></div>
              <div><small>VRSTA ANGAŽMANA</small><strong>{selectedEmployment.contract}</strong></div>
            </div>
            <div className="employment-history">
              <h3>Karijerna vremenska crta</h3>
              <p><CheckCircle /> Završetak studija / aktualni studij evidentiran je u FAZOS sustavu.</p>
              <p><CheckCircle /> Karijerni ishod potvrđen je kroz alumni upitnik ili partnerskog poslodavca.</p>
              <p><CheckCircle /> Sljedeća provjera statusa planirana je za 01.12.2026.</p>
            </div>
            <button className="button button-primary button-full" onClick={() => { notify("Evidencija zaposlenja je označena kao ažurna."); setSelectedEmployment(null); }}><Check /> Potvrdi da je podatak ažuran</button>
          </section>
        </div>
      )}
    </div>
  );
}

function EmploymentBar({ data, horizontal = false }: { data: { name: string; value: number }[]; horizontal?: boolean }) {
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ left: horizontal ? 25 : 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={!horizontal} horizontal={horizontal} stroke="var(--border)" />
          {horizontal ? <><XAxis type="number" tickLine={false} axisLine={false} allowDecimals={false} /><YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={100} /></> : <><XAxis dataKey="name" tickLine={false} axisLine={false} /><YAxis tickLine={false} axisLine={false} allowDecimals={false} /></>}
          <Tooltip />
          <Bar dataKey="value" fill="#6fba2c" radius={horizontal ? [0, 8, 8, 0] : [8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function AnalyticsBar({ admin }: { admin: boolean }) {
  const data = [
    { month: "Sij", value: admin ? 420 : 78 },
    { month: "Vel", value: admin ? 510 : 92 },
    { month: "Ožu", value: admin ? 590 : 118 },
    { month: "Tra", value: admin ? 680 : 126 },
    { month: "Svi", value: admin ? 760 : 151 },
    { month: "Lip", value: admin ? 840 : 174 }
  ];
  return <div className="chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={data}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" /><XAxis dataKey="month" tickLine={false} axisLine={false} /><YAxis tickLine={false} axisLine={false} /><Tooltip /><Bar dataKey="value" fill="#6fba2c" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer></div>;
}

function AnalyticsPie({ admin }: { admin: boolean }) {
  const data = admin ? [{ name: "Studenti", value: 70 }, { name: "Alumni", value: 19 }, { name: "Ostali", value: 11 }] : [{ name: "AI preporuka", value: 46 }, { name: "Pretraga", value: 31 }, { name: "Događaj", value: 23 }];
  const colors = ["#063c25", "#6fba2c", "#c7ddaf"];
  return <div className="pie-wrap"><div className="chart"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={4}>{data.map((_, index) => <Cell fill={colors[index]} key={colors[index]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div><div className="chart-legend">{data.map((item, index) => <span key={item.name}><i style={{ background: colors[index] }} />{item.name}<b>{item.value}%</b></span>)}</div></div>;
}

function Avatar({ account, src }: { account: (typeof accounts)[Role]; src?: string }) {
  return src ? <img className="avatar" src={src} alt={account.name} /> : <span className="avatar avatar-fallback">{account.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span>;
}

function EmployerLogo({ name }: { name: string }) {
  const employer = employers.find((item) => item.name === name) ?? employers[0];
  return (
    <span className="employer-logo" style={{ "--logo-color": employer.color } as CSSProperties}>
      <img src={`https://www.google.com/s2/favicons?domain=${employer.domain}&sz=128`} alt={`${name} logo`} onError={(event) => { event.currentTarget.style.display = "none"; }} />
      <b>{name.slice(0, 2).toUpperCase()}</b>
    </span>
  );
}

function ReadinessGauge({ score }: { score: number }) {
  return (
    <div className="readiness">
      <div className="gauge" style={{ "--score": `${score * 3.6}deg` } as CSSProperties}><div><strong>{score}</strong><span>/ 100</span></div></div>
      <div><small>CAREER READINESS SCORE</small><strong>{score >= 81 ? "Visoko konkurentan kandidat" : score >= 56 ? "Spreman za tržište rada" : "Razvija se"}</strong><span>Sljedeće: završi AI intervju</span></div>
    </div>
  );
}

function MetricCard({ icon, label, value, note }: { icon: ReactNode; label: string; value: string; note: string }) {
  return <article className="metric-card"><span className="metric-icon">{icon}</span><div><small>{label}</small><strong>{value}</strong><p>{note}</p></div></article>;
}

function Card({ title, action, onAction, className = "", children }: { title?: string; action?: string; onAction?: () => void; className?: string; children: ReactNode }) {
  return <section className={`card ${className}`}>{(title || action) && <header className="card-header">{title && <h3>{title}</h3>}{action && <button onClick={onAction}>{action} <ArrowRight /></button>}</header>}<div className="card-body">{children}</div></section>;
}

function Task({ done, title, meta, onClick }: { done: boolean; title: string; meta: string; onClick?: () => void }) {
  return <button className="task" onClick={onClick}><span className={done ? "task-check done" : "task-check"}>{done && <Check weight="bold" />}</span><span><strong>{title}</strong><small>{meta}</small></span><ArrowRight /></button>;
}

function SectionHeading({ eyebrow, title, action, onAction }: { eyebrow: string; title: string; action?: string; onAction?: () => void }) {
  return <div className="section-heading"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></div>{action && <button className="text-button" onClick={onAction}>{action} <ArrowRight /></button>}</div>;
}

function OpportunityCard({ employer, title, meta, match }: { employer: string; title: string; meta: string; match: number }) {
  return <article className="opportunity-card"><div className="opportunity-top"><EmployerLogo name={employer} /><span className="match-pill">{match}% match</span></div><span className="eyebrow">{employer}</span><h3>{title}</h3><p>{meta}</p><button className="button button-secondary button-full">Pogledaj priliku <ArrowRight /></button></article>;
}

function MiniBarChart() {
  return <div className="mini-bars">{[42, 58, 52, 74, 68, 86, 78].map((height, index) => <span key={index}><i style={{ height: `${height}%` }} /><small>{["Pon", "Uto", "Sri", "Čet", "Pet", "Sub", "Ned"][index]}</small></span>)}</div>;
}

function DataTable({ headers, rows, action }: { headers: string[]; rows: string[][]; action?: (value: string) => void }) {
  return <div className="table-wrap"><table><thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={index}>{row.map((cell, cellIndex) => <td key={`${cell}-${cellIndex}`}>{action && cellIndex === row.length - 1 ? <button className="text-button" onClick={() => action(cell)}>{cell} <ArrowRight /></button> : cellIndex === row.length - 1 ? <span className="status success">{cell}</span> : cell}</td>)}</tr>)}</tbody></table></div>;
}

function EmptyState({ title = "Nema podataka", text = "Za ovaj prikaz trenutačno nema stavki." }: { title?: string; text?: string }) {
  return <div className="empty-state"><ClipboardText weight="duotone" /><h3>{title}</h3><p>{text}</p></div>;
}
