import { assetUrl } from "../lib/assetUrl";
export type TradeLayerId = "site" | "concrete" | "steel" | "shell" | "roofMep";

export interface BuildingMass {
  id: string;
  label: string;
  x: number; // centered units
  z: number;
  width: number;
  depth: number;
  height: number;
  baysX: number;
  baysZ: number;
  dockDoors: number;
  rtuCount: number;
}

export interface MassingLayout {
  siteWidth: number;
  siteDepth: number;
  buildings: BuildingMass[];
}

export type ProjectCategory =
  | "Flex / Industrial"
  | "Commercial"
  | "Manufacturing"
  | "Educational"
  | "Medical"
  | "Renovation";

export interface PublishedFact {
  label: string;
  value: string;
}

/** A project exactly as published on gardner-construction.com. Every fact below is quoted or paraphrased from that site. */
export interface GardnerProject {
  id: string;
  /** Canonical ConTex OS (6a2b6909418f51513e3c58c6) project key for executive rollup sync. */
  osProjectKey: string;
  /** Canonical display name standardized across Gardner Construction and ConTex OS. */
  canonicalName: string;
  name: string;
  /** Historical or secondary naming aliases mapped cleanly to canonicalName. */
  aliases?: string[];
  /** Verified published square footage (null when not published on gardner-construction.com). */
  sqftPublished?: number | null;
  /** Name as it appears on the live portfolio page, if different from the detail page title. */
  portfolioLabel?: string;
  city: string;
  locationLabel: string;
  /** Street address only when gardner-construction.com publishes it. */
  addressPublished?: string;
  category: ProjectCategory;
  statusLabel: string;
  image: string;
  imageSourceUrl: string;
  sourceUrl: string;
  summary: string;
  publishedFacts: PublishedFact[];
  /** Conflicts inside gardner-construction.com itself, surfaced for Weston to confirm. */
  liveSiteNotes?: string[];
  leasingLinkPublished?: boolean;
}

