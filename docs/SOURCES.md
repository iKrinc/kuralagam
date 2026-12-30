# Sources and provenance

Every data source used by Kuralagam, with URL, pin, retrieval date, license and use. Raw downloads live in `data/raw/` (git-ignored, untrusted, parsed as data only) and are re-fetched with `pnpm fetch:sources`.

## Tamil base text (public domain)

| Id             | What                                                                                                      | URL                                                          | Pinned                                                                            | Retrieved  | License                                                                                                                                                                     | Used for                                         |
| -------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| tk120404       | thirukkural.json (Line1/Line2, transliteration), detail.json (structure)                                  | https://github.com/tk120404/thirukkural                      | commit `cf3ff6c5a73c23b4092913156830457caab65fd4`                                 | 2026-11-02 | Apache-2.0 (repo label). Its commentary/translation fields (mv, sp, mk, explanation, Translation, couplet) have no stated source or license and are **not shipped or read** | Primary text witness, structure, transliteration |
| projectmadurai | Project Madurai etext #1, Unicode HTML                                                                    | https://www.projectmadurai.org/pm_etexts/utf8/pmuni0001.html | sha256 `1d1704d1f2e6dd649d40f29253bb6cb1ac8a0e316841601e3b3223feac548f18`         | 2026-11-02 | "You are welcome to freely distribute this file, provided this header page is kept intact"                                                                                  | Cross-check witness only (not redistributed)     |
| wikisource     | Tamil Wikisource "திருக்குறள், மூலம்" (proofread transcription of a 1997 printed edition), 133 chapter pages | https://ta.wikisource.org/wiki/திருக்குறள்,_மூலம்               | page revision ids 1531581–1892622 (per page in data/raw/wikisource/manifest.json) | 2026-11-02 | CC BY-SA 4.0 (transcription); text public domain                                                                                                                            | Cross-check witness and tie-breaker              |

Rejected: `vijayanandrp/Thirukkural-Tamil-Dataset` (commit f04ebce5) — its JSON duplicates tk120404 field for field, so it is not an independent witness.

### How the canonical text was built

See docs/DECISIONS.md ("Cross-check method"). Summary: invalid readings (unassigned code points from old font conversion) are disqualified; a two-level majority vote on letters, then spacing; Wikisource breaks ties; two reviewed overrides. Output: `data/canonical/kurals.ta.json`, checksummed in `data/CHECKSUMS.txt`.

### Cross-check differences

80 of 2,660 lines were not identical in all three sources (full list with every reading: `data/crosscheck.json`). By decision basis: exact 66, letters 5, tie-breaker 6, reviewed 2, single 1 ("exact" = two sources identical; "letters" = two agree on every letter, spacing differs).

Lines decided without a two-source majority:

