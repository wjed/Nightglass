# Nightglass

**A 3D workspace for investigating publicly reported cyber incidents.** Start on the globe, trace a claim to its source and present a brief that preserves the evidence behind it.

![Nightglass globe showing three selected receivers in the Lazarus case study](previews/Nightglass.png)

[Evidence review](previews/Evidence.png) · [Test the link](previews/Link.png) · [AI handoff](previews/Handoff.png) · [Presentation](previews/Judgment.png) · [Phone](previews/Phone.png) · [Sample brief](previews/Report.png) · [HTML](previews/Lazarus.html) · [JSON](previews/Lazarus.json)

**What connects Sony Pictures, Bangladesh Bank and WannaCry?** Start with the public impact reports. Then bring in the federal indictment and watch the assessment change. Every exhibit links to the corresponding allegation and a historical archive record.

Nightglass runs locally. The guided file and the 2,889-record archive use public historical material. The simulation and FBI IC3 complaint totals have separate views. There is no live feed or agency affiliation.

## Launch and restart

For local use, start Python 3 and open a modern WebGL 2 browser with graphics acceleration and gzip DecompressionStream support. All map assets and data are bundled. Only external links need internet access on localhost. No account or key is required.

On Windows, extract the repository and double-click **Start Nightglass.cmd**. From a terminal, use the following commands.

```sh
git clone https://github.com/wjed/Nightglass.git
cd Nightglass
python serve.py
```

