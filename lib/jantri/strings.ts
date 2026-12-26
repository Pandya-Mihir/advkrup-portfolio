// Page strings for the jantri calculator, in English and Gujarati. Keys are
// dot-namespaced: option labels are keyed by the engine's own values
// (`doc.<DocKey>`, `prop.<PropertyType>`, `unit.<UnitKey>`, `floor.flat.<n>`, `floor.shop.<Floor>`...)
// so the page can look a label up from the value it holds. The engine's
// working lines stay in English; these are the page's labels, notes and
// warnings. Place names are not translated: they stay as the books print them.
//
// The Gujarati is a draft for the owner's approval (GU_APPROVED).
//
// Gujarati terms for the owner to confirm:
// - doc.chargeNo: વધારાનો બોજો (ફર્ધર ચાર્જ) for a further charge
// - doc.settle, doc.settleC: વ્યવસ્થાપત્ર (સેટલમેન્ટ ડીડ) / સેટલમેન્ટ for a settlement
// - rate.naCommercial, rate.gamtalCommercial, landUse.com, landUse.gcom, plotUse.com,
//   plotUse.gcom, leaseUse.c: વાણિજ્યિક (the jantri heads may print the noun વાણિજ્ય)
// - doc.release, doc.releaseF: હક્ક કમી for a release
// - doc.reconv: ગીરો મુક્તિ for a reconveyance
// - doc.adopt: દત્તકવિધાન / દત્તકપત્ર for adoption
// - match.rows, match.none, match.exact, match.part, match.parent, match.others, row.pick,
//   check.fpRow, check.surveyRow, check.citySurveyRow, check.notYours, sodhi.note:
//   હરોળ for a jantri row
// - place.where, place.findRural, place.findUrban, place.tip, land.q, land.farm, land.na,
//   land.naFromFarm, land.farmFromNa, land.gamtal, row.surveyNos, row.nos, row.pickLand,
//   row.pickArea, row.selected, row.selectedProvisional, row.jantriPage, row.fromFarm,
//   row.fromNa, card.*: plain-language wording for the place panel and row cards

export type Lang = "en" | "gu";

export const GU_APPROVED = false;

