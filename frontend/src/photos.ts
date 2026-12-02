// Destination photos: Wikimedia Commons, openly licensed (CC BY-SA / CC0). Credited in the site footer.
// Served from Wikimedia's thumbnail CDN; DestinationArt (illustration) is the fallback if one fails to load.
export interface Photo { src: string; alt: string; author: string; license: string; licenseUrl: string; page: string }

export const PHOTOS: Record<string, Photo> = {
  sigiriya: { src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8e/Sigiriya_Rock_Fortress_View_from_Pidurangala_Rock.jpg/960px-Sigiriya_Rock_Fortress_View_from_Pidurangala_Rock.jpg", alt: "Sigiriya rock fortress seen from Pidurangala rock", author: "Gayomiw", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:Sigiriya_Rock_Fortress_View_from_Pidurangala_Rock.jpg" },
  mirissa: { src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a5/Mirissa-Plage_%283%29.jpg/960px-Mirissa-Plage_%283%29.jpg", alt: "Mirissa beach with palm trees", author: "Ji-Elle", license: "CC BY-SA 3.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0", page: "https://commons.wikimedia.org/wiki/File:Mirissa-Plage_(3).jpg" },
  kandy: { src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fb/Kandy_Lake_-_Temple_of_the_Tooth.jpg/960px-Kandy_Lake_-_Temple_of_the_Tooth.jpg", alt: "Kandy Lake and the Temple of the Tooth", author: "Dan arndt", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:Kandy_Lake_-_Temple_of_the_Tooth.jpg" },
  "nuwara-eliya": { src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e5/Tea-plantation_Nuwara_Eliya-2567.jpg/960px-Tea-plantation_Nuwara_Eliya-2567.jpg", alt: "Tea plantation near Nuwara Eliya", author: "Bergentroll", license: "CC0", licenseUrl: "http://creativecommons.org/publicdomain/zero/1.0/deed.en", page: "https://commons.wikimedia.org/wiki/File:Tea-plantation_Nuwara_Eliya-2567.jpg" },
  ella: { src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8a/Nine_Arch_Bridge%2C_Demodara_Ella.jpg/960px-Nine_Arch_Bridge%2C_Demodara_Ella.jpg", alt: "Nine Arch Bridge at Demodara near Ella", author: "Dr.S.Rajivraja", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:Nine_Arch_Bridge,_Demodara_Ella.jpg" },
  galle: { src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/78/Galle_Fort_wall_and_lighthouse.jpg/960px-Galle_Fort_wall_and_lighthouse.jpg", alt: "Galle Fort wall and lighthouse", author: "Jan Kranendonk", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:Galle_Fort_wall_and_lighthouse.jpg" },
  colombo: { src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/79/Blue_lotus_tower.jpg/960px-Blue_lotus_tower.jpg", alt: "Lotus Tower and the Colombo skyline across Beira Lake", author: "Mohamed Rilwan1210", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:Blue_lotus_tower.jpg" },
  anuradhapura: { src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c2/Ruwanweli_Saya_1.jpg/960px-Ruwanweli_Saya_1.jpg", alt: "Ruwanwelisaya stupa in Anuradhapura", author: "KennyOMG", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:Ruwanweli_Saya_1.jpg" },
  polonnaruwa: { src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c7/Polonnaruwa_Vatadage_Sri_Lanka.jpg/960px-Polonnaruwa_Vatadage_Sri_Lanka.jpg", alt: "Vatadage ruins at Polonnaruwa", author: "Philip Nalangan", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:Polonnaruwa_Vatadage_Sri_Lanka.jpg" },
  yala: { src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/31/Srilankan_leopard_in_Yala_National_Park_1.jpg/960px-Srilankan_leopard_in_Yala_National_Park_1.jpg", alt: "Sri Lankan leopard in Yala National Park", author: "AdrianRanasinghe", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:Srilankan_leopard_in_Yala_National_Park_1.jpg" },
  minneriya: { src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/39/Minneriya_National_Park%2C_elephants_gathering.jpg/960px-Minneriya_National_Park%2C_elephants_gathering.jpg", alt: "Elephants gathering at Minneriya National Park", author: "Walter Gehr", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:Minneriya_National_Park,_elephants_gathering.jpg" },
  udawalawe: { src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/77/Asian_Elephant_in_Udawalawe_National_Park%2C_Sri_Lanka.jpg/960px-Asian_Elephant_in_Udawalawe_National_Park%2C_Sri_Lanka.jpg", alt: "Asian elephant in Udawalawe National Park", author: "Prasadtharanga", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:Asian_Elephant_in_Udawalawe_National_Park,_Sri_Lanka.jpg" },
};
PHOTOS.hikkaduwa = PHOTOS.mirissa;

// Extra photos for the tour galleries (same sources and licences). Each destination's gallery starts with its
// PHOTOS entry above, then these.
const wm = (file: string, alt: string, author: string, license: string): Photo => {
  const enc = encodeURIComponent(file.replace(/ /g, "_"));
  const lic = license.match(/^CC (BY(?:-SA)?) (\d\.\d)$/);
  return {
    src: `https://thumb.wikimedia.org/wikipedia/commons/thumb/${GALLERY_HASH[file]}/${enc}/960px-${enc}`,
    alt, author, license,
    licenseUrl: lic ? `https://creativecommons.org/licenses/${lic[1].toLowerCase()}/${lic[2]}` : "",
    page: `https://commons.wikimedia.org/wiki/File:${file.replace(/ /g, "_")}`,
  };
};

// Wikimedia's upload path prefix for each file (first hex characters of the MD5 of its name).
const GALLERY_HASH: Record<string, string> = {
  "Frescoes_at_Sigiriya_SriLanka_3.jpg": "8/87",
  "LionPawStairs_Sigiriya.jpg": "9/99",
  "Sigiriya_depuis_Pidurangala_(2).jpg": "a/a3",
  "Sigiriya_from_Water_Garden.jpg": "0/07",
  "Herd_of_elephants_lephants_at_Minneriya_National_Park.jpg": "9/96",
  "Asian_wild_elephants_gather_in_minneriya_national_park.jpg": "0/09",
  "Temple_of_the_Tooth,_Sitting_Buddha_statues.-_Kandy.jpg": "2/26",
  "Kandyan_Dance_Kandy_Sri_Lanka_2.jpg": "d/d2",
  "Botanical_Garden_of_Peradeniya_03.jpg": "9/98",
  "Kandyan_Dance_Kandy_Sri_Lanka_3.jpg": "5/56",
  "Seema_Malaka_temple.JPG": "a/a8",
  "Buddha_statue_at_Gangaramaya_Temple,_Colombo.jpg": "c/cc",
  "Twilight_(Galle_Face_Green)_03.jpg": "1/11",
  "Galle_Fort_rampart_(23278705982).jpg": "9/9f",
  "Lighthouse_Galle,_Sri_Lanka.jpg": "f/fd",
  "Galle_Fort_2012_12.jpg": "a/ab",
  "Fishermen_practicing_traditional_stilt_fishing_near_Galle,_southern_Sri_Lanka,_20260207_1420_9464.jpg": "e/e9",
  "Amazing_Coconut_Tree_Hill.jpg": "6/6c",
  "Mirissa,_whale_watching,_blue_whale_(6917912897).jpg": "0/0f",
  "Parrot_Rock_Bridge_in_Mirissa_Sri_Lanka.jpg": "a/a3",
  "Gregory_Lake_Nuwara_Eliya_01.jpg": "2/22",
  "Nuwara_Eliya_Post_Office_(1).jpg": "a/af",
  "Nuwara_Eliya_Gregory_Lake.jpg": "2/2e",
  "Jetavanaramaya_Stupa_profile.jpg": "4/46",
  "Thuparamaya_Stupa.jpg": "2/2f",
  "The_Jetavanarama_stupa.jpg": "a/a2",
  "Gal_Vihara_Polonnaruwa_1.jpg": "c/c4",
  "Gal_Viharaya_02.jpg": "c/c6",
  "The_Quadrangle_Vatadage,_Ancient_City_of_Polonnaruwa,_Sri_Lanka_(2).jpg": "0/00",
  "Hike_to_Little_Adam's_Peak_-_Ella_Rock.jpg": "2/28",
  "Ella_travel_the_hill_country_01.jpg": "4/41",
  "Ella_Rock_from_Little_Adam's_Peak_-_panoramio.jpg": "9/99",
  "Sri_Lankan_Elephants_in_Yala_National_Park.jpg": "b/bc",
  "Yala_forest.jpg": "8/89",
  "Blue-tailed_bee-eater_(Merops_philippinus)_Yala.jpg": "8/8c",
  "Udawalawe_Elephant_Transit_Home_2017-10-27_(37).jpg": "6/61",
  "Reflection_of_the_overcast_sky_and_the_trees_on_the_water.jpg": "8/87",
  "Udawalawe_Elephants_Sri_Lanka.jpg": "1/17",
};

const EXTRA: Record<string, Photo[]> = {
  sigiriya: [
    wm("Sigiriya_depuis_Pidurangala_(2).jpg", "Sigiriya rock rising above the forest, seen from Pidurangala", "Ji-Elle", "CC BY-SA 3.0"),
    wm("Frescoes_at_Sigiriya_SriLanka_3.jpg", "The fifth-century frescoes painted on the rock face at Sigiriya", "Prof Ranga Sai", "CC BY-SA 4.0"),
    wm("LionPawStairs_Sigiriya.jpg", "The giant lion paws guarding the final stairway up Sigiriya", "Santhoshj", "CC BY 3.0"),
    wm("Sigiriya_from_Water_Garden.jpg", "Sigiriya rock from the royal water gardens", "VINUKR86", "CC BY-SA 4.0"),
  ],
  minneriya: [
    wm("Herd_of_elephants_lephants_at_Minneriya_National_Park.jpg", "A herd of wild elephants grazing at Minneriya National Park", "GNethma", "CC BY-SA 4.0"),
    wm("Asian_wild_elephants_gather_in_minneriya_national_park.jpg", "Wild Asian elephants gathering in Minneriya National Park", "Asithcosta", "CC BY-SA 4.0"),
  ],
  kandy: [
    wm("Temple_of_the_Tooth,_Sitting_Buddha_statues.-_Kandy.jpg", "Gilded Buddha statues inside the Temple of the Tooth, Kandy", "Pierre André Leclercq", "CC BY-SA 4.0"),
    wm("Kandyan_Dance_Kandy_Sri_Lanka_2.jpg", "Kandyan dancers in traditional costume", "Philip Nalangan", "CC BY-SA 4.0"),
    wm("Botanical_Garden_of_Peradeniya_03.jpg", "Flower beds and palms at the Peradeniya botanical gardens", "Bernard Gagnon", "CC BY-SA 3.0"),
    wm("Kandyan_Dance_Kandy_Sri_Lanka_3.jpg", "A Kandyan dance performance in Kandy", "Philip Nalangan", "CC BY-SA 4.0"),
  ],
  colombo: [
    wm("Seema_Malaka_temple.JPG", "Seema Malaka temple on Beira Lake, Colombo", "AKS.9955", "CC BY-SA 4.0"),
    wm("Twilight_(Galle_Face_Green)_03.jpg", "Twilight over the sea at Galle Face Green, Colombo", "AKS.9955", "CC BY-SA 4.0"),
    wm("Buddha_statue_at_Gangaramaya_Temple,_Colombo.jpg", "Buddha statue at Gangaramaya Temple, Colombo", "TheSriLankaLK", "CC BY-SA 4.0"),
  ],
  galle: [
    wm("Galle_Fort_rampart_(23278705982).jpg", "The ramparts of Galle Fort", "Ankur Panchbudhe", "CC BY 2.0"),
    wm("Lighthouse_Galle,_Sri_Lanka.jpg", "The lighthouse at Galle Fort under a blue sky", "Samal Nadeeshan", "CC BY-SA 4.0"),
    wm("Galle_Fort_2012_12.jpg", "View from the fort wall near the Clock Tower, Galle", "Swadim", "CC BY-SA 4.0"),
    wm("Fishermen_practicing_traditional_stilt_fishing_near_Galle,_southern_Sri_Lanka,_20260207_1420_9464.jpg", "Stilt fishermen at Koggala, near Galle", "Jakub Hałun", "CC BY 4.0"),
  ],
  mirissa: [
    wm("Amazing_Coconut_Tree_Hill.jpg", "Coconut Tree Hill above the Indian Ocean, Mirissa", "Sachin Kaveesha Fernando", "CC BY-SA 4.0"),
    wm("Mirissa,_whale_watching,_blue_whale_(6917912897).jpg", "A blue whale's tail off Mirissa", "Arian Zwegers", "CC BY 2.0"),
    wm("Parrot_Rock_Bridge_in_Mirissa_Sri_Lanka.jpg", "The causeway to Parrot Rock, Mirissa", "Icaptures84", "CC BY-SA 4.0"),
  ],
  "nuwara-eliya": [
    wm("Gregory_Lake_Nuwara_Eliya_01.jpg", "Sunset over Gregory Lake, Nuwara Eliya", "Kalana Jayatilake", "CC BY-SA 4.0"),
    wm("Nuwara_Eliya_Post_Office_(1).jpg", "The red-brick colonial post office in Nuwara Eliya", "Dan arndt", "CC BY-SA 4.0"),
    wm("Nuwara_Eliya_Gregory_Lake.jpg", "Gregory Lake among the hills of Nuwara Eliya", "Chamixth", "CC BY-SA 4.0"),
  ],
  anuradhapura: [
    wm("Jetavanaramaya_Stupa_profile.jpg", "The Jetavanaramaya stupa in Anuradhapura", "Wimukthi Bandara", "CC BY-SA 4.0"),
    wm("Thuparamaya_Stupa.jpg", "Thuparamaya stupa and its stone pillars, Anuradhapura", "Nipuna Gamage", "CC BY-SA 4.0"),
    wm("The_Jetavanarama_stupa.jpg", "The Jetavanaramaya stupa at sunset", "MinugaV", "CC BY-SA 4.0"),
  ],
  polonnaruwa: [
    wm("Gal_Vihara_Polonnaruwa_1.jpg", "The reclining Buddha carved in rock at Gal Vihara, Polonnaruwa", "Philip Nalangan", "CC BY 4.0"),
    wm("Gal_Viharaya_02.jpg", "Seated Buddha at Gal Vihara, Polonnaruwa", "Bernard Gagnon", "CC BY-SA 3.0"),
    wm("The_Quadrangle_Vatadage,_Ancient_City_of_Polonnaruwa,_Sri_Lanka_(2).jpg", "The Vatadage in the Quadrangle, Polonnaruwa", "Nahid Sultan", "CC BY-SA 4.0"),
  ],
  ella: [
    wm("Ella_travel_the_hill_country_01.jpg", "A blue train crossing the green hill country near Ella", "Nisal Senanayaka", "CC BY-SA 4.0"),
    wm("Hike_to_Little_Adam's_Peak_-_Ella_Rock.jpg", "Green hills seen on the hike to Little Adam's Peak", "Ankur Panchbudhe", "CC BY 2.0"),
    wm("Ella_Rock_from_Little_Adam's_Peak_-_panoramio.jpg", "Ella Rock seen from Little Adam's Peak", "Tuderna", "CC BY 3.0"),
  ],
  yala: [
    wm("Sri_Lankan_Elephants_in_Yala_National_Park.jpg", "Elephants at a waterhole in Yala National Park", "C.J.Hatton", "CC BY-SA 4.0"),
    wm("Yala_forest.jpg", "Sunrise over the Yala forest", "Pramod Thilanka", "CC BY-SA 4.0"),
    wm("Blue-tailed_bee-eater_(Merops_philippinus)_Yala.jpg", "A blue-tailed bee-eater in Yala National Park", "Charles J. Sharp", "CC BY-SA 4.0"),
  ],
  udawalawe: [
    wm("Udawalawe_Elephants_Sri_Lanka.jpg", "Elephants in Udawalawe National Park", "Sanduweragoda", "CC BY-SA 4.0"),
    wm("Reflection_of_the_overcast_sky_and_the_trees_on_the_water.jpg", "Trees reflected in the Udawalawe reservoir", "Satheesha J.", "CC BY-SA 4.0"),
    wm("Udawalawe_Elephant_Transit_Home_2017-10-27_(37).jpg", "Young elephants at the Udawalawe Elephant Transit Home", "Z thomas", "CC BY-SA 4.0"),
  ],
};
EXTRA.hikkaduwa = EXTRA.mirissa;

/** Every photo of a destination: the main one first, then the gallery extras. */
export function galleryPhotos(slug: string): Photo[] {
  return [PHOTOS[slug], ...(EXTRA[slug] ?? [])].filter((p): p is Photo => !!p);
}

/** All distinct photos, for the credits list. */
export function allPhotos(): Photo[] {
  const seen = new Set<string>();
  return [...Object.values(PHOTOS), ...Object.values(EXTRA).flat()].filter((p) => (seen.has(p.src) ? false : (seen.add(p.src), true)));
}
