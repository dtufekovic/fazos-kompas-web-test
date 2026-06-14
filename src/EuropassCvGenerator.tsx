import { type CSSProperties, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle,
  Clock,
  DownloadSimple,
  Eye,
  FileArrowUp,
  FileCode,
  FilePdf,
  FileText,
  LinkedinLogo,
  PencilSimple,
  Plus,
  Printer,
  Robot,
  Sparkle,
  Trash,
  UserCircle
} from "@phosphor-icons/react";
import { Document, HeadingLevel, ImageRun, Packer, Paragraph, TextRun } from "docx";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import {
  calculateCvCompleteness,
  calculateLanguageLevel,
  createEmptyEntry,
  cvFullName,
  cvNavigation,
  defaultEuropassCvData,
  drivingCategories,
  repeatSectionConfigs,
  type CvEntry,
  type EuropassCvData,
  type FieldSpec,
  type RepeatSectionConfig,
  type RepeatSectionKey
} from "./cv-data";

type GeneratorTab = "uredi" | "pregled" | "analiza" | "pisanje" | "izvoz" | "povijest";

type Props = {
  photo: string;
  versions: string[];
  notify: (text: string, type?: "success" | "info" | "warning") => void;
  onGenerated: (label: string) => void;
};

const personalFields: FieldSpec[] = [
  { key: "firstName", label: "Ime" },
  { key: "lastName", label: "Prezime" },
  { key: "email", label: "E-mail" },
  { key: "phone", label: "Broj telefona" },
  { key: "address", label: "Adresa" },
  { key: "city", label: "Grad" },
  { key: "postalCode", label: "Poštanski broj" },
  { key: "country", label: "Država" },
  { key: "birthDate", label: "Datum rođenja", type: "date" },
  { key: "birthPlace", label: "Mjesto rođenja" },
  { key: "nationality", label: "Državljanstvo" },
  { key: "linkedin", label: "LinkedIn profil", type: "url" },
  { key: "website", label: "Web stranica", type: "url", span: 2 }
];