| Line   | Basis       | Shipped                              | tk120404                             | Project Madurai                      | Wikisource                          | Note                                                                                                                                  |
| ------ | ----------- | ------------------------------------ | ------------------------------------ | ------------------------------------ | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| 50.1   | tie-breaker | வையத்துள் வாழ்வாங்கு வாழ்பவன் வானுறையும்    | வையத்துள் வாழ்வாங்கு வாழ்பவன் வான்உறையும்    | வையத்துள் வாழ்வாங்கு வாழ்பவன் வான்உநற்யும்    | வையத்துள் வாழ்வாங்கு வாழ்பவன் வானுறையும்   |                                                                                                                                       |
| 154.1  | tie-breaker | நிறையுடைமை நீங்காமை வேண்டின் பொறையுடைமை  | நிறையுடைமை நீங்காமை வேண்டின் பொற்யுடைமை   | நிறையுடைமை நீங்காமை வேண்டின் பொநற்யுடைமை  | நிறையுடைமை நீங்காமை வேண்டின் பொறையுடைமை |                                                                                                                                       |
| 254.1  | reviewed    | அருளல்ல தியாதெனிற் கொல்லாமை கோறல்        | அருளல்ல தியாதெனிற் கொல்லாமை கோறல்        | ருளல்லது யாதெனின் கொல்லாமை கோறல்         | அருளல்லது யாதெனில் கொல்லாமை கோறல்       | Wikisource has யாதெனில் (ல்/ன் slip); Project Madurai lost the initial அ in font conversion; tk120404 is the intact traditional reading. |
| 360.1  | tie-breaker | காமம் வெகுளி மயக்கம் இவைமூன்றன்           | காமம் வெகுளி மயக்கம் இவ்மூன்றன்            | காமம் வெகுளி மயக்கம் இநவ்முன்றன்           | காமம் வெகுளி மயக்கம் இவைமூன்றன்          |                                                                                                                                       |
| 599.2  | single      | வெரூஉம் புலிதாக் குறின்                 | ஦வ்ருஉம் புலிதாக் குறின்                 | ஦வ்ருஉம் புலிதாக் குறின்                 | வெரூஉம் புலிதாக் குறின்                |                                                                                                                                       |
| 650.1  | tie-breaker | இணர்ஊழ்த்தும் நாறா மலரனையர் கற்றது         | இணருழ்த்தும் நாறா மலரனையர் கற்றது         | இண்ருழ்த்தும் நாறா மலரனையர் கற்றது         | இணர்ஊழ்த்தும் நாறா மலரனையர் கற்றது        |                                                                                                                                       |
| 812.1  | tie-breaker | உறின்நட்டு அறின்ஒருஉம் ஒப்பிலார் கேண்மை     | உறின்நட்டு அறினொருஉம் ஒப்பிலார் கேண்மை     | உறின்நட்டு அறின்ஙருஉம் ஒப்பிலார் கேண்மை     | உறின்நட்டு அறின்ஒருஉம் ஒப்பிலார் கேண்மை    |                                                                                                                                       |
| 895.1  | reviewed    | யாண்டுச்சென்று யாண்டும் உளராகார் வெந்துப்பின் | யாண்டுச்சென்று யாண்டும் உளராகார் வெந்துப்பின் | யாண்டுச்சென் றியாண்டு முளராகார் வெந்துப்பின் | யாண்டுச்சென்று யாண்டும் உளராகார்          | Wikisource's line 1 omits வெந்துப்பின்; tk120404 and Project Madurai both carry it (Project Madurai with split spacing).                 |
| 1202.1 | tie-breaker | எனைத்தொன்று இனிதேகாண் காமம்தாம் வீழ்வார்     | எனைத்தொனறு இனிதேகாண் காமம்தாம் வீழ்வார்     | எனைத்தொனறு ஏனிதேகாண் காமம்தாம் வீழ்வார்     | எனைத்தொன்று இனிதேகாண் காமம்தாம் வீழ்வார்    |                                                                                                                                       |

## Meanings

| Id                                                                    | Language                                                                                                                | Kind          | Method                                                                                                   | Quality  | License   |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------- | -------------------------------------------------------------------------------------------------------- | -------- | --------- |
| kuralagam-plain-en                                                    | English                                                                                                                 | plain-meaning | ai (Claude), grounded in the Tamil text; classical (Parimelazhagar) interpretation for disputed couplets | standard | CC BY 4.0 |
| kuralagam-plain-ta                                                    | Tamil                                                                                                                   | plain-meaning | ai (Claude), as above                                                                                    | standard | CC BY 4.0 |
| kuralagam-mt-hi / -te / -ml / -kn                                     | Hindi, Telugu, Malayalam, Kannada                                                                                       | translation   | ai (Claude) from the Tamil kural + English and Tamil plain meanings                                      | standard | CC BY 4.0 |
| kuralagam-mt-mr / -gu / -bn / -pa / -or / -as / -ur / -ne / -si / -sa | Marathi, Gujarati, Bengali, Punjabi, Odia, Assamese, Urdu, Nepali, Sinhala, Sanskrit (Tier 2, partial: see PROGRESS.md) | translation   | ai (Claude) from the Tamil kural + English plain meaning                                                 | standard | CC BY 4.0 |

## Translations (human, public domain)

| Id           | Language | Work                                                            | Year | Method | Quality  | License       |
| ------------ | -------- | --------------------------------------------------------------- | ---- | ------ | -------- | ------------- |
| pope-1886-en | English  | G. U. Pope, _The 'Sacred' Kurral of Tiruvalluva-Nayanar_, verse | 1886 | human  | verified | Public domain |

How it was verified (details and the rules in docs/DECISIONS.md, 2026-12-16): the words come from the `couplet` field of tk120404/thirukkural (pinned commit above), which is shipped **only after** a word-by-word check against OCR of three scans of the printed book. Retrieved 2026-12-16; SHA-256 of the OCR files as downloaded:

