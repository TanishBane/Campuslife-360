/**
 * Typed metadata registry for local CampusLife 360 photography in `web/public/images/`.
 * Source licenses and attributions are documented in `web/public/images/ATTRIBUTION.md`.
 */

export type CampusMediaKey =
  | "campusHero"
  | "studyGroup"
  | "mumbaiCafe"
  | "careerWorkspace"
  | "internOffice";

export interface CampusMediaItem {
  key: CampusMediaKey;
  src: string;
  alt: string;
  width: number;
  height: number;
  aspect: string;
  credit: string;
  license: string;
  sourceUrl: string;
  fallbackLabel: string;
}

export const CAMPUS_MEDIA = {
  campusHero: {
    key: "campusHero",
    src: "/images/campus-hero.jpg",
    alt: "Tree-lined walkway leading to a sunlit Mumbai college academic building and green courtyard",
    width: 1280,
    height: 960,
    aspect: "4 / 3",
    credit: "Shishirdasika (Wikimedia Commons)",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Main_building_in_IIT_Bombay.jpg",
    fallbackLabel: "Mumbai Campus Courtyard",
  },
  studyGroup: {
    key: "studyGroup",
    src: "/images/study-group.jpg",
    alt: "College students studying together with notebooks and laptops inside a bright campus library",
    width: 1280,
    height: 853,
    aspect: "3 / 2",
    credit: "Gary Todd (Wikimedia Commons)",
    license: "CC0 1.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Sias_Library_-_Students_Studying_2017.jpg",
    fallbackLabel: "Campus Library Study Session",
  },
  mumbaiCafe: {
    key: "mumbaiCafe",
    src: "/images/mumbai-cafe.jpg",
    alt: "Mumbai cafe serving hot cutting chai alongside glazed bun maska plates for a casual group hangout",
    width: 1280,
    height: 1280,
    aspect: "1 / 1",
    credit: "Oliver5783 (Wikimedia Commons)",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Bun_Maska_paired_with_Hot_Chai(tea).jpg",
    fallbackLabel: "Canteen Chai & Bun Maska",
  },
  careerWorkspace: {
    key: "careerWorkspace",
    src: "/images/career-workspace.jpg",
    alt: "Focused resume and interview preparation workspace with a laptop and open notebook on a clean desk",
    width: 1280,
    height: 854,
    aspect: "3 / 2",
    credit: "Shixart1985 (Wikimedia Commons)",
    license: "CC BY 2.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Business_professional_engages_in_note-taking_during_a_meeting_at_a_modern_office_desk.jpg",
    fallbackLabel: "Career Prep Desk",
  },
  internOffice: {
    key: "internOffice",
    src: "/images/intern-office.jpg",
    alt: "Young developers collaborating across modern workstation desks inside a tech office",
    width: 1280,
    height: 850,
    aspect: "3 / 2",
    credit: "Bertrand SOUBEYRAND (Wikimedia Commons)",
    license: "CC BY 4.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Une_salle_de_coding_de_l%27%C3%A9cole_1337_Khouribga.jpg",
    fallbackLabel: "Tech Internship Workspace",
  },
} as const satisfies Record<CampusMediaKey, CampusMediaItem>;

export function getCampusMedia(key: CampusMediaKey): CampusMediaItem {
  return CAMPUS_MEDIA[key];
}
