// Turns the benchmarks' lines of JSON into a Markdown table, and checks that they agree.
import { readFileSync } from "node:fs";
const rows = readFileSync(0, "utf8").trim().split("\n").map((line) => JSON.parse(line));
const libraries = [...new Set(rows.map((row) => row.library))];
console.log(`| | ${libraries.join(" | ")} |\n|---|${"---:|".repeat(libraries.length)}`);
for (const what of new Set(rows.map((row) => row.what))) {
  const same = rows.filter((row) => row.what === what);
  const [first] = same;
  // Libraries round differently, so distance sums may differ in the last digits.
  if (same.some((row) => Math.abs(row.check - first.check) > Math.abs(first.check) * 1e-4)) {
    console.error(`${what}: the libraries disagree`, same);
    process.exitCode = 1;
  }
  console.log(`| ${what} | ${libraries.map((l) => `${Math.round(same.find((r) => r.library === l).ms)} ms`).join(" | ")} |`);
}
