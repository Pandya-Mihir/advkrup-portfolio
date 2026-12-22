import type { SiteFaq } from "./faqs";

/**
 * The Dholera SIR documents: the library page `/dholera-sir-documents` and
 * the pages for the Development Plan, the GDCR and the SIR Act.
 *
 * Every entry is a Government of Gujarat, GIDB (Apex Authority) or DSIRDA
 * document. Numbers and dates are given as printed; where a scan is unclear
 * the entry says so rather than guessing. Summaries say what a document
 * does, never what a buyer may do under it. The PDFs are copied into
 * `public/docs/dholera/` by `scripts/render-tp-maps/copy-docs.mjs`; the plan
 * PDFs come from `build.mjs` under `public/maps/dholera/`.
 *
 * Kept free of `@/` imports so `node --test` can load it directly.
 */

export const DOCS_PATH = "/dholera-sir-documents";
export const DP_PATH = "/dholera-development-plan";
export const GDCR_PATH = "/dholera-gdcr";
export const ACT_PATH = "/gujarat-sir-act-2009";
export const DOCS_UPDATED = "2026-12-23";

const DOCS = "/docs/dholera";
const MAPS = "/maps/dholera";

export type DocGroup = "establishment" | "development-plan" | "tp-schemes" | "land";

export const DOC_GROUPS: { id: DocGroup; title: string; intro: string }[] = [
  {
    id: "establishment",
    title: "The SIR and its authority",
    intro: "The Act that allows special investment regions, the notification declaring the Dholera SIR, and the one constituting DSIRDA.",
  },
  {
    id: "development-plan",
    title: "Development Plan",
    intro: "The sanctioned Development Plan for the whole region: its land-use map and its building regulations (GDCR).",
  },
  {
    id: "tp-schemes",
    title: "Town planning schemes",
    intro: "The notices and sanctions for TP Schemes 1 to 6, from the intention to make each scheme to the sanction of its draft.",
  },
  {
    id: "land",
    title: "Government land orders",
    intro: "Revenue Department orders of 2008–09 allotting and reserving Government land for the airport, the corridor and the SIR.",
  },
];

export type DholeraDoc = {
  id: string;
  group: DocGroup;
  title: string;
  issuer: string;
  /** As printed. */
  number?: string;
  /** As printed, in words. */
  date: string;
  language: "English" | "Gujarati";
  pages: number;
  summary: string;
  file: string;
  related?: { href: string; label: string };
};

const tpPage = (n: number) => ({ href: `/dholera-tp-scheme-map/tps-${n}`, label: `TP Scheme ${n} map` });
const APEX = "SIR Apex Authority (GIDB)";

