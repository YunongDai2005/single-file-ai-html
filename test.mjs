import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const read = name => readFileSync(new URL(name, import.meta.url), "utf8");
const html = read("index.html");
const script = html.match(/<script>([\s\S]+?)<\/script>/)[1];
const publicOrigin = "https://yunongdai2005.github.io";
const path = "/single-file-ai-html/";
const base = publicOrigin + path;
const fallback = { version: "v1", scene: "film", tentative: "park", unclaimed: "flag" };
const labels = { film: ["pledge", "maybe", "open"], table: ["quest", "rumor", "unclear"] };
const starter = [
  "We need a poster for Friday's screening.",
  "Sam: I might be able to draft the poster after lab.",
  "Maya: I'll bring the projector adapter."
];
const plain = value => structuredClone(value); // Compare objects from the script's realm.
const core = runInNewContext(script.split("// Browser controls.")[0] + `
  ({ scenes, parseRule, ruleCode, ruleURL, exportRule, importRule, splitNotes,
     validOrigin, resolveConnection, resultLabel, checklist, withLink, previewPairs, developerText,
     DEFAULT_BASE, CUSTOM_BASE, DEMO_ORIGIN })
`, { TextEncoder, URL });

const rules = [];
for (const scene of ["film", "table"]) {
  for (const tentative of ["park", "ask"]) {
    for (const unclaimed of ["flag", "hide"]) rules.push({ version: "v1", scene, tentative, unclaimed });
  }
}

test("eight exact fragments, eight different checklists and eight paired previews", () => {
  const results = new Set(), previews = new Set();
  for (const rule of rules) {
    const { scene, tentative, unclaimed } = rule;
    const code = `v1.${scene}.${tentative}.${unclaimed}`;
    for (const fragment of [code, "#" + code]) {
      const parsed = plain(core.parseRule(fragment));
      assert.deepEqual(parsed, { recognized: true, rule });
      assert.equal(core.ruleCode(parsed.rule), code);
      assert.equal(core.ruleURL(rule, new URL(base + "?omit=me#old")), base + "#" + code);
    }
    assert.deepEqual(plain(core.scenes[scene].labels), labels[scene]);
    const rows = labels[scene].map((label, i) => ({ label, text: ["promise", "possible", "unclaimed"][i] }));
    const result = core.checklist(rows, rule);
    const pairs = core.previewPairs(rule);
    assert.equal(pairs.length, 2);
    assert.match(result.clean, scene === "film" ? /Pledge: promise/ : /Quest: promise/);
    const prefix = (scene === "film" ? { ask: "Ask first:", park: "Candidate:" }
      : { ask: "Verify source: Who told us?", park: "Rumor on file:" })[tentative];
    assert.ok(result.clean.includes(prefix));
    assert.ok(pairs.some(([, output]) => output.startsWith(prefix)));
    if (unclaimed === "flag") {
      assert.match(result.group[0], /^Still (unclaimed|unclear): unclaimed$/);
      assert.match(pairs[0][1], /^Still /);
      assert.match(result.opener, /unclaimed/);
      assert.equal(result.held.length, 0);
    } else {
      assert.deepEqual(plain(result.held), ["unclaimed"]);
      assert.match(pairs[1][1], /private review/);
      assert.ok(result.opener.includes(prefix));
      assert.doesNotMatch(result.clean, /unclaimed/);
    }
    results.add(result.clean);
    previews.add(JSON.stringify(pairs));
  }
  assert.equal(results.size, 8);
  assert.equal(previews.size, 8);
});

test("unknown, incomplete and hostile fragments are rejected without guessing", () => {
  const good = "#v1.film.park.flag";
  for (const value of [
    "", "#", null, undefined, 123, [good], {}, "#v0.film.park.flag", "#v2.film.park.flag",
    "#v1.film.park", "#v1.film.park.flag.extra", good + ".", "#" + good, good + "?x=1",
    good + "\n", good + "\r\n", good + "\u2028", good + " ", "\t" + good, good + "%20",
    "#v1.Film.park.flag", "#v1.table.ask.unknown", "#v1.film.park.toString", "#v1.__proto__.ask.hide",
    "#v1.table.constructor.hide", "__proto__", "<script>alert(1)</script>", "#" + crypto.randomUUID()
  ]) {
    assert.deepEqual(plain(core.parseRule(value)), { recognized: false, rule: fallback });
  }
});