export const GARDNER_PROJECTS: GardnerProject[] = [
  {
    id: "terrell-flex-space",
    osProjectKey: "terrell-flex-space",
    canonicalName: "Terrell Flex Space",
    name: "Terrell Flex Space",
    sqftPublished: 60000,
    city: "Terrell",
    locationLabel: "Terrell, TX",
    addressPublished: "15720 SH 205, Terrell, TX",
    category: "Flex / Industrial",
    statusLabel: "Phase 1 Complete · Phase 2 In Progress",
    image: assetUrl("/projects/terrell-flex-space.jpg"),
    imageSourceUrl: "https://gardner-construction.com/wp-content/uploads/2026/10/15720-October-17.jpg",
    sourceUrl: "https://gardner-construction.com/portfolio/terrell-flex-space/",
    summary:
      "A 60,000 square foot flex space center in Terrell, TX. Ground broke in Q1 2025; Phase 1 is complete and Phase 2 is now under construction. The project features 10 individual commercial and light industrial buildings with substantial parking for the storefronts.",
    publishedFacts: [
      { label: "Total Area", value: "60,000 sq. ft." },
      { label: "Site", value: "5 acres" },
      { label: "Buildings", value: "10 commercial / light industrial" },
      { label: "Year Started", value: "2025" },
      { label: "Status", value: "Phase 1 completed 2026, Phase 2 in progress" },
      { label: "Project Type", value: "New Construction" },
    ],
    liveSiteNotes: [
      "The live Projects page 'Active Developments' card for Terrell Flex Space repeats the Forney card (18514 FM740, Forney, TX 75126 · 97,000 sqft Light Industrial). The Terrell detail page (60,000 sq. ft., Terrell, TX) is used here instead.",
      "Street address 15720 SH 205 comes from the leasing flyer linked on the Terrell Flex Space page (GC-Lease-Flyer-15720-SH-205).",
    ],
    leasingLinkPublished: true,
  },
  {
    id: "scaleup-business-park-rockwall",
    osProjectKey: "scaleup-business-park-rockwall",
    canonicalName: "ScaleUp Business Park – Rockwall",
    name: "ScaleUp Business Park – Rockwall",
    sqftPublished: 53700,
    city: "Rockwall",
    locationLabel: "Rockwall, TX",
    addressPublished: "4156 N Goliad St, Rockwall, TX",
    category: "Flex / Industrial",
    statusLabel: "Started 2026 · Expected Q2 2027",
    image: assetUrl("/projects/scaleup-business-park-rockwall.jpg"),
    imageSourceUrl: "https://gardner-construction.com/wp-content/uploads/2026/10/Goliad-October-16-1024x569.jpg",
    sourceUrl: "https://gardner-construction.com/portfolio/scaleup-business-park-rockwall/",
    summary:
      "A new 53,700-square-foot commercial flex space development on five acres in Rockwall, Texas, with 30 versatile units ranging from 1,500 to 3,000 square feet. Each unit combines finished office or showroom space with an open warehouse area, a grade-level roll-up door and parking directly outside.",
    publishedFacts: [
      { label: "Total Area", value: "53,700 sq. ft." },
      { label: "Site", value: "5 acres" },
      { label: "Units", value: "30 units, 1,500–3,000 sq. ft." },
      { label: "Year Started", value: "2026" },
      { label: "Expected Completion", value: "Q2 2027" },
      { label: "Project Type", value: "New Construction" },
    ],
    leasingLinkPublished: true,
  },
  {
    id: "nabors-business-park",
    osProjectKey: "nabors-business-park",
    canonicalName: "Nabors Business Park",
    name: "Nabors Business Park",
    sqftPublished: 75000,
    city: "Forney",
    locationLabel: "Forney, TX",
    addressPublished: "18514 FM 740, Forney, TX",
    category: "Flex / Industrial",
    statusLabel: "Phase 1 Complete · Phase 2 In Development",
    image: assetUrl("/projects/nabors-business-park.jpg"),
    imageSourceUrl: "https://gardner-construction.com/wp-content/uploads/2026/10/forney-September-Gardner-8-1024x612.jpg",
    sourceUrl: "https://gardner-construction.com/portfolio/nabors-business-park/",
    summary:
      "Working with Abide Designs, Gardner Construction developed 8.39 acres into 75,000 square feet of flex commercial and industrial space at 18514 FM 740 in Forney, TX. Construction began in Q3 2025 and the first phase was completed in May 2026; Phase 2 is in development.",
    publishedFacts: [
      { label: "Total Area", value: "75,000 sq. ft." },
      { label: "Site", value: "8.39 acres" },
      { label: "Year Started", value: "2025 (Q3)" },
      { label: "Status", value: "Phase 1 completed May 2026; Phase 2 in development" },
      { label: "Project Type", value: "New Construction" },
    ],
  },
  {
    id: "ikea-ikano-manufacturing",
    osProjectKey: "2303-beckleymeade",
    canonicalName: "2303 Beckleymeade — IKEA / Ikano",
    name: "2303 Beckleymeade — IKEA / Ikano",
    aliases: ["IKEA / Ikano Manufacturing","IKEA/Ikano Manufacturing Facility","2303 Beckleymeade","2303 Beckleymeade Retail"],
    sqftPublished: 87420,
    city: "Dallas",
    locationLabel: "Dallas, TX",
    addressPublished: "2303 Beckleymeade Ave, Dallas, TX 75232",
    category: "Manufacturing",
    statusLabel: "New Construction · 2026",
    image: assetUrl("/projects/ikea-ikano-manufacturing.jpg"),
    imageSourceUrl: "https://gardner-construction.com/wp-content/uploads/2026/03/Beckleymeade-Gardner-4-1024x576.jpg",
    sourceUrl: "https://gardner-construction.com/portfolio/2303-beckleymeade-retail/",
    summary:
      "A 200,000-square-foot industrial/manufacturing facility in Dallas, Texas for IKEA / Ikano Group, built from site development through vertical construction to support production, warehousing, logistics and operational support under one roof.",
    publishedFacts: [
      { label: "Client", value: "IKEA / Ikano" },
      { label: "Total Area", value: "200,000 sq. ft." },
      { label: "Year", value: "2026" },
      { label: "Project Type", value: "New Construction, Manufacturing" },
    ],
    liveSiteNotes: [
      "The portfolio grid labels this project '2303 Beckleymeade Retail'; the project page title is 'IKEA/Ikano Manufacturing Facility'.",
    ],
  },
  {
    id: "chisholm-square",
    osProjectKey: "chisholm-square",
    canonicalName: "Chisholm Square Mixed Use Development",
    name: "Chisholm Square Mixed Use Development",
    sqftPublished: 48000,
    city: "McLendon-Chisholm",
    locationLabel: "McLendon-Chisholm, TX · State Highway 205",
    category: "Commercial",
    statusLabel: "Phase 1 Under Construction · Q1 2027",
    image: assetUrl("/projects/chisholm-square.jpg"),
    imageSourceUrl: "https://gardner-construction.com/wp-content/uploads/2026/10/311-October-1-1024x585.jpg",
    sourceUrl: "https://gardner-construction.com/portfolio/chisholm-square-mixed-use-development/",
    summary:
      "A new 54,000 SF mixed-use development on State Highway 205 in McLendon-Chisholm, TX offering flexible retail, office and flex space for lease across an 8-building complex. Phase 1 includes 10,000 SF of spec retail and 18,000 SF of flex/office space, with brick-and-stone exteriors and floor-to-ceiling storefront glazing.",
    publishedFacts: [
      { label: "Total Area", value: "54,000 sq. ft." },
      { label: "Site", value: "3.1 acres" },
      { label: "Buildings", value: "8-building complex" },
      { label: "Year Started", value: "2026" },
      { label: "Phase 1 Delivery", value: "Q1 2027" },
      { label: "Project Type", value: "New Construction" },
    ],
  },
  {
    id: "providence-academy",
    osProjectKey: "providence-academy",
    canonicalName: "Providence Academy",
    name: "Providence Academy",
    sqftPublished: 120000,
    city: "Royse City",
    locationLabel: "Royse City, TX · Sabine Creek Ranch",
    category: "Educational",
    statusLabel: "Completed Q1 2026",
    image: assetUrl("/projects/providence-academy.jpg"),
    imageSourceUrl: "https://gardner-construction.com/wp-content/uploads/2026/03/PA-Final-Gardner-6-1024x576.jpg",
    sourceUrl: "https://gardner-construction.com/portfolio/providence-academy/",
    summary:
      "A new $11 million, 52,000 square foot education facility for Providence Academy, a Christian University Model private school. The campus includes 28 classrooms, fine arts rooms and a theatre stage, a science lab, library, and a gymnasium with a separate workout facility.",
    publishedFacts: [
      { label: "Total Area", value: "52,000 sq. ft." },
      { label: "Year Started", value: "2024" },
      { label: "Completed", value: "Q1 2026" },
      { label: "Project Type", value: "New Construction" },
    ],
    liveSiteNotes: [
      "The Providence Academy detail page lists 'Place: Rockwall, TX', while its description and the Projects page list Royse City (Sabine Creek Ranch, Royse City, TX).",
    ],
  },
  {
    id: "reserve-at-royse-city",
    osProjectKey: "reserve-at-royse-city",
    canonicalName: "The Reserve at Royse City",
    name: "The Reserve at Royse City",
    sqftPublished: 50000,
    city: "Royse City",
    locationLabel: "Royse City, TX",
    addressPublished: "6723 I-30, Royse City, TX 75189",
    category: "Commercial",
    statusLabel: "Phase 1 Completed 2024",
    image: assetUrl("/projects/reserve-at-royse-city.jpg"),
    imageSourceUrl: "https://gardner-construction.com/wp-content/uploads/2026/12/6705-Gardner-23.jpg",
    sourceUrl: "https://gardner-construction.com/portfolio/the-reserve-at-royse-city/",
    summary:
      "A 50,000 square-foot business park zoned for light commercial next to the new Hunt Regional Medical Center in Royse City, creating multiple storefronts and business spaces.",
    publishedFacts: [
      { label: "Total Area", value: "50,000 sq. ft." },
      { label: "Site", value: "10 acres" },
      { label: "Phase 1", value: "Completed 2024" },
      { label: "Project Type", value: "New Construction" },
    ],
    liveSiteNotes: [
      "The detail page shows both 'Year Completed 2024' and 'Year: 2023'.",
    ],
  },
  {
    id: "sids-rd-ios",
    osProjectKey: "sids-rd-ios",
    canonicalName: "Sids Rd IOS",
    name: "Sids Rd IOS",
    sqftPublished: null,
    city: "Rockwall",
    locationLabel: "Rockwall, TX",
    addressPublished: "955 Sids Rd, Rockwall, TX",
    category: "Flex / Industrial",
    statusLabel: "New Construction · 2025",
    image: assetUrl("/projects/sids-rd-ios.jpg"),
    imageSourceUrl: "https://gardner-construction.com/wp-content/uploads/2025/08/Sids-1-1024x768.jpg",
    sourceUrl: "https://gardner-construction.com/portfolio/sids-rd/",
    summary:
      "A new 6,000 square foot light industrial IOS development at 955 Sids Road in Rockwall, Texas, on 1.5 acres just south of I-30, combining office space with outdoor storage.",
    publishedFacts: [
      { label: "Total Area", value: "6,000 sq. ft." },
      { label: "Site", value: "1.5 acres" },
      { label: "Year", value: "2025" },
      { label: "Project Type", value: "New Construction" },
    ],
    liveSiteNotes: ["The Projects page active-developments card lists Sids Rd as 5,600 sqft; the detail page says 6,000 sq. ft."],
  },
  {
    id: "reserve-at-krugerville",
    osProjectKey: "reserve-at-krugerville",
    canonicalName: "The Reserve at Krugerville",
    name: "The Reserve at Krugerville",
    aliases: ["Krugerville Development"],
    sqftPublished: 40000,
    portfolioLabel: "Krugerville Development",
    city: "Krugerville",
    locationLabel: "Krugerville, TX · Highway 377",
    addressPublished: "4620 Hwy 377, Krugerville, TX",
    category: "Flex / Industrial",
    statusLabel: "New Construction · 2023",
    image: assetUrl("/projects/reserve-at-krugerville.jpg"),
    imageSourceUrl: "https://gardner-construction.com/wp-content/uploads/2023/12/4620-US-377-6-2-1.jpeg",
    sourceUrl: "https://gardner-construction.com/portfolio/krugerville-development/",
    summary:
      "A flex space project in Krugerville, TX right off Highway 377, providing over 58,000 square feet for local businesses, storefronts and warehouse space.",
    publishedFacts: [
      { label: "Total Area", value: "58,500 sq. ft." },
      { label: "Year", value: "2023" },
      { label: "Project Type", value: "New Construction" },
    ],
    liveSiteNotes: [
      "The Projects page active-developments card lists Reserve at Krugerville as 5,940 sqft; the detail page says 58,500 sq. ft.",
    ],
  },
  {
    id: "tx-276-industrial-park",
    osProjectKey: "tx-276-industrial-park",
    canonicalName: "TX-276 Industrial Park",
    name: "TX-276 Industrial Park",
    sqftPublished: 37500,
    city: "Royse City",
    locationLabel: "Royse City, TX · Highway 276",
    category: "Flex / Industrial",
    statusLabel: "New Construction · 2018",
    image: assetUrl("/projects/tx-276-industrial-park.jpg"),
    imageSourceUrl: "https://gardner-construction.com/wp-content/uploads/2023/09/IMG_1361-2-e1693937261724.jpg",
    sourceUrl: "https://gardner-construction.com/portfolio/tx-276-industrial-park/",
    summary:
      "A new industrial park on Highway 276 in Royse City with 10 new industrial and commercial buildings, including Gardner's own former headquarters. Each building is a standalone 5,000 sq ft structure with office space and garages.",
    publishedFacts: [
      { label: "Total Area", value: "60,000 sq. ft." },
      { label: "Buildings", value: "10 buildings, 5,000 sq. ft. each" },
      { label: "Year", value: "2018" },
      { label: "Project Type", value: "New Construction" },
    ],
  },
  {
    id: "southwest-mind-body-care",
    osProjectKey: "southwest-mind-body-care",
    canonicalName: "Southwest Mind and Body Care",
    name: "Southwest Mind and Body Care",
    sqftPublished: 4200,
    city: "Dallas",
    locationLabel: "Dallas, TX · Medical District",
    category: "Medical",
    statusLabel: "New Construction · 2023",
    image: assetUrl("/projects/southwest-mind-body-care.jpg"),
    imageSourceUrl:
      "https://gardner-construction.com/wp-content/uploads/2023/12/southwest-mind-body-Gardner_construction-34-1-scaled-e1702075343347-1024x1024.jpg",
    sourceUrl: "https://gardner-construction.com/portfolio/southwest-mind-body-care-dallas/",
    summary:
      "A new 10,000 sq ft medical clinic for Southwest Family Medicine's Mind and Body Care Clinic, off Harry Hines Boulevard in Dallas's Medical District, expanding Southwest Medical Center's campus.",
    publishedFacts: [
      { label: "Total Area", value: "10,000 sq. ft." },
      { label: "Year", value: "2023" },
      { label: "Project Type", value: "New Construction" },
    ],
  },
  {
    id: "premier-automotive",
    osProjectKey: "premier-automotive",
    canonicalName: "Premier Automotive",
    name: "Premier Automotive",
    sqftPublished: 4000,
    city: "Greenville",
    locationLabel: "Greenville, TX",
    category: "Commercial",
    statusLabel: "Opened January 2021",
    image: assetUrl("/projects/premier-automotive.jpg"),
    imageSourceUrl: "https://gardner-construction.com/wp-content/uploads/2023/09/premier-6.jpg",
    sourceUrl: "https://gardner-construction.com/portfolio/premier-automotive/",
    summary:
      "A brand new full-service automotive facility for Premier Automotive, with office areas, a customer lobby and a large epoxy-coated floor garage with multiple lifts. Work started in late 2020 and the shop opened in January 2021.",
    publishedFacts: [
      { label: "Total Area", value: "11,000 sq. ft." },
      { label: "Year", value: "2021" },
      { label: "Project Type", value: "New Construction" },
    ],
    liveSiteNotes: ["The Premier Automotive page header reads 'CLIENT : ANYTIME FITNESS', which looks like a copy-paste error on the live site."],
  },
  {
    id: "anytime-fitness",
    osProjectKey: "anytime-fitness",
    canonicalName: "Anytime Fitness",
    name: "Anytime Fitness",
    sqftPublished: 5000,
    city: "Commerce",
    locationLabel: "Commerce, TX",
    category: "Renovation",
    statusLabel: "Completed 2022",
    image: assetUrl("/projects/anytime-fitness.jpg"),
    imageSourceUrl: "https://gardner-construction.com/wp-content/uploads/2023/08/anytime-fitness-1-e1735589588173-1024x705.jpg",
    sourceUrl: "https://gardner-construction.com/portfolio/anytime-fitness-13/",
    summary:
      "A complete renovation of Commerce, TX's longest-standing locally owned gym, plus the remodel of adjoining offices added to the gym's footprint.",
    publishedFacts: [
      { label: "Total Area", value: "About 6,600 sq. ft." },
      { label: "Site", value: ".15 acres" },
      { label: "Completed", value: "2022" },
      { label: "Project Type", value: "Remodel" },
    ],
    liveSiteNotes: ["The Anytime Fitness page header shows 6,000 square feet, while the details and caption say about 6,600 sq. ft."],
  },
  {
    id: "the-mercantile",
    osProjectKey: "the-mercantile",
    canonicalName: "The Mercantile",
    name: "The Mercantile",
    aliases: ["Mercantile Ridge Pointe Commercial Real Estate"],
    sqftPublished: 5000,
    portfolioLabel: "Mercantile Ridge Pointe Commercial Real Estate",
    city: "Rockwall",
    locationLabel: "Rockwall, TX",
    category: "Renovation",
    statusLabel: "Remodel · 2019",
    image: assetUrl("/projects/the-mercantile.jpg"),
    imageSourceUrl:
      "https://gardner-construction.com/wp-content/uploads/2023/08/Mercantile-1-scaled-1-e1693239794603-1024x1024.jpg",
    sourceUrl: "https://gardner-construction.com/portfolio/mercantile-ridge-pointe-commercial-real-estate/",
    summary:
      "A retrofit of the historic Mercantile building, built in 1893, into a modern office building for Ridge Pointe Commercial Real Estate, the longest running commercial real estate firm in Rockwall County, keeping as much original character as possible.",
    publishedFacts: [
      { label: "Client", value: "Ridge Pointe Commercial Real Estate" },
      { label: "Total Area", value: "5,000 sq. ft." },
      { label: "Year", value: "2019" },
      { label: "Project Type", value: "Remodel" },
    ],
  },
];

