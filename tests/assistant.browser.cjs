"use strict";

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright-core");

let browser;
before(async () => {
  browser = await chromium.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" }),
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--mute-audio"],
  });
});
after(() => browser?.close());

const unknown = "تاکوی لوبیا و قارچ ویژه";
const turn = body => JSON.parse(body.input.findLast(item => item.role === "user").content);
const response = data => ({ status: "completed", output: [
  { type: "message", content: [{ type: "output_text", text: JSON.stringify(data) }] },
] });
const answer = (reply, foods = [], intent = "advice") => response({ reply, foods, intent, exercises: [] });
const food = (source_turn, name, extra = {}) => ({
  source_turn, item_index: 0, source_quote: name, food_query: name, date: "today",
  amount: 150, unit: "g", grams_per_unit: null, meal: null, ...extra,
});
const review = (keep, remove = [], add = [], reply = "") => response({
  keep, remove, add: add.map(item => ({ nutrition: null, ...item })), reply,
});
const tool = (end_date, days) => ({ status: "completed", output: [{
  type: "function_call", id: "fc_read", call_id: "call_read", name: "read_diary",
  arguments: JSON.stringify({ end_date, days }),
}] });

async function fixture(t, state = {}, hash = "#assistant") {
  const page = await browser.newPage({ timezoneId: "Asia/Tehran", viewport: { width: 390, height: 800 },
    permissions: ["microphone"], serviceWorkers: "block" });
  page.setDefaultTimeout(3000);
  const errors = [], queue = [], requests = [];
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  page.on("pageerror", error => errors.push(error.message));
  await page.clock.setFixedTime(new Date("2026-12-15T13:00:00+03:30"));
  await page.addInitScript(state => {
    if (sessionStorage.seeded) return;
    localStorage.setItem("karafsak-avalai-key", "fixture-key");
    localStorage.setItem("karafs-food-log-v1", JSON.stringify(state));
    sessionStorage.seeded = "true";
  }, state);
  await page.route("**/*", route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== "http://localhost") {
      errors.push("external request " + url.origin);
      return route.abort();
    }
    if (!url.pathname.startsWith("/api/avalai/")) {
      const file = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
      return route.fulfill({ path: path.join(__dirname, "..", file) });
    }
    const audio = url.pathname.endsWith("/audio/transcriptions");
    const body = audio ? req.postDataBuffer() : req.postDataJSON();
    requests.push(body);
    if (!queue.length) return route.fulfill({ status: 500, json: {} });
    const data = queue.shift();
    return route.fulfill({ json: data });
  });
  await page.goto("http://localhost/" + hash);
  const send = async text => {
    await page.fill("#assistantMessage", text);
    await page.click("#assistantSend");
    await page.waitForFunction(() => !document.querySelector("#assistantMessage").disabled);
  };
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem("karafs-food-log-v1")));
  return { page, send, queue, requests, saved };
}

