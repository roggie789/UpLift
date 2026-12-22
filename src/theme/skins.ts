import { Appearance } from "react-native";
import { S } from "../core/state";
import { keyOf, today } from "../core/dates";
import { rankNow, rankBadges, playerLvl, playerXP } from "../logic/home";
import { wList } from "../logic/gym";

/* ---------- themes (skins), as in the prototype ---------- */
export const SKIN_TIERS: any[] = [[0, "Free", "Yours from day one"], [1, "Essentials", "Calm, clean palettes", 500], [2, "Statement", "Bold character and texture", 1000], [3, "Showpiece", "Glows, gradients and motion", 2000], [9, "Ranks", "Earned in the arena, never bought"]];
export type Skin = { id: string; name: string; desc: string; cat?: string; tier: number; price?: number; rank?: string; level?: number; sw: string[]; tiles?: string[]; cls?: string };
export const SKINS: Skin[] = [
  { id: "neon", name: "Neon", desc: "Electric pink and green glow", cat: "tech", tier: 1, sw: ["#09080F", "#121020", "#FF2EC4", "#F4F1FF"], tiles: ["#39FF14", "#FF2EC4", "#00E5FF", "#FFE600"], cls: "skx-outline" },
  { id: "mars", name: "Mars", desc: "Red dust and a rusty sky", cat: "space", tier: 1, sw: ["#170B07", "#24120C", "#E8643A", "#F7E7DC"], tiles: ["#E8A33A", "#D4492A", "#C9785A", "#F2C14E"] },
  { id: "carbon", name: "Carbon Fibre", desc: "Woven carbon with race red", cat: "premium", tier: 1, sw: ["#111214", "#18191C", "#E5322D", "#ECEEF0"], tiles: ["#29B6F6", "#E5322D", "#B8BEC6", "#F2C14E"], cls: "skx-outline" },
  { id: "chrome", name: "Chrome", desc: "Polished steel and mirror shine", cat: "material", tier: 1, sw: ["#D9DCE1", "#F4F5F7", "#3A4352", "#14171B"], tiles: ["#8FB8DA", "#C3CAD3", "#9BC7B5", "#C9A85A"], cls: "skx-metal" },
  { id: "concrete", name: "Concrete", desc: "Raw slab, safety yellow", cat: "material", tier: 1, sw: ["#CBC9C4", "#E7E5E1", "#3F4347", "#1E1E1D"], tiles: ["#7DA4B8", "#F2B705", "#A3A39C", "#E0782A"] },
  { id: "matrix", name: "Matrix", desc: "Falling green code", cat: "t3", tier: 1, sw: ["#020603", "#07100A", "#00FF41", "#C9FFD6"], tiles: ["#00FF41", "#00C83A", "#7DFFA0", "#B8FF5C"], cls: "skx-outline" },
  { id: "glitch", name: "Glitch", desc: "RGB split and broken signal", cat: "digital", tier: 1, sw: ["#0A0A0D", "#141418", "#FF003C", "#F2F2F5"], tiles: ["#00F0FF", "#FF003C", "#F5F500", "#B26BFF"] },
  { id: "vhs", name: "Retro", desc: "Tracking lines and tape stripes", cat: "tech", tier: 1, sw: ["#120E19", "#1C1626", "#FC5185", "#EFE8F7"], tiles: ["#3FC1C9", "#FC5185", "#F6D55C", "#ED553B"] },
  { id: "y2k", name: "Y2K", desc: "Glossy bubbles and iridescence", cat: "retro", tier: 1, sw: ["#EDEBFF", "#FFFFFF", "#7B61FF", "#1B1440"], tiles: ["#3AD0FF", "#FF5FCF", "#B6F23A", "#FFC23A"] },
  { id: "arcade", name: "Arcade", desc: "Pixels, invaders and high scores", cat: "tech", tier: 1, sw: ["#0A0820", "#141133", "#FFD23F", "#FFFFFF"], tiles: ["#2EE6A6", "#FF4D4D", "#3BA7FF", "#FFD23F"] },
  { id: "midnight", name: "Midnight", desc: "Night city under a crescent moon", cat: "mood", tier: 1, sw: ["#070B17", "#0F1626", "#6E8CFF", "#E6ECF8"], tiles: ["#5CC8FF", "#8A7BFF", "#4FD1C5", "#F2C14E"] },
  { id: "zen", name: "Zen", desc: "Rice paper, sage and stone", cat: "mood", tier: 1, sw: ["#F1EEE6", "#FBFAF6", "#6E8B5E", "#2B2A26"], tiles: ["#7C9A6A", "#B5835A", "#8FA9A3", "#C9A85A"] },
  { id: "focus", name: "Focus", desc: "Plain, quiet, one blue", cat: "mood", tier: 1, sw: ["#F6F6F5", "#FFFFFF", "#2D6CDF", "#111111"], tiles: ["#2D6CDF", "#2B2B2B", "#7A7A7A", "#2D6CDF"] },
  { id: "pgold", name: "Gold", desc: "Black and solid gold", cat: "premium", tier: 1, sw: ["#0B0906", "#16120A", "#E6B437", "#F7EFD8"], tiles: ["#E6B437", "#B8860B", "#F2D27A", "#E6B437"], cls: "skx-metal" },
  { id: "pdiamond", name: "Diamond", desc: "Ice-clear with a prism shine", cat: "premium", tier: 1, sw: ["#EEF6FB", "#FFFFFF", "#2A8FD0", "#0B2233"], tiles: ["#74CFF5", "#B7C6FF", "#9EF0E0", "#F7B7E0"], cls: "skx-metal" },
  { id: "default", name: "Light", desc: "Clean and bright", price: 0, tier: 0, sw: ["#F3F2EF", "#FFFFFF", "#D85A30", "#2C2C2A"] },
  { id: "dark", name: "Dark", desc: "Easy on the eyes at night", price: 0, tier: 0, sw: ["#1A1A19", "#242422", "#E86C3E", "#F1EFEA"] },
  { id: "forest", name: "Forest", cat: "t1", desc: "Moss, bark and sunlight", price: 500, tier: 2, sw: ["#070D0B", "#0F2017", "#A5BF99", "#E4EEDF"], tiles: ["#8DB582", "#347338", "#A5BF99", "#8FB08A"] },
  { id: "ocean", name: "Ocean", cat: "t1", desc: "Deep sea teal and seafoam", price: 1000, tier: 2, sw: ["#05161C", "#0C232B", "#2EC4C4", "#E1F5F6"], tiles: ["#2EC4C4", "#1F78C2", "#4FD6A5", "#7FB3FF"] },
  { id: "ember", name: "Ember", cat: "t2", desc: "Black with a burning glow", price: 500, tier: 3, sw: ["#140A09", "#211110", "#FF5A36", "#F8E9E5"], tiles: ["#FF6B3D", "#E5383B", "#FFA62B", "#FFD166"] },
  { id: "frost", name: "Frost", desc: "Ice blue and crisp white", price: 500, tier: 1, sw: ["#EDF4F9", "#FFFFFF", "#2B8BD0", "#132A3A"], tiles: ["#59B2E3", "#3876C4", "#79D0D8", "#A3AEE6"] },
  { id: "cyberpunk", name: "Cyberpunk", cat: "t3", desc: "Neon cyan and magenta on black", price: 500, tier: 3, sw: ["#08070F", "#12101F", "#FF2A6D", "#F1EEFF"], tiles: ["#00E5FF", "#FF2A6D", "#05FFA1", "#B967FF"] },
  { id: "mono", name: "Monochrome", cat: "t2", desc: "Black, white and greys", price: 1000, tier: 2, sw: ["#F2F2F0", "#FFFFFF", "#111111", "#111111"], tiles: ["#FFFFFF", "#000000", "#5A5A5A", "#808080"] },
  { id: "blackout", name: "Blackout", cat: "t2", desc: "All black, quiet colour", price: 500, tier: 2, sw: ["#000000", "#0B0B0B", "#FFFFFF", "#F4F4F4"], tiles: ["#2F9E6B", "#EE5423", "#4A90D9", "#E8B41C"] },
  { id: "sakura", name: "Sakura", desc: "Blossom pink with falling petals", price: 1000, tier: 2, sw: ["#FBF0F3", "#FFFFFF", "#D9577C", "#3B2029"], tiles: ["#E57E9F", "#C64B72", "#EE9DBA", "#D9668C"] },
  { id: "pastel", name: "Pastel", cat: "t1", desc: "Soft mint, peach, sky and butter", price: 500, tier: 1, sw: ["#F3EAF8", "#FFFFFF", "#CFA9E8", "#2B2540"], tiles: ["#9FE3C6", "#F7B3C6", "#A8E3E0", "#FDDF88"] },
  { id: "espresso", name: "Espresso", desc: "Dark roast, crema and steam", price: 500, tier: 1, sw: ["#15100C", "#211913", "#D9A066", "#F4EBE1"], tiles: ["#9FB46A", "#C8734A", "#D9A066", "#B98A55"] },
  { id: "lavender", name: "Lavender", desc: "Soft lilac, calm and light", price: 500, tier: 1, sw: ["#F3F0FA", "#FFFFFF", "#8A6FD8", "#2A2240"], tiles: ["#5FB09A", "#D07A9A", "#7C9BE0", "#A884E0"] },
  { id: "coastal", name: "Coastal", desc: "Whitewash, sea blue, terracotta", price: 500, tier: 1, sw: ["#F4F7F8", "#FFFFFF", "#1F6FB2", "#10283A"], tiles: ["#2E9C9A", "#D2693F", "#3C86C9", "#E0A93B"] },
  { id: "tactical", name: "Tactical", desc: "Olive drab, khaki, field-ready", price: 1000, tier: 2, sw: ["#14160F", "#1E2117", "#C2B280", "#E8E6D6"], tiles: ["#7D8B4A", "#B5652B", "#6F8C8A", "#A8995E"] },
  { id: "sunset", name: "Sunset", desc: "Golden hour fading to violet", price: 2000, tier: 3, sw: ["#1A0E1F", "#26142C", "#FF7A59", "#FFEDE6"], tiles: ["#FFA43A", "#FF5E62", "#C86DD7", "#F2C14E"] },
  { id: "terminal", name: "Terminal", cat: "digital", desc: "Phosphor green on a black screen", price: 2000, tier: 3, sw: ["#050805", "#0B110B", "#33FF66", "#C8FFC8"], tiles: ["#33FF66", "#FFB000", "#33D6FF", "#E6FF4D"] },
  { id: "aurora", name: "Aurora", desc: "Northern lights over a polar night", price: 2000, tier: 3, sw: ["#050B14", "#0C1622", "#3DF5B0", "#E6F4F1"], tiles: ["#3DF5B0", "#B26BFF", "#3FA9F5", "#F5D76E"] },
  { id: "galaxy", name: "Cosmic", cat: "space", desc: "Deep space, stars and nebula", price: 500, tier: 3, sw: ["#07061A", "#110F2A", "#7C6CFF", "#EEEBFF"], tiles: ["#4FD1C5", "#FF6FB5", "#6CA8FF", "#FFC85A"] },
  { id: "rbronze", name: "Bronze", desc: "Warm forged copper", tier: 9, rank: "Bronze", sw: ["#150E09", "#21170F", "#E7A56B", "#F7EADF"], tiles: ["#D99257", "#9A5B2A", "#E7A56B", "#B9773E"] },
  { id: "rsilver", name: "Silver", desc: "Brushed steel and chrome", tier: 9, rank: "Silver", sw: ["#0E1013", "#171A1F", "#D5DCE3", "#EEF1F4"], tiles: ["#C3CBD4", "#8B97A3", "#E9EEF2", "#A6B1BC"] },
  { id: "rgold", name: "Gold", desc: "Black and molten gold", tier: 9, rank: "Gold", sw: ["#15120A", "#211D11", "#F2C14E", "#F7EFD8"], tiles: ["#F2C14E", "#B8860B", "#FBE08A", "#D9A422"] },
  { id: "rdiamond", name: "Diamond", desc: "Ice-clear and glittering", tier: 9, rank: "Diamond", sw: ["#06131C", "#0C1E2A", "#7FD6FF", "#E6F7FF"], tiles: ["#7FD6FF", "#3C9BD8", "#C8F3FF", "#4DB8E8"] },
  { id: "robsidian", name: "Obsidian", desc: "Volcanic glass, violet sheen", tier: 9, rank: "Obsidian", sw: ["#09080E", "#131119", "#A9A4D6", "#ECEAF5"], tiles: ["#8F8AAE", "#5A5578", "#B9B4DC", "#6E6A86"] },
  { id: "rmaster", name: "Master", desc: "Royal purple with an aura", tier: 9, rank: "Master", sw: ["#0F0820", "#1A1030", "#B57BFF", "#F3EAFF"], tiles: ["#B57BFF", "#7A35E0", "#E2C6FF", "#9A5BF0"] },
];
export const SKIN_CATS: [string, string, number][] = [["t1", "", 250], ["t2", "", 500], ["t3", "", 1000]];
SKINS.forEach((z) => {
  const c = SKIN_CATS.find((c) => c[0] === z.cat);
  if (c) z.price = c[2];
});
export const SHOP_ORDER: Record<string, string[]> = { t1: ["pastel", "forest", "ocean"], t2: ["ember", "blackout", "mono"], t3: ["cyberpunk", "matrix"] };
export const DARK_SKINS = ["dark", "neon", "mars", "carbon", "matrix", "glitch", "vhs", "arcade", "midnight", "pgold", "forest", "ocean", "ember", "cyberpunk", "blackout", "rbronze", "rsilver", "rgold", "rdiamond", "robsidian", "rmaster", "espresso", "tactical", "sunset", "terminal", "aurora", "galaxy"];
/* Old theme ids (pre-19 Oct) carry over to their closest new theme so nothing bought is lost. */
export const SKIN_ALIAS: Record<string, string> = { paper: "frost", arctic: "frost", synthwave: "cyberpunk", gold: "rgold", blue: "coastal", red: "espresso", green: "forest", pink: "lavender" };
export const RANK_TIER_ORDER = ["Bronze", "Silver", "Gold", "Diamond", "Obsidian", "Master"];

