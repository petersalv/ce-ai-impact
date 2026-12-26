# Web fonts

The WOFF2 files in `public/fonts/` are the latin and latin-ext subsets published by Fontsource, version 5.3.2. They are self-hosted copies, so the packages are not a dependency of this project.

| Family | Package | Weights | Licence |
|---|---|---|---|
| Inter | `@fontsource/inter` | 400, 500, 600 | [SIL OFL 1.1](OFL-inter.txt) |
| IBM Plex Mono | `@fontsource/ibm-plex-mono` | 400, 500 | [SIL OFL 1.1](OFL-ibm-plex-mono.txt) |
| Source Serif 4 | `@fontsource/source-serif-4` | 600 | [SIL OFL 1.1](OFL-source-serif-4.txt) |

The latin files have one change: `scripts/add-dagger-glyph.py` copies the † (U+2020) into them from latin-ext. To update a family, download its Fontsource package, replace the files in `public/fonts/` and run that script again.
