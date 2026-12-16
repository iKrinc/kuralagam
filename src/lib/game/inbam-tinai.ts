import type { TinaiId } from "./rules";

/**
 * The Inbam hall arranged by tiṇai mood (docs/PLAN-v2.md §2). Classical akam poetry ties each
 * landscape to a theme (uripporul, Tolkāppiyam): Kurinji union, Paalai separation, Mullai
 * patient waiting, Neythal pining, Marutham sulking. Each of the 25 Inbam chapters is placed by
 * its theme. This is Kuralagam's own reading (logged in docs/DECISIONS.md), not a received one.
 */
export const INBAM_TINAI: Readonly<Record<number, TinaiId>> = {
  109: "kurinji", // the first sight
  110: "kurinji", // reading the signs of love
  111: "kurinji", // rejoicing in the embrace
  112: "kurinji", // praise of her beauty
  113: "kurinji", // love's excellence
  114: "kurinji", // abandoning reserve
  115: "kurinji", // the rumour
  116: "paalai", // separation unendurable
  117: "neythal", // complainings
  118: "neythal", // eyes consumed with grief
  119: "neythal", // the pallid hue
  120: "neythal", // the solitary anguish
  121: "mullai", // sad memories
  122: "mullai", // visions of the night
  123: "mullai", // lament at eventide
  124: "neythal", // wasting away
  125: "mullai", // soliloquy
  126: "neythal", // reserve overcome
  127: "mullai", // longing for return
  128: "paalai", // the signs of parting
  129: "kurinji", // desire for reunion
  130: "marutham", // expostulation with oneself
  131: "marutham", // pouting
  132: "marutham", // feigned anger
  133: "marutham", // the pleasure of sulking
};

export const inbamTinai = (chapter: number): TinaiId | null => INBAM_TINAI[chapter] ?? null;
