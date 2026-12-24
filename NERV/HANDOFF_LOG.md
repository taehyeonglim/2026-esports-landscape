# Handoff log

Newest entries go first. Keep entries concise and link to durable artifacts.

## 2026-12-24 — Codex — Signed December release verified live

**Outcome**

- Pushed `5d503b1` and squash-merged [PR #16](https://github.com/taehyeonglim/2026-esports-landscape/pull/16) into `main` as `071c73a`. The merged tree matches the reviewed branch. Synchronized local main, removed the merged branch and verified the five unrelated files by hash.

**Verification**

- [Push CI](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/51506506790) and the signed rebuild each passed with one sea-fade retry in WebKit and 28 Linux Firefox WebGL2 skips. All 383 local scenarios and ten focused WebKit repeats passed.
- Seven of seven Astra checks passed with no blockers. The [signed run](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/51508133489) passed the independent build, gate and deployment. The coordinator confirmed release `b56cdb91c02c` at 13:30 KST.
- Verified all 66 live files, 108 cases, 115 case sources, 160 references and both viewport sizes for every changed detail and new source link. The December workbench backup remains private.

**Remaining work**

- Resolve the two outstanding October holds and review the separate discovery queue. All operating statuses still require verification.

**References**

- [Status](PROJECT_STATUS.md), [December decisions](../reports/2026-12-24-refresh.v1.json), [public site](https://taehyeonglim.github.io/2026-esports-landscape/)

## 2026-12-24 — Codex — December event and evidence review for PR #16

**Outcome**

- The owner approved 25 additions and two evidence updates. The workbench export brings the public count to 108, preserving all 160 separate references and the operating-status review flag for all 268 records.
- Reconciled the discovery branch at `56c896f` with main at `34e3b48`. Preserved prior decisions, omitted an account-linked edit URL and screened future discovery for its query key. The 29 new sources include only two specific co-organizer announcements. Restricted news and attachment URLs were excluded.

**Verification**

- Linked all 27 reviews to their entries, evidence and candidate decisions. All 246 prior sources and 241 of the 243 prior entries are unchanged. Desktop and mobile checks covered 27 details and all 29 evidence links.
- The initial local run passed 382 of 383 browser scenarios. A host-time deadline expired during the pending-search test on relief Chromium. Installing a fixed browser clock before navigation kept the 300 ms assertion intact and passed 12 of 12 targeted runs.
- The next run passed all 383 public browser scenarios. Rendering 637 pending records then exceeded the screenshot height in the private workbench. A labelled, keyboard-focusable scroll area now contains the queue. The administrator test still captures the full page and checks the full count and access to the final hold control on mobile.
- The final local `npm run verify:release` passed with 74 unit, 136 Python, six built-site, 383 browser and one administrator test, type and size checks and a reproducible 66-asset build.

**Remaining work**

- Confirm the municipality for 문성중 and reconcile the event date for 동일중. Three other October holds were resolved. The remaining discovery queue is separate from the public site.

**References**

- [PR #16](https://github.com/taehyeonglim/2026-esports-landscape/pull/16), [batch report](../reports/2026-12-24-refresh.v1.json), [status](PROJECT_STATUS.md)

## 2026-12-24 — Claude Code — The default map is tested at a fixed speed

**Outcome**

- The test of the map that a visitor without a stored choice gets no longer depends on the speed of the computer. A fixed clock makes the device fast or slow, so every run checks both outcomes in all five browsers. The published files stay the same.
- That test had stopped the automatic release of the handoff notes in [PR #46](https://github.com/taehyeonglim/2026-esports-landscape/pull/46). The page was right. The test measured 16 spots in Gangwon, and on the relief map in desktop Chromium they lie on dark slopes: 4.6 steps of lightness above the sea instead of the 6 that it asks for. Without a graphics processor Chromium is usually judged slow and gets the flat map, which had hidden this. The test now measures whole regions.

**Verification**

- With the clock fixed to fast, the former test failed every time with exactly the numbers of the release run. The new one passed 80 of 80 runs, with at least 10 steps between Gangwon and the sea, and failed in all ten variants when the land was hidden.
- The complete local gate passed on the exported commit `e48a60e`: 383 browser, 74 unit, 135 Python, six built-site and one administrator test, type and size checks, and a reproducible build. The release stays `dc47acf6e7a95de0316f834a62011fec8b8d435d3c31437474eade77f245ebb3`, which is live since 07:20 KST.

**Remaining work**

- The open points of the entries below stay open.

**References**

- [Relief map source and rules](../docs/relief-map.md), [project status](PROJECT_STATUS.md)

## 2026-12-24 — Claude Code — Source crosswalk published once

**Outcome**

- `data/site.v3.json` no longer repeats the source crosswalk as `raw_source_crosswalk`. The owner approved this on 2026-12-24. The same 235 rows stay public in `data/source-crosswalk.v1.json`, and the research page now links that file, which no page did before.
- This one field changes the v3 data contract: the schema now rejects it, and [the contract](../docs/data-contract.md) tells its readers where the rows are. Entries, sources, record hashes, approvals and private drafts are unaffected.
- The release reviewer's input falls from 1,038,853 to 876,794 characters by the size check, and each page downloads 14,503 fewer compressed bytes. There is room for about 90 new cases instead of about five.

**Decisions**

- The validator compares every row of the separate file with a complete rebuilt row, because the schema no longer describes the shape of a row.
- The data limits in `config/performance-budgets.v1.json` stay where they were. At the usual 10% above today's size they would stop a refresh after about 25 cases, against the purpose of the change.

**Verification**

- The new public file equals the former one without that field. Of the generated files only it and the published schema changed; `data/source-crosswalk.v1.json` kept its bytes.
- The two new test assertions failed before the change. In scratch copies an extra field, a wrong source owner, a missing row, a repeated row and a repeated list in the site data each stopped the validator.
- The complete local gate passed on the exported commit `9d0937b`: 378 browser tests in five browsers and on both maps, 74 unit, 135 Python, six built-site and one administrator test, type and size checks, and a reproducible build. Release `dc47acf6e7a95de0316f834a62011fec8b8d435d3c31437474eade77f245ebb3`.
- [PR #45](https://github.com/taehyeonglim/2026-esports-landscape/pull/45) merged as `fc94935839c18d7a76db2f6b18db5c9e73f66fd3`. Astra approved 7/7 checks without blockers; [push CI 51446350010](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/51446350010) and [signed run 51448185357](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/51448185357) succeeded; deployed at 07:20 KST with the release of the local gate.
- On the live site the public data has no `raw_source_crosswalk`, the separate file is unchanged, and the research page opens it from its new link in Chrome and in Safari's engine at phone size. 33 files match the merged commit, and region selection, list, detail and browser back work on both maps.

**Remaining work**

- The published schema no longer describes a crosswalk row; the contract page and the validator do. A schema of its own for that file is open.
- The open points of the previous entry stay open, except the decision on `raw_source_crosswalk`, which this change settles.

**References**

- [Data contract](../docs/data-contract.md), [project status](PROJECT_STATUS.md)

## 2026-12-24 — Claude Code — Movement deployed and upgrade closed

**Outcome**

- The movement on the relief map is live, which completes the upgrade that the owner approved on 2026-12-23.

**Verification**

- [PR #43](https://github.com/taehyeonglim/2026-esports-landscape/pull/43) merged as `962ce0c01f8606e00d93dec36cebf779535080f0`. Astra approved 7/7 checks without blockers; [push CI 51368272804](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/51368272804) and [signed run 51372027527](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/51372027527) succeeded; deployed at 00:57 KST.
- **33 files** (both pages, all scripts, main styles, public data, national geometry and images) match the manifest and the merged commit; on both maps, region selection, list, detail and browser back work without errors. In Safari's engine no region is more than about 7 steps of lightness brighter than on the flat map.
- On the live site, pages that were opened and left alone played the introduction once by themselves in Chrome, Firefox and Safari's engine, the last also at phone size. In Chrome on this Mac's graphics processor it took 1.5 seconds, and a press on the map during it only ended it; the mouse, choosing a region and the button each moved the map; no frame was drawn after a movement ended; reduced motion and a shared address had no introduction.

**Remaining work**

- Owner decision before the next larger data refresh: whether the public data drops `raw_source_crosswalk`, which no page reads. Without that room the review input takes about five more cases.
- Smoothness on real phones is unmeasured.
- For up to ten minutes after a deployment a browser can combine new and cached older files, because GitHub Pages lets each file be reused that long.
- The loopback workbench stops while a browser holds an idle connection to it.

**References**

- [Relief map source and rules](../docs/relief-map.md), [decision](../adr/0004-relief-map.md), [project status](PROJECT_STATUS.md)

## 2026-12-24 — Claude Code — Movement on the relief map

**Outcome**

- On a first visit the mountains rise out of the flat map while the camera comes down, turns and goes back up, in 1.5 seconds. A press, a key or the wheel ends it with the next frame. It runs once per tab, and not for shared addresses, background tabs, reduced motion or a visitor who has already started.
- The terrain tips a little with the mouse, light grows on the outline of a region that is pointed at or chosen, and the button raises and lowers the terrain. Pressing the button again halfway turns the terrain round where it is. Every movement is a function of time in `src/relief-motion.js`; drawing stops when it ends.
- Findings of the independent review that this change also settles:
  - a press on the map that ends the introduction no longer opens the region whose click area happens to be there;
  - names return with the flat map when the graphics context is lost during the introduction;
  - the map no longer moves by some pixels on screens up to 1,024 wide when the relief takes over, because its note keeps its room;
  - the message that the relief cannot be shown takes the place and the focus of the button, where nothing covers it on a phone;
  - on a sideways phone the note under the map, with its source and caveats, is shown;
  - the far edge of the sea fades out, and no tilt stays behind when the pointer leaves the flat map.
- The two font preloads are gone. When Safari's engine asks again about a preloaded font and hears "not modified", it can lose count of its requests and never report the page as loaded. The fault predates the relief map; a release check met it. Without the preloads the first paint on a phone-like connection is also about 0.15 seconds earlier.

**Verification**

- Typecheck, 73 JavaScript unit tests, 135 Python tests, six static tests, the administrator test, 378 browser scenarios, size limits and the reproducible build pass; `npm audit` reports 0 vulnerabilities; generated data and geometry are unchanged.
- Each finding and the loading fault have a test that failed first.
- Deployment of the Safari correction, [PR #42](https://github.com/taehyeonglim/2026-esports-landscape/pull/42): Astra approved 7/7 checks; [signed run 51360820586](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/51360820586) succeeded; all 32 files read back match the merged commit, and Incheon's coast is faint in Safari's engine.

**Remaining work**

- Merge, exact-main review, deployment and live readback of this change.
- Left as they are: the button gives no sign while terrain loads on a slow network; a window moved to a screen of another pixel density redraws at the next pointer move; a device judged too slow keeps its graphics context.
- Smoothness on real phones is unmeasured.

**References**

- [Relief map source and rules](../docs/relief-map.md), [decision](../adr/0004-relief-map.md)

## 2026-12-23 — Claude Code — Correct the relief map's light in Safari

**Outcome**

- The relief map went live from `f53ab9c` at 23:28 KST. An independent review of all five pull requests then found that Safari, and so every iPhone, draws the light along coasts and borders at full strength. Regions look as if they had more documents than they do: Incheon, with 3, is nearly as bright as Busan, with 27.
- WebKit ignores the request for a 2D canvas without transparency, so the faint strokes of that light lost their faintness on the way to the graphics processor. They are now painted on an opaque ground, which all browsers treat alike.
- The colour test leaves out everything near an outline and had passed. A new test compares each region's mean lightness on the two maps, right up to the outlines, in all five browsers.
- The phone screenshot of the release review now comes from WebKit. All five came from Chromium, where the fault does not show.

**Verification**

- The new test failed in WebKit only (Incheon 35 L* too bright on a desktop, 25 on a phone) and passes in all five browsers with the fix.
- Every part of `npm run verify:release` passed: 70 unit, 135 Python, 6 static, 302 browser tests and 1 admin test, a reproducible build and unchanged data. The admin test failed once, while other tests loaded the computer, and passed four times out of four on its own. The local review server answers one connection at a time, so a spare connection that a browser opens and leaves idle holds up every request; this change does not touch it. Expected release `f161f5d24a3353093f574de586704c4aa5aae77667c158bea0072bd1da14ceb6` (65 assets).
- Deployment of pull request four with [PR #41](https://github.com/taehyeonglim/2026-esports-landscape/pull/41): Astra approved 7/7 checks; [signed run 51354314208](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/51354314208) succeeded; live release `06ef315be3a6da724306255e3e6e0891a5dbda41198e2304d493611d6badb1e8`; 32 live files match the merged commit.

**Remaining work**

- Merge, exact-main review, deployment and live readback of this change. Then pull request five, motion, with the other findings of that review.
- Nobody has looked at the map on a real iPhone yet.

**References**

- [Relief map source and rules](../docs/relief-map.md)

## 2026-12-23 — Claude Code — Shorten what the release reviewer reads

**Outcome**

- The relief map (pull request four, `976c793`) is merged but not live yet. Its automatic review ended in `error` before any judgement: `codex exec` refuses input above 1,048,576 characters, and the runner sent 1,083,372. Nothing was rejected or published; the live site stayed on `ffcc3d2`.
- The size check added in pull request one missed this. It compared bytes with the runner's own 1.8 MB stop, which lies beyond the reader's limit. It now counts characters, the reviewer's instructions and room for the test log against the reader's limit.
- The runner sends less and the evidence stays complete. The browser report names each scenario once with what happened in every browser, instead of one line per browser. Output of passing Python tests is no longer printed; one such line said "Astra rejected release" and came from a test.
- `src/` holds only code that a page loads, and a unit test keeps it so. `src/region-loader.js` and `src/map-worker.js` are deleted with their three tests: no page has loaded them since the redesign of 2026-07-19. `src/projection.js`, which only builds the map, is now `scripts/projection.mjs`.

**Verification**

- `npm run verify:release` passed: type check, **70 JavaScript, 135 Python, six static, 297 public-browser and one administrator test**, limits, extraction without diffs and reproducible hashes. Candidate release `06ef315be3a6da724306255e3e6e0891a5dbda41198e2304d493611d6badb1e8` (**65 assets**).
- With this log the runner sends about **1,021,500** characters. The report was also tried on failing, flaky, skipped and not-run tests.
- The runner drops the test server's request log only when it stands on lines of its own, and the shorter report broke that. The request log is now off.

**Remaining work**

- Merge, exact-main review, deployment and live readback of the relief map. Then pull request five, motion.
- Room for data growth: `raw_source_crosswalk` in `data/site.v3.json` (162,000 characters, 14KB of every first visit) repeats `data/source-crosswalk.v1.json` exactly, and no page reads it. Dropping it changes the v3 data contract, so the owner has to decide.

**References**

- [Astra automation](../docs/astra-release.md), [performance budgets](../config/performance-budgets.v1.json)

## 2026-12-23 — Claude Code — Draw the national map as relief from real terrain

**Outcome**

- Fourth of five approved pull requests. The home map now shows real terrain, drawn in the browser with WebGL2 under the existing SVG map. Height is NOAA ETOPO 2022 elevation, exaggerated; colour is only the number of public documents. The page says so and names the source. The SVG map keeps names, clicks, keyboard use and accessible names, so search, filters, shared addresses and screen readers work as before.
- Shading cannot be read as a difference in counts: no shade reaches a neighbouring count colour, and the shading of every region averages out. Tests check this on every terrain cell and, away from outlines, on real pixels in Chromium, Firefox and WebKit. The light along outlines had no such test until the Safari correction above.
- A button switches between relief and flat, and the browser remembers the choice; the address does not change. The flat map remains without WebGL2 or a graphics processor, with forced colours or data saving, and whenever a file or the graphics driver fails. It gives way only after a first frame that really shows land.
- No library was added. The relief map costs a visitor about 11KB of code and 230KB of terrain images, requested only when the relief map is to be shown. Two new limits keep it there.
- Map layout, on both maps: buttons no longer cover region names or Jeju, Incheon's leader line reaches Incheon instead of the open sea, and Jeju's name stands beside the island. On a sideways phone the map was 6px tall; the page now scrolls to one of usable size.
- Release-review screenshots show the relief map and fail if it does not appear.

**Verification**

- Type check, **70 JavaScript, 135 Python, six static, 297 public-browser and one administrator test**, size limits, extraction without diffs and reproducible hashes passed. All 37 existing scenarios run on the flat map in five browsers and on the relief map in Chromium; 15 relief scenarios run in five browsers. Candidate release `1a71722bb0e8d4534e8eade5805fa3f7f1902d12f7af0f774c5f0f29e803c9f8` (**68 assets**).
- In the full local run one test, the one for slow devices, ran out of time on the busy Mac. Software rendering now gets more time in tests; that test then passed 20 of 20 repeats.
- The complete gate passed on GitHub's Linux runners from a temporary branch before the merge ([run 51340196309](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/51340196309)). Firefox has no WebGL2 there, so 13 of its relief scenarios are skipped; they ran locally.
- Deployment of pull request three: Astra approved 7/7 checks; [signed run 51335430846](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/51335430846) succeeded; live release `b50acd7b59f636f4a88bc2e7a32e8dd23ea22c923f8e960e20386ec78f44d450`; 30 live files match the merged commit.

**Remaining work**

- Merge, exact-main review, deployment and live readback of this change. Then pull request five, motion.
- Smoothness on a real phone has not been measured.

**References**

- [ADR 0004](../adr/0004-relief-map.md), [relief map source and rules](../docs/relief-map.md)

## 2026-12-23 — Claude Code — Restore Dokdo, keep early searches and record the first two deployments

**Outcome**

- Third of five approved pull requests. The published national map had no Dokdo: the source boundary `geo/regions/gyeongbuk.geojson` has both islets, but the 4% simplification dropped them because each is under 500 metres wide. `scripts/build-national-map.mjs` now adds their source outline after the projection is fixed.
- The other 16 region outlines are byte-identical and the Gyeongbuk outline only gains the two islets. The asset also records its projection and a `places` entry. The islets are under a pixel wide on screen, so a dot of constant size and the name 독도 mark them; choosing it selects Gyeongbuk. The Gyeongbuk and Gyeonggi labels have fixed inland positions. The map box is wider, so the map is about 13% smaller where width limits it.
- Fixed an older fault found by a failing browser test: text typed into the search box before the public data had loaded was erased when it arrived. It now becomes the search. On a slow connection a visitor could lose what they had typed.
- Pull requests one and two were reviewed and deployed together from **e983ae1**, the first use of the signed path since October. The first attempt, on `8bf715c`, ended in `error` because of the shared test port described below; nothing was rejected or published by it.

**Verification**

- Type check, **59 JavaScript, 135 Python, six static, 180 public-browser and one administrator test**, size limits, extraction without diffs and reproducible hashes passed. Candidate release `b50acd7b59f636f4a88bc2e7a32e8dd23ea22c923f8e960e20386ec78f44d450` (**63 assets**).
- Deployment of pull requests one and two: Astra approved 7/7 checks; [signed run 51330369403](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/51330369403) succeeded; live release `4e2db218348c92173cfb06550b62286fafb78a55d3a625a1c9407bb5186d35a6`; 30 live files match the merged commit.

**Remaining work**

- Merge, exact-main review, deployment and live readback of this change. Then pull requests four and five.

**References**

- [Map explorer contract](../docs/map-explorer.md)

## 2026-12-23 — Claude Code — Update the development tools

**Outcome**

- Second of five approved pull requests. Playwright 1.61 → **1.66.1**, axe 4.12 → **4.14.1**, mapshaper 0.7.45 → **0.7.86**, plus the transitive `fast-uri`. `npm audit` went from nine findings (five high) to **none**. All of them were development tools; no published file came from them.
- mapshaper is pinned at 0.7.86. It is the newest release that regenerates `data/national-map.v1.json` byte for byte: 0.7.87 and later drop one Jeonnam point, and 0.8.26 changes more.
- Browser tests now use a port derived from the checkout folder and never reuse a running server; the administrator test takes any free port. Before this, the release coordinator and a development run on the same Mac shared port 4177, so one could test the build the other was serving. That happened on 2026-12-23: a development run overlapped the coordinator's first check of `8bf715c`.
- The newer axe found accessible names that did not contain the visible text. Fixed: featured cards are now named by their own text, and comparison buttons keep the count as a separate word, so voice control can match what is on screen. No visual change.

**Verification**

- Type check, **58 JavaScript, 135 Python, six static, 170 public-browser (new Chromium, Firefox and WebKit) and one administrator test**, size limits, extraction without diffs and reproducible hashes all passed, the browser suite while the coordinator was running its own.
- Candidate release `4e2db218348c92173cfb06550b62286fafb78a55d3a625a1c9407bb5186d35a6` (**63 assets**).

**Remaining work**

- Merge, exact-main Astra review, signed deployment and live readback. Then pull requests three to five.

**References**

- [Accessibility rule: label and accessible name](https://dequeuniversity.com/rules/axe/4.14/label-content-name-mismatch)

## 2026-12-23 — Claude Code — Type and size checks before the relief map

**Outcome**

- First of five approved pull requests. All 18 browser modules now pass a strict TypeScript check (675 findings resolved with JSDoc, no emitted files). The check also exposed a line that tried to hide the SVG map through a property SVG elements do not have; the stylesheet already hides it, so the line was removed.
- Added first-view and review-evidence size limits. The first measurement showed the 30px header mark downloading a 477KB, 1024px PNG. Both pages now use the existing 192px icon (25KB), so the first view is about 449KB lighter with no visible change.
- The release gate would have failed on this Mac: the default `python3` no longer has `jsonschema`. The operations suite now selects a suitable installed interpreter or stops.

**Verification**

- Local gate parts all passed: type check, extraction and validation without diffs, **56 JavaScript, 135 Python, six static, 170 public-browser and one administrator test**, size limits and reproducible hashes.
- Candidate release `780e6b56132f18f6ec52e6c74ffb4c05a4f62ecb35155162571b2e67cc3a7d32` (**63 assets**).

**Remaining work**

- Merge, exact-main Astra review, signed deployment and live readback; the next entry records the result. Then pull requests two to five.

**References**

- [Performance budgets](../config/performance-budgets.v1.json)
- [Shared types](../src/types.d.ts)

## 2026-10-04 — Codex — Deliver the esports social thumbnail to Pages

**Outcome**

- Committed **1608d71**, pushed and merged [PR #35](https://github.com/taehyeonglim/2026-esports-landscape/pull/35) as **f3f44a9**. Main synchronized; merged implementation branch removed locally/remotely.
- The generated **1730×909 PNG** now serves as the shared social cover for homepage and research links, with page-specific static metadata and correct dimensions/alternative text. [Asset and exact prompt](../docs/social-preview.md).
- Exact-source Astra review genuinely approved all seven checks. Signed Pages deployment and independent crawler-style live readback succeeded; no release protection was bypassed.

**Verification**

- Local, independent-review and Actions gates passed: **48 JS, 135 Python, six static, 170 public-browser and one administrator test**, deterministic extraction and reproducible hashes.
- [Push CI 37172060781](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/37172060781) succeeded. [Signed run 37172209392](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/37172209392): build, release gate and deploy succeeded; coordinator recorded deployed.
- Live release `8c720f770470a4d01513c7662fa0bfae03e5e4ed3c88fdbfe16255765d968359` (**63 assets**); **five exact live file hashes matched**. Both HTML heads expose the intended sharing metadata without JavaScript, and the public PNG returns the correct MIME/dimensions.
- Manual 600×315 and 320×168 previews confirm title/year legibility and safe composition. Public-asset comparison changes only the PNG and two HTML files. Original 22 untracked copies, private drafts, dependencies, data/geometry and unrelated PR #16 remain preserved. Private evidence: `artifacts/social-thumbnail/`.

**Remaining work**

- No implementation delivery blocker. This NERV-only closeout changes no public artifact; its subsequent CI is separate from the completed deployment. Platform-specific preview caching/cropping is not independently certified.
- Existing operating-status and data-review backlog remains unchanged.

**References**

- [Production thumbnail](https://taehyeonglim.github.io/2026-esports-landscape/assets/social-preview-2026.png)
- [Asset notes and generation prompt](../docs/social-preview.md)
- [Signed release process](../docs/astra-release.md)

## 2026-10-04 — Codex — Create and verify the social share thumbnail

**Outcome**

- Generated one navy/cyan/lime **1730×909** PNG cover with large Korean title/year and a stylized illuminated Korean map. Saved as `assets/social-preview-2026.png`; [generation prompt and asset notes](../docs/social-preview.md) explain the decorative map treatment.
- Added server-rendered Open Graph and large-image card metadata to the homepage and research page. Each retains its own title, description and canonical URL; both share the new public image with true dimensions and alternative text.
- Public case data, interactive map geometry, styles, dependencies and release policy are unchanged. Original 22 copies, private workbench state and unrelated PR #16 are preserved.

**Verification**

- Complete local gate passed: **48 JS, 135 Python, six static, 170 browser and one administrator test**, deterministic extraction and reproducible release hashes.
- Both built HTML heads and published PNG were checked independently; all metadata, dimensions, asset hash and build inclusion match. Manual 600×315 and 320×168 previews remain legible and unclipped.
- Candidate release `8c720f770470a4d01513c7662fa0bfae03e5e4ed3c88fdbfe16255765d968359` (**63 assets**). Private evidence: original workspace `artifacts/social-thumbnail/`.

**Remaining work**

- Pre-merge record: commit/push/merge, exact-main Astra review and signed Pages deployment, live readback and final NERV closeout. Current live release is still `315722acb895598dd26debff04c89c8bcea78218d3b35a345c857b741e63400e`.

**References**

- [Social preview asset and generation prompt](../docs/social-preview.md)
- [Signed release process](../docs/astra-release.md)

## 2026-10-04 — Codex — Deliver refined map typography and the release-blocking filter fix

**Outcome**

- Typography **ab57226 → 140facd** ([PR #32](https://github.com/taehyeonglim/2026-esports-landscape/pull/32)) and school-level correction **ca3dd13 → e2db70f** ([PR #33](https://github.com/taehyeonglim/2026-esports-landscape/pull/33)) were committed, pushed and merged. Main synchronized; both implementation branches removed locally/remotely.
- Map labels now use Korean Pretendard Medium, a thin halo and lighter spaced tabular counts. The first release assessment blocked the existing school-level alias omission; the correction unifies filtering/URLs/research totals without changing archival values or merging mixed labels.
- Exact-source reassessment genuinely approved all seven checks. Signed Pages deployment and live readback completed; no release protection was bypassed.

**Verification**

- Local, independent-review and Actions gates passed: **48 JS, 135 Python, six static, 170 public-browser and one administrator test**, deterministic extraction and reproducible hashes.
- [Push CI 37169626916](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/37169626916) succeeded. [Signed run 37169830327](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/37169830327): build, release gate and deploy all succeeded; coordinator recorded deployed.
- Live release `315722acb895598dd26debff04c89c8bcea78218d3b35a345c857b741e63400e` (62 assets); **18 exact live file hashes matched**. Live desktop/mobile typography and high-school filtering, plus research `고 13건`, confirmed. Original 22 untracked copies retain baseline hashes.
- Evidence, including the actual rejection and subsequent approval, is backed up privately in `artifacts/map-typography/`. Archival data, geometry, dependencies, release policy, private drafts and unrelated PR #16 remain intact.

**Remaining work**

- No implementation delivery blocker. This NERV-only closeout changes no public artifact; subsequent documentation CI is separate. Operating-status and data-review backlog remains unchanged.

**References**

- [Production site](https://taehyeonglim.github.io/2026-esports-landscape/)
- [Map explorer and school-level contract](../docs/map-explorer.md)
- [Font source and checksum](../styles/fonts/SOURCES.txt)

## 2026-10-04 — Codex — Correct the school-level omission blocking typography delivery

**Outcome**

- Typography commit **ab57226** was pushed and merged as **140facd** through [PR #32](https://github.com/taehyeonglim/2026-esports-landscape/pull/32). Main was synchronized and the task branch removed locally/remotely.
- Its actual Astra assessment passed design but rejected usability: the existing `고` filter returned 7 cases and omitted 6 equivalent `고등학교` cases. The signed deploy was not dispatched; no review, receipt or policy was bypassed.
- A shared read-time alias mapping now unifies choices, matching, state, short/full shared URLs and research totals. All 13 high-school cases are included. Mixed/audience/unknown values and exact archival source records remain intact; font styling is unchanged.

**Verification**

- Combined release gate passed: **48 JS, 135 Python, six static, 170 public-browser and one administrator test**, deterministic extraction/release hashes. New regression passes in all five browsers and includes the formerly omitted case.
- Candidate release `315722acb895598dd26debff04c89c8bcea78218d3b35a345c857b741e63400e` (62 assets). Actual rejection and both verification generations are preserved privately in `artifacts/map-typography/`.
- [Typography push CI 37168866877](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/37168866877) succeeded. Prior live artifact remains release `34920dc148c612c49456bf0bb68efdd1a8d34f18cb78cb736f54270715898150`; new design is not yet deployed.

**Remaining work**

- Commit/push/merge this correction, run exact-main Astra reassessment and signed deployment, verify live assets and close out NERV. Original 22 untracked copies and unrelated PR #16 remain preserved.

**References**

- [School-level normalizer](../src/school-level.js)
- [Map explorer contract](../docs/map-explorer.md)
- [Signed release process](../docs/astra-release.md)

## 2026-10-04 — Codex — Refine map label typography

**Outcome**

- Replaced Korean system-font fallback on map labels with self-hosted Pretendard Medium; reduced bold weight/outline and gave document counts separate lighter/tabular styling and spacing. Selection still highlights both region and count.
- Added the unmodified official Korean font subset with upstream commit/checksum and existing OFL license. Data, geometry, other-page typography, dependencies and release policy are unchanged.

**Verification**

- Complete local release gate passed: 46 JS, 135 Python, six static, 165 public-browser and one administrator scenario; deterministic extraction and reproducible hashes.
- All 17 region names have native glyph coverage. Desktop/mobile manual checks and filter/zero/reset count assertions passed.
- Candidate release `0bc62020d1be1f67f10dfc0193dd201e4d88489ae1289c0ac3b2991c1e4e7c33` (61 assets). Evidence is backed up privately under original workspace `artifacts/map-typography/`; all 22 unrelated copies are preserved.

**Remaining work**

- Pre-merge record: commit/push/merge, exact-main Astra assessment and signed Pages deployment, live asset readback, main synchronization and NERV delivery closeout.

**References**

- [Font source and checksum](../styles/fonts/SOURCES.txt)
- [Signed release process](../docs/astra-release.md)

## 2026-10-04 — Codex — Deliver the fullscreen map workspace to Pages

**Outcome**

- Committed **eed4fc5**, pushed and merged [PR #30](https://github.com/taehyeonglim/2026-esports-landscape/pull/30) as **79d4c84**. Synchronized local main and removed the merged implementation branch locally/remotely.
- First viewport now presents the full map with an on-demand desktop drawer or expandable mobile bottom sheet. Transactional filters, direct URLs, map density, detail/source access and scroll/focus restoration are verified.
- Genuine Astra approval passed all seven checks. Signed Pages deployment and independent live verification completed. Public data, research assets, dependencies, release policy, original 22 untracked copies and unrelated PR #16 remain intact.

**Verification**

- Full local, independent-review and Actions gates passed: 46 JS, 135 Python, six static, 165 public-browser and one administrator test; deterministic extraction and reproducible hashes.
- [Push CI 37167550642](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/37167550642) succeeded. [Signed run 37167922215](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/37167922215): build, signature gate and deployment succeeded.
- Live release `34920dc148c612c49456bf0bb68efdd1a8d34f18cb78cb736f54270715898150`; 11 exact asset hashes matched. Live desktop/mobile inspection verified region selection, panel behavior/expansion, source link and detail return. QA is backed up privately in original workspace `artifacts/fullscreen-map/`.

**Remaining work**

- No implementation delivery blocker. This NERV-only closeout changes no reviewed public assets; subsequent documentation CI is separate. Existing operating-status and data-review work remains unchanged.

**References**

- [Production site](https://taehyeonglim.github.io/2026-esports-landscape/)
- [Map explorer contract](../docs/map-explorer.md)
- [Signed release process](../docs/astra-release.md)

## 2026-10-04 — Codex — Implement and verify the fullscreen map workspace

**Outcome**

- Rebuilt the first viewport around the map. Desktop uses a closed-by-default 400px results drawer; compact screens keep a map above an expandable half-height sheet, with full-height results on short screens. Summary/featured sections remain below.
- Filters now preview a draft and apply/cancel atomically. Preserved shareable URLs, selected density, source links, list scroll/focus and sheet expansion. SVG bounds include labels and leader lines.
- Preserved all public data/research assets, dependency and release policy, original 22 untracked files and unrelated discovery PR #16. Implementation uses an isolated worktree.

**Verification**

- Complete `CI=1 npm run verify:release`: 46 JS, 135 Python, six static, 165 public-browser and one administrator test passed; deterministic extraction/release hashes passed.
- Manual desktop/mobile inspection and automated six-width/landscape checks cover canvas size, map containment, drawers/sheets, filters, detail/source access, URL navigation, focus restoration, independent scrolling, errors, accessibility and reduced motion.
- Candidate release `34920dc148c612c49456bf0bb68efdd1a8d34f18cb78cb736f54270715898150` (60 assets); original untracked hashes unchanged.

**Remaining work**

- Pre-merge record: commit/push/merge the task branch, obtain exact-main Astra approval and signed Pages deployment, verify live assets and complete NERV delivery closeout.
- Existing operating-status and data-review backlog remains separate.

**References**

- [Map explorer contract](../docs/map-explorer.md)
- [Signed release process](../docs/astra-release.md)

## 2026-10-04 — Codex — Deliver the esports broadcast design to Pages

**Outcome**

- Committed **8b1f935**, pushed and merged [PR #28](https://github.com/taehyeonglim/2026-esports-landscape/pull/28) as **7a7cb18**. Synchronized local main and removed the merged implementation branch locally/remotely.
- Home and research now share the black/navy broadcast design with cyan/lime accents. Genuine Astra review approved all seven checks; signed Pages delivery and live confirmation completed.
- Preserved all public data, 83-case/160-reference partition, URL and uncertainty contracts, dependency/release policy, original 22 untracked files, private drafts and unrelated PR #16. QA evidence is backed up privately in the original workspace.

**Verification**

- Full local, independent-review and Actions gates passed: 45 JS, 135 Python, six static, 150 public-browser and one administrator scenario; deterministic extraction and reproducible hashes.
- [Push CI 37165954495](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/37165954495) passed its build. [Signed run 37166166213](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/37166166213): build, signature gate and deployment succeeded.
- Live release `dc321c1d6f13c9e664caf6fa985d6c8338c3c16d580356f759161bb8cb2a6553`; 11 exact asset hashes matched. Live desktop/mobile checks confirmed the design, count, selection, detail/source link and research page.

**Remaining work**

- No delivery blocker. This NERV-only closeout changes no reviewed public assets. Existing operating-status and school-level normalization work remains separate.

**References**

- [Production site](https://taehyeonglim.github.io/2026-esports-landscape/)
- [Public UI contract](../docs/map-explorer.md)
- [Signed release process](../docs/astra-release.md)

## 2026-10-04 — Codex — Implement and verify the esports broadcast design

**Outcome**

- Replaced the public site's light workspace with shared black/navy panels, cyan navigation, lime selections and amber review status. Restyled the compact title/stat band, tactical map, case cards, comparison, summary/featured cards and research page using existing fonts/logo and CSS/SVG decoration.
- Preserved URL/data contracts, 83-case/160-reference partition, factual uncertainty and release policy. Map selection retains density colors, including zero cases. Fixed immediate detail positioning after the taller title exposed a delayed-frame source-visibility regression.
- Preserved the original 22 untracked workspace copies, private workbench drafts and unrelated PR #16. Work was isolated outside the synchronized Documents folder.

**Verification**

- Full `npm run verify:release`: 45 JS, 135 Python, six static, 150 public-browser and one administrator scenario; deterministic extraction and reproducible hashes passed. U4 passed three targeted repetitions after the fix.
- Desktop/mobile visual review and six responsive widths covered map, search, details/source links, filter sheet, comparison, empty results and research. Accessibility and reduced-motion checks passed in five browser projects.
- Candidate release: `dc321c1d6f13c9e664caf6fa985d6c8338c3c16d580356f759161bb8cb2a6553` (60 assets). No data, dependencies or media assets changed.

**Remaining work**

- Pre-merge record: push/merge the task branch, obtain a genuine exact-main Astra review and signed Pages delivery, then verify live assets and update this handoff. No deployment success is claimed here.
- Existing data-review backlog remains separate.

**References**

- [Public UI contract](../docs/map-explorer.md)
- [Shared design tokens](../styles/tokens.css)
- [Signed release process](../docs/astra-release.md)

## 2026-10-04 — Codex — Deliver the October data refresh to Pages

**Outcome**

- Committed **29e6428**, pushed and merged [PR #26](https://github.com/taehyeonglim/2026-esports-landscape/pull/26) as **be4806c**. Synchronized local main and removed the merged task branch locally/remotely.
- Genuine Astra review approved all seven checks. Signed Pages delivery now serves **83 cases**, **243 archival records**, **246 sources** and cutoff **2026-10-04**. Every operational status remains `needs_review`; five candidates remain pending.
- Preserved the original 22 untracked copies byte-for-byte, the 235 private drafts and unrelated PR #16. Backed up the task's approval database and verification evidence privately before worktree cleanup.

**Verification**

- Full release gate passed locally, independently and in Actions: 45 JS, 135 Python, six static, 150 public-browser and one administrator scenario; deterministic extraction and reproducible release hashes.
- [Signed run 37163915208](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/37163915208): build, signature gate and deployment succeeded. [Push CI 37163694221](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/37163694221) passed its build.
- Live release `eff4117b2ad726ad5efa2a10d2f97383f074f152e7f8293db72fe6eb2e5c13b3`; exact home/research/data/app/CSS hashes matched. Live browser confirmed the new case, count, date and source link.

**Remaining work**

- No delivery blocker. Resolve five deferred candidates and review actual operating status; 109 data gaps and 45 unknown scopes remain.
- Astra's nonblocking school-level label normalization finding is recorded in status. This documentation-only closeout does not change the reviewed release assets.

**References**

- [Approved October batch](../reports/2026-10-04-refresh.v1.json)
- [Production site](https://taehyeonglim.github.io/2026-esports-landscape/)
- [Signed release process](../docs/astra-release.md)

## 2026-10-04 — Codex — Apply owner-approved October data refresh

**Outcome**

- Applied the explicitly approved eight new school event cases and two existing-program updates: **75→83 cases**, **235→243 archival records**, **246 sources**, cutoff **2026-10-04**. Preserved the 160 excluded references, original notes and every `needs_review` operational status.
- Added exact-host site evidence authorities without extending the protected 18-publisher registry, added an official KeSPA discovery surface, and fixed KST review dates. Candidate ledger is 195 URLs: 13 accepted, 97 duplicate, 80 rejected and five pending.
- Preserved the original workspace's 22 untracked copies, private 235-draft workbench and unrelated discovery PR #16.

**Verification**

- Full release gate: 45 JS, 135 Python, six static, 150 public browser and one administrator scenario; deterministic extraction and reproducible hashes passed.
- Desktop/mobile inspection verified a newly added case's source link, dates and uncertainty. Exact proposal/approval comparison passed; 233 existing records and all 160 reference records are unchanged. Updated an obsolete Jeju-count regression before the complete passing rerun.

**Remaining work**

- Pre-merge record: push/merge the branch, obtain a genuine exact-main Astra assessment and signed Pages deployment, then record actual run/live hashes. This entry does not claim the new batch is deployed.
- Five deferred candidates, operating-status checks, 109 data gaps and 45 unknown scopes remain.

**References**

- [October batch and deferred reasons](../reports/2026-10-04-refresh.v1.json)
- [Approved reviews](../data/approved-reviews.v1.json)
- [Review workbench](../docs/review-workbench.md)

## 2026-10-04 — Codex — Deliver the map-first explorer to Pages

**Outcome**

- Committed as **b637103**, pushed and merged [PR #24](https://github.com/taehyeonglim/2026-esports-landscape/pull/24) as **373d541**. Synchronized local main and removed the merged task branch.
- Genuine Astra review approved all seven checks with no blockers. Signed Pages delivery and live verification completed; no human approval or factual-status changes were invented.
- Original workspace's 22 untracked copies, private workbench data and unrelated discovery PR #16 were preserved.

**Verification**

- Full gate passed: 45 JS, 131 Python, six static contracts, 150 public browser, one administrator, deterministic extraction and reproducible release hashes.
- [Signed run 37161681814](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/37161681814): build, release gate and deployment succeeded. [Push CI](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/37161432558) also passed its build.
- Live release `3ed0917ed68d48f7b2663af1bab66a21480285558c903e9e4300ebdb7db520eb`; exact hashes matched home, research, data, app JS and main CSS. Live map selection returned the expected Seoul cases.

**Remaining work**

- No implementation delivery blocker. Existing operating-status review, 109 data gaps and 45 unknown scopes remain separate priorities.
- This NERV/README closeout records the completed release without changing its public assets. Keep the existing signed gate and preserve the workspace copies.

**References**

- [Implementation PR #24](https://github.com/taehyeonglim/2026-esports-landscape/pull/24)
- [Production site](https://taehyeonglim.github.io/2026-esports-landscape/)
- [Map explorer contract](../docs/map-explorer.md)

## 2026-10-04 — Codex — Implement and verify the map-first explorer

**Outcome**

- Rebuilt home around a desktop map/results split and compact map/list switching below 1024px. Filtered map counts retain a fixed scale and a separate zero state; region labels and 17 accessible buttons select results.
- Details retain the desktop map, expose sources before extra metadata, preserve full case limitations in a disclosure and restore list scroll/focus. Added empty-result recovery, data retry and pending-search cancellation.
- Preserved existing URLs, 75-case/160-reference partition, all factual statuses, public data and release authorization. Original workspace's 22 untracked copies remain untouched.

**Verification**

- `npm run verify:release`: 45 JS, 131 Python, six static, 150 public-browser and one administrator scenario passed; deterministic extraction and reproducible release hashes passed.
- Desktop and compact visual inspection covered map, results, details/source links and empty states. WebKit/iOS label hit targets and debounced-query reset have regression coverage; no human study approval is claimed.
- Candidate release: `3ed0917ed68d48f7b2663af1bab66a21480285558c903e9e4300ebdb7db520eb`.

**Remaining work**

- This is the pre-merge verification record. Push/merge the task branch, run exact-main Astra assessment and signed deployment, then record actual CI/live readback.
- Existing factual-review backlog, private drafts and unrelated discovery PR #16 remain unchanged.

**References**

- [Map explorer contract](../docs/map-explorer.md)
- [Browser scenarios](../tests/browser.e2e.mjs)
- [Signed release process](../docs/astra-release.md)

## 2026-09-05 — Codex — Deliver genuine Astra-approved automatic Pages deployment

**Outcome**

- Implemented and installed the local GPT-6 Astra → signed receipt → independent Actions build/gate → Pages deployment pipeline through PRs #19–#22. All implementation branches were pushed and merged; local main synchronized.
- Real reviews found and blocked defects. Corrected filter reset, stale typology, missing limitations, unsupported reference/duplicate aggregation and Linux iOS first-result visibility before final approval.
- Final deployed source **828366c19dd842e9fce2aa369842afd3d18f3949**; Astra **7/7 approved**; no human approval or owner override fabricated.

**Verification**

- [Run 33969332429](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/33969332429): build, signed gate and deployment all succeeded. Live release ID and exact home/research/data hashes matched.
- Full local and remote release verification: 43 JS, 131 Python, six static contracts, 120 public browser and one administrator scenario, plus reproducibility checks.
- Scheduler enabled at 15-minute intervals; public key registered, credentials/private key remain local. Existing Pages branch protection preserved.

**Remaining work**

- Mac must remain awake/online with valid Codex/GitHub sessions. Future rejection or verification errors stop deployment; inspect local status/review artifacts and fix the source.
- All operating statuses remain unverified. Preserve 235 archival records, count 75 case records, and treat 160 reference anchors separately.
- Unrelated PR #16, 22 user workspace copies and private workbench drafts are preserved. This coordination-only closeout does not change public release assets; its CI is tracked in Actions.

**References**

- [Deployment run](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/33969332429)
- [AI release guide](../docs/astra-release.md)
- [Latest implementation PR #22](https://github.com/taehyeonglim/2026-esports-landscape/pull/22)

## 2026-09-05 — Codex — Fix independent Linux mobile gate after Astra approval

**Outcome**

- Third actual Astra review approved all seven checks for `97bdd79` (PR #21). The coordinator signed and dispatched run 33968760867.
- Independent push CI 33968581254 caught an iOS-WebKit viewport regression (first card 674.15625px versus 664px viewport). Cancelled the signed dispatch before deployment; no approval bypass or deployment success is claimed.
- Shortened hero/disclosure copy to restore first-result visibility without weakening the test. Reconciled README statistics with 75 cases and 160 archival references.

**Verification**

- Full local suite passed: 43 JS, 131 Python, 6 static, 120 public browser, 1 administrator, reproducibility. New source requires a fresh model receipt and Linux validation.

**Remaining work**

- Merge correction, run the automatic review again, and confirm actual deployment and live hashes.

**References**

- [Failed independent build](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/33968581254)
- [Cancelled signed dispatch](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/33968760867)

## 2026-09-05 — Codex — Separate unsupported reference anchors after Astra rejection

**Outcome**

- Second real Astra review rejected the `32aa258` release. It found unsupported regional participation anchors, duplicate Gunsan event counting, and scope/coordinate conflation; no signed dispatch occurred.
- Preserve the 235-record archival graph and IDs, but exclude all 160 legacy regional display anchors from case search/comparison/map aggregates. Research explicitly separates those references; case count is 75. Coordinate eligibility is 23, with five additional regional cases lacking coordinates.
- Update U2/U3 automation targets to case records; retain pending human approval. No operational facts were approved.

**Verification**

- Full release verification passed: 43 JS, 131 Python, 6 static, 120 public browser, 1 administrator, reproducible hashes. Reference partition, duplicate exclusion and off-map regression scenarios passed.

**Remaining work**

- Merge this correction and obtain a fresh model verdict before deployment. Earlier push build success is not deployment success.

**References**

- [Partition policy and automation](../docs/astra-release.md)
- [Public record projection](../src/record-scope.js)

## 2026-09-05 — Codex — Fix defects found by the first real Astra review

**Outcome**

- PR #19 merged as `894488c`; scheduler installed with local credentials and signing key, public key registered in GitHub. First actual Astra review rejected the release and correctly produced no deployment dispatch.
- Addressed three concrete findings: review-filter reset, stale research typology counts, and missing case-level evidence limitations. Improved screenshot readability and added regressions.

**Verification**

- Complete local release gate passed: 42 JS, 131 Python, 6 static, 115 public-browser, 1 administrator, reproducible hashes.
- Push CI 33967255150 passed build and skipped deployment as designed.

**Remaining work**

- Merge this fix, update the local coordinator, and obtain a new model verdict. No new successful deployment is claimed yet.

**References**

- [Automation PR #19](https://github.com/taehyeonglim/2026-esports-landscape/pull/19)
- [AI release operation](../docs/astra-release.md)

## 2026-09-05 — Codex — Add owner-delegated GPT-6 Astra release gate

**Outcome**

- Implemented local GPT-6 Astra review and signed release dispatch, a trusted Actions verification gate, and macOS scheduler installer. Preserved human study fixtures and all factual review statuses.
- AI review authority is explicit in policy; no fallback approval on model, test, signature, or artifact failure. Credentials and signing key stay local.

**Verification**

- Actual Astra CLI structured-output probe succeeded. Complete release suite passed (41 JS, 129 Python, 6 static, 110 public browser, 1 administrator); two new runner fail-closed tests and workflow checks passed, as did updated reproducibility checks.

**Remaining work**

- This pre-merge snapshot does not claim deployment. Merge, local scheduler installation, real model assessment and Pages readback follow.
- Original workspace copies and unrelated discovery PR #16 are preserved.

**References**

- [AI release operation](../docs/astra-release.md)
- [Release policy](../config/astra-review-policy.v1.json)

## 2026-09-05 — Codex — Deliver review workbench and preserve workspace copies

**Outcome**

- Committed implementation as `77bd4fc`, pushed and squash-merged [PR #17](https://github.com/taehyeonglim/2026-esports-landscape/pull/17) as `116a5e2`; synchronized local main with origin/main and deleted the merged implementation branch.
- Preserved 22 untracked numbered copies observed after synchronization, including 13 extra GeoJSONs. Their origin is unverified. Use a clean checkout rather than in-place extraction until the copies are reconciled.

**Verification**

- Final complete local release gate passed (30 JavaScript, 129 Python, 6 static, 110 public-browser, 1 administrator scenarios and reproducible release hashes).
- Post-merge data validation and 30 JavaScript tests passed in a clean checkout of `116a5e2`.

**Remaining work**

- Human fact review of the 30-case pilot and remaining 205 cases remains pending. Link reachability and unapproved drafts are not fact approvals.
- Remote run 33965821923 passed build/full verification, failed the AC01 human approval gate (`AC01 human approval is not approved`), and skipped deploy. No owner override was invoked.

**References**

- [Implementation PR #17](https://github.com/taehyeonglim/2026-esports-landscape/pull/17)
- [Implementation CI run](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/33965821923)

## 2026-09-05 — Codex — Implement the local review and refresh workbench

**Outcome**

- Added deterministic approved corrections/admissions, registered official-source and PII checks, local SQLite review UI/API, proposal export, conservative event suggestions, and six institutional discovery surfaces.
- Added public review-date disclosure and shareable evidence-review filtering. Preserved all 235 public statuses and the existing data cutoff.
- Prepared 235 unapproved local drafts from bounded source checks. 153 entries had a fetched source; 82 require alternative source retrieval. These are not completed human fact reviews.

**Verification**

- Complete release verification passed: JavaScript 30, Python 129, static contracts 6, public browser scenarios 110, administrator scenario 1. Reproducible extraction/build/hash checks and diff hygiene passed.
- Existing untracked user files and unrelated discovery PR #16 were preserved.

**Remaining work**

- Deliver implementation branch through PR merge and record remote CI. Human fact review of the pilot and remaining entries is pending. Existing human deployment approvals remain pending; no override or successful deployment is claimed.

**References**

- [Review operations](../docs/review-workbench.md)
- [Rollout aggregate](../reports/review-rollout.v1.json)

## 2026-08-20 — Codex — Explain current data status in README

**Outcome**

- Added a README current-state summary covering 235 public cases, the 2026-07-29 data cutoff, 179 discovery candidates, the latest review result, and the 2026-08-20 deployment.
- Explained why discovery PRs and deployments do not automatically advance the public data date.
- Documented candidate decision semantics, PR #12's 41-candidate outcome, current RSS/article bias, and five concrete discovery improvements.

**Verification**

- Reconciled all README counts and dates against `data/site.v3.json`, `data/additions.v1.json`, and both discovery ledgers.
- Data validation passed; `git diff --check` passed.

**References**

- [GitHub PR #15](https://github.com/taehyeonglim/2026-esports-landscape/pull/15)

## 2026-08-20 — Codex — Deploy main through repository-owner override

**Outcome**

- Dispatched the audited GitHub Pages repository-owner override for `f5c03ae032a9` after the owner's explicit deployment instruction.
- Kept AC01, usability, design, and browser approval fixtures recorded as pending; the override did not represent them as approved.
- Successfully deployed the complete atomic Pages artifact in run 32314397324.

**Verification**

- Complete release verification, manifest verification, artifact upload, owner-override gate, and Pages deployment all passed.
- Home and research routes returned 200; the contract 404 route returned 404.
- Live JSON and release manifest returned `application/json`; the live `data/site.v3.json` SHA-256 matched the repository file.

**References**

- [GitHub Actions run 32314397324](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/32314397324)
- [Production site](https://taehyeonglim.github.io/2026-esports-landscape/)

## 2026-08-20 — Codex — Review weekly discovery PR #12

**Outcome**

- Reviewed all 41 new discovery candidates against the current public dataset, source policy, refreshed RSS metadata, and available official sources.
- Classified 22 repeated reports of already represented events/programs as duplicate and rejected 19 out-of-scope or media-only candidates.
- Final candidate ledger: 2 accepted, 97 duplicate, 80 rejected, and 0 needs-review.
- Added no public entries because no candidate-linked new case met the official-source admission standard; `data/site.v3.json` remains at 235 entries.

**Verification**

- Data validation passed for the deterministic 235-entry, 17-region graph.
- JavaScript tests: 26/26 passed.
- Python tests: 119/119 passed.
- `git diff --check` passed.

**References**

- Squash-merged [GitHub PR #12](https://github.com/taehyeonglim/2026-esports-landscape/pull/12) as `3e1a690fd415`.
- [Post-merge run 32313375605](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/32313375605) passed the complete build and release verification; the human gate failed closed and deployment was skipped because AC01 remains pending.

## 2026-08-16 — Codex — Diagnose the July 29 public data date

**Outcome**

- Confirmed that `자료 반영일` represents the public dataset cutoff sourced from `data/additions.v1.json.updated_at`, not a Git, review, build, or deploy timestamp.
- Confirmed that PR #9 changed only discovery ledgers and admitted no new public entries, so the cutoff remained 2026-07-29.
- Confirmed that the live Pages JSON is byte-identical to the current repository `data/site.v3.json` and contains the same date and 235-entry count.
- Confirmed that the last successful production deployment is [run 30446302924](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/30446302924) from 2026-07-29; later builds are stopped at the pending AC01 human gate.

**Verification**

- Traced the value through `data/additions.v1.json` → `scripts/extract-data.mjs` → `data/site.v3.json` → `src/app.js`.
- Compared SHA-256 hashes of the live and local `data/site.v3.json`; they match exactly.
- Reviewed Git history for the last public-data change and GitHub Actions history for the last successful Pages deployment.

**Publication path**

- Task branch: `agent/document-data-date`.
- Ready-for-merge [PR #11](https://github.com/taehyeonglim/2026-esports-landscape/pull/11) carries this diagnosis to `main`.

## 2026-08-16 — Codex — Make NERV delivery a mandatory closeout routine

**Outcome**

- Recorded the owner's standing instruction that Codex must not end project work before completing the NERV handoff and commit → push → PR merge → main synchronization routine.
- Added explicit blocked-delivery behavior so authentication, verification, conflicts, human input, and policy gates are reported rather than bypassed.
- Kept the exception limited to purely conversational/read-only turns with no durable project decision; no empty commit is required in that case.

**Verification**

- Reconciled the rule across `AGENTS.md`, `NERV/README.md`, and `NERV/PROJECT_STATUS.md`.
- Preserved the two pre-existing untracked user files and excluded them from delivery scope.

**Publication path**

- Task branch: `agent/enforce-nerv-closeout`.
- Ready-for-merge [PR #10](https://github.com/taehyeonglim/2026-esports-landscape/pull/10) carries this closeout rule to `main`.

## 2026-08-16 — Codex — Establish shared NERV handoff

**Outcome**

- Added the repository-local `NERV/` briefing surface for Codex, Claude Code, and human maintainers.
- Added root `AGENTS.md` so future Codex work refreshes the status and log after material changes.
- Added root `CLAUDE.md` so Claude Code reads NERV at task start and contributes the same handoff on completion.

**Verification**

- Checked that all new relative links resolve to existing repository files.
- Reconciled status figures directly from current JSON data, Git, and GitHub Actions state.
- Confirmed against the official Claude Code memory documentation that project-root `CLAUDE.md` loads at session start and supports `@path` imports.
- Preserved the two pre-existing untracked user files documented in `PROJECT_STATUS.md`.

**Publication**

- Committed and pushed to `main` as [`f473e4bfe3ce`](https://github.com/taehyeonglim/2026-esports-landscape/commit/f473e4bfe3ce18243e5a3f7dce387f124219421e).
- The full build passed in [run 31931308376](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/31931308376); deployment was skipped at the pending AC01 human gate.

## 2026-08-16 — Codex — Review and merge weekly discovery PR #9

**Outcome**

- Reviewed 101 pending discovery candidates: 50 duplicate and 51 rejected.
- Final candidate ledger: 2 accepted, 75 duplicate, 61 rejected, and 0 needs-review.
- Updated only `data/discovery/candidates.v1.json` and `data/discovery/seen.v1.json`; public site data was unchanged.
- Squash-merged [PR #9](https://github.com/taehyeonglim/2026-esports-landscape/pull/9) to main as `88d9d25a8c75` and removed its automation branch.

**Verification**

- Data validation passed.
- JavaScript tests: 26/26 passed.
- Python tests: 119/119 passed.
- [Post-merge run 31930460697](https://github.com/taehyeonglim/2026-esports-landscape/actions/runs/31930460697) passed the complete build/release verification and artifact upload.

**Blocked release state**

- Production deploy was skipped because AC01 human approval remains pending. This was the intended fail-closed policy result.

---

## Entry template

```markdown
## YYYY-MM-DD — Agent/person — Short task name

**Outcome**

- What was completed and where.

**Verification**

- Exact tests, checks, or external-state confirmation.

**Remaining / blocked**

- Concrete next work or named blocker. Omit when none.

**References**

- Commit, PR, run, issue, or canonical file links.
```
