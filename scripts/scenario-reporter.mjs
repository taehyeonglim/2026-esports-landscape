// Browser test results for a reader with limited room: every scenario once, under what happened in each browser.
// The release reviewer reads this log, and scripts/check-budgets.mjs keeps room for it.
const HAPPENED = { expected: "passed", flaky: "passed on a retry", unexpected: "failed" };
/** After a failure, Playwright also counts the rest of a group as skipped; no test asked for that. */
const happened = (test) => HAPPENED[test.outcome()] ?? (test.expectedStatus === "skipped" ? "skipped" : "did not run");

const grouped = (pairs) => {
  const groups = new Map();
  for (const [key, value] of pairs) groups.set(key, [...(groups.get(key) ?? []), value]);
  return [...groups];
};

/** @param {import("@playwright/test/reporter").TestCase[]} tests */
export function scenarioLines(tests) {
  const runs = tests.map((test) => {
    const [, browser, file, ...title] = test.titlePath();
    return [JSON.stringify([file, title.join(" › ")]), [happened(test), browser]];
  });
  const scenarios = grouped(runs).map(([scenario, results]) => {
    const [file, title] = JSON.parse(scenario);
    return [`${file}: ${grouped(results).map(([result, browsers]) => `${result} in ${browsers.join(", ")}`).join("; ")}`, `  ${title}`];
  });
  return grouped(scenarios).flatMap(([results, titles]) => [results, ...titles]);
}

export default class ScenarioReporter {
  onBegin(_config, suite) {
    this.suite = suite;
  }

  onEnd() {
    console.log(`\n${scenarioLines(this.suite.allTests()).join("\n")}`);
  }
}
