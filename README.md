# Nightglass

**[Open the Bangladesh Bank investigation](https://wjed.github.io/Nightglass/)** · [Print-ready brief](https://wjed.github.io/Nightglass/previews/Bangladesh.html) · [Structured example](previews/Bangladesh.json) · [Run locally](#launch-and-restart)

Prosecutors alleged a $951 million attempted theft. A supervisor needs a loss figure. What can an analyst support with the records in front of them? [Federal indictment, Act 6](https://www.justice.gov/d9/press-releases/attachments/2021/02/17/dprk_hacking_-_indictment_0_0.pdf#page=17).

[![Nightglass showing the Bangladesh Bank investigation on a color Earth](previews/Nightglass.png)](https://wjed.github.io/Nightglass/)

Nightglass is an independent prototype for investigating a historical case from a 3D globe. Ask a question, inspect the supporting text, move to the institution involved and prepare a cited supervisor brief.

| Experience | How to open it | What happens |
|---|---|---|
| **Live on your machine** | [Start Nightglass Live.cmd](<Start Nightglass Live.cmd>) or `python serve.py --live` after [setup](#launch-and-restart) | Your submitted question and selected passages go to OpenAI through the signed-in Codex CLI. You can generate a new brief. |
| **[Public demo](https://wjed.github.io/Nightglass/)** | GitHub Pages or [Start Nightglass.cmd](<Start Nightglass.cmd>) | Offline workflow with two labeled, previously generated examples. Visitors have no access to the presenter's account. |

## Try the live investigation

1. Use **Tour** to visit the United States, Philippines, Sri Lanka and Bangladesh, or select a country. The globe shows the account owner, custodian and destinations at country level. It makes no claim about attacker location or physical routes.
2. In **Review**, select **Check the FBI affidavit**. Ask “What happened to the $20 million sent to Sri Lanka?” A live finding has a citation, supporting quote and, where relevant, a country button. Choose the citation to see the full selected paragraph with the extract highlighted, its retrieval time and a link to the original.
3. Select **Brief this question** and **Generate brief**. Alternatively, choose a lead and generate a draft from **Brief**. **Save AI brief** exports the generated assessment with reviewed case figures for comparison. **JSON** includes the source hashes, passage IDs and generated findings. Review before relying on either.
4. Exclude the affidavit or change leads. The previous draft is invalidated. Try “What was the final net loss after all recoveries?” The selected material cannot establish a final number.

On the public site, use **Brief → Replay** for a fresh start, then **View recorded answer** in Intake. Include the affidavit in Review, leave **Reconstruct the delay** selected and choose **Brief → View recorded AI brief**. The two [recordings](web/recordings.js) match specific evidence selections. They retain the generated text, source locators and timestamps. Local receipts and verbatim extracts are omitted. [Recorded brief](https://wjed.github.io/Nightglass/previews/AI.html) · [Live intake](previews/Live.png) · [Recorded answer](previews/Recorded.png)

## What the model reads

[Preparation](tools/cache_case.py) extracts ten passages from five public documents. It normalizes whitespace and pins the extracted text by SHA-256. The [local reader](case_ai.py) supplies the applicable passages to [Codex in non-interactive mode](https://developers.openai.com/codex/noninteractive/) for each request. This is a bounded selection of original text. The model does not browse the internet or search every page of the filings.

| Passages | Scope |
|---|---|
| F1–F2 and J1–J2 | Two paragraphs each from the 2016 Fed statement and 2019 joint statement |
| I6 | Federal indictment, PDF p. 17, Act 6 |
| A144–A146 | FBI affidavit, PDF pp. 60–61, only with the affidavit included |
| C1–C2 | Two paragraphs from the civil opinion about the timing of the holds, only for the timing lead |

The DOJ press release is background only. Its automated retrieval returned a verification page. The model receives no release text, archive rows, analyst notes or previous chat. **Brief this question** reuses the question as an editable focus. Each submission uses your Codex allowance. The model label, when available, comes from the CLI. This app does not independently verify provider routing.

Live requests run one at a time from a loopback-only server with a per-launch token, same-origin checks, rate limit and timeout. The CLI runs in a temporary directory with a read-only sandbox, ephemeral sessions, web search disabled and tools such as shell, apps and browser disabled. The app checks each finding's source and short quote against the selected text. That cannot establish that an interpretation is correct. Generated claims, limitations and suggested follow-ups need human review. No request goes to a bank or agency.

Use only public questions. The local launcher sends the text you submit to OpenAI. It does not store a question history. Browser memory holds outputs until cleared or reloaded. Exports may contain generated text reflecting the question. Keep the server local, never forward its port, and stop it after the demonstration.

## Walk through the case

1. **Intake.** Select the country marker to inspect the filing. **Sources** opens six public documents and their limitations. The globe locates institutions at country level. It shows no attacker locations or transmission paths.
2. **[Payments](previews/Evidence.png).** Select each figure. The New York Fed held the account. The indictment describes roughly $81M in transfers to the Philippines and $20M to Sri Lanka. Adding the attempted amount to these transfers would double count.
3. **[Review](previews/Review.png).** Pause on [Indictment only](previews/Link.png). The loss is unknown. Select **Check the FBI affidavit**. The agent describes a $20M payment stopped before the beneficiary received it and an initial loss of about $81M. Remove the affidavit and the estimate disappears from the brief. The final balance after recoveries remains unknown in these records. [Affidavit, ¶144](https://www.justice.gov/opa/press-release/file/1092091/dl#page=60) · [Joint recovery statement](https://www.newyorkfed.org/newsevents/statements/2019/0201-2019).
4. **[Leads](previews/Leads.png).** Choose between checking the timing of account holds and reconciling recoveries. The timing issue comes from a civil allegation recounted in a [New York appellate opinion](https://www.nycourts.gov/reporter/3dseries/2024/2024_01112.htm). It remains unresolved here. The proposed follow-up changes with your choice.
5. **[Brief](previews/Judgment.png).** Inspect the judgment and citations. **Save brief** exports printable HTML. **JSON** preserves the source selection, query, receiver IDs, calculations, uncertainty and lead. **Replay** returns to intake with the affidavit excluded. It keeps your local note and disables its inclusion in the brief.

Use **F** for full screen. Left and right arrows move through the case, or rotate Earth when the globe has focus. **Esc** closes an open panel or returns to intake. [Laptop](previews/BriefSlide.png) · [Phone](previews/Phone.png) · [Mobile review](previews/PhoneReview.png) · [Export preview](previews/Report.png)

## Possible API architecture

The live implementation uses Codex with a structured response schema. The table describes a possible future API implementation. On the offline site expand **How this would work** at any stage to see the proposed instruction, example fields and analyst check. Change the payment, evidence or lead to change the example. [Local implementation](web/workflow.js).

| Stage | Proposed integration | Human or application check |
|---|---|---|
| Intake | [File search](https://developers.openai.com/api/docs/guides/tools-file-search/) retrieves the relevant filing. | Confirm the account owner and page. |
| Payments | [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs/) separates amounts by status. | Check each amount against the filing. Code sums transferred amounts only. |
| Review | [GPT-6.3 Astra](https://openai.com/index/introducing-gpt-6-3-astra/) challenges a proposed loss figure against the available passages. | Require a source for each conclusion. Remove any estimate that loses its support. |
| Leads | [Function calling](https://developers.openai.com/api/docs/guides/function-calling/) prepares a draft records request. | A human decides whether to pursue it. No sending function is available. |
| Brief | The [Responses API](https://developers.openai.com/api/docs/guides/text/) drafts from reviewed findings. | Review the citations and unknowns before releasing anything. |

A pilot could measure citation accuracy, payment status errors, unsupported conclusions after evidence removal and time to a reviewed brief against a manual baseline. This demo makes no claim about operational performance, agency approval or product availability in a particular environment.

**Public demonstration material only.** The evidence selection, lead and note persist unencrypted in browser storage on this origin. Other pages on the same origin can access it. Notes are excluded from exports unless you opt in under **Leads**. Reload resets that permission. There is no authentication, audit trail or case isolation.

## Reading the evidence

The [New York Fed statement](https://www.newyorkfed.org/newsevents/statements/2016/0311-2016) distinguishes message authentication from a compromise of its systems. The [DOJ announcement](https://www.justice.gov/archives/opa/pr/three-north-korean-military-hackers-indicted-wide-ranging-scheme-commit-cyberattacks-and) describes FBI participation and the broader prosecution. The filings are related and cannot be counted as independent confirmations. Charges are allegations. Defendants are presumed innocent unless proven guilty.

This is a retrospective selection through February 2024, with a May 2024 incident archive. The documents were published at different times. [Editorial summaries and locators](web/case-file.js) were checked on 27 December 2026 UTC. The link to EuRepoC #842 is an editorial match by organization, date and context. Its two Bangladesh receiver rows represent one incident. This reconstruction makes no claim about what investigators knew in 2016.

The [archive guide](ARCHIVE.md) covers the wider historical dataset, query comparisons, local case workspace, fictional exercise and separate IC3 complaint view. None supplies evidence for the bank brief except the selected #842 archive fields.

## Launch and restart

**Live prerequisites.** Use Python 3.10+, a current Codex CLI signed in with ChatGPT, network access and the prepared cache on the presenting machine. A fresh clone or ZIP excludes the cache. With Requests, PyMuPDF and Beautiful Soup available, run `python tools/cache_case.py --fetch` once to fetch the five public documents. Running the same script without `--fetch` rebuilds from cached originals. If the extracted wording changes, review it against the original before accepting any new digest. No key is needed. The default live address is [127.0.0.1:8766](http://127.0.0.1:8766/). Keep the console open. Stop with **Ctrl+C** and rerun the same launcher to restart.

**Offline prerequisites.** No Codex, document cache or third-party Python modules required.

For local use, start Python 3 and open a modern WebGL 2 browser with graphics acceleration and gzip DecompressionStream support. All map assets and data are bundled. Only external links need internet access on localhost. No account or key is required for this mode.

On Windows, extract the repository and double-click **Start Nightglass.cmd**. From a terminal, use the following commands.

```sh
git clone https://github.com/wjed/Nightglass.git
cd Nightglass
python serve.py
```

Use `python3` if your system uses that name. Keep the console open. The server binds only to [127.0.0.1](http://127.0.0.1:8765/) and prints an alternate address if port 8765 is occupied. Press **Ctrl+C** in its console to stop, then run the launcher again to restart. **Ctrl+Shift+R** reloads an open tab after changes and clears temporary events.

**Static hosting.** The repository root opens `./web/` and preserves query parameters and the `#explore` shortcut. For GitHub Pages, the [branch publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) is `main` and `/ (root)`. Other static hosts can serve `web/` directly. No build command is needed. For a presentation, open the site ahead of time so the roughly 27 MB of map assets and data can load. Keep the local launcher or [standalone brief](previews/Bangladesh.html) available as a backup. If WebGL is unavailable, the app offers a sample brief with the affidavit included and no saved notes.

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
node tests/reader.cjs  # Recorded workflow on offline server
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

For the live server, run `python tests/test_case_ai.py` with the prepared cache to check document selection, citation rejection, abstention handling, request limits and origin checks. Run `node tests/reader.cjs --fixture` with the live launcher at port 8766 to exercise the UI with intercepted test responses. Neither performs inference. **Only** `node tests/reader.cjs --live` submits a real question and brief to OpenAI. It uses your plan allowance and the answers can vary.

Browser checks use existing Chrome and Puppeteer Core. Override `CHROME_PATH`, `PUPPETEER_CORE` or `NIGHTGLASS_URL` if needed. Use a bare origin without a trailing slash. The dossier tests exercise both receiver IDs, eight brief combinations, 120 workflow examples, globe selection, evidence withdrawal, switching leads, note visibility, replay, reload and HTML and JSON exports. They check all five stages at 12 viewport sizes in Chrome and reject unexpected external requests.

The Pages test serves only the launcher and app locally under `/Nightglass/`. It checks raw and HTTP-decoded gzip assets, touch emulation, reduced motion, unavailable graphics and a missing archive. It does not contact a hosting provider.

Optional offline checks require the original CSVs and Zenodo metadata in `.cache`. Run `python tests/summary-source.py` to compare counts and drill-down IDs against 14 CSV queries. Run `python tests/compare-source.py "$HOME\Downloads\eurepoc_global_database_1.2.json"` to check the two serializations and app extract. The second check reads a separately supplied JSON file. Neither test fetches data. The app needs neither file set at runtime.

## Rendering and verification

[Simulation](previews/Global.png) · [Regional detail](previews/Asia.png) · [Phone briefing](previews/BriefingPhone.png) · [Performance results](previews/Performance.json)

The WebGL renderer uses a ray–sphere intersection, a raised cloud shell, hillshade, several scales of night-light glow and an atmospheric rim. Oblique case views use the same camera basis for the surface, labels and picking. Relief is visual shading. The underlying sphere has no elevation displacement. Country picking uses an 8,192 × 4,096 lookup derived from the same Natural Earth file as the map. It can differ slightly from drawn boundaries. Small touch screens use a 4,096-pixel texture width cap to reduce graphics memory. The packaged fields require no rebuild. The optional offline generator `python tools/planet_fields.py` uses the cached GeoJSON, NumPy, SciPy and Pillow. [Field hashes](web/data/fields.json) refer to decompressed data.

Run `node tests/performance.cjs` for a local comparison. It substitutes the previous fragment shader in memory, keeping the current camera, overlays and data constant. Each run samples browser animation callbacks for 2.5 seconds per viewport during auto-rotation in headless Chrome. These samples measure browser frame intervals. They do not measure GPU execution time, physical device frame delivery or sustained performance.
