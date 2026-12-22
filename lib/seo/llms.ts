import { ADDRESS_LINE, PRACTICE, PRACTICE_AREAS, SITE_URL, abs } from "@/lib/seo/site";
import { AREA_PAGES, LOCAL_PAGES, PAGE_BY_PRACTICE_AREA, SERVICE_PAGES } from "@/lib/seo/locations";
import {
  DHOLERA_DESCRIPTION,
  DHOLERA_FAQS,
  DHOLERA_PATH,
  DHOLERA_SCHEMES,
  DHOLERA_TITLE,
  schemePath,
} from "@/lib/seo/dholera";
import {
  DHOLERA_VILLAGES,
  VILLAGES_DESCRIPTION,
  VILLAGES_FAQS,
  VILLAGES_PATH,
  VILLAGES_TITLE,
  villageDescription,
  villageFaqs,
  villagePath,
  villageSchemes,
  villageTitle,
} from "@/lib/seo/dholera-villages";
import {
  ACT_DESCRIPTION,
  ACT_FAQS,
  ACT_PATH,
  ACT_TITLE,
  DHOLERA_DOCS,
  DOCS_DESCRIPTION,
  DOCS_FAQS,
  DOCS_PATH,
  DOCS_TITLE,
  DP_DESCRIPTION,
  DP_FAQS,
  DP_PATH,
  DP_TITLE,
  GDCR_DESCRIPTION,
  GDCR_FAQS,
  GDCR_PATH,
  GDCR_TITLE,
} from "@/lib/seo/dholera-docs";

/**
 * /llms.txt and /llms-full.txt — the site, summarised for AI assistants and
 * answer engines (ChatGPT, Perplexity, Claude, Gemini / AI Overviews).
 *
 * Format follows the llms.txt proposal (llmstxt.org): an H1, a one-paragraph
 * summary in a blockquote, then sections of annotated links. Everything here
 * is built from the same data the pages render (PRACTICE, PRACTICE_AREAS,
 * LOCAL_PAGES), so the summary can never drift from the site or say anything
 * the site does not. The "full" variant adds every page's lede and FAQs, so a
 * model can answer common questions without crawling each page.
 */

function contactBlock(): string {
  return [
    `- Office: ${ADDRESS_LINE}`,
    `- Phone / WhatsApp: ${PRACTICE.telephoneDisplay}`,
    `- Email: ${PRACTICE.email}`,
    `- Hours: ${PRACTICE.openingHours.display}`,
    `- Languages: ${PRACTICE.languages.join(", ")}`,
    `- Google Business Profile: ${PRACTICE.googleBusinessProfile}`,
  ].join("\n");
}

function summary(): string {
  return `${PRACTICE.name} is an advocate in Ahmedabad, Gujarat, India, practising land and revenue law: land disputes, 7/12 Utara and revenue-record corrections, mutation entries, title verification and title certificates, sale deeds and agreements to sell, N.A. (bin-kheti) conversion, tenancy and tenure, land acquisition, revenue appeals and court representation. Office at Makarba, Ahmedabad; matters handled across Ahmedabad and Gujarat.`;
}

function practiceAreaLines(): string {
  return PRACTICE_AREAS.map((area) => {
    const page = PAGE_BY_PRACTICE_AREA[area.slug];
    const link = page ? abs(`/${page.slug}`) : abs("/services");
    return `- [${area.name}](${link}): ${area.description}`;
  }).join("\n");
}

function pageLines(pages: typeof LOCAL_PAGES): string {
  return pages.map((p) => `- [${p.h1}](${abs(`/${p.slug}`)}): ${p.lede}`).join("\n");
}

export function llmsTxt(): string {
  return `# ${PRACTICE.name} — ${PRACTICE.tagline}

> ${summary()}

## Contact

${contactBlock()}

## Key pages

- [Home](${SITE_URL}): the practice at a glance.
- [Practice areas](${abs("/services")}): the ten areas of land and revenue law the practice handles.
- [Areas served](${abs("/areas")}): every area and matter page, Ahmedabad and Gujarat.
- [Contact](${abs("/contact")}): call, WhatsApp, the enquiry form and the office location.
- [Journal](${abs("/blog")}): articles on Gujarat land and revenue law.
- [Dholera TP scheme maps](${abs(DHOLERA_PATH)}): ${DHOLERA_DESCRIPTION}
${DHOLERA_SCHEMES.map((s) => `- [${s.title}](${abs(schemePath(s))}): ${s.description}`).join("\n")}
- [Dholera village maps](${abs(VILLAGES_PATH)}): ${VILLAGES_DESCRIPTION}
${DHOLERA_VILLAGES.map((v) => `- [${villageTitle(v)}](${abs(villagePath(v))}): ${villageDescription(v)}`).join("\n")}
- [${DOCS_TITLE}](${abs(DOCS_PATH)}): ${DOCS_DESCRIPTION}
- [${DP_TITLE}](${abs(DP_PATH)}): ${DP_DESCRIPTION}
- [${GDCR_TITLE}](${abs(GDCR_PATH)}): ${GDCR_DESCRIPTION}
- [${ACT_TITLE}](${abs(ACT_PATH)}): ${ACT_DESCRIPTION}

## Practice areas

${practiceAreaLines()}

## Areas served

${pageLines(AREA_PAGES)}

## Guides by matter

${pageLines(SERVICE_PAGES)}

## Optional

- [Full text for AI assistants](${abs("/llms-full.txt")}): every page's summary and frequently asked questions in one file.
`;
}

