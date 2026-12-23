import { design, type Design } from "./theme-controls";
type Look = {
  title: string;
  subtitle: string;
  photo: number;
  accent: string;
  ink: string;
  paper: string;
  panel: string;
  base: string;
  radius: string;
  width: string;
  grid: Record<string, string>;
};
export const looks: Record<string, Look> = {
  classic: {
    title: "بالرین",
    subtitle: "کلاسیک و روزمره",
    photo: 0,
    accent: "#65243b",
    ink: "#262124",
    paper: "#ffffff",
    panel: "#f5ebe4",
    base: "#faf7f6",
    radius: "14",
    width: "classic",
    grid: {},
  },
  atelier: {
    title: "آتلیه",
    subtitle: "کت و پوشاک رسمی",
    photo: 2,
    accent: "#212121",
    ink: "#22201f",
    paper: "#fbfaf7",
    panel: "#f0ede6",
    base: "#262523",
    radius: "4",
    width: "wide",
    grid: {
      banner: "1",
      category: "2",
      density: "2",
      ratio: "2",
      circle: "2",
      side: "1",
      bar: "1",
    },
  },
  petal: {
    title: "شکوفه",
    subtitle: "استایل لطیف و زنانه",
    photo: 1,
    accent: "#903c5a",
    ink: "#462335",
    paper: "#fff8fa",
    panel: "#fff0f4",
    base: "#57233a",
    radius: "24",
    width: "classic",
    grid: { banner: "2", card: "2", caption: "1", circle: "0", density: "0" },
  },
  olive: {
    title: "زیتون",
    subtitle: "لینن و رنگ‌های طبیعی",
    photo: 3,
    accent: "#355647",
    ink: "#243c32",
    paper: "#f6f6ed",
    panel: "#e2e9d9",
    base: "#213e32",
    radius: "14",
    width: "compact",
    grid: {
      banner: "1",
      category: "1",
      card: "1",
      circle: "1",
      caption: "1",
      ratio: "1",
      side: "1",
    },
  },
  denim: {
    title: "دِنیم",
    subtitle: "جین و استایل خیابانی",
    photo: 4,
    accent: "#1d4279",
    ink: "#152d50",
    paper: "#f4f7fc",
    panel: "#e3ecfc",
    base: "#102848",
    radius: "4",
    width: "wide",
    grid: {
      banner: "2",
      hero: "0",
      density: "1",
      circle: "0",
      bar: "1",
      card: "1",
      ratio: "1",
      category: "1",
    },
  },
  saffron: {
    title: "کهربا",
    subtitle: "کیف، کفش و اکسسوری",
    photo: 6,
    accent: "#8c461e",
    ink: "#422919",
    paper: "#fffaf2",
    panel: "#fae7cb",
    base: "#472815",
    radius: "14",
    width: "classic",
    grid: {
      banner: "1",
      category: "2",
      card: "2",
      circle: "1",
      density: "2",
      fit: "1",
      caption: "1",
      ratio: "1",
      mobile: "1",
    },
  },
};
export function factory(id: string, current: Design) {
  const l = looks[id];
  return {
    ...design(""),
    brand: current.brand,
    tagline: current.tagline,
    preset: id,
    color: l.accent,
    radius: l.radius,
    layout: l.width,
    structure: { ...l.grid },
    tones:
      id === "classic"
        ? ({} as Record<string, string>)
        : {
            paper: l.paper,
            ink: l.ink,
            panel: l.panel,
            head: "#ffffff",
            menu: l.paper,
            menuInk: l.ink,
            line: l.panel,
            top: l.base,
            topInk: "#ffffff",
            bottom: l.base,
            bottomInk: "#ffffff",
            tile: "#ffffff",
            tileInk: l.ink,
            bannerInk: l.ink,
            dock: "#ffffff",
            dockInk: l.ink,
          },
  };
}
