'use strict';
/* Provjereni rječnik životopisa: hrvatski | engleski (britanski) | njemački.
   Oblik "a/b" daje muški i ženski rod. "-" znači da prijevod ovisi o rečenici, pa ga upisuje korisnik. */
const RJ = `
voditelj/voditeljica ključnih kupaca | Key Account Manager | Key-Account-Manager/Key-Account-Managerin
asistent/asistentica u prodaji | Sales Assistant | Vertriebsassistent/Vertriebsassistentin
prodajni/prodajna predstavnik/predstavnica | Sales Representative | Vertriebsmitarbeiter/Vertriebsmitarbeiterin
prodajni/prodajna predstavnik/predstavnica - pripravnik/pripravnica | Trainee Sales Representative | Trainee im Vertrieb
komercijalist/komercijalistica | Sales Representative | Vertriebsmitarbeiter/Vertriebsmitarbeiterin
voditelj/voditeljica prodaje | Sales Manager | Vertriebsleiter/Vertriebsleiterin
voditelj/voditeljica proizvodnje | Production Manager | Produktionsleiter/Produktionsleiterin
voditelj/voditeljica projekta | Project Manager | Projektleiter/Projektleiterin
voditelj/voditeljica projekata | Project Manager | Projektleiter/Projektleiterin
voditelj/voditeljica tima | Team Leader | Teamleiter/Teamleiterin
voditelj/voditeljica skladišta | Warehouse Manager | Lagerleiter/Lagerleiterin
voditelj/voditeljica poslovnice | Branch Manager | Filialleiter/Filialleiterin
voditelj/voditeljica marketinga | Marketing Manager | Marketingleiter/Marketingleiterin
voditelj/voditeljica nabave | Procurement Manager | Einkaufsleiter/Einkaufsleiterin
voditelj/voditeljica kvalitete | Quality Manager | Qualitätsmanager/Qualitätsmanagerin
direktor/direktorica | Director | Direktor/Direktorin
agronom/agronomka | Agronomist | Agronom/Agronomin
agronom/agronomka na terenu | Field Agronomist | Agronom/Agronomin im Außendienst
poljoprivredni/poljoprivredna savjetnik/savjetnica | Agricultural Adviser | Landwirtschaftsberater/Landwirtschaftsberaterin
savjetnik/savjetnica | Adviser | Berater/Beraterin
poljoprivrednik/poljoprivrednica | Farmer | Landwirt/Landwirtin
nositelj/nositeljica OPG-a | Family Farm Holder | Inhaber/Inhaberin eines landwirtschaftlichen Familienbetriebs
član/članica OPG-a | Family Farm Member | Mitglied eines landwirtschaftlichen Familienbetriebs
rad na OPG-u | work on a family farm | Arbeit in einem landwirtschaftlichen Familienbetrieb
rad na obiteljskom gospodarstvu | work on a family farm | Arbeit im landwirtschaftlichen Familienbetrieb
sezonski rad na OPG-u | seasonal work on a family farm | Saisonarbeit in einem landwirtschaftlichen Familienbetrieb
sezonski posao | seasonal job | Saisonarbeit
sezonski rad | seasonal work | Saisonarbeit
sezonski/sezonska radnik/radnica | Seasonal Worker | Saisonarbeiter/Saisonarbeiterin
sezonski poslovi u poljoprivredi | seasonal work in agriculture | Saisonarbeit in der Landwirtschaft
studentski posao | student job | Studentenjob
studentski poslovi | student jobs | Studentenjobs
povremeni posao | casual work | Gelegenheitsarbeit
honorarni posao | freelance work | Honorartätigkeit
stručna praksa | internship | Praktikum
praksa | internship | Praktikum
student/studentica na praksi | Intern | Praktikant/Praktikantin
student/studentica na stručnoj praksi | Intern | Praktikant/Praktikantin
praktikant/praktikantica | Intern | Praktikant/Praktikantin
pripravnik/pripravnica | Trainee | Trainee
vježbenik/vježbenica | Trainee | Trainee
promotor/promotorica | Promoter | Promoter/Promoterin
konobar/konobarica | Waiter/Waitress | Kellner/Kellnerin
pomoćni/pomoćna konobar/konobarica | Assistant Waiter/Waitress | Hilfskellner/Hilfskellnerin
barmen/barmenica | Barman/Barmaid | Barkeeper/Barkeeperin
kuhar/kuharica | Cook | Koch/Köchin
pomoćni/pomoćna kuhar/kuharica | Kitchen Assistant | Küchenhilfe
prodavač/prodavačica | Shop Assistant | Verkäufer/Verkäuferin
trgovac/trgovkinja | Shop Assistant | Verkäufer/Verkäuferin
blagajnik/blagajnica | Cashier | Kassierer/Kassiererin
skladištar/skladištarka | Warehouse Operative | Lagerist/Lageristin
skladišni/skladišna radnik/radnica | Warehouse Operative | Lagermitarbeiter/Lagermitarbeiterin
vozač/vozačica | Driver | Fahrer/Fahrerin
dostavljač/dostavljačica | Courier | Kurier/Kurierin
traktorist/traktoristica | Tractor Driver | Traktorfahrer/Traktorfahrerin
kombajner/kombajnerka | Combine Harvester Operator | Mähdrescherfahrer/Mähdrescherfahrerin
radnik/radnica u proizvodnji | Production Worker | Produktionsmitarbeiter/Produktionsmitarbeiterin
radnik/radnica u skladištu | Warehouse Operative | Lagermitarbeiter/Lagermitarbeiterin
radnik/radnica na farmi | Farm Worker | Arbeiter/Arbeiterin in der Tierhaltung
radnik/radnica u voćnjaku | Orchard Worker | Arbeiter/Arbeiterin im Obstbau
radnik/radnica u vinogradu | Vineyard Worker | Arbeiter/Arbeiterin im Weinbau
radnik/radnica u plasteniku | Greenhouse Worker | Arbeiter/Arbeiterin im Gewächshausanbau
berač/beračica voća | Fruit Picker | Erntehelfer/Erntehelferin im Obstbau
laborant/laborantica | Laboratory Technician | Laborant/Laborantin
istraživač/istraživačica | Researcher | Forscher/Forscherin
demonstrator/demonstratorica | Student Teaching Assistant | studentischer/studentische Tutor/Tutorin
recepcionar/recepcionarka | Receptionist | Rezeptionist/Rezeptionistin
administrativni/administrativna referent/referentica | Administrative Clerk | Verwaltungssachbearbeiter/Verwaltungssachbearbeiterin
administrator/administratorica | Administrator | Administrator/Administratorin
tehnolog/tehnologinja | Technologist | Technologe/Technologin
inženjer/inženjerka | Engineer | Ingenieur/Ingenieurin
kontrolor/kontrolorka kvalitete | Quality Controller | Qualitätsprüfer/Qualitätsprüferin
nastavnik/nastavnica | Teacher | Lehrer/Lehrerin
novinar/novinarka | Journalist | Journalist/Journalistin
ISP agent | ISP Agent | ISP-Agent
agent/agentica u pozivnom centru | Call Centre Agent | Callcenter-Agent/Callcenter-Agentin
operater/operaterka u pozivnom centru | Call Centre Agent | Callcenter-Agent/Callcenter-Agentin
član/članica | Member | Mitglied
aktivni/aktivna član/članica | Active Member | aktives Mitglied
počasni/počasna član/članica | Honorary Member | Ehrenmitglied
predsjednik/predsjednica | President | Vorsitzender/Vorsitzende
potpredsjednik/potpredsjednica | Vice President | stellvertretender/stellvertretende Vorsitzender/Vorsitzende
dopredsjednik/dopredsjednica | Vice President | stellvertretender/stellvertretende Vorsitzender/Vorsitzende
osnivač/osnivačica | Founder | Gründer/Gründerin
suosnivač/suosnivačica | Co-founder | Mitgründer/Mitgründerin
predsjednik/predsjednica studentskog zbora | President of the Student Council | Vorsitzender/Vorsitzende der Studierendenvertretung
predsjednik/predsjednica studentskog zbora Sveučilišta Josipa Jurja Strossmayera u Osijeku | President of the Student Council of Josip Juraj Strossmayer University of Osijek | Vorsitzender/Vorsitzende der Studierendenvertretung der Josip-Juraj-Strossmayer-Universität Osijek
član/članica studentskog zbora | member of the Student Council | Mitglied der Studierendenvertretung
član/članica hrvatskog studentskog zbora | member of the Croatian Student Council | Mitglied der kroatischen Studierendenvertretung
član/članica fakultetskog vijeća | member of the Faculty Council | Mitglied des Fakultätsrats
član/članica upravnog vijeća | member of the Governing Council | Mitglied des Verwaltungsrats
član/članica senata | member of the Senate | Mitglied des Senats
član/članica senata Sveučilišta Josipa Jurja Strossmayera | member of the Senate of Josip Juraj Strossmayer University | Mitglied des Senats der Josip-Juraj-Strossmayer-Universität
član/članica odbora za financije | member of the Finance Committee | Mitglied des Finanzausschusses
član/članica organizacijskog odbora | member of the organising committee | Mitglied des Organisationskomitees
član/članica povjerenstva za dodjelu nagrada | member of the Awards Committee | Mitglied der Kommission für die Vergabe von Auszeichnungen
član/članica ureda za kvalitetu studiranja | member of the Office for Quality of Studies | Mitglied des Büros für Studienqualität
predstavnik/predstavnica studenata | Student Representative | Studierendenvertreter/Studierendenvertreterin
volonter/volonterka | Volunteer | Freiwilliger/Freiwillige
volontiranje | volunteering | Freiwilligenarbeit
suradnik/suradnica | Associate | Mitarbeiter/Mitarbeiterin
suradnik/suradnica na projektu | Project Associate | Projektmitarbeiter/Projektmitarbeiterin
koordinator/koordinatorica | Coordinator | Koordinator/Koordinatorin
sudionik/sudionica | Participant | Teilnehmer/Teilnehmerin
izlagač/izlagačica | Presenter | Referent/Referentin
predavač/predavačica | Speaker | Referent/Referentin
organizator/organizatorica | Organiser | Organisator/Organisatorin
autor/autorica | Author | Autor/Autorin
koautor/koautorica | Co-author | Mitautor/Mitautorin
mentor/mentorica | Mentor | Mentor/Mentorin
trener/trenerica | Coach | Trainer/Trainerin
usmeno izlaganje | oral presentation | mündlicher Vortrag
posterska prezentacija | poster presentation | Posterpräsentation
poster | poster | Poster
vlasnik/vlasnica | Owner | Inhaber/Inhaberin

tehnička podrška | technical support | technischer Support
internet podrška | internet support | Internet-Support
korisnička podrška | customer support | Kundensupport
rad s kupcima | working with customers | Kundenbetreuung
rad s klijentima | working with clients | Kundenbetreuung
rad s ljudima | working with people | Arbeit mit Menschen
rad na blagajni | operating the cash register | Bedienung der Kasse
rad u skladištu | warehouse work | Lagerarbeit
rad na terenu | fieldwork | -
rad u laboratoriju | laboratory work | Laborarbeit
rad u timu | teamwork | Teamarbeit
rad u plasteniku | greenhouse work | Arbeit im Gewächshaus
rad u vinogradu | vineyard work | Arbeit im Weinberg
rad u voćnjaku | orchard work | Arbeit in der Obstanlage
rad na farmi | farm work | Arbeit in der Tierhaltung
rad s traktorom | operating a tractor | Arbeit mit dem Traktor
upravljanje traktorom | tractor driving | Fahren von Traktoren
upravljanje poljoprivrednim strojevima | operating agricultural machinery | Bedienung von Landmaschinen
vođenje evidencije | record keeping | Führung von Aufzeichnungen
vođenje dokumentacije | keeping documentation | Führung von Unterlagen
vođenje sastanaka | chairing meetings | Leitung von Besprechungen
pisanje izvještaja | report writing | Erstellung von Berichten
izrada izvještaja | report preparation | Erstellung von Berichten
izrada poslovnog plana | preparation of a business plan | Erstellung eines Geschäftsplans
izrada poslovnih planova | preparation of business plans | Erstellung von Geschäftsplänen
poslovni plan | business plan | Geschäftsplan
izrada ponuda | preparation of quotations | Erstellung von Angeboten
naručivanje robe | ordering goods | Warenbestellung
zaprimanje robe | receiving goods | Warenannahme
izdavanje robe | issuing goods | Warenausgabe
pakiranje proizvoda | product packaging | Verpackung von Produkten
sortiranje proizvoda | product sorting | Sortierung von Produkten
prodaja proizvoda | product sales | Verkauf von Produkten
prodaja | sales | Vertrieb
nabava | procurement | Einkauf
logistika | logistics | Logistik
marketing | marketing | Marketing
računovodstvo | accounting | Buchhaltung
knjigovodstvo | bookkeeping | Buchführung
financije | finance | Finanzen
organizacija događaja | event organisation | Organisation von Veranstaltungen
organizacija događanja | event organisation | Organisation von Veranstaltungen
organizacija rada | work organisation | Arbeitsorganisation
upravljanje projektima | project management | Projektmanagement
vođenje projekata | project management | Projektleitung
priprema projekata | project preparation | Projektvorbereitung
EU projekti | EU projects | EU-Projekte
EU fondovi | EU funds | EU-Fonds
analiza podataka | data analysis | Datenanalyse
statistička obrada podataka | statistical data processing | statistische Datenauswertung
statistička analiza | statistical analysis | statistische Analyse
obrada podataka | data processing | Datenverarbeitung
prikupljanje podataka | data collection | Datenerhebung
unos podataka | data entry | Dateneingabe
analiza tržišta | market analysis | Marktanalyse
analitika tržišta | market analytics | Marktanalyse
istraživanje tržišta | market research | Marktforschung
analiza troškova | cost analysis | Kostenanalyse
kontrola kvalitete | quality control | Qualitätskontrolle
osiguranje kvalitete | quality assurance | Qualitätssicherung
sigurnost hrane | food safety | Lebensmittelsicherheit
zaštita na radu | occupational health and safety | Arbeitsschutz
zaštita okoliša | environmental protection | Umweltschutz
održavanje strojeva | machinery maintenance | Wartung von Maschinen
održavanje poljoprivrednih strojeva | maintenance of agricultural machinery | Wartung von Landmaschinen
poljoprivredni strojevi | agricultural machinery | Landmaschinen
poljoprivredna mehanizacija | agricultural machinery | Landtechnik
sjetva | sowing | Aussaat
sadnja | planting | Pflanzung
žetva | harvest | Ernte
berba voća | fruit picking | Obsternte
berba povrća | vegetable picking | Gemüseernte
berba grožđa | grape harvest | Weinlese
berba jabuka | apple picking | Apfelernte
rezidba voćaka | pruning of fruit trees | Obstbaumschnitt
rezidba vinove loze | vine pruning | Rebschnitt
gnojidba | fertilisation | Düngung
navodnjavanje | irrigation | Bewässerung
obrada tla | tillage | Bodenbearbeitung
uzorkovanje tla | soil sampling | Entnahme von Bodenproben
analiza tla | soil analysis | Bodenanalyse
plodored | crop rotation | Fruchtfolge
suzbijanje korova | weed control | Unkrautbekämpfung
zaštita bilja | plant protection | Pflanzenschutz
integrirana zaštita bilja | integrated pest management | integrierter Pflanzenschutz
uzgoj povrća | vegetable growing | Gemüseanbau
uzgoj voća | fruit growing | Obstanbau
uzgoj cvijeća | flower growing | Blumenanbau
hranidba stoke | livestock feeding | Fütterung von Nutzvieh
hranidba životinja | animal feeding | Fütterung von Tieren
hranidba | animal nutrition | Tierernährung
mužnja | milking | Melken
mužnja krava | milking cows | Melken von Kühen
njega životinja | animal care | Tierpflege
dobrobit životinja | animal welfare | Tierwohl
biosigurnost | biosecurity | Biosicherheit
precizna poljoprivreda | precision agriculture | Präzisionslandwirtschaft
senzorna analiza | sensory analysis | sensorische Analyse
senzorna analiza vina | sensory analysis of wine | sensorische Weinanalyse
podrumarstvo | cellar management | Kellerwirtschaft
ratarstvo | arable farming | Ackerbau
stočarstvo | livestock farming | Viehhaltung
povrćarstvo | vegetable growing | Gemüsebau
cvjećarstvo | floriculture | Zierpflanzenbau
pčelarstvo | beekeeping | Imkerei
lovstvo | game management | Jagdwirtschaft
svinjogojstvo | pig farming | Schweinehaltung
govedarstvo | cattle farming | Rinderhaltung
mliječno govedarstvo | dairy farming | Milchviehhaltung
peradarstvo | poultry farming | Geflügelhaltung
ovčarstvo | sheep farming | Schafhaltung
kozarstvo | goat farming | Ziegenhaltung
sjemenarstvo | seed production | Saatgutproduktion
vinarstvo | winemaking | Weinbereitung
vinogradarstvo | viticulture | Weinbau
tržište poljoprivrednih proizvoda | agricultural products market | Markt für Agrarprodukte
ruralni razvoj | rural development | ländliche Entwicklung
ruralni turizam | rural tourism | ländlicher Tourismus
agroturizam | agritourism | Agrotourismus
tvornica stočne hrane | animal feed factory | Futtermittelfabrik
mesna industrija | meat industry | Fleischindustrie
prehrambena industrija | food industry | Lebensmittelindustrie
unapređenje prodaje | sales promotion | Verkaufsförderung
promocija proizvoda | product promotion | Produktwerbung
farma koka nesilica | laying hen farm | Legehennenbetrieb
farma svinja | pig farm | Schweinemastbetrieb
farma muznih krava | dairy farm | Milchviehbetrieb
skladište | warehouse | Lager
pakirnica | packing station | Packstelle

timski rad | teamwork | Teamarbeit
vođenje tima | team leadership | Teamleitung
vođenje ljudi | people management | Personalführung
komunikacijske vještine | communication skills | Kommunikationsfähigkeit
dobre komunikacijske vještine | good communication skills | gute Kommunikationsfähigkeit
komunikativnost | communication skills | Kommunikationsfähigkeit
organizacijske vještine | organisational skills | Organisationsfähigkeit
dobre organizacijske vještine | good organisational skills | gute Organisationsfähigkeit
prezentacijske vještine | presentation skills | Präsentationsfähigkeit
pregovaračke vještine | negotiation skills | Verhandlungsgeschick
pregovaranje | negotiation | Verhandlungsführung
prilagodljivost | adaptability | Anpassungsfähigkeit
fleksibilnost | flexibility | Flexibilität
odgovornost | sense of responsibility | Verantwortungsbewusstsein
pouzdanost | reliability | Zuverlässigkeit
samostalnost | ability to work independently | Selbstständigkeit
kreativnost | creativity | Kreativität
preciznost | precision | Genauigkeit
upornost | perseverance | Ausdauer
motiviranost | motivation | Motivation
rješavanje problema | problem-solving | Problemlösung
upravljanje vremenom | time management | Zeitmanagement
planiranje | planning | Planung
javni nastup | public speaking | öffentliches Auftreten
rad pod pritiskom | ability to work under pressure | Belastbarkeit
aktivno slušanje | active listening | aktives Zuhören
donošenje odluka | decision-making | Entscheidungsfindung
analitičko razmišljanje | analytical thinking | analytisches Denken
kritičko razmišljanje | critical thinking | kritisches Denken
brzo učenje | ability to learn quickly | schnelle Auffassungsgabe
mentorstvo | mentoring | Mentoring

informatička pismenost | computer literacy | Computerkenntnisse
dobra informatička pismenost | good computer literacy | gute Computerkenntnisse
vrlo dobra informatička pismenost | very good computer literacy | sehr gute Computerkenntnisse
odlična informatička pismenost | excellent computer literacy | ausgezeichnete Computerkenntnisse
rad na računalu | computer skills | Computerkenntnisse
obrada teksta | word processing | Textverarbeitung
tablični kalkulatori | spreadsheets | Tabellenkalkulation
izrada prezentacija | creating presentations | Erstellung von Präsentationen
baze podataka | databases | Datenbanken
društvene mreže | social media | soziale Medien
upravljanje društvenim mrežama | social media management | Social-Media-Management
e-pošta | email | E-Mail
internet | internet | Internet
programiranje | programming | Programmierung
komunikacijski programi | communication software | Kommunikationssoftware
izrada web stranica | website development | Erstellung von Websites
grafički dizajn | graphic design | Grafikdesign
umjetna inteligencija | artificial intelligence | künstliche Intelligenz

trčanje | running | Laufen
čitanje | reading | Lesen
čitanje knjiga | reading books | Lesen von Büchern
glazba | music | Musik
sport | sport | Sport
nogomet | football | Fußball
košarka | basketball | Basketball
rukomet | handball | Handball
odbojka | volleyball | Volleyball
tenis | tennis | Tennis
stolni tenis | table tennis | Tischtennis
plivanje | swimming | Schwimmen
biciklizam | cycling | Radfahren
vožnja bicikla | cycling | Radfahren
planinarenje | hiking | Bergwandern
skijanje | skiing | Skifahren
putovanja | travelling | Reisen
putovanje | travelling | Reisen
fotografija | photography | Fotografie
kuhanje | cooking | Kochen
film | film | Film
filmovi | films | Filme
ples | dancing | Tanzen
šah | chess | Schach
ribolov | fishing | Angeln
lov | hunting | Jagd
vrtlarstvo | gardening | Gartenarbeit
crtanje | drawing | Zeichnen
slikanje | painting | Malen
pisanje | writing | Schreiben
pjevanje | singing | Singen
sviranje gitare | playing the guitar | Gitarre spielen
sviranje klavira | playing the piano | Klavier spielen
sviranje tamburice | playing the tamburica | Tamburica spielen
teretana | gym training | Krafttraining
fitness | fitness | Fitness
jahanje | horse riding | Reiten
folklor | folk dancing | Volkstanz
priroda | nature | Natur
boravak u prirodi | spending time in nature | Aufenthalt in der Natur
životinje | animals | Tiere

agroekonomika | Agricultural Economics | Agrarökonomie
agrarna ekonomika | Agricultural Economics | Agrarökonomie
bilinogojstvo | Plant Production | Pflanzenbau
biljna proizvodnja | Plant Production | Pflanzenproduktion
ishrana bilja i tloznanstvo | Plant Nutrition and Soil Science | Pflanzenernährung und Bodenkunde
oplemenjivanje bilja i sjemenarstvo | Plant Breeding and Seed Production | Pflanzenzüchtung und Saatgutproduktion
ekološka poljoprivreda | Organic Agriculture | Ökologische Landwirtschaft
digitalna poljoprivreda | Digital Agriculture | Digitale Landwirtschaft
hortikultura | Horticulture | Gartenbau
povrćarstvo i cvjećarstvo | Vegetable and Flower Growing | Gemüse- und Zierpflanzenbau
voćarstvo | Fruit Growing | Obstbau
vinogradarstvo i vinarstvo | Viticulture and Winemaking | Weinbau und Weinbereitung
voćarstvo, vinogradarstvo i vinarstvo | Fruit Growing, Viticulture and Winemaking | Obstbau, Weinbau und Weinbereitung
mehanizacija | Agricultural Mechanisation | Agrartechnik
zootehnika | Animal Production | Tierproduktion
specijalna zootehnika | Specialised Animal Production | Spezielle Tierproduktion
hranidba domaćih životinja | Nutrition of Domestic Animals | Ernährung landwirtschaftlicher Nutztiere
lovstvo i pčelarstvo | Game Management and Beekeeping | Jagdwirtschaft und Imkerei
poljoprivreda | Agriculture | Landwirtschaft
mag. ing. agr. | mag. ing. agr. (Master's degree in Agriculture) | mag. ing. agr. (Masterabschluss in Agrarwissenschaften)
univ. mag. ing. agr. | univ. mag. ing. agr. (Master's degree in Agriculture) | univ. mag. ing. agr. (Masterabschluss in Agrarwissenschaften)
univ. bacc. ing. agr. | univ. bacc. ing. agr. (Bachelor's degree in Agriculture) | univ. bacc. ing. agr. (Bachelorabschluss in Agrarwissenschaften)
bacc. ing. agr. | bacc. ing. agr. (professional Bachelor's degree in Agriculture) | bacc. ing. agr. (berufsorientierter Bachelorabschluss in Agrarwissenschaften)
dipl. ing. agr. | dipl. ing. agr. (pre-Bologna university degree in Agriculture) | dipl. ing. agr. (Diplomabschluss in Agrarwissenschaften)
magistar/magistra inženjer/inženjerka agronomije | Master's degree in Agronomy | Masterabschluss in Agronomie
sveučilišni/sveučilišna prvostupnik/prvostupnica inženjer/inženjerka agronomije | Bachelor's degree in Agronomy | Bachelorabschluss in Agronomie
prvostupnik/prvostupnica | Bachelor's degree | Bachelorabschluss
preddiplomski studij | undergraduate studies | Bachelorstudium
prijediplomski studij | undergraduate studies | Bachelorstudium
diplomski studij | graduate studies | Masterstudium
doktorski studij | doctoral studies | Doktoratsstudium
preddiplomski sveučilišni studij | undergraduate university studies | universitäres Bachelorstudium
sveučilišni preddiplomski studij | undergraduate university studies | universitäres Bachelorstudium
sveučilišni prijediplomski studij | undergraduate university studies | universitäres Bachelorstudium
diplomski sveučilišni studij | graduate university studies | universitäres Masterstudium
sveučilišni diplomski studij | graduate university studies | universitäres Masterstudium
srednja škola | secondary school | Sekundarschule
srednja stručna sprema | secondary education | Sekundarschulabschluss
gimnazija | grammar school | Gymnasium
opća gimnazija | general grammar school | allgemeinbildendes Gymnasium
tehničar/tehničarka cestovnog prometa | Road Traffic Technician | Straßenverkehrstechniker/Straßenverkehrstechnikerin
poljoprivredni/poljoprivredna tehničar/tehničarka | Agricultural Technician | Landwirtschaftstechniker/Landwirtschaftstechnikerin
veterinarski/veterinarska tehničar/tehničarka | Veterinary Technician | Veterinärtechniker/Veterinärtechnikerin
prehrambeni/prehrambena tehničar/tehničarka | Food Technician | Lebensmitteltechniker/Lebensmitteltechnikerin
agrotehničar/agrotehničarka | Agricultural Technician | Agrartechniker/Agrartechnikerin
hotelijersko-turistički/hotelijersko-turistička tehničar/tehničarka | Hotel and Tourism Technician | Hotel- und Tourismustechniker/Tourismustechnikerin
računalni/računalna tehničar/tehničarka | Computer Technician | Computertechniker/Computertechnikerin
tečaj engleskog jezika | English language course | Englischkurs
tečaj njemačkog jezika | German language course | Deutschkurs
tečaj prve pomoći | first aid course | Erste-Hilfe-Kurs
prva pomoć | first aid | Erste Hilfe
vozačka dozvola | driving licence | Führerschein
dekanova nagrada | Dean's Award | Auszeichnung des Dekans
rektorova nagrada | Rector's Award | Auszeichnung des Rektors
stipendija | scholarship | Stipendium
stipendija za izvrsnost | scholarship for excellence | Exzellenzstipendium
pohvala | commendation | Belobigung
`;
/* nazivi ustanova; svi ostali nazivi (tvrtke, udruge) ostaju u izvorniku */
const RJN = `
Fakultet agrobiotehničkih znanosti Osijek | Faculty of Agrobiotechnical Sciences Osijek | Fakultät für Agrobiotechnische Wissenschaften Osijek
FAZOS | Faculty of Agrobiotechnical Sciences Osijek | Fakultät für Agrobiotechnische Wissenschaften Osijek
Poljoprivredni fakultet Osijek | Faculty of Agriculture in Osijek | Landwirtschaftliche Fakultät in Osijek
Poljoprivredni fakultet u Osijeku | Faculty of Agriculture in Osijek | Landwirtschaftliche Fakultät in Osijek
Sveučilište Josipa Jurja Strossmayera u Osijeku | Josip Juraj Strossmayer University of Osijek | Josip-Juraj-Strossmayer-Universität Osijek
Studentski centar Osijek | Student Centre Osijek | Studentenzentrum Osijek
Studentski centar u Osijeku | Student Centre Osijek | Studentenzentrum Osijek
Sveučilište u Zagrebu | University of Zagreb | Universität Zagreb
Hrvatska agencija za poljoprivredu i hranu | Croatian Agency for Agriculture and Food | Kroatische Agentur für Landwirtschaft und Ernährung
Ministarstvo poljoprivrede | Ministry of Agriculture | Ministerium für Landwirtschaft
Ministarstvo poljoprivrede, šumarstva i ribarstva | Ministry of Agriculture, Forestry and Fisheries | Ministerium für Landwirtschaft, Forstwirtschaft und Fischerei
Hrvatski Crveni križ | Croatian Red Cross | Kroatisches Rotes Kreuz
Crveni križ | Red Cross | Rotes Kreuz
Elektrotehnička i prometna škola Osijek | Secondary School of Electrical Engineering and Transport Osijek | Schule für Elektrotechnik und Verkehr Osijek
Poljoprivredna i veterinarska škola Osijek | Agricultural and Veterinary School Osijek | Landwirtschafts- und Veterinärschule Osijek
vlastiti OPG | own family farm | eigener landwirtschaftlicher Familienbetrieb
`;
/* država | EN | DE | pridjev uz državljanstvo EN | DE | hrvatski oblici pridjeva */
const RJD = `
Hrvatska | Croatia | Kroatien | Croatian | kroatisch | hrvatsk
Bosna i Hercegovina | Bosnia and Herzegovina | Bosnien und Herzegowina | Bosnian and Herzegovinian | bosnisch-herzegowinisch | bosanskohercegovačk
Srbija | Serbia | Serbien | Serbian | serbisch | srpsk
Slovenija | Slovenia | Slowenien | Slovenian | slowenisch | slovensk
Mađarska | Hungary | Ungarn | Hungarian | ungarisch | mađarsk
Crna Gora | Montenegro | Montenegro | Montenegrin | montenegrinisch | crnogorsk
Sjeverna Makedonija | North Macedonia | Nordmazedonien | Macedonian | nordmazedonisch | makedonsk
Kosovo | Kosovo | Kosovo | Kosovar | kosovarisch | kosovsk
Austrija | Austria | Österreich | Austrian | österreichisch | austrijsk
Njemačka | Germany | Deutschland | German | deutsch | njemačk
Švicarska | Switzerland | Schweiz | Swiss | schweizerisch | švicarsk
Italija | Italy | Italien | Italian | italienisch | talijansk
Francuska | France | Frankreich | French | französisch | francusk
Španjolska | Spain | Spanien | Spanish | spanisch | španjolsk
Portugal | Portugal | Portugal | Portuguese | portugiesisch | portugalsk
Nizozemska | Netherlands | Niederlande | Dutch | niederländisch | nizozemsk
Belgija | Belgium | Belgien | Belgian | belgisch | belgijsk
Irska | Ireland | Irland | Irish | irisch | irsk
Ujedinjeno Kraljevstvo | United Kingdom | Vereinigtes Königreich | British | britisch | britansk
Velika Britanija | United Kingdom | Vereinigtes Königreich | British | britisch | britansk
Danska | Denmark | Dänemark | Danish | dänisch | dansk
Švedska | Sweden | Schweden | Swedish | schwedisch | švedsk
Norveška | Norway | Norwegen | Norwegian | norwegisch | norvešk
Finska | Finland | Finnland | Finnish | finnisch | finsk
Poljska | Poland | Polen | Polish | polnisch | poljsk
Češka | Czechia | Tschechien | Czech | tschechisch | češk
Slovačka | Slovakia | Slowakei | Slovak | slowakisch | slovačk
Rumunjska | Romania | Rumänien | Romanian | rumänisch | rumunjsk
Bugarska | Bulgaria | Bulgarien | Bulgarian | bulgarisch | bugarsk
Grčka | Greece | Griechenland | Greek | griechisch | grčk
Ukrajina | Ukraine | Ukraine | Ukrainian | ukrainisch | ukrajinsk
Albanija | Albania | Albanien | Albanian | albanisch | albansk
Turska | Türkiye | Türkei | Turkish | türkisch | tursk
SAD | United States | USA | American | US-amerikanisch | američk
Kanada | Canada | Kanada | Canadian | kanadisch | kanadsk
Australija | Australia | Australien | Australian | australisch | australsk
`;
const RJJ = `
hrvatski | Croatian | Kroatisch
engleski | English | Englisch
njemački | German | Deutsch
talijanski | Italian | Italienisch
francuski | French | Französisch
španjolski | Spanish | Spanisch
portugalski | Portuguese | Portugiesisch
mađarski | Hungarian | Ungarisch
slovenski | Slovenian | Slowenisch
srpski | Serbian | Serbisch
bosanski | Bosnian | Bosnisch
makedonski | Macedonian | Mazedonisch
ruski | Russian | Russisch
ukrajinski | Ukrainian | Ukrainisch
poljski | Polish | Polnisch
češki | Czech | Tschechisch
slovački | Slovak | Slowakisch
rumunjski | Romanian | Rumänisch
bugarski | Bulgarian | Bulgarisch
albanski | Albanian | Albanisch
turski | Turkish | Türkisch
nizozemski | Dutch | Niederländisch
švedski | Swedish | Schwedisch
norveški | Norwegian | Norwegisch
danski | Danish | Dänisch
grčki | Greek | Griechisch
latinski | Latin | Latein
kineski | Chinese | Chinesisch
japanski | Japanese | Japanisch
arapski | Arabic | Arabisch
romski | Romani | Romani
hrvatski znakovni jezik | Croatian Sign Language | Kroatische Gebärdensprache
`;
const RJG = `Beč | Vienna | Wien\nZagreb | Zagreb | Zagreb\nBeograd | Belgrade | Belgrad\nRim | Rome | Rom\nPariz | Paris | Paris\nPrag | Prague | Prag\nVenecija | Venice | Venedig\nMilano | Milan | Mailand\nTrst | Trieste | Triest\nBruxelles | Brussels | Brüssel\nPečuh | Pécs | Pécs\nBudimpešta | Budapest | Budapest\nBratislava | Bratislava | Bratislava\nVaršava | Warsaw | Warschau\nLondon | London | London\nMünchen | Munich | München\nBerlin | Berlin | Berlin\nHamburg | Hamburg | Hamburg\nSarajevo | Sarajevo | Sarajevo\nLjubljana | Ljubljana | Ljubljana`;