test("rule JSON only accepts exactly the four whitelisted settings below 512 UTF-8 bytes", () => {
  for (const rule of rules) {
    const encoded = core.exportRule({ ...rule, notes: "never export", taskId: "omit" });
    assert.equal(encoded, JSON.stringify(rule));
    assert.deepEqual(plain(core.importRule(encoded)), rule);
  }
  const good = JSON.stringify(fallback);
  assert.deepEqual(plain(core.importRule(good.padEnd(511))), fallback);
  for (const raw of [
    null, fallback, "", "{", "null", "[]", '"v1"', "{}", good.padEnd(512),
    good.slice(0, -1) + ',"version":"v1"}', good.slice(0, -1) + ',"__proto__":{}}',
    '{"version":"v1","scene":"film","__proto__":"park","unclaimed":"flag"}',
    JSON.stringify({ ...fallback, extra: true }), JSON.stringify({ ...fallback, scene: ["film"] }),
    JSON.stringify({ ...fallback, version: "#v1" }), JSON.stringify({ ...fallback, scene: "constructor" }),
    JSON.stringify({ ...fallback, tentative: false }), JSON.stringify({ ...fallback, unclaimed: "hide\n" }),
    JSON.stringify({ ...fallback, unclaimed: null }), JSON.stringify({ ...fallback, tentative: undefined }),
    JSON.stringify({ ...fallback, scene: "猫".repeat(160) })
  ]) assert.equal(core.importRule(raw), null);
});

test("split semicolons, bullets, CRLF and empty rows, cap at eight without breaking Unicode", () => {
  const parsed = core.splitNotes(" - one ;  * two\r\n• three\n ;;\n - \n\u2028four\u2029");
  assert.deepEqual(plain(parsed.lines), ["one", "two", "three", "four"]);
  assert.match(parsed.notice, /Semicolons/);
  assert.deepEqual(plain(core.splitNotes(" \t\r\n").lines), []);
  assert.equal(core.splitNotes("😀".repeat(280)).notice, "");
  const clipped = core.splitNotes("😀".repeat(281) + "\n2\n3\n4\n5\n6\n7\n8\n9");
  assert.equal(clipped.lines[0], "😀".repeat(280));
  assert.equal(clipped.lines.length, 8);
  assert.equal(clipped.lines.at(-1), "8");
  assert.match(clipped.notice, /280/);
  assert.match(clipped.notice, /first 8/);
});

test("HTTPS forks and loopback origins work out of the box in V2; opaque/HTTP origins stay offline", () => {
  assert.equal(core.DEFAULT_BASE, "https://4o2.org");
  assert.equal(core.CUSTOM_BASE, "");
  assert.equal(core.DEMO_ORIGIN, publicOrigin);
  for (const scene of Object.keys(labels)) {
    const expected = { base: "https://4o2.org", task: core.scenes[scene].task, tier: 512 };
    for (const origin of [
      publicOrigin,
      "https://other.github.io",
      "https://team.example.org:8443",
      "http://localhost:8000",
      "http://127.0.0.1:8000",
      "http://[::1]:8000"
    ]) {
      assert.deepEqual(plain(core.resolveConnection(origin, scene)), expected);
    }
    assert.deepEqual(
      plain(core.resolveConnection("https://other.github.io", scene, " https://worker.example.workers.dev ")),
      { base: "https://worker.example.workers.dev", task: core.scenes[scene].task, tier: 512 }
    );
    assert.deepEqual(
      plain(core.resolveConnection("http://localhost:8000", scene, "http://127.0.0.1:8787")),
      { base: "http://127.0.0.1:8787", task: core.scenes[scene].task, tier: 512 }
    );
    for (const badOrigin of [
      "null", "file://", "http://yunongdai2005.github.io", "http://other.github.io",
      "http://localhost.example", "http://127.0.0.1.example", "https://other.github.io/subpath"
    ]) {
      assert.equal(core.resolveConnection(badOrigin, scene), null);
    }
    for (const badCustom of [
      "http://worker.example.com", "https://worker.example.com/v2", "https://worker.example.com/", "not-a-url"
    ]) {
      assert.equal(core.resolveConnection(publicOrigin, scene, badCustom), null);
    }
  }
  assert.equal(core.resolveConnection(publicOrigin, "__proto__"), null);
});