| Witness                                                | Internet Archive item                                  | OCR file SHA-256                                                   |
| ------------------------------------------------------ | ------------------------------------------------------ | ------------------------------------------------------------------ |
| 1886, University of Toronto copy                       | https://archive.org/details/tiruvalluvanayan00tiruuoft | `234504503553c4c8260298680a06ecb9535e0a5a6d957e166e8683162ee34011` |
| 1886, Digital Library of India copy                    | https://archive.org/details/in.ernet.dli.2015.43871    | `bd6a4000e43e46c9978b91482674b1586f34cf7edb7a4c031801c2f92a62898d` |
| 1980 photographic reprint (Asian Educational Services) | https://archive.org/details/sacredkurralofti00revg     | `cd9ea66fc9ac41fc2b28b476ca206606bafcb662c2bc2bdb1b9342e9bedfc23f` |

Result: 1,330 / 1,330 couplets verified; 74 corrections accepted from the scans and 10 read from them by hand, each with its reason in `data/translations/pope-review.json`; per-kural scores in `data/translations/pope-1886-en.report.json`. Open: kural 1301 ("profferred" in the transcription, "preferred" in OCR) awaits a look at the page image. Pope's prose notes, introduction and lexicon are not shipped.

Not shipped (licence not verified or known restrictive): Mu. Varadarajan, Solomon Pappaiah, M. Karunanidhi commentaries; CICT translations; all commentary/translation fields in tk120404. Pope's 1886 verse ships after verification (below). Drew & Lazarus and V. V. S. Aiyar (1916) are **not yet shipped**: no source has been matched against their printed text yet (CLAUDE.md §6.3).

### Interpretive choices in disputed couplets (plain meanings)

Where readings differ, the plain meaning follows Parimelazhagar. Notable choices: 3, 8 (பிறவாழி as "other oceans" of wealth/pleasure), 20 (ஒழுக்கு = flow of water), 37, 41, 49, 63, 76 (மறம் = wrongdoing), 114, 168, 223, 234, 235 (நத்தம் = gain), 246, 297, 338 (குடம்பை = egg), 350, 364, 372, 378, 425, 456, 506, 508, 519, 530, 543, 548, 550, 570, 579, 602, 606, 610, 639, 680, 703, 716, 725, 766, 773, 808, 813, 829, 846, 849, 870, 876, 883, 928, 940, 989, 1043, 1050, 1060, 1070, 1115, 1137, 1141–1145 (speaker: the man), 1220, 1229, 1270, 1279 (speaker: the friend), 1287. In the Love book the speaker is named only where the couplet makes it clear.

## Spot-check log (plain meanings and translations)

### 2026-11-02 — Kuralagam Plain Meaning, English + Tamil (5% sample, n ≡ 7 mod 20)

Method: for each of the 67 sampled kurals (7, 27, 47, … 1327) the Tamil plain meaning was independently back-translated into English and compared with the English plain meaning and with the Tamil couplet (data/canonical/kurals.ta.json).

| Language | OK  | Minor drift | Wrong |
| -------- | --- | ----------- | ----- |
| English  | 63  | 4           | 0     |
| Tamil    | 65  | 2           | 0     |

| Kural | Language | Issue                                                                                                                                       | Action taken              |
| ----- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| 327   | Tamil    | Awkward phrasing "பிற உயிரின் இனிய உயிரை" (the dear life of another life); meaning intact.                                                   | None (minor)              |
| 447   | English  | "rebuke him": the couplet's ஆள்வாரை is not gendered; the Tamil meaning is masculine in a king/polity context, so acceptable but not neutral. | None (minor)              |
| 507   | Tamil    | "அறியாமைத் துன்பங்களையும்" adds "sufferings" to பேதைமை (folly); English is closer to the couplet.                                               | None (minor)              |
| 1087  | English  | Speaker label "The man says" instead of the glossary rendering "the lover".                                                                 | None (minor; label style) |
| 1107  | English  | Speaker label "The man says" instead of the glossary rendering "the lover".                                                                 | None (minor; label style) |
| 1127  | English  | Speaker label "The woman says" instead of the glossary rendering "the beloved" (1147 uses "The beloved says").                              | None (minor; label style) |

No item was classed as wrong, so no meanings were changed. No copied-sounding commentary phrasing, added moralising or added religion was found in the sample.

### 2026-12-24 — Tier 2 translations (5% samples, n ≡ 7 mod 20, 67 kurals each)

Each sampled translation is read back against the English plain meaning by Claude, the same kind of model that wrote it. It catches lost or changed meaning, not every unnatural phrase; it is not a native-speaker review.