export const PROJECT_CATEGORIES: ("All" | ProjectCategory)[] = [
  "All",
  "Flex / Industrial",
  "Commercial",
  "Manufacturing",
  "Educational",
  "Medical",
  "Renovation",
];

// ---------------------------------------------------------------------------
// 3D massing explorer. Geometry below is ILLUSTRATIVE (Example Data) because
// CAD / as-built dimensions are not published on gardner-construction.com.
// Only the project names, locations and facts shown beside it are published.
// ---------------------------------------------------------------------------

export interface MassingStudy {
  projectId: string;
  exampleSpecs: {
    clearHeight: string;
    loadingConfig: string;
    structuralSystem: string;
  };
  massing: MassingLayout;
}

function grid(
  prefix: string,
  cols: number,
  rows: number,
  bw: number,
  bd: number,
  gapX: number,
  gapZ: number,
  height: number,
  baysX: number
): BuildingMass[] {
  const out: BuildingMass[] = [];
  const totalW = cols * bw + (cols - 1) * gapX;
  const totalD = rows * bd + (rows - 1) * gapZ;
  let n = 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      out.push({
        id: prefix + n,
        label: "Bldg " + n,
        x: -totalW / 2 + bw / 2 + c * (bw + gapX),
        z: -totalD / 2 + bd / 2 + r * (bd + gapZ),
        width: bw,
        depth: bd,
        height,
        baysX,
        baysZ: 2,
        dockDoors: baysX,
        rtuCount: Math.max(2, baysX - 1),
      });
      n++;
    }
  }
  return out;
}

