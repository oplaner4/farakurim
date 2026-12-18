import type { NativityAlbum, NativitySeason } from "./types/nativity";
import { UPLOADS_PATH } from "@/lib/shared/uploads";

/*
 * Betlémy (design/DESIGN.md §30): the exhibition seasons, newest first. A season's page takes over on 1. 11. of its
 * year and shows the finished season until the next one starts. 2025 comes from the old site's pages (Výstava,
 * Putování, the 2025 results and their photos, its photos from the year's album). 2026 takes the 2025 texts with the
 * dates moved, which the parish has confirmed; its novelty, exhibitors and videos are new (design §30.2).
 * A season leaves out the contest and the walk (and their blocks) until they are known; without the intentions mass
 * "Místo pro modlitbu" says its date "upřesníme".
 */

/** A photo of the season uploaded to betlemy/<year>/ in two widths: "foto-3" → its 800 and 1600 px files. */
const photo = (year: number, name: string) => ({
  small: `${UPLOADS_PATH}betlemy/${year}/${name}-800.webp`,
  large: `${UPLOADS_PATH}betlemy/${year}/${name}-1600.webp`,
});

const highlights = [
  { title: "Betlémy dětí z MŠ a ZŠ", text: "Vyrobily je děti z mateřských a základních škol z Kuřimi a okolí." },
  { title: "Rodinné betlémy", text: "Zapůjčili je obyvatelé Kuřimi a okolí a známí sběratelé." },
  { title: "Venkovní betlém ZŠ DiviZna", text: "Je součástí betlémského putování městem." },
];

const walk = { stops: 9, note: "předposlední zastávkou je venkovní betlém ZŠ DiviZna" };
const sharedScene = { since: 2024, maxHeight: "nejvýše 20 cm", where: "do kostela v Kuřimi", phone: "725 867 515" };

