import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function hexToRgb(hex) {
  const clean = hex.replace(/^#/, "");
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function relativeLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA, hexB) {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const light = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (light + 0.05) / (dark + 0.05);
}

function extractCssVar(css, name) {
  const re = new RegExp(`--${name}\\s*:\\s*(#[0-9a-fA-F]{6})`);
  const m = css.match(re);
  assert.ok(m, `CSS variable --${name} must exist as a 6-digit hex color`);
  return m[1];
}

const HTML_PAGES = ["index.html", "pro/index.html", "404.html"];
const INDEXED_PAGES = [
  { file: "index.html", canonical: "https://eusyra.com/" },
  { file: "pro/index.html", canonical: "https://eusyra.com/pro/" },
];

test("JavaScript files pass Node syntax check", () => {
  for (const jsFile of ["assets/site.js", "assets/pro.js"]) {
    execFileSync(process.execPath, ["--check", path.join(ROOT, jsFile)], { stdio: "pipe" });
  }
});

test("HTML pages have valid semantic structure, accessibility landmarks, and zero inline styles", () => {
  for (const page of HTML_PAGES) {
    const html = read(page);
    assert.match(html, /^<!doctype html>/i, `${page}: missing doctype`);
    assert.match(html, /<html lang="en">/, `${page}: missing lang="en"`);
    assert.match(html, /<meta charset="utf-8">/i, `${page}: missing charset`);
    assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/, `${page}: missing viewport`);
    assert.match(html, /<title>[^<]+<\/title>/, `${page}: missing title`);
    assert.match(html, /<meta name="description" content="[^"]+">/, `${page}: missing meta description`);
    assert.match(html, /<a class="skip-link" href="#main">/, `${page}: missing skip-link`);
    assert.match(html, /<header\b/, `${page}: missing header landmark`);
    assert.match(html, /<main id="main"/, `${page}: missing main#main landmark`);
    assert.match(html, /<footer\b/, `${page}: missing footer landmark`);

    const h1Matches = html.match(/<h1\b/g) || [];
    assert.equal(h1Matches.length, 1, `${page}: must have exactly one <h1>, found ${h1Matches.length}`);

    assert.doesNotMatch(html, /\sstyle="/i, `${page}: must not contain inline style attributes`);
    assert.doesNotMatch(html, /<(?:form|input|textarea)\b/i, `${page}: zero-custody invariant — must not contain forms or inputs`);

    // Every <img> must have alt, width, and height
    const imgTags = html.match(/<img\b[^>]*>/g) || [];
    assert.ok(imgTags.length > 0, `${page}: expected at least one <img>`);
    for (const tag of imgTags) {
      assert.match(tag, /\balt="/, `${page}: img missing alt: ${tag}`);
      assert.match(tag, /\bwidth="\d+"/, `${page}: img missing numeric width: ${tag}`);
      assert.match(tag, /\bheight="\d+"/, `${page}: img missing numeric height: ${tag}`);
    }

    // Every target="_blank" link must include rel="noopener noreferrer"
    const blankLinks = html.match(/<a\b[^>]*target="_blank"[^>]*>/g) || [];
    for (const tag of blankLinks) {
      assert.match(tag, /\brel="noopener noreferrer"/, `${page}: target=_blank missing rel="noopener noreferrer": ${tag}`);
    }
  }
});

test("Indexed pages include complete SEO, OpenGraph, Twitter Cards, and valid JSON-LD", () => {
  for (const { file, canonical } of INDEXED_PAGES) {
    const html = read(file);
    assert.ok(html.includes(`<link rel="canonical" href="${canonical}">`), `${file}: missing canonical ${canonical}`);
    assert.match(html, /<meta property="og:site_name" content="Eusyra">/, `${file}: missing og:site_name`);
    assert.match(html, /<meta property="og:title" content="[^"]+">/, `${file}: missing og:title`);
    assert.match(html, /<meta property="og:description" content="[^"]+">/, `${file}: missing og:description`);
    assert.ok(html.includes(`<meta property="og:url" content="${canonical}">`), `${file}: missing og:url`);
    assert.match(html, /<meta property="og:image" content="https:\/\/eusyra\.com\/assets\/[^"]+">/, `${file}: missing og:image`);
    assert.match(html, /<meta property="og:image:width" content="\d+">/, `${file}: missing og:image:width`);
    assert.match(html, /<meta property="og:image:height" content="\d+">/, `${file}: missing og:image:height`);
    assert.match(html, /<meta property="og:image:alt" content="[^"]+">/, `${file}: missing og:image:alt`);
    assert.match(html, /<meta name="twitter:card" content="summary_large_image">/, `${file}: missing twitter:card`);
    assert.match(html, /<meta name="twitter:title" content="[^"]+">/, `${file}: missing twitter:title`);
    assert.match(html, /<meta name="twitter:description" content="[^"]+">/, `${file}: missing twitter:description`);
    assert.match(html, /<meta name="twitter:image" content="https:\/\/eusyra\.com\/assets\/[^"]+">/, `${file}: missing twitter:image`);
    assert.match(html, /<link rel="apple-touch-icon" href="[^"]*apple-touch-icon\.png"/, `${file}: missing apple-touch-icon`);

    const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(ldMatch, `${file}: missing JSON-LD script block`);
    const parsed = JSON.parse(ldMatch[1]);
    assert.equal(parsed["@context"], "https://schema.org", `${file}: JSON-LD @context must be https://schema.org`);
    assert.ok(Array.isArray(parsed["@graph"]) && parsed["@graph"].length >= 2, `${file}: JSON-LD @graph must contain entities`);
  }
});

test("Local assets and internal #fragment anchors resolve cleanly", () => {
  for (const page of HTML_PAGES) {
    const html = read(page);
    const pageDir = path.dirname(path.join(ROOT, page));

    // Check local href / src references
    const refRe = /\b(?:href|src)="([^"]+)"/g;
    let m;
    while ((m = refRe.exec(html)) !== null) {
      const target = m[1];
      if (/^(?:https?:|mailto:|data:)/i.test(target)) continue;
      if (target.startsWith("#")) {
        const id = target.slice(1);
        const idRe = new RegExp(`\\bid="${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`);
        assert.match(html, idRe, `${page}: broken internal anchor ${target}`);
        continue;
      }
      const cleanPath = target.split(/[?#]/)[0];
      let resolved;
      if (cleanPath === "/") {
        resolved = path.join(ROOT, "index.html");
      } else if (cleanPath.startsWith("/")) {
        resolved = path.join(ROOT, cleanPath.slice(1));
      } else {
        resolved = path.resolve(pageDir, cleanPath);
      }
      if (fs.existsSync(resolved) && fs.statSync(resolved).isDirectory()) {
        resolved = path.join(resolved, "index.html");
      }
      assert.ok(fs.existsSync(resolved), `${page}: missing local target "${target}" -> ${resolved}`);
      assert.ok(fs.statSync(resolved).size > 0, `${page}: local target is empty "${target}"`);
    }
  }

  // Also check asset paths referenced inside assets/site.js
  const siteJs = read("assets/site.js");
  const jsAssets = siteJs.match(/assets\/[a-z0-9._-]+/gi) || [];
  assert.ok(jsAssets.length >= 6, "site.js should reference studio poster assets");
  for (const rel of jsAssets) {
    const full = path.join(ROOT, rel);
    assert.ok(fs.existsSync(full), `site.js references missing asset ${rel}`);
    assert.ok(fs.statSync(full).size > 0, `site.js references empty asset ${rel}`);
  }
});

test("Zero dead URLs, zero retired model names, and zero stale 2026 pre-launch dates", () => {
  const filesToScan = [
    "index.html",
    "pro/index.html",
    "404.html",
    "assets/site.js",
    "assets/pro.js",
    "assets/site.css",
    "assets/pro.css",
    "robots.txt",
    "sitemap.xml",
  ];
  const forbidden = [
    "shop.aitherium.com/packs",
    "eusyra.aitherium.com",
    "shop.aitherium.com/refunds",
    "iris.a30.run",
    "aitherium.com/forum",
    "aitherium.com/ecosystem",
    "PTnskaWc",
    "wesyn.org",
    "deepseek-v4-flash-pool",
    "deepseek-v4.1-flash-pool",
    "AitherZeal 35B v2",
    "aitherzeal-35b-v2",
    "aitherapex-284b",
    "Christmas 2026",
    "December 1",
    "Dec 1",
    "Dec 2026",
    "Coming soon — local and self-hosted",
  ];

  for (const rel of filesToScan) {
    const content = read(rel);
    for (const bad of forbidden) {
      assert.ok(!content.toLowerCase().includes(bad.toLowerCase()), `${rel}: forbidden/stale string found: "${bad}"`);
    }
  }
});

test("Pricing parity, BYO billing clarity, 1-click cancel, legal & ecosystem cross-links", () => {
  const indexHtml = read("index.html");
  const proHtml = read("pro/index.html");

  // Pricing parity on index.html
  for (const token of [
    "$2.99",
    "$19",
    "$20",
    "$210",
    "https://shop.eusyra.com/",
    "https://shop.aitherium.com/shop/eusyra-studio",
    "https://shop.aitherium.com/pass",
    "https://shop.aitherium.com/shop/world-studio-pro",
    "https://iris.aitherium.com/studio?mode=media",
    "https://eusyra.com/watch/closed-weights-429-ipo-darkmatter",
    "https://www.openaw.org/",
    "https://aitherium.io/",
    "https://aitherium.org/",
    "https://aionyn.com/",
    "https://a30.sh/",
    "https://aitherium.com/creators",
    "https://aitherium.com/terms",
    "https://aitherium.com/privacy",
    "https://shop.eusyra.com/refunds",
    "© 2026–2027 Eusyra",
  ]) {
    assert.ok(indexHtml.includes(token), `index.html missing expected canonical parity token: ${token}`);
  }

  // Ensure Aither Pass card does not falsely promise Eusyra Studio inside Pick 3
  assert.doesNotMatch(indexHtml, /Choose 3 products:\s*Eusyra Studio/i);

  // World Studio Pro setup, billing clarity, 1-click cancel & legal links
  for (const token of [
    "$210 / month",
    "id=\"checkout-banner\"",
    "id=\"checkout-canceled-banner\"",
    "https://shop.aitherium.com/shop/world-studio-pro",
    "https://aionyn.aitherium.com/#/account/billing",
    "https://aionyn.aitherium.com/#/account/security",
    "https://app.aitherium.com/studio",
    "https://iris.aitherium.com/studio?mode=media",
    "https://shop.eusyra.com/",
    "https://aitherium.com/creators",
    "https://aitherium.com/terms",
    "https://aitherium.com/privacy",
    "https://shop.eusyra.com/refunds",
    "https://www.openaw.org/",
    "https://aitherium.io/",
    "https://aitherium.org/",
    "billed directly by your provider",
    "1 click",
    "data-step-check=\"step-1\"",
    "data-step-check=\"step-2\"",
    "data-step-check=\"step-3\"",
  ]) {
    assert.ok(proHtml.includes(token), `pro/index.html missing expected token: ${token}`);
  }
});

test("Interactive showcase controls and ARIA roles are wired on index.html", () => {
  const html = read("index.html");
  assert.match(html, /id="reel-toggle"/);
  assert.equal((html.match(/data-reel-index="/g) || []).length, 4, "Hero reel must have 4 selectable frames");
  assert.equal((html.match(/data-work-filter="/g) || []).length, 5, "Work section must have 5 filter buttons");
  assert.equal((html.match(/data-work-open="/g) || []).length, 6, "Work section must have 6 inspectable productions");
  assert.match(html, /<dialog class="work-dialog" id="work-modal"/);
  assert.match(html, /role="tablist" aria-label="Studio shot list"/);
  assert.equal((html.match(/data-studio-shot="/g) || []).length, 5, "Studio preview must have 5 selectable shots");
  assert.equal((html.match(/data-studio-clip="/g) || []).length, 5, "Studio preview must have 5 timeline clips");
  assert.match(html, /id="studio-play-btn"/);
});

test("CSS palette meets WCAG AA contrast (>= 4.5:1) and includes focus & reduced-motion rules", () => {
  const css = read("assets/site.css");
  const ink = extractCssVar(css, "ink");
  const panel = extractCssVar(css, "panel");
  const text = extractCssVar(css, "text");
  const muted = extractCssVar(css, "muted");
  const dim = extractCssVar(css, "dim");
  const cyan = extractCssVar(css, "cyan");
  const ice = extractCssVar(css, "ice");
  const ember = extractCssVar(css, "ember");

  for (const [label, fg] of [
    ["--text", text],
    ["--muted", muted],
    ["--dim", dim],
    ["--cyan", cyan],
    ["--ice", ice],
    ["--ember", ember],
  ]) {
    const ratioInk = contrastRatio(fg, ink);
    const ratioPanel = contrastRatio(fg, panel);
    assert.ok(ratioInk >= 4.5, `${label} (${fg}) vs --ink (${ink}) contrast ${ratioInk.toFixed(2)} < 4.5`);
    assert.ok(ratioPanel >= 4.5, `${label} (${fg}) vs --panel (${panel}) contrast ${ratioPanel.toFixed(2)} < 4.5`);
  }

  assert.match(css, /:focus-visible\s*\{/, "site.css must define global :focus-visible outline");
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/, "site.css must respect prefers-reduced-motion");
});

test("robots.txt, sitemap.xml, CNAME, and file permissions are clean", () => {
  assert.equal(read("CNAME").trim(), "eusyra.com");

  const robots = read("robots.txt");
  assert.match(robots, /^User-agent: \*/m);
  assert.match(robots, /^Allow: \//m);
  assert.match(robots, /^Sitemap: https:\/\/eusyra\.com\/sitemap\.xml$/m);

  const sitemap = read("sitemap.xml");
  assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.ok(sitemap.includes("<loc>https://eusyra.com/</loc>"));
  assert.ok(sitemap.includes("<loc>https://eusyra.com/pro/</loc>"));

  const staticFiles = [
    "index.html",
    "pro/index.html",
    "404.html",
    "robots.txt",
    "sitemap.xml",
    "CNAME",
    ...fs.readdirSync(path.join(ROOT, "assets")).map((f) => path.join("assets", f)),
  ];
  for (const rel of staticFiles) {
    const mode = fs.statSync(path.join(ROOT, rel)).mode & 0o111;
    assert.equal(mode, 0, `${rel}: static asset should not have executable permission bits`);
  }
});

test("JS UX regressions: pro.js strips target/rel on #setup rewrite and site.js handles copy failures honestly", () => {
  const proJs = read("assets/pro.js");
  assert.match(proJs, /removeAttribute\("target"\)/, "pro.js must strip target=_blank when rewriting CTA to #setup");
  assert.match(proJs, /removeAttribute\("rel"\)/, "pro.js must strip rel when rewriting CTA to #setup");

  const siteJs = read("assets/site.js");
  assert.match(siteJs, /var originalLabel = btn\.textContent;/, "site.js must cache original copy button label outside click handler");
  assert.match(siteJs, /Copy failed/, "site.js must report copy failure honestly instead of falsely displaying Copied");
  assert.doesNotMatch(siteJs, /\.catch\(done\)/, "site.js must never treat clipboard rejection as success");
});