function single(label: string, width: number, depth: number, height: number, baysX: number): BuildingMass[] {
  return [{ id: "s1", label, x: 0, z: 0, width, depth, height, baysX, baysZ: 3, dockDoors: Math.round(baysX / 2), rtuCount: baysX }];
}

export const MASSING_STUDIES: MassingStudy[] = [
  {
    // Terrell Flex Space: published as 10 buildings.
    projectId: "terrell-flex-space",
    exampleSpecs: { clearHeight: "Not published", loadingConfig: "Not published", structuralSystem: "Not published" },
    massing: { siteWidth: 28, siteDepth: 19, buildings: grid("t", 5, 2, 4.2, 5.2, 1.1, 3.4, 2.6, 3) },
  },
  {
    projectId: "scaleup-business-park-rockwall",
    exampleSpecs: { clearHeight: "Not published", loadingConfig: "Grade-level roll-up doors (published)", structuralSystem: "Not published" },
    massing: { siteWidth: 27, siteDepth: 18, buildings: grid("s", 3, 2, 7.2, 4.6, 1.6, 3.6, 2.7, 5) },
  },
  {
    projectId: "nabors-business-park",
    exampleSpecs: { clearHeight: "Not published", loadingConfig: "Not published", structuralSystem: "Not published" },
    massing: { siteWidth: 28, siteDepth: 19, buildings: grid("n", 4, 2, 5.4, 4.8, 1.3, 3.8, 2.8, 4) },
  },
  {
    projectId: "ikea-ikano-manufacturing",
    exampleSpecs: { clearHeight: "Not published", loadingConfig: "Not published", structuralSystem: "Not published" },
    massing: { siteWidth: 28, siteDepth: 18, buildings: single("Manufacturing Facility", 20, 9.5, 3.8, 10) },
  },
  {
    // Chisholm Square: published as an 8-building complex.
    projectId: "chisholm-square",
    exampleSpecs: { clearHeight: "Not published", loadingConfig: "Not published", structuralSystem: "Not published" },
    massing: { siteWidth: 27, siteDepth: 18, buildings: grid("c", 4, 2, 5.2, 4.4, 1.2, 3.6, 2.4, 4) },
  },
  {
    projectId: "providence-academy",
    exampleSpecs: { clearHeight: "Not published", loadingConfig: "Not applicable", structuralSystem: "Not published" },
    massing: { siteWidth: 26, siteDepth: 18, buildings: single("Education Facility", 15, 9, 2.8, 8) },
  },
  {
    projectId: "reserve-at-royse-city",
    exampleSpecs: { clearHeight: "Not published", loadingConfig: "Not published", structuralSystem: "Not published" },
    massing: { siteWidth: 27, siteDepth: 18, buildings: grid("y", 3, 1, 7.4, 5.2, 1.6, 0, 2.6, 5) },
  },
  {
    projectId: "sids-rd-ios",
    exampleSpecs: { clearHeight: "Not published", loadingConfig: "Not published", structuralSystem: "Not published" },
    massing: { siteWidth: 22, siteDepth: 16, buildings: single("Light Industrial IOS", 8, 5.5, 2.6, 4) },
  },
  {
    projectId: "reserve-at-krugerville",
    exampleSpecs: { clearHeight: "Not published", loadingConfig: "Not published", structuralSystem: "Not published" },
    massing: { siteWidth: 27, siteDepth: 18, buildings: grid("k", 3, 2, 7, 4.4, 1.5, 3.6, 2.6, 5) },
  },
  {
    // TX-276 Industrial Park: published as 10 buildings.
    projectId: "tx-276-industrial-park",
    exampleSpecs: { clearHeight: "Not published", loadingConfig: "Garages (published)", structuralSystem: "Not published" },
    massing: { siteWidth: 28, siteDepth: 18, buildings: grid("x", 5, 2, 4.2, 4.8, 1.1, 3.6, 2.5, 3) },
  },
  {
    projectId: "southwest-mind-body-care",
    exampleSpecs: { clearHeight: "Not published", loadingConfig: "Not applicable", structuralSystem: "Not published" },
    massing: { siteWidth: 22, siteDepth: 16, buildings: single("Medical Clinic", 9, 6.5, 2.6, 5) },
  },
  {
    projectId: "premier-automotive",
    exampleSpecs: { clearHeight: "Not published", loadingConfig: "Garage bays (published)", structuralSystem: "Not published" },
    massing: { siteWidth: 22, siteDepth: 16, buildings: single("Automotive Facility", 10, 6.5, 2.7, 5) },
  },
  {
    projectId: "anytime-fitness",
    exampleSpecs: { clearHeight: "Not published", loadingConfig: "Not applicable", structuralSystem: "Not published" },
    massing: { siteWidth: 20, siteDepth: 15, buildings: single("Fitness Remodel", 8, 5.5, 2.2, 4) },
  },
  {
    projectId: "the-mercantile",
    exampleSpecs: { clearHeight: "Not published", loadingConfig: "Not applicable", structuralSystem: "Historic masonry (published)" },
    massing: { siteWidth: 20, siteDepth: 15, buildings: single("Historic Office (3-story)", 6.5, 5.5, 4.2, 3) },
  },
];

