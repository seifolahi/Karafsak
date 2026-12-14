"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../exercise-catalog.js"), "utf8");
const { catalog, activities, estimate, restore } = vm.runInNewContext(source + `
  ({ catalog: EXERCISE_CATALOG, activities: exerciseActivities,
     estimate: exerciseEstimate, restore: restoreExerciseDetails })
`);

const profile = { age: 35, sex: "female", height: 175 };
const walk = (person, minutes = 60, weight = 70) => estimate("17190", "17190", minutes, weight, person);

test("each activity and option has a stable, unambiguous key and a usable MET value", () => {
  assert.equal(activities.size, Object.values(catalog).flat().length);
  for (const { id, title, variants } of activities.values()) {
    assert.ok(title && variants.length);
    assert.equal(new Set(variants.map(v => v.code)).size, variants.length, title);
    for (const { code, label, met, seniorMet } of variants) {
      assert.match(code, /^\d{5}$/);
      assert.ok(label || variants.length === 1, title);
      assert.ok(met > 1 && met <= 30, title);
      if (seniorMet != null) assert.ok(seniorMet > 1 && seniorMet <= 30, title);
      const entry = estimate(id, code, 30, 70, profile);
      assert.ok(Number.isInteger(entry.estimate) && entry.estimate > 0, title);
      assert.deepEqual(restore(entry), entry);
    }
  }
});

test("weight-only mode deducts one standard MET and responds to duration and pace", () => {
  assert.equal(walk(null).estimate, 206);
  assert.equal(walk(null, 30).estimate, 103);
  assert.equal(walk(null, 30, 80).estimate, 118);
  assert.equal(estimate("17190", "17200", 30, 70, null).estimate, 140);
});

test("personal resting cost uses age, sex and height without a daily activity multiplier", () => {
  assert.equal(walk(profile).estimate, 217);
  assert.equal(walk({ ...profile, sex: "male" }).estimate, 210);
  assert.equal(walk({ ...profile, age: 55 }).estimate, 221);
  assert.equal(walk({ ...profile, height: 155 }).estimate, 219);
  assert.deepEqual(walk({ ...profile, activity: "veryActive", bodyFat: 23 }), walk(profile));
  assert.equal(walk({ age: 25 }).estimate, walk(null).estimate);
});

test("age 60+ uses the older adult scale when available and the standard scale otherwise", () => {
  const senior = { ...profile, age: 65 };
  assert.equal(walk(senior).estimate, 244);
  const rest = (655.0955 + 1.8496 * 175 + 9.5634 * 70 - 4.6756 * 65) / 24;
  assert.equal(estimate("18310", "18270", 60, 70, senior).estimate, Math.round(13.8 * 3.5 * 70 * 60 / 200 - rest));
});

test("invalid inputs and unknown backup codes never produce a calculation", () => {
  for (const minutes of [0, -1, 1.5, 1441, NaN]) assert.equal(walk(profile, minutes), null);
  for (const weight of [0, 29, 301, Infinity, "70"]) assert.equal(walk(profile, 60, weight), null);
  assert.equal(restore(undefined), null);
  assert.equal(restore({ ...walk(profile), variantCode: "18270" }), null);
  assert.equal(restore({ ...walk(profile), activityId: "unknown" }), null);
  assert.deepEqual(restore({ ...walk(profile), estimate: 9999 }), walk(profile));
});