export const nativitySeasons: NativitySeason[] = [
  // The novelty and the exhibitors come from the parish's texts and photos (their own words lightly edited, as in
  // the design handoff). The videos' titles are shortened from the parish's descriptions; their posters are the reels'
  // cover frames.
  // The walk is not known yet: add it (2025's below) once the parish announces it. The opening days follow the city's
  // A2 poster (2609-00032). The intentions mass is the regular Sunday mass, so it needs no schedule exception.
  {
    year: 2026,
    edition: 7,
    openingDays: [
      { date: "2026-12-19", from: "14:00", to: "17:00", note: "zahájení výstavy" },
      { date: "2026-12-20", from: "10:30", to: "12:00" },
      { date: "2026-12-24", from: "13:00", to: "15:00", note: "v 15:00 vánoční příběh se scholou" },
      { date: "2026-12-25", from: "10:30", to: "12:00" },
      { date: "2026-12-26", from: "14:00", to: "17:00" },
      { date: "2026-12-27", from: "14:00", to: "17:00" },
      { date: "2027-01-01", from: "14:00", to: "17:00" },
      { date: "2027-01-02", from: "14:00", to: "17:00", note: "poslední den" },
    ],
    hoursNote: "Ve čtvrtek 24. 12. v 15:00 následuje v kostele vánoční příběh s doprovodem dětské scholy.",
    schoolVisits: [
      { date: "2026-12-07", schools: { from: "8:15", to: "9:15" }, nurseries: { from: "9:45", to: "11:00" } },
      { date: "2026-12-08", schools: { from: "8:15", to: "9:15" }, nurseries: { from: "9:45", to: "11:00" } },
      { date: "2026-12-09", schools: { from: "8:15", to: "9:15" }, nurseries: { from: "9:45", to: "11:00" } },
      { date: "2026-12-14", schools: { from: "8:15", to: "9:15" }, nurseries: { from: "9:45", to: "11:00" } },
      { date: "2026-12-15", schools: { from: "8:15", to: "9:15" }, nurseries: { from: "9:45", to: "11:00" } },
      { date: "2026-12-16", schools: { from: "8:15", to: "9:15" }, nurseries: { from: "9:45", to: "11:00" } },
      { date: "2026-12-22", schools: { from: "10:30", to: "12:00" } },
    ],
    places: [
      {
        name: "Kostel sv. Maří Magdalény",
        address: "Kuřim",
        notes: [
          "prostor pod kůrem",
          "venku u věže",
          // Only the side-entrance oratory in 2026: the parish closed the one entered through the tower.
          "oratoř v 1. patře – vstup zvenku bočním vchodem",
        ],
        color: "blue",
      },
      {
        name: "Fara",
        address: "Křížkovského 55/5",
        notes: ["sál v přízemí", "vstup branou přes farní dvorek"],
        color: "green",
        accessible: true,
      },
    ],
    // Drawn in the site's design on the church's floor plan (Kostel_pudorysny rez.pdf), without the tower oratory, with
    // the novelty on the parish courtyard by the gate. Its image opens in the lightbox. (A released upload is never
    // replaced, so each version of a plan gets a new file name.)
    planUrl: `${UPLOADS_PATH}betlemy/2026/orientacni-planek-2026.pdf`,
    planImage: `${UPLOADS_PATH}betlemy/2026/orientacni-planek-2026.webp`,
    venue: "kurim-kostel",
    novelty: {
      title: "Malovaný betlém br. Milana Dolečka",
      text: "Největší betlém letošní výstavy pro nás namaloval řeholní bratr a malíř Milan Doleček z Vranova u Brna.",
      where: "Najdete ho na farním dvorku.",
      photo: {
        ...photo(2026, "novinka"),
        alt: "Malovaný betlém se Svatou rodinou, třemi králi, pastýřem a andělem mezi dvěma borovicemi",
      },
      author: {
        name: "br. Milan Doleček",
        place: "z Vranova u Brna",
        bio: "Br. Milan Doleček O.M. (*1976) je řeholní bratr Řádu nejmenších bratří sv. Františka z Pauly. Vystudoval kamenosochařskou tvorbu na UMPRUM v Uherském Hradišti a dva roky pracoval jako reprodukční sochař. Od roku 2005 působí v klášteře paulánů ve Vranově u Brna. V roce 2018 studoval klasickou olejomalbu v Římě u malíře Luciana Regoliho. Od roku 2015 tvoří jako umělec na volné noze: maluje olejem, vyřezává dřevěné sochy, kreslí a dělá grafiku.",
      },
    },
    exhibitorsTotal: "kolem 150 betlémů",
    exhibitors: [
      {
        name: "Bohumil Dušek",
        place: "z Prahy",
        tag: "soustružené figurky",
        teaser:
          "Betlémům se věnuje od 80. let. Staví pohyblivé mechanické betlémy, opravuje staré a je dlouholetým šéfredaktorem časopisu Betlemář.",
        text: [
          "Betlémům se věnuje od 80. let minulého století. Nejprve to byly tradiční vyřezávané jesličkové archy nebo skříňkové betlémy, potom se soustředil hlavně na konstruování betlémů mechanických. Stal se tak jedním z mála pokračovatelů výrobců pohyblivých betlémů v Čechách. Opravuje také poničené betlémy a rekonstruuje staré mechanické betlémy.",
          "Betlémy i sbírá; z jeho sbírky každoročně putují na vánoční výstavy u nás i v zahraničí (Německo, Rakousko, Ukrajina). Od roku 2010 organizoval výtvarnou soutěž pro děti a mládež s betlémskou tematikou. Je jedním ze zakládajících členů Spolku českých betlemářů a dlouholetým šéfredaktorem časopisu Betlemář. Za svou činnost při udržování betlemářské tradice obdržel několik ocenění.",
        ],
        photo: photo(2026, "dusek"),
      },
      {
        name: "Jarmila Svobodová",
        place: "ze Sivic",
        tag: "háčkovaný betlém",
        teaser:
          "Betlémy sbírá od dětství a sama je vystřihuje – dříve se svými dětmi, dnes už s vnoučaty. Doma jich má několik stovek.",
        text: [
          "„V dětství byl u nás doma betlém důležitější než stromeček, s tatínkem jsme ho rádi stavěli. Ve dvanácti letech jsem si vystříhala svůj první, Alšův, pak další…“ říká paní Svobodová.",
          "Zhruba od 500 kusů je přestala počítat. Betlémy si průběžně vyráběla a vystřihovala, dostávala je jako dar nebo si je vozila z dovolených. Postupně je vystřihovala se svými dětmi a nyní už i s vnoučaty.",
        ],
        photo: photo(2026, "svobodova"),
      },
      {
        name: "Jiří Samek",
        place: "z Banína",
        tag: "italský betlém",
        teaser:
          "Sběratel z Banína u Svitav. Betlémy začal shánět a vystavovat před 24 lety, když mu v novém domově chyběly výstavy.",
        text: [
          "„Jmenuji se Jiří Samek a bydlím v Baníně, malé obci asi 11 km od Svitav. Jsem betlémář sběratel. K betlémům jsem se dostal před 24 lety, kdy jsem se do Banína přestěhoval. Chyběly mi tu výstavy, a tak jsem začal v okolí betlémy shánět a vystavovat. Za tu dobu mám už pěknou sbírku.“",
        ],
        photo: photo(2026, "samek"),
      },
      {
        name: "Dana Minksová",
        place: "z Lelekovic",
        tag: "řezba z polystyrenu",
        teaser:
          "Řidička brněnské „šaliny“, malířka a řezbářka. Figurky vyřezává z polystyrenu; její Lelekovický hradní betlém má i kostel se zvonem a světlem.",
        text: [
          "„V roce 2013 jsem onemocněla nemocí, která mi neumožňovala malovat obrazy. Řekla jsem si, že by pomohl další smysl – hmat – a začala jsem tvořit prostorově. Nejdřív vznikl malý betlém z drátků a korálků, jenže jeden z králů potřeboval koně. Bývalý manžel mi poradil, ať si ho vyřežu z bloku stavebního polystyrenu ve sklepě. Kdyby tehdy tušil, co tím způsobí, asi by to nenavrhl.“",
          "„Následovalo období pokusů a omylů. Prvními nástroji byly stavební a modelářský skalpel, akrylové barvy a lepidlo, materiálem darovaný polystyren, který zbyl na stavbách. Mezitím se mi narodil syn a tvořila jsem dál i s ním. Jeho největším přáním byl ‚Bim, bam‘ kostel v Lelekovicích – byla to výzva na několik měsíců, včetně zvonu a světla. K betlému přibylo i dioráma Studnaři na památku mého dědečka a kmotra a kulisa trosek Lelekovického hradu; tak vznikl ‚Lelekovický hradní betlém‘.“",
          "„V roce 2021 mě oslovili farníci z Kuřimi a následovala několikaletá spolupráce při vystavování v kostele sv. Maří Magdaleny. Jako poděkování vznikl model kuřimského kostela. Letos je betlém zase v Kuřimi a v práci budu pokračovat, pomáhá mi už i můj jedenáctiletý syn.“",
        ],
        photo: photo(2026, "minksova"),
      },
      {
        name: "manželé Štefkovi",
        place: "z Blažovic",
        tag: "Svatá rodina v jeskyni",
        teaser:
          "Začali opravou betléma v blažovickém kostele. Dnes tvoří menší betlémy z papírových předloh českých malířů, dřeva a sušených tújí.",
        text: [
          "„Před devíti lety se tatínek Josef staral o betlém v našem kostele, ale pro stáří už ho nedokázal opravovat. Pustili jsme se tedy do oprav s manželem a dílo se celkem zdařilo. To byl podnět a chuť začít vyrábět menší betlémky.“",
          "„Spoustu informací jsme našli na internetu. Papírové betlémy různých českých malířů necháváme přefotit na lepicí fólii, nalepíme je na překližku a s pomocí dřeva, polystyrenu, pěny a sušených tújí tvoříme betlémky. Ta práce nás baví a přináší radost nejen nám, ale i těm, kdo od nás betlémy mají.“",
        ],
        photo: photo(2026, "stefkovi"),
      },
      {
        name: "Tamara a Miroslav Foltýnovi",
        place: "z Brna-Medlánek",
        tag: "orlickoústecký betlém",
        teaser:
          "Paní Tamara betlémy vystřihuje, pan Miroslav je prostorově staví. Mají všech 24 betlémů pana Škopka a v Kuřimi vystavují letos poprvé.",
        text: [
          "„Betlémy nesbíráme dlouho – od mládí se věnuji lodnímu modelářství, ke kterému jsem po svatbě a přestěhování do Brna přitáhl i tchána, později mladšího syna a také manželku. Když tchyně a tchán zestárli a potřebovali trvalou domácí péči, začali jsme se ve volných chvílích věnovat betlémům, převážně papírovým. Manželka od roku 2009 pomáhá v Medlánkách organizovat výstavy, nejen ty vánoční s betlémy.“",
          "„Od rodičů jsem zdědil Wenigovy Pražské jesličky a Český betlém z Nového Města nad Metují od pana Škopka, který otec sestavil v roce 1969. Od sestry a švagra jsme dostali Lidový betlém Vojtěcha Kubašty z roku 1953. Když jsem betlém z Nového Města opravil, začal jsem pátrat po tvorbě pana Škopka – dnes máme všech jeho 24 betlémů, k vystavení jsou zatím čtyři. Podobně to bylo s betlémy Vojtěcha Kubašty (asi dva nám ještě chybí) a paní Moštové, od níž máme téměř všechny kromě soukromých pro její rodinu.“",
          "„Další betlémy vybíráme podle toho, co se nám líbí, některé jsme získali výměnou. Vystřihování je práce manželky, já se věnuji prostorovému osazení – stavím betlémy na širší plochu, aby se postavičky tolik nezakrývaly. Máme i betlémy keramické a figurkové.“",
          "„Vystavujeme v Medlánkách, několik let půjčujeme betlémy na tradiční výstavu v Katolickém domě v Žebětíně a letos poprvé budou i na faře v Kuřimi. Od roku 2019 je po celý vánoční čas vystavujeme také za okny našeho domu na Kytnerově ulici a jednou týdně je obměňujeme. V adventu jezdíme po výstavách betlémů v okolí Brna i po celé republice.“",
        ],
        photo: photo(2026, "foltynovi"),
      },
      {
        name: "Kuřimské ženy z paličkování",
        tag: "paličkované betlémy",
        teaser:
          "Kroužek paličkování pod vedením paní Starostové s námi spolupracuje už třetím rokem. Letos kromě vlastních betlémů vytvořily i jeden velký společný.",
        text: [
          "Ženy z kroužku paličkování pod vedením paní Starostové se pravidelně scházejí v klubu seniorů a každý rok vystavují svá díla v klubu Kotelna v Kuřimi. Na výstavě betlémů jsou s námi už třetím rokem – kromě samostatných paličkovaných betlémů pro nás letos vytvořily i jeden větší společný betlém.",
        ],
        photo: photo(2026, "palickovani"),
      },
    ],
    highlights: [
      {
        title: "Betlémy dětí z MŠ a ZŠ",
        count: "Kolem 30 betlémů",
        text: "vyrobily děti z mateřských a základních škol z Kuřimi a okolí.",
      },
      { title: "Rodinné betlémy", text: "Zapůjčili je obyvatelé Kuřimi a okolí." },
      highlights[2],
    ],
    videos: [
      {
        title: "První pozvánka na výstavu betlémů 2026",
        url: "https://www.instagram.com/reel/DgN60e5uij-/",
        poster: `${UPLOADS_PATH}betlemy/2026/video-1.webp`,
      },
      {
        title: "První betlémy už jsou na faře",
        url: "https://www.instagram.com/reel/DgiwfsPut5k/",
        poster: `${UPLOADS_PATH}betlemy/2026/video-2.webp`,
      },
      {
        title: "Vyfoťte se jako součást betléma",
        url: "https://www.instagram.com/reel/DglUbSFuxPm/",
        poster: `${UPLOADS_PATH}betlemy/2026/video-3.webp`,
      },
      {
        title: "Velký Lelekovický betlém opět na výstavě",
        url: "https://www.instagram.com/reel/Dg_B1lauxq_/",
        poster: `${UPLOADS_PATH}betlemy/2026/video-4.webp`,
      },
      {
        title: "Výstava je nachystána",
        url: "https://www.instagram.com/reel/DhESYP_uhFf/",
        poster: `${UPLOADS_PATH}betlemy/2026/video-5.webp`,
      },
    ],
    // The candidates and their numbers follow the design handoff; the photos are the parish's, by number.
    contest: {
      entrants: "třetí třídy",
      from: "z Kuřimi a Moravských Knínic",
      candidates: [
        { number: 1, className: "3.A", school: "ZŠ Tyršova Kuřim", photo: photo(2026, "soutez-1") },
        {
          number: 2,
          className: "3. třídy – společná práce",
          school: "ZŠ Jungmannova",
          photo: photo(2026, "soutez-2"),
        },
        { number: 3, className: "3.B", school: "ZŠ Tyršova Kuřim", photo: photo(2026, "soutez-3") },
        { number: 4, className: "3. třída", school: "ZŠ a MŠ Moravské Knínice", photo: photo(2026, "soutez-4") },
        { number: 5, className: "3.C", school: "ZŠ Tyršova Kuřim", photo: photo(2026, "soutez-5") },
      ],
    },
    sharedScene: { ...sharedScene, from: "2026-12-06", to: "2026-12-24" },
    intentionsMass: { date: "2027-01-10", time: "9:30" },
    prayerPlace: {
      photo: {
        ...photo(2026, "modlitba"),
        alt: "Místo pro modlitbu: svíčky v písku s nápisem Betlém 2026 a krabička na prosby",
      },
      quote: "Zapálená svíce je symbolem dobra, které přejeme sobě i druhým.",
    },
    // From the 2025 album "Nafocené betlémy z výstavy" (its foto-1), until the parish chooses a 2026 photo.
    photo: {
      ...photo(2026, "vystava"),
      alt: "Betlém s Ježíškem v jesličkách, Pannou Marií, svatým Josefem a anděly pod hvězdou na modrém nebi",
    },
  },
  {
    year: 2025,
    edition: 6,
    openingDays: [
      { date: "2025-12-20", from: "14:00", to: "17:00", note: "zahájení výstavy" },
      { date: "2025-12-21", from: "10:30", to: "12:00", note: "komentovaná prohlídka se Zdeňkem Jílkem" },
      { date: "2025-12-24", from: "13:00", to: "15:00", note: "v 15:00 vánoční příběh se scholou" },
      { date: "2025-12-25", from: "10:30", to: "12:00" },
      { date: "2025-12-27", from: "14:00", to: "17:00" },
      { date: "2025-12-28", from: "14:00", to: "17:00" },
      { date: "2026-01-01", from: "14:00", to: "17:00" },
      { date: "2026-01-04", from: "14:00", to: "17:00", note: "poslední den" },
    ],
    hoursNote: "Ve středu 24. 12. v 15:00 následuje v kostele vánoční příběh s doprovodem kuřimské dětské scholy.",
    places: [
      {
        name: "Kostel sv. Maří Magdalény",
        address: "Kuřim",
        notes: [
          "prostor pod kůrem",
          "venku u věže",
          "dvě oratoře v 1. patře – každá má vlastní vchod zvenku (věží a bočním vchodem)",
        ],
        color: "blue",
      },
      {
        name: "Fara – sbírka Zdeňka Jílka",
        address: "Křížkovského 55/5",
        notes: ["sál v přízemí", "vstup bočním vchodem dřevěnou brankou"],
        color: "green",
        accessible: true,
      },
    ],
    planUrl: `${UPLOADS_PATH}betlemy/orientacni-planek.pdf`,
    venue: "kurim-kostel",
    highlights,
    // The 2025 ballot numbers were not published: the candidates are the podium only, numbered by place.
    contest: {
      entrants: "třetí třídy",
      from: "z Kuřimi, Lelekovic a Moravských Knínic",
      candidates: [
        { number: 1, className: "3.A", school: "ZŠ Tyršova Kuřim", photo: photo(2025, "soutez-1") },
        { number: 2, className: "3.B", school: "ZŠ Lelekovice", photo: photo(2025, "soutez-2") },
        {
          number: 3,
          className: "3.C + 4.C",
          school: "školní družina Jungmannova Kuřim",
          photo: photo(2025, "soutez-3"),
        },
      ],
      summary:
        "Soutěžilo 7 třetích tříd: 4 z Kuřimi, 2 z Lelekovic a 1 z Moravských Knínic. Odevzdáno bylo 574 hlasovacích lístků (15 neplatných). Vítězům gratulujeme a všem třídám děkujeme!",
      results: [
        { number: 1, votes: 119 },
        { number: 2, votes: 95 },
        { number: 3, votes: 90 },
      ],
    },
    sharedScene: { ...sharedScene, from: "2025-12-06", to: "2025-12-24" },
    walk,
    intentionsMass: { date: "2026-01-11", time: "9:30" },
    // From the album "Nafocené betlémy z výstavy" (nativityAlbums, 2025).
    photo: {
      ...photo(2025, "vystava"),
      alt: "Betlém s Pannou Marií, svatým Josefem, pastýři a ovečkami pod vánočním stromkem",
    },
    photos: Array.from({ length: 12 }, (_, i) => photo(2025, `foto-${i + 1}`)),
  },
];

/**
 * The exhibitions' Zonerama albums, newest first: the year pills of "Z minulých ročníků", and the season's own album
 * after its exhibition ("Celé album výstavy").
 */
export const nativityAlbums: NativityAlbum[] = [
  { year: 2025, url: "https://eu.zonerama.com/FarnostKurim/Album/14645111" },
  { year: 2024, url: "https://eu.zonerama.com/FarnostKurim/Album/12670330" },
  { year: 2023, url: "https://eu.zonerama.com/FarnostKurim/Album/10938936" },
  { year: 2022, url: "https://eu.zonerama.com/FarnostKurim/Album/9374540" },
  { year: 2021, url: "https://eu.zonerama.com/FarnostKurim/Album/8061165" },
  { year: 2020, url: "https://eu.zonerama.com/FarnostKurim/Album/6880365" },
];

/** The contest results that stay on the old site (public/.htaccess redirects their old URLs there), newest first. */
export const oldSiteContestResults = [
  { year: 2025, url: "https://stary.farakurim.cz/betlemy/2025" },
  { year: 2024, url: "https://stary.farakurim.cz/betlemy/2024" },
];