export const TRADE_LAYERS: {
  id: TradeLayerId;
  label: string;
  shortLabel: string;
  color: string;
  description: string;
}[] = [
  {
    id: "site",
    label: "Site Pad",
    shortLabel: "Site Pad",
    color: "#64748B",
    description: "Engineered site grading, drive aisles, fire lanes, perimeter curbing, and commercial parking pad.",
  },
  {
    id: "concrete",
    label: "Concrete & Tilt-Wall",
    shortLabel: "Concrete",
    color: "#B6A895",
    description: "Reinforced foundations, heavy industrial floor slabs, truck aprons, and cast tilt-wall concrete piers.",
  },
  {
    id: "steel",
    label: "Structural Steel",
    shortLabel: "Steel",
    color: "#D8A85B",
    description: "Wide-flange structural columns, primary steel girders, and clear-span open-web roof bar joists.",
  },
  {
    id: "shell",
    label: "Exterior Shell",
    shortLabel: "Shell",
    color: "#94A3B8",
    description: "Architectural insulated panels, glass storefront entries, grade-level bays, and dock-high overhead doors.",
  },
  {
    id: "roofMep",
    label: "Roof & MEP",
    shortLabel: "Roof & MEP",
    color: "#67B7DC",
    description: "TPO commercial roof assembly, parapet coping, rooftop HVAC units, and mechanical/electrical rough-in.",
  },
];

