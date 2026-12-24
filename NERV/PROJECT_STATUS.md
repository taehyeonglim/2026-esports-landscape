# Project status

- Last updated: **2026-12-24 KST**. Maintainer handoff from **Codex**.
- Canonical branch: **main**. The latest deployed public source is **071c73a4f48bf7fc3959a6c90282d9efb50cf1fa** from [PR #16](https://github.com/taehyeonglim/2026-esports-landscape/pull/16). The December data has been verified live.
- **Completed (owner-approved 2026-12-23): real-time relief map and development foundation**, fully live since 2026-12-24: type and size checks, development-tool updates, Dokdo on the national map, a WebGL2 relief map over the existing SVG, and its movement. A shorter review input and a correction of the relief's light in Safari came with it. Data, filters, URLs, archival geometry and the release gates stayed as they were.

## Product and data

- Static HTML/CSS/ES modules and GitHub Pages remain the public architecture; [map explorer contract](../docs/map-explorer.md).
- Added a **1730×909 PNG** social thumbnail with large Korean typography, lime 2026 and an illuminated cyan Korean map illustration. Homepage and research HTML each declare their own canonical/title/description plus shared absolute HTTPS Open Graph and large-image card metadata, actual dimensions and alternative text. [Asset and generation prompt](../docs/social-preview.md). Decorative relief/highlights are not geographic data or case markers.
- Public home fills the first viewport with a map workspace. Desktop results open in a 400px right panel; compact results use an expandable nonmodal bottom sheet with short-screen fallback. Summary/featured sections remain below. Filters preview a draft and apply/cancel transactionally. Shared broadcast colors/logo, URL keys and archival data remain intact; no new external runtime dependencies.
- Map labels use self-hosted Korean **Pretendard Medium (500)** with a thin 2px halo, tighter spacing and separately styled regular/tabular counts. The prior Pretendard Std font has no Hangul glyphs; the new unmodified upstream subset covers all 17 region names. Other page typography is unchanged; [font source, checksum and license](../styles/fonts/SOURCES.txt).
- School-level choices, comparisons, state/shared URLs and research totals use [one alias mapping](../src/school-level.js). `고` and `고등학교` now include all **20 high-school cases (7 original + 13 newer)**; mixed/audience/unknown labels remain distinct. Raw archival values and source lineage are unchanged.
- Selected map regions retain density fill, including zero matches, with dashed outlines and lime labels. SVG fitting includes labels/leader lines. Panel close, detail return and viewport changes preserve filters, list position, expansion and focus; direct URLs open the intended panel.
- The national map now includes **both Dokdo islets** at their source position, with a dot and the name 독도. It belongs to Gyeongbuk: its count, colour and selection follow that region. The other 16 outlines are byte-identical; the asset also records its projection.
- The home map is drawn as **real terrain with WebGL2** under the unchanged SVG map, which keeps names, clicks, keyboard use and accessible names. Height is NOAA ETOPO 2022 elevation; colour is only the number of public documents, and shading never reaches a neighbouring count colour. A button switches to the flat map. Devices without WebGL2 or a graphics processor, forced colours, data saving and any error get the flat map. [Decision](../adr/0004-relief-map.md), [source, commands and rules](../docs/relief-map.md).
- The relief map moves on a first visit (1.5 seconds, ended by any press, key or wheel), with the mouse, when a region is pointed at or chosen, and when the button switches maps. Names and click areas stay in place; only the introduction moves the ground, and it hides the names meanwhile. Shared addresses, background tabs and reduced motion get no introduction. Nothing is drawn once a movement ends.
- Map buttons no longer cover region names or Jeju, Incheon's leader line reaches Incheon, and a sideways phone scrolls to a map of usable size (it was 6px tall).
- The archive contains **268 records, 17 regions and 275 sources** as of **2026-12-24**. The 230-record baseline and five legacy additions are intact.
- The link from each original source text to its source ID is published only in `data/source-crosswalk.v1.json` (**235 rows**), which the research page links. `data/site.v3.json` no longer repeats it as `raw_source_crosswalk`; [contract](../docs/data-contract.md).
- Search, comparison and map summaries use **108 cases and 115 case sources**. The research appendix keeps **160 legacy regional display references** separate.
- The 60 regional cases include 23 eligible for coordinates and 37 without coordinates. Two cases are nationwide, one is adjacent and 45 have unknown scope. The map counts documents. No coordinates were added.
- The owner approved the [December refresh](../reports/2026-12-24-refresh.v1.json) of 22 school events, two regional events, one national event and two evidence updates. The [approved overlay](../data/approved-reviews.v1.json) includes the [October batch](../reports/2026-10-04-refresh.v1.json) and now holds 37 approvals backed by 40 sources.
- All 268 records retain `needs_review` for operating status. The evidence supports individual announcements and events. Current operation and nationwide coverage remain unverified.
- The [site evidence registry](../config/site-evidence-publishers.v1.json) permits KeSPA, Incheon National University and two exact URLs from the e-festival co-organizer. The protected snapshot registry still has 18 education authorities. Discovery blocks account-linked edit URLs carrying `ouid`.
- Workbench default/review dates now use `Asia/Seoul`; valid Korean review dates are no longer rejected as future dates near the UTC boundary. Extraction and validation logs report the full approved projection.

## Development checks

- `npm run typecheck` checks every `src/*.js` module against `src/types.d.ts` with TypeScript 7.1.2. Annotations are JSDoc, so published files remain byte copies of the source.
- `npm run check:budgets` limits what each built page downloads for its first view, what the relief map adds after it, and how many characters the release review sends. Limits: [performance budgets](../config/performance-budgets.v1.json). Both checks are part of `verify:release`.
- The December release review budget check uses **919,528 of 1,048,576 characters**, including a 20,000-character test-log reserve. Compressed data uses 94,952 of 114,000 bytes on the homepage and 63,622 of 80,000 on the research page.
- Browser tests store a choice of map, so that a graphics processor never decides what they test: every scenario runs on the flat map in five browsers and on the relief map in Chromium. Relief scenarios run in all five. Without a stored choice a fixed clock makes the device fast or slow, so every run checks both outcomes. Firefox on GitHub's Linux runners has no WebGL2 and skips most of them; the local gate runs them.
- Homebrew moved the Mac's default `python3` to 3.15.3 on 2026-12-11, without `jsonschema`. `npm run test:operations` now picks an installed Python 3.11+ that has it and stops if none does; the global Python installations were not changed.

## Verified release and delivery

- [PR #16](https://github.com/taehyeonglim/2026-esports-landscape/pull/16) merged as **071c73a**. The local gate and independent coordinator each passed 74 unit, 136 Python, six built-site, 383 browser and one administrator test, plus type, size and reproducibility checks.
- [Push CI](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/51506506790) succeeded. The sea-fade test passed on retry in desktop WebKit on push and iOS WebKit on the signed run. Five local repeats per project passed. Both Linux runs skipped 28 Firefox WebGL2 scenarios. Investigate that WebKit instability separately.
- Astra approved all seven checks on **071c73a** without blockers. The [signed rebuild, release gate and deployment](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/51508133489) succeeded. The coordinator recorded `deployed` at **13:30 KST** on 2026-12-24. Operating status and human-study approvals remain separate.
- Live release `b56cdb91c02cb2443f207a02324d3130f602119078519b0e3bf02b329a14161e`. The manifest and all 66 files matched the verified build. Both desktop and mobile displayed the 27 reviewed details and their 29 new links. The research appendix and live data returned the December counts.
- The social thumbnail and its share metadata remain as delivered in [PR #35](https://github.com/taehyeonglim/2026-esports-landscape/pull/35); previews by each platform are not independently certified.
- Earlier deliveries, including the one genuine rejection and its fix, are recorded in [the handoff log](HANDOFF_LOG.md); no gate was bypassed.

## Automatic release operation

- Owner delegates release assessment to **gpt-6-astra**, high reasoning, under the [AI policy](../config/astra-review-policy.v1.json). Genuine seven-check approval, signed Ed25519 receipt and independent Actions build/gate are required.
- Installed LaunchAgent `com.taehyeong.esports-astra-review` polls every **15 minutes** in an independent private clone. Mac must be awake, logged in, online, with valid local Codex/GitHub sessions.
- Private credentials/key remain on the Mac. Only the Pages deploy job receives write/OIDC authority. Human study fixtures remain pending; no owner override or human study approval is invented.
- Guide: [Astra automation](../docs/astra-release.md). Private operational state: `~/.local/share/esports-astra-review/status.json`; review evidence is under its `reviews/` directory, not NERV.

## Review backlog and next priorities

- The discovery ledger has **903 records**. Of these, 42 are accepted, 119 duplicates, 105 rejected and 637 awaiting review. The pending group consists of 605 RSS links, 25 related-program links and seven [specific holds](../reports/2026-12-24-refresh.v1.json). None enter public case counts by discovery alone.
- Three October holds are resolved. Confirm the municipality for 문성중 and resolve the July/August event date for 동일중 before reconsidering those two. Retain the other five holds until sufficient evidence is available.
- The local workbench now renders all 637 pending candidates in a labelled scroll area. Desktop capture and mobile access to the last decision control are tested.
- Loopback workbench: `PYTHONPATH=src python3 -m esports_data.cli admin --reviewer owner-reviewer`. It serves one connection at a time: one that a browser opens and leaves idle stops it until that connection closes. The administrator test timed out once on 2026-12-23, probably for this reason; a socket timeout on the handler would settle it.
- The original **235 unapproved link-check drafts** remain private. Earlier checks fetched sources for 153 records and left 82 needing alternate retrieval. The December review used a separate workbench database.
- Recheck operating status for the 108 cases. The 109 data gaps and 45 unknown scopes remain unresolved. Reference reintroduction needs specific regional evidence, duplicate checks and an explicit partition revision.
- Protected subject/claim snapshot publication remains a separate authorization path; workbench exports and AI Pages receipts are not snapshot publication receipts.

## Workspace note

Preserve the untracked numbered copies in the original workspace. On 2026-12-24 five remain under `data/` (`resource-coverage.v3 2.json`, `schema.v3 2.json`, `site.v3 2.json`, `site.v3 3.json`, `sources.v3 2.json`), beside numbered copies of the generated `dist/`; the October count was 22. What produced or removed them is unverified; the December session neither changed nor committed any.

Do not run in-place extraction in the original workspace: cleanup can remove extra GeoJSON files. This task uses an isolated worktree; the installed coordinator uses its own clone outside the synchronized Documents folder.

The December session used an isolated worktree and a new workbench database. Its database, export and checks are backed up privately under `artifacts/december-2026-refresh/` in the original workspace. The database passed SQLite integrity checks and the exported approvals match the committed overlay. Keep private drafts and approval records out of Git.

Private workbench state is intentionally not published. Back it up before deleting artifacts; unapproved drafts are not reconstructed from public JSON alone. The October batch used its own SQLite database and did not modify the original private drafts. Its approval database, UI evidence and verification/live-readback reports are backed up privately under `artifacts/october-2026-refresh/` in the original workspace.

Broadcast-design QA screenshots, verification logs and 11-asset live readback are backed up privately under `artifacts/esports-broadcast-design/` in the original workspace. All 22 original untracked copies still match their recorded hashes.

Fullscreen-map screenshots, verification logs, Astra assessment and 11-asset live readback are backed up privately under `artifacts/fullscreen-map/` in the original workspace. The original 22 untracked files retain their recorded hashes. No private workbench state was modified.

Map-typography QA, font coverage, both verification generations, the genuine rejected/approved assessments and 18-asset live readback are backed up privately under `artifacts/map-typography/` in the original workspace. The original 22 untracked copies and private workbench state remain intact. Rejection history is retained; no approval or deployment was fabricated.

Social-thumbnail work used an isolated worktree outside Documents. Preview-size QA, metadata checks, local/independent gate logs, genuine Astra approval, signed deployment and five-asset live readback are backed up privately in original workspace `artifacts/social-thumbnail/`. All 22 unrelated untracked copies match their baseline hashes; the social-thumbnail session preserved the private workbench and the discovery branch.
