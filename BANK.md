# Bangladesh Bank | Nightglass

**[Open the Bangladesh Bank investigation](https://wjed.github.io/Nightglass/#bank)** · [Print-ready brief](https://wjed.github.io/Nightglass/previews/Bangladesh.html) · [Structured example](previews/Bangladesh.json) · [Run locally](README.md#launch-and-restart)

Prosecutors alleged a $951 million attempted theft. A supervisor needs a loss figure. What can an analyst support with the records in front of them? [Federal indictment, Act 6](https://www.justice.gov/d9/press-releases/attachments/2021/02/17/dprk_hacking_-_indictment_0_0.pdf#page=17).

[![Nightglass showing the Bangladesh Bank investigation on a color Earth](previews/Nightglass.png)](https://wjed.github.io/Nightglass/#bank)

Nightglass is an independent prototype for investigating a historical case from a 3D globe. Ask a question, inspect the supporting text, move to the institution involved and prepare a cited supervisor brief.

| Experience | How to open it | What happens |
|---|---|---|
| **Live on your machine** | [Start Nightglass Live.cmd](<Start Nightglass Live.cmd>) or `python serve.py --live` after [setup](README.md#launch-and-restart) | Your submitted question and selected passages go to OpenAI through the signed-in Codex CLI. You can generate a new brief. |
| **[Public demo](https://wjed.github.io/Nightglass/#bank)** | GitHub Pages or [Start Nightglass.cmd](<Start Nightglass.cmd>) | Offline workflow with two labeled, previously generated examples. Visitors have no access to the presenter's account. |

On launch, select **Sources → Bangladesh Bank** or open [the local case](http://127.0.0.1:8766/?view=bank#bank). [Return to the Ronin guide](README.md).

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
