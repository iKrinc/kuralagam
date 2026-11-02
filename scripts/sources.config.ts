// Pinned upstream sources for the Tamil base text. Changing a pin changes data/CHECKSUMS.txt
// and therefore needs an entry in docs/DECISIONS.md (CLAUDE.md §3.1).
export const TK120404 = {
  id: "tk120404",
  repo: "https://github.com/tk120404/thirukkural.git",
  sha: "cf3ff6c5a73c23b4092913156830457caab65fd4",
  license: "Apache-2.0 (repository label); commentary/translation fields unverified, not shipped",
} as const;

export const PROJECT_MADURAI = {
  id: "projectmadurai",
  url: "https://www.projectmadurai.org/pm_etexts/utf8/pmuni0001.html",
  license:
    "Free distribution with header intact (Project Madurai etext #1); used for cross-check only",
} as const;

export const WIKISOURCE = {
  id: "wikisource",
  api: "https://ta.wikisource.org/w/api.php",
  root: "திருக்குறள், மூலம்",
  license:
    "CC BY-SA 4.0 (Wikisource transcription of a public-domain text); used for cross-check only",
} as const;

export const USER_AGENT = "KuralagamDataCheck/0.1 (https://kuralagam.app)";