test("meal review corrects a portion, excludes a negated food and recovers omitted foods across meals", async t => {
  const manual = { id: "manual", mealId: "lunch", name: "سالاد قبلی", calories: 45, updatedAt: "earlier" };
  const { queue, send, requests, saved, page } = await fixture(t, {
    entries: { "2026-12-15": [manual], "2026-12-10": [{ name: "private-meal" }] },
    profile: { weight: 67, secret: "private-profile" },
  });
  const text = "ناهار ۱۰۰ گرم عدس پخته و ۵۰ گرم نان سنگک و ۱۰ گرم روغن زیتون خوردم، خیار نخوردم. شام هم ۱۰۰ گرم موز خوردم.";
  queue.push(answer("", [
    food(1, "عدس پخته", { amount: 100 }),
    food(1, "نان سنگک", { item_index: 1, amount: 500 }),
    food(1, "خیار", { item_index: 2 }),
  ], "log"), review([0], [1, 2], [
    food(1, "نان سنگک", { item_index: 1, amount: 50 }),
    food(1, "روغن زیتون", { item_index: 2, amount: 10 }),
    food(1, "موز", { item_index: 3, amount: 100, meal: "dinner" }),
  ]));
  await send(text);
  const { entries, usage } = await saved();
  const [first, ...added] = entries["2026-12-15"];
  assert.deepEqual(first, manual);
  assert.deepEqual(added.map(e => [e.name, e.mealId, e.grams, e.calories, e.protein, e.carbs, e.fat]), [
    ["عدس پخته", "lunch", 100, 116, 9, 20, 0.4],
    ["نان سنگک", "lunch", 50, 130, 3.9, 28.3, 0.3],
    ["روغن زیتون", "lunch", 10, 88, 0, 0, 10],
    ["موز", "dinner", 100, 89, 1.1, 23, 0.3],
  ]);
  assert.equal(new Set(added.map(e => e.id)).size, 4);
  assert.deepEqual(Object.values(usage), [1, 1, 1, 1]);
  assert.equal(requests.length, 2);
  for (const body of requests) assert.equal(body.model, "gpt-6.1-terra");
  const check = turn(requests[1]);
  assert.equal(check.message, text);
  assert.doesNotMatch(JSON.stringify(requests[1]), /private-|fixture-key/);
  const [meal] = check.meals;
  assert.equal(meal.date, "2026-12-15");
  assert.equal(meal.meal, "lunch");
  assert.deepEqual(meal.foods.map(f => [f.row, f.name, f.grams, f.calories]), [
    [0, "عدس پخته", 100, 116], [1, "نان سنگک", 500, 1295], [2, "خیار", 150, 23],
  ]);
  assert.deepEqual(meal.totals, { calories: 1434, protein: 48.4, carbs: 308.4, fat: 3.6 });
  assert.equal(await page.locator(".assistant-records li").count(), 4);
  const rows = await page.locator(".assistant-records li").allInnerTexts();
  assert.deepEqual(rows.map(text => text.replace(/\s+/g, " ")), [
    "عدس پخته ۱۰۰ گرم · ناهار ۱۱۶ کالری",
    "نان سنگک ۵۰ گرم · ناهار ۱۳۰ کالری",
    "روغن زیتون ۱۰ گرم · ناهار ۸۸ کالری",
    "موز ۱۰۰ گرم · شام ۸۹ کالری",
  ]);
  await page.reload();
  await page.getByText("واگرد ثبت‌های این پیام").click();
  assert.deepEqual((await saved()).entries["2026-12-15"], [manual]);
});

test("reused item numbers keep distinct foods, while identical copies are logged once", async t => {
  const { queue, send, saved } = await fixture(t);
  queue.push(answer("", [food(1, "خیار"), food(1, "موز"), food(1, "خیار", { item_index: 2 })], "log"),
    review([0, 1]));
  await send("۱۵۰ گرم خیار و ۱۵۰ گرم موز خوردم");
  const entries = (await saved()).entries["2026-12-15"];
  assert.deepEqual(entries.map(row => row.name), ["خیار", "موز"]);
  assert.notEqual(entries[0].id, entries[1].id);
  assert.equal(Object.values((await saved()).usage).reduce((a, b) => a + b), 2);
});

test("a clarification can reuse a previous food number without replaying the old food under a new number", async t => {
  const { queue, page, send, saved } = await fixture(t);
  queue.push(answer("", [food(1, "خیار")], "log"), review([0], [], [], "چقدر موز؟"),
    answer("", [food(1, "موز"), food(1, "خیار", { item_index: 1 })], "log"), review([0]));
  await send("۱۵۰ گرم خیار و مقداری موز خوردم");
  await page.reload();
  await send("موز هم ۱۵۰ گرم بود");
  assert.deepEqual((await saved()).entries["2026-12-15"].map(e => e.name), ["خیار", "موز"]);
  await page.getByText("واگرد ثبت‌های این پیام").last().click();
  assert.deepEqual((await saved()).entries["2026-12-15"].map(e => e.name), ["خیار"]);
});

test("a catalog row with a negative macro gets a valid portion estimate before review", async t => {
  const { queue, send, saved, requests } = await fixture(t);
  queue.push(answer("", [food(1, "اسموتی انبه", { amount: 200 })], "log"),
    response({ estimates: [{ index: 0, calories: 140, protein: 4, carbs: 27, fat: 2 }] }), review([0]));
  await send("۲۰۰ گرم اسموتی انبه خوردم");
  const [drink] = (await saved()).entries?.["2026-12-15"] ?? [];
  assert.equal(drink?.protein, 4);
  assert.equal(drink.estimatedNutrition, true);
  assert.deepEqual(JSON.parse(requests[1].input), [{ index: 0, name: "اسموتی انبه", grams: 200 }]);
  assert.deepEqual(turn(requests[2]).meals[0].totals, { calories: 140, protein: 4, carbs: 27, fat: 2 });
});

