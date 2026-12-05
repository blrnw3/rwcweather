#!/usr/bin/env node
// Run with: node scripts/test_ensemble_scale.js
"use strict";

const fs = require("fs");
const path = require("path");
const assert = require("assert");

const root = path.resolve(__dirname, "..");
const src = fs.readFileSync(path.join(root, "web/app/lib/ensembleScale.js"), "utf8");
const load = new Function(
    src.replace(/export /g, "") +
    "; return { clampRain, displayRain, periodFromCumulative, rainTickInterval, rainSoftMax, rainYAxis, collectAxisValues };"
);
const {
    clampRain, displayRain, periodFromCumulative, rainTickInterval, rainSoftMax, rainYAxis, collectAxisValues,
} = load();

assert.strictEqual(clampRain(null), null);
assert.strictEqual(clampRain(-0.4), 0);
assert.strictEqual(clampRain(1.25), 1.25);
assert.strictEqual(displayRain(-3, "eu"), 0);
assert.ok(Math.abs(displayRain(25.4, "us") - 1) < 1e-9);
assert.strictEqual(displayRain(2, "eu"), 2);

assert.deepStrictEqual(periodFromCumulative([0, 0.4, 0.4, 1.1]), [0, 0.4, 0, 0.7]);
// rounding dip
assert.deepStrictEqual(periodFromCumulative([1.001, 1.000]), [1.001, 0]);
assert.deepStrictEqual(periodFromCumulative([null, 0.5, null, 0.8]), [null, 0.5, null, 0.3]);

// Small mm totals used to get a 0, 5, 15 axis; they should stay fine-grained.
const smallMm = rainYAxis("eu", [0, 0.4, 1.8, 2.0]);
assert.strictEqual(smallMm.min, 0);
assert.strictEqual(smallMm.tickInterval, 0.5);
assert.ok(smallMm.max <= 2.5, "small mm max too coarse: " + smallMm.max);
assert.ok(smallMm.max >= 2);

const tinyMm = rainYAxis("eu", [0, 0, 0.1]);
assert.strictEqual(tinyMm.tickInterval, 0.2);
assert.ok(tinyMm.max >= rainSoftMax("eu"));
assert.ok(tinyMm.max <= 1 + 1e-9);

const midMm = rainYAxis("eu", [0, 8, 12]);
assert.strictEqual(midMm.tickInterval, 5);
assert.ok(midMm.max >= 12 && midMm.max <= 15);

// Inches: 2 mm is ~0.08 in — must not use 1-inch ticks.
const smallIn = rainYAxis("us", [0, 0.03, 0.0787]);
assert.strictEqual(smallIn.min, 0);
assert.ok(smallIn.tickInterval <= 0.02, "inch ticks too coarse: " + smallIn.tickInterval);
assert.ok(smallIn.max <= 0.1, "inch max too coarse: " + smallIn.max);

const midIn = rainYAxis("us", [0, 0.4, 0.9]);
assert.strictEqual(midIn.tickInterval, 0.2);
assert.ok(midIn.max >= 0.9 && midIn.max <= 1.0 + 1e-9);

assert.deepStrictEqual(collectAxisValues([[1, 2], [2, -1, 4], { y: 3, low: 0, high: 5 }]), [2, -1, 4, 3, 0, 5]);

assert.ok(Math.abs(rainSoftMax("us") - 1 / 25.4) < 1e-12);
assert.strictEqual(rainTickInterval(0.8, "eu"), 0.2);
assert.strictEqual(rainTickInterval(2, "eu"), 0.5);

console.log("test_ensemble_scale.js: all assertions passed");
