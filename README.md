# Defence Bench

[Open the calculator](https://coolcode.ca/defencebench/) · [CoolCode](https://coolcode.ca/) · By Jeffrey Dyer

<!-- coolcode:guide -->
Choose “2035 shares” and switch to “Core only”. The dollar total falls while the gap stays the same because both sides drop the same 1.5 percentage points. Select another GDP year to see what that gap would have meant then.
<!-- /coolcode:guide -->

Each slider moves in hundredths of a percentage point. The baseline represents combined spending in the comparison scenario. [Try a one-point change](https://coolcode.ca/defencebench/#year=2025&core=3&security=0&base=2). Historical bars use constant shares across the selected GDP series. The exact table and CSV show dollar amounts before display rounding. When a source revision is saved, the release menu lets you recover the previous calculation.

## Interpretation and provenance

[Statistics Canada table 36-10-0699-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3610069901) supplies annual GDP at market prices in millions of current Canadian dollars, expenditure-based series v1592185792 from 1981. One basis point equals the published millions multiplied by 100 dollars. The combined scenario minus the comparison baseline gives the signed difference. Calendar years and historical nominal dollars allow inflation to influence comparisons. The chart does not track actual military expenditures.

The [February 5, 2026 PBO analysis](https://www.pbo-dpb.ca/en/publications/RP-2526-022-S--fiscal-implications-meeting-nato-5-commitment--repercussions-financieres-atteinte-cible-5-otan) supplies the 2035 endpoint assumptions. Applying the endpoint to one historical GDP year gives an illustration. The PBO’s own path, projected GDP, fiscal-year accounting and cash costs are distinct. The calculator makes no NATO eligibility or budget allocation judgments. The defaults are editable and the permitted slider ranges extend above the pledge for experimentation.

The [release archive](https://coolcode.ca/defencebench/gdp.json) preserves the published release date, collection date, ZIP digest and complete nominal series per observed revision. Checks use the table’s stated release date. Calculations and CSV generation stay in the browser. Scenario links include shares, year and a release identifier in the URL fragment. CoolCode’s counter receives the tool ID. Source links visit the publishers. Adapted under the [Statistics Canada Open Licence](https://www.statcan.gc.ca/en/reference/licence). The local font licence is in web/body-OFL.txt.

## Expand or customize

1. Edit sources.json. Append a preset such as `{"name":"Three points","core":2.6,"security":0.4,"base":2}` to presets. Edit limits for the maximum percentages. Keep presets within the limits. Set the initial scenario by placing it first. The source settings and validation checks should change together if Statistics Canada replaces the vector.
2. Run the monthly refresh from the repository root. It collects the table page and complete ZIP, checks definitions, values, years and chronology, and replaces web/gdp.json only on success. The offline build can use the existing archive directly.
3. Run the test suites and preview the build.

```sh
python3 scripts/refresh.py
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py
python3 -m http.server 8000 --directory dist
```

4. Commit source and web/gdp.json, keeping dist/ untracked. For Jeffrey Dyer verify both author and committer emails are 911357+jsdyer@users.noreply.github.com. Push reviewed changes to main and verify the Pages deployment and public archive. Keep the monthly collector manually dispatchable and listed in the schedule guard and independent Linux watchdog. Check both the top-level checked date and latest release.
5. Follow the [CoolCode lifecycle](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md). Sync tool.json into the hub catalogue and run `python3 scripts/sync_guides.py --tool defencebench` there before regenerating the README. Verify routing, sitemap and monitoring. Preserve the final navigation pass after HTML generation.

The collector reads the release timestamp from the [Statistics Canada table directory](https://www150.statcan.gc.ca/t1/wds/rest/getAllCubesListLite) and verifies that the last calendar year agrees with the downloaded CSV. This keeps the release date independent of the interactive table page.
