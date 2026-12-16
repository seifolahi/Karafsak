"use strict";

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright-core");

let browser;
before(async () => {
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
});
after(() => browser?.close());

const date = "2026-12-15";
async function diary(t) {
  const page = await browser.newPage({ viewport: { width: 390, height: 800 }, timezoneId: "Asia/Tehran",
    hasTouch: true, isMobile: true, serviceWorkers: "block" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  page.setDefaultTimeout(3000);
  await page.clock.setFixedTime(new Date(date + "T13:00:00+03:30"));
  await page.addInitScript(date => localStorage.setItem("karafs-food-log-v1", JSON.stringify({
    entries: { [date]: [
      { id: "apple", name: "سیب", mealId: "lunch", calories: 60, amount: 100, unit: "گرم" },
      { id: "banana", name: "موز", mealId: "lunch", calories: 89, amount: 100, unit: "گرم" },
    ] },
    exerciseLogs: { [date]: [{ id: "walk", title: "پیاده‌روی", calories: 140 }] },
  })), date);
  await page.route("http://localhost/**", route => {
    const file = new URL(route.request().url()).pathname.slice(1) || "index.html";
    return route.fulfill({ path: path.join(__dirname, "..", file) });
  });
  await page.goto("http://localhost/#diary");
  await page.evaluate(() => document.fonts.ready);
  const phone = await page.context().newCDPSession(page);
  const apple = page.locator('[data-action="edit-entry"][data-id="apple"]');
  const banana = page.locator('[data-action="edit-entry"][data-id="banana"]');
  const walk = page.locator(".exercise-entry");
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem("karafs-food-log-v1")));
  async function start(row) {
    await row.evaluate(el => el.parentElement.scrollIntoView({ block: "center" }));
    const box = await row.locator("..").boundingBox();
    const send = (type, dx, dy = 0) => phone.send("Input.dispatchTouchEvent", { type, touchPoints: dx == null ? [] :
      [{ x: box.x + box.width / 2 + dx, y: box.y + box.height / 2 + dy }] });
    await send("touchStart", 0);
    return {
      move: (dx, dy) => send("touchMove", dx, dy),
      end: () => send("touchEnd"),
      cancel: () => send("touchCancel"),
    };
  }
  return { page, start, apple, banana, walk, saved };
}

async function offset(row) {
  return row.evaluate(async el => {
    await Promise.all(el.getAnimations().map(animation => animation.finished));
    return Math.round(el.getBoundingClientRect().left - el.parentElement.getBoundingClientRect().left);
  });
}

test("a short left swipe leaves a tappable delete action and undo restores the same food in order", async t => {
  const { page, start, apple, saved } = await diary(t);
  const finger = await start(apple);
  await finger.move(-18, 3);
  await finger.move(-55, 8);
  await finger.end();
  assert.ok(await offset(apple) <= -48, "the row should stay open after the finger lifts");
  assert.equal((await saved()).entries[date].length, 2);
  assert.equal(await page.isVisible("dialog"), false);
  await page.getByRole("button", { name: "حذف سیب", exact: true }).tap();
  assert.deepEqual((await saved()).entries[date].map(item => item.id), ["banana"]);
  assert.equal(await page.innerText("#consumedCalories"), "۸۹");
  await page.getByRole("button", { name: "واگرد", exact: true }).tap();
  assert.deepEqual((await saved()).entries[date].map(item => item.id), ["apple", "banana"]);
  assert.equal(await page.innerText("#consumedCalories"), "۱۴۹");
});

test("dragging back closes an exposed action and the next tap still edits immediately", async t => {
  const { page, start, apple } = await diary(t);
  let finger = await start(apple);
  await finger.move(47);
  await finger.end();
  assert.ok(await offset(apple) >= 48);
  finger = await start(apple);
  await finger.move(-20);
  await finger.move(-58);
  await finger.end();
  assert.equal(await offset(apple), 0);
  assert.equal(await page.isVisible("dialog"), false);
  await apple.tap();
  await page.waitForSelector("dialog[open]");
});

test("the food name and calories remain inside the row with either delete action exposed", async t => {
  const { page, start, apple } = await diary(t);
  await page.setViewportSize({ width: 320, height: 650 });
  for (const distance of [54, -54]) {
    const finger = await start(apple);
    await finger.move(distance);
    await finger.end();
    assert.ok(Math.abs(await offset(apple)) >= 48);
    const visible = await apple.evaluate(el => {
      const bounds = el.parentElement.getBoundingClientRect();
      return [...el.querySelectorAll(".entry-name, .entry-kcal")].map(label => {
        const box = label.getBoundingClientRect();
        return box.width > 0 && box.left >= bounds.left && box.right <= bounds.right;
      });
    });
    assert.deepEqual(visible, [true, true]);
    await page.keyboard.press("Escape");
    assert.equal(await offset(apple), 0);
  }
});