function loadCvData() {
  try {
    const stored = localStorage.getItem("fazos-europass-cv-v2");
    if (!stored) return defaultEuropassCvData;
    const parsed = JSON.parse(stored) as EuropassCvData;
    return {
      ...defaultEuropassCvData,
      ...parsed,
      personal: { ...defaultEuropassCvData.personal, ...parsed.personal },
      about: { ...defaultEuropassCvData.about, ...parsed.about },
      sections: { ...defaultEuropassCvData.sections, ...parsed.sections }
    };
  } catch {
    return defaultEuropassCvData;
  }
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function safeFilename(value: string) {
  return value.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
}

function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function entryLine(config: RepeatSectionConfig, item: CvEntry) {
  return config.fields
    .filter((field) => field.type !== "checkbox" && String(item[field.key] ?? "").trim())
    .map((field) => `${field.label}: ${String(item[field.key])}`)
    .join(" | ");
}

export function EuropassCvGenerator({ photo, versions, notify, onGenerated }: Props) {
  const [tab, setTab] = useState<GeneratorTab>("uredi");
  const [activeSection, setActiveSection] = useState<string>("personal");
  const [data, setData] = useState<EuropassCvData>(loadCvData);
  const [photoPreview, setPhotoPreview] = useState(photo);
  const [analysisDone, setAnalysisDone] = useState(false);
  const [importedFile, setImportedFile] = useState("");
  const [generatedLetter, setGeneratedLetter] = useState("");
  const [generatedLinkedIn, setGeneratedLinkedIn] = useState("");
  const [busy, setBusy] = useState("");
  const cvDocumentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem("fazos-europass-cv-v2", JSON.stringify(data));
  }, [data]);

  const completeness = useMemo(() => calculateCvCompleteness(data), [data]);
  const experienceCount = data.sections.experience.length;
  const keywordCount =
    data.sections.digitalSkills.length +
    data.sections.professionalSkills.length +
    data.sections.softSkills.length;
  const atsScore = Math.min(98, Math.round(completeness * 0.82 + Math.min(18, experienceCount * 5 + keywordCount)));

  const missingData = useMemo(() => {
    const missing: string[] = [];
    if (!data.personal.address) missing.push("adresa");
    if (!data.personal.linkedin) missing.push("LinkedIn profil");
    if (!data.about.goals) missing.push("profesionalni ciljevi");
    if (!data.sections.experience.length) missing.push("radno iskustvo");
    if (!data.sections.projects.length) missing.push("projekti");
    if (!data.sections.certificates.length) missing.push("certifikati");
    if (!data.sections.awards.length) missing.push("nagrade i priznanja");
    return missing;
  }, [data]);

  const setPersonal = (key: string, value: string) =>
    setData((current) => ({ ...current, personal: { ...current.personal, [key]: value } }));

  const setAbout = (key: string, value: string) =>
    setData((current) => ({ ...current, about: { ...current.about, [key]: value } }));

  const updateEntry = (section: RepeatSectionKey, id: string, key: string, value: string | boolean) =>
    setData((current) => ({
      ...current,
      sections: {
        ...current.sections,
        [section]: current.sections[section].map((item) => (item.id === id ? { ...item, [key]: value } : item))
      }
    }));

  const addEntry = (config: RepeatSectionConfig) => {
    setData((current) => ({
      ...current,
      sections: {
        ...current.sections,
        [config.key]: [...current.sections[config.key], createEmptyEntry(config)]
      }
    }));
    notify(`Dodan je novi unos: ${config.singular}.`, "info");
  };

  const removeEntry = (section: RepeatSectionKey, id: string) => {
    setData((current) => ({
      ...current,
      sections: {
        ...current.sections,
        [section]: current.sections[section].filter((item) => item.id !== id)
      }
    }));
    notify("Unos je uklonjen.", "info");
  };

  const generateSummary = () => {
    const education = data.sections.education[0];
    const experience = data.sections.experience[0];
    const skills = data.sections.digitalSkills.slice(0, 3).map((item) => item.name).filter(Boolean).join(", ");
    const summary = `${education?.program || "FAZOS"} kandidat usmjeren na ${data.about.targetPosition || "razvoj karijere u agribiznisu"}. Iskustvo stečeno ${experience?.employer ? `kod poslodavca ${experience.employer}` : "kroz stručne i projektne aktivnosti"} povezuje s kompetencijama kao što su ${skills || "analitika, komunikacija i timski rad"}. Motiviran je stvarati mjerljive rezultate i doprinositi održivoj poljoprivredi.`;
    setAbout("summary", summary);
    notify("AI je generirao profesionalni sažetak.");
  };

  const improveExperience = (id: string) => {
    const item = data.sections.experience.find((candidate) => candidate.id === id);
    if (!item) return;
    updateEntry(
      "experience",
      id,
      "responsibilities",
      `Samostalno prikupljanje i analiza poslovnih podataka, priprema jasnih izvještaja za ${item.employer || "poslodavca"} te koordinacija zadataka s članovima stručnog tima.`
    );
    updateEntry(
      "experience",
      id,
      "achievements",
      "Unaprijeđen postupak izvještavanja, smanjeno vrijeme obrade podataka za 30% i povećana preglednost ključnih pokazatelja."
    );
    notify("AI je profesionalno oblikovao odgovornosti i mjerljiva postignuća.");
  };

  const improveProject = (id: string) => {
    updateEntry(
      "projects",
      id,
      "description",
      "Projekt je povezao poslovnu analizu, održivu poljoprivredu i digitalne alate radi donošenja kvalitetnijih upravljačkih odluka."
    );
    updateEntry(
      "projects",
      id,
      "results",
      "Razvijen je primjenjiv model, validirani su ključni pokazatelji i predstavljene preporuke dionicima projekta."
    );
    notify("AI je dopunio opis i rezultate projekta.");
  };

  const buildPdf = async (classic = false) => {
    const source = cvDocumentRef.current;
    if (!source) {
      notify("CV dokument trenutačno nije spreman za izvoz.", "warning");
      return;
    }
    setBusy(classic ? "classic" : "europass");
    try {
      await document.fonts.ready;
      const images = Array.from(source.querySelectorAll("img"));
      await Promise.all(images.map((image) => image.complete ? Promise.resolve() : new Promise<void>((resolve) => {
        image.onload = () => resolve();
        image.onerror = () => resolve();
      })));
      const canvas = await html2canvas(source, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false
      });
      const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
      const pageWidth = 210;
      const pageHeight = 297;
      const imageHeight = (canvas.height * pageWidth) / canvas.width;
      const imageData = canvas.toDataURL("image/jpeg", 0.96);
      let position = 0;
      let remainingHeight = imageHeight;
      pdf.addImage(imageData, "JPEG", 0, position, pageWidth, imageHeight, undefined, "FAST");
      remainingHeight -= pageHeight;
      while (remainingHeight > 0) {
        position -= pageHeight;
        pdf.addPage();
        pdf.addImage(imageData, "JPEG", 0, position, pageWidth, imageHeight, undefined, "FAST");
        remainingHeight -= pageHeight;
      }
      pdf.save(`${classic ? "Klasicni" : "Europass"}-CV-${safeFilename(cvFullName(data))}.pdf`);
      onGenerated(classic ? "Klasični PDF" : "Europass PDF");
      notify(`${classic ? "Klasični" : "Europass"} PDF s fotografijom i izvornim rasporedom je generiran.`);
    } catch {
      notify("PDF nije bilo moguće generirati. Pokušajte ponovno nakon učitavanja fotografije.", "warning");
    } finally {
      setBusy("");
    }
  };

  const printCv = () => {
    document.body.classList.add("cv-print-mode");
    const cleanup = () => {
      document.body.classList.remove("cv-print-mode");
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
    window.setTimeout(cleanup, 1500);
  };

  const buildDocx = async () => {
    setBusy("docx");
    const children: Paragraph[] = [
      new Paragraph({
        heading: HeadingLevel.TITLE,
        children: [new TextRun({ text: cvFullName(data), bold: true, color: "063C25" })]
      }),
      new Paragraph({ text: `${data.personal.email} | ${data.personal.phone}` }),
      new Paragraph({ text: [data.personal.address, data.personal.postalCode, data.personal.city, data.personal.country].filter(Boolean).join(", ") }),
      new Paragraph({ heading: HeadingLevel.HEADING_1, text: "O meni" }),
      new Paragraph({ text: data.about.summary }),
      new Paragraph({ text: `Profesionalni ciljevi: ${data.about.goals}` }),
      new Paragraph({ text: `Ključne kompetencije: ${data.about.keyCompetencies}` })
    ];

    try {
      const photoResponse = await fetch(photoPreview);
      const photoData = await photoResponse.arrayBuffer();
      const contentType = photoResponse.headers.get("content-type") ?? "";
      const photoType: "jpg" | "png" = contentType.includes("jpeg") || /\.jpe?g(?:$|\?)/i.test(photoPreview) ? "jpg" : "png";
      children.unshift(
        new Paragraph({
          children: [
            new ImageRun({
              type: photoType,
              data: photoData,
              transformation: { width: 95, height: 110 },
              altText: {
                title: `Fotografija ${cvFullName(data)}`,
                description: "Fotografija kandidata u Europass životopisu",
                name: "CV fotografija"
              }
            })
          ]
        })
      );
    } catch {
      notify("Word dokument će se izvesti bez fotografije jer odabranu sliku nije moguće ugraditi.", "warning");
    }

    repeatSectionConfigs.forEach((config) => {
      if (!data.sections[config.key].length) return;
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, text: config.label }));
      data.sections[config.key].forEach((item) => {
        children.push(new Paragraph({ text: entryLine(config, item), bullet: { level: 0 } }));
      });
    });
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, text: "Vozačka dozvola" }));
    children.push(new Paragraph({ text: data.drivingLicenses.join(", ") || "Nije navedeno" }));

    const doc = new Document({ sections: [{ children }] });
    const blob = await Packer.toBlob(doc);
    downloadBlob(blob, `Europass-CV-${safeFilename(cvFullName(data))}.docx`);
    setBusy("");
    onGenerated("Word DOCX");
    notify("Word dokument s fotografijom je generiran.");
  };

  const buildXml = () => {
    const sectionXml = repeatSectionConfigs
      .map(
        (config) =>
          `<section id="${config.key}" label="${escapeXml(config.label)}">${data.sections[config.key]
            .map(
              (item) =>
                `<entry>${config.fields
                  .map((field) => `<${field.key}>${escapeXml(String(item[field.key] ?? ""))}</${field.key}>`)
                  .join("")}</entry>`
            )
            .join("")}</section>`
      )
      .join("");
    const xml = `<?xml version="1.0" encoding="UTF-8"?><europassCv><personal>${Object.entries(data.personal)
      .map(([key, value]) => `<${key}>${escapeXml(value)}</${key}>`)
      .join("")}</personal><about>${Object.entries(data.about)
      .map(([key, value]) => `<${key}>${escapeXml(value)}</${key}>`)
      .join("")}</about>${sectionXml}<drivingLicenses>${data.drivingLicenses
      .map((license) => `<license>${license}</license>`)
      .join("")}</drivingLicenses></europassCv>`;
    downloadBlob(new Blob([xml], { type: "application/xml;charset=utf-8" }), `Europass-CV-${safeFilename(cvFullName(data))}.xml`);
    onGenerated("Europass XML");
    notify("Europass XML je generiran.");
  };

  const buildLinkedIn = () => {
    const experience = data.sections.experience
      .map((item) => `${item.position} | ${item.employer}\n${item.responsibilities}\n${item.achievements}`)
      .join("\n\n");
    const education = data.sections.education.map((item) => `${item.program}, ${item.institution}`).join("\n");
    const skills = [...data.sections.digitalSkills, ...data.sections.professionalSkills].map((item) => item.name).filter(Boolean).join(", ");
    const text = `${cvFullName(data)}\n\nNASLOV\n${data.about.targetPosition}\n\nO MENI\n${data.about.summary}\n\nISKUSTVO\n${experience}\n\nOBRAZOVANJE\n${education}\n\nVJEŠTINE\n${skills}`;
    downloadBlob(new Blob([text], { type: "text/plain;charset=utf-8" }), `LinkedIn-profil-${safeFilename(cvFullName(data))}.txt`);
    onGenerated("LinkedIn format");
    notify("LinkedIn profil format je pripremljen.");
  };

  const handleImport = async (file: File) => {
    setImportedFile(file.name);
    setBusy("import");
    if (file.type.startsWith("text/") || /\.(txt|html)$/i.test(file.name)) {
      const text = await file.text();
      if (text.trim()) {
        setAbout("summary", text.trim().slice(0, 500));
      }
    } else {
      setData((current) => ({
        ...current,
        about: {
          ...current.about,
          summary: current.about.summary || "Uvezeni profesionalni profil spreman za daljnje uređivanje."
        }
      }));
    }
    window.setTimeout(() => {
      setBusy("");
      setAnalysisDone(true);
      setTab("analiza");
      notify(`AI import dokumenta „${file.name}” je završen.`);
    }, 650);
  };

  const generateWriting = (type: "letter" | "linkedin") => {
    if (type === "letter") {
      setGeneratedLetter(
        `Poštovani,\n\nprijavljujem se za poziciju ${data.about.targetPosition || "u vašoj organizaciji"}. Obrazovanje na programu ${data.sections.education[0]?.program || "FAZOS-a"} i iskustvo ${data.sections.experience[0]?.employer ? `kod ${data.sections.experience[0].employer}` : "na stručnim projektima"} omogućili su mi razvoj kompetencija iz područja ${data.about.keyCompetencies}. Posebno me motivira prilika da analitičkim pristupom i odgovornim radom doprinesem vašem timu.\n\nSrdačno,\n${cvFullName(data)}`
      );
      notify("Motivacijsko pismo je generirano.");
    } else {
      setGeneratedLinkedIn(
        `${data.about.summary}\n\nZanimaju me prilike povezane s pozicijom ${data.about.targetPosition || "u agribiznisu"}, osobito projekti koji spajaju održivost, podatke i razvoj poljoprivredne proizvodnje. Ključne kompetencije: ${data.about.keyCompetencies}.`
      );
      notify("LinkedIn sažetak je generiran.");
    }
  };

  const renderField = (
    field: FieldSpec,
    value: string | boolean,
    onChange: (value: string | boolean) => void
  ) => {
    if (field.type === "checkbox") {
      return (
        <label className="europass-check">
          <input type="checkbox" checked={Boolean(value)} onChange={(event) => onChange(event.target.checked)} />
          <span><Check /></span>
          {field.label}
        </label>
      );
    }
    if (field.type === "textarea") {
      return <textarea value={String(value)} placeholder={field.placeholder} onChange={(event) => onChange(event.target.value)} />;
    }
    if (field.type === "select") {
      return (
        <select value={String(value)} onChange={(event) => onChange(event.target.value)}>
          {field.options?.map((option) => <option key={option}>{option}</option>)}
        </select>
      );
    }
    return (
      <input
        type={field.type === "url" ? "url" : field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
        value={String(value)}
        placeholder={field.placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    );
  };

  const renderEditSection = () => {
    if (activeSection === "personal") {
      return (
        <section className="europass-form-card">
          <header><div><span>1</span><div><h3>Osobni podaci</h3><p>Obvezni kontaktni podaci i opcionalni podaci za potpun Europass profil.</p></div></div></header>
          <div className="europass-photo-row">
            <img src={photoPreview} alt={cvFullName(data)} />
            <div><strong>Fotografija</strong><p>Koristi se fotografija iz profila ili možete odabrati novu samo za CV.</p></div>
            <label className="button button-secondary">Promijeni fotografiju<input type="file" accept="image/*" hidden onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              setPhotoPreview(URL.createObjectURL(file));
              notify("Fotografija za CV je promijenjena.");
            }} /></label>
          </div>
          <div className="europass-field-grid">
            {personalFields.map((field) => (
              <label className={field.span === 2 ? "span-two" : ""} key={field.key}>
                {field.label}{["firstName", "lastName", "email", "phone"].includes(field.key) && <b>*</b>}
                {renderField(field, data.personal[field.key] ?? "", (value) => setPersonal(field.key, String(value)))}
              </label>
            ))}
          </div>
        </section>
      );
    }

    if (activeSection === "about") {
      return (
        <section className="europass-form-card">
          <header>
            <div><span>2</span><div><h3>O meni</h3><p>Profesionalni sažetak prilagođen ciljanoj poziciji.</p></div></div>
            <button className="button button-soft" onClick={generateSummary}><Sparkle /> AI generiraj sažetak</button>
          </header>
          <div className="europass-field-grid">
            <label className="span-two">Kratki profesionalni sažetak<textarea value={data.about.summary} onChange={(event) => setAbout("summary", event.target.value)} /></label>
            <label className="span-two">Profesionalni ciljevi<textarea value={data.about.goals} onChange={(event) => setAbout("goals", event.target.value)} /></label>
            <label className="span-two">Ključne kompetencije<textarea value={data.about.keyCompetencies} onChange={(event) => setAbout("keyCompetencies", event.target.value)} /></label>
            <label className="span-two">Tražena pozicija<input value={data.about.targetPosition} onChange={(event) => setAbout("targetPosition", event.target.value)} /></label>
          </div>
          <div className="ai-help-note"><Robot /><span>AI koristi obrazovanje, iskustvo, vještine i traženu poziciju. U demo načinu podaci se obrađuju lokalno.</span></div>
        </section>
      );
    }

    if (activeSection === "driving") {
      return (
        <section className="europass-form-card">
          <header><div><span>16</span><div><h3>Vozačka dozvola</h3><p>Označite sve kategorije koje posjedujete.</p></div></div></header>
          <div className="driving-grid">
            {drivingCategories.map((category) => {
              const selected = data.drivingLicenses.includes(category);
              return (
                <button
                  className={selected ? "driving-category active" : "driving-category"}
                  key={category}
                  onClick={() =>
                    setData((current) => ({
                      ...current,
                      drivingLicenses: selected
                        ? current.drivingLicenses.filter((item) => item !== category)
                        : [...current.drivingLicenses, category]
                    }))
                  }
                >
                  <span>{selected && <Check />}</span>{category}
                </button>
              );
            })}
          </div>
        </section>
      );
    }

    const config = repeatSectionConfigs.find((section) => section.key === activeSection);
    if (!config) return null;
    const sectionNumber = cvNavigation.findIndex((item) => item.id === activeSection) + 1;
    const items = data.sections[config.key];

    return (
      <section className="europass-form-card">
        <header>
          <div><span>{sectionNumber}</span><div><h3>{config.label}</h3><p>Možete dodati više unosa i urediti njihov redoslijed kroz sadržaj.</p></div></div>
          <button className="button button-secondary" onClick={() => addEntry(config)}><Plus /> Dodaj {config.singular}</button>
        </header>
        <div className="europass-repeater">
          {!items.length && (
            <div className="europass-empty">
              <FileText />
              <h4>Još nema unosa</h4>
              <p>Ova cjelina nije obvezna, ali kvalitetni podaci poboljšavaju ATS rezultat.</p>
              <button className="button button-primary" onClick={() => addEntry(config)}><Plus /> Dodaj prvi unos</button>
            </div>
          )}
          {items.map((item, index) => (
            <article className="europass-entry" key={String(item.id)}>
              <div className="europass-entry-heading">
                <span>{index + 1}</span>
                <strong>{String(item[config.fields[0].key] || `${config.label} ${index + 1}`)}</strong>
                <div>
                  {(config.key === "experience" || config.key === "projects") && (
                    <button className="text-button" onClick={() => config.key === "experience" ? improveExperience(String(item.id)) : improveProject(String(item.id))}><Sparkle /> AI pomoć</button>
                  )}
                  <button className="icon-button danger" onClick={() => removeEntry(config.key, String(item.id))} title="Ukloni unos"><Trash /></button>
                </div>
              </div>
              <div className="europass-field-grid">
                {config.fields.map((field) => (
                  <label className={field.span === 2 ? "span-two" : ""} key={field.key}>
                    {field.type !== "checkbox" && field.label}
                    {renderField(field, item[field.key] ?? "", (value) => updateEntry(config.key, String(item.id), field.key, value))}
                  </label>
                ))}
              </div>
              {config.key === "languages" && (
                <div className="language-result"><CheckCircle weight="fill" /><span>Automatski izračun ukupne razine</span><strong>{calculateLanguageLevel(item)}</strong></div>
              )}
            </article>
          ))}
        </div>
      </section>
    );
  };

  return (
    <div className="page-stack europass-generator">
      <section className="module-intro">
        <div>
          <span className="eyebrow">Europass CV generator</span>
          <h2>Potpun profesionalni profil na jednom mjestu.</h2>
          <p>17 strukturiranih cjelina, AI pomoć, ATS analiza i izvoz u pet formata.</p>
        </div>
        <div className="europass-progress-card">
          <div className="europass-progress-ring" style={{ "--cv-progress": `${completeness * 3.6}deg` } as CSSProperties}><strong>{completeness}%</strong></div>
          <span><b>Popunjenost CV-a</b><small>{missingData.length ? `${missingData.length} preporučenih dopuna` : "Svi ključni podaci su uneseni"}</small></span>
        </div>
      </section>

      <div className="cv-import-banner">
        <FileArrowUp />
        <div><strong>AI Import</strong><span>Učitajte PDF, Word ili izvoz LinkedIn profila. Demo će analizirati dokument i pripremiti podatke za uređivanje.</span>{importedFile && <small>Uvezeno: {importedFile}</small>}</div>
        <label className="button button-secondary">
          {busy === "import" ? "Analiziram..." : "Učitaj dokument"}
          <input type="file" accept=".pdf,.doc,.docx,.txt,.html" hidden onChange={(event) => event.target.files?.[0] && handleImport(event.target.files[0])} />
        </label>
      </div>

      <div className="tabs cv-main-tabs">
        <button className={tab === "uredi" ? "active" : ""} onClick={() => setTab("uredi")}><PencilSimple /> Uredi</button>
        <button className={tab === "pregled" ? "active" : ""} onClick={() => setTab("pregled")}><Eye /> Pregled</button>
        <button className={tab === "analiza" ? "active" : ""} onClick={() => setTab("analiza")}><Robot /> AI analiza</button>
        <button className={tab === "pisanje" ? "active" : ""} onClick={() => setTab("pisanje")}><Sparkle /> AI pisanje</button>
        <button className={tab === "izvoz" ? "active" : ""} onClick={() => setTab("izvoz")}><DownloadSimple /> Izvoz</button>
        <button className={tab === "povijest" ? "active" : ""} onClick={() => setTab("povijest")}><Clock /> Povijest</button>
      </div>

      {tab === "uredi" && (
        <div className="europass-editor-layout">
          <aside className="europass-section-nav">
            <header><strong>Cjeline životopisa</strong><span>{cvNavigation.length} cjelina</span></header>
            {cvNavigation.map((item, index) => {
              const count =
                item.id === "personal" || item.id === "about" || item.id === "driving"
                  ? null
                  : data.sections[item.id as RepeatSectionKey].length;
              return (
                <button className={activeSection === item.id ? "active" : ""} key={item.id} onClick={() => setActiveSection(item.id)}>
                  <span>{index + 1}</span><b>{item.label}</b>{count !== null && <em>{count}</em>}<ArrowRight />
                </button>
              );
            })}
          </aside>
          <div>{renderEditSection()}</div>
        </div>
      )}

      {tab === "pregled" && (
        <FullCvPreview
          data={data}
          photo={photoPreview}
          onExport={() => buildPdf(false)}
          onPrint={printCv}
        />
      )}

      {tab === "analiza" && (
        <section className="europass-analysis">
          {!analysisDone ? (
            <div className="analysis-empty">
              <div className="ai-orb"><Robot weight="duotone" /></div>
              <h3>AI analiza kvalitete i ATS prolaznosti</h3>
              <p>Provjerit ćemo potpunost, ključne riječi, mjerljive rezultate i usklađenost s ciljanom pozicijom.</p>
              <button className="button button-primary" onClick={() => { setAnalysisDone(true); notify("AI analiza CV-a je završena."); }}><Sparkle /> Pokreni analizu</button>
            </div>
          ) : (
            <>
              <div className="ai-score-grid">
                <article><span>Kvaliteta CV-a</span><strong>{Math.min(96, completeness + 8)}</strong><small>/ 100</small></article>
                <article><span>ATS score</span><strong>{atsScore}</strong><small>/ 100</small></article>
                <article><span>Popunjenost</span><strong>{completeness}</strong><small>%</small></article>
                <article><span>Ključne riječi</span><strong>{keywordCount}</strong><small>prepoznato</small></article>
              </div>
              <div className="two-column">
                <section className="card"><div className="card-body"><h3>Nedostajući podaci</h3><div className="ai-check-list">{missingData.length ? missingData.map((item) => <p key={item}><UserCircle /> Dodajte: <b>{item}</b></p>) : <p><CheckCircle weight="fill" /> Sve ključne cjeline su popunjene.</p>}</div></div></section>
                <section className="card"><div className="card-body"><h3>Prijedlozi poboljšanja</h3><div className="ai-check-list positive"><p><CheckCircle weight="fill" /> U prvoj trećini CV-a istaknite ciljanu poziciju.</p><p><CheckCircle weight="fill" /> Svako iskustvo povežite s mjerljivim rezultatom.</p><p><CheckCircle weight="fill" /> Koristite stručne ključne riječi iz oglasa.</p></div></div></section>
              </div>
            </>
          )}
        </section>
      )}

      {tab === "pisanje" && (
        <div className="ai-writing-grid">
          <section className="card">
            <div className="card-body">
              <span className="ai-writing-icon"><FileText /></span>
              <h3>Motivacijsko pismo</h3>
              <p>Generira se iz obrazovanja, iskustva, ciljane pozicije i kompetencija.</p>
              <button className="button button-primary" onClick={() => generateWriting("letter")}><Sparkle /> Generiraj pismo</button>
              {generatedLetter && <textarea className="generated-copy" value={generatedLetter} onChange={(event) => setGeneratedLetter(event.target.value)} />}
            </div>
          </section>
          <section className="card">
            <div className="card-body">
              <span className="ai-writing-icon"><LinkedinLogo /></span>
              <h3>LinkedIn sažetak</h3>
              <p>Priprema profesionalni „About” tekst i ključne kompetencije.</p>
              <button className="button button-primary" onClick={() => generateWriting("linkedin")}><Sparkle /> Generiraj sažetak</button>
              {generatedLinkedIn && <textarea className="generated-copy" value={generatedLinkedIn} onChange={(event) => setGeneratedLinkedIn(event.target.value)} />}
            </div>
          </section>
        </div>
      )}

      {tab === "izvoz" && (
        <div className="export-format-grid">
          <ExportCard icon={<FilePdf />} title="Europass PDF" text="Strukturirani PDF u FAZOS Europass vizualu." action="Preuzmi PDF" busy={busy === "europass"} onClick={() => buildPdf(false)} />
          <ExportCard icon={<FilePdf />} title="Klasični PDF" text="Jednostavan profesionalni dokument pogodan za prijave." action="Preuzmi PDF" busy={busy === "classic"} onClick={() => buildPdf(true)} />
          <ExportCard icon={<FileText />} title="Word (.docx)" text="Urediv dokument za dodatnu prilagodbu sadržaja." action="Preuzmi Word" busy={busy === "docx"} onClick={buildDocx} />
          <ExportCard icon={<FileCode />} title="Europass XML" text="Strukturirani format za prijenos podataka." action="Preuzmi XML" onClick={buildXml} />
          <ExportCard icon={<LinkedinLogo />} title="LinkedIn profil" text="Tekst pripremljen za unos u LinkedIn cjeline." action="Preuzmi format" onClick={buildLinkedIn} />
        </div>
      )}

      {tab === "povijest" && (
        <section className="card">
          <div className="card-header"><h3>Povijest generiranih verzija</h3></div>
          <div className="card-body history-list">
            {versions.map((version, index) => (
              <div key={`${version}-${index}`}>
                <span className="file-icon"><FileText weight="duotone" /></span>
                <span><strong>{version}</strong><small>{index === 0 ? "Najnovija verzija" : "Arhivirana verzija"}</small></span>
                <button className="button button-secondary" onClick={() => { setTab("izvoz"); notify("Odaberite format za ponovno preuzimanje.", "info"); }}><DownloadSimple /> Preuzmi</button>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="cv-print-source" ref={cvDocumentRef} aria-hidden="true">
        <FullCvDocument data={data} photo={photoPreview} />
      </div>
      <div className="cv-autosave"><CheckCircle weight="fill" /> Promjene se automatski spremaju u demo profil.</div>
    </div>
  );
}

function ExportCard({
  icon,
  title,
  text,
  action,
  busy = false,
  onClick
}: {
  icon: ReactNode;
  title: string;
  text: string;
  action: string;
  busy?: boolean;
  onClick: () => void;
}) {
  return (
    <article className="export-format-card">
      <span>{icon}</span>
      <h3>{title}</h3>
      <p>{text}</p>
      <button className="button button-secondary button-full" disabled={busy} onClick={onClick}>{busy ? "Generiram..." : action}<DownloadSimple /></button>
    </article>
  );
}

function FullCvDocument({ data, photo }: { data: EuropassCvData; photo: string }) {
  return (
    <div className="cv-paper europass-full-preview">
      <header>
        <img src={photo} alt={cvFullName(data)} />
        <div><span>EUROPASS</span><h2>{cvFullName(data)}</h2><p>{data.personal.email} · {data.personal.phone}</p><small>{[data.personal.city, data.personal.country, data.personal.linkedin].filter(Boolean).join(" · ")}</small></div>
      </header>
      <section><h3>O meni</h3><p>{data.about.summary}</p><p><b>Profesionalni cilj:</b> {data.about.goals}</p></section>
      {repeatSectionConfigs.map((config) => {
        const items = data.sections[config.key];
        if (!items.length) return null;
        return (
          <section key={config.key}>
            <h3>{config.label}</h3>
            <div className="cv-preview-entries">
              {items.map((item) => (
                <article key={String(item.id)}>
                  <strong>{String(item[config.fields[0].key] || config.label)}</strong>
                  <p>{entryLine(config, item)}</p>
                  {config.key === "languages" && <small>Ukupna CEFR razina: {calculateLanguageLevel(item)}</small>}
                </article>
              ))}
            </div>
          </section>
        );
      })}
      <section><h3>Vozačka dozvola</h3><p>{data.drivingLicenses.join(", ") || "Nije navedeno"}</p></section>
    </div>
  );
}

function FullCvPreview({
  data,
  photo,
  onExport,
  onPrint
}: {
  data: EuropassCvData;
  photo: string;
  onExport: () => void;
  onPrint: () => void;
}) {
  return (
    <div className="cv-preview-wrap">
      <FullCvDocument data={data} photo={photo} />
      <aside className="preview-actions">
        <span className="status success"><CheckCircle weight="fill" /> Spreman za izvoz</span>
        <h3>Europass pregled</h3>
        <p>Prikazane su sve popunjene cjeline. Prazne opcionalne cjeline automatski se izostavljaju iz dokumenta.</p>
        <button className="button button-primary button-full" onClick={onExport}><DownloadSimple /> Preuzmi Europass PDF</button>
        <button className="button button-secondary button-full" onClick={onPrint}><Printer /> Ispiši ovaj prikaz</button>
      </aside>
    </div>
  );
}