test("only a complete matching label is accepted, including V2 SDK outputText responses", () => {
  for (const [scene, allowed] of Object.entries(labels)) {
    for (const label of allowed) {
      assert.equal(core.resultLabel({ outputText: " " + label.toUpperCase() + "\n", op: "1.uuid" }, scene), label);
      assert.equal(core.resultLabel({ outputLabel: label, outputText: label }, scene), label);
    }
    for (const result of [
      null, {}, { outputText: false }, { outputLabel: "constructor" }, { outputText: "pledge\nmaybe" },
      { outputText: "probably " + allowed[0] }, { outputText: allowed[0], neutralFallback: true },
      { outputText: allowed[0], partial: true }, { outputLabel: allowed[0], outputText: allowed[1] },
      { outputLabel: scene === "film" ? "quest" : "pledge" }
    ]) assert.equal(core.resultLabel(result, scene), null);
  }
});

test("held and unclassified lines cannot enter either export or its opener", () => {
  for (const rule of rules.filter(rule => rule.unclaimed === "hide")) {
    const [commitment, tentative, open] = labels[rule.scene];
    const rows = [
      { text: "SECRET", label: open }, { text: "UNKNOWN", label: null },
      { text: "VISIBLE", label: commitment }, { text: "MAYBE", label: tentative }
    ];
    const list = core.checklist(rows, rule);
    const url = core.ruleURL(rule, new URL(base + "?notes=SECRET#invalid"));
    const linked = core.withLink(list, url, false);
    assert.deepEqual(plain(list.held), ["SECRET"]);
    assert.doesNotMatch(linked, /SECRET|UNKNOWN|Made with/);
    assert.ok(linked.startsWith(list.clean + "\n\nNext session opener — "));
    assert.match(linked.split("\n").at(-2), /MAYBE/);
    assert.equal(linked.split("\n").at(-1), "Start blank or adjust this rule for your group: " + base + "#" + core.ruleCode(rule));
    assert.match(core.withLink(list, url, true), /Made with Note Tidier\./);
    assert.doesNotMatch(core.checklist(rows.slice(0, 3), rule).opener, /SECRET|UNKNOWN/);
  }
});

// Minimal DOM for the actual page script. Look up only IDs present in the HTML,
// and count both SDK insertion and direct requests, without opening a socket.
class Element {
  constructor(tag) {
    this.tag = tag;
    this.children = [];
    this.attrs = {};
    this.value = "";
    this.text = "";
    this.isConnected = true;
  }
  set textContent(value) { this.replaceChildren(); this.text = String(value); }
  get textContent() { return this.text + this.children.map(child => child.textContent).join(""); }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) {
    for (const child of this.children) child.isConnected = false;
    this.children = children;
    this.text = "";
  }
  setAttribute(name, value) { this.attrs[name] = value; }
  focus() { this.focused = true; }
  scrollIntoView() { this.scrolled = true; }
  select() { this.selected = true; }
  remove() { this.isConnected = false; }
  click() { if (!this.disabled) return this.onclick(); }
}

function page({ url = base, ask, clipboard = true, mobile = false, failLoad = false } = {}) {
  const nodes = new Map();
  for (const [, tag, id, attributes] of html.matchAll(/<(\w+)\b[^>]*?\bid="([^"]+)"([^>]*)>/g)) {
    assert.ok(!nodes.has(id), "duplicate id " + id);
    const node = new Element(tag);
    for (const key of ["disabled", "hidden", "open"]) node[key] = new RegExp("\\b" + key + "\\b").test(attributes);
    nodes.set(id, node);
  }
  function get(id) {
    assert.ok(nodes.has(id), "missing #" + id);
    return nodes.get(id);
  }
  const requests = [], calls = [], copies = [], shares = [], events = {};
  const location = new URL(url);
  const context = {
    location, URL, TextEncoder, AbortController, crypto, setTimeout, clearTimeout,
    history: { replaceState(_state, _title, hash) { location.hash = hash; } },
    document: {
      getElementById: get, createElement: tag => new Element(tag),
      head: { append(node) {
        requests.push(node.src);
        queueMicrotask(() => {
          if (failLoad) return node.onerror();
          context.O4O2 = {
            ask(task, input, options) {
              calls.push({ task, input, options });
              assert.ok(ask, "unexpected AI ask");
              return ask(input, calls.length, task, options);
            }
          };
          node.onload();
        });
      } }
    },
    navigator: {
      clipboard: clipboard ? { writeText: async text => copies.push(text) } : undefined,
      share: async data => shares.push(plain(data))
    },
    fetch(url) { requests.push(url); throw new Error("unexpected fetch"); },
    matchMedia: () => ({ matches: mobile }),
    addEventListener(name, listener) { events[name] = listener; }
  };
  context.window = context;
  runInNewContext(script, context);
  return {
    get, location, requests, calls, copies, shares,
    click: id => get(id).click(),
    hash(value) { location.hash = value; events.hashchange(); },
    input(text) { get("notes").value = text; get("notes").oninput(); },
    tags(index) { return get("lines").children[index].children[1].children.slice(1); },
    action(index) { return get("lines").children[index].children[2]; }
  };
}