| Language      | OK  | Minor | Wrong | Notes                                                                                                                                                     |
| ------------- | --- | ----- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Marathi (mr)  | 66  | 1     | 0     | 1187: "scooping me up" had become "lifting me in its arms"; corrected                                                                                     |
| Nepali (ne)   | 65  | 2     | 0     | 307: grammar slip; 427: "what is happening" for "what is going to happen"; both corrected                                                                 |
| Bengali (bn)  | 67  | 0     | 0     |                                                                                                                                                           |
| Sanskrit (sa) | 63  | 4     | 0     | 227: "rarely" had a word meaning "hard to obtain"; 767 dropped "real"; 167 and 1007: grammar; all corrected. The millet grain now has one name throughout |
| Gujarati (gu) | 66  | 1     | 0     | 367: "good" had been added to "deeds that never perish"; corrected                                                                                        |
| Punjabi (pa)  | 67  | 0     | 0     |                                                                                                                                                           |
| Assamese (as) | 66  | 1     | 0     | 367: "good" had been added to "deeds that never perish"; corrected                                                                                        |
| Sinhala (si)  | 65  | 2     | 0     | 347, 907: grammar; corrected                                                                                                                              |
| Urdu (ur)     | 67  | 0     | 0     |                                                                                                                                                           |
| Odia (or)     | 66  | 1     | 0     | 1107: "fair" (lovely) had been read as fair-skinned; corrected                                                                                            |

Fixed outside the samples: Odia 610 named "the Lord" where the text names no one, and 888 and 997 used a word for "file" that also means "that"; Urdu 1310 had "lust" for "craving", and 543 an unexplained Tamil word for "sages"; Assamese 375 had an added "because of fate"; Punjabi 901 had "pleasure" for "wealth"; the red-and-black kunri seed (277, 965) had two names in Nepali, Gujarati and Punjabi, and in Hindi 277 the name of a different plant; each language now uses its everyday name in both. Nepali 531–536 used a word that mainly means unconsciousness for "forgetfulness", and 763 had a garbled word for "cobra"; both corrected.

### Tier 3 (world languages), same sample

| Language                      | OK  | Minor | Wrong | Notes                                                                                                                   |
| ----------------------------- | --- | ----- | ----- | ----------------------------------------------------------------------------------------------------------------------- |
| Spanish (es)                  | 67  | 0     | 0     |                                                                                                                         |
| French (fr)                   | 66  | 1     | 0     | 887 (all of ch 89): "hidden" for "within"; corrected                                                                    |
| Arabic (ar)                   | 66  | 1     | 0     | 167: "goddess" added to misfortune; corrected                                                                           |
| Chinese, Simplified (zh-Hans) | 66  | 1     | 0     | 1127: an eyebrow word for "kohl"; corrected                                                                             |
| Portuguese (pt)               | 67  | 0     | 0     | Outside the sample, 254 and 1050 reworded                                                                               |
| Japanese (ja)                 | 67  | 0     | 0     | Outside the sample, 336 and 1191 reworded                                                                               |
| German (de)                   | 67  | 0     | 0     |                                                                                                                         |
| Russian (ru)                  | 66  | 1     | 0     | 1087: "enraged" for "rutting"; corrected                                                                                |
| Korean (ko)                   | 65  | 2     | 0     | 367: "good" had been added to "deeds"; 767 dropped "full weight"; both corrected                                        |
| Indonesian (id)               | 65  | 2     | 0     | 967: "hate" for "despise"; 1087: a rampage had been added; both corrected. Outside the sample, 1034: "rice" for "grain" |

The check is by the same AI model that translated, not by a native reader.

## Human Tamil recitation (audio)

| Field         | Value                                                                                                                                  |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Work          | _The 'Sacred' Kurral_ — Thirukkural, all 133 chapters                                                                                  |
| Reader        | Jothi Tharavant (LibriVox volunteer)                                                                                                   |
| License       | Public Domain Mark 1.0 (LibriVox recordings are dedicated to the public domain)                                                        |
| URL           | https://archive.org/details/tiruvalluva_1807_librivox                                                                                  |
| Files         | `tiruvalluva_NNN_thiruvalluvar_64kb.mp3`, 133 files, retrieved 2026-12-15 into `data/raw/librivox/` (git-ignored)                      |
| Use           | Per-kural clips cut at aligned timings; shipped only after a listener approves each one (`data/audio/ta.review.json`)                  |
| Open question | Each couplet is followed by a ~7 s segment, probably Pope's English verse; clips end before it. To be confirmed by the first listener. |
