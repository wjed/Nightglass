# Nightglass

**[Investigate the Ronin Bridge heist](https://wjed.github.io/Nightglass/)** · [Printable brief](https://wjed.github.io/Nightglass/web/ronin-brief.html) · [Run locally](#launch-and-restart) · [Bangladesh Bank](BANK.md) · [Historical archive](ARCHIVE.md)

The [FBI](https://www.fbi.gov/news/press-releases/fbi-statement-on-attribution-of-malicious-cyber-activity-posed-by-the-democratic-peoples-republic-of-korea) valued the theft at $620 million. A supervisor asks how much was actually returned. Which numbers can go in the brief?

[![Nightglass showing the Ronin case and Sky Mavis incorporation in Singapore](previews/Ronin.png)](https://wjed.github.io/Nightglass/)

## Run the investigation

1. **Heist** opens on Singapore. Choose **Tour** or select any of eight countries. The globe shows organizations, legal ties and investigative roles. A country marker says nothing about a wallet’s location, an attack origin or the physical path of money.
2. **Trace** shows one [reported cross-chain example](https://www.chainalysis.com/blog/axie-infinity-ronin-bridge-dprk-hack-seizure/). In live mode ask “Read the Dutch source in English. Was the nearly $450 million returned to victims?” Open the citation to check the Dutch wording behind the answer. [Prosecutors](https://www.om.nl/actueel/nieuws/2024/03/27/64-maanden-cel-geeist-tegen-mastermind-cryptomixer-tornado-cash) alleged laundering. The figure cannot establish a return.
3. **Audit** starts with eight records. Select **Audit with OpenAI** locally or **Play recorded audit** on the public site. Read the [2023 seizure notice](https://www.okokrim.no/record-cryptocurrency-seizure-in-the-axie-case.6585495-549344.html). Select **Add the new record** and run the audit again. The [June 2024 notice](https://www.okokrim.no/nok-60-million-confiscated-in-the-axie-case.6671030-549344.html) reports transfer of the assets seized the year before. Compare the earlier assessment with the new finding. Count the Norwegian assets once. [See the comparison](previews/RoninAudit.png).
4. **Brief** lets you generate a draft or view the recorded nine-record draft. Check the findings and proposed follow-up before saving HTML or JSON. Withholding the notice clears dependent outputs. A zero count means no pool is documented as returned in the selected material. The worldwide amount remains unknown in either selection.

**Sources** opens the records and links to the [bank case](https://wjed.github.io/Nightglass/#bank) and [explorer](https://wjed.github.io/Nightglass/#explore). **F** toggles full screen.

## What OpenAI does

**Local live mode** sends the submitted question and selected public passages to OpenAI through the signed-in Codex CLI. It uses the sign-in’s plan allowance. [The reader](ronin_ai.py) requests cited findings, a limitation and a proposed records check. Each run starts fresh. The app checks source membership and literal excerpts against normalized text. A matching quote can still be misinterpreted. Review each claim against its original.

**GitHub Pages and the offline launcher** replay [three saved runs](web/ronin-runs.json). There is no model connection or free-form Q&A there. The recordings keep generated text, references, timestamps and CLI-reported model labels. They omit the local receipts and quoted inputs. Model routing is not independently verified. The [count and status rules](web/ronin-report.js) are written into the case, separate from the generated text. No model independently discovers or verifies transactions.

[Document preparation](tools/cache_ronin.py) selects 12 passages across [nine records](web/ronin-sources.json), or 11 across eight with the transfer notice withheld. Seven originals stay in a local cache with retrieval times and SHA-256 receipts. FBI and DOJ blocked unattended retrieval, so the script includes two short manually checked government excerpts. The DOJ description of partner countries is map background beyond the selected excerpt. The model sees only the supplied passages. It cannot review the full filings, search the web or access a live chain.

The [FBI affidavit, p. 24](https://www.justice.gov/opa/press-release/file/1574581/dl#page=24) and [DOJ announcement](https://www.justice.gov/archives/opa/pr/justice-department-investigation-leads-takedown-darknet-cryptocurrency-mixer-processed-over-3) concern a wider mixer investigation. The [operator’s reimbursement figures](https://blog.roninchain.com/p/the-ronin-bridge-is-open-) concern liabilities to users. These sources have different scopes. Dollar figures may reflect different valuations, seizures may overlap, and charges remain allegations. This retrospective exercise uses selected 2022–2024 material. It makes no claim about current recoveries, what investigators knew at the time, agency use or endorsement.

Use public material only. The local server checks origin and a per-launch token, limits concurrency and request frequency, and runs Codex in an ephemeral, read-only session with tools disabled. Do not forward its port. Ronin answers clear on reload. Exported files may contain generated text and short quotes. The bank and archive have separate local storage settings. This prototype has no user authentication or secure case isolation.

## Launch and restart

**Live prerequisites.** Use Python 3.10+, a current Codex CLI signed in with ChatGPT, network access and the prepared cache on the presenting machine. A fresh clone or ZIP excludes the cache. With Requests, PyMuPDF and Beautiful Soup available, run `python tools/cache_ronin.py --fetch` for the seven Ronin originals. For the separate bank case use `python tools/cache_case.py --fetch` for its five documents. Omit `--fetch` to rebuild from local files. Either cache works on its own. Check the list of live cases at startup. An unprepared case uses its recordings. If the extracted wording changes, review it against the original before accepting any new digest. Start with **Start Nightglass Live.cmd** or `python serve.py --live`. No API key is needed. The default live address is [127.0.0.1:8766](http://127.0.0.1:8766/). Keep the console open. Stop with **Ctrl+C** and rerun the same launcher to restart.

**Offline prerequisites.** No Codex, document cache or third-party Python modules required.

For local use, start Python 3 and open a modern WebGL 2 browser with graphics acceleration and gzip DecompressionStream support. All map assets and data are bundled. Only external links need internet access on localhost. No account or key is required for this mode.

On Windows, extract the repository and double-click **Start Nightglass.cmd**. From a terminal, use the following commands.

```sh
git clone https://github.com/wjed/Nightglass.git
cd Nightglass
python serve.py
```

Use `python3` if your system uses that name. Keep the console open. The server binds only to [127.0.0.1](http://127.0.0.1:8765/) and prints an alternate address if port 8765 is occupied. Press **Ctrl+C** in its console to stop, then run the launcher again to restart. **Ctrl+Shift+R** reloads an open tab after changes and clears temporary events.

**Static hosting.** The repository root opens `./web/` and preserves query parameters and the `#bank` and `#explore` shortcuts. For GitHub Pages, the [branch publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) is `main` and `/ (root)`. Other static hosts can serve `web/` directly. No build command is needed. For a presentation, open the site ahead of time so the roughly 27 MB of map assets and data can load. Keep the local launcher or [standalone brief](web/ronin-brief.html) available as a backup. If WebGL is unavailable, the app offers the corresponding printable case brief.

## Historical source and counting

European Repository of Cyber Incidents (EuRepoC). (2024). *Global Dataset of Cyber Incidents V.1.2* (version 1.2.0) [Dataset]. [Zenodo, 3 May 2024](https://zenodo.org/records/11108195). [DOI 10.5281/zenodo.11108195](https://doi.org/10.5281/zenodo.11108195) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Only this snapshot is used. Some references supplied by EuRepoC point to CFR articles. No CFR content or tracker dataset has been imported.

[Import script](tools/archive.py) verifies the three original CSVs against Zenodo checksums, selects fields, deduplicates codes and joins country labels to map points. The [adapted extract](web/data/archive.json) retains source IDs, titles, dates, claim metadata and retrieval receipts.

- 2,889 unique incident IDs. Of these, 2,670 have mapped receivers and 219 remain searchable without country points. The 81 blank starts remain unknown. Source dates can be approximate.
- 11,183 receiver rows yield 3,986 unique incident-country pairs across 163 countries and territories. Three Armenia rows for ID 2 count once. ID 11 counts in the U.S. and UK and once globally. Country totals overlap.
- 3,698 attribution rows yield 3,327 incident-attribution ID pairs. Ten global rows omit some attribution IDs. Their inspectors flag this and use the attribution CSV. Claim dates retain source precision. Attributing countries and alleged actors are never mapped as origins.
- The global CSV supplies separate incident (`sources_url`) and attribution (`sources_attribution`) references. The extract splits on semicolon-space, trims, deduplicates within each field and omits unavailable values. 34 incidents lack both lists. Links are unverified and open only on request. Individual claims cannot be paired to particular links.
- Cross-check against the same publisher’s pinned JSON found matching IDs, titles, descriptions and dates, including 1,622 unavailable ends. The CSV has 4,248 physical lines including the header. Quoted descriptions span multiple lines, including ID 3184 on lines 422–430 (logical row 205). Both formats agree on references after normalizing blanks except **#3431**, where JSON adds a third incident URL. The app keeps the two CSV links and flags the difference. Its cause is unknown. The JSON check provides no independent corroboration of the events.
- Country points are illustrative and checked against generalized Natural Earth polygons. Reporting bias, missing locations and contested claims limit conclusions. No live telemetry, verified physical paths, scans or operational attribution.

## Other sources

- [FBI 2025 IC3 report, p. 24 and Appendix C](https://www.ic3.gov/AnnualReport/Reports/2025_IC3Report.pdf#page=24) · [public information policy](https://www.fbi.gov/privacy-policy) · [extract](web/data/ic3.json).
- [NASA Black Marble 2016](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/), Suomi NPP VIIRS, Miguel Román and Joshua Stevens. Custom lighting and color. [NASA usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/). No agency endorsement.
- [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) public-domain 1:50m de facto boundaries v5.1.1 and relief. The [relief page](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-shaded-relief/) says 3.2.0, the archive says 2.0.0. [Source hashes](web/data/basemap.json) identify the inputs.

## Tests

With the server running, execute these commands from the project folder.

```powershell
node tests/ronin.cjs   # Recorded audits and draft, both exports, 12 viewports
node tests/reader.cjs  # Bangladesh Bank recorded workflow
node tests/dossier.mjs
node tests/dossier.cjs
node tests/pages.cjs
node tests/geometry.mjs
node tests/query.mjs
node tests/brief.mjs
node tests/summary.cjs
node tests/compare.mjs
node tests/comparison.cjs
python tests/receiver-rows.py  # Requires cached V1.2 receiver CSV
node tests/workflow.cjs
node tests/flows.cjs
node tests/map.cjs
node tests/planet.cjs
node tests/briefing.cjs
node tests/archive.cjs
```

For the live server, run `python tests/test_ronin.py` and `python tests/test_case_ai.py` with the respective prepared caches to check document selection, citation rejection, abstention handling, request limits and origin checks. Run `node tests/reader.cjs --fixture` with the live launcher at port 8766 to exercise the UI with intercepted test responses. These checks perform no inference. **Live tests** `node tests/ronin.cjs --live` and `node tests/reader.cjs --live` each submit a real question and brief to OpenAI. These use your plan allowance and the answers can vary.

Browser checks use existing Chrome and Puppeteer Core. Override `CHROME_PATH`, `PUPPETEER_CORE` or `NIGHTGLASS_URL` if needed. Use a bare origin without a trailing slash. The dossier tests exercise both receiver IDs, eight brief combinations, 120 workflow examples, globe selection, evidence withdrawal, switching leads, note visibility, replay, reload and HTML and JSON exports. They check all five stages at 12 viewport sizes in Chrome and reject unexpected external requests.

The Pages test serves only the launcher and app locally under `/Nightglass/`. It checks raw and HTTP-decoded gzip assets, touch emulation, reduced motion, unavailable graphics and a missing archive. It does not contact a hosting provider.

Optional offline checks require the original CSVs and Zenodo metadata in `.cache`. Run `python tests/summary-source.py` to compare counts and drill-down IDs against 14 CSV queries. Run `python tests/compare-source.py "$HOME\Downloads\eurepoc_global_database_1.2.json"` to check the two serializations and app extract. The second check reads a separately supplied JSON file. Neither test fetches data. The app needs neither file set at runtime.

## Rendering and verification

[Simulation](previews/Global.png) · [Regional detail](previews/Asia.png) · [Phone briefing](previews/BriefingPhone.png) · [Performance results](previews/Performance.json)

The WebGL renderer uses a ray–sphere intersection, a raised cloud shell, hillshade, several scales of night-light glow and an atmospheric rim. Oblique case views use the same camera basis for the surface, labels and picking. Relief is visual shading. The underlying sphere has no elevation displacement. Country picking uses an 8,192 × 4,096 lookup derived from the same Natural Earth file as the map. It can differ slightly from drawn boundaries. Small touch screens use a 4,096-pixel texture width cap to reduce graphics memory. The packaged fields require no rebuild. The optional offline generator `python tools/planet_fields.py` uses the cached GeoJSON, NumPy, SciPy and Pillow. [Field hashes](web/data/fields.json) refer to decompressed data.

Run `node tests/performance.cjs` for a local comparison. It substitutes the previous fragment shader in memory, keeping the current camera, overlays and data constant. Each run samples browser animation callbacks for 2.5 seconds per viewport during auto-rotation in headless Chrome. These samples measure browser frame intervals. They do not measure GPU execution time, physical device frame delivery or sustained performance.
