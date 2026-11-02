# Translation guide

Rules for the **Kuralagam Plain Meaning** (English and Tamil, written for this project) and for every machine translation of it (CLAUDE.md §7). Contributors and AI runs follow the same rules.

## What a meaning is

- 1–3 short, plain sentences that say what the couplet says. A reader with school-level language should understand it on first reading.
- Faithful to the Tamil. Grounded in the Tamil text itself; public-domain translations (Pope 1886, Drew & Lazarus, V. V. S. Aiyar 1916) may be consulted as references.
- **Never** copy or paraphrase modern copyrighted commentaries (Mu. Varadarajan, Solomon Pappaiah, M. Karunanidhi, CICT translations) or the `mv`/`sp`/`mk`/`explanation`/`Translation` fields in the tk120404 dataset. Write fresh wording.
- No added commentary, moralising, examples, religion, caste or politics beyond what the couplet itself says. Do not start with "This kural says…" — just say it.
- Keep proper nouns. Gender-neutral where the Tamil is gender-neutral ("a person", "one", "they"). Where the Tamil is gendered (e.g. Inbam's speaker is a woman or a man), keep that.
- Plain text only: no HTML, Markdown, quotation-mark decoration, emojis, line breaks.
- Where scholars disagree, take the neutral traditional reading and stay consistent.

## Fixed renderings (English / Tamil plain meaning)

| Term                         | Tamil          | English                                            | Notes                                          |
| ---------------------------- | -------------- | -------------------------------------------------- | ---------------------------------------------- |
| aram                         | அறம்           | virtue                                             | Book 1 (அறத்துப்பால்): "Virtue"                |
| porul                        | பொருள்         | wealth (or "the means of life" in polity contexts) | Book 2 (பொருட்பால்): "Wealth"                  |
| inbam / kamam                | இன்பம் / காமம் | love                                               | Book 3 (காமத்துப்பால்): "Love"                 |
| Valluvar                     | வள்ளுவர்       | Valluvar                                           | never translated                               |
| ஆதி பகவன் (kural 1)          | ஆதி பகவன்      | the Primal Being                                   | neutral; do not write "God" in kural 1         |
| இறைவன்                       | இறைவன்         | the Lord / the Divine                              | as used in chapter 1                           |
| ஊழ்                          | ஊழ்            | fate                                               |                                                |
| வினை                         | வினை           | deeds (one's actions and their fruit)              |                                                |
| அரசன் / வேந்து / இறை (Porul) | அரசன்          | the king / the ruler                               | keep "king" where the Tamil means a king       |
| அமைச்சு                      | அமைச்சர்       | minister                                           |                                                |
| நட்பு                        | நட்பு          | friendship                                         |                                                |
| தவம்                         | தவம்           | austerity (spiritual discipline)                   |                                                |
| துறவு                        | துறவு          | renunciation                                       |                                                |
| இல்வாழ்க்கை                  | இல்வாழ்க்கை    | household life                                     |                                                |
| சான்றோர்                     | சான்றோர்       | the noble / people of worth                        |                                                |
| கயவர்                        | கயவர்          | the base / mean people                             |                                                |
| தலைவி / தலைவன் (Inbam)       | தலைவி / தலைவன் | the beloved (woman) / the lover (man)              | say who speaks when the couplet makes it clear |

## Tamil plain meaning style

- Modern, simple prose Tamil (உரைநடை), not the poem's vocabulary re-arranged. Explain archaic words in everyday words.
- Use standard Tamil punctuation and full stops. NFC Unicode.

## Machine translations into other languages

- Translate from the Tamil kural **and** the English + Tamil plain meanings. Never from another published translation.
- Use the glossary above, adding per-language columns here as languages are added.
- Spot-check 5% per language by back-translation; log results in docs/SOURCES.md.
