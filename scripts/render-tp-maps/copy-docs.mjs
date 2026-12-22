/**
 * Copies the Dholera SIR documents from reference/dholera-map/ into
 * public/docs/dholera/ under the names lib/seo/dholera-docs.ts serves.
 * Byte copies; run by hand when a document is added. The plan PDFs are
 * copied by build.mjs instead.
 */
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const SRC = join(ROOT, "reference/dholera-map");
const OUT = join(ROOT, "public/docs/dholera");

const FILES = {
  "07_SIR_Act_2009/SIR_Act_2009.pdf": "gujarat-sir-act-2009.pdf",
  "01_Govt_Circulars_and_Notifications/Dholera-SIR_Notification.pdf": "dholera-sir-declaration-2009.pdf",
  "01_Govt_Circulars_and_Notifications/Dholera_SIR_RDA_Notification.pdf": "dsirda-constitution-2010.pdf",
  "01_Govt_Circulars_and_Notifications/Govt_Circular_for_Airport.pdf": "dholera-airport-land-allotment-2008.pdf",
  "01_Govt_Circulars_and_Notifications/Govt_Circular_for_Dholera_SIR.pdf": "dholera-land-reservation-2008-2009.pdf",
  "02_Final_Development_Plan/DP_Sanction_Notification.pdf": "dholera-development-plan-sanction-2012.pdf",
  "02_Final_Development_Plan/GDCR_Gujarati.pdf": "dholera-gdcr-gujarati.pdf",
  "03_Draft_TP_Schemes_DTPS-3-4/DTPS_3-4_Notification.pdf": "dholera-tp-3-4-intention-2012.pdf",
  "04_Draft_TP_Schemes_DTPS-5-6/DTPS_5-6_Notification.pdf": "dholera-tp-5-6-intention-2012.pdf",
  "03_Draft_TP_Schemes_DTPS-3-4/Publication-Gazette-TPS-3-4.pdf": "dholera-tp-3-4-draft-publication-2012.pdf",
  "04_Draft_TP_Schemes_DTPS-5-6/Publication-in-Gazette-5-6.pdf": "dholera-tp-5-6-draft-publication-2012.pdf",
  "05_Sanctioned_DTPS_1-2-3/Notification-DTPS-1.pdf": "dholera-tp-1-2-sanction-2012-page-1.pdf",
  "05_Sanctioned_DTPS_1-2-3/Notification-DTPS-2.pdf": "dholera-tp-1-2-sanction-2012-page-2.pdf",
  "05_Sanctioned_DTPS_1-2-3/Notification-DTPS-3.pdf": "dholera-tp-3-sanction-2013.pdf",
  "06_Sanctioned_DTPS_4-5-6/Notification-DTPS-4.pdf": "dholera-tp-4-sanction-2013.pdf",
  "06_Sanctioned_DTPS_4-5-6/Notification-DTPS-5.pdf": "dholera-tp-5-sanction-2013.pdf",
  "06_Sanctioned_DTPS_4-5-6/Notification-DTPS-6.pdf": "dholera-tp-6-sanction-2013.pdf",
};

mkdirSync(OUT, { recursive: true });
for (const [from, to] of Object.entries(FILES)) copyFileSync(join(SRC, from), join(OUT, to));
console.log(`copied ${Object.keys(FILES).length} documents to public/docs/dholera`);
