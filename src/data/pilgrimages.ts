/**
 * Pilgrimage directory: the places of worship and pilgrimage routes people
 * actually travel to, grouped by faith.
 *
 * Rules this file follows:
 * - Only real places; `description` is one factual line and nothing is guessed.
 * - `location` is the state / country the site sits in.
 * - `links` point at pages this site already has (src/data/places.ts), so a
 *   card opens the real place page instead of repeating it.
 * - `officialUrl` is the tourism board or official authority site only, https
 *   only, and left out entirely when that is not certain.
 * - No price, fare, rating, review, opening time or visitor count is stored.
 * - No photo is added here: the deploy keeps its existing files.
 */

import { INDIA_STATES } from "@/data/places";

export type Faith = "hindu" | "muslim" | "sikh" | "christian" | "buddhist" | "jain";

export type PilgrimageLink = { label: string; href: string };

export type Pilgrimage = {
  slug: string;
  name: string;
  faith: Faith;
  location: string;
  description: string;
  /** Named sites inside a route or complex, shown as a short list. */
  sites?: string[];
  links?: PilgrimageLink[];
  officialUrl?: string;
  /** One line of practical context (e.g. check dates with the authority). */
  note?: string;
};

const tourism = (stateSlug: string) =>
  INDIA_STATES.find((state) => state.slug === stateSlug)?.officialUrl;

const up = tourism("uttar-pradesh");
const uttarakhand = tourism("uttarakhand");
const jammu = tourism("jammu-and-kashmir");
const punjab = tourism("punjab");
const delhi = tourism("delhi");
const goa = tourism("goa");
const rajasthan = tourism("rajasthan");
const maharashtra = tourism("maharashtra");
const tamilNadu = tourism("tamil-nadu");
const karnataka = tourism("karnataka");

export const FAITHS: Faith[] = ["hindu", "muslim", "sikh", "christian", "buddhist", "jain"];

