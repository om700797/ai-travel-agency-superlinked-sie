/**
 * Places directory: World > region > country > city > place, and
 * India > state > city > place.
 *
 * Rules this file follows:
 * - Only real places with a location that can be checked; no price, rating,
 *   review, count or opening time is stored here.
 * - `description` is one factual line, written only where the fact is certain.
 * - `officialUrl` is an official tourism board / provider site, and is left
 *   out entirely when that is not certain. Nothing is guessed.
 * - `photo` only ever points at a photo already served by this site (no new
 *   files), so the deploy size does not grow.
 */

export type Place = {
  slug: string;
  name: string;
  description: string;
  officialUrl?: string;
};

export type City = {
  slug: string;
  name: string;
  places: Place[];
  photo?: string;
};

export type Area = {
  slug: string;
  name: string;
  cities: City[];
  officialUrl?: string;
  photo?: string;
};

export type WorldRegion = {
  slug: string;
  name: string;
  countries: Area[];
};

const pl = (slug: string, name: string, description: string, officialUrl?: string): Place => ({
  slug,
  name,
  description,
  ...(officialUrl ? { officialUrl } : {}),
});

const cy = (slug: string, name: string, places: Place[], photo?: string): City => ({
  slug,
  name,
  places,
  ...(photo ? { photo } : {}),
});

const ar = (slug: string, name: string, cities: City[], officialUrl?: string, photo?: string): Area => ({
  slug,
  name,
  cities,
  ...(officialUrl ? { officialUrl } : {}),
  ...(photo ? { photo } : {}),
});

/* ------------------------------------------------------------------ India */