test("repairing a bad source quote does not leave a failure notice on a complete meal", async t => {
  const { queue, send, saved, page } = await fixture(t);
  queue.push(answer("", [food(1, "موز", { source_quote: "موز متوسط" })], "log"),
    review([], [], [food(1, "موز")]));
  await send("۱۵۰ گرم موز خوردم");
  assert.equal((await saved()).entries["2026-12-15"][0].name, "موز");
  assert.doesNotMatch(await page.innerText("#assistantMessages"), /قابل ثبت نبود/);
});

test("incomplete review never writes a partial meal and retries just the review", async t => {
  const { queue, send, saved, page, requests } = await fixture(t);
  queue.push(answer("", [food(1, "موز"), food(1, "خیار", { item_index: 1 })], "log"), review([0]));
  await send("۱۵۰ گرم موز و ۱۵۰ گرم خیار خوردم");
  assert.deepEqual(await saved(), {});
  assert.equal(await page.isVisible("#assistantRetry"), true);
  queue.push(review([0, 1]));
  await page.click("#assistantRetry");
  await page.waitForSelector(".assistant-records");
  assert.deepEqual(requests[1].input, requests[2].input);
  assert.equal((await saved()).entries["2026-12-15"].length, 2);
});

test("a failed diary write reuses the reviewed foods and their new portion estimate", async t => {
  const { queue, page, send, requests, saved } = await fixture(t);
  queue.push(answer("", [food(1, "خیار")], "log"), review([0], [], [food(1, unknown, { item_index: 1 })]),
    response({ estimates: [{ index: 0, calories: 270, protein: 13, carbs: 32, fat: 10 }] }));
  await page.evaluate(() => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key !== "karafs-food-log-v1") return setItem.call(this, key, value);
      Storage.prototype.setItem = setItem;
      throw new DOMException("full", "QuotaExceededError");
    };
  });
  await send("۱۵۰ گرم خیار و ۱۵۰ گرم " + unknown + " خوردم");
  assert.deepEqual(await saved(), {});
  assert.equal(await page.isVisible("#assistantRetry"), true);
  await page.click("#assistantRetry");
  await page.waitForFunction(() => !document.querySelector("#assistantMessage").disabled);
  assert.equal(requests.length, 3);
  assert.deepEqual((await saved()).entries["2026-12-15"].map(e => [e.name, e.calories]),
    [["خیار", 23], [unknown, 270]]);
});

test("review sees whole-portion estimates by date and can correct nutrition before advice", async t => {
  const { queue, send, requests, saved, page } = await fixture(t);
  const taco = food(1, unknown);
  const nutrition = { calories: 270, protein: 13, carbs: 32, fat: 10 };
  queue.push(answer("", [taco, food(1, "خیار", { item_index: 1, date: "yesterday" })], "log_and_advice"),
    response({ estimates: [{ index: 0, calories: 180, protein: 9, carbs: 21, fat: 7 }] }),
    review([1], [0], [{ ...taco, nutrition }]), answer("پیشنهاد تازه"));
  await send("ناهار ۱۵۰ گرم " + unknown + " خوردم. روی بسته برای این مقدار ۲۷۰ کالری، ۱۳ پروتئین، ۳۲ کربوهیدرات و ۱۰ چربی نوشته. دیروز هم ناهار ۱۵۰ گرم خیار خوردم. شام چی بخورم؟");
  const { entries } = await saved();
  const [entry] = entries["2026-12-15"];
  assert.equal(entry.calories, 270);
  assert.equal(entry.protein, 13);
  assert.equal(entry.fat, 10);
  assert.equal(entry.carbs, 32);
  assert.equal(entry.grams, 150);
  assert.equal(entry.estimatedNutrition, true);
  assert.equal(requests[1].model, "gpt-6.1-terra");
  const meals = turn(requests[2]).meals;
  assert.deepEqual(meals.map(m => [m.date, m.meal, m.foods[0].row, m.foods[0].name]), [
    ["2026-12-15", "lunch", 0, unknown], ["2026-12-14", "lunch", 1, "خیار"],
  ]);
  assert.deepEqual(meals[0].totals, { calories: 180, protein: 9, carbs: 21, fat: 7 });
  assert.deepEqual(turn(requests[3]).diary[0].totals, nutrition);
  assert.match(await page.innerText("#assistantMessages"), /پیشنهاد تازه/);
});