test("DOM starts empty for every valid link and resets existing work on hash navigation", () => {
  const app = page();
  assert.equal(app.get("notes").value, starter.join("\n"));
  app.input("draft");
  app.click("manual");
  app.tags(0)[0].click();
  for (const rule of rules) {
    const hash = "#" + core.ruleCode(rule);
    app.hash(hash);
    assert.equal(app.get("notes").value, "");
    assert.equal(page({ url: base + hash }).get("notes").value, "");
    assert.equal(app.get("review").hidden, true);
    assert.equal(app.get("rule-url").value, base + hash);
    assert.match(app.get("link-status").textContent, /Only the rule travels/);
    app.click("samples");
    assert.equal(app.get("notes").value, core.scenes[rule.scene].samples.join("\n"));
  }
  app.hash("#v9.film.ask.hide<img>");
  assert.equal(app.get("rule-code").textContent, "v1.film.park.flag");
  assert.match(app.get("link-status").textContent, /unrecognized rule version/);
  assert.doesNotMatch(app.get("link-status").textContent, /img|v9/);
  assert.equal(app.get("notes").value, "");
  assert.deepEqual(app.requests, []);
});

test("DOM manual overrides, global objection, two copies and private review stay local", async () => {
  const app = page({ url: base + "?private=query" });
  app.click("manual");
  assert.ok(app.get("clean").disabled);
  assert.equal(app.tags(1).length, 3);
  for (const [index, tag] of [2, 1, 0].entries()) app.tags(index)[tag].click();
  assert.equal(app.get("progress").textContent, "3 of 3 sorted");
  assert.equal(app.action(0).hidden, true);
  assert.equal(app.action(1).hidden, false);
  assert.match(app.get("checklist").textContent, /Candidate: Sam might/);
  app.tags(1)[2].click();
  assert.equal(app.action(1).hidden, true);
  assert.equal(app.location.hash, "");
  app.tags(1)[1].click();
  const objection = app.action(1).children[1];
  assert.equal(objection.textContent, "Ask me first");
  objection.click();
  assert.ok(app.get("rules").focused);
  assert.equal(app.location.hash, "#v1.film.ask.flag");
  assert.match(app.get("checklist").textContent, /Sam, do you want to draft the poster after lab\?/);
  app.click("hide");
  assert.equal(app.get("private-lines").textContent, starter[0]);
  await app.click("clean");
  await app.click("with-link");
  app.get("credit").checked = true;
  await app.click("with-link");
  await app.click("share");
  assert.equal(app.copies[0], app.get("checklist").textContent);
  assert.doesNotMatch(app.copies[0], /https:|Next session/);
  assert.doesNotMatch(app.copies[1], /Made with/);
  assert.match(app.copies[2], /Made with Note Tidier/);
  assert.equal(app.copies[3], base + "#v1.film.ask.hide");
  assert.ok(app.copies[1].endsWith(app.copies[3]));
  for (const text of app.copies) assert.doesNotMatch(text, /screening|private=query/);
  assert.deepEqual(app.requests, []);
  assert.deepEqual(app.shares, []);
});

