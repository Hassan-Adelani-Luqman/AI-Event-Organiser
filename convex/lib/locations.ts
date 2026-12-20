// Rwanda's provinces, districts and the cities people browse by. Kigali is
// one city made of three districts; elsewhere each district's main town
// takes the district's name. Shared with the app; keep free of imports.

export type Province = { slug: string; name: string };
export type District = { slug: string; name: string; province: string };
export type City = {
  slug: string;
  name: string;
  province: string;
  /** Districts that make up the city (Kigali has three). */
  districts: string[];
};

export const PROVINCES: Province[] = [
  { slug: "kigali", name: "Kigali City" },
  { slug: "northern", name: "Northern Province" },
  { slug: "southern", name: "Southern Province" },
  { slug: "eastern", name: "Eastern Province" },
  { slug: "western", name: "Western Province" },
];

const DISTRICT_NAMES: Record<string, string[]> = {
  kigali: ["Gasabo", "Kicukiro", "Nyarugenge"],
  northern: ["Burera", "Gakenke", "Gicumbi", "Musanze", "Rulindo"],
  southern: [
    "Gisagara",
    "Huye",
    "Kamonyi",
    "Muhanga",
    "Nyamagabe",
    "Nyanza",
    "Nyaruguru",
    "Ruhango",
  ],
  eastern: [
    "Bugesera",
    "Gatsibo",
    "Kayonza",
    "Kirehe",
    "Ngoma",
    "Nyagatare",
    "Rwamagana",
  ],
  western: [
    "Karongi",
    "Ngororero",
    "Nyabihu",
    "Nyamasheke",
    "Rubavu",
    "Rusizi",
    "Rutsiro",
  ],
};

const toSlug = (name: string) => name.toLowerCase();

export const DISTRICTS: District[] = PROVINCES.flatMap((province) =>
  DISTRICT_NAMES[province.slug].map((name) => ({
    slug: toSlug(name),
    name,
    province: province.slug,
  }))
);

export const CITIES: City[] = [
  {
    slug: "kigali",
    name: "Kigali",
    province: "kigali",
    districts: DISTRICT_NAMES.kigali.map(toSlug),
  },
  ...DISTRICTS.filter((d) => d.province !== "kigali").map((d) => ({
    slug: d.slug,
    name: d.name,
    province: d.province,
    districts: [d.slug],
  })),
];

const citiesBySlug = new Map(CITIES.map((c) => [c.slug, c]));
const provincesBySlug = new Map(PROVINCES.map((p) => [p.slug, p]));
const districtsBySlug = new Map(DISTRICTS.map((d) => [d.slug, d]));

export const getCity = (slug: string) => citiesBySlug.get(slug);
export const getProvince = (slug: string) => provincesBySlug.get(slug);
export const getDistrict = (slug: string) => districtsBySlug.get(slug);

export const listCities = (provinceSlug: string) =>
  CITIES.filter((c) => c.province === provinceSlug);

/** True when the city belongs to the province (and the district, if given, to the city). */
export function isValidLocation(
  provinceSlug: string,
  citySlug: string,
  districtSlug?: string
): boolean {
  const city = getCity(citySlug);
  if (!city || city.province !== provinceSlug) return false;
  return districtSlug === undefined || city.districts.includes(districtSlug);
}
