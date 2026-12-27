# Nightglass archive

[Return to the case study guide](README.md) · [Data sources and limits](README.md#historical-source-and-counting)

## Explore an incident

Open the [archive workspace](https://wjed.github.io/Nightglass/#explore) or its [local version](http://127.0.0.1:8765/#explore) directly. Choose **Case study** to return to the bank investigation. Earlier archive screenshots may differ in color. [Orbit](previews/Global.png) · [Historical receivers](previews/Archive.png) · [Case briefing](previews/Briefing.png) · [Workspace](previews/Case.png) · [Example HTML](previews/Example.html) · [Example JSON](previews/Example.json) · [Public reports](previews/Reports.png)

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

[Start years](previews/Years.png) compares distinct IDs by coded start year, with a separate unknown bucket. Each column uses the full ID set of its own snapshot. The May 2024 vintage limits coverage, particularly the last year. The counts reflect historical reporting and cannot measure changes in attack rates.

## Present

Press **F** for full screen. Drag to rotate, scroll to zoom, or select a region under **Global view**. Click a point or list entry to inspect it. **Escape** returns to the list. **Sources** shows citations, UTC retrieval times and file hashes.

The lower-left **Map layers** button switches between **Orbit**, **Night** and **Atlas**. The camera-relative sunlight, cloud field and shadows are illustrative. Atlas removes the clouds and reduces city light intensity for boundary reading. The desktop world locator moves the camera without changing the selected region or filters. Its crosshair shows the view center. Country shapes are selectable only when represented in the current results. Fill indicates focus, regardless of incident or complaint count. Near coasts and small territories use the marker or country list.

- **Event map** contains 42 fictional events on 18 June 2026. Press Play to replay the hour. Line patterns identify the four exercise categories. Animated highlights show invented direction. Choose **Map event** to add an example for this tab.
- **Incident archive** maps reported receivers only. [Codebook 1.2, p. 2](https://eurepoc.eu/wp-content/uploads/2023/07/EuRepoC_Codebook_1_2.pdf) informs the date definitions and receiver pairing. Country and category must match one receiver row. Claim filters must match one attribution ID.
- **Public reports** shows 50,422 complaints in the 20 listed countries outside the U.S. in 2025. Complaints may include fraud and duplicates. They cannot establish incident counts or attacker locations.