test("DOM foreign HTTPS fork works out of the box with V2 ask and zero pre-click requests", async () => {
  const app = page({
    url: "https://other.github.io/fork/?q=secret#v1.table.ask.hide",
    mobile: true,
    ask: (_, n) => ({ outputText: ["unclear", "rumor", "quest"][n - 1] })
  });
  assert.equal(app.get("setup-help").hidden, true);
  assert.equal(app.get("ai").disabled, false);
  app.click("samples");
  app.click("manual");
  for (const [index, tag] of [2, 1, 0].entries()) app.tags(index)[tag].click();
  await app.click("clean");
  assert.match(app.copies[0], /Who told us\?/);
  assert.doesNotMatch(app.copies[0], /key to the well/);
  await app.click("share");
  assert.deepEqual(app.shares, [{ url: "https://other.github.io/fork/#v1.table.ask.hide" }]);
  await app.click("copy-command");
  assert.ok(app.copies[1].startsWith("npx --yes create-4o2@2.0.3 ask "));
  assert.doesNotMatch(app.copies[1], /[\r\n]/);
  await app.click("copy-prompt");
  assert.match(app.copies[2], /v1\.table\.ask\.hide/);
  assert.match(app.copies[2], /O4O2\.ask/);
  assert.ok(app.copies[2].includes(app.copies[1]));
  await app.click("export");
  const json = app.copies[3];
  app.click("film");
  assert.match(app.get("command").textContent, /pledge/);
  assert.equal(app.get("notes").value, starter.join("\n"));
  app.input("Keep my real draft");
  app.get("json").value = json;
  app.click("import");
  assert.equal(app.get("notes").value, "Keep my real draft");
  assert.equal(app.location.hash, "#v1.table.ask.hide");
  app.get("json").value = '{"__proto__":{"task":"bad"}}';
  app.click("import");
  assert.match(app.get("json-feedback").textContent, /unchanged/);
  assert.equal(app.get("rule-code").textContent, "v1.table.ask.hide");
  assert.deepEqual(app.requests, []);
  await app.click("ai");
  assert.deepEqual(app.requests, ["https://4o2.org/4o2.js"]);
  assert.equal(app.calls.length, 1);
  assert.equal(app.calls[0].options.base, "https://4o2.org");
  assert.equal(app.calls[0].options.tier, 512);
});

test("DOM selectable clipboard fallback clears stale public text after a privacy change", async () => {
  const app = page({ clipboard: false });
  app.input("<img src=x onerror=alert(1)>; second");
  app.click("manual");
  app.tags(0)[2].click();
  app.tags(1)[0].click();
  await app.click("clean");
  const box = app.get("copy-feedback").children.at(-1);
  assert.equal(box.tag, "textarea");
  assert.ok(box.readOnly && box.selected);
  assert.match(box.value, /<img src=x/);
  app.click("hide");
  assert.equal(app.get("copy-feedback").children.length, 0);
  await app.click("with-link");
  assert.doesNotMatch(app.get("copy-feedback").children.at(-1).value, /<img/);
  assert.deepEqual(app.requests, []);
});

test("a saved file:// HTML file stays offline-only and never leaks workstation paths", async () => {
  const local = { origin: "file://", pathname: "/private/local/index.html" };
  assert.equal(core.ruleURL(fallback, local), base + "#v1.film.park.flag");
  const app = page({ url: "file:///private/local/index.html#v1.film.ask.hide" });
  assert.equal(app.get("local-link").hidden, false);
  assert.equal(app.get("setup-help").hidden, false);
  assert.ok(app.get("stage2").open);
  assert.equal(app.get("ai").disabled, true);
  await app.click("share");
  assert.equal(app.copies[0], base + "#v1.film.ask.hide");
  assert.deepEqual(app.requests, []);
});

const localhost = "http://localhost:8000/";

test("AI is lazy, calls V2 O4O2.ask with tier 512 per remaining line, and respects manual choices", async () => {
  const app = page({ url: localhost, ask: (_, n) => ({ outputText: ["maybe", "pledge"][n - 1] }) });
  app.click("manual");
  app.tags(0)[2].click();
  assert.deepEqual(app.requests, []);
  await app.click("ai");
  assert.deepEqual(app.requests, ["https://4o2.org/4o2.js"]);
  assert.deepEqual(app.calls.map(call => call.input), starter.slice(1));
  for (const { task, options } of app.calls) {
    assert.equal(task, core.scenes.film.task);
    assert.equal(options.base, "https://4o2.org");
    assert.equal(options.tier, 512);
    assert.ok(options.signal instanceof AbortSignal);
  }
  assert.match(app.get("checklist").textContent, /Still unclaimed/);
  assert.equal(app.get("progress").textContent, "3 of 3 sorted");
  app.tags(1)[0].click();
  app.click("ask");
  assert.equal(app.calls.length, 2);
});

