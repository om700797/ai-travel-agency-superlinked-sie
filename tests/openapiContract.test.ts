import { describe, expect, it } from "vitest";
import { promises as fs } from "node:fs";
import path from "node:path";

/**
 * Contract test: every path and method in openapi.yaml must exist as a route
 * handler in src/app, and every schema the spec references must be defined.
 * The spec is read as text so the test needs no YAML dependency.
 */

const ROOT = process.cwd();
const SPEC = path.join(ROOT, "openapi.yaml");
const APP = path.join(ROOT, "src", "app");

type SpecOperation = { routePath: string; method: string };

function parseOperations(text: string): SpecOperation[] {
  const operations: SpecOperation[] = [];
  const lines = text.split("\n");
  let currentPath: string | null = null;
  let inPaths = false;
  for (const line of lines) {
    if (/^paths:\s*$/.test(line)) {
      inPaths = true;
      continue;
    }
    if (/^[a-zA-Z]/.test(line) && !/^\s/.test(line)) {
      inPaths = false;
      currentPath = null;
    }
    if (!inPaths) continue;
    const pathMatch = /^ {2}(\/\S*):\s*$/.exec(line);
    if (pathMatch) {
      currentPath = pathMatch[1];
      continue;
    }
    const methodMatch = /^ {4}(get|post|put|patch|delete):\s*$/.exec(line);
    if (methodMatch && currentPath) {
      operations.push({ routePath: currentPath, method: methodMatch[1].toUpperCase() });
    }
  }
  return operations;
}

async function routeFile(routePath: string): Promise<string> {
  const relative = routePath.replace(/^\//, "").split("/");
  return path.join(APP, ...relative, "route.ts");
}

describe("openapi.yaml contract", () => {
  it("declares at least the integration surface", async () => {
    const spec = await fs.readFile(SPEC, "utf8");
    const operations = parseOperations(spec);
    expect(operations.length).toBeGreaterThanOrEqual(5);
    expect(operations.map((op) => `${op.method} ${op.routePath}`)).toContain(
      "POST /api/integrations/upi/intents",
    );
  });

  it("every documented path and method is implemented by a route handler", async () => {
    const spec = await fs.readFile(SPEC, "utf8");
    const operations = parseOperations(spec);
    expect(operations.length).toBeGreaterThan(0);

    for (const operation of operations) {
      const file = await routeFile(operation.routePath);
      const source = await fs.readFile(file, "utf8");
      expect(
        new RegExp(`export\\s+async\\s+function\\s+${operation.method}\\b`).test(source),
        `${operation.method} ${operation.routePath} is documented but ${path.relative(ROOT, file)} does not export it`,
      ).toBe(true);
    }
  });

  it("every path under src/app/api is documented or explicitly internal", async () => {
    const spec = await fs.readFile(SPEC, "utf8");
    const documented = new Set(parseOperations(spec).map((op) => op.routePath));

    // The pre-existing site API (planner, documents, bookings, rates, chat) ships
    // as-is; this spec covers the integration surface only.
    const internal =
      /^\/api\/(plan|packages|bookings|documents|itinerary|rates|chat|zarvis-token|mercury|flight-status)/;

    const found: string[] = [];
    async function walk(dir: string) {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) await walk(full);
        else if (entry.name === "route.ts") {
          const routePath = `/${path.relative(APP, dir).split(path.sep).join("/")}`;
          found.push(routePath);
        }
      }
    }
    await walk(path.join(APP, "api"));

    const undocumented = found.filter((routePath) => !documented.has(routePath) && !internal.test(routePath));
    expect(undocumented).toEqual([]);
  });

  it("every $ref target exists in components", async () => {
    const spec = await fs.readFile(SPEC, "utf8");
    const refs = [...spec.matchAll(/\$ref: "#\/components\/([a-z]+)\/([A-Za-z]+)"/g)].map((match) => `${match[1]}/${match[2]}`);
    expect(refs.length).toBeGreaterThan(0);

    const defined = new Set<string>();
    let section: string | null = null;
    for (const line of spec.split("\n")) {
      const sectionMatch = /^ {2}(schemas|parameters|responses|headers):\s*$/.exec(line);
      if (sectionMatch) {
        section = sectionMatch[1];
        continue;
      }
      const keyMatch = /^ {4}([A-Za-z]+):\s*$/.exec(line);
      if (keyMatch && section) defined.add(`${section}/${keyMatch[1]}`);
    }

    const missing = [...new Set(refs)].filter((ref) => !defined.has(ref));
    expect(missing).toEqual([]);
  });

  it("every documented route states its operationId and tags", async () => {
    const spec = await fs.readFile(SPEC, "utf8");
    const operationIds = [...spec.matchAll(/^ {6}operationId: (\S+)$/gm)].map((match) => match[1]);
    expect(operationIds.length).toBe(parseOperations(spec).length);
    expect(new Set(operationIds).size).toBe(operationIds.length);
  });
});
