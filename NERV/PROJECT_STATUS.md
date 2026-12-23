# Project status

- Last updated: **2026-12-23 KST**; maintainer handoff: **Claude Code**.
- Canonical branch: **main**. Latest deployed public implementation: **f3f44a9653ca2bab62561297bb75877249f50c60**, the social thumbnail from [PR #35](https://github.com/taehyeonglim/2026-esports-landscape/pull/35). Data remains the owner-approved October refresh from PR #26.
- **In progress (owner-approved 2026-12-23): real-time relief map and development foundation**, delivered as five small pull requests: (1) type and size checks, (2) development-tool updates, (3) restore Dokdo on the national map, (4) WebGL2 relief map over the existing SVG, (5) motion. Data, filters, URLs, archival geometry and the release gates stay as they are. Each entry in the log records what has shipped.

## Product and data

- Static HTML/CSS/ES modules and GitHub Pages remain the public architecture; [map explorer contract](../docs/map-explorer.md).
- Added a **1730×909 PNG** social thumbnail with large Korean typography, lime 2026 and an illuminated cyan Korean map illustration. Homepage and research HTML each declare their own canonical/title/description plus shared absolute HTTPS Open Graph and large-image card metadata, actual dimensions and alternative text. [Asset and generation prompt](../docs/social-preview.md). Decorative relief/highlights are not geographic data or case markers.
- Public home fills the first viewport with a map workspace. Desktop results open in a 400px right panel; compact results use an expandable nonmodal bottom sheet with short-screen fallback. Summary/featured sections remain below. Filters preview a draft and apply/cancel transactionally. Shared broadcast colors/logo, URL keys and archival data remain intact; no new external runtime dependencies.
- Map labels use self-hosted Korean **Pretendard Medium (500)** with a thin 2px halo, tighter spacing and separately styled regular/tabular counts. The prior Pretendard Std font has no Hangul glyphs; the new unmodified upstream subset covers all 17 region names. Other page typography is unchanged; [font source, checksum and license](../styles/fonts/SOURCES.txt).
- School-level choices, comparisons, state/shared URLs and research totals use [one alias mapping](../src/school-level.js). `고` and `고등학교` now include all **13 high-school cases (7 original + 6 newer)**; mixed/audience/unknown labels remain distinct. Raw archival values and source lineage are unchanged.
- Selected map regions retain density fill, including zero matches, with dashed outlines and lime labels. SVG fitting includes labels/leader lines. Panel close, detail return and viewport changes preserve filters, list position, expansion and focus; direct URLs open the intended panel.
- Archival graph: **243 records / 17 regions / 246 sources**, data cutoff **2026-10-04**. Immutable 230-record baseline and five legacy additions remain intact.
- Public case search/comparison/map summaries: **83 cases / 86 case sources**. All **160 legacy regional display references** remain excluded and separated in the research appendix; no reference is reintroduced or duplicated.
- Geographic typology: **36 regional cases**, **23 coordinate-eligible cases**, **13 regional cases without coordinates**, two nationwide/adjacent and 45 unknown scopes. Map summaries count documents, not activity rankings or venue pins.
- Owner explicitly approved the [October batch](../reports/2026-10-04-refresh.v1.json): **eight new school event cases and two existing-program evidence updates**. [Approved overlay](../data/approved-reviews.v1.json) now holds ten approvals and eleven additional sources. Existing notes are preserved; event dates and publication dates are distinct; planned events are not claimed completed.
- Every archival operational status remains `needs_review`. Approval covers the stated evidence changes, not ongoing operation. This is targeted official-source catch-up, not a nationwide census or complete re-verification of the prior 75 cases.
- Added two exact-host [site evidence publishers](../config/site-evidence-publishers.v1.json); the protected snapshot registry remains at 18 education authorities. Human confirmation, PII screening, source ownership and prior-hash controls remain active.
- Workbench default/review dates now use `Asia/Seoul`; valid Korean review dates are no longer rejected as future dates near the UTC boundary. Extraction and validation logs report the full approved projection.

## Development checks

- `npm run typecheck` checks every `src/*.js` module against `src/types.d.ts` with TypeScript 7.1.2. Annotations are JSDoc, so published files remain byte copies of the source.
- `npm run check:budgets` limits what each built page downloads for its first view and the size of the release-review evidence. Limits: [performance budgets](../config/performance-budgets.v1.json). Both checks are part of `verify:release`.
- Homebrew moved the Mac's default `python3` to 3.15.3 on 2026-12-11, without `jsonschema`. `npm run test:operations` now picks an installed Python 3.11+ that has it and stops if none does; the global Python installations were not changed.

## Verified release and delivery

- Social thumbnail committed **1608d71**, pushed and merged as **f3f44a9** through [PR #35](https://github.com/taehyeonglim/2026-esports-landscape/pull/35). Local main synchronized with origin/main; merged implementation branch removed locally/remotely.
- Complete verification passed locally, in the independent review checkout and in Actions: **48 JavaScript, 135 Python, six static contracts, 170 public-browser and one administrator scenario**, deterministic extraction and reproducible release hashes.
- Both built HTML heads were independently parsed without JavaScript; page identity, absolute image URL, alternative text and real PNG dimensions/checksum match. The build includes the **2,133,422-byte** image. Manual **600×315 and 320×168** previews confirm readable title/year and unclipped composition.
- Genuine exact-source Astra review of **f3f44a9**: **approved, 7/7 checks, no blockers**. This is release assessment, not factual certification or human usability approval.
- [Push CI 37172060781](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/37172060781) succeeded; deployment skipped as designed. [Signed run 37172209392](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/37172209392): build, release gate and Pages deploy all **succeeded** on 2026-10-04 KST. The trusted coordinator recorded `deployed`.
- Live release: `8c720f770470a4d01513c7662fa0bfae03e5e4ed3c88fdbfe16255765d968359` (**63 assets**). Public-asset comparison to the prior release changes exactly **three files**: the new PNG and two HTML heads; interactive scripts, styles, data and geometry retain their hashes.
- Independent crawler-style live readback matched **five exact asset hashes**: both HTML documents, the PNG, public data and national geometry. Both pages serve correct share metadata without JavaScript; the public image returns `image/png` and its declared 1730×909 dimensions. This verifies server delivery, not each platform’s cached card rendering.
- No implementation delivery blocker remains. This NERV-only follow-up changes no reviewed public artifact; its CI is separate from the completed implementation release. Existing operating-status and data-review backlog is unchanged.
- Previous typography and school-level correction delivery remains recorded in [the handoff log](HANDOFF_LOG.md). Its genuine first rejection was resolved by the alias fix before the approved release; no gate was bypassed. The latest prior same-artifact [signed run 37170786415](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/37170786415) succeeded on **a2fc24d**.

## Automatic release operation

- Owner delegates release assessment to **gpt-6-astra**, high reasoning, under the [AI policy](../config/astra-review-policy.v1.json). Genuine seven-check approval, signed Ed25519 receipt and independent Actions build/gate are required.
- Installed LaunchAgent `com.taehyeong.esports-astra-review` polls every **15 minutes** in an independent private clone. Mac must be awake, logged in, online, with valid local Codex/GitHub sessions.
- Private credentials/key remain on the Mac. Only the Pages deploy job receives write/OIDC authority. Human study fixtures remain pending; no owner override or human study approval is invented.
- Guide: [Astra automation](../docs/astra-release.md). Private operational state: `~/.local/share/esports-astra-review/status.json`; review evidence is under its `reviews/` directory, not NERV.

## Review backlog and next priorities

- Candidate ledger: **195 records — 13 accepted / 97 duplicate / 80 rejected / five pending**. This refresh adds 16 targeted URLs, accepts 11 after owner approval, and defers four ambiguous/inconsistent school identities plus one attachment-dependent source. Follow the batch report for exact URLs/reasons.
- KeSPA's official school-program homepage is now a discovery surface. Discovery still does not auto-publish facts. Unrelated discovery **PR #16** remains open and untouched.
- Loopback workbench: `PYTHONPATH=src python3 -m esports_data.cli admin --reviewer owner-reviewer`.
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