test("the row follows a diagonal drag, only one action stays open and an outside tap closes it", async t => {
  const { page, start, apple, banana, saved } = await diary(t);
  const before = await saved();
  const finger = await start(apple);
  const top = await page.evaluate(() => scrollY);
  for (const [dx, dy] of [[-24, 4], [-62, 16], [-44, 9]]) {
    await finger.move(dx, dy);
    await page.waitForFunction(dx => {
      const el = document.querySelector(".food-entry");
      return Math.abs(el.getBoundingClientRect().left - el.parentElement.getBoundingClientRect().left - dx) <= 1;
    }, dx);
  }
  await finger.end();
  assert.equal(await page.evaluate(() => scrollY), top);
  assert.ok(await offset(apple) < 0);
  const other = await start(banana);
  await other.move(42, -7);
  await other.end();
  assert.equal(await offset(apple), 0);
  assert.ok(await offset(banana) > 0);
  await page.locator(".topbar").tap();
  assert.equal(await offset(banana), 0);
  assert.deepEqual(await saved(), before);
});

test("a long swipe deletes just the target on release, without blocking the next row", async t => {
  const { page, start, apple, banana, saved } = await diary(t);
  const finger = await start(banana);
  await finger.move(-40, 4);
  await finger.move(-124, -12);
  assert.equal((await saved()).entries[date].length, 2);
  await finger.end();
  assert.deepEqual((await saved()).entries[date].map(item => item.id), ["apple"]);
  assert.equal(await page.isVisible("dialog"), false);
  await apple.tap();
  await page.waitForSelector("dialog[open]");
});

test("a little vertical jitter does not lose a swipe, and backing off before release cancels deletion", async t => {
  const { page, start, apple, saved } = await diary(t);
  const finger = await start(apple);
  await finger.move(4, 7);
  await finger.move(20, 9);
  await finger.move(115, 11);
  await finger.move(54, 7);
  await finger.end();
  assert.ok(await offset(apple) > 48);
  assert.equal((await saved()).entries[date].length, 2);
  await apple.tap();
  assert.equal(await offset(apple), 0);
  assert.equal(await page.isVisible("dialog"), false);
});

test("vertical drift cannot take over a horizontal swipe, and the next vertical gesture scrolls normally", async t => {
  const { page, start, apple, saved } = await diary(t);
  const finger = await start(apple);
  const top = await page.evaluate(() => scrollY);
  await finger.move(8, 3);
  assert.equal(await offset(apple), 8);
  await finger.move(18, 26);
  await finger.move(28, 49);
  await finger.move(55, 52);
  await finger.end();
  const opened = await offset(apple);
  assert.equal(await page.evaluate(() => scrollY), top);
  assert.ok(opened >= 48);
  assert.equal((await saved()).entries[date].length, 2);

  const scroll = await start(apple);
  await scroll.move(2, 30);
  await scroll.move(6, 96);
  await scroll.end();
  await page.waitForFunction(y => scrollY < y - 15, top);
  assert.equal(await offset(apple), 0);
  assert.equal(await page.isVisible("dialog"), false);
});

test("an exercise swipe can finish after the finger moves vertically outside the row", async t => {
  const { page, start, walk, saved } = await diary(t);
  const finger = await start(walk);
  const top = await page.evaluate(() => scrollY);
  await finger.move(-9, 2);
  assert.equal(await offset(walk), -9);
  await finger.move(-17, 29);
  await finger.move(-56, 64);
  await finger.move(-120, 71);
  assert.equal(await page.evaluate(() => scrollY), top);
  await finger.end();
  assert.deepEqual((await saved()).exerciseLogs[date], []);
  await page.locator(".toast-action").tap();
  assert.equal((await saved()).exerciseLogs[date][0].id, "walk");
});

test("a cancelled drag and vertical scrolling never delete, edit or leave the row displaced", async t => {
  const { page, start, apple, saved } = await diary(t);
  const initial = await saved();
  let finger = await start(apple);
  await finger.move(115);
  await finger.cancel();
  assert.equal(await offset(apple), 0);
  finger = await start(apple);
  const y = await page.evaluate(() => window.scrollY);
  await finger.move(-4, -26);
  await finger.move(-16, -100);
  await finger.end();
  await page.waitForFunction(y => scrollY > y + 15, y);
  assert.equal(await offset(apple), 0);
  assert.equal(await page.isVisible("dialog"), false);
  assert.deepEqual(await saved(), initial);
  await apple.tap();
  await page.waitForSelector("dialog[open]");
});

test("right swipe on an exercise exposes its own delete action, leaving food untouched", async t => {
  const { page, start, walk, saved } = await diary(t);
  const finger = await start(walk);
  await finger.move(24, 4);
  await finger.move(63, 5);
  await finger.end();
  assert.ok(await offset(walk) >= 48);
  await page.getByRole("button", { name: "حذف پیاده‌روی", exact: true }).tap();
  assert.deepEqual((await saved()).exerciseLogs[date], []);
  assert.equal((await saved()).entries[date].length, 2);
  await page.locator(".toast-action").tap();
  assert.equal((await saved()).exerciseLogs[date][0].id, "walk");
});