test("review can recover an empty extraction and ask about just the missing amount across turns", async t => {
  const { queue, send, requests, saved, page } = await fixture(t);
  queue.push(answer("چی خوردی؟", [], "log"), review([], [], [food(1, "موز")], "چقدر خیار خوردی؟"),
    answer("", [food(1, "موز"), food(1, "خیار", { amount: 100, item_index: 1 })], "log"), review([0]));
  await send("ناهار ۱۵۰ گرم موز و خیار خوردم.");
  assert.match(await page.innerText("#assistantMessages"), /چقدر خیار/);
  await send("۱۰۰ گرم");
  const entries = (await saved()).entries["2026-12-15"];
  assert.deepEqual(entries.map(row => [row.name, row.grams]), [["موز", 150], ["خیار", 100]]);
  assert.match(JSON.stringify(requests[3].input), /ناهار ۱۵۰ گرم موز و خیار/);
  assert.equal(turn(requests[3]).meals[0].foods.length, 1);
});

test("a bad review cannot replace a valid row with an ungrounded food or implausible nutrition", async t => {
  const { page, queue, send, saved, requests } = await fixture(t);
  queue.push(answer("", [food(1, "خیار")], "log"),
    review([], [0], [food(1, "عدس پخته")]),
    review([], [0], [food(1, "خیار", { nutrition: { calories: 350, protein: 0, carbs: 0, fat: 0 } })]),
    review([0]));
  await send("۱۵۰ گرم خیار خوردم.");
  assert.deepEqual(await saved(), {});
  await page.click("#assistantRetry");
  await page.waitForSelector("#assistantRetry:visible");
  assert.deepEqual(await saved(), {});
  await page.click("#assistantRetry");
  await page.waitForSelector(".assistant-records");
  assert.equal(requests.length, 4);
  assert.equal((await saved()).entries["2026-12-15"][0].name, "خیار");
});

test("finish requires consent, removes only this chat and resets the composer without touching the diary", async t => {
  const { queue, send, saved, page, requests } = await fixture(t);
  queue.push(answer("گفتگوی دیگر"), answer("", [food(1, "موز")], "log"), review([0]), answer("پاسخ جدید"));
  await send("برای فردا چی بپزم؟");
  await page.click("#assistantNew");
  await send("۱۵۰ گرم موز خوردم");
  const diary = await saved();
  await page.fill("#assistantMessage", "ادامه");
  const finish = page.getByRole("button", { name: "پایان گفتگو", exact: true });
  assert.equal(await finish.isVisible(), true);
  page.once("dialog", dialog => dialog.dismiss());
  await finish.click();
  assert.equal(await page.inputValue("#assistantMessage"), "ادامه");
  assert.match(await page.innerText("#assistantMessages"), /موز/);
  page.once("dialog", dialog => dialog.accept());
  await finish.click();
  assert.equal(await page.inputValue("#assistantMessage"), "");
  assert.equal(await finish.isVisible(), false);
  await page.reload();
  assert.equal(await page.isVisible("#assistantEmpty"), true);
  assert.equal(await page.locator("#assistantMessages article").count(), 0);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("karafsak-chats-v1")));
  assert.equal(stored.active, null);
  assert.equal(stored.chats.length, 1);
  assert.match(JSON.stringify(stored), /گفتگوی دیگر/);
  assert.doesNotMatch(JSON.stringify(stored), /موز/);
  await send("چه غذایی درست کنم؟");
  assert.equal(turn(requests.at(-1)).turn, 1);
  assert.doesNotMatch(JSON.stringify(requests.at(-1).input), /موز|گفتگوی دیگر/);
  assert.match(await page.innerText("#assistantMessages"), /پاسخ جدید/);
  assert.deepEqual(await saved(), diary);
});

test("voice is available on launch and the transcript can request advice without logging a meal", async t => {
  const { page, queue, requests, saved } = await fixture(t, {}, "");
  assert.equal(await page.isVisible("#assistantRecord"), true);
  queue.push({ text: "برای وعده بعد چی بخورم؟" }, tool("today", 1), answer("پیشنهاد وعده"));
  await page.click("#assistantRecord");
  await page.waitForFunction(() => document.getElementById("assistantStatus").textContent.includes("در حال ضبط"));
  assert.equal(await page.isVisible("#assistantCancelRecording"), true);
  await page.waitForTimeout(500);
  await page.click("#assistantRecord");
  await page.getByText("پیشنهاد وعده", { exact: true }).waitFor();
  const multipart = requests[0].toString("latin1");
  assert.ok(multipart.includes('name="model"\r\n\r\ngroq.whisper-large-v3-turbo\r\n'));
  assert.ok(multipart.includes('name="language"\r\n\r\nfa\r\n'));
  assert.equal(turn(requests[1]).message, "برای وعده بعد چی بخورم؟");
  const diary = requests[2].input.find(item => item.type === "function_call_output");
  assert.equal(JSON.parse(diary.output)[0].remaining.protein, 100);
  assert.deepEqual(await saved(), {});
});