export function llmsFullTxt(): string {
  const pages = LOCAL_PAGES.map((p) => {
    const faqs = p.faqs.map((f) => `**Q: ${f.q}**\n\nA: ${f.a}`).join("\n\n");
    return `## ${p.h1}

URL: ${abs(`/${p.slug}`)}

${p.lede}

${p.intro.join("\n\n")}

### Frequently asked questions

${faqs}`;
  }).join("\n\n---\n\n");

  const dholera = `## ${DHOLERA_TITLE}

URL: ${abs(DHOLERA_PATH)}

${DHOLERA_DESCRIPTION}

${DHOLERA_SCHEMES.map(
    (s) => `- [${s.name}](${abs(schemePath(s))}): ${s.status}. ${s.statusDetail} Villages (part): ${s.villages.map((v) => v.name).join(", ")}. Source: ${s.sourceUrl}`
  ).join("\n")}

### Frequently asked questions

${DHOLERA_FAQS.map((f) => `**Q: ${f.q}**\n\nA: ${f.a}`).join("\n\n")}

${DHOLERA_SCHEMES.map(
    (s) => `### ${s.h1}

URL: ${abs(schemePath(s))}

${s.description}

${s.legendNotes.map((n) => `- ${n}`).join("\n")}

${s.faqs.map((f) => `**Q: ${f.q}**\n\nA: ${f.a}`).join("\n\n")}`
  ).join("\n\n")}`;

  const villages = `## ${VILLAGES_TITLE}

URL: ${abs(VILLAGES_PATH)}

${VILLAGES_DESCRIPTION}

${DHOLERA_VILLAGES.map((v) => {
    const tp = villageSchemes(v).map((p) => `TP Scheme ${p.scheme.number}`).join(", ") ||
      "none on this site (check the scheme with DSIRDA)";
    return `- [${v.name} (${v.gujarati})](${abs(villagePath(v))}): ${v.taluka} taluka, ${v.district} district, as printed on the map. Dholera TP scheme maps on this site: ${tp}.`;
  }).join("\n")}

### Frequently asked questions

${[...VILLAGES_FAQS, ...DHOLERA_VILLAGES.flatMap((v) => villageFaqs(v).slice(1))].map((f) => `**Q: ${f.q}**\n\nA: ${f.a}`).join("\n\n")}`;

  const qa = (faqs: { q: string; a: string }[]) => faqs.map((f) => `**Q: ${f.q}**\n\nA: ${f.a}`).join("\n\n");
  const docs = `## ${DOCS_TITLE}

URL: ${abs(DOCS_PATH)}

${DOCS_DESCRIPTION}

${DHOLERA_DOCS.map((d) => `- ${d.title} (${d.issuer}${d.number ? `, No. ${d.number}` : ""}, ${d.date}; ${d.language}, ${d.pages} pp.): ${d.summary} PDF: ${abs(d.file)}`).join("\n")}

${qa(DOCS_FAQS)}

### ${DP_TITLE}

URL: ${abs(DP_PATH)}

${DP_DESCRIPTION}

${qa(DP_FAQS)}

### ${GDCR_TITLE}

URL: ${abs(GDCR_PATH)}

${GDCR_DESCRIPTION}

${qa(GDCR_FAQS)}

### ${ACT_TITLE}

URL: ${abs(ACT_PATH)}

${ACT_DESCRIPTION}

${qa(ACT_FAQS)}`;

  return `# ${PRACTICE.name} — ${PRACTICE.tagline} (full text)

> ${summary()}

Information on this site is general and is not legal advice; contacting the practice does not create an advocate–client relationship.

## Contact

${contactBlock()}

## Practice areas

${practiceAreaLines()}

---

${pages}

---

${dholera}

---

${villages}

---

${docs}
`;
}