export const DHOLERA_DOCS: DholeraDoc[] = [
  {
    id: "sir-act",
    group: "establishment",
    title: "The Gujarat Special Investment Region Act, 2009",
    issuer: "Gujarat Legislature",
    number: "Gujarat Act No. 2 of 2009",
    date: "Published 3 March 2009; in force from 6 January 2009",
    language: "English",
    pages: 24,
    summary: "The law under which special investment regions are declared and developed in Gujarat. It sets up the Apex Authority (GIDB) and the regional development authorities, and provides for the development plan and town planning schemes.",
    file: `${DOCS}/gujarat-sir-act-2009.pdf`,
    related: { href: ACT_PATH, label: "About the SIR Act" },
  },
  {
    id: "sir-declaration",
    group: "establishment",
    title: "Declaration of the Dholera Special Investment Region",
    issuer: "Industries and Mines Department, Government of Gujarat",
    number: "GHU-14/SIR/112009/253/(1)/I",
    date: "22 May 2009 (Gazette, 4 June 2009)",
    language: "English",
    pages: 2,
    summary: "Declares the Dholera Special Investment Region under sections 3 and 4 of the SIR Act: 22 revenue villages of Dhandhuka and Barwala talukas, 879.3377 sq km, with each village's area in the schedule. (Page 2 also carries an unrelated Revenue Department notice.)",
    file: `${DOCS}/dholera-sir-declaration-2009.pdf`,
    related: { href: "/dholera-village-maps", label: "Village maps" },
  },
  {
    id: "dsirda",
    group: "establishment",
    title: "Constitution of the Dholera SIR Development Authority (DSIRDA)",
    issuer: "Industries and Mines Department, Government of Gujarat",
    number: "GHU/10/07/SIR/I 12010/81450/I",
    date: "16 February 2010 (Gazette Extra No. 43)",
    language: "English",
    pages: 1,
    summary: "Constitutes the Dholera Special Investment Regional Development Authority under sections 8, 9, 10 and 15 of the SIR Act: nine members chaired by the Principal Secretary, Industries and Mines, with its headquarters at Gandhinagar.",
    file: `${DOCS}/dsirda-constitution-2010.pdf`,
  },
  {
    id: "dp-sanction",
    group: "development-plan",
    title: "Sanction of the Dholera Development Plan",
    issuer: APEX,
    number: "SIRAA/01/2012/525",
    date: "10 September 2012",
    language: "English",
    pages: 3,
    summary: "Sanctions DSIRDA's Draft Development Plan with its General Development Control Regulations as the Final Development Plan, in force from 10 September 2012. The draft was published on 5 January 2011 and its modifications on 5 January 2012.",
    file: `${DOCS}/dholera-development-plan-sanction-2012.pdf`,
    related: { href: DP_PATH, label: "Development Plan" },
  },
  {
    id: "land-use-map",
    group: "development-plan",
    title: "Proposed land-use plan, 2010–2040",
    issuer: "DSIRDA",
    date: "Sanctioned 10 September 2012",
    language: "English",
    pages: 1,
    summary: "The Development Plan's map of the region in 15 land-use zones, with roads, villages and the coastal regulation zone. Its title block still reads \"Draft Development Plan\" alongside the sanction note. Not to scale.",
    file: `${MAPS}/dholera-development-plan-land-use-map.pdf`,
    related: { href: DP_PATH, label: "Zoomable land-use map" },
  },
  {
    id: "gdcr",
    group: "development-plan",
    title: "General Development Control Regulations (GDCR), Gujarati",
    issuer: "DSIRDA",
    date: "Sanctioned 10 September 2012",
    language: "Gujarati",
    pages: 336,
    summary: "Report 2 of the Development Plan: the regulations for development permission, zones, building requirements, sub-division and more, in 30 chapters. Its running header still reads \"Draft\".",
    file: `${DOCS}/dholera-gdcr-gujarati.pdf`,
    related: { href: GDCR_PATH, label: "About the GDCR" },
  },
  {
    id: "tp-3-4-intention",
    group: "tp-schemes",
    title: "Intention to make Draft TP Schemes 3 and 4",
    issuer: "DSIRDA",
    date: "Gazette Part II (Ext.), 5 January 2012",
    language: "Gujarati",
    pages: 7,
    summary: "Public notice of DSIRDA's intention to make Draft TP Scheme 3 (66.60 sq km, 8 villages) and Draft TP Scheme 4 (60.00 sq km, 8 villages), with their boundaries by survey number.",
    file: `${DOCS}/dholera-tp-3-4-intention-2012.pdf`,
    related: tpPage(3),
  },
  {
    id: "tp-5-6-intention",
    group: "tp-schemes",
    title: "Intention to make Draft TP Schemes 5 and 6",
    issuer: "DSIRDA",
    date: "Gazette Part II (Ext.), 5 January 2012",
    language: "Gujarati",
    pages: 6,
    summary: "Public notice of DSIRDA's intention to make Draft TP Scheme 5 (74.75 sq km, 5 villages) and Draft TP Scheme 6 (67.33 sq km, 5 villages), with their boundaries by survey number.",
    file: `${DOCS}/dholera-tp-5-6-intention-2012.pdf`,
    related: tpPage(5),
  },
  {
    id: "tp-3-4-draft",
    group: "tp-schemes",
    title: "Draft TP Schemes 3 and 4 published for objections",
    issuer: "DSIRDA",
    date: "Gazette No. 63, 15 September 2012",
    language: "Gujarati",
    pages: 4,
    summary: "Notices publishing the draft proposals of TP Schemes 3 and 4, inviting objections within one month, by 14 October 2012.",
    file: `${DOCS}/dholera-tp-3-4-draft-publication-2012.pdf`,
    related: tpPage(4),
  },
  {
    id: "tp-5-6-draft",
    group: "tp-schemes",
    title: "Draft TP Schemes 5 and 6 published for objections",
    issuer: "DSIRDA",
    date: "Gazette No. 63, 15 September 2012",
    language: "Gujarati",
    pages: 4,
    summary: "Notices publishing the draft proposals of TP Schemes 5 and 6, inviting objections within one month, by 14 October 2012.",
    file: `${DOCS}/dholera-tp-5-6-draft-publication-2012.pdf`,
    related: tpPage(6),
  },
  {
    id: "tp-1-2-sanction-1",
    group: "tp-schemes",
    title: "Sanction of Draft TP Scheme 1 (Gazette page 323-1)",
    issuer: APEX,
    number: "SIRAA/03/2012/566-A",
    date: "3 October 2012 (Gazette Extra No. 323, 11 October 2012)",
    language: "English",
    pages: 1,
    summary: "First page of the sanction of Draft TP Scheme 1: its recitals, including that the draft was submitted to the Apex Authority on 15 September 2012.",
    file: `${DOCS}/dholera-tp-1-2-sanction-2012-page-1.pdf`,
    related: tpPage(1),
  },
  {
    id: "tp-1-2-sanction-2",
    group: "tp-schemes",
    title: "Sanction of Draft TP Schemes 1 and 2 (Gazette page 323-2)",
    issuer: APEX,
    number: "SIRAA/04/2012/566-B",
    date: "3 October 2012 (Gazette Extra No. 323, 11 October 2012)",
    language: "English",
    pages: 1,
    summary: "Sanctions Draft TP Scheme 1 and Draft TP Scheme 2 without modifications, and keeps each scheme open for inspection.",
    file: `${DOCS}/dholera-tp-1-2-sanction-2012-page-2.pdf`,
    related: tpPage(2),
  },
  ...([
    [3, "SIRAA/06/2013/439", "Sodhi, Sangasar, Panchi, Sandhida, Mundi, Dholera, Otariya and Cher"],
    [4, "SIRAA/07/2013/440", "Dholera, Mundi, Panchi, Bhangadh, Hebatpur, Zankhi, Mahadevpura and Sandhida"],
    [5, "SIRAA/08/2013/441", "Sodhi, Sangasar, Panchi, Bavaliyari and Hebatpur"],
    [6, "SIRAA/09/2013/442", "Bhangadh, Hebatpur, Zankhi, Bavaliyari and Mingalpur"],
  ] as const).map(([n, number, villages]): DholeraDoc => ({
    id: `tp-${n}-sanction`,
    group: "tp-schemes",
    title: `Sanction of Draft TP Scheme ${n}`,
    issuer: APEX,
    number,
    date: "24 October 2013",
    language: "English",
    pages: 4,
    summary: `Sanctions Draft TP Scheme ${n} (${villages}) subject to the modifications listed in its schedule, which the Town Planning Officer is to follow while finalising the scheme.`,
    file: `${DOCS}/dholera-tp-${n}-sanction-2013.pdf`,
    related: tpPage(n),
  })),
  {
    id: "airport-land",
    group: "land",
    title: "Government land allotted for the new international airport",
    issuer: "Revenue Department, Government of Gujarat",
    number: "JMN/162008/2352/A.1",
    date: "August 2008 (day unclear on the scan)",
    language: "English",
    pages: 2,
    summary: "Allots 1,690.22 ha of Government land in Pipli, Pacchham and Valinda (Dhandhuka taluka) to GICC for a new international airport, on new, impartible and restricted tenure.",
    file: `${DOCS}/dholera-airport-land-allotment-2008.pdf`,
  },
  {
    id: "land-reservation",
    group: "land",
    title: "Government land reserved for the corridor and the SIR",
    issuer: "Revenue Department, Government of Gujarat",
    number: "જમન-૧૬૦૮-૨૭૨૩-અ.૧ and જમન-૧૬૦૯-૫૪૦-અ.૧",
    date: "About 19 September 2008 and 19 February 2009",
    language: "Gujarati",
    pages: 2,
    summary: "Two letters to the Collector, Ahmedabad: the first reserves Government land in 18 villages for the Ahmedabad–Dholera Industrial Corridor; the second reserves land in 7 villages for the Dholera SIR and the international airport.",
    file: `${DOCS}/dholera-land-reservation-2008-2009.pdf`,
  },
];