let _rkPeak: { key: string; v: number } | null = null;
export function rankPeak() {
  const key = wList().length + "|" + keyOf(today()) + "|" + Object.keys(S.habits).length;
  if (_rkPeak && _rkPeak.key === key) return _rkPeak.v;
  let v = 0;
  try {
    const all = [rankNow(), ...rankBadges(24)];
    all.forEach((r: any) => {
      v = Math.max(v, RANK_TIER_ORDER.indexOf(r.r.tier));
    });
  } catch {}
  _rkPeak = { key, v };
  return v;
}

/* Light and Dark are free from the start. Until you pick one, the app follows your device setting. */
export const deviceDark = () => Appearance.getColorScheme() === "dark";
export const curSkin = () => {
  const k = S.grit.skin;
  return (k && (SKIN_ALIAS[k] || k)) || (deviceDark() ? "dark" : "default");
};
export const skinOwned = (id: string) => {
  if (id === "default" || id === "dark") return true;
  if (!SKINS.some((z) => z.id === id)) return false;
  const own = (S.grit.owned || []).map((k: string) => SKIN_ALIAS[k] || k);
  if (own.includes(id)) return true;
  const sk = SKINS.find((s) => s.id === id);
  if (sk && sk.rank) return rankPeak() >= RANK_TIER_ORDER.indexOf(sk.rank);
  if (sk && sk.level) return playerLvl(playerXP().total).L >= sk.level;
  return false;
};
/* Each theme has its own Light / Dark choice, picked on its shop box. Buying a theme unlocks both. */
export const skFlip = (id: string) => id !== "default" && id !== "dark";
export const skNat = (id: string) => (DARK_SKINS.includes(id) ? "dark" : "light");
export const skMode = (id: string) => {
  const m = (S.grit.bgBy || {})[id];
  return m === "light" || m === "dark" ? m : null;
};
export const skModeNow = (id: string) => skMode(id) || (S.grit.bg === "light" || S.grit.bg === "dark" ? S.grit.bg : skNat(id));

/** What applySkin() decided: the theme to show and whether it's drawn light or dark (and flipped from its natural mode). */
export function activeSkin() {
  let want = S.previewSkin || curSkin();
  if (!S.previewSkin && !skinOwned(want)) want = "default";
  const nat = DARK_SKINS.includes(want) ? "dark" : "light",
    pref = S.previewSkin && S.pvBg ? S.pvBg : skMode(want) || S.grit.bg,
    free = want === "default" || want === "dark",
    mode: "light" | "dark" = !free && (pref === "light" || pref === "dark") ? pref : nat;
  return { id: want, mode, flip: !free && mode !== nat, free };
}