test("a short Opus voice note uses a speech bitrate and the Persian transcript logs the reported food", async t => {
  const { page, queue, requests, saved } = await fixture(t);
  queue.push({ text: " سلام من یک سیب خوردم" }, answer("", [
    food(1, "سیب", { amount: 1, unit: "count", grams_per_unit: 140 }),
  ], "log"), review([0]));
  await page.click("#assistantRecord");
  await page.waitForSelector("#assistantTimer:visible");
  const audio = await page.evaluate(() => {
    const recorder = assistantRecording.recorder;
    return { type: recorder.mimeType, bitrate: recorder.audioBitsPerSecond };
  });
  assert.match(audio.type, /opus/);
  assert.ok(audio.bitrate <= 48000, "Opus voice notes should not use the high default music bitrate");
  await page.waitForTimeout(500);
  await page.click("#assistantRecord");
  await page.waitForSelector(".assistant-records");
  assert.equal(requests.length, 3);
  assert.equal(turn(requests[1]).message, "سلام من یک سیب خوردم");
  assert.equal(turn(requests[2]).message, "سلام من یک سیب خوردم");
  const entries = (await saved()).entries["2026-12-15"];
  assert.equal(entries.length, 1);
  assert.match(entries[0].name, /^سیب/);
  assert.equal(entries[0].grams, 140);
});

test("an unsupported transcription model is distinct from a bad recording and never retried", async t => {
  const { page, saved } = await fixture(t);
  let uploads = 0;
  const errors = [
    { type: "invalid_request", param: null, code: "invalid_request",
      message: "Requested model 'test' not supported by the v1/audio/transcriptions endpoint." },
    { type: "invalid_request", param: "file", message: "Invalid file format" },
    { type: "invalid_request", param: "language", message: "Invalid language" },
  ];
  await page.route("**/api/avalai/audio/transcriptions", route =>
    route.fulfill({ status: 400, json: { error: errors[uploads++] } }));
  for (const expected of [/مدل تبدیل صدا/, /فایل صوتی/, /درخواست تبدیل صدا/]) {
    await page.click("#assistantRecord");
    await page.waitForSelector("#assistantTimer:visible");
    await page.waitForTimeout(300);
    await page.click("#assistantRecord");
    await page.waitForSelector("#assistantStatus.assistant-error");
    assert.match(await page.innerText("#assistantStatus"), expected);
    assert.equal(await page.isVisible("#assistantRetry"), false);
  }
  assert.equal(uploads, 3);
  assert.deepEqual(await saved(), {});
});

test("advice reads only requested dates, using dashboard targets and exercise adjustment", async t => {
  const { queue, send, requests, saved } = await fixture(t, {
    profile: { weight: 72, age: 30, secret: "private-profile" },
    goal: 1800, proteinGoal: 120, carbsGoal: 200, fatGoal: 65,
    entries: {
      "2026-12-13": [{ name: "private-meal", calories: 22 }],
      "2026-12-14": [{ mealId: "dinner", name: "عدسی", grams: 250, calories: 300, protein: 20, carbs: 42, fat: 4 }],
      "2026-12-15": [{ mealId: "lunch", name: "املت", grams: 100, calories: 175, protein: 13, carbs: 6, fat: 11 }],
    },
    exerciseLogs: { "2026-12-15": [{ title: "پیاده‌روی", calories: 100 }] },
  });
  const lookup = tool("today", 2);
  const context = { type: "reasoning", id: "rs_1", summary: [], encrypted_content: "opaque-token" };
  lookup.output.unshift(context);
  queue.push(lookup, answer("مرور و دستور پخت"));
  const original = await saved();
  await send("غذاهای دیروز و امروز رو مقایسه کن و برای وعده بعد دستور پخت بده");
  assert.ok(requests[0].tools.some(item => item.name === "read_diary"));
  assert.deepEqual(requests[1].input.find(item => item.type === "reasoning"), context);
  assert.doesNotMatch(JSON.stringify(requests[0]), /عدسی|املت|private-/);
  const data = JSON.parse(requests[1].input.find(item => item.type === "function_call_output").output);
  assert.equal(data[0].date, "2026-12-14");
  assert.equal(data[0].foods[0].name, "عدسی");
  assert.equal(data[1].foods[0].meal, "lunch");
  assert.deepEqual(data[1].goals, { calories: 1900, protein: 120, carbs: 200, fat: 65 });
  assert.deepEqual(data[1].remaining, { calories: 1725, protein: 107, carbs: 194, fat: 54 });
  assert.doesNotMatch(JSON.stringify(requests), /private-|fixture-key/);
  assert.deepEqual(await saved(), original);
});