/** Area of each village as declared in the 2009 SIR notification, sq km. */
export const SIR_VILLAGE_AREAS: Record<string, number> = {
  Bavaliyari: 111.2724,
  Bhadiyad: 49.7331,
  Bhangadh: 83.0777,
  Bhimtalav: 7.4042,
  Dholera: 45.8145,
  Gorasu: 31.1763,
  Kadipur: 27.3509,
  Khun: 38.2968,
  Mahadevpura: 22.5431,
  Mingalpur: 33.0813,
  Mundi: 17.8054,
  Otariya: 18.0975,
  Panchi: 13.9638,
  Rahatalav: 63.4464,
  Sandhida: 18.6401,
  Zankhi: 22.0941,
  Ambli: 55.2044,
  Cher: 16.2436,
  Gogla: 55.4426,
  Hebatpur: 72.6594,
  Sangasar: 35.4928,
  Sodhi: 40.4975,
};
export const SIR_TOTAL_SQ_KM = 879.3377;

// ── Page copy ──────────────────────────────────────────────────────

export const DOCS_TITLE = "Dholera SIR Documents — Notifications, Gazettes & Plans";
export const DOCS_DESCRIPTION =
  "Every Dholera SIR document in one place: the SIR Act, the 2009 declaration, the Development Plan, GDCR and TP scheme notices and sanctions, with PDFs.";