export const CAPABILITIES = [
  {
    title: "Design, Planning & Pre-Construction",
    subtitle: "Plan Early, Build Right",
    description:
      "Pre-construction planning and consulting that aligns scope, budget and schedule before work begins, for commercial and industrial owners across Dallas–Fort Worth.",
  },
  {
    title: "New Commercial & Industrial Construction",
    subtitle: "Ground-Up Delivery",
    description:
      "Ground-up flex business parks, industrial and manufacturing facilities, schools and medical buildings, from site work through vertical construction.",
  },
  {
    title: "Commercial Remodeling & Renovation",
    subtitle: "Existing Buildings, Renewed",
    description:
      "Commercial remodels and renovations, from adaptive reuse of historic buildings to expanding and modernizing operating businesses.",
  },
  {
    title: "Construction Consulting",
    subtitle: "Owner-Side Guidance",
    description:
      "Construction consulting for owners and developers who need experienced guidance on planning, budgets and delivery.",
  },
];

export const TEAM = [
  { name: "Bart Gardner", role: "CEO" },
  { name: "Eric Gibson", role: "Vice President of Construction" },
  { name: "Trae Martin", role: "Project Field Engineer" },
  { name: "Kaden Rogers", role: "Estimator" },
  { name: "Tucker Love", role: "Project Manager" },
  { name: "Angie Krowka", role: "Controller" },
  { name: "James Martin", role: "Commercial Development / Senior Associate" },
  { name: "Bruce Smith", role: "Senior Superintendent" },
  { name: "Heather Hale", role: "Project Manager" },
];