test("an advice reply cannot add a recipe ingredient even with a matching source quote", async t => {
  const { queue, send, saved } = await fixture(t);
  queue.push(answer("روش پخت", [food(1, "برنج")]));
  await send("با ۱۵۰ گرم برنج چه غذایی درست کنم؟");
  assert.deepEqual(await saved(), {});
});

test("only unmatched portions go to the estimate call, become quick foods and survive undo on reload", async t => {
  const { queue, requests, page, send, saved } = await fixture(t);
  queue.push(answer("", [food(1, "برنج"), food(1, unknown, {
    item_index: 1, amount: 2, unit: "عدد", grams_per_unit: 80, date: "yesterday", meal: "dinner",
  })], "log"), response({ estimates: [{ index: 0, calories: 320, protein: 14, carbs: 39, fat: 12 }] }), review([0, 1]));
  await send("۱۵۰ گرم برنج خوردم و دیشب هم ۲ عدد " + unknown + " خوردم");
  assert.equal(requests.length, 3);
  assert.deepEqual(JSON.parse(requests[1].input), [{ index: 0, name: unknown, grams: 160 }]);
  const { entries, usage } = await saved();
  const entry = entries["2026-12-14"][0];
  assert.equal(entries["2026-12-15"][0].mealId, "lunch");
  assert.equal(entry.quickCalories, true);
  assert.equal(entry.mealId, "dinner");
  assert.equal(entry.calories, 320);
  assert.equal(entry.grams, 160);
  assert.equal(entry.protein, 14);
  assert.equal(usage["quick-calories"], undefined);
  const estimatedRow = page.locator(".assistant-records li").last();
  assert.equal((await estimatedRow.innerText()).replace(/\s+/g, " "), unknown + " حدود ۱۶۰ گرم · شام ۳۲۰ کالری");
  await page.reload();
  await estimatedRow.getByRole("button", { name: /مشاهدهٔ دفتر/ }).click();
  assert.equal(await page.isVisible("#diary"), true);
  assert.equal(await page.locator("#diary .entry-name").innerText(), unknown);
  await page.click(".bottom-navigation [href='#assistant']");
  await page.reload();
  await page.getByText("واگرد ثبت‌های این پیام").click();
  assert.deepEqual((await saved()).entries["2026-12-14"], []);
  await page.reload();
  assert.equal(await page.getByText("واگرد شد", { exact: true }).isVisible(), true);
});

test("bad calorie estimates never reach the diary, complete catalog matches are still saved", async t => {
  const { queue, send, saved } = await fixture(t);
  queue.push(answer("", [food(1, "موز"), food(1, unknown, { item_index: 1 })], "log"),
    response({ estimates: [{ index: 0, calories: -300, protein: 0, carbs: 0, fat: 0 }] }), review([0, 1]));
  await send("۱۵۰ گرم موز و ۱۵۰ گرم " + unknown + " خوردم");
  const entries = (await saved()).entries["2026-12-15"];
  assert.equal(entries.length, 1);
  assert.equal(entries[0].name, "موز");
});

test("history switches and continues only the selected chat, then forgets it without removing diary entries", async t => {
  const { page, queue, send, requests, saved } = await fixture(t);
  queue.push(answer("مرور اول"), answer("دوم", [food(1, "موز")], "log"), review([0]), answer("ادامهٔ اول"));
  await send("دیروز چه غذاهایی خوردم؟");
  await page.click("#assistantNew");
  await send("۱۵۰ گرم موز خوردم");
  await page.reload();
  assert.match(await page.innerText("#assistantMessages"), /موز/);
  await page.click("#assistantHistoryButton");
  await page.locator("dialog").getByText("دیروز چه غذاهایی خوردم؟").click();
  assert.doesNotMatch(await page.innerText("#assistantMessages"), /موز/);
  await send("حالا چی بخورم؟");
  assert.match(JSON.stringify(requests[3].input), /مرور اول/);
  assert.doesNotMatch(JSON.stringify(requests[3].input), /موز/);
  assert.equal(turn(requests[3]).turn, 2);
  await page.click("#assistantHistoryButton");
  page.once("dialog", dialog => dialog.accept());
  await page.locator("dialog .assistant-chat-delete").first().click();
  await page.reload();
  await page.click("#assistantHistoryButton");
  assert.doesNotMatch(await page.innerText("dialog"), /دیروز چه/);
  assert.equal((await saved()).entries["2026-12-15"].length, 1);
});