export const INDIA_STATES: Area[] = [
  ar(
    "rajasthan",
    "Rajasthan",
    [
      cy("jaipur", "Jaipur", [
        pl(
          "amber-fort",
          "Amber Fort",
          "A hilltop fort of red sandstone and marble above Maota Lake, begun in 1592 under Raja Man Singh I.",
        ),
        pl(
          "city-palace",
          "City Palace",
          "The palace complex in the old city, with courtyards, armouries and a museum of royal collections.",
        ),
        pl(
          "hawa-mahal",
          "Hawa Mahal",
          "A five-storey pink sandstone screen of small windows, built in 1799 so women of the court could watch street processions.",
        ),
        pl(
          "jantar-mantar",
          "Jantar Mantar",
          "An 18th-century open-air observatory of masonry instruments, listed by UNESCO as a World Heritage Site.",
        ),
      ], "/stock-v4/amber-fort-960.jpg"),
      cy("udaipur", "Udaipur", [
        pl("city-palace-udaipur", "City Palace", "A palace complex on Lake Pichola built over centuries by the rulers of Mewar."),
        pl("lake-pichola", "Lake Pichola", "The city lake with the island palaces of Jag Mandir and Jag Niwas in it."),
        pl("sajjangarh", "Sajjangarh (Monsoon Palace)", "A hilltop palace above the city, built in the 1880s as a monsoon retreat."),
      ]),
      cy("jodhpur", "Jodhpur", [
        pl("mehrangarh", "Mehrangarh Fort", "A fort on a rocky hill above the old city, with walls that rise over a hundred metres."),
        pl("jaswant-thada", "Jaswant Thada", "A white marble cenotaph built in 1899 beside the road up to Mehrangarh."),
        pl("clock-tower-market", "Sardar Market", "The market below the clock tower in the old city, at the edge of the blue-painted lanes."),
      ]),
      cy("jaisalmer", "Jaisalmer", [
        pl("jaisalmer-fort", "Jaisalmer Fort", "A living fort of golden sandstone in the Thar Desert, still occupied by families inside its walls."),
        pl("patwon-ki-haveli", "Patwon Ki Haveli", "A cluster of merchant houses with carved sandstone facades, built in the early 19th century."),
        pl("sam-sand-dunes", "Sam Sand Dunes", "Rolling dunes about 40 km west of the city, at the edge of the Thar Desert."),
      ]),
      cy("pushkar", "Pushkar", [
        pl("brahma-temple", "Brahma Temple", "A temple by Pushkar Lake dedicated to Brahma, one of very few in India."),
        pl("pushkar-lake", "Pushkar Lake", "A lake ringed by ghats and temples, central to the town's pilgrimage and fair."),
        pl("savitri-temple", "Savitri Temple", "A hilltop temple reached by steps or a ropeway, looking over the lake and the town."),
      ]),
      cy("mount-abu", "Mount Abu", [
        pl("dilwara-temples", "Dilwara Temples", "Jain temples of white marble with finely carved ceilings, built between the 11th and 13th centuries."),
        pl("nakki-lake", "Nakki Lake", "The lake at the centre of the hill town, ringed by a walking path."),
        pl("guru-shikhar", "Guru Shikhar", "The highest peak of the Aravalli range, about 15 km from the town."),
      ]),
    ],
    "https://www.tourism.rajasthan.gov.in",
  ),

  ar(
    "uttar-pradesh",
    "Uttar Pradesh",
    [
      cy("agra", "Agra", [
        pl(
          "taj-mahal",
          "Taj Mahal",
          "The white marble tomb built by Shah Jahan between 1632 and 1653 for Mumtaz Mahal, a UNESCO World Heritage Site.",
          "https://www.tajmahal.gov.in/",
        ),
        pl("agra-fort", "Agra Fort", "The red sandstone Mughal fort beside the Yamuna, a UNESCO World Heritage Site."),
        pl("fatehpur-sikri", "Fatehpur Sikri", "The abandoned Mughal capital 35 km from Agra, with the Buland Darwaza gate, a UNESCO World Heritage Site."),
        pl("mehtab-bagh", "Mehtab Bagh", "A Mughal garden on the far bank of the Yamuna with a view back to the Taj Mahal."),
      ], "/wonders/taj-mahal-wide.jpg"),
      cy("varanasi", "Varanasi", [
        pl("dashashwamedh-ghat", "Dashashwamedh Ghat", "The main ghat on the Ganges, where the evening Ganga aarti is held."),
        pl("kashi-vishwanath", "Kashi Vishwanath Temple", "One of the twelve Jyotirlinga temples, dedicated to Shiva, in the old city."),
        pl("sarnath", "Sarnath", "The deer park where the Buddha gave his first sermon, with the Dhamek Stupa."),
        pl("ramnagar-fort", "Ramnagar Fort", "A riverside fort across the Ganges that houses a museum and the former royal residence."),
      ], "/stock-v3/varanasi-ghats.jpg"),
      cy("lucknow", "Lucknow", [
        pl("bara-imambara", "Bara Imambara", "An 18th-century assembly hall with the Bhulbhulaiya labyrinth of passages above it."),
        pl("rumi-darwaza", "Rumi Darwaza", "A gateway built in the 1780s in the old city, often compared to a Turkish gate."),
        pl("chota-imambara", "Chota Imambara", "A 19th-century imambara with chandeliers, calligraphy and a small mirror hall."),
      ]),
      cy("ayodhya", "Ayodhya", [
        pl("ram-mandir", "Ram Mandir", "The temple at Ram Janmabhoomi, consecrated in 2024 and dedicated to Rama."),
        pl("hanuman-garhi", "Hanuman Garhi", "A hilltop Hanuman temple that visitors reach by a long flight of steps."),
        pl("kanak-bhawan", "Kanak Bhawan", "A temple said to have been built for Sita, decorated in gold and silver."),
      ]),
      cy("mathura", "Mathura", [
        pl("krishna-janmabhoomi", "Krishna Janmabhoomi", "The temple complex at the birthplace of Krishna, in the old city."),
        pl("dwarkadhish-temple", "Dwarkadhish Temple", "A temple in the old city dedicated to Krishna as the ruler of Dwarka."),
        pl("vishram-ghat", "Vishram Ghat", "The main ghat on the Yamuna in Mathura, where the river is worshipped."),
      ]),
      cy("vrindavan", "Vrindavan", [
        pl("banke-bihari", "Banke Bihari Temple", "A temple in the town centre dedicated to Krishna, with a shrine curtained part of the day."),
        pl("prem-mandir", "Prem Mandir", "A large white marble temple complex of the Jagadguru Kripalu parish."),
        pl("iskcon-vrindavan", "ISKCON Temple", "The Krishna-Balaram temple built in the 1970s, with a rose garden nearby."),
      ]),
    ],
    "https://uptourism.gov.in",
  ),

  ar(
    "uttarakhand",
    "Uttarakhand",
    [
      cy("rishikesh", "Rishikesh", [
        pl("triveni-ghat", "Triveni Ghat", "The main ghat on the Ganges, where the evening aarti is held."),
        pl("laxman-jhula", "Laxman Jhula", "A suspension bridge across the Ganges linking Tapovan with Jonk."),
        pl("ram-jhula", "Ram Jhula", "A suspension bridge below Swarg Ashram, the longer of the two main river crossings."),
        pl("ganga-rafting", "Ganga rafting stretch", "A white-water rafting run on the Ganges between Shivpuri and Rishikesh."),
      ], "/stock-v4/ganga-rafting-960.jpg"),
      cy("haridwar", "Haridwar", [
        pl("har-ki-pauri", "Har Ki Pauri", "The main ghat on the Ganges, where the evening Ganga aarti draws large crowds."),
        pl("mansa-devi", "Mansa Devi Temple", "A hilltop temple above Haridwar, reached by ropeway or a walking path."),
        pl("chandi-devi", "Chandi Devi Temple", "A temple on the Neel Parvat hill across the Ganges."),
      ]),
      cy("dehradun", "Dehradun", [
        pl("robbers-cave", "Robber's Cave", "A narrow river gorge that visitors walk through in the foothills above the city."),
        pl("sahastradhara", "Sahastradhara", "Springs with sulphur-laden water about 15 km from the city."),
        pl("forest-research-institute", "Forest Research Institute", "A large red-brick institute building and campus from the colonial era."),
      ]),
      cy("nainital", "Nainital", [
        pl("naini-lake", "Naini Lake", "The emerald lake at the centre of the town, ringed by a promenade."),
        pl("snow-view-point", "Snow View Point", "A viewpoint above the town, reached by ropeway, facing the Nanda Devi range."),
        pl("tiffin-top", "Tiffin Top", "A hilltop lookout 4 km from the town, also known as Dorothy's Seat."),
      ]),
      cy("kedarnath", "Kedarnath", [
        pl("kedarnath-temple", "Kedarnath Temple", "A Shiva temple at the head of the Mandakini valley, one of the twelve Jyotirlingas."),
        pl("gandhi-sarovar", "Gandhi Sarovar", "A glacial lake about 4 km above the temple."),
      ], "/stock-v3/kedarnath-mandir.jpg"),
      cy("badrinath", "Badrinath", [
        pl("badrinath-temple", "Badrinath Temple", "A temple dedicated to Vishnu on the banks of the Alaknanda, part of the Chardham circuit."),
        pl("tapt-kund", "Tapt Kund", "A hot sulphur spring beside the temple where pilgrims bathe."),
        pl("mana-village", "Mana Village", "The last village on the road before the Mana pass, 3 km from Badrinath."),
      ], "/stock-v4/badrinath-temple-960.jpg"),
    ],
    "https://uttarakhandtourism.gov.in",
  ),

  ar(
    "himachal-pradesh",
    "Himachal Pradesh",
    [
      cy("shimla", "Shimla", [
        pl("the-ridge", "The Ridge", "The open promenade in the centre of town, looking across to the Jakhoo hill."),
        pl("mall-road", "Mall Road", "The main shopping street of the hill town, closed to most traffic."),
        pl("jakhoo-temple", "Jakhoo Temple", "A Hanuman temple at the top of the hill above the town, reached by walk or ropeway."),
        pl(
          "kalka-shimla-railway",
          "Kalka–Shimla Railway",
          "A narrow-gauge mountain railway from Kalka, opened in 1903 and listed by UNESCO as part of the Mountain Railways of India.",
        ),
      ], "/stock-v4/shimla-toy-train-960.jpg"),
      cy("manali", "Manali", [
        pl("hadimba-temple", "Hadimba Temple", "A wooden temple in a cedar grove, dedicated to the goddess Hadimba."),
        pl("solang-valley", "Solang Valley", "A valley 14 km from town used for paragliding in summer and skiing in winter."),
        pl("old-manali", "Old Manali", "The older village part of town across the Manalsu river, with guesthouses and cafes."),
        pl("vashisht-springs", "Vashisht Hot Springs", "Natural hot springs in the village of Vashisht across the Beas river."),
      ], "/stock-v4/manali-valley-960.jpg"),
      cy("dharamshala", "Dharamshala", [
        pl("tsuglagkhang", "Tsuglagkhang Complex", "The temple complex in McLeod Ganj that is the residence of the Dalai Lama in India."),
        pl("bhagsu-waterfall", "Bhagsu Waterfall", "A waterfall above Bhagsu village, reached by a short walk past the temple."),
        pl("triund", "Triund", "A ridge trek of about 9 km from McLeod Ganj with views of the Dhauladhar range."),
      ]),
      cy("kaza", "Kaza (Spiti)", [
        pl("key-monastery", "Key Monastery", "A Tibetan Buddhist monastery on a hill above the Spiti river, founded in the 11th century."),
        pl("chandratal", "Chandratal Lake", "A high-altitude lake in the Spiti valley, about 4,300 m above sea level."),
        pl("tabo-monastery", "Tabo Monastery", "A monastery founded in 996 CE, known for its wall paintings and clay sculptures."),
      ], "/stock-v4/spiti-valley-960.jpg"),
      cy("kullu", "Kullu", [
        pl("raghunath-temple", "Raghunath Temple", "The main temple of the Kullu valley, in the town of Sultanpur."),
        pl("kasol", "Kasol", "A village on the Parvati river used as a base for the Kheerganga and Sar Pass treks."),
        pl("manikaran-sahib", "Manikaran Sahib", "A gurdwara and hot springs in the Parvati valley."),
      ], "/stock-v4/kullu-valley-960.jpg"),
    ],
    "https://himachaltourism.gov.in",
  ),

  ar(
    "jammu-and-kashmir",
    "Jammu & Kashmir",
    [
      cy("srinagar", "Srinagar", [
        pl("dal-lake", "Dal Lake", "The city lake with houseboats and shikara boats, backed by the Zabarwan hills."),
        pl("shalimar-bagh", "Shalimar Bagh", "A Mughal garden on the Dal Lake shore, laid out under Jahangir in 1619."),
        pl("hazratbal-shrine", "Hazratbal Shrine", "A white marble shrine on the Dal Lake shore that holds a relic venerated as the hair of the Prophet."),
      ], "/stock-v4/dal-lake-960.jpg"),
      cy("gulmarg", "Gulmarg", [
        pl("gulmarg-gondola", "Gulmarg Gondola", "A cable car that rises in two stages toward Apharwat peak."),
        pl("apharwat-peak", "Apharwat Peak", "The ridge above Gulmarg that holds the resort's ski slopes in winter."),
        pl("st-mary-church", "St Mary's Church", "A small stone church on the golf course side of Gulmarg."),
      ]),
      cy("pahalgam", "Pahalgam", [
        pl("betaab-valley", "Betaab Valley", "A meadow valley on the Lidder river named after the 1983 film shot there."),
        pl("aru-valley", "Aru Valley", "A village and meadow 12 km from Pahalgam, a starting point for the Kolahoi trek."),
        pl("chandanwari", "Chandanwari", "The road head of the Amarnath Yatra, 16 km from Pahalgam."),
      ]),
      cy("katra", "Katra", [
        pl("vaishno-devi", "Vaishno Devi Shrine", "A cave shrine to the goddess Vaishno Devi on the Trikuta hills, reached by a 13 km climb from Katra."),
        pl("bhairavnath-temple", "Bhairavnath Temple", "A temple further up the ridge from the Vaishno Devi shrine."),
      ], "/stock-v4/vaishno-devi-960.jpg"),
    ],
    "https://jandktourism.jk.gov.in",
  ),

  ar(
    "ladakh",
    "Ladakh",
    [
      cy("leh", "Leh", [
        pl("leh-palace", "Leh Palace", "A nine-storey palace above the old town, built in the 17th century by the Namgyal dynasty."),
        pl("shanti-stupa", "Shanti Stupa", "A white stupa on a hill above Leh, built in the 1980s."),
        pl("thiksey-monastery", "Thiksey Monastery", "A Gelug monastery 19 km from Leh, built on a hill in tiers."),
        pl("hemis-monastery", "Hemis Monastery", "A monastery 45 km from Leh, home to an annual masked dance festival."),
      ]),
      cy("nubra-valley", "Nubra Valley", [
        pl("diskit-monastery", "Diskit Monastery", "The oldest and largest monastery in Nubra, with a 32 m Maitreya Buddha statue."),
        pl("hunder-dunes", "Hunder Sand Dunes", "Cold-desert dunes beside the Shyok river where Bactrian camels are kept."),
      ]),
      cy("pangong", "Pangong", [
        pl("pangong-tso", "Pangong Tso", "A long high-altitude lake at about 4,350 m, part of it across the border in Tibet."),
      ]),
      cy("kargil", "Kargil", [
        pl("kargil-war-memorial", "Kargil War Memorial", "A memorial at Drass for soldiers killed in the 1999 Kargil war."),
        pl("mulbekh-monastery", "Mulbekh Monastery", "A monastery with a tall rock-cut Maitreya statue beside the Srinagar–Leh road."),
      ]),
    ],
    undefined,
  ),

  ar(
    "punjab",
    "Punjab",
    [
      cy("amritsar", "Amritsar", [
        pl("golden-temple", "Golden Temple", "The Harmandir Sahib, the holiest gurdwara of Sikhism, at the centre of a sacred pool."),
        pl("jallianwala-bagh", "Jallianwala Bagh", "The walled garden where a 1919 massacre took place, now a memorial."),
        pl("wagah-border", "Wagah Border", "The India–Pakistan border crossing where a flag-lowering ceremony is held each evening."),
      ], "/stock-v3/golden-temple.jpg"),
      cy("patiala", "Patiala", [
        pl("qila-mubarak", "Qila Mubarak", "The 18th-century royal fort complex in the centre of the city."),
        pl("sheesh-mahal", "Sheesh Mahal", "A palace of mirrors inside the Qila Mubarak complex, now partly a museum."),
      ]),
      cy("anandpur-sahib", "Anandpur Sahib", [
        pl("takht-kesgarh", "Takht Sri Kesgarh Sahib", "One of the five takhts of Sikhism, where the Khalsa was founded in 1699."),
        pl("virasat-e-khalsa", "Virasat-e-Khalsa", "A museum of Sikh history and Punjabi culture, opened in 2011."),
      ]),
    ],
    "https://punjabtourism.punjab.gov.in",
  ),

  ar(
    "delhi",
    "Delhi",
    [
      cy("new-delhi", "New Delhi", [
        pl("india-gate", "India Gate", "A 42 m war memorial arch at the eastern end of the Rajpath avenue."),
        pl("humayuns-tomb", "Humayun's Tomb", "A Mughal garden tomb of the 1560s, a UNESCO World Heritage Site."),
        pl("lotus-temple", "Lotus Temple", "A Bahá'í house of worship shaped like a lotus, opened in 1986."),
      ], "/stock-v3/group-tour-delhi.jpg"),
      cy("old-delhi", "Old Delhi", [
        pl("red-fort", "Red Fort", "The Mughal fort of Shah Jahan, a UNESCO World Heritage Site."),
        pl("jama-masjid", "Jama Masjid", "One of the largest mosques in India, completed in 1656 under Shah Jahan."),
        pl("chandni-chowk", "Chandni Chowk", "The old market street, with lanes of shops, spice sellers and food stalls."),
      ]),
      cy("mehrauli", "Mehrauli", [
        pl("qutub-minar", "Qutub Minar", "A 73 m brick tower begun in 1199, part of a UNESCO World Heritage Site."),
        pl("iron-pillar", "Iron Pillar", "A Gupta-era iron pillar in the Qutub complex, known for its resistance to rust."),
      ]),
    ],
    "https://delhitourism.gov.in",
  ),

  ar(
    "maharashtra",
    "Maharashtra",
    [
      cy("mumbai", "Mumbai", [
        pl("gateway-of-india", "Gateway of India", "A basalt arch on the harbour front, completed in 1924."),
        pl("marine-drive", "Marine Drive", "The seafront promenade along Back Bay, known as the Queen's Necklace at night."),
        pl("elephanta-caves", "Elephanta Caves", "Rock-cut cave temples on an island in the harbour, a UNESCO World Heritage Site."),
        pl("csmt", "Chhatrapati Shivaji Maharaj Terminus", "The Victorian Gothic railway terminus, a UNESCO World Heritage Site."),
      ]),
      cy("pune", "Pune", [
        pl("shaniwar-wada", "Shaniwar Wada", "The 18th-century seat of the Peshwas, now a stone fortification and garden."),
        pl("aga-khan-palace", "Aga Khan Palace", "A 19th-century palace where Mahatma Gandhi was interned in 1942."),
        pl("dagadusheth-temple", "Dagadusheth Halwai Ganapati Temple", "A Ganapati temple in the old city, founded in 1893."),
      ]),
      cy("aurangabad", "Aurangabad", [
        pl("ajanta-caves", "Ajanta Caves", "Buddhist rock-cut caves with murals from the 2nd century BCE onward, a UNESCO World Heritage Site."),
        pl("ellora-caves", "Ellora Caves", "Rock-cut Hindu, Buddhist and Jain caves, including the Kailasa temple, a UNESCO World Heritage Site."),
        pl("bibi-ka-maqbara", "Bibi Ka Maqbara", "A late 17th-century tomb built by Aurangzeb's son, modelled on the Taj Mahal."),
      ], "/stock-v4/ellora-caves-960.jpg"),
      cy("nashik", "Nashik", [
        pl("trimbakeshwar", "Trimbakeshwar Temple", "A Jyotirlinga temple at the source of the Godavari, 28 km from Nashik."),
        pl("panchavati", "Panchavati", "The old city area on the Godavari where the Kumbh Mela is held."),
        pl("sula-vineyards", "Sula Vineyards", "A working vineyard and winery on the outskirts, open for tours."),
      ]),
      cy("mahabaleshwar", "Mahabaleshwar", [
        pl("arthurs-seat", "Arthur's Seat", "A viewpoint on a plateau above the ghats, looking down the Konkan coast."),
        pl("pratapgad", "Pratapgad Fort", "A hill fort where Shivaji defeated Afzal Khan in 1659."),
        pl("venna-lake", "Venna Lake", "A lake in the hill station with a promenade and boating."),
      ]),
    ],
    "https://maharashtratourism.gov.in",
  ),

  ar(
    "goa",
    "Goa",
    [
      cy("panaji", "Panaji", [
        pl("fontainhas", "Fontainhas", "The Latin quarter of the city, with Portuguese-era houses in ochre, blue and green."),
        pl("miramar-beach", "Miramar Beach", "A city beach at the mouth of the Mandovi river."),
        pl("goa-state-museum", "Goa State Museum", "A museum of Goan history, archaeology and art in the city centre."),
      ], "/stock-v4/goa-beach-960.jpg"),
      cy("old-goa", "Old Goa", [
        pl("basilica-bom-jesus", "Basilica of Bom Jesus", "A 16th-century church holding the remains of St Francis Xavier, a UNESCO World Heritage Site."),
        pl("se-cathedral", "Se Cathedral", "One of the largest churches in Asia, built in the 16th and 17th centuries."),
        pl("st-augustine-tower", "Church of St Augustine", "The surviving 46 m tower of a church built in 1602."),
      ]),
      cy("calangute", "Calangute", [
        pl("calangute-beach", "Calangute Beach", "The long beach at the centre of north Goa's tourist strip."),
        pl("fort-aguada", "Fort Aguada", "A 17th-century Portuguese fort and lighthouse on the headland above Sinquerim."),
        pl("chapora-fort", "Chapora Fort", "The hilltop fort above Vagator, with views over the Chapora river."),
      ]),
      cy("palolem", "Palolem", [
        pl("palolem-beach", "Palolem Beach", "A crescent beach in south Goa lined with shacks and palm trees."),
        pl("cabo-de-rama", "Cabo de Rama Fort", "A clifftop fort on the south coast with views along the shoreline."),
        pl("colva-beach", "Colva Beach", "A long sandy beach in south Goa, one of the oldest resort beaches in the state."),
      ]),
    ],
    "https://www.goatourism.gov.in",
  ),

  ar(
    "kerala",
    "Kerala",
    [
      cy("kochi", "Kochi", [
        pl("fort-kochi", "Fort Kochi", "The old colonial quarter with Portuguese, Dutch and British buildings."),
        pl("chinese-fishing-nets", "Chinese Fishing Nets", "The cantilevered fishing nets on the harbour front at Fort Kochi."),
        pl("mattancherry-palace", "Mattancherry Palace", "A Portuguese-built palace with 16th-century murals, later extended by the Dutch."),
        pl("paradesi-synagogue", "Paradesi Synagogue", "A 16th-century synagogue in Jew Town, Mattancherry."),
      ]),
      cy("alappuzha", "Alappuzha", [
        pl("backwater-houseboats", "Backwater houseboats", "Converted rice barges that cruise the Kerala backwaters from Alappuzha."),
        pl("alappuzha-beach", "Alappuzha Beach", "A beach with a pier on the Arabian Sea coast."),
        pl("krishnapuram-palace", "Krishnapuram Palace", "An 18th-century palace of the Travancore kings, now a museum."),
      ], "/stock-v4/kerala-backwaters-960.jpg"),
      cy("munnar", "Munnar", [
        pl("eravikulam", "Eravikulam National Park", "A park in the high ranges that protects the largest population of Nilgiri tahr."),
        pl("mattupetty-dam", "Mattupetty Dam", "A dam and lake about 13 km from Munnar, with a boat jetty."),
        pl("tea-museum", "Tea Museum", "A museum on the Munnar–Kochi road that documents the region's tea industry."),
      ]),
      cy("thiruvananthapuram", "Thiruvananthapuram", [
        pl("padmanabhaswamy", "Padmanabhaswamy Temple", "A temple dedicated to Vishnu in the Dravidian style, at the centre of the old city."),
        pl("kovalam-beach", "Kovalam Beach", "A beach 16 km from the city, known for its lighthouse and crescent coves."),
        pl("napier-museum", "Napier Museum", "A 19th-century museum of art, archaeology and natural history."),
      ]),
      cy("thekkady", "Thekkady", [
        pl("periyar-sanctuary", "Periyar Wildlife Sanctuary", "A tiger reserve and elephant habitat around the Periyar lake."),
        pl("periyar-lake", "Periyar Lake", "The lake at the centre of the sanctuary, visited by boat."),
      ]),
    ],
    "https://www.keralatourism.org",
  ),

  ar(
    "tamil-nadu",
    "Tamil Nadu",
    [
      cy("chennai", "Chennai", [
        pl("marina-beach", "Marina Beach", "A long beach along the Bay of Bengal, one of the longest city beaches in India."),
        pl("kapaleeshwarar", "Kapaleeshwarar Temple", "A Shiva temple in Mylapore with a tall gopuram, rebuilt in the 16th century."),
        pl("fort-st-george", "Fort St George", "The first English fort in India, built in 1644, now housing a museum."),
      ]),
      cy("madurai", "Madurai", [
        pl("meenakshi-temple", "Meenakshi Amman Temple", "A temple complex dedicated to Meenakshi and Sundareswarar, with fourteen gopurams."),
        pl("thirumalai-nayakkar", "Thirumalai Nayakkar Mahal", "A 17th-century palace with a large pillared hall, built by Thirumalai Nayak."),
      ]),
      cy("thanjavur", "Thanjavur", [
        pl("brihadeeswarar", "Brihadeeswarar Temple", "A Chola temple completed in 1010 CE, a UNESCO World Heritage Site."),
        pl("thanjavur-palace", "Thanjavur Palace", "The Nayak-era royal palace, with a library and art gallery."),
      ]),
      cy("mahabalipuram", "Mahabalipuram", [
        pl("shore-temple", "Shore Temple", "A 7th-century Pallava granite temple on the seafront, a UNESCO World Heritage Site."),
        pl("pancha-rathas", "Pancha Rathas", "Five monolithic rock-cut temples from the Pallava period."),
        pl("arjunas-penance", "Arjuna's Penance", "A large open-air bas-relief carved on a boulder in the 7th century."),
      ]),
      cy("ooty", "Ooty", [
        pl("botanical-gardens", "Government Botanical Garden", "A hill garden laid out in 1848, with a fern house and a fossil tree trunk."),
        pl("ooty-lake", "Ooty Lake", "An artificial lake created in 1824, used for boating."),
        pl("doddabetta", "Doddabetta Peak", "The highest peak in the Nilgiris, about 10 km from town."),
      ]),
      cy("rameswaram", "Rameswaram", [
        pl("ramanathaswamy", "Ramanathaswamy Temple", "A Shiva temple with the longest corridor of any Hindu temple in India."),
        pl("dhanushkodi", "Dhanushkodi", "A ghost town at the tip of the island, abandoned after a 1964 cyclone."),
        pl("pamban-bridge", "Pamban Bridge", "The bridge linking Rameswaram island to the mainland, opened in 1914."),
      ]),
    ],
    "https://www.tamilnadutourism.tn.gov.in",
  ),

  ar(
    "karnataka",
    "Karnataka",
    [
      cy("bengaluru", "Bengaluru", [
        pl("lalbagh", "Lalbagh Botanical Garden", "A 240-acre garden begun in the 18th century under Hyder Ali."),
        pl("cubbon-park", "Cubbon Park", "A large park in the city centre, laid out in 1870."),
        pl("bangalore-palace", "Bangalore Palace", "A Tudor-style palace built in the 1880s by the Wodeyar family."),
      ]),
      cy("mysuru", "Mysuru", [
        pl("mysore-palace", "Mysore Palace", "The Wodeyar royal palace in the city centre, rebuilt after a fire in 1897."),
        pl("chamundi-hills", "Chamundi Hills", "A hill above the city with the Chamundeshwari temple at the top."),
        pl("brindavan-gardens", "Brindavan Gardens", "Terraced gardens below the Krishna Raja Sagara dam, with a musical fountain."),
      ]),
      cy("hampi", "Hampi", [
        pl("virupaksha-temple", "Virupaksha Temple", "A working temple on the Tungabhadra river, the oldest in Hampi."),
        pl("vittala-temple", "Vittala Temple", "A Vijayanagara temple with the stone chariot in its courtyard."),
        pl("lotus-mahal", "Lotus Mahal", "A pavilion in the royal enclosure with a lotus-shaped dome."),
      ]),
      cy("madikeri", "Madikeri (Coorg)", [
        pl("abbey-falls", "Abbey Falls", "A waterfall about 8 km from Madikeri, reached through a coffee estate path."),
        pl("rajas-seat", "Raja's Seat", "A garden viewpoint over the valley, laid out for the Kodagu kings."),
        pl("dubare", "Dubare", "A forest camp on the Kaveri where trained elephants are bathed and fed."),
      ]),
      cy("gokarna", "Gokarna", [
        pl("mahabaleshwar-temple-gokarna", "Mahabaleshwar Temple", "A Shiva temple in the town centre that holds the Atmalinga."),
        pl("om-beach", "Om Beach", "A beach shaped like the Om symbol, south of the town."),
        pl("kudle-beach", "Kudle Beach", "A quieter beach north of Om Beach, reached by a cliff path."),
      ]),
    ],
    "https://karnatakatourism.org",
  ),

  ar(
    "west-bengal",
    "West Bengal",
    [
      cy("kolkata", "Kolkata", [
        pl("victoria-memorial", "Victoria Memorial", "A white marble memorial to Queen Victoria, completed in 1921, now a museum."),
        pl("howrah-bridge", "Howrah Bridge", "A cantilever bridge over the Hooghly, opened in 1943."),
        pl("dakshineswar", "Dakshineswar Kali Temple", "A temple on the Hooghly north of the city, associated with Sri Ramakrishna."),
        pl("indian-museum", "Indian Museum", "The oldest museum in India, founded in 1814."),
      ]),
      cy("darjeeling", "Darjeeling", [
        pl("tiger-hill", "Tiger Hill", "A viewpoint about 11 km from town, visited at sunrise for the Kanchenjunga range."),
        pl(
          "darjeeling-railway",
          "Darjeeling Himalayan Railway",
          "A narrow-gauge railway from New Jalpaiguri, opened in 1881 and listed by UNESCO as a World Heritage Site.",
        ),
        pl("batasia-loop", "Batasia Loop", "A spiral railway loop and garden below Ghum, with a war memorial."),
        pl("peace-pagoda", "Japanese Peace Pagoda", "A pagoda on a ridge above the town, built by Japanese monks."),
      ]),
      cy("kalimpong", "Kalimpong", [
        pl("durpin-monastery", "Durpin Monastery", "A monastery on Durpin hill, with a view of the Kanchenjunga range."),
        pl("deolo-hill", "Deolo Hill", "The highest point in Kalimpong, with gardens and a viewpoint."),
      ]),
      cy("sundarbans", "Sundarbans", [
        pl("sundarbans-national-park", "Sundarbans National Park", "Mangrove forest and tiger reserve in the Ganges delta, a UNESCO World Heritage Site."),
        pl("sajnekhali", "Sajnekhali", "A wildlife sanctuary area with a watchtower and interpretation centre."),
      ]),
      cy("shantiniketan", "Shantiniketan", [
        pl("visva-bharati", "Visva-Bharati", "The university founded by Rabindranath Tagore, now a central university."),
        pl("uttarayan-complex", "Uttarayan Complex", "Tagore's residence and the gardens around it, now a museum."),
      ]),
    ],
    "https://wbtourism.gov.in",
  ),

  ar(
    "sikkim",
    "Sikkim",
    [
      cy("gangtok", "Gangtok", [
        pl("rumtek-monastery", "Rumtek Monastery", "The largest monastery in Sikkim, seat of the Karma Kagyu lineage."),
        pl("tsomgo-lake", "Tsomgo Lake", "A glacial lake at about 3,780 m, 40 km from Gangtok on the Nathu La road."),
        pl("mg-marg", "MG Marg", "The pedestrian main street of the capital, lined with shops and cafes."),
      ]),
      cy("pelling", "Pelling", [
        pl("pemayangtse", "Pemayangtse Monastery", "A 17th-century monastery of the Nyingma order, above Pelling."),
        pl("rabdentse-ruins", "Rabdentse Ruins", "The ruins of the former capital of Sikkim, reached by a forest walk."),
      ]),
      cy("lachung", "Lachung", [
        pl("yumthang-valley", "Yumthang Valley", "A valley of hot springs and rhododendron above Lachung, at about 3,500 m."),
        pl("zero-point", "Zero Point", "The road head beyond Yumthang, close to the Tibetan border."),
      ]),
      cy("namchi", "Namchi", [
        pl("siddheswar-dham", "Siddheswar Dham", "A hilltop complex with replicas of the four Chardham shrines and a tall Shiva statue."),
        pl("samdruptse", "Samdruptse", "A hill with a 45 m statue of Guru Padmasambhava."),
      ]),
    ],
    "https://sikkimtourism.gov.in",
  ),

  ar(
    "meghalaya",
    "Meghalaya",
    [
      cy("shillong", "Shillong", [
        pl("umiam-lake", "Umiam Lake", "A reservoir on the road from Guwahati, ringed by hills."),
        pl("elephant-falls", "Elephant Falls", "A three-tier waterfall about 12 km from the city."),
        pl("don-bosco-museum", "Don Bosco Museum", "A museum of the culture and history of northeast India."),
      ]),
      cy("sohra", "Sohra (Cherrapunji)", [
        pl("nohkalikai-falls", "Nohkalikai Falls", "A tall plunge waterfall near Sohra, fed by rainwater on the plateau."),
        pl("mawsmai-cave", "Mawsmai Cave", "A limestone cave with a lit walking route, near the Bangladesh border."),
        pl("seven-sisters-falls", "Seven Sisters Falls", "A waterfall in seven steps, best seen in the monsoon."),
      ]),
      cy("mawlynnong", "Mawlynnong", [
        pl("living-root-bridge", "Living Root Bridge", "A footbridge grown from the roots of rubber fig trees by the Khasi community."),
        pl("riwai", "Riwai village", "The village next to the living root bridge, with a sky walk viewpoint."),
      ]),
      cy("dawki", "Dawki", [
        pl("umngot-river", "Umngot River", "A clear river at the Bangladesh border, used for boat rides."),
      ]),
    ],
    "https://meghalaya.gov.in/meghalaya-tourism",
  ),

  ar(
    "andaman-and-nicobar",
    "Andaman & Nicobar",
    [
      cy("port-blair", "Port Blair", [
        pl("cellular-jail", "Cellular Jail", "The colonial prison used for political prisoners, now a national memorial."),
        pl("ross-island", "Ross Island", "The former British administrative headquarters, reached by ferry from Port Blair."),
        pl("corbyns-cove", "Corbyn's Cove", "A beach about 8 km from the city, with a small cove and palm groves."),
      ], "/stock-v4/andaman-beach-960.jpg"),
      cy("swaraj-dweep", "Swaraj Dweep (Havelock)", [
        pl("radhanagar-beach", "Radhanagar Beach", "A long white-sand beach on the west coast of the island."),
        pl("elephant-beach", "Elephant Beach", "A beach reachable by boat, used for snorkelling."),
      ]),
      cy("shaheed-dweep", "Shaheed Dweep (Neil Island)", [
        pl("bharatpur-beach", "Bharatpur Beach", "A shallow beach on the west side of the island."),
        pl("natural-bridge", "Natural Bridge", "A rock formation on the shore shaped like a bridge."),
      ]),
      cy("baratang", "Baratang", [
        pl("limestone-caves", "Limestone Caves", "Caves reached by boat and a short forest walk from Baratang jetty."),
        pl("mud-volcano", "Mud Volcano", "A small mud volcano near Baratang, one of the few in India."),
      ]),
    ],
    "https://andamantourism.gov.in",
  ),
];
/* ------------------------------------------------------------------ World */