const S = {
  // Language
  "lang.toggle": { en: "ગુજરાતી", gu: "English" },
  "lang.draft": { en: "The Gujarati text is a draft awaiting review.", gu: "ગુજરાતી લખાણ ડ્રાફ્ટ છે, ચકાસણી બાકી છે." },
  // Ruling R20: the engine's working lines stay English; Gujarati mode says so.
  "lang.workingEnglish": { en: "The lines of the working are in English.", gu: "ગણતરીની વિગતો અંગ્રેજીમાં છે." },

  // Page
  "page.title": { en: "Gujarat jantri and stamp duty calculator", gu: "ગુજરાત જંત્રી અને સ્ટેમ્પ ડ્યુટી કેલ્ક્યુલેટર" },
  "page.intro": {
    en: "Find your property in the 2011 jantri, get its current jantri value, and see the stamp duty, registration fee and office charges for your document, with every step of the working.",
    gu: "2011ની જંત્રીમાં તમારી મિલકત શોધો, તેની હાલની જંત્રી કિંમત મેળવો, અને તમારા દસ્તાવેજ પર સ્ટેમ્પ ડ્યુટી, નોંધણી ફી અને કચેરી ચાર્જ જુઓ, ગણતરીના દરેક પગલા સાથે.",
  },

  // Steps
  "step.location": { en: "Location", gu: "સ્થળ" },
  "step.property": { en: "Property", gu: "મિલકત" },
  "step.document": { en: "Document", gu: "દસ્તાવેજ" },
  "step.result": { en: "Result", gu: "પરિણામ" },
  "step.n": { en: "Step {n} of 4", gu: "પગલું {n} / 4" },
  "step.next": { en: "Next", gu: "આગળ" },
  "step.back": { en: "Back", gu: "પાછા" },
  "step.change": { en: "Change", gu: "બદલો" },
  "step.startOver": { en: "Start again", gu: "ફરી શરૂ કરો" },

  // Search
  "search.label": { en: "Find the property", gu: "મિલકત શોધો" },
  "search.placeholder": { en: "Village or area, and a number if you have one: ambli 145, ambawadi tp 21 fp 25", gu: "ગામ કે વિસ્તાર, અને નંબર હોય તો તે પણ: ambli 145, ambawadi tp 21 fp 25" },
  "search.hint": { en: "You can type in English or Gujarati. Names are matched as the 2011 jantri prints them.", gu: "અંગ્રેજી કે ગુજરાતીમાં લખી શકો છો. નામ 2011ની જંત્રીમાં જે રીતે છપાયાં છે તે રીતે શોધાય છે." },
  "search.button": { en: "Search", gu: "શોધો" },
  "search.noResults": { en: "Nothing found for “{q}”.", gu: "“{q}” માટે કંઈ મળ્યું નહીં." },
  "search.tryEnglish": { en: "Try the English spelling, as printed in the jantri.", gu: "જંત્રીમાં છપાયેલ અંગ્રેજી જોડણીથી શોધી જુઓ." },
  "search.similar": { en: "Similar names", gu: "મળતાં આવતાં નામ" },
  "search.results": { en: "{count} places found", gu: "{count} સ્થળ મળ્યાં" },
  "search.stepByStep": { en: "Or choose step by step", gu: "અથવા એક પછી એક પસંદ કરો" },

  // Step-by-step cascade
  "field.district": { en: "District", gu: "જિલ્લો" },
  "field.taluka": { en: "Taluka", gu: "તાલુકો" },
  "field.area": { en: "Village / area", gu: "ગામ / વિસ્તાર" },
  "field.numberKind": { en: "Kind of number", gu: "નંબરનો પ્રકાર" },
  "field.number": { en: "Number", gu: "નંબર" },
  "field.choose": { en: "Choose…", gu: "પસંદ કરો…" },
  // The step-by-step taluka list: Dholera's villages sit under DHANDHUKA / BARWALA in the 2011 books.
  "taluka.dholera": { en: "Dholera (today's taluka)", gu: "ધોલેરા (આજનો તાલુકો)" },
  "cascade.show": { en: "Show", gu: "બતાવો" },

  // Number kinds (NumberKind, plus "any" for the cascade)
  "numberKind.any": { en: "Any", gu: "કોઈ પણ" },
  "numberKind.survey": { en: "Survey no.", gu: "સર્વે નંબર" },
  "numberKind.block": { en: "Block no.", gu: "બ્લોક નંબર" },
  "numberKind.fp": { en: "F.P. (final plot) no.", gu: "ફાઇનલ પ્લોટ (એફ.પી.) નંબર" },
  "numberKind.city-survey": { en: "City survey no.", gu: "સિટી સર્વે નંબર" },
  "numberKind.plot": { en: "Plot no.", gu: "પ્લોટ નંબર" },

  // Jantri books (Book)
  "book.corp": { en: "Corporation", gu: "મહાનગરપાલિકા" },
  "book.np": { en: "Nagarpalika", gu: "નગરપાલિકા" },
  "book.agri": { en: "Agricultural land", gu: "ખેતીની જમીન" },
  "book.na": { en: "NA land", gu: "બિનખેતી જમીન" },
  "book.gamtalOnly": { en: "Gamtal rates only", gu: "ફક્ત ગામતળના દર" },

  // Road category on a rural row (Category)
  "category.general": { en: "General", gu: "સામાન્ય" },
  "category.district-road": { en: "Next to a district road", gu: "જિલ્લા માર્ગ પર" },
  "category.highway": { en: "Next to a highway", gu: "હાઇવે પર" },

  // Number matches (How)
  "match.findAll": { en: "Find no. {number} in all {count} matching areas", gu: "મળતા આવતા બધા {count} વિસ્તારોમાં નંબર {number} શોધો" },
  "match.rows": { en: "{count} rows with no. {number}", gu: "નંબર {number} ધરાવતી {count} હરોળ" },
  "match.showAll": { en: "Show all {count}", gu: "બધી {count} બતાવો" },
  "match.pickZone": { en: "This number is printed in more than one zone. Pick the zone your property is in; the highest rate for your property type is chosen to start with (GR para 22).", gu: "આ નંબર એકથી વધુ ઝોનમાં છપાયેલ છે. તમારી મિલકત જે ઝોનમાં છે તે પસંદ કરો; શરૂઆતમાં તમારી મિલકતના પ્રકાર માટેનો સૌથી ઊંચો દર પસંદ થયેલ છે (જી.આર. ફકરો 22)." },
  "match.none": { en: "No. {number} is not printed in this book. Check the number, or pick a row.", gu: "નંબર {number} આ પુસ્તકમાં છપાયેલ નથી. નંબર તપાસો, અથવા કોઈ હરોળ પસંદ કરો." },
  // Ruling R22: the village prints the NA book, but not this number.
  "match.notInNa": {
    en: "No. {number} is not printed in the NA book, so the NA rates are worked out from the agricultural rates (GR para 18). Under GR para 20 the land takes the rate of the value zone it falls in on the map; if you are not sure which zone that is, ask the D.I.L.R.",
    gu: "નંબર {number} બિનખેતી પુસ્તકમાં છપાયેલ નથી, તેથી બિનખેતીના દર ખેતીના દર પરથી ગણ્યા છે (જી.આર. ફકરો 18). જી.આર. ફકરો 20 મુજબ જમીન નકશા પર જે મૂલ્ય ઝોનમાં આવે તે ઝોનનો દર લાગે છે; ઝોન નક્કી ન હોય તો ડી.આઇ.એલ.આર. પાસે ખાતરી કરો.",
  },
  // Ruling R23: a city survey / F.P. number and a revenue survey number are different properties.
  "match.pickSide": {
    en: "No. {number} is printed both in the town's book and in the rural (survey number) books. A city survey or F.P. number and a revenue survey number are different properties, so nothing is chosen yet: pick the row that is yours, or search again with “cs”, “fp” or the kind of number.",
    gu: "નંબર {number} શહેરના પુસ્તકમાં અને ગ્રામ્ય (સર્વે નંબરના) પુસ્તકોમાં બંનેમાં છપાયેલ છે. સિટી સર્વે કે ફાઇનલ પ્લોટ નંબર અને મહેસૂલી સર્વે નંબર જુદી જુદી મિલકતો છે, તેથી હજી કંઈ પસંદ કર્યું નથી: તમારી હરોળ પસંદ કરો, અથવા “cs”, “fp” કે નંબરનો પ્રકાર લખી ફરી શોધો.",
  },
  "match.exact": { en: "Number printed in this row", gu: "આ હરોળમાં નંબર છપાયેલ છે" },
  "match.part": { en: "This row lists parts of your number; pick yours", gu: "આ હરોળમાં તમારા નંબરના પૈકી / પેટા નંબર છે; તમારો પસંદ કરો" },
  "match.parent": { en: "Your number is a part of {token}, printed in this row", gu: "તમારો નંબર {token}નો ભાગ છે, જે આ હરોળમાં છપાયેલ છે" },
  "match.range": { en: "Your number falls in the range {token}", gu: "તમારો નંબર {token} શ્રેણીમાં આવે છે" },
  "match.others": { en: "Not printed by number; this row covers the other numbers of the village", gu: "નંબર છપાયેલ નથી; આ હરોળ ગામના બાકીના નંબરો માટે છે" },

  // Place panel and land choice
  "place.where": { en: "{taluka} taluka, {district} district", gu: "{taluka} તાલુકો, {district} જિલ્લો" },
  "place.findRural": { en: "Find your survey number in a box below and press \"This is my land\".", gu: "નીચેના બોક્સમાં તમારો સર્વે નંબર શોધો અને \"આ મારી જમીન છે\" દબાવો." },
  "place.findUrban": { en: "Find your number in a box below and press \"This is my area\".", gu: "નીચેના બોક્સમાં તમારો નંબર શોધો અને \"આ મારો વિસ્તાર છે\" દબાવો." },
  "place.tip": { en: "Tip: type your number in the search box above and we will find the box for you.", gu: "ટીપ: ઉપરના સર્ચ બોક્સમાં તમારો નંબર લખો, અમે બોક્સ શોધી આપીશું." },
  "land.q": { en: "What is your land today?", gu: "તમારી જમીન હાલ કેવી છે?" },
  "land.farm": { en: "Farm land (agricultural)", gu: "ખેતીની જમીન" },
  "land.na": { en: "NA land (non-agricultural)", gu: "બિનખેતી (NA) જમીન" },
  "land.naFromFarm": { en: "No NA rate is printed for this land, so it is worked out from the farm rate (GR para 18).", gu: "આ જમીન માટે બિનખેતી દર છપાયેલ નથી, તેથી તે ખેતીના દર પરથી ગણાય છે (જી.આર. ફકરો 18)." },
  "land.farmFromNa": { en: "No farm rate is printed for this land, so it is worked out from the NA rate (GR para 19).", gu: "આ જમીન માટે ખેતીનો દર છપાયેલ નથી, તેથી તે બિનખેતી દર પરથી ગણાય છે (જી.આર. ફકરો 19)." },
  "land.gamtal": { en: "Inside the village settlement (gamtal) the book prints: {rates}.", gu: "ગામતળમાં પુસ્તકમાં છપાયેલ દર: {rates}." },

  // Row card
  "row.tp": { en: "T.P. {tp}", gu: "ટી.પી. {tp}" },
  "row.zone": { en: "Zone {zone}", gu: "ઝોન {zone}" },
  "row.allNumbers": { en: "All numbers", gu: "બધા નંબર" },
  "row.perSqm": { en: "{amount} per sq m", gu: "{amount} પ્રતિ ચો.મી." },
  "row.perAcre": { en: "{amount} per acre", gu: "{amount} પ્રતિ એકર" },
  "row.noRate": { en: "No rate printed", gu: "દર છપાયેલ નથી" },
  "row.surveyNos": { en: "Survey numbers: {numbers}", gu: "સર્વે નંબર: {numbers}" },
  "row.nos": { en: "Numbers: {numbers}", gu: "નંબર: {numbers}" },
  "row.pickLand": { en: "This is my land", gu: "આ મારી જમીન છે" },
  "row.pickArea": { en: "This is my area", gu: "આ મારો વિસ્તાર છે" },
  "row.selected": { en: "✓ Selected", gu: "✓ પસંદ કરેલ" },
  "row.selectedProvisional": { en: "✓ Selected for now: the highest rate. Choosing the property type may change it.", gu: "✓ હાલ પૂરતું પસંદ કરેલ: સૌથી ઊંચો દર. મિલકતનો પ્રકાર પસંદ કરતાં તે બદલાઈ શકે." },
  "row.jantriPage": { en: "Jantri page {page}", gu: "જંત્રી પાનું {page}" },
  "row.fromFarm": { en: "worked out from the farm rate (GR para 18)", gu: "ખેતીના દર પરથી ગણેલ (જી.આર. ફકરો 18)" },
  "row.fromHouse": { en: "worked out from the house rate (GR para 17)", gu: "મકાનના દર પરથી ગણેલ (જી.આર. ફકરો 17)" },
  "row.fromNa": { en: "worked out from the NA rate (GR para 19)", gu: "બિનખેતી દર પરથી ગણેલ (જી.આર. ફકરો 19)" },
  "row.urbanOnly": { en: "Flat, office and shop rates exist only in urban value zones.", gu: "ફ્લેટ, ઓફિસ અને દુકાનના દર ફક્ત શહેરી ઝોનમાં હોય છે." },
  "row.pick": { en: "Use this row", gu: "આ હરોળ વાપરો" },
  "row.inUse": { en: "In use", gu: "વપરાશમાં" },
  // Ruling R32: before a property type is chosen the para 22 pick is the highest rate of any column.
  "row.inUseProvisional": { en: "In use for now: highest rate of any kind. Choosing the property type may change it.", gu: "હાલ પૂરતી વપરાશમાં: કોઈ પણ પ્રકારનો સૌથી ઊંચો દર. મિલકતનો પ્રકાર પસંદ કરતાં તે બદલાઈ શકે." },

  // Row card rate labels
  "card.openLand": { en: "Open land or plot", gu: "ખુલ્લી જમીન કે પ્લોટ" },
  "card.flat": { en: "Flat", gu: "ફ્લેટ" },
  "card.office": { en: "Office", gu: "ઓફિસ" },
  "card.shop": { en: "Shop", gu: "દુકાન" },
  "card.industrial": { en: "Factory or industrial", gu: "કારખાનું કે ઔદ્યોગિક" },
  "card.agriIrrigated": { en: "Farm land with water (irrigated)", gu: "ખેતીની જમીન, પિયત (પાણીવાળી)" },
  "card.agriNonIrrigated": { en: "Farm land without water (non-irrigated)", gu: "ખેતીની જમીન, બિનપિયત (વરસાદ આધારિત)" },
  "card.kharaba": { en: "Waste land (kharaba)", gu: "ખરાબાની જમીન" },
  "card.mineral": { en: "Mineral land", gu: "ખનિજ જમીન" },
  "card.naResidential": { en: "NA land, house or plot", gu: "બિનખેતી (NA) જમીન, મકાન કે પ્લોટ" },
  "card.naCommercial": { en: "NA land, shop or office", gu: "બિનખેતી (NA) જમીન, દુકાન કે ઓફિસ" },
  "card.naIndustrial": { en: "NA land, factory", gu: "બિનખેતી (NA) જમીન, કારખાનું" },
  "card.naMineral": { en: "NA land, mineral use", gu: "બિનખેતી (NA) જમીન, ખનિજ ઉપયોગ" },
  "card.gamtalResidential": { en: "Village settlement (gamtal), house", gu: "ગામતળ, મકાન" },
  "card.gamtalCommercial": { en: "Village settlement (gamtal), shop", gu: "ગામતળ, દુકાન" },
  "gamtal.gamtalResidential": { en: "house", gu: "મકાન" },
  "gamtal.gamtalCommercial": { en: "shop", gu: "દુકાન" },

  // Rate names (RateKey)
  "rate.openLand": { en: "Open land", gu: "ખુલ્લી જમીન" },
  "rate.flat": { en: "Flat", gu: "ફ્લેટ" },
  "rate.office": { en: "Office", gu: "ઓફિસ" },
  "rate.shop": { en: "Shop", gu: "દુકાન" },
  "rate.industrial": { en: "Industrial", gu: "ઔદ્યોગિક" },
  "rate.agriIrrigated": { en: "Agricultural, irrigated", gu: "ખેતી, પિયત" },
  "rate.agriNonIrrigated": { en: "Agricultural, non-irrigated", gu: "ખેતી, બિનપિયત" },
  "rate.kharaba": { en: "Kharaba", gu: "ખરાબો" },
  "rate.mineral": { en: "Mineral", gu: "ખનિજ" },
  "rate.naResidential": { en: "NA residential", gu: "બિનખેતી રહેણાંક" },
  "rate.naCommercial": { en: "NA commercial", gu: "બિનખેતી વાણિજ્યિક" },
  "rate.naIndustrial": { en: "NA industrial", gu: "બિનખેતી ઔદ્યોગિક" },
  "rate.naMineral": { en: "NA mineral", gu: "બિનખેતી ખનિજ" },
  "rate.gamtalResidential": { en: "Gamtal residential", gu: "ગામતળ રહેણાંક" },
  "rate.gamtalCommercial": { en: "Gamtal commercial", gu: "ગામતળ વાણિજ્યિક" },
  "rate.derived": { en: "Worked out under GR para {para}", gu: "જી.આર. ફકરો {para} મુજબ ગણેલ" },

  // Check this is your property
  "check.title": { en: "Check this is your property", gu: "આ તમારી જ મિલકત છે તે તપાસો" },
  "check.village": { en: "Village / area", gu: "ગામ / વિસ્તાર" },
  "check.talukaDistrict": { en: "Taluka, district", gu: "તાલુકો, જિલ્લો" },
  "check.tp": { en: "T.P. scheme", gu: "ટી.પી. સ્કીમ" },
  "check.zone": { en: "Zone", gu: "ઝોન" },
  "check.number": { en: "Number", gu: "નંબર" },
  "check.book": { en: "Jantri book {book}, page {page}", gu: "જંત્રી પુસ્તક {book}, પાનું {page}" },
  "check.fpRow": { en: "This row lists F.P. numbers. Check yours against the F-form or the part plan.", gu: "આ હરોળમાં ફાઇનલ પ્લોટ (એફ.પી.) નંબર છે. તમારો નંબર એફ-ફોર્મ કે પાર્ટ પ્લાન સાથે તપાસો." },
  "check.surveyRow": { en: "This row lists survey numbers. Check yours against the 7/12 extract.", gu: "આ હરોળમાં સર્વે નંબર છે. તમારો નંબર 7/12ના ઉતારા સાથે તપાસો." },
  "check.citySurveyRow": { en: "This row lists city survey numbers. Check yours against the property card.", gu: "આ હરોળમાં સિટી સર્વે નંબર છે. તમારો નંબર મિલકત પત્રક (પ્રોપર્ટી કાર્ડ) સાથે તપાસો." },
  "check.fpSurveys": { en: "Check the survey numbers the F.P. was formed from against the F-form.", gu: "ફાઇનલ પ્લોટ જે સર્વે નંબરોમાંથી બન્યો છે તે એફ-ફોર્મ સાથે તપાસો." },
  "check.notYours": { en: "Not your property? Go back and pick another row.", gu: "તમારી મિલકત નથી? પાછા જઈ બીજી હરોળ પસંદ કરો." },

  // Property types (PROPERTY_TYPES)
  "prop.title": { en: "What is the property?", gu: "મિલકત શું છે?" },
  "prop.flat": { en: "Flat", gu: "ફ્લેટ" },
  "prop.shop": { en: "Shop", gu: "દુકાન" },
  "prop.office": { en: "Office", gu: "ઓફિસ" },
  "prop.bankhosp": { en: "Bank / hospital / nursing home", gu: "બેંક / હોસ્પિટલ / નર્સિંગ હોમ" },
  "prop.house": { en: "Plot with construction (house, bungalow, building)", gu: "બાંધકામ સાથે પ્લોટ (મકાન, બંગલો, બિલ્ડિંગ)" },
  "prop.plot": { en: "Open plot / NA land", gu: "ખુલ્લો પ્લોટ / બિનખેતી જમીન" },
  "prop.agri": { en: "Agricultural land", gu: "ખેતીની જમીન" },
  "prop.agri2na": { en: "Agricultural land bought for non-agricultural use", gu: "બિનખેતી હેતુ માટે ખરીદેલ ખેતીની જમીન" },
  "prop.ind": { en: "Industrial shed", gu: "ઔદ્યોગિક શેડ" },

  // Property fields
  "field.areaValue": { en: "Area", gu: "ક્ષેત્રફળ" },
  "field.unit": { en: "Unit", gu: "એકમ" },
  "field.areaKind": { en: "The area is", gu: "ક્ષેત્રફળનો પ્રકાર" },
  "field.floor": { en: "Floor", gu: "માળ" },
  "field.lift": { en: "The building has a lift", gu: "બિલ્ડિંગમાં લિફ્ટ છે" },
  "field.top": { en: "Top floor", gu: "સૌથી ઉપરનો માળ" },
  "field.age": { en: "Age of the building (years)", gu: "બાંધકામની ઉંમર (વર્ષ)" },
  "field.ageHint": { en: "Proof of age: the BU or completion certificate, else the municipal tax bill.", gu: "ઉંમરનો પુરાવો: બી.યુ. પરવાનગી કે કમ્પ્લીશન સર્ટિફિકેટ, તે ન હોય તો મિલકત વેરાનું બિલ." },
  "field.frontage": { en: "Faces the road", gu: "રસ્તા તરફ પડે છે (રોડ ફ્રન્ટેજ)" },
  "field.mall": { en: "In a shopping mall, arcade or multiplex", gu: "શોપિંગ મોલ, આર્કેડ કે મલ્ટિપ્લેક્સમાં" },
  "field.landArea": { en: "Land area", gu: "જમીનનું ક્ષેત્રફળ" },
  "field.builtArea": { en: "Built-up area", gu: "બાંધકામનું (બિલ્ટ-અપ) ક્ષેત્રફળ" },
  "field.structure": { en: "Structure", gu: "બાંધકામનો પ્રકાર" },
  "field.loc": { en: "Urban or rural", gu: "શહેરી કે ગ્રામ્ય" },
  "field.stage": { en: "Construction stage", gu: "બાંધકામની સ્થિતિ" },
  "field.landUse": { en: "Land use", gu: "જમીનનો ઉપયોગ" },
  "field.plotUse": { en: "Use", gu: "ઉપયોગ" },
  "field.agriClass": { en: "Land class", gu: "જમીનનો વર્ગ" },
  "field.newTenure": { en: "New tenure land", gu: "નવી શરતની જમીન" },
  "field.newTenureHint": { en: "New tenure land needs the Collector's permission and a premium on the current jantri before sale.", gu: "નવી શરતની જમીનના વેચાણ પહેલાં કલેક્ટરની પરવાનગી અને હાલની જંત્રી પર પ્રીમિયમ ભરવું પડે છે." },
  "field.purpose": { en: "Purpose", gu: "હેતુ" },

  // Area kinds
  "areaKind.bu": { en: "Built-up", gu: "બિલ્ટ-અપ" },
  "areaKind.cp": { en: "Carpet", gu: "કાર્પેટ" },
  "areaKind.sbu": { en: "Super built-up", gu: "સુપર બિલ્ટ-અપ" },
  "areaKind.cpHint": { en: "Built-up area is taken as carpet area × 1.2 (GR para 4).", gu: "બિલ્ટ-અપ ક્ષેત્રફળ = કાર્પેટ ક્ષેત્રફળ × 1.2 ગણાય છે (જી.આર. ફકરો 4)." },
  "areaKind.sbuHint": { en: "Super built-up area is taken as built-up area.", gu: "સુપર બિલ્ટ-અપ ક્ષેત્રફળ બિલ્ટ-અપ ક્ષેત્રફળ તરીકે ગણાય છે." },

  // Floors, per type. A flat takes 0-3 (3 = third and above). A shop, office or
  // bank / hospital takes 0, 1, 2 (= second and above) or b: use the floor.shop set.
  "floor.flat.0": { en: "Ground floor", gu: "ભોંયતળિયું (ગ્રાઉન્ડ ફ્લોર)" },
  "floor.flat.1": { en: "First floor", gu: "પહેલો માળ" },
  "floor.flat.2": { en: "Second floor", gu: "બીજો માળ" },
  "floor.flat.3": { en: "Third floor and above", gu: "ત્રીજો માળ અને ઉપર" },
  "floor.shop.0": { en: "Ground floor", gu: "ભોંયતળિયું (ગ્રાઉન્ડ ફ્લોર)" },
  "floor.shop.1": { en: "First floor", gu: "પહેલો માળ" },
  "floor.shop.2": { en: "Second floor and above", gu: "બીજો માળ અને ઉપર" },
  "floor.shop.b": { en: "Basement", gu: "ભોંયરું (બેઝમેન્ટ)" },

  // Urban / rural
  "loc.u": { en: "Urban", gu: "શહેરી" },
  "loc.r": { en: "Rural", gu: "ગ્રામ્ય" },

  // Structure types (CONS)
  "structure.rcc": { en: "RCC frame", gu: "આર.સી.સી. ફ્રેમ" },
  "structure.lb": { en: "Load bearing", gu: "લોડ બેરિંગ" },
  "structure.semi": { en: "Semi pucca", gu: "અર્ધ પાકું" },
  "structure.indrcc": { en: "Industrial RCC shed", gu: "ઔદ્યોગિક આર.સી.સી. શેડ" },
  "structure.indsh": { en: "Industrial sheet (patra) shed", gu: "ઔદ્યોગિક પતરાનો શેડ" },

  // Construction stage (STAGE)
  "stage.done": { en: "Completed", gu: "પૂર્ણ" },
  "stage.ns": { en: "Not started / plinth level", gu: "શરૂ નથી / પ્લિન્થ સુધી" },
  "stage.ws": { en: "Work in progress", gu: "કામ ચાલુ" },

  // Land use of a plot with construction
  "landUse.res": { en: "Residential", gu: "રહેણાંક" },
  "landUse.com": { en: "Commercial", gu: "વાણિજ્યિક" },
  "landUse.gres": { en: "Gamtal, residential", gu: "ગામતળ, રહેણાંક" },
  "landUse.gcom": { en: "Gamtal, commercial", gu: "ગામતળ, વાણિજ્યિક" },
  "landUse.agri": { en: "On agricultural land", gu: "ખેતીની જમીન પર" },

  // Use of an open plot
  "plotUse.res": { en: "Residential", gu: "રહેણાંક" },
  "plotUse.com": { en: "Commercial", gu: "વાણિજ્યિક" },
  "plotUse.ind": { en: "Industrial", gu: "ઔદ્યોગિક" },
  "plotUse.gres": { en: "Gamtal, residential", gu: "ગામતળ, રહેણાંક" },
  "plotUse.gcom": { en: "Gamtal, commercial", gu: "ગામતળ, વાણિજ્યિક" },

  // Agricultural land class
  "agriClass.irr": { en: "Irrigated", gu: "પિયત" },
  "agriClass.nonirr": { en: "Non-irrigated", gu: "બિનપિયત" },
  "agriClass.kharaba": { en: "Kharaba", gu: "ખરાબો" },
  "agriClass.mineral": { en: "Mineral", gu: "ખનિજ" },

  // Purpose of agricultural land bought for non-agricultural use (GR para 16)
  "purpose.res": { en: "Residential or other non-agricultural use", gu: "રહેણાંક કે અન્ય બિનખેતી હેતુ" },
  "purpose.ind": { en: "Industrial use", gu: "ઔદ્યોગિક હેતુ" },
  "purpose.forestInd": { en: "Forest land allotted for industry", gu: "ઉદ્યોગ માટે ફાળવેલ જંગલની જમીન" },
  "purpose.afforest": { en: "Given to the Forest department for afforestation", gu: "વનીકરણ માટે જંગલ ખાતાને સોંપેલ જમીન" },
  "purpose.hint": { en: "Only with the competent authority's permission. Attach a copy of the order under Sec 63 / 63AA.", gu: "ફક્ત સક્ષમ અધિકારીની પરવાનગીથી. કલમ 63 / 63AA હેઠળના હુકમની નકલ જોડો." },

  // Units (UNITS)
  "unit.sqm": { en: "sq m", gu: "ચો.મી." },
  "unit.sqft": { en: "sq ft", gu: "ચો.ફૂટ" },
  "unit.sqyd": { en: "sq yd", gu: "ચો.વાર" },
  "unit.acre": { en: "acre", gu: "એકર" },
  "unit.hectare": { en: "hectare", gu: "હેક્ટર" },
  "unit.guntha": { en: "guntha", gu: "ગુંઠા" },
  "unit.vigha": { en: "vigha", gu: "વીઘા" },

  // Add-ons
  "addOns.title": { en: "More: parking, terrace, basement…", gu: "વધુ: પાર્કિંગ, અગાસી, ભોંયરું…" },
  "addOn.coveredParking": { en: "Covered parking", gu: "ઢંકાયેલ પાર્કિંગ" },
  "addOn.openParking": { en: "Open parking", gu: "ખુલ્લું પાર્કિંગ" },
  "addOn.cars": { en: "Number of cars", gu: "ગાડીઓની સંખ્યા" },
  "addOn.areaPerCar": { en: "Area per car (sq m)", gu: "ગાડી દીઠ ક્ષેત્રફળ (ચો.મી.)" },
  "addOn.areaPerCarHint": { en: "Leave blank for 8 sq m, the minimum (GR para 13).", gu: "ખાલી રાખો તો 8 ચો.મી. ગણાશે, જે ઓછામાં ઓછું છે (જી.આર. ફકરો 13)." },
  "addOn.terrace": { en: "Terrace (sq m)", gu: "અગાસી / ટેરેસ (ચો.મી.)" },
  "addOn.basement": { en: "Basement (sq m)", gu: "ભોંયરું (ચો.મી.)" },
  "addOn.mezzanine": { en: "Mezzanine (sq m)", gu: "મેઝેનાઇન (ચો.મી.)" },
  "addOn.adjoining": { en: "Adjoining open land (sq m)", gu: "બાજુની ખુલ્લી જમીન (ચો.મી.)" },
  "addOn.oldTenancy": { en: "Residential, let to a tenant for over 15 years", gu: "રહેણાંક, 15 વર્ષથી વધુ સમયથી ભાડુઆત છે" },
  "addOn.ews": { en: "EWS house under a government scheme", gu: "સરકારી યોજનાનું EWS મકાન" },

  // Several properties on one deed
  "deed.addProperty": { en: "Add another property to this deed", gu: "આ દસ્તાવેજમાં બીજી મિલકત ઉમેરો" },
  "deed.removeProperty": { en: "Remove this property", gu: "આ મિલકત કાઢી નાખો" },
  "deed.property": { en: "Property {n}", gu: "મિલકત {n}" },
  "deed.count": { en: "One deed · {count} properties", gu: "એક દસ્તાવેજ · {count} મિલકતો" },
  "deed.combined": { en: "Combined jantri value", gu: "કુલ જંત્રી કિંમત" },
  "deed.wholeDeed": { en: "The consideration you enter applies to the whole deed.", gu: "તમે લખેલ અવેજ આખા દસ્તાવેજ માટે ગણાશે." },

  // Document groups (DocRule.group, looked up with groupKey)
  // Ruling R28: EWS applies only when every property on the deed is an EWS house.
  "deed.ewsMixed": {
    en: "Only some properties on this deed are EWS houses, so the EWS rule (duty on the allotment price, GR para 14) is not applied and duty is worked out the normal way. It applies only when every property on the deed is an EWS house.",
    gu: "આ દસ્તાવેજમાં ફક્ત અમુક મિલકતો EWS મકાન છે, તેથી EWS નિયમ (ફાળવણી કિંમત પર ડ્યુટી, જી.આર. ફકરો 14) લાગુ કર્યો નથી અને ડ્યુટી સામાન્ય રીતે ગણી છે. દસ્તાવેજની બધી મિલકતો EWS મકાન હોય ત્યારે જ તે લાગુ પડે છે.",
  },
  "group.sale": { en: "Buying and selling", gu: "ખરીદ-વેચાણ" },
  "group.family": { en: "Within the family", gu: "કુટુંબમાં" },
  "group.lease": { en: "Renting", gu: "ભાડે આપવું" },
  "group.loan": { en: "Loans and mortgages", gu: "લોન અને ગીરો" },
  "group.poa": { en: "Powers of attorney and developers", gu: "કુલમુખત્યારનામાં અને ડેવલપર" },
  "group.misc": { en: "Firms, trusts and corrections", gu: "ભાગીદારી પેઢી, ટ્રસ્ટ અને સુધારા" },

  // Documents (DocKey)
  "doc.title": { en: "Which document?", gu: "કયો દસ્તાવેજ?" },
  "doc.article": { en: "Art {article}", gu: "આર્ટિકલ {article}" },
  "doc.sale": { en: "Sale of the property (conveyance deed)", gu: "મિલકતનું વેચાણ (વેચાણ દસ્તાવેજ)" },
  "doc.agrNo": { en: "Agreement to sell, without possession", gu: "સાટાખત, કબજા વગર" },
  "doc.agrPoss": { en: "Agreement to sell, with possession", gu: "સાટાખત, કબજા સાથે" },
  "doc.certSale": { en: "Sale certificate after a court or revenue auction", gu: "કોર્ટ કે મહેસૂલી હરાજી પછીનું વેચાણ પ્રમાણપત્ર" },
  "doc.exchange": { en: "Exchange deed", gu: "અદલાબદલી દસ્તાવેજ" },
  "doc.giftFam": { en: "Gift to a family member", gu: "બક્ષિસ લેખ, કુટુંબના સભ્યને" },
  "doc.gift": { en: "Gift to someone outside the family", gu: "બક્ષિસ લેખ, અન્ય વ્યક્તિને" },
  "doc.releaseF": { en: "Release of ancestral property, within the family", gu: "હક્ક કમી લેખ, વડીલોપાર્જિત મિલકત, કુટુંબમાં" },
  "doc.release": { en: "Release of a share, in any other case", gu: "હક્ક કમી લેખ, અન્ય કિસ્સામાં" },
  "doc.partition": { en: "Partition deed", gu: "વહેંચણી દસ્તાવેજ" },
  "doc.settle": { en: "Settlement deed", gu: "વ્યવસ્થાપત્ર (સેટલમેન્ટ ડીડ)" },
  "doc.settleC": { en: "Settlement for a religious or charitable purpose", gu: "ધાર્મિક કે સખાવતી હેતુ માટે સેટલમેન્ટ" },
  "doc.will": { en: "Will", gu: "વસિયતનામું" },
  "doc.adopt": { en: "Adoption deed", gu: "દત્તકપત્ર (દત્તક વિધાન)" },
  "doc.lease": { en: "Renting out: lease, rent agreement, or leave and licence", gu: "ભાડે આપવું: ભાડાપટ્ટો, ભાડાકરાર, કે લીવ એન્ડ લાયસન્સ" },
  "doc.leaseSur": { en: "Surrender of lease", gu: "ભાડાપટ્ટાની પરત સોંપણી (સરેન્ડર)" },
  "doc.leaseTr": { en: "Transfer of lease", gu: "ભાડાપટ્ટાની તબદીલી" },
  "doc.mortNo": { en: "Mortgage without possession", gu: "ગીરો, કબજા વગર" },
  "doc.mortPoss": { en: "Mortgage with possession", gu: "ગીરો, કબજા સાથે" },
  "doc.eqMort": { en: "Equitable mortgage (deposit of title deeds)", gu: "માલિકીના દસ્તાવેજો જમા કરાવીને ગીરો (ઇક્વિટેબલ મોર્ગેજ)" },
  "doc.chargeNo": { en: "Further charge, without possession", gu: "વધારાનો બોજો (ફર્ધર ચાર્જ), કબજા વગર" },
  "doc.reconv": { en: "Mortgage paid off, property conveyed back (reconveyance)", gu: "ગીરો મુક્તિ લેખ (રીકન્વેયન્સ ડીડ)" },
  "doc.poaGen": { en: "Power of attorney to manage, without the power to sell", gu: "વહીવટ માટે કુલમુખત્યારનામું, વેચાણની સત્તા વગર" },
  "doc.poaFam": { en: "Power of attorney to sell, given free to a close relative", gu: "વેચાણ માટે કુલમુખત્યારનામું, નજીકના સગાને વિના અવેજ" },
  "doc.poaSale": { en: "Power of attorney to sell, given for payment or to a non-relative", gu: "વેચાણ માટે કુલમુખત્યારનામું, અવેજથી કે સગાં સિવાયની વ્યક્તિને" },
  "doc.poaDev": { en: "Power of attorney to a developer or promoter", gu: "ડેવલપર કે પ્રમોટરને કુલમુખત્યારનામું" },
  "doc.devAgr": { en: "Development agreement", gu: "ડેવલપમેન્ટ કરાર" },
  "doc.firm": { en: "Property put into a partnership firm or LLP as capital", gu: "ભાગીદારી પેઢી / એલ.એલ.પી.માં મિલકત દાખલ કરવાનો દસ્તાવેજ" },
  "doc.firmDis": { en: "Firm dissolved or partner retires, taking property as their share", gu: "ભાગીદારી પેઢીનું વિસર્જન કે ભાગીદારની નિવૃત્તિ" },
  "doc.trust": { en: "Creating or revoking a trust over the property", gu: "ટ્રસ્ટની ઘોષણા કે ટ્રસ્ટ રદ કરવાનો દસ્તાવેજ" },
  "doc.cancel": { en: "Cancellation deed", gu: "રદ લેખ (કેન્સલેશન ડીડ)" },
  "doc.correct": { en: "Deed correcting a mistake in an earlier deed (rectification)", gu: "સુધારા લેખ" },

  // Document inputs
  "field.consideration": { en: "Consideration (₹)", gu: "અવેજ (₹)" },
  "field.considerationHint": { en: "The price written in the deed. Leave blank if there is none.", gu: "દસ્તાવેજમાં લખેલ કિંમત. ન હોય તો ખાલી રાખો." },
  "field.share": { en: "Share (%)", gu: "હિસ્સો (%)" },
  "field.shareHint": { en: "The share being transferred. Leave blank for the whole property.", gu: "તબદીલ થતો હિસ્સો. આખી મિલકત હોય તો ખાલી રાખો." },
  "field.loan": { en: "Loan amount (₹)", gu: "લોનની રકમ (₹)" },
  "field.monthlyRent": { en: "Monthly rent (₹)", gu: "માસિક ભાડું (₹)" },
  "field.months": { en: "Term (months)", gu: "મુદત (મહિના)" },
  "field.premium": { en: "Premium (₹)", gu: "પ્રીમિયમ (₹)" },
  "field.deposit": { en: "Deposit (₹)", gu: "ડિપોઝિટ (₹)" },
  "field.taxByTenant": { en: "Tax paid by the tenant (₹)", gu: "ભાડુઆત ભરે તે વેરો (₹)" },
  "field.escalation": { en: "Yearly rent increase (%)", gu: "વાર્ષિક ભાડા વધારો (%)" },
  "field.leaseUse": { en: "Use", gu: "ઉપયોગ" },
  "leaseUse.r": { en: "Residential", gu: "રહેણાંક" },
  "leaseUse.c": { en: "Commercial", gu: "વાણિજ્યિક" },
  "field.transferee": { en: "Who receives the property", gu: "મિલકત કોને મળે છે" },
  "transferee.m": { en: "A man, or a man and a woman jointly", gu: "પુરુષ, અથવા પુરુષ અને મહિલા સંયુક્ત રીતે" },
  "transferee.f": { en: "A woman or women only", gu: "ફક્ત મહિલા / મહિલાઓના નામે" },
  "field.pages": { en: "Pages in the document", gu: "દસ્તાવેજનાં પાનાં" },
  "field.pagesHint": { en: "At least 50 pages are charged, at ₹20 a page.", gu: "ઓછામાં ઓછાં 50 પાનાં ગણાય છે, પાના દીઠ ₹20." },
  "field.copies": { en: "Index / certified copies", gu: "ઇન્ડેક્સ / પ્રમાણિત નકલો" },
  "field.extraStamp": { en: "Extra stamp paper: affidavit, indemnity (₹)", gu: "વધારાનો સ્ટેમ્પ પેપર: સોગંદનામું, ઇન્ડેમ્નિટી (₹)" },
  "field.advancePaid": { en: "Stamp duty already paid on the agreement (₹)", gu: "સાટાખત પર ભરેલી સ્ટેમ્પ ડ્યુટી (₹)" },
  "field.rep3": { en: "Repayable within 3 months", gu: "3 મહિનામાં પરત ચૂકવવાપાત્ર" },
  "field.agreementFeePaid": { en: "1 % fee already paid on a registered agreement with possession", gu: "કબજા સાથેના નોંધાયેલ સાટાખત પર 1 % નોંધણી ફી ભરેલ છે" },
  "field.ews": { en: "EWS house under a government scheme: duty on the allotment price", gu: "સરકારી યોજનાનું EWS મકાન: ફાળવણી કિંમત પર ડ્યુટી" },

  // Result
  "result.jantriValue": { en: "Jantri value", gu: "જંત્રી કિંમત" },
  "result.valueForDuty": { en: "Value for duty", gu: "ડ્યુટી માટેની કિંમત" },
  "result.stamp": { en: "Stamp duty", gu: "સ્ટેમ્પ ડ્યુટી" },
  "result.stampNow": { en: "Stamp duty payable now", gu: "હવે ભરવાની સ્ટેમ્પ ડ્યુટી" },
  "result.reg": { en: "Registration fee", gu: "નોંધણી ફી" },
  "result.office": { en: "Office charges", gu: "કચેરી ચાર્જ" },
  "result.total": { en: "Total payable", gu: "કુલ ભરવાપાત્ર" },
  "result.working": { en: "How this was worked out", gu: "ગણતરી કેવી રીતે થઈ" },
  "result.rates": { en: "Current rates (2011 rate × multiplier)", gu: "હાલના દર (2011નો દર × ગુણાંક)" },
  "result.source": { en: "Source: ASR-2011, {book}, {district}, p. {page}", gu: "સ્રોત: જંત્રી 2011, {book}, {district}, પાનું {page}" },
  "result.print": { en: "Print / save as PDF", gu: "પ્રિન્ટ / PDF તરીકે સાચવો" },
  // The value for duty rests on a price input that is blank (DutyResult.missing).
  "result.enterAllotment": { en: "Enter the allotment price in step 3 to work out the duty and fee.", gu: "ડ્યુટી અને ફી ગણવા માટે પગલું 3માં ફાળવણી કિંમત લખો." },
  "result.enterSalePrice": { en: "Enter the sale price in step 3 to work out the duty and fee.", gu: "ડ્યુટી અને ફી ગણવા માટે પગલું 3માં વેચાણ કિંમત લખો." },
  "result.enterLoan": { en: "Enter the loan amount in step 3 to work out the duty and fee.", gu: "ડ્યુટી અને ફી ગણવા માટે પગલું 3માં લોનની રકમ લખો." },
  "result.grPara": { en: "GR para {para}", gu: "જી.આર. ફકરો {para}" },
  "compare.title": { en: "Compare every document", gu: "બધા દસ્તાવેજોની સરખામણી" },
  "compare.doc": { en: "Document", gu: "દસ્તાવેજ" },
  "compare.stamp": { en: "Stamp duty", gu: "સ્ટેમ્પ ડ્યુટી" },
  "compare.reg": { en: "Registration fee", gu: "નોંધણી ફી" },
  "compare.total": { en: "Total", gu: "કુલ" },
  "compare.note": { en: "Lease, loan and auction documents need their own figures, so they are not listed.", gu: "ભાડાપટ્ટો, લોન અને હરાજીના દસ્તાવેજો માટે અલગ આંકડા જોઈએ, તેથી તે અહીં નથી." },

  // Duty notes (DutyResult.notes)
  "note.shortfall": {
    en: "The consideration is below the jantri value, so duty is charged on the jantri value. A shortfall is recoverable under Sec 32A / 39 of the Gujarat Stamp Act, with penalty and interest.",
    gu: "અવેજ જંત્રી કિંમત કરતાં ઓછો છે, તેથી ડ્યુટી જંત્રી કિંમત પર લાગે છે. ખૂટતી સ્ટેમ્પ ડ્યુટી ગુજરાત સ્ટેમ્પ અધિનિયમની કલમ 32A / 39 હેઠળ દંડ અને વ્યાજ સાથે વસૂલપાત્ર છે.",
  },
  "note.tds": {
    en: "TDS {amount}: the buyer deducts 1 % of the higher of consideration and stamp-duty value when either is ₹50,00,000 or more (Income-tax Act 2025, Sec 393(1)) and files Form 141; 20 % if the seller has no PAN. Not included in the total.",
    gu: "ટી.ડી.એસ. {amount}: અવેજ કે સ્ટેમ્પ ડ્યુટી કિંમત ₹50,00,000 કે વધુ હોય ત્યારે ખરીદનાર બેમાંથી વધુ રકમના 1 % કાપે છે (આવકવેરા અધિનિયમ 2025, કલમ 393(1)) અને ફોર્મ 141 ભરે છે; વેચનાર પાસે PAN ન હોય તો 20 %. કુલ રકમમાં ઉમેરેલ નથી.",
  },
  // Ruling R27: agricultural land and other property on one deed.
  "note.tdsMixed": {
    en: "TDS: this deed has agricultural land and other property together. TDS applies to the non-agricultural part only, when its price or stamp-duty value is ₹50,00,000 or more: 1 % of that part's price (Income-tax Act 2025, Sec 393(1)). Work it out on that part; no amount is given here, and it is not included in the total.",
    gu: "ટી.ડી.એસ.: આ દસ્તાવેજમાં ખેતીની જમીન અને બીજી મિલકત સાથે છે. ટી.ડી.એસ. ફક્ત બિનખેતી ભાગ પર લાગે છે, જ્યારે તેની કિંમત કે સ્ટેમ્પ ડ્યુટી કિંમત ₹50,00,000 કે વધુ હોય: તે ભાગની કિંમતના 1 % (આવકવેરા અધિનિયમ 2025, કલમ 393(1)). તે ભાગ પર ગણતરી કરો; અહીં રકમ આપી નથી, અને કુલ રકમમાં ઉમેરેલ નથી.",
  },
  "note.womanFee": {
    en: "Registration fee is ₹0 because the property goes to a woman or women only (fee table Note 19). Stamp duty is unchanged.",
    gu: "મિલકત ફક્ત મહિલા / મહિલાઓના નામે થતી હોવાથી નોંધણી ફી ₹0 છે (ફી કોષ્ટક નોંધ 19). સ્ટેમ્પ ડ્યુટીમાં ફેરફાર નથી.",
  },
  "note.ews": {
    en: "EWS house under a government scheme: duty is on the allotment price, entered as the consideration (GR para 14).",
    gu: "સરકારી યોજનાનું EWS મકાન: ડ્યુટી ફાળવણી કિંમત પર લાગે છે, જે અવેજ તરીકે લખેલ છે (જી.આર. ફકરો 14).",
  },

  // Engine warning topics
  "warn.ews": { en: "EWS house: the value is unchanged. Duty is on the allotment price; enter it as the consideration in the next step (GR para 14).", gu: "EWS મકાન: કિંમતમાં ફેરફાર નથી. ડ્યુટી ફાળવણી કિંમત પર છે; આગળના પગલામાં તે અવેજ તરીકે લખો (જી.આર. ફકરો 14)." },
  "warn.notNumber": { en: "Not a number. Type digits only, such as 4500000 or 45,00,000.", gu: "આ નંબર નથી. ફક્ત અંક લખો, જેમ કે 4500000 કે 45,00,000." },
  "warn.areaZero": { en: "Enter an area greater than zero.", gu: "શૂન્યથી વધુ ક્ષેત્રફળ લખો." },
  "warn.landAreaZero": { en: "Enter a land area greater than zero.", gu: "જમીનનું ક્ષેત્રફળ શૂન્યથી વધુ લખો." },
  "warn.builtAreaZero": { en: "Enter a built-up area greater than zero.", gu: "બાંધકામનું ક્ષેત્રફળ શૂન્યથી વધુ લખો." },
  "warn.noRate": { en: "No {rate} rate in this zone. Take the zone the property falls in on the map (GR paras 20-23).", gu: "આ ઝોનમાં {rate}નો દર નથી. નકશા પર મિલકત જે ઝોનમાં આવે તે ઝોન લો (જી.આર. ફકરા 20-23)." },
  "warn.noRateComposite": { en: "No {rate} rate in this zone. Value it as a plot with construction.", gu: "આ ઝોનમાં {rate}નો દર નથી. બાંધકામ સાથે પ્લોટ તરીકે કિંમત ગણો." },
  "warn.noRateAdjoining": { en: "No {rate} rate in this zone. Take the adjoining zone, the highest if there are several (GR para 23).", gu: "આ ઝોનમાં {rate}નો દર નથી. બાજુનો ઝોન લો, એકથી વધુ હોય તો સૌથી ઊંચા દરવાળો (જી.આર. ફકરો 23)." },
  "warn.depCapped": { en: "Depreciation was limited to the property's own value, because the construction value is above the composite value.", gu: "બાંધકામની કિંમત સંયુક્ત કિંમત કરતાં વધુ હોવાથી ઘસારો મિલકતની પોતાની કિંમત સુધી મર્યાદિત રાખ્યો છે." },
  "warn.adjoiningNotApplied": { en: "Adjoining open land (GR para 12) applies only to a flat, office or shop valued at a composite rate. Not applied.", gu: "બાજુની ખુલ્લી જમીન (જી.આર. ફકરો 12) ફક્ત સંયુક્ત દરે ગણાતા ફ્લેટ, ઓફિસ કે દુકાનને લાગુ પડે છે. ગણેલ નથી." },
  "warn.oldTenancyNotApplied": { en: "The old tenancy reduction (GR para 15) applies only to residential property. Not applied.", gu: "જૂના ભાડુઆતવાળી મિલકતનો ઘટાડો (જી.આર. ફકરો 15) ફક્ત રહેણાંક મિલકતને લાગુ પડે છે. ગણેલ નથી." },
  "warn.leaseBlank": { en: "The lease details are blank, so no duty is worked out.", gu: "ભાડાપટ્ટાની વિગતો ખાલી છે, તેથી ડ્યુટી ગણી નથી." },
  "warn.shareFixed": { en: "The share is blank, zero, negative or above 100 %, so 100 % is used.", gu: "હિસ્સો ખાલી, શૂન્ય, માઇનસ કે 100 %થી વધુ છે, તેથી 100 % ગણેલ છે." },

  // Dholera
  "dholera.note": { en: "In the 2011 jantri this village is under {taluka} taluka.", gu: "2011ની જંત્રીમાં આ ગામ {taluka} તાલુકામાં છે." },
  "dholera.fpOffer": { en: "I have a final plot (F.P.) in a Dholera TP scheme", gu: "મારી પાસે ધોલેરા ટી.પી. સ્કીમમાં ફાઇનલ પ્લોટ (એફ.પી.) છે" },
  "dholera.fpTitle": { en: "Final plot (F.P.) in a Dholera TP scheme", gu: "ધોલેરા ટી.પી. સ્કીમમાં ફાઇનલ પ્લોટ (એફ.પી.)" },
  "dholera.fpIntro": { en: "The 2011 jantri prints no F.P. rates for Dholera. A final plot takes the rate of the survey number or numbers it was formed from (GR para 24).", gu: "2011ની જંત્રીમાં ધોલેરાના ફાઇનલ પ્લોટના દર છપાયેલ નથી. ફાઇનલ પ્લોટ જે સર્વે નંબર કે નંબરોમાંથી બન્યો હોય તેનો દર લાગે છે (જી.આર. ફકરો 24)." },
  "dholera.scheme": { en: "TP scheme", gu: "ટી.પી. સ્કીમ" },
  "dholera.fp": { en: "F.P. no.", gu: "ફાઇનલ પ્લોટ (એફ.પી.) નંબર" },
  "dholera.fpArea": { en: "F.P. area", gu: "ફાઇનલ પ્લોટનું ક્ષેત્રફળ" },
  "dholera.forRecord": { en: "For the record only; the F.P. area is what is valued.", gu: "ફક્ત નોંધ માટે; કિંમત ફાઇનલ પ્લોટના ક્ષેત્રફળ પર ગણાય છે." },
  "dholera.surveys": { en: "Original survey no(s).", gu: "મૂળ સર્વે નંબર" },
  "dholera.surveysHint": { en: "From the F-form, the 7/12 or the zone certificate. Separate several with commas.", gu: "એફ-ફોર્મ, 7/12 કે ઝોન પ્રમાણપત્રમાંથી. એકથી વધુ હોય તો કોમા (,)થી અલગ કરો." },
  "dholera.surveyArea": { en: "Area of survey {survey} in the F.P.", gu: "ફાઇનલ પ્લોટમાં સર્વે નંબર {survey}નું ક્ષેત્રફળ" },
  "dholera.multi": { en: "F.P. formed from survey numbers with different rates", gu: "જુદા જુદા દરવાળા સર્વે નંબરોમાંથી બનેલ ફાઇનલ પ્લોટ" },
  "multi.highest": { en: "Highest rate for the whole F.P. (default)", gu: "આખા ફાઇનલ પ્લોટ માટે સૌથી ઊંચો દર (પહેલેથી પસંદ થયેલ)" },
  "multi.split": { en: "Split by holding: each survey's area at its own rate", gu: "હોલ્ડિંગ મુજબ વહેંચણી: દરેક સર્વે નંબરનું ક્ષેત્રફળ તેના પોતાના દરે" },
  "dholera.landClass": { en: "Land class", gu: "જમીનનો વર્ગ" },
  "landClass.open": { en: "Open land, NA residential rate (default, GR para 1(1))", gu: "ખુલ્લી જમીન, બિનખેતી રહેણાંક દર (પહેલેથી પસંદ થયેલ, જી.આર. ફકરો 1(1))" },
  "landClass.agri": { en: "Agricultural rate, as printed", gu: "ખેતીનો દર, છપાયા મુજબ" },
  "dholera.landClassOpen": { en: "Land in a declared TP scheme is valued as open land, at the NA residential rate (GR para 1(1)). This is the default.", gu: "જાહેર થયેલ ટી.પી. સ્કીમની જમીન ખુલ્લી જમીન તરીકે, બિનખેતી રહેણાંક દરે ગણાય છે (જી.આર. ફકરો 1(1)). આ પહેલેથી પસંદ થયેલ છે." },
  "dholera.landClassAgri": { en: "The land is valued at its agricultural rate, as chosen. The default is open land (GR para 1(1)).", gu: "પસંદગી મુજબ જમીન તેના ખેતીના દરે ગણી છે. પહેલેથી પસંદ થયેલ ખુલ્લી જમીન છે (જી.આર. ફકરો 1(1))." },
  "dholera.fpAreaMissing": { en: "Enter the F.P. area to value the final plot.", gu: "ફાઇનલ પ્લોટની કિંમત ગણવા તેનું ક્ષેત્રફળ લખો." },
  "dholera.surveysMissing": { en: "Enter at least one survey number the final plot was formed from.", gu: "ફાઇનલ પ્લોટ જેમાંથી બન્યો તે ઓછામાં ઓછો એક સર્વે નંબર લખો." },
  "dholera.splitMismatch": { en: "The survey areas do not add up to the F.P. area (off by {diff} sq m). Enter an area for every survey number.", gu: "સર્વે નંબરોનાં ક્ષેત્રફળનો સરવાળો ફાઇનલ પ્લોટના ક્ષેત્રફળ જેટલો નથી ({diff} ચો.મી. ફરક). દરેક સર્વે નંબરનું ક્ષેત્રફળ લખો." },
  "dholera.noRate": { en: "Survey {survey} has no rate for this land class in this village. Check the number.", gu: "આ ગામમાં સર્વે નંબર {survey}નો આ વર્ગ માટે દર નથી. નંબર તપાસો." },
  "dholera.surveyNone": {
    en: "Survey {survey} is not printed in this village's rows, and the village has no row for its other numbers. Check the number; nothing is valued until every survey number is found.",
    gu: "સર્વે નંબર {survey} આ ગામની હરોળોમાં છપાયેલ નથી, અને ગામના બાકીના નંબરો માટે કોઈ હરોળ નથી. નંબર તપાસો; બધા સર્વે નંબર મળે નહીં ત્યાં સુધી કિંમત ગણાતી નથી.",
  },
  "dholera.severalRows": { en: "Printed in {count} rows; the highest rate is taken (GR para 22).", gu: "{count} હરોળમાં છપાયેલ છે; સૌથી ઊંચો દર લીધો છે (જી.આર. ફકરો 22)." },
  "dholera.partPick": {
    en: "Survey {survey} is printed only as its parts. Pick your exact part number; until then the final plot is not valued.",
    gu: "સર્વે નંબર {survey} ફક્ત તેના પૈકી / પેટા નંબરો તરીકે છપાયેલ છે. તમારો ચોક્કસ પેટા નંબર પસંદ કરો; ત્યાં સુધી ફાઇનલ પ્લોટની કિંમત ગણાતી નથી.",
  },
  // Ruling R30: no F.P. value while a survey is unresolved.
  "dholera.unresolved": {
    en: "No value yet: survey {surveys} needs the exact part number or a valid number. The F.P. is valued only once every survey number it was formed from is found.",
    gu: "હજી કિંમત નથી: સર્વે નંબર {surveys} માટે ચોક્કસ પેટા નંબર કે સાચો નંબર જોઈએ. ફાઇનલ પ્લોટ જે સર્વે નંબરોમાંથી બન્યો છે તે બધા મળે ત્યારે જ તેની કિંમત ગણાય છે.",
  },
  "dholera.villageMap": { en: "See this village's survey map", gu: "આ ગામનો સર્વે નકશો જુઓ" },
  "dholera.tpMap": { en: "See the TP scheme map and how to find your F.P.", gu: "ટી.પી. સ્કીમનો નકશો અને તમારો ફાઇનલ પ્લોટ કેવી રીતે શોધવો તે જુઓ" },

  // Sodhi, a village carved out after 2011 (GR para 26)
  "sodhi.note": {
    en: "Sodhi has no rows in the 2011 jantri. It was probably carved out of another village after 2011, and under GR para 26 such a village takes the rate of the village it was part of. That village is not yet confirmed, so look up your land's survey number in the old village and search for it there.",
    gu: "2011ની જંત્રીમાં સોઢી ગામની કોઈ હરોળ નથી. તે સંભવતઃ 2011 પછી બીજા ગામમાંથી અલગ થયેલ ગામ છે, અને જી.આર. ફકરો 26 મુજબ આવા ગામને તે જે ગામનો ભાગ હતું તેનો દર લાગે છે. તે મૂળ ગામ હજી નક્કી નથી, તેથી જૂના ગામમાં તમારી જમીનનો સર્વે નંબર મેળવી ત્યાં શોધો.",
  },

  // Loading and errors
  "status.loading": { en: "Loading the jantri…", gu: "જંત્રી લોડ થઈ રહી છે…" },
  "status.loadingDistrict": { en: "Loading the rates for {district}…", gu: "{district}ના દર લોડ થઈ રહ્યા છે…" },
  "status.error": { en: "Could not load the jantri data. Check your connection and try again.", gu: "જંત્રીની માહિતી લોડ થઈ નહીં. ઇન્ટરનેટ કનેક્શન તપાસી ફરી પ્રયાસ કરો." },
  "status.errorDistrict": { en: "Could not load the rates for {district}. Check your connection and try again.", gu: "{district}ના દર લોડ થયા નહીં. ઇન્ટરનેટ કનેક્શન તપાસી ફરી પ્રયાસ કરો." },
  "status.retry": { en: "Try again", gu: "ફરી પ્રયાસ કરો" },

  // Disclaimer and credit
  "disclaimer": {
    en: "This is an estimate from the 2011 jantri at the 2023 multipliers, not legal advice. The Sub-Registrar decides the value, duty and fee at registration. Check the figures with your advocate before you pay.",
    gu: "આ 2011ની જંત્રી પર 2023ના ગુણાંક મુજબનો અંદાજ છે, કાનૂની સલાહ નથી. નોંધણી વખતે કિંમત, ડ્યુટી અને ફી સબ-રજિસ્ટ્રાર નક્કી કરે છે. ભરતાં પહેલાં આંકડા તમારા વકીલ પાસે ચકાસો.",
  },
  "credit": {
    en: "Rates: Annual Statement of Rates 2011 (GARVI, Government of Gujarat), at the multipliers of GR STP-122023-20-H.1 dated 13-04-2023. An estimate; the Sub-Registrar decides the value, duty and fee.",
    gu: "દરો: વાર્ષિક દરપત્રક (જંત્રી) 2011 (ગરવી, ગુજરાત સરકાર), જી.આર. STP-122023-20-H.1 તા. 13-04-2023ના ગુણાંક મુજબ. આ અંદાજ છે; કિંમત, ડ્યુટી અને ફી સબ-રજિસ્ટ્રાર નક્કી કરે છે.",
  },
} as const satisfies Record<string, { en: string; gu: string }>;

export type StringKey = keyof typeof S;
export const STRINGS: Record<StringKey, { en: string; gu: string }> & Record<string, { en: string; gu: string }> = S;

// DocRule.group (the English group name in rules.ts) -> its label key.
const GROUP_KEYS: Record<string, StringKey> = {
  "Sale and agreement": "group.sale",
  "Family": "group.family",
  "Lease": "group.lease",
  "Loan and mortgage": "group.loan",
  "Power of attorney and development": "group.poa",
  "Partnership, trust, correction": "group.misc",
};

export function groupKey(group: string): StringKey | undefined {
  return Object.prototype.hasOwnProperty.call(GROUP_KEYS, group) ? GROUP_KEYS[group] : undefined;
}

// The string for key in lang, with {name} placeholders filled from vars.
// A placeholder with no var stays as written; an unknown key returns the key.
export function t(key: StringKey, lang: Lang, vars?: Record<string, string | number>): string {
  const s = Object.prototype.hasOwnProperty.call(STRINGS, key) ? STRINGS[key][lang] : key;
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (whole, name: string) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : whole);
}