export const DP_TITLE = "Dholera Development Plan & Land Use Map (2010–2040)";
export const DP_DESCRIPTION =
  "Zoomable land-use map of the Dholera SIR Development Plan, sanctioned on 10 September 2012: its 15 zones, roads and villages, with the sanction notice.";

export const GDCR_TITLE = "Dholera GDCR — General Development Control Regulations";
export const GDCR_DESCRIPTION =
  "The Dholera SIR General Development Control Regulations, sanctioned with the Development Plan on 10 September 2012: what they cover, chapter by chapter.";

export const ACT_TITLE = "Gujarat Special Investment Region Act, 2009 (SIR Act)";
export const ACT_DESCRIPTION =
  "The Gujarat Special Investment Region Act, 2009 (Act No. 2 of 2009), under which the Dholera SIR was declared: its chapters and what it set up.";

/** The 15 land-use zones, as named in the plan's legend, with its colours (sampled from the render). */
export const LAND_USE_ZONES: { name: string; colour: string }[] = [
  { name: "Industrial", colour: "#916dcb" },
  { name: "Knowledge and I.T.", colour: "#ef7ecb" },
  { name: "Public Facilities Zone", colour: "#fc0300" },
  { name: "Solar Park", colour: "#ff7e7f" },
  { name: "Residential", colour: "#ffff6a" },
  { name: "High Access Corridor", colour: "#ffbe05" },
  { name: "Logistics", colour: "#545454" },
  { name: "City Centre", colour: "#371edf" },
  { name: "Strategic Infrastructure", colour: "#808080" },
  { name: "Agriculture", colour: "#32cc02" },
  { name: "Village Buffer", colour: "#00dd6e" },
  { name: "Tourism: Resorts", colour: "#009626" },
  { name: "Recreation, Sports and Entertainment Zone", colour: "#a3de02" },
  { name: "Green Space", colour: "#7dff7f" },
  { name: "Coastal Regulation Zone", colour: "#c5ffff" },
];

/**
 * The zones chapter 10 of the GDCR regulates (sections 10.2–10.15). The
 * Coastal Regulation Zone is not among them: chapter 26 covers it.
 */
export const CHAPTER_10_ZONES = [
  "Residential",
  "High Access Corridor",
  "City Centre",
  "Knowledge and IT",
  "Industrial",
  "Logistics",
  "Village Buffer",
  "Recreation, Sports and Entertainment",
  "Green Space",
  "Agriculture",
  "Solar Park",
  "Tourism and Resorts",
  "Strategic Infrastructure",
  "Public Facility",
];