export const WORLD_REGIONS: WorldRegion[] = [
  {
    slug: "middle-east",
    name: "Middle East",
    countries: [
      ar(
        "uae",
        "United Arab Emirates",
        [
          cy("dubai", "Dubai", [
            pl("burj-khalifa", "Burj Khalifa", "The 828 m skyscraper in Downtown Dubai, the tallest building in the world since 2010."),
            pl("dubai-mall", "Dubai Mall", "A shopping mall beside Burj Khalifa with an aquarium and an ice rink."),
            pl("dubai-marina", "Dubai Marina", "A canal-side district of towers and a promenade along the water."),
            pl("al-fahidi", "Al Fahidi Historical District", "The old quarter of low wind-tower houses on Dubai Creek, now home to museums and galleries."),
          ], "/stock-v4/dubai-marina-960.jpg"),
          cy("abu-dhabi", "Abu Dhabi", [
            pl("sheikh-zayed-mosque", "Sheikh Zayed Grand Mosque", "A large white mosque with 82 domes, opened in 2007."),
            pl("louvre-abu-dhabi", "Louvre Abu Dhabi", "A museum under a domed roof on Saadiyat Island, opened in 2017."),
            pl("corniche", "Corniche", "The waterfront promenade along the city's beaches."),
          ]),
          cy("sharjah", "Sharjah", [
            pl("sharjah-art-museum", "Sharjah Art Museum", "A museum of art in the heritage area of the city."),
            pl("central-souq", "Central Souq", "The blue-tiled market building known for carpets and gold."),
          ]),
        ],
        "https://www.visitdubai.com",
        "/stock-v4/dubai-skyline-960.jpg",
      ),
      ar(
        "saudi-arabia",
        "Saudi Arabia",
        [
          cy("mecca", "Mecca", [
            pl("masjid-al-haram", "Masjid al-Haram", "The Grand Mosque that surrounds the Kaaba, the direction of prayer for Muslims worldwide."),
            pl("jabal-al-noor", "Jabal al-Noor", "The mountain cave where the first Quranic revelation is said to have taken place."),
          ]),
          cy("medina", "Medina", [
            pl("al-masjid-an-nabawi", "Al-Masjid an-Nabawi", "The Prophet's Mosque, which contains the tomb of the Prophet Muhammad."),
            pl("quba-mosque", "Quba Mosque", "The first mosque built in Islam, on the outskirts of Medina."),
          ]),
          cy("jeddah", "Jeddah", [
            pl("al-balad", "Al-Balad", "The historic quarter of coral-stone houses and wooden lattice balconies, a UNESCO World Heritage Site."),
            pl("jeddah-corniche", "Jeddah Corniche", "The Red Sea waterfront with a long promenade and public sculptures."),
          ]),
          cy("riyadh", "Riyadh", [
            pl("diriyah", "Diriyah", "The mud-brick birthplace of the first Saudi state, a UNESCO World Heritage Site."),
            pl("kingdom-centre", "Kingdom Centre", "A skyscraper with a sky bridge observation deck."),
          ]),
        ],
        "https://www.visitsaudi.com",
      ),
    ],
  },
  {
    slug: "south-asia",
    name: "South Asia",
    countries: [
      ar(
        "nepal",
        "Nepal",
        [
          cy("kathmandu", "Kathmandu", [
            pl("swayambhunath", "Swayambhunath", "A stupa on a hill above the valley, known as the Monkey Temple."),
            pl("pashupatinath", "Pashupatinath Temple", "A Shiva temple complex on the Bagmati river, a UNESCO World Heritage Site."),
            pl("boudhanath", "Boudhanath", "One of the largest Buddhist stupas in the world, a UNESCO World Heritage Site."),
            pl("kathmandu-durbar-square", "Kathmandu Durbar Square", "The old royal square with palaces and temples, a UNESCO World Heritage Site."),
          ], "/stock-v3/nepal-everest.jpg"),
          cy("pokhara", "Pokhara", [
            pl("phewa-lake", "Phewa Lake", "The lake in the city, with boats and views of the Annapurna range."),
            pl("sarangkot", "Sarangkot", "A hill viewpoint north of the city, visited at sunrise and used for paragliding."),
            pl("davis-falls", "Davis Falls", "A waterfall that drops into a sinkhole south of the city."),
          ]),
          cy("namche-bazar", "Namche Bazar", [
            pl("everest-base-camp", "Everest Base Camp", "The trekking base at the foot of the Khumbu icefall, reached on foot from Lukla."),
            pl("tengboche", "Tengboche Monastery", "A monastery on the Everest trail with views of Ama Dablam."),
          ]),
        ],
        "https://ntb.gov.np/en",
      ),
      ar(
        "sri-lanka",
        "Sri Lanka",
        [
          cy("colombo", "Colombo", [
            pl("galle-face-green", "Galle Face Green", "The seafront promenade in the city centre, used for walks and street food."),
            pl("gangaramaya", "Gangaramaya Temple", "A temple complex in the city with a museum and a library."),
          ]),
          cy("kandy", "Kandy", [
            pl("temple-of-the-tooth", "Temple of the Sacred Tooth Relic", "A temple in the royal palace complex that holds a relic of the Buddha's tooth."),
            pl("kandy-lake", "Kandy Lake", "The lake at the centre of the city, built in 1807."),
          ]),
          cy("galle", "Galle", [
            pl("galle-fort", "Galle Fort", "The walled Dutch-era town on the south coast, a UNESCO World Heritage Site."),
            pl("jungle-beach", "Jungle Beach", "A small cove east of Galle, reached through a wooded path."),
          ]),
          cy("sigiriya", "Sigiriya", [
            pl("sigiriya-rock", "Sigiriya Rock Fortress", "A 5th-century palace and fortress on a rock plateau, a UNESCO World Heritage Site."),
            pl("dambulla-caves", "Dambulla Cave Temple", "Rock caves with Buddhist murals and statues, a UNESCO World Heritage Site."),
          ]),
        ],
        "https://www.srilanka.travel",
      ),
      ar(
        "maldives",
        "Maldives",
        [
          cy("male", "Malé", [
            pl("grand-friday-mosque", "Grand Friday Mosque", "The main mosque of the capital, with a golden dome."),
            pl("male-fish-market", "Malé Fish Market", "The daily fish market on the harbour front."),
          ], "/stock-v3/maldives-villa.jpg"),
          cy("maafushi", "Maafushi", [
            pl("maafushi-beach", "Bikini Beach", "The designated swimming beach on the local island of Maafushi."),
            pl("maafushi-snorkelling", "House reef", "The reef just off the island, used for snorkelling trips."),
          ]),
        ],
        "https://www.visitmaldives.com",
      ),
    ],
  },
  {
    slug: "southeast-asia",
    name: "Southeast Asia",
    countries: [
      ar(
        "thailand",
        "Thailand",
        [
          cy("bangkok", "Bangkok", [
            pl("grand-palace", "Grand Palace", "The royal palace complex by the Chao Phraya river, home of the Emerald Buddha."),
            pl("wat-arun", "Wat Arun", "A temple on the west bank of the Chao Phraya, known for its porcelain-tiled prang."),
            pl("wat-pho", "Wat Pho", "A temple south of the Grand Palace that holds a 46 m reclining Buddha."),
            pl("chatuchak", "Chatuchak Weekend Market", "A large weekend market in the north of the city."),
          ], "/stock-v4/bangkok-wat-arun-960.jpg"),
          cy("phuket", "Phuket", [
            pl("patong-beach", "Patong Beach", "The busiest beach on the island's west coast."),
            pl("big-buddha", "Big Buddha", "A 45 m white marble Buddha on the Nakkerd hills."),
            pl("phi-phi", "Phi Phi Islands", "A group of islands east of Phuket, visited by boat."),
          ]),
          cy("chiang-mai", "Chiang Mai", [
            pl("doi-suthep", "Doi Suthep", "A mountain temple above the city, reached by a long staircase."),
            pl("old-city", "Old City", "The moated square of temples and lanes at the centre of Chiang Mai."),
            pl("night-bazaar", "Night Bazaar", "The evening market on Chang Klan Road."),
          ]),
          cy("krabi", "Krabi", [
            pl("railay", "Railay Beach", "A beach on a peninsula reachable only by boat, with limestone cliffs."),
            pl("ao-nang", "Ao Nang", "The main beach town of Krabi province, a starting point for island trips."),
          ]),
        ],
        "https://www.tourismthailand.org",
      ),
      ar(
        "singapore",
        "Singapore",
        [
          cy("singapore", "Singapore", [
            pl("gardens-by-the-bay", "Gardens by the Bay", "A waterfront garden with the Supertree Grove and two cooled conservatories."),
            pl("marina-bay-sands", "Marina Bay Sands", "The hotel and resort with the SkyPark observation deck above the bay."),
            pl("merlion-park", "Merlion Park", "The waterfront park with the Merlion statue, facing Marina Bay."),
            pl("sentosa", "Sentosa", "The island resort south of the city, with beaches and theme parks."),
          ], "/stock-v4/singapore-bay-960.jpg"),
        ],
        "https://www.visitsingapore.com",
      ),
      ar(
        "malaysia",
        "Malaysia",
        [
          cy("kuala-lumpur", "Kuala Lumpur", [
            pl("petronas-towers", "Petronas Towers", "The twin towers in the city centre, with a skybridge and an observation deck."),
            pl("batu-caves", "Batu Caves", "A limestone hill with cave temples and a tall golden statue of Murugan."),
            pl("merdeka-square", "Merdeka Square", "The square in front of the Sultan Abdul Samad Building, where independence was declared in 1957."),
          ], "/stock-v4/kuala-lumpur-960.jpg"),
          cy("george-town", "George Town", [
            pl("street-art", "Street art", "The murals painted on the walls of the old town, which is a UNESCO World Heritage Site."),
            pl("kek-lok-si", "Kek Lok Si Temple", "A hill temple complex with a bronze statue of Kuan Yin."),
            pl("fort-cornwallis", "Fort Cornwallis", "The star-shaped fort built by the British in 1786."),
          ]),
          cy("langkawi", "Langkawi", [
            pl("sky-bridge", "Langkawi Sky Bridge", "A curved pedestrian bridge on Gunung Mat Cincang, reached by cable car."),
            pl("pantai-cenang", "Pantai Cenang", "The main beach on the island, lined with hotels and restaurants."),
          ]),
        ],
        "https://www.malaysia.travel",
      ),
      ar(
        "indonesia",
        "Indonesia",
        [
          cy("bali", "Bali", [
            pl("uluwatu-temple", "Uluwatu Temple", "A temple on a cliff above the Indian Ocean, known for its sunset kecak dances."),
            pl("tanah-lot", "Tanah Lot", "A sea temple on a rock formation off the west coast."),
            pl("tegallalang", "Tegallalang Rice Terraces", "Terraced rice fields north of Ubud, irrigated by the subak system."),
            pl("ubud", "Ubud", "The town in central Bali known for its temples, markets and dance performances."),
          ], "/stock-v4/bali-temple-960.jpg"),
          cy("jakarta", "Jakarta", [
            pl("monas", "Monas", "The National Monument tower in Merdeka Square, with a museum below it."),
            pl("kota-tua", "Kota Tua", "The old Batavia quarter, with Dutch colonial buildings and a square."),
          ]),
          cy("yogyakarta", "Yogyakarta", [
            pl("borobudur", "Borobudur", "The largest Buddhist temple in the world, a UNESCO World Heritage Site."),
            pl("prambanan", "Prambanan", "A 9th-century Hindu temple complex, a UNESCO World Heritage Site."),
          ]),
        ],
        "https://www.indonesia.travel",
      ),
    ],
  },
  {
    slug: "east-asia",
    name: "East Asia",
    countries: [
      ar(
        "japan",
        "Japan",
        [
          cy("tokyo", "Tokyo", [
            pl("sensoji", "Senso-ji", "A Buddhist temple in Asakusa, the oldest temple in Tokyo."),
            pl("shibuya-crossing", "Shibuya Crossing", "The large pedestrian crossing outside Shibuya station."),
            pl("meiji-shrine", "Meiji Shrine", "A Shinto shrine in a forested park beside Harajuku."),
            pl("tokyo-skytree", "Tokyo Skytree", "A 634 m broadcasting tower with observation decks."),
          ], "/stock-v3/japan-fuji.jpg"),
          cy("kyoto", "Kyoto", [
            pl("fushimi-inari", "Fushimi Inari Taisha", "A shrine with thousands of vermilion torii gates up the mountainside."),
            pl("kinkakuji", "Kinkaku-ji", "The Golden Pavilion, a Zen temple covered in gold leaf."),
            pl("arashiyama", "Arashiyama Bamboo Grove", "A path through tall bamboo in the west of the city."),
          ]),
          cy("osaka", "Osaka", [
            pl("osaka-castle", "Osaka Castle", "A reconstruction of the Toyotomi castle, with a museum inside."),
            pl("dotonbori", "Dotonbori", "The canal-side street of food stalls and neon signs."),
          ]),
          cy("hiroshima", "Hiroshima", [
            pl("peace-memorial-park", "Peace Memorial Park", "The park around the A-Bomb Dome and the peace museum."),
            pl("miyajima", "Miyajima", "The island with the Itsukushima shrine and its torii standing in the sea."),
          ]),
        ],
        "https://www.japan.travel",
      ),
    ],
  },
  {
    slug: "europe",
    name: "Europe",
    countries: [
      ar(
        "france",
        "France",
        [
          cy("paris", "Paris", [
            pl("eiffel-tower", "Eiffel Tower", "The iron tower on the Champ de Mars, completed in 1889."),
            pl("louvre", "Louvre Museum", "The museum in the former royal palace, home of the Mona Lisa."),
            pl("notre-dame", "Notre-Dame de Paris", "The Gothic cathedral on the Île de la Cité, reopened in 2024 after the 2019 fire."),
            pl("montmartre", "Montmartre", "The hill district with Sacré-Cœur at the top."),
          ]),
          cy("nice", "Nice", [
            pl("promenade-des-anglais", "Promenade des Anglais", "The seafront promenade along the Baie des Anges."),
            pl("vieux-nice", "Vieux Nice", "The old town of narrow streets and Italianate buildings."),
          ]),
          cy("versailles", "Versailles", [
            pl("palace-of-versailles", "Palace of Versailles", "The royal palace of Louis XIV, with the Hall of Mirrors, a UNESCO World Heritage Site."),
            pl("gardens-of-versailles", "Gardens of Versailles", "The formal gardens laid out by André Le Nôtre."),
          ]),
        ],
        "https://www.france.fr",
      ),
      ar(
        "italy",
        "Italy",
        [
          cy("rome", "Rome", [
            pl("colosseum", "Colosseum", "The Flavian amphitheatre, completed in 80 CE, a UNESCO World Heritage Site."),
            pl("vatican", "Vatican City", "The independent state within Rome, with St Peter's Basilica and the Vatican Museums."),
            pl("pantheon", "Pantheon", "A Roman temple with the largest unreinforced concrete dome in the world."),
            pl("trevi-fountain", "Trevi Fountain", "A baroque fountain at the end of the Aqua Virgo aqueduct."),
          ], "/wonders/colosseum.jpg"),
          cy("florence", "Florence", [
            pl("duomo", "Florence Cathedral", "The cathedral with Brunelleschi's dome, part of a UNESCO World Heritage Site."),
            pl("uffizi", "Uffizi Gallery", "The art museum with Renaissance paintings in the former Medici offices."),
            pl("ponte-vecchio", "Ponte Vecchio", "The medieval bridge over the Arno lined with jewellers' shops."),
          ]),
          cy("venice", "Venice", [
            pl("st-marks-square", "St Mark's Square", "The main square, with St Mark's Basilica and the campanile."),
            pl("grand-canal", "Grand Canal", "The main waterway of the city, crossed by the Rialto Bridge."),
          ]),
          cy("milan", "Milan", [
            pl("milan-duomo", "Milan Cathedral", "The Gothic cathedral in the city centre, with a roof terrace."),
            pl("last-supper", "The Last Supper", "Leonardo da Vinci's mural in the refectory of Santa Maria delle Grazie."),
          ]),
        ],
        "https://www.italia.it",
      ),
      ar(
        "united-kingdom",
        "United Kingdom",
        [
          cy("london", "London", [
            pl("big-ben", "Big Ben and the Houses of Parliament", "The clock tower and the Palace of Westminster beside the Thames."),
            pl("tower-of-london", "Tower of London", "The Norman fortress on the Thames that holds the Crown Jewels."),
            pl("british-museum", "British Museum", "A museum of world history and culture, free to enter."),
            pl("buckingham-palace", "Buckingham Palace", "The London residence of the monarch, with the Changing of the Guard outside."),
          ]),
          cy("edinburgh", "Edinburgh", [
            pl("edinburgh-castle", "Edinburgh Castle", "The fortress on Castle Rock above the city."),
            pl("royal-mile", "Royal Mile", "The street running from the castle to Holyrood Palace through the old town."),
            pl("arthurs-seat", "Arthur's Seat", "The hill in Holyrood Park, the highest point in the city."),
          ]),
          cy("bath", "Bath", [
            pl("roman-baths", "Roman Baths", "The preserved Roman bathing complex fed by hot springs."),
            pl("royal-crescent", "Royal Crescent", "A curved row of Georgian houses from the 18th century."),
          ]),
        ],
        "https://www.visitbritain.com",
      ),
      ar(
        "switzerland",
        "Switzerland",
        [
          cy("zurich", "Zurich", [
            pl("zurich-old-town", "Old Town", "The medieval centre on both banks of the Limmat river."),
            pl("lake-zurich", "Lake Zurich", "The lake south of the city, with promenades and boat services."),
          ], "/stock-v3/swiss-alps.jpg"),
          cy("lucerne", "Lucerne", [
            pl("chapel-bridge", "Chapel Bridge", "A covered wooden bridge from the 14th century, with painted panels."),
            pl("lion-monument", "Lion Monument", "A rock relief carved in 1821 to honour Swiss Guards killed in 1792."),
            pl("mount-pilatus", "Mount Pilatus", "A mountain above the lake, reached by cogwheel railway or cable car."),
          ]),
          cy("interlaken", "Interlaken", [
            pl("jungfraujoch", "Jungfraujoch", "The railway station at 3,454 m, known as the Top of Europe."),
            pl("lake-thun", "Lake Thun", "The lake west of Interlaken, with castles along its shore."),
            pl("lake-brienz", "Lake Brienz", "The lake east of Interlaken, with turquoise water."),
          ]),
          cy("zermatt", "Zermatt", [
            pl("matterhorn", "Matterhorn", "The pyramid-shaped peak above the car-free resort town."),
            pl("gornergrat", "Gornergrat", "A ridge reached by railway, with views of the Matterhorn and the Gorner glacier."),
          ]),
        ],
        "https://www.myswitzerland.com",
      ),
    ],
  },
  {
    slug: "north-america",
    name: "North America",
    countries: [
      ar(
        "usa",
        "United States",
        [
          cy("new-york", "New York", [
            pl("statue-of-liberty", "Statue of Liberty", "The copper statue on Liberty Island, a gift from France in 1886."),
            pl("times-square", "Times Square", "The intersection in Midtown known for its billboards."),
            pl("central-park", "Central Park", "The 843-acre park in the middle of Manhattan."),
            pl("empire-state-building", "Empire State Building", "The 1931 skyscraper with observation decks on the 86th and 102nd floors."),
          ]),
          cy("san-francisco", "San Francisco", [
            pl("golden-gate-bridge", "Golden Gate Bridge", "The suspension bridge over the strait, opened in 1937."),
            pl("alcatraz", "Alcatraz Island", "The former federal prison in the bay, now a national park site."),
            pl("fishermans-wharf", "Fisherman's Wharf", "The waterfront district with the sea lion colony at Pier 39."),
          ]),
          cy("los-angeles", "Los Angeles", [
            pl("hollywood", "Hollywood", "The district with the Walk of Fame and the Hollywood Sign in the hills above."),
            pl("griffith-observatory", "Griffith Observatory", "An observatory and planetarium in Griffith Park, free to enter."),
            pl("santa-monica-pier", "Santa Monica Pier", "The pier on the Pacific with an amusement park at its end."),
          ]),
          cy("las-vegas", "Las Vegas", [
            pl("las-vegas-strip", "The Strip", "The boulevard of hotel-casinos that runs through the city."),
            pl("grand-canyon", "Grand Canyon", "The canyon in Arizona, about a four-hour drive from the city."),
          ]),
        ],
        "https://www.visittheusa.com",
      ),
    ],
  },
];