test("empty input, failed SDK, bad labels and 429 never auto-select a category", async () => {
  const empty = page({ url: localhost + "#v1.table.park.flag" });
  await empty.click("ai");
  assert.deepEqual(empty.requests, []);
  assert.match(empty.get("status").textContent, /Paste a line/);
  for (const options of [
    { failLoad: true },
    { ask: () => ({ outputText: "unknown" }) },
    { ask: () => ({ outputText: "pledge\nmaybe" }) },
    { ask: () => { throw Object.assign(new Error("4O2 429"), { status: 429, retryAfterSeconds: 8 }); } }
  ]) {
    const app = page({ url: localhost, ...options });
    await app.click("ai");
    assert.match(app.get("status").textContent, /Shared capacity is busy/);
    assert.equal(app.get("notes").value, starter.join("\n"));
    assert.equal(app.get("progress").textContent, "0 of 3 sorted");
    assert.equal(app.get("lines").children.length, 3);
    assert.ok(app.tags(0).every(tag => tag.attrs["aria-pressed"] === "false"));
    assert.ok(app.calls.length <= 1);
    app.tags(1)[1].click();
    assert.match(app.get("checklist").textContent, /Candidate: Sam/);
  }
});

test("429 preserves delivered rows and reports the retry time without sending the rest", async () => {
  const app = page({ url: localhost, ask: (_, n) => {
    if (n === 1) return { outputText: "open" };
    throw Object.assign(new Error("4O2 429"), { status: 429, retryAfterSeconds: 12 });
  } });
  await app.click("ai");
  assert.equal(app.calls.length, 2);
  assert.match(app.get("status").textContent, /12s/);
  assert.equal(app.get("progress").textContent, "1 of 3 sorted");
  assert.match(app.get("checklist").textContent, /Still unclaimed/);
  assert.equal(app.get("ai").disabled, false);
});

test("manual takeover, draft edits, scene changes and incoming links cancel pending work", async () => {
  for (const action of ["tag", "input", "scene", "hash"]) {
    const response = Promise.withResolvers(), started = Promise.withResolvers();
    const app = page({ url: localhost, ask: () => { started.resolve(); return response.promise; } });
    const sorting = app.click("ai");
    await started.promise;
    if (action === "tag") app.tags(0)[2].click();
    if (action === "input") app.input("Edited draft");
    if (action === "scene") app.click("table");
    if (action === "hash") app.hash("#v1.film.ask.hide");
    response.resolve({ outputText: "pledge" });
    await sorting;
    assert.ok(app.calls[0].options.signal.aborted);
    assert.equal(app.calls.length, 1);
    assert.doesNotMatch(app.get("checklist").textContent, /Pledge/);
    if (action === "tag") assert.match(app.get("checklist").textContent, /Still unclaimed/);
    if (action === "hash") assert.equal(app.get("notes").value, "");
  }
});

test("static hygiene: zero dead V1 links, no eager remote assets or unsafe HTML sinks", () => {
  const readme = read("README.md");
  const sources = [html, readme, read("test.mjs")];
  const holder = read("LICENSE").match(/Copyright \(c\) \d+ (.+)/)[1].trim();
  for (const source of sources) assert.ok(!source.toLowerCase().includes(holder.toLowerCase()));
  assert.doesNotMatch(html, /innerHTML|outerHTML|insertAdjacentHTML|document\.write\(|\beval\(/i);
  assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+href=["'](?:https?:)?\/\/|@import|ownerToken|Authorization:\s*Bearer/i);
  for (const doc of [html, readme]) {
    assert.doesNotMatch(doc, /O4O2\.connect|CUSTOM_TASK_ID|4o2\.org\/register|4o2\.org\/pool|trial-cap\.md|--where browser/i);
  }
  assert.match(script, /O4O2\.ask\(config\.task,\s*row\.text/);
  assert.match(html, /<details id="stage2">/);
  assert.match(html, /npx --yes create-4o2@2\.0\.3 eject/);
  assert.match(html, /#v1\.table\.ask\.hide/);
});

test("both scenes invoke V2 O4O2.ask with their scene task on GitHub Pages", async () => {
  for (const scene of ["film", "table"]) {
    assert.deepEqual(plain(core.resolveConnection(publicOrigin, scene)), {
      base: "https://4o2.org", task: core.scenes[scene].task, tier: 512
    });
    const app = page({ url: base + "#v1." + scene + ".ask.hide", ask: () => ({ outputText: labels[scene][1] }) });
    app.input("one line");
    await app.click("ai");
    assert.equal(app.calls.length, 1);
    assert.equal(app.calls[0].task, core.scenes[scene].task);
    assert.equal(app.calls[0].options.base, "https://4o2.org");
    assert.equal(app.calls[0].options.tier, 512);
    assert.equal(app.get("progress").textContent, "1 of 1 sorted");
  }
});