Use `python3` if your system uses that name. Keep the console open. The server binds only to [127.0.0.1](http://127.0.0.1:8765/) and prints an alternate address if port 8765 is occupied. Press **Ctrl+C** in its console to stop, then run the launcher again to restart. **Ctrl+Shift+R** reloads an open tab after changes and clears temporary events.

**Static hosting.** The repository root opens `./web/` and preserves query parameters and the `#explore` shortcut. For GitHub Pages, the [branch publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) is `main` and `/ (root)`. Other static hosts can serve `web/` directly. No build command is needed. For a presentation, open the site ahead of time so the roughly 27 MB of map assets and data can load. Keep the local launcher or [standalone brief](previews/Lazarus.html) available as a backup. If WebGL is unavailable, the app offers the full three-exhibit public brief without saved notes.

## Present the Lazarus file in 90 seconds

Open the [case study](http://127.0.0.1:8765/) and press **F**. All three incidents and the prosecution records are selected on first use.

1. **Globe, 15 seconds.** Ask what a film studio, a central bank and England’s health service have in common. Select the Sony marker. Each point represents one selected receiver country. Its position is approximate.
2. **Investigate, 30 seconds.** Contrast the FBI’s damage report with the first alleged act. Expand **Archive evidence** to show Sony’s contested attribution. Advance to the bank. Separate attempted transfers from amounts sent and outstanding losses. Show why adding 6,912 NHS cancellations to an estimate of over 19,000 would double-count.
3. **Test the link, 20 seconds.** Switch to **Impacts only**. The common prosecution drops out of the assessment. Restore **With court records**. The documents support joint review but cannot establish guilt. **Note & scope** lets you adjust the selection and add a local assessment.
4. **Present brief, 25 seconds.** Use left and right arrows to move from the judgment through the evidence to the recommendation. **Esc** returns to review. Choose **HTML** for a standalone printable brief or **JSON** for the selected IDs, frozen queries, original receiver row IDs, sources and methodology. Open HTML locally and print from the browser.

| Review the evidence | Present the assessment |
|---|---|
| ![Sony impact report and alleged act](previews/Evidence.png) | ![Opening judgment with all exhibits selected](previews/Judgment.png) |

The scope and note autosave unencrypted for the current browser and port, independently of the archive case. Notes require an explicit checkbox to appear in the presentation or exports. Reload resets that checkbox. Review selections under **Test the link** before a repeat presentation. Explorer’s **Case study** button returns to the guided file. The prewritten assessments change with source scope and record count. They are editorial examples. No model or agency system is connected.

## Optional OpenAI walkthrough

![Bangladesh Bank exhibit from the guided case](previews/Horizon.png)

1. Open **Bangladesh Bank → AI handoff → Astra**. Ask the audience whether it can state a final loss. Preview the task. It asks [GPT-6.3 Astra](https://openai.com/index/introducing-gpt-6-3-astra/) to challenge the wording, identify unsupported inferences and cite each correction. The bank statement and the amounts alleged in court support different claims.
2. Close the handoff. Choose **Test the link → Impacts only**, then reopen **AI handoff**. The task drops the indictment and both DOJ announcements. Restore court records for the joint brief. The three cited pages count as one publication. The publication count does not measure independent confirmations.
3. Choose **Dots** to preview a read-only follow-up for an eligible team. It asks for dated changes to the cited publications, inaccessible links and consequences for the judgment. [OpenAI’s Dots security guide](https://learn.chatgpt.com/docs/enterprise/dots-security) says Dots are unavailable in FedRAMP workspaces. Keep that review manual there.

**Copy task** writes the displayed text to the clipboard on request. The selected brief supplies the public evidence. Choosing a focus changes the question while retaining the other selected exhibits. Analyst notes are always excluded, including notes opted into local exports. The app sends nothing to a model, schedules no work and makes no claim of agency authorization. Use only public demonstration material. Sites on the same browser origin can share unencrypted browser storage.

## Public record behind the walkthrough

The [2018 DOJ announcement](https://www.justice.gov/archives/opa/pr/north-korean-regime-backed-programmer-charged-conspiracy-conduct-multiple-cyber-attacks-and) links these events in an alleged conspiracy. The [2021 expansion](https://www.justice.gov/archives/opa/pr/three-north-korean-military-hackers-indicted-wide-ranging-scheme-commit-cyberattacks-and) credits FBI Los Angeles with leading the investigation. The federal indictment in C.D. Cal. 2:20-cr-00614-DMG was filed on 8 December 2020 and unsealed on 17 February 2021. These materials belong to one prosecution. Charges remain allegations in this review. No conclusion is drawn about later proceedings or physical origins.

| Selected archive record | Impact source | Alleged act in the indictment |
|---|---|---|
| #644 · US · Sony Pictures | [FBI update, 19 Dec 2014](https://www.fbi.gov/news/press-releases/press-releases/update-on-sony-investigation) | [Act 1, p. 16](https://www.justice.gov/d9/press-releases/attachments/2021/02/17/dprk_hacking_-_indictment_0_0.pdf#page=16) |
| #842 · BD · Bangladesh Bank | [Both banks, 1 Feb 2019](https://www.newyorkfed.org/newsevents/statements/2019/0201-2019) | [Act 6, p. 17](https://www.justice.gov/d9/press-releases/attachments/2021/02/17/dprk_hacking_-_indictment_0_0.pdf#page=17) |
| #1016 · GB · WannaCry | [UK National Audit Office, 27 Oct 2017](https://www.nao.org.uk/reports/investigation-wannacry-cyber-attack-and-the-nhs/) | [Act 13, p. 18](https://www.justice.gov/d9/press-releases/attachments/2021/02/17/dprk_hacking_-_indictment_0_0.pdf#page=18) |

Publications were reviewed on 27 December 2026 UTC. Nightglass includes editorial summaries and links. The [manual selection](web/case-file.js) matches events by organization, date range and context. The bank has two selected source rows. The UK has four, including two critical infrastructure rows. Each record still counts once. The UK selection illustrates the England audit and leaves nine other coded countries outside the view. Nothing pairs a specific hospital with a category row.

The workflow draws on an [FBI Law Enforcement Bulletin article on the intelligence cycle](https://leb.fbi.gov/articles/featured-articles/intelligence-led-policing-for-law-enforcement-managers) and the [DOJ Inspector General’s 2014 description of Sentinel](https://oig.justice.gov/archives/reports/2014/a1431.pdf#page=2). These public sources informed the investigation question, evidence review and reporting steps. The interface is original. It uses no leaks, internal software, credentials or sensitive material.

## Explore another case

Choose **Explorer** or open [the dataset explorer](http://127.0.0.1:8765/#explore) directly in a new tab. [Orbit](previews/Global.png) · [Historical receivers](previews/Archive.png) · [Case briefing](previews/Briefing.png) · [Workspace](previews/Case.png) · [Example HTML](previews/Example.html) · [Example JSON](previews/Example.json) · [Public reports](previews/Reports.png)

1. In **Incident archive → Incidents**, search for **#3158**. Select **Present incident**. Switch between Canada and the United States to show how the receiver category changes. Expand **Query and receiver evidence** to check the original receiver row IDs. Both dates stay unknown.
2. Exit, add the record to a case and search for **#2757**. Add that record too. Choose **Case → Present case** to walk through the two records in collection order. The second illustrates contested attribution. The presentation uses the filters saved with each record.
3. Use the arrow buttons or left and right keys to change records. With the globe focused, arrows instead rotate it. Use **F** for full screen, **Inspect record** to open the underlying archive query, or **Exit** to return. Analyst notes start collapsed. The case title, reported titles and matching receivers appear immediately.

Use public material only. This local prototype has no agency endorsement, authentication, access controls or audit trail. It is unsuitable for sensitive casework.

## Investigate and brief

1. Open **Incident archive → Incidents**. Search by ID, title, actor, or country. Exact country names and two-letter codes constrain receiver rows. Open **Filters** to combine geography, category, type, coded start dates, attribution basis and claim type.
2. Try **#3158**, **Canada**, **Critical infrastructure** and **Start unknown**. The U.S. receiver in that incident has a different category. Only the Canadian point qualifies. Dates are earliest and latest coded access or attempt, distinct from reporting dates. Range bounds are inclusive. Unknown starts can be included or viewed separately.
3. Open [Summary](previews/Summary.png). Each bar uses all distinct matching IDs as its denominator, including unmapped IDs. Click a count to narrow the results and map, or go back to the previous summary. Each ID has one coded start year or **Unknown**. An ID counts once per category on matching receiver rows. Countries and categories overlap. Never add their counts. The category code **Unknown** stays separate from **Unavailable** (blank or “Not available”).
4. Open a result and expand [Source references](previews/References.png). Choose **Add to case**. Add a note, clear the query and inspect **#2757** for a contested claim. In **Case**, restore a saved query or click a saved title to reopen the incident.
5. **Export brief** creates printable HTML. **Export JSON** includes exact query fields and sorted matching IDs. Both preserve the current and collected queries, summaries, counting rules, notes, receiver pairs and source references. Identical queries share a summary. The examples use demonstration notes. Cases exclude simulation and IC3.

One case autosaves unencrypted in browser storage for this address and port. Use one tab and public material only. Switching browsers or ports can hide the case. Clearing browser data removes it. Export before changing computers. There is no import, cross-tab synchronization or access control.

## Compare two archive queries

Open **Incident archive → Compare → Freeze A**. Return to the filters, change the query and freeze B. Each slot saves the query, distinct IDs and local freeze time with the case. Reload checks both snapshots against the dataset version, file hashes and matching IDs. Replacing a slot requires a second click. Clearing the case clears both slots.

Select **A**, **B**, **Shared**, **A only** or **B only** to browse IDs. **View A** and **View B** open the record on the globe under the full original query for that side. For example, [#3158](previews/Comparison.png) matches Canada's critical infrastructure and the U.S. state institutions category on different rows. Overlap measures shared incident IDs. It does not imply shared receiver rows, attack rates, causal change, live telemetry or geographic origin.

Choose [Why both?](previews/WhyBoth.png) on a shared ID to see the matching country and category rows independently for A and B. Each row retains its original Receiver Dataset CSV `id`. Repeats stay visible and never inflate incident counts. Without a receiver constraint, all receiver rows for that incident appear. Free text restricts rows only when the match depends on the receiver label. Exact country names and codes always restrict rows.

With both slots frozen, **Case & export** works even with no records collected. The [HTML brief](previews/Comparison.html) shows both queries, counts and expandable receiver rows. The [JSON brief](previews/Comparison.json) includes both complete ID sets, their partitions and `comparison.matchedReceivers` for every shared ID. Only collected incidents include full records.

## Present

Press **F** for full screen. Drag to rotate, scroll to zoom, or select a region under **Global view**. Click a point or list entry to inspect it. **Escape** returns to the list. **Sources** shows citations, UTC retrieval times and file hashes.

The lower-left **Map layers** button switches between **Orbit**, **Night** and **Atlas**. The camera-relative sunlight, cloud field and shadows are illustrative. Atlas removes the clouds and reduces city light intensity for boundary reading. The desktop world locator moves the camera without changing the selected region or filters. Its crosshair shows the view center. Country shapes are selectable only when represented in the current results. Fill indicates focus, regardless of incident or complaint count. Near coasts and small territories use the marker or country list.

- **Event map** contains 42 fictional events on 18 June 2026. Press Play to replay the hour. Line patterns identify the four exercise categories. Animated highlights show invented direction. Choose **Map event** to add an example for this tab.
- **Incident archive** maps reported receivers only. [Codebook 1.2, p. 2](https://eurepoc.eu/wp-content/uploads/2023/07/EuRepoC_Codebook_1_2.pdf) informs the date definitions and receiver pairing. Country and category must match one receiver row. Claim filters must match one attribution ID.
- **Public reports** shows 50,422 complaints in the 20 listed countries outside the U.S. in 2025. Complaints may include fraud and duplicates. They cannot establish incident counts or attacker locations.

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
node tests/dossier.mjs
node tests/dossier.cjs
node tests/handoff.mjs
node tests/handoff.cjs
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

Browser checks use existing Chrome and Puppeteer Core. Override `CHROME_PATH`, `PUPPETEER_CORE` or `NIGHTGLASS_URL` if needed. Use a bare origin without a trailing slash. The dossier tests cover 28 combinations of incident selection, source scope and note visibility, seven viewport sizes, globe selection, archive handoff, source locators, reload, exports and unexpected external requests.

The handoff tests cover 76 combinations of scope, question and workflow, plus browser checks for oblique marker picking, note exclusion, clipboard success and refusal with a test double, reload and eight viewport sizes. The Pages test serves only the launcher and app locally under `/Nightglass/`. It checks raw and HTTP-decoded gzip assets, touch emulation, reduced motion, unavailable graphics and a missing archive. It does not contact a hosting provider.

Optional offline checks require the original CSVs and Zenodo metadata in `.cache`. Run `python tests/summary-source.py` to compare counts and drill-down IDs against 14 CSV queries. Run `python tests/compare-source.py "$HOME\Downloads\eurepoc_global_database_1.2.json"` to check the two serializations and app extract. The second check reads a separately supplied JSON file. Neither test fetches data. The app needs neither file set at runtime.

## Rendering and verification

[Simulation](previews/Global.png) · [Regional detail](previews/Asia.png) · [Phone briefing](previews/BriefingPhone.png) · [Performance results](previews/Performance.json)

The WebGL renderer uses a ray–sphere intersection, a raised cloud shell, hillshade, several scales of night-light glow and an atmospheric rim. Oblique exhibit views use the same camera basis for the surface, labels and picking. Relief is visual shading. The underlying sphere has no elevation displacement. Country picking uses an 8,192 × 4,096 lookup derived from the same Natural Earth file as the map. It can differ slightly from drawn boundaries. Small touch screens use a 4,096-pixel texture width cap to reduce graphics memory. The packaged fields require no rebuild. The optional offline generator `python tools/planet_fields.py` uses the cached GeoJSON, NumPy, SciPy and Pillow. [Field hashes](web/data/fields.json) refer to decompressed data.

Run `node tests/performance.cjs` for a local comparison. It substitutes the previous fragment shader in memory, keeping the current camera, overlays and data constant. Each run samples browser animation callbacks for 2.5 seconds per viewport during auto-rotation in headless Chrome. These samples measure browser frame intervals. They do not measure GPU execution time, physical device frame delivery or sustained performance.