test("the small-screen voice home shows prompt labels and text entry without scrolling", async t => {
  const { page } = await fixture(t);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.evaluate(() => document.fonts.ready);
  const clipped = await page.evaluate(() => {
    const thread = document.getElementById("assistantThread");
    return thread.scrollHeight - thread.clientHeight;
  });
  assert.equal(clipped, 0);
});

test("reviewing a selected past day is read-only and excludes other dates and exercise already in goals", async t => {
  const { page, queue, requests, saved } = await fixture(t, {
    diet: "maintain", goal: 2200,
    entries: {
      "2026-12-14": [{ mealId: "lunch", name: "عدس", calories: 300, protein: 15, carbs: 51, fat: 4 }],
      "2026-12-15": [{ mealId: "breakfast", name: "نیمرو", calories: 170 }],
    },
    exerciseLogs: { "2026-12-14": [{ title: "پیاده‌روی", calories: 100 }] },
  }, "#diary");
  const original = await saved();
  queue.push(answer("تحلیل دیروز", [food(1, "غذاهای", { food_query: "برنج" })], "log"));
  await page.click("#previousDay");
  await page.click("#assistantReviewDay");
  await page.getByText("تحلیل دیروز").waitFor();
  assert.equal(requests.length, 1);
  const day = turn(requests[0]).diary[0];
  assert.equal(day.date, "2026-12-14");
  assert.equal(day.remaining.calories, 1900);
  assert.equal(day.foods[0].name, "عدس");
  assert.doesNotMatch(JSON.stringify(requests), /نیمرو/);
  assert.deepEqual(await saved(), original);
});

test("mixed voice-style journal and meal request uses actual totals including the just-added food", async t => {
  const { queue, send, requests, saved, page } = await fixture(t, {
    customFoods: [{ id: "my-soup", custom: true, name: "سوپ جو مامان", calories: 100, protein: 6, carbs: 10, fat: 4 }],
  });
  queue.push(answer("", [food(1, "سوپ جو مامان")], "log_and_advice"), review([0]), answer("پیشنهاد براساس ناهار"));
  await send("۱۵۰ گرم سوپ جو مامان خوردم. برای شام چی پیشنهاد می‌کنی؟");
  assert.equal(requests.length, 3);
  assert.deepEqual(turn(requests[2]).diary[0].remaining, { calories: 1850, protein: 91, carbs: 235, fat: 64 });
  assert.match(await page.innerText("#assistantMessages"), /پیشنهاد براساس ناهار/);
  assert.equal((await saved()).entries["2026-12-15"].length, 1);
});

test("previous advice cannot become the source of a new diary item", async t => {
  const { queue, send, saved } = await fixture(t);
  queue.push(answer("دستور با برنج"), answer("", [food(1, "برنج"), food(2, "موز")], "log"), review([0]));
  await send("برنج رو چطوری بپزم؟");
  await send("۱۵۰ گرم موز خوردم");
  const entries = (await saved()).entries["2026-12-15"];
  assert.deepEqual(entries.map(row => row.name), ["موز"]);
});

test("activity lookups still resolve, history excludes body data, delete-all removes chats and key", async t => {
  const { queue, send, page, saved } = await fixture(t, { profile: { weight: 72, age: 30, height: 172, sex: "male" } });
  queue.push({ status: "completed", output: [{ type: "function_call", id: "fc_ex", call_id: "call_ex",
    name: "find_exercises", arguments: JSON.stringify({ query: "پیاده روی تند" }) }] },
  response({ intent: "log", reply: "", foods: [], exercises: [{
    source_turn: 1, source_quote: "پیاده‌روی", date: "today", item_index: 0,
    activity_id: "17190", variant_code: "17200", minutes: 30, weight_kg: null,
  }] }));
  await send("۳۰ دقیقه پیاده‌روی تند کردم");
  assert.equal((await saved()).exerciseLogs["2026-12-15"][0].details.weight, 72);
  const chats = () => page.evaluate(() => localStorage.getItem("karafsak-chats-v1"));
  assert.doesNotMatch(await chats(), /"weight":|"height":|fixture-key/);
  await page.click(".bottom-navigation [href='#settings']");
  page.once("dialog", dialog => dialog.accept());
  await page.click("[data-action='delete-all-data']");
  assert.equal(await chats(), null);
  assert.equal(await page.evaluate(() => localStorage.getItem("karafsak-avalai-key")), null);
});