/* ---------------------------------------------------------------- Helpers */

export const WORLD_COUNTRIES: Area[] = WORLD_REGIONS.flatMap((region) => region.countries);

export const worldCountryBySlug = (slug: string): Area | undefined =>
  WORLD_COUNTRIES.find((country) => country.slug === slug);

export const indiaStateBySlug = (slug: string): Area | undefined =>
  INDIA_STATES.find((state) => state.slug === slug);

export const indiaCityBySlug = (stateSlug: string, citySlug: string): { state: Area; city: City } | undefined => {
  const state = indiaStateBySlug(stateSlug);
  const city = state?.cities.find((entry) => entry.slug === citySlug);
  return state && city ? { state, city } : undefined;
};

export const worldCityBySlug = (countrySlug: string, citySlug: string): { country: Area; city: City } | undefined => {
  const country = worldCountryBySlug(countrySlug);
  const city = country?.cities.find((entry) => entry.slug === citySlug);
  return country && city ? { country, city } : undefined;
};

export const countPlaces = (area: Area): number =>
  area.cities.reduce((total, city) => total + city.places.length, 0);

export const PLACES_TOTAL = {
  indiaStates: INDIA_STATES.length,
  indiaCities: INDIA_STATES.reduce((total, state) => total + state.cities.length, 0),
  worldRegions: WORLD_REGIONS.length,
  worldCountries: WORLD_COUNTRIES.length,
  worldCities: WORLD_COUNTRIES.reduce((total, country) => total + country.cities.length, 0),
  places:
    INDIA_STATES.reduce((total, state) => total + countPlaces(state), 0) +
    WORLD_COUNTRIES.reduce((total, country) => total + countPlaces(country), 0),
};