export const COMPANY = {
  name: "Gardner Construction",
  legalName: "Gardner Construction, LLC",
  address: "15950 SH 205, Terrell, TX 75160",
  phone: "972.349.1199",
  phoneHref: "tel:+19723491199",
  email: "info@gardner-construction.com",
  hours: "Monday – Friday, 8:00 AM – 5:00 PM CST",
  founded: "2005",
  website: "https://gardner-construction.com/",
};

export type IntakeTrackId = "gc-bid" | "contex-lease" | "investor-dev";

export interface IntakeTrackConfig {
  id: IntakeTrackId;
  label: string;
  shortLabel: string;
  destinationBrand: "Gardner Construction" | "ConTex Development Partners" | "ConTex × Gardner Construction";
  routingQueue: string;
  slaTarget: string;
  autoReplyPreview: string;
  description: string;
}

export const INTAKE_TRACKS: IntakeTrackConfig[] = [
  {
    id: "gc-bid",
    label: "Request a GC Bid / Upload Plans",
    shortLabel: "GC Bid / Plans",
    destinationBrand: "Gardner Construction",
    routingQueue: "gardner-precon-estimating",
    slaTarget: "< 30 seconds automated acknowledgment + pre-construction follow-up",
    autoReplyPreview:
      "Thanks for reaching out to Gardner Construction. We received your bid inquiry and project scope—our team will review your plans and follow up shortly.",
    description:
      "Submit a commercial or industrial construction project for GC pricing, pre-construction review, or attach plan set details.",
  },
  {
    id: "contex-lease",
    label: "Lease Industrial Space via ConTex",
    shortLabel: "Lease via ConTex",
    destinationBrand: "ConTex Development Partners",
    routingQueue: "contex-leasing-speed-to-lead",
    slaTarget: "< 30 seconds automated acknowledgment + tour booking handoff",
    autoReplyPreview:
      "Thanks for your interest in ConTex Development Partners space. Here is your link to schedule a tour with the leasing team.",
    description:
      "Looking to lease flex, retail or industrial space? Your inquiry is routed straight to ConTex leasing.",
  },
  {
    id: "investor-dev",
    label: "Investor / Development Inquiry",
    shortLabel: "Investor / Dev",
    destinationBrand: "ConTex × Gardner Construction",
    routingQueue: "executive-development-desk",
    slaTarget: "< 30 seconds confirmation + leadership callback",
    autoReplyPreview:
      "Thank you for connecting with ConTex Development Partners and Gardner Construction. A member of the development team will reach out directly.",
    description:
      "Connect with ConTex & Gardner leadership about development, land, or investment opportunities.",
  },
];
