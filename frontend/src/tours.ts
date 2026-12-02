// Published tours shown on the landing grid. Mirrors ceylon-compass-dataset/content/tours (status: published).
// No prices here: the pages' "from" prices are not from the rate workbook and disagree with it, so a price
// only ever comes from a quote in the chat.
// The stale "Winter 2023/24 early bird" page and the draft Northern tour are left out on purpose.
export interface TourTeaser {
  id: string; // tour ID in the content and rate workbook
  blurb: string; // one line from the tour's published page (no prices)
  title: string;
  category: string;
  group: "day" | "round" | "stay" | "special";
  duration: string;
  places: string;
  art?: string; // destination illustration, when the first place is not the best picture
}

export const TOURS: TourTeaser[] = [
  { id: "T01", blurb: "Climb the Sigiriya rock fortress in the morning, then look for wild elephants on a jeep safari in Minneriya.", title: "Sigiriya and Minneriya Day Tour from Kandy", category: "Day tour", group: "day", duration: "1 day", places: "Sigiriya · Minneriya" },
  { id: "T05", blurb: "An early boat out of Mirissa harbour to look for blue whales, sperm whales and spinner dolphins.", title: "Whale and Dolphin Watching Tour in Mirissa", category: "Day tour", group: "day", duration: "1 day", places: "Mirissa" },
  { id: "T06", blurb: 'The morning hill-country train from Kandy through misty tea estates to Nuwara Eliya, "Little England".', title: "Train and Day Tour from Kandy to Nuwara Eliya", category: "Day tour", group: "day", duration: "2 days", places: "Kandy · Nuwara Eliya", art: "nuwara-eliya" },
  { id: "T02", blurb: "Kandy Lake, the Peradeniya gardens and the Temple of the Sacred Tooth Relic, ending with a Kandyan dance show.", title: "Kandy City Tour", category: "City tour", group: "day", duration: "1 day", places: "Kandy" },
  { id: "T03", blurb: "The Fort district, Gangaramaya Temple, Independence Square and Galle Face Green, with time for shopping.", title: "Colombo City Tour", category: "City tour", group: "day", duration: "1 day", places: "Colombo" },
  { id: "T04", blurb: "The ramparts, bastions, churches and cobbled lanes of Galle's 17th-century fort, on foot.", title: "Galle Fort Walking Tour", category: "City tour", group: "day", duration: "Half day", places: "Galle" },
  { id: "T08", blurb: "A bit of everything for first-timers: the Cultural Triangle, wild elephants, the hill-country train and the south coast.", title: "Highlights of Sri Lanka", category: "Round trip", group: "round", duration: "8 days", places: "Sigiriya · Kandy · Galle" },
  { id: "T09", blurb: "The ancient kingdoms in a week: Anuradhapura, Polonnaruwa, Sigiriya, the Dambulla cave temple and Kandy.", title: "Cultural Triangle Sri Lanka Package", category: "Round trip", group: "round", duration: "7 days", places: "Anuradhapura · Sigiriya · Kandy" },
  { id: "T16", blurb: "Five nights through Sigiriya, Polonnaruwa, Dambulla and Kandy, with an elephant safari at Kaudulla.", title: "Cultural Triangle Tour", category: "Round trip", group: "round", duration: "6 days", places: "Sigiriya · Polonnaruwa · Kandy", art: "polonnaruwa" },
  { id: "T12", blurb: "Our grand tour: ancient cities, tea hills, the hill-country train, a leopard safari and the south coast in two weeks.", title: "Treasures of Sri Lanka", category: "Round trip", group: "round", duration: "14 days", places: "Anuradhapura · Ella · Yala · Galle", art: "galle" },
  { id: "T10", blurb: "The island's most photographed places: Sigiriya at sunrise, the Nine Arches Bridge, Coconut Tree Hill and Galle Fort.", title: "Instafamous Sri Lanka", category: "Round trip", group: "round", duration: "11 days", places: "Sigiriya · Ella · Mirissa", art: "ella" },
  { id: "T11", blurb: "Six nights at a beachfront villa resort in Mirissa, with breakfast, dinner and airport transfers.", title: "Sri Lanka Beach Stay – Mirissa", category: "Beach stay", group: "stay", duration: "7 days", places: "Mirissa" },
  { id: "T07", blurb: "A short, unhurried stay in a colonial-era lakeside hotel, with the Temple of the Tooth and a cultural show.", title: "Kandy Heritage Stay", category: "Short stay", group: "stay", duration: "3 days", places: "Kandy" },
  { id: "T13", blurb: "Elephants at Udawalawe, leopards and sloth bears at Yala, with a naturalist who knows where the light is.", title: "Wildlife Photography Tour", category: "Special interest", group: "special", duration: "7 days", places: "Udawalawe · Yala", art: "yala" },
];

export const TOUR_FILTERS = [
  { id: "all", label: "For you" },
  { id: "day", label: "Day tours" },
  { id: "round", label: "Round trips" },
  { id: "stay", label: "Stays" },
  { id: "special", label: "Wildlife" },
] as const;