test("a failed estimate retries only the portion, without duplicating or resending the full message", async t => {
  const { queue, send, requests, page, saved } = await fixture(t);
  queue.push(answer("", [food(1, unknown)], "log"), { status: "incomplete" });
  await send("ناهار ۱۵۰ گرم " + unknown + " خوردم");
  assert.deepEqual(await saved(), {});
  queue.push(response({ estimates: [{ index: 0, calories: 270, protein: 13, carbs: 32, fat: 10 }] }), review([0]));
  await page.click("#assistantRetry");
  await page.waitForSelector(".assistant-records");
  assert.equal(requests.length, 4);
  assert.equal(requests[1].input, requests[2].input);
  assert.equal((await saved()).entries["2026-12-15"].length, 1);
});

test("the microphone stays in place during follow-up recording and cancel never sends audio", async t => {
  const { queue, page, send, requests } = await fixture(t);
  queue.push(answer("پاسخ اول"));
  await send("امروز چه غذایی درست کنم؟");
  const mic = page.locator("#assistantRecord");
  const before = await mic.boundingBox();
  await mic.click();
  await page.waitForSelector("#assistantTimer:visible");
  const during = await mic.boundingBox();
  await page.click("#assistantCancelRecording");
  assert.ok(Math.abs(before.x - during.x) < 3);
  assert.ok(Math.abs(before.y - during.y) < 3);
  assert.equal(requests.length, 1);
});

test("a restored chat with incomplete activity details cannot block new messages", async t => {
  const { queue, page, send, requests } = await fixture(t);
  await page.evaluate(() => {
    localStorage.setItem("karafsak-chats-v1", JSON.stringify({
      active: "incomplete", chats: [{ id: "incomplete", updated: Date.now(), history: [{
        turn: { turn: 1, message: "دیروز تمرین کردم" }, reply: "", records: [{
          kind: "exercise", date: "2026-12-14", entry: { id: "abc" },
        }],
      }] }],
    }));
  });
  await page.reload();
  queue.push(answer("پیام تازه"));
  await send("غذاهای امروز رو تحلیل کن");
  assert.equal(turn(requests[0]).turn, 1);
});

test("a recipe opens on its first step, with today's macros and no extra diary lookup", async t => {
  const { queue, requests, saved, page } = await fixture(t, {
    entries: { "2026-12-15": [{ name: "نان", mealId: "breakfast", grams: 100, protein: 10, calories: 250 }] },
  });
  const reply = "مواد لازم برای یک نفر\n" + "۱. مواد را آماده کن.\n".repeat(34);
  queue.push(answer(reply));
  await page.click("[data-prompt='recipe']");
  await page.waitForSelector("#assistantMessages .assistant-bubble:not(.assistant-bubble-user)");
  const top = await page.locator("#assistantThread").boundingBox();
  const bubble = await page.locator("#assistantMessages article").last().boundingBox();
  assert.ok(bubble.y >= top.y - 1, "The beginning of a long recipe must be visible");
  assert.equal(requests.length, 1);
  assert.equal(turn(requests[0]).diary[0].remaining.protein, 90);
  assert.equal((await saved()).entries["2026-12-15"].length, 1);
});

test("date lookup accepts Persian digits and rejects future or overly broad reads", async t => {
  const { queue, requests, send } = await fixture(t, {
    entries: { "2026-12-14": [{ mealId: "lunch", name: "سالاد", calories: 200 }] },
  });
  queue.push(tool("j:۱۴۰۵-۰۹-۲۳", 1), tool("2026-12-16", 1), tool("today", 30), answer("مرور سالاد"));
  await send("۲۳ آذر ۱۴۰۵ چه غذایی خوردم؟");
  const results = requests.at(-1).input.filter(item => item.type === "function_call_output").map(item => JSON.parse(item.output));
  assert.equal(results[0][0]?.date, "2026-12-14");
  assert.ok(results[1].error);
  assert.ok(results[2].error);
});
