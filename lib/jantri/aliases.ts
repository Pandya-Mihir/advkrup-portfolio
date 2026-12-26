// Dholera taluka did not exist in 2011: its villages sit in the 2011 books under
// AHMEDABAD / DHANDHUKA (Hebatpur and Sangasar under BARWALA), often spelled
// differently. Each entry maps today's name to the 2011 district/taluka/area.
// `also` lists extra spellings of the name. Sodhi has no 2011 entry (area null).
// Mingalpur and Ottariya are listed once, under the Mangalpur / Otariya entry, so
// the table has 33 entries (32 villages plus Sodhi).

export type Alias = {
  name: string;
  district: string;
  taluka: string | null;
  area: string | null;
  also?: string[];
  note?: "dholera" | "sodhi";
};

export const ALIASES: Alias[] = [
  { name: "AMBLI", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "AAMBALI", also: ["AMBALI"], note: "dholera" },
  { name: "BAVLIYARI", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "BAVLIYARAI", also: ["BAVALIYARI"], note: "dholera" },
  { name: "KAMIYALA", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "KAMIYANA", note: "dholera" },
  { name: "MAHADEVPURA", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "MAHEDEVPURA", note: "dholera" },
  { name: "MANGALPUR", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "MINGALPUR", also: ["MINGALPUR"], note: "dholera" },
  { name: "OTARIYA", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "OTTARIYA", also: ["OTTARIYA"], note: "dholera" },
  { name: "RAHATALAV", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "RAHTALAV", note: "dholera" },
  { name: "SANDHIDA", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "SANDHIDHA", note: "dholera" },
  { name: "HEBATPUR", district: "AHMEDABAD", taluka: "BARWALA", area: "HEBATPUR(DEVPARA)", note: "dholera" },
  { name: "SANGASAR", district: "AHMEDABAD", taluka: "BARWALA", area: "SANGASAR", note: "dholera" },
  { name: "ANANDPUR", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "ANANDPUR", note: "dholera" },
  { name: "BHADIYAD", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "BHADIYAD", note: "dholera" },
  { name: "BHANGADH", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "BHANGADH", note: "dholera" },
  { name: "BHIMTALAV", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "BHIMTALAV", note: "dholera" },
  { name: "BURANPURA", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "BURANPURA", note: "dholera" },
  { name: "CHER", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "CHER", note: "dholera" },
  { name: "DHANALA", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "DHANALA", note: "dholera" },
  { name: "DHOLERA", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "DHOLERA", note: "dholera" },
  { name: "GANF", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "GANF", note: "dholera" },
  { name: "GOGLA", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "GOGLA", note: "dholera" },
  { name: "GORASU", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "GORASU", note: "dholera" },
  { name: "KADIPUR", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "KADIPUR", note: "dholera" },
  { name: "KAMATALAV", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "KAMATALAV", note: "dholera" },
  { name: "KASINDRA", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "KASINDRA", note: "dholera" },
  { name: "KHUN", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "KHUN", note: "dholera" },
  { name: "MUNDI", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "MUNDI", note: "dholera" },
  { name: "NAVAGAM", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "NAVAGAM", note: "dholera" },
  { name: "PANCHI", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "PANCHI", note: "dholera" },
  { name: "PIMPALI", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "PIMPALI", note: "dholera" },
  { name: "SHELA", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "SHELA", note: "dholera" },
  { name: "VALINDA", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "VALINDA", note: "dholera" },
  { name: "ZANKHI", district: "AHMEDABAD", taluka: "DHANDHUKA", area: "ZANKHI", note: "dholera" },
  { name: "SODHI", district: "AHMEDABAD", taluka: "DHANDHUKA", area: null, note: "sodhi" },
];