export const SIR_ACT_CHAPTERS = [
  "Preliminary",
  "Declaration of Special Investment Region",
  "Establishment of Apex Authority",
  "Constitution of Regional Development Authority",
  "Powers and Functions of Regional Development Authority",
  "Procedure for Setting up of Units and Amenities in Special Investment Region",
  "Development and Execution of Infrastructure Projects",
  "Allocation of Premises, Eviction and Recovery of Dues",
  "Redressal of Grievances and Settlement of Disputes",
  "Administration and Development of Periphery of the Special Investment Region",
  "Control, Regulation and Development in Special Investment Region",
  "Special Investment Region to be an Industrial Township",
  "Finance, accounts and audit (sections 30–32; heading unclear on the scan)",
  "Powers to Make Rules, Issue Directions and Regulations and Remove Difficulties",
];

export const GDCR_CHAPTERS: { gu: string; en: string }[] = [
  { gu: "વ્યાખ્યાઓ", en: "Definitions" },
  { gu: "ડેવલપમેન્ટ માટે પરવાનગી માગવાની પ્રક્રિયા", en: "Procedure for development permission" },
  { gu: "ડેવલપમેન્ટ માટેની મૂળભૂત જરૂરિયાતો", en: "Basic requirements for development" },
  { gu: "સત્તામંડળનો નિર્ણય", en: "Decision of the Authority" },
  { gu: "ઈન્સ્પેક્શન", en: "Inspection" },
  { gu: "કબજા ભોગવટાનું પ્રમાણપત્ર", en: "Occupancy certificate" },
  { gu: "સરકાર વતી હાથ ધરાનાર ડેવલપમેન્ટ", en: "Development undertaken by Government" },
  { gu: "પ્રોફેશનલ્સની નોંધણી", en: "Registration of professionals" },
  { gu: "પ્રાથમિક ડેવલપમેન્ટ અને બિલ્ડિંગની જરૂરિયાતો", en: "Basic development and building requirements" },
  { gu: "ઝોન અંગેના વિનિયમો", en: "Zone regulations" },
  { gu: "જમીન વિકાસ અને સબ-ડિવિઝન વિનિયમો", en: "Land development and sub-division" },
  { gu: "ઓછા ખર્ચે મકાનનું બાંધકામ", en: "Low-cost housing" },
  { gu: "ઈંધણ સ્ટેશન અને સર્વિસ સ્ટેશન", en: "Fuel and service stations" },
  { gu: "હોર્ડિંગ અને આઉટડોર ડિસપ્લે સ્ટ્રક્ચર, પેજિંગ ટાવર, ટેલિફોન ટાવર", en: "Hoardings, display structures and towers" },
  { gu: "માઈનિંગ, ક્વોરિંગ અને બ્રિક કિલ્ન", en: "Mining, quarrying and brick kilns" },
  { gu: "લાગુ પડતા વિનિયમો", en: "Applicable regulations" },
  { gu: "શારીરિક રીતે વિકલાંગ લોકો માટેની સવલતો", en: "Facilities for persons with disabilities" },
  { gu: "ઐતિહાસિક વારસાને લગતા નિયમો", en: "Heritage" },
  { gu: "વિશેષ માળખા માટેના વિનિયમો", en: "Special structures (fire, structural safety, services, renewable energy)" },
  { gu: "પ્રદૂષણ નિયંત્રણ", en: "Pollution control" },
  { gu: "પુરક અને અન્ય જોગવાઈઓ", en: "Supplementary and other provisions" },
  { gu: "દંડ", en: "Penalties" },
  { gu: "છૂટછાટ", en: "Relaxations" },
  { gu: "રહેણાક વસાહત માટેના વિનિયમો", en: "Residential colonies" },
  { gu: "ઝૂંપડપટ્ટીના પુનઃ વસન અને પુનઃ નિર્માણના વિનિયમો", en: "Slum rehabilitation and redevelopment" },
  { gu: "સીઆરઝેડ અંતર્ગત નિયંત્રણ વિનિયમો", en: "Coastal Regulation Zone (CRZ) controls" },
  { gu: "ગંદા પાણીનો પુનઃ ઉપયોગ", en: "Reuse of wastewater" },
  { gu: "", en: "Control of industrial effluent" },
  { gu: "હોસ્પિટલ માટેના વિશેષ વિનિયમો", en: "Special regulations for hospitals" },
  { gu: "હોટલ માટેના વિશેષ વિનિયમો", en: "Special regulations for hotels" },
];