export const PILGRIMAGES: Pilgrimage[] = [
  {
    slug: "char-dham",
    name: "Char Dham",
    faith: "hindu",
    location: "Uttarakhand, Gujarat, Odisha, Tamil Nadu",
    description:
      "The four classical Dhams of the Hindu tradition, one in each direction of the country.",
    sites: ["Badrinath", "Dwarka", "Puri", "Rameswaram"],
    links: [
      { label: "Badrinath", href: "/india/uttarakhand/badrinath" },
      { label: "Rameswaram", href: "/india/tamil-nadu/rameswaram" },
    ],
    officialUrl: uttarakhand,
    note: "The four Dhams sit in four states, and each state authority publishes its own route and opening information; Uttarakhand publishes the Himalayan yatra. Check current dates with the authority before travelling.",
  },
  {
    slug: "chota-char-dham",
    name: "Chota Char Dham",
    faith: "hindu",
    location: "Uttarakhand",
    description:
      "The four Himalayan shrines of Uttarakhand, usually travelled as one loop from the Doon valley.",
    sites: ["Yamunotri", "Gangotri", "Kedarnath", "Badrinath"],
    links: [
      { label: "Kedarnath", href: "/india/uttarakhand/kedarnath" },
      { label: "Badrinath", href: "/india/uttarakhand/badrinath" },
    ],
    officialUrl: uttarakhand,
  },
  {
    slug: "varanasi",
    name: "Varanasi",
    faith: "hindu",
    location: "Uttar Pradesh",
    description:
      "The ghats on the Ganges where the city's rituals have been held for centuries.",
    links: [{ label: "Varanasi", href: "/india/uttar-pradesh/varanasi" }],
    officialUrl: up,
  },
  {
    slug: "kashi-vishwanath",
    name: "Kashi Vishwanath Temple",
    faith: "hindu",
    location: "Varanasi, Uttar Pradesh",
    description:
      "The Shiva temple at the centre of Varanasi's old city, beside the Ganges.",
    links: [{ label: "Kashi Vishwanath Temple", href: "/india/uttar-pradesh/varanasi#india-varanasi-kashi-vishwanath" }],
    officialUrl: up,
  },
  {
    slug: "ayodhya",
    name: "Ayodhya",
    faith: "hindu",
    location: "Uttar Pradesh",
    description:
      "The city on the Sarayu with the Ram Mandir and the older temples around it.",
    links: [{ label: "Ayodhya", href: "/india/uttar-pradesh/ayodhya" }],
    officialUrl: up,
  },
  {
    slug: "haridwar",
    name: "Haridwar",
    faith: "hindu",
    location: "Uttarakhand",
    description:
      "Where the Ganges leaves the hills; Har Ki Pauri is the main bathing ghat.",
    links: [{ label: "Haridwar", href: "/india/uttarakhand/haridwar" }],
    officialUrl: uttarakhand,
  },
  {
    slug: "rishikesh",
    name: "Rishikesh",
    faith: "hindu",
    location: "Uttarakhand",
    description:
      "The river town of ashrams and ghats upstream of Haridwar.",
    links: [{ label: "Rishikesh", href: "/india/uttarakhand/rishikesh" }],
    officialUrl: uttarakhand,
  },
  {
    slug: "vaishno-devi",
    name: "Vaishno Devi",
    faith: "hindu",
    location: "Katra, Jammu & Kashmir",
    description:
      "The cave shrine in the Trikuta hills, reached on foot from Katra.",
    links: [{ label: "Katra and the shrine", href: "/india/jammu-and-kashmir/katra" }],
    officialUrl: jammu,
  },
  {
    slug: "tirupati",
    name: "Tirupati",
    faith: "hindu",
    location: "Andhra Pradesh",
    description:
      "The Venkateswara temple on the Tirumala hills above Tirupati.",
    note: "Darshan slots and queue rules are set by the temple authority; check them there.",
  },
  {
    slug: "amarnath",
    name: "Amarnath",
    faith: "hindu",
    location: "Jammu & Kashmir",
    description:
      "The cave shrine in the Lidder valley, open for a summer yatra each year.",
    note: "The yatra window and registration rules change every year; check them with the shrine board.",
    officialUrl: jammu,
  },
  {
    slug: "somnath",
    name: "Somnath",
    faith: "hindu",
    location: "Gujarat",
    description:
      "The Shiva temple on the Saurashtra coast, one of the twelve Jyotirlingas.",
  },
  {
    slug: "mathura-vrindavan",
    name: "Mathura and Vrindavan",
    faith: "hindu",
    location: "Uttar Pradesh",
    description:
      "The twin towns of the Krishna tradition on the Yamuna, with the Janmabhoomi and Banke Bihari temples.",
    links: [
      { label: "Mathura", href: "/india/uttar-pradesh/mathura" },
      { label: "Vrindavan", href: "/india/uttar-pradesh/vrindavan" },
    ],
    officialUrl: up,
  },
  {
    slug: "hajj",
    name: "Hajj",
    faith: "muslim",
    location: "Makkah and Madinah, Saudi Arabia",
    description:
      "The annual pilgrimage to Makkah, with the rites in Mina, Arafat and Muzdalifah and the visit to Madinah.",
    sites: ["Masjid al-Haram and the Kaaba, Makkah", "Al-Masjid an-Nabawi, Madinah"],
    links: [
      { label: "Masjid al-Haram", href: "/world/saudi-arabia#world-mecca-masjid-al-haram" },
      { label: "Al-Masjid an-Nabawi", href: "/world/saudi-arabia#world-medina-al-masjid-an-nabawi" },
    ],
    officialUrl: "https://www.haj.gov.sa",
    note: "Dates, quotas and rules are announced by the Ministry of Hajj and Umrah; check the official portal. Nothing is booked on this site.",
  },
  {
    slug: "umrah",
    name: "Umrah",
    faith: "muslim",
    location: "Makkah and Madinah, Saudi Arabia",
    description:
      "The lesser pilgrimage to Masjid al-Haram, made at any time of the year, usually with a visit to Madinah.",
    sites: ["Masjid al-Haram and the Kaaba, Makkah", "Al-Masjid an-Nabawi, Madinah"],
    links: [
      { label: "Masjid al-Haram", href: "/world/saudi-arabia#world-mecca-masjid-al-haram" },
      { label: "Al-Masjid an-Nabawi", href: "/world/saudi-arabia#world-medina-al-masjid-an-nabawi" },
    ],
    officialUrl: "https://www.haj.gov.sa",
    note: "Visa and permit rules are set by the Saudi authorities; check the official portal. Nothing is booked on this site.",
  },
  {
    slug: "ajmer-sharif",
    name: "Ajmer Sharif Dargah",
    faith: "muslim",
    location: "Ajmer, Rajasthan",
    description:
      "The dargah of Khwaja Moinuddin Chishti in Ajmer, visited from across the subcontinent.",
    officialUrl: rajasthan,
  },
  {
    slug: "nizamuddin-dargah",
    name: "Nizamuddin Dargah",
    faith: "muslim",
    location: "New Delhi",
    description:
      "The dargah of Hazrat Nizamuddin Auliya in the Nizamuddin quarter of Delhi.",
    officialUrl: delhi,
  },
  {
    slug: "jama-masjid-delhi",
    name: "Jama Masjid, Delhi",
    faith: "muslim",
    location: "Old Delhi",
    description:
      "The Friday mosque of Shahjahanabad, standing above the lanes of Old Delhi.",
    links: [{ label: "Jama Masjid", href: "/india/delhi/old-delhi#india-old-delhi-jama-masjid" }],
    officialUrl: delhi,
  },
  {
    slug: "golden-temple",
    name: "Golden Temple",
    faith: "sikh",
    location: "Amritsar, Punjab",
    description:
      "Harmandir Sahib, the principal gurdwara of the Sikh faith, in the middle of its sarovar.",
    links: [{ label: "Golden Temple", href: "/india/punjab/amritsar#india-amritsar-golden-temple" }],
    officialUrl: punjab,
  },
  {
    slug: "hazur-sahib",
    name: "Hazur Sahib",
    faith: "sikh",
    location: "Nanded, Maharashtra",
    description:
      "Takht Sri Hazur Sahib on the Godavari, one of the five Takhts of the Sikh faith.",
    officialUrl: maharashtra,
  },
  {
    slug: "patna-sahib",
    name: "Patna Sahib",
    faith: "sikh",
    location: "Patna, Bihar",
    description:
      "Takht Sri Patna Sahib, the Takht marking the birthplace of Guru Gobind Singh.",
  },
  {
    slug: "anandpur-sahib",
    name: "Anandpur Sahib",
    faith: "sikh",
    location: "Punjab",
    description:
      "The town of Takht Sri Kesgarh Sahib, where the Khalsa was founded.",
    links: [{ label: "Anandpur Sahib", href: "/india/punjab/anandpur-sahib" }],
    officialUrl: punjab,
  },
  {
    slug: "velankanni",
    name: "Velankanni",
    faith: "christian",
    location: "Tamil Nadu",
    description:
      "The Basilica of Our Lady of Good Health on the Tamil Nadu coast, a major Marian shrine.",
    officialUrl: tamilNadu,
  },
  {
    slug: "basilica-bom-jesus",
    name: "Basilica of Bom Jesus",
    faith: "christian",
    location: "Old Goa",
    description:
      "The baroque basilica in Old Goa, a UNESCO World Heritage Site with St Francis Xavier's tomb.",
    links: [{ label: "Basilica of Bom Jesus", href: "/india/goa/old-goa#india-old-goa-basilica-bom-jesus" }],
    officialUrl: goa,
  },
  {
    slug: "vatican",
    name: "Vatican City",
    faith: "christian",
    location: "Rome, Italy",
    description:
      "St Peter's Basilica and the Vatican Museums, the seat of the Catholic Church.",
    links: [{ label: "Vatican City", href: "/world/italy#world-rome-vatican" }],
    officialUrl: "https://www.vatican.va",
  },
  {
    slug: "jerusalem",
    name: "Jerusalem",
    faith: "christian",
    location: "Jerusalem",
    description:
      "The Old City's Christian quarter, with the Church of the Holy Sepulchre and the Via Dolorosa.",
  },
  {
    slug: "bodh-gaya",
    name: "Bodh Gaya",
    faith: "buddhist",
    location: "Bihar",
    description:
      "The Mahabodhi Temple beside the Bodhi tree, where the Buddha is said to have attained enlightenment.",
  },
  {
    slug: "sarnath",
    name: "Sarnath",
    faith: "buddhist",
    location: "Varanasi, Uttar Pradesh",
    description:
      "The deer park outside Varanasi where the Buddha gave his first sermon.",
    links: [{ label: "Sarnath", href: "/india/uttar-pradesh/varanasi#india-varanasi-sarnath" }],
    officialUrl: up,
  },
  {
    slug: "lumbini",
    name: "Lumbini",
    faith: "buddhist",
    location: "Nepal",
    description:
      "The birthplace of the Buddha in the Terai, with the Maya Devi Temple and the monastic zone.",
    officialUrl: "https://www.lumbinidevtrust.gov.np/",
  },
  {
    slug: "shravanabelagola",
    name: "Shravanabelagola",
    faith: "jain",
    location: "Karnataka",
    description:
      "The town of the Bahubali monolith, reached by steps cut into the granite hill.",
    officialUrl: karnataka,
  },
  {
    slug: "palitana",
    name: "Palitana",
    faith: "jain",
    location: "Gujarat",
    description:
      "The temple town on Shatrunjaya hill, climbed on foot by pilgrims.",
  },
];

export const PILGRIMAGE_COUNT = PILGRIMAGES.length;

export const pilgrimagesByFaith = (faith: Faith) =>
  PILGRIMAGES.filter((pilgrimage) => pilgrimage.faith === faith);

/** The faiths that actually have entries, in display order. */
export const ACTIVE_FAITHS = FAITHS.filter((faith) => pilgrimagesByFaith(faith).length > 0);
