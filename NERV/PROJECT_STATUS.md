# Project status

- Last updated: **2026-12-24 KST**; maintainer handoff: **Claude Code**.
- Canonical branch: **main**. Latest deployed public implementation: **fc94935839c18d7a76db2f6b18db5c9e73f66fd3** from [PR #45](https://github.com/taehyeonglim/2026-esports-landscape/pull/45). Data remains the owner-approved October refresh from PR #26.
- **Completed (owner-approved 2026-12-23): real-time relief map and development foundation**, fully live since 2026-12-24: type and size checks, development-tool updates, Dokdo on the national map, a WebGL2 relief map over the existing SVG, and its movement. A shorter review input and a correction of the relief's light in Safari came with it. Data, filters, URLs, archival geometry and the release gates stayed as they were.

## Product and data

- Static HTML/CSS/ES modules and GitHub Pages remain the public architecture; [map explorer contract](../docs/map-explorer.md).
- Added a **1730×909 PNG** social thumbnail with large Korean typography, lime 2026 and an illuminated cyan Korean map illustration. Homepage and research HTML each declare their own canonical/title/description plus shared absolute HTTPS Open Graph and large-image card metadata, actual dimensions and alternative text. [Asset and generation prompt](../docs/social-preview.md). Decorative relief/highlights are not geographic data or case markers.
- Public home fills the first viewport with a map workspace. Desktop results open in a 400px right panel; compact results use an expandable nonmodal bottom sheet with short-screen fallback. Summary/featured sections remain below. Filters preview a draft and apply/cancel transactionally. Shared broadcast colors/logo, URL keys and archival data remain intact; no new external runtime dependencies.
- Map labels use self-hosted Korean **Pretendard Medium (500)** with a thin 2px halo, tighter spacing and separately styled regular/tabular counts. The prior Pretendard Std font has no Hangul glyphs; the new unmodified upstream subset covers all 17 region names. Other page typography is unchanged; [font source, checksum and license](../styles/fonts/SOURCES.txt).
- School-level choices, comparisons, state/shared URLs and research totals use [one alias mapping](../src/school-level.js). `고` and `고등학교` now include all **13 high-school cases (7 original + 6 newer)**; mixed/audience/unknown labels remain distinct. Raw archival values and source lineage are unchanged.
- Selected map regions retain density fill, including zero matches, with dashed outlines and lime labels. SVG fitting includes labels/leader lines. Panel close, detail return and viewport changes preserve filters, list position, expansion and focus; direct URLs open the intended panel.
- The national map now includes **both Dokdo islets** at their source position, with a dot and the name 독도. It belongs to Gyeongbuk: its count, colour and selection follow that region. The other 16 outlines are byte-identical; the asset also records its projection.
- The home map is drawn as **real terrain with WebGL2** under the unchanged SVG map, which keeps names, clicks, keyboard use and accessible names. Height is NOAA ETOPO 2022 elevation; colour is only the number of public documents, and shading never reaches a neighbouring count colour. A button switches to the flat map. Devices without WebGL2 or a graphics processor, forced colours, data saving and any error get the flat map. [Decision](../adr/0004-relief-map.md), [source, commands and rules](../docs/relief-map.md).
- The relief map moves on a first visit (1.5 seconds, ended by any press, key or wheel), with the mouse, when a region is pointed at or chosen, and when the button switches maps. Names and click areas stay in place; only the introduction moves the ground, and it hides the names meanwhile. Shared addresses, background tabs and reduced motion get no introduction. Nothing is drawn once a movement ends.
- Map buttons no longer cover region names or Jeju, Incheon's leader line reaches Incheon, and a sideways phone scrolls to a map of usable size (it was 6px tall).
- Archival graph: **243 records / 17 regions / 246 sources**, data cutoff **2026-10-04**. Immutable 230-record baseline and five legacy additions remain intact.
- The link from each original source text to its source ID is published only in `data/source-crosswalk.v1.json` (**235 rows**), which the research page links. `data/site.v3.json` no longer repeats it as `raw_source_crosswalk`; [contract](../docs/data-contract.md).
- Public case search/comparison/map summaries: **83 cases / 86 case sources**. All **160 legacy regional display references** remain excluded and separated in the research appendix; no reference is reintroduced or duplicated.
- Geographic typology: **36 regional cases**, **23 coordinate-eligible cases**, **13 regional cases without coordinates**, two nationwide/adjacent and 45 unknown scopes. Map summaries count documents, not activity rankings or venue pins.
- Owner explicitly approved the [October batch](../reports/2026-10-04-refresh.v1.json): **eight new school event cases and two existing-program evidence updates**. [Approved overlay](../data/approved-reviews.v1.json) now holds ten approvals and eleven additional sources. Existing notes are preserved; event dates and publication dates are distinct; planned events are not claimed completed.
- Every archival operational status remains `needs_review`. Approval covers the stated evidence changes, not ongoing operation. This is targeted official-source catch-up, not a nationwide census or complete re-verification of the prior 75 cases.
- Added two exact-host [site evidence publishers](../config/site-evidence-publishers.v1.json); the protected snapshot registry remains at 18 education authorities. Human confirmation, PII screening, source ownership and prior-hash controls remain active.
- Workbench default/review dates now use `Asia/Seoul`; valid Korean review dates are no longer rejected as future dates near the UTC boundary. Extraction and validation logs report the full approved projection.

## Development checks

- `npm run typecheck` checks every `src/*.js` module against `src/types.d.ts` with TypeScript 7.1.2. Annotations are JSDoc, so published files remain byte copies of the source.
- `npm run check:budgets` limits what each built page downloads for its first view, what the relief map adds after it, and how many characters the release review sends. Limits: [performance budgets](../config/performance-budgets.v1.json). Both checks are part of `verify:release`.
- **The release reviewer refuses input above 1,048,576 characters**; the public case data is about 499,000 of it. The size check, which keeps 20,000 free for the test log, leaves about 171,800 since the source crosswalk is published once (owner-approved 2026-12-24). A new case with its sources adds about 1,650 characters there and about 234 compressed bytes to each page, so the research page's data limit comes first, after **about 90 new cases**. The data limits of both pages were left where they were on purpose: at 10% above today's size they would stop a refresh after about 25 cases.
- Browser tests store a choice of map, so that a graphics processor never decides what they test: every scenario runs on the flat map in five browsers and on the relief map in Chromium. Relief scenarios run in all five. Without a stored choice a fixed clock makes the device fast or slow, so every run checks both outcomes. Firefox on GitHub's Linux runners has no WebGL2 and skips most of them; the local gate runs them.
- Homebrew moved the Mac's default `python3` to 3.15.3 on 2026-12-11, without `jsonschema`. `npm run test:operations` now picks an installed Python 3.11+ that has it and stops if none does; the global Python installations were not changed.

## Verified release and delivery

- [PR #45](https://github.com/taehyeonglim/2026-esports-landscape/pull/45) (source crosswalk published once) is merged and was deployed from **fc94935** at 07:20 KST on 2026-12-24. The relief map upgrade before it ended with [PR #43](https://github.com/taehyeonglim/2026-esports-landscape/pull/43) (movement), after [PR #37](https://github.com/taehyeonglim/2026-esports-landscape/pull/37) (type and size checks), [PR #38](https://github.com/taehyeonglim/2026-esports-landscape/pull/38) (tool updates), [PR #39](https://github.com/taehyeonglim/2026-esports-landscape/pull/39) (Dokdo), [PR #40](https://github.com/taehyeonglim/2026-esports-landscape/pull/40) (relief map) with [PR #41](https://github.com/taehyeonglim/2026-esports-landscape/pull/41) (shorter review input), and [PR #42](https://github.com/taehyeonglim/2026-esports-landscape/pull/42) (relief light in Safari).
- Genuine exact-source Astra review of **fc94935**: **approved, 7/7 checks, no blockers**. This is release assessment, not factual certification or human usability approval. [Push CI 51446350010](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/51446350010) and [signed run 51448185357](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/51448185357) succeeded; the coordinator recorded `deployed`.
- Live release: `dc47acf6e7a95de0316f834a62011fec8b8d435d3c31437474eade77f245ebb3` (**66 assets**). Live readback: **33 files** (both pages, all scripts, main styles, public data, national geometry and images) match the manifest and the merged commit, and so do the separate crosswalk, source and schema files; on both maps, region selection, list, detail and browser back work without errors. In Safari's engine no region was more than about 7 steps of lightness brighter than on the flat map when the relief map was last changed.
- The social thumbnail and its share metadata remain as delivered in [PR #35](https://github.com/taehyeonglim/2026-esports-landscape/pull/35); previews by each platform are not independently certified.
- Earlier deliveries, including the one genuine rejection and its fix, are recorded in [the handoff log](HANDOFF_LOG.md); no gate was bypassed.

## Automatic release operation

- Owner delegates release assessment to **gpt-6-astra**, high reasoning, under the [AI policy](../config/astra-review-policy.v1.json). Genuine seven-check approval, signed Ed25519 receipt and independent Actions build/gate are required.
- Installed LaunchAgent `com.taehyeong.esports-astra-review` polls every **15 minutes** in an independent private clone. Mac must be awake, logged in, online, with valid local Codex/GitHub sessions.
- Private credentials/key remain on the Mac. Only the Pages deploy job receives write/OIDC authority. Human study fixtures remain pending; no owner override or human study approval is invented.
- Guide: [Astra automation](../docs/astra-release.md). Private operational state: `~/.local/share/esports-astra-review/status.json`; review evidence is under its `reviews/` directory, not NERV.

## Review backlog and next priorities

- Candidate ledger: **195 records — 13 accepted / 97 duplicate / 80 rejected / five pending**. This refresh adds 16 targeted URLs, accepts 11 after owner approval, and defers four ambiguous/inconsistent school identities plus one attachment-dependent source. Follow the batch report for exact URLs/reasons.
- KeSPA's official school-program homepage is now a discovery surface. Discovery still does not auto-publish facts. Unrelated discovery **PR #16** remains open and untouched.
- Loopback workbench: `PYTHONPATH=src python3 -m esports_data.cli admin --reviewer owner-reviewer`. It serves one connection at a time: one that a browser opens and leaves idle stops it until that connection closes. The administrator test timed out once on 2026-12-23, probably for this reason; a socket timeout on the handler would settle it.
- Original **235 unapproved link-check drafts** remain private: 153 records had a fetched source; 82 need alternate retrieval; 115 unique URLs attempted, 87 fetched. These drafts were not substituted for the ten explicit batch approvals.
- Review current operating status for the 83 cases and resolve the five pending candidates. The 109 data gaps and 45 unknown scopes remain unresolved. Reference reintroduction needs specific regional evidence, duplicate checks and an explicit partition revision.
- Protected subject/claim snapshot publication remains a separate authorization path; workbench exports and AI Pages receipts are not snapshot publication receipts.

## Workspace note

Preserve the untracked numbered copies in the original workspace. On 2026-12-23 five remain under `data/` (`resource-coverage.v3 2.json`, `schema.v3 2.json`, `site.v3 2.json`, `site.v3 3.json`, `sources.v3 2.json`), beside numbered copies of the generated `dist/`; the October count was 22. What produced or removed them is unverified; the December session neither changed nor committed any.

Do not run in-place extraction in the original workspace: cleanup can remove extra GeoJSON files. This task uses an isolated worktree; the installed coordinator uses its own clone outside the synchronized Documents folder.

Private workbench state is intentionally not published. Back it up before deleting artifacts; unapproved drafts are not reconstructed from public JSON alone. The October batch used its own SQLite database and did not modify the original private drafts. Its approval database, UI evidence and verification/live-readback reports are backed up privately under `artifacts/october-2026-refresh/` in the original workspace.

Broadcast-design QA screenshots, verification logs and 11-asset live readback are backed up privately under `artifacts/esports-broadcast-design/` in the original workspace. All 22 original untracked copies still match their recorded hashes.

Fullscreen-map screenshots, verification logs, Astra assessment and 11-asset live readback are backed up privately under `artifacts/fullscreen-map/` in the original workspace. The original 22 untracked files retain their recorded hashes. No private workbench state was modified.

Map-typography QA, font coverage, both verification generations, the genuine rejected/approved assessments and 18-asset live readback are backed up privately under `artifacts/map-typography/` in the original workspace. The original 22 untracked copies and private workbench state remain intact. Rejection history is retained; no approval or deployment was fabricated.

Social-thumbnail work used an isolated worktree outside Documents. Preview-size QA, metadata checks, local/independent gate logs, genuine Astra approval, signed deployment and five-asset live readback are backed up privately in original workspace `artifacts/social-thumbnail/`. All 22 unrelated untracked copies match their baseline hashes; the private workbench and discovery PR #16 remain untouched.