export const DP_FAQS: SiteFaq[] = [
  {
    q: "Is the Dholera Development Plan final?",
    a: "Yes. The Apex Authority (GIDB) sanctioned DSIRDA's Draft Development Plan with its GDCR as the Final Development Plan by notification SIRAA/01/2012/525 of 10 September 2012, in force from that date. The land-use map's title block still reads \"Draft Development Plan\", next to its sanction note.",
  },
  {
    q: "How do I find which zone my land is in?",
    a: "Zoom in on the land-use map to your village: the colour of the area gives its zone, as listed in the legend. The map is not to scale and survey-number boundaries are faint at this size, so confirm the zone of a survey number with DSIRDA before relying on it.",
  },
  {
    q: "How does the Development Plan relate to the TP schemes?",
    a: "The Development Plan zones the whole region and lays out its main roads. Town planning schemes then work area by area, turning each holding (original plot) into a final plot. A plot is read against both: its zone on the Development Plan and its final plot in the TP scheme.",
    link: { href: "/dholera-tp-scheme-map", label: "Dholera TP scheme maps" },
  },
  {
    q: "Can you check what a Dholera plot's zone allows?",
    a: "Yes. The practice checks a plot's zone on the Development Plan, its final plot under the TP scheme, and its title in the revenue record before you buy.",
    link: { href: "/contact", label: "Ask for a Dholera plot check" },
  },
];

export const GDCR_FAQS: SiteFaq[] = [
  {
    q: "What is the Dholera GDCR?",
    a: "The General Development Control Regulations are the building and development rules for the Dholera SIR. They were sanctioned with the Development Plan on 10 September 2012 and cover development permission, each land-use zone, building requirements, sub-division and more.",
  },
  {
    q: "Is there an English version of the Dholera GDCR?",
    a: "This page holds the Gujarati edition (336 pages). Ask DSIRDA about an English edition and for the current official copy.",
  },
  {
    q: "Why does the GDCR say \"Draft\"?",
    a: "The Gujarati document's running header still reads \"Draft GDCR\", but its cover records the sanction by the Apex Authority (GIDB) on 10 September 2012, and the sanction notification brought the regulations into force from that date.",
  },
];

export const ACT_FAQS: SiteFaq[] = [
  {
    q: "What is the Gujarat SIR Act, 2009?",
    a: "Gujarat Act No. 2 of 2009 provides for declaring large special investment regions and industrial areas, and for developing and regulating them. It was published on 3 March 2009 and is deemed in force from 6 January 2009.",
  },
  {
    q: "Who is the Apex Authority under the SIR Act?",
    a: "The Act makes the Gujarat Infrastructure Development Board (GIDB) the Apex Authority. It sanctioned the Dholera Development Plan in 2012 and the draft TP schemes in 2012 and 2013.",
  },
  {
    q: "What did the SIR Act set up for Dholera?",
    a: "The Dholera SIR was declared under the Act on 22 May 2009, covering 22 villages and 879.3377 sq km, and DSIRDA was constituted under it on 16 February 2010 as the region's development authority.",
    link: { href: DOCS_PATH, label: "All Dholera SIR documents" },
  },
];

export const DOCS_FAQS: SiteFaq[] = [
  {
    q: "Which villages are in the Dholera SIR?",
    a: "The 2009 declaration lists 22 villages: Ambli, Bavaliyari, Bhadiyad, Bhangadh, Bhimtalav, Cher, Dholera, Gogla, Gorasu, Kadipur, Khun, Mahadevpura, Mingalpur, Mundi, Otariya, Panchi, Rahatalav, Sandhida and Zankhi in Dhandhuka taluka, and Hebatpur, Sangasar and Sodhi in Barwala taluka — 879.3377 sq km in all.",
  },
  {
    q: "Are these the official copies?",
    a: "No. They are copies of the Government, GIDB and DSIRDA documents, reproduced for reference. For any transaction, rely on the copy in the Gazette or from DSIRDA.",
  },
  {
    q: "Where are the Dholera TP schemes now?",
    a: "The documents here go as far as the sanction of each draft scheme: TP Schemes 1 and 2 on 3 October 2012, and TP Schemes 3 to 6 on 24 October 2013, subject to modifications. Later stages are published by DSIRDA, so check the current stage of your scheme with DSIRDA.",
  },
];
