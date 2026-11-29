"use strict";

const API_BASE = "https://api.karafsapp.com/api/content";
const STORAGE_KEY = "karafs-food-log-v1";
const CATALOG_DB_NAME = "karafs-food-catalog-v1";
const CATALOG_STORE_NAME = "catalog";
const CATALOG_CACHE_KEY = "complete";
const CATALOG_CACHE_MAX_AGE = 24 * 60 * 60 * 1000;
const DEFAULT_GOAL = 2000;
const ringLength = 270.18;
const numberFormat = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 });

const fallbackCategories = [
  { id: "69563bf4-e27d-456f-97f9-37b99eb0ec29", name: "چربی‌ها" },
  { id: "beans", name: "حبوبات" },
  { id: "sweets", name: "شیرینی‌ها" },
  { id: "dairy", name: "لبنیات" },
  { id: "rice", name: "پلوها" },
  { id: "grains", name: "نان و غلات" },
  { id: "nuts", name: "مغزها" },
  { id: "meat", name: "گوشت‌ها" },
  { id: "misc", name: "متفرقه" },
  { id: "vegetables", name: "سبزیجات" },
  { id: "fruit", name: "میوه‌ها" },
];

const fallbackFoods = [
  { id: "oil-corn", name: "روغن ذرت", categoryId: fallbackCategories[0].id, calories: 884, fat: 100, unit: "قاشق غذاخوری", gramsPerUnit: 14 },
  { id: "oil-olive", name: "روغن زیتون", categoryId: fallbackCategories[0].id, calories: 884, fat: 100, unit: "قاشق غذاخوری", gramsPerUnit: 14 },
  { id: "oil-sesame", name: "روغن کنجد", categoryId: fallbackCategories[0].id, calories: 884, fat: 100, unit: "قاشق غذاخوری", gramsPerUnit: 14 },
  { id: "oil-avocado", name: "روغن آووکادو", categoryId: fallbackCategories[0].id, calories: 884, fat: 100, unit: "قاشق غذاخوری", gramsPerUnit: 14 },
  { id: "oil-sunflower", name: "روغن آفتابگردان", categoryId: fallbackCategories[0].id, calories: 884, fat: 100, unit: "قاشق غذاخوری", gramsPerUnit: 14 },
  { id: "lentil-cooked", name: "عدس پخته", categoryId: "beans", calories: 116, protein: 9, carbs: 20, fiber: 8, unit: "کاسه", gramsPerUnit: 180 },
  { id: "chickpea-cooked", name: "نخود پخته", categoryId: "beans", calories: 164, protein: 9, carbs: 27, fiber: 8, unit: "کاسه", gramsPerUnit: 160 },
  { id: "sugar", name: "شکر", categoryId: "sweets", calories: 387, carbs: 100, unit: "قاشق چای‌خوری", gramsPerUnit: 4 },
  { id: "dark-chocolate", name: "شکلات تلخ", categoryId: "sweets", calories: 598, protein: 8, carbs: 46, fat: 43, unit: "تکه", gramsPerUnit: 10 },
  { id: "milk", name: "شیر کم‌چرب", categoryId: "dairy", calories: 42, protein: 3.4, carbs: 5, fat: 1, unit: "لیوان", gramsPerUnit: 240 },
  { id: "yogurt", name: "ماست کم‌چرب", categoryId: "dairy", calories: 63, protein: 5.3, carbs: 7, fat: 1.6, unit: "کاسه", gramsPerUnit: 200 },
  { id: "cheese", name: "پنیر سفید", categoryId: "dairy", calories: 264, protein: 14, carbs: 4, fat: 21, unit: "قوطی کبریت", gramsPerUnit: 30 },
  { id: "rice-cooked", name: "برنج پخته", categoryId: "rice", calories: 130, protein: 2.7, carbs: 28, fat: 0.3, unit: "کفگیر", gramsPerUnit: 100 },
  { id: "zereshk-rice", name: "زرشک‌پلو با مرغ", categoryId: "rice", calories: 180, protein: 8, carbs: 27, fat: 4.5, unit: "بشقاب", gramsPerUnit: 350 },
  { id: "bread-sangak", name: "نان سنگک", categoryId: "grains", calories: 259, protein: 9, carbs: 54, fat: 1.2, unit: "کف دست", gramsPerUnit: 30 },
  { id: "bread-lavash", name: "نان لواش", categoryId: "grains", calories: 285, protein: 9, carbs: 58, fat: 1.5, unit: "ورق", gramsPerUnit: 25 },
  { id: "oats", name: "جو دوسر پرک", categoryId: "grains", calories: 389, protein: 17, carbs: 66, fat: 7, unit: "پیمانه", gramsPerUnit: 40 },
  { id: "almonds", name: "بادام", categoryId: "nuts", calories: 579, protein: 21, carbs: 22, fat: 50, unit: "عدد", gramsPerUnit: 1.2 },
  { id: "walnuts", name: "گردو", categoryId: "nuts", calories: 654, protein: 15, carbs: 14, fat: 65, unit: "عدد", gramsPerUnit: 5 },
  { id: "egg", name: "تخم‌مرغ آب‌پز", categoryId: "meat", calories: 155, protein: 13, carbs: 1.1, fat: 11, unit: "عدد", gramsPerUnit: 50 },
  { id: "chicken", name: "سینه مرغ پخته", categoryId: "meat", calories: 165, protein: 31, carbs: 0, fat: 3.6, unit: "تکه", gramsPerUnit: 120 },
  { id: "beef", name: "گوشت گوساله پخته", categoryId: "meat", calories: 250, protein: 26, carbs: 0, fat: 15, unit: "کف دست", gramsPerUnit: 100 },
  { id: "tea-sugar", name: "چای بدون قند", categoryId: "misc", calories: 1, carbs: 0, unit: "لیوان", gramsPerUnit: 240 },
  { id: "cucumber", name: "خیار", categoryId: "vegetables", calories: 15, protein: 0.7, carbs: 3.6, unit: "عدد متوسط", gramsPerUnit: 150 },
  { id: "tomato", name: "گوجه‌فرنگی", categoryId: "vegetables", calories: 18, protein: 0.9, carbs: 3.9, unit: "عدد متوسط", gramsPerUnit: 120 },
  { id: "apple", name: "سیب", categoryId: "fruit", calories: 52, protein: 0.3, carbs: 14, unit: "عدد متوسط", gramsPerUnit: 180 },
  { id: "banana", name: "موز", categoryId: "fruit", calories: 89, protein: 1.1, carbs: 23, fat: 0.3, unit: "عدد متوسط", gramsPerUnit: 120 },
];

const meals = [
  { id: "breakfast", title: "صبحانه", suggestion: "۴۲۸ تا ۴۷۳", icon: "🌤️" },
  { id: "snack1", title: "میان‌وعده اول", suggestion: "۲۱۴ تا ۲۳۷", icon: "🍎" },
  { id: "lunch", title: "ناهار", suggestion: "۷۴۹ تا ۸۲۷", icon: "🍲" },
  { id: "snack2", title: "میان‌وعده دوم", suggestion: "۲۱۴ تا ۲۳۷", icon: "🥛" },
  { id: "dinner", title: "شام", suggestion: "۴۲۸ تا ۴۷۳", icon: "🍽️" },
  { id: "snack3", title: "میان‌وعده سوم", suggestion: "۱۰۷ تا ۱۱۹", icon: "🍵" },
];

function freshState() {
  return { goal: DEFAULT_GOAL, entries: {}, favorites: [], customFoods: [], usage: {} };
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!saved || typeof saved !== "object") return freshState();
    return {
      ...freshState(),
      ...saved,
      goal: Number(saved.goal) > 0 ? Number(saved.goal) : DEFAULT_GOAL,
      entries: saved.entries && typeof saved.entries === "object" ? saved.entries : {},
      favorites: Array.isArray(saved.favorites) ? saved.favorites : [],
      customFoods: Array.isArray(saved.customFoods) ? saved.customFoods : [],
      usage: saved.usage && typeof saved.usage === "object" ? saved.usage : {},
    };
  } catch (_) {
    return freshState();
  }
}

const state = loadState();
let selectedDate = localDateKey(new Date());
let categories = fallbackCategories.slice();
let remoteFoods = [];
let remoteLoaded = new Set();
let remoteLoading = new Map();
let apiUnavailable = false;
let apiNeedsLogin = false;
let remoteCategoriesLoaded = false;
let catalogLoading = false;
let catalogLoaded = false;
let catalogSyncPromise = null;
let activeMeal = "breakfast";
let activeCategory = null;
let activeTab = "all";
let selectedFood = null;
let deferredInstallPrompt = null;
const dialog = document.getElementById("foodDialog");

function localDateKey(date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

function dateFromKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

function formatNumber(value) {
  const safe = Number.isFinite(Number(value)) ? Number(value) : 0;
  return numberFormat.format(Math.max(0, safe));
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) { showToast("ذخیره‌سازی در این مرورگر در دسترس نیست."); }
}

function entriesForSelectedDate() {
  return Array.isArray(state.entries[selectedDate]) ? state.entries[selectedDate] : [];
}

function totalsForSelectedDate() {
  return entriesForSelectedDate().reduce((totals, entry) => {
    totals.calories += Number(entry.calories) || 0;
    totals.protein += Number(entry.protein) || 0;
    totals.carbs += Number(entry.carbs) || 0;
    totals.fat += Number(entry.fat) || 0;
    return totals;
  }, { calories: 0, protein: 0, carbs: 0, fat: 0 });
}

function renderDashboard() {
  const date = dateFromKey(selectedDate);
  const today = localDateKey(new Date());
  const dateLabel = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { weekday: "long", day: "numeric", month: "long" }).format(date);
  document.getElementById("selectedDate").textContent = selectedDate === today ? "امروز" : dateLabel.split(" ")[0];
  document.getElementById("dateCaption").textContent = dateLabel;
  document.getElementById("goToday").hidden = selectedDate === today;

  const totals = totalsForSelectedDate();
  const goal = Number(state.goal) || DEFAULT_GOAL;
  const remaining = Math.max(0, goal - totals.calories);
  const ratio = Math.min(1, totals.calories / goal);
  const ring = document.getElementById("ringValue");
  ring.style.strokeDashoffset = String(ringLength * (1 - ratio));
  document.getElementById("remainingCalories").textContent = formatNumber(remaining);
  document.getElementById("consumedCalories").textContent = formatNumber(totals.calories);
  document.getElementById("goalCalories").textContent = formatNumber(goal);
  document.getElementById("footerCalories").textContent = formatNumber(totals.calories);
  document.getElementById("footerGoal").textContent = formatNumber(goal);
  document.getElementById("progressFill").style.width = `${ratio * 100}%`;
  document.getElementById("proteinTotal").textContent = formatNumber(totals.protein);
  document.getElementById("carbsTotal").textContent = formatNumber(totals.carbs);
  document.getElementById("fatTotal").textContent = formatNumber(totals.fat);

  const mealEntries = entriesForSelectedDate();
  document.getElementById("mealCount").textContent = `${formatNumber(mealEntries.length)} مورد`;
  document.getElementById("mealList").innerHTML = meals.map(meal => {
    const items = mealEntries.filter(entry => entry.mealId === meal.id);
    const mealCalories = items.reduce((sum, item) => sum + (Number(item.calories) || 0), 0);
    const rows = items.map(item => `
      <div class="food-entry">
        <div><div class="entry-name">${escapeHtml(item.name)}</div><span class="entry-amount">${item.quickCalories ? "ثبت سریع" : `${formatNumber(item.amount)} ${escapeHtml(item.unit)}`}</span></div>
        <strong class="entry-kcal">${formatNumber(item.calories)} کالری</strong>
        <button class="remove-entry" type="button" data-action="remove-entry" data-id="${escapeHtml(item.id)}" aria-label="حذف ${escapeHtml(item.name)}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3"/></svg>
        </button>
      </div>`).join("");
    return `
      <article class="meal-card">
        <div class="meal-head">
          <div class="meal-icon" aria-hidden="true">${meal.icon}</div>
          <div class="meal-title"><h3>${meal.title}</h3><p>پیشنهاد: ${meal.suggestion} کالری</p></div>
          <div class="meal-calories"><strong>${formatNumber(mealCalories)}</strong><span>کالری</span></div>
        </div>
        ${items.length ? `<div class="food-entries">${rows}</div>` : ""}
        <button class="meal-add" type="button" data-action="add-food" data-meal="${meal.id}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
          افزودن ${meal.title}
        </button>
      </article>`;
  }).join("");
}

function unwrapArray(payload) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];
  for (const key of ["data", "items", "results", "result", "content", "foodCategories", "foods", "records", "value"]) {
    const value = payload[key];
    if (Array.isArray(value)) return value;
    if (value && typeof value === "object") {
      const nested = unwrapArray(value);
      if (nested.length) return nested;
    }
  }
  return [];
}

function firstValue(object, keys, fallback = "") {
  for (const key of keys) if (object?.[key] !== undefined && object[key] !== null && object[key] !== "") return object[key];
  return fallback;
}

function asNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

async function fetchJson(url) {
  const response = await fetch(url, { headers: { Accept: "application/json" }, credentials: "omit", cache: "no-store" });
  if (response.status === 401 || response.status === 403) {
    apiUnavailable = true;
    apiNeedsLogin = true;
  }
  if (!response.ok) throw new Error(`food api ${response.status}`);
  return response.json();
}

function openCatalogDatabase() {
  return new Promise(resolve => {
    if (!("indexedDB" in window)) return resolve(null);
    const request = indexedDB.open(CATALOG_DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(CATALOG_STORE_NAME)) db.createObjectStore(CATALOG_STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
}

async function readCachedCatalog() {
  const db = await openCatalogDatabase();
  if (!db) return null;
  return new Promise(resolve => {
    const request = db.transaction(CATALOG_STORE_NAME, "readonly").objectStore(CATALOG_STORE_NAME).get(CATALOG_CACHE_KEY);
    request.onsuccess = () => { const result = request.result || null; db.close(); resolve(result); };
    request.onerror = () => { db.close(); resolve(null); };
  });
}

async function writeCachedCatalog() {
  const db = await openCatalogDatabase();
  if (!db) return false;
  return new Promise(resolve => {
    const transaction = db.transaction(CATALOG_STORE_NAME, "readwrite");
    transaction.objectStore(CATALOG_STORE_NAME).put({
      complete: true,
      fetchedAt: Date.now(),
      categories,
      foods: remoteFoods,
      categoryIds: categories.map(category => String(category.id)),
    }, CATALOG_CACHE_KEY);
    transaction.oncomplete = () => { db.close(); resolve(true); };
    transaction.onerror = () => { db.close(); resolve(false); };
    transaction.onabort = () => { db.close(); resolve(false); };
  });
}

async function loadCategories() {
  try {
    const payload = await fetchJson(`${API_BASE}/foodCategory`);
    const rows = unwrapArray(payload);
    const mapped = rows.filter(row => row && typeof row === "object").map(row => ({
      id: String(firstValue(row, ["id", "foodCategoryId", "categoryId", "_id"])),
      name: String(firstValue(row, ["name", "title", "foodCategoryName", "categoryName", "persianName", "label"])),
    })).filter(category => category.id && category.name);
    if (mapped.length) {
      categories = mapped;
      remoteCategoriesLoaded = true;
    } else apiUnavailable = true;
  } catch (_) {
    apiUnavailable = true;
  }
}

function mapRemoteFood(row, categoryId) {
  const name = String(firstValue(row, ["name", "title", "foodName", "persianName", "label"]));
  if (!name) return null;
  return {
    id: String(firstValue(row, ["id", "foodId", "_id"], `${categoryId}-${name}`)),
    name,
    categoryId: String(categoryId),
    calories: asNumber(firstValue(row, ["caloriesPer100g", "caloriesPer100Gr", "caloriePer100Gram", "calories", "calorie", "kcal", "energyKcal", "energy", "calorieValue"])),
    protein: asNumber(firstValue(row, ["protein", "proteinPer100g", "proteinGr"])),
    carbs: asNumber(firstValue(row, ["carbohydrates", "carbs", "carbohydrate", "carbohydratesPer100g"])),
    fat: asNumber(firstValue(row, ["fat", "fatPer100g", "fatGr"])),
    unit: String(firstValue(row, ["unit", "unitName"], "گرم")),
    gramsPerUnit: asNumber(firstValue(row, ["gramsPerUnit", "unitGr", "weightInGrams"]), 1),
    source: "api",
  };
}

async function loadFoodsForCategory(categoryId) {
  const key = String(categoryId);
  if (remoteLoaded.has(key)) return;
  if (remoteLoading.has(key)) return remoteLoading.get(key);
  const pending = (async () => {
    try {
      const url = new URL(`${API_BASE}/food/byCategory`);
      url.searchParams.set("categoryId", key);
      const payload = await fetchJson(url.toString());
      const rows = unwrapArray(payload);
      const mapped = rows.map(row => mapRemoteFood(row, key)).filter(Boolean);
      remoteFoods = [...remoteFoods.filter(food => String(food.categoryId) !== key), ...mapped];
      remoteLoaded.add(key);
    } catch (_) {
      apiUnavailable = true;
    } finally {
      remoteLoading.delete(key);
    }
  })();
  remoteLoading.set(key, pending);
  return pending;
}

async function loadAllRemoteFoods() {
  const queue = categories.filter(category => !remoteLoaded.has(String(category.id))).slice();
  const workerCount = Math.min(4, queue.length);
  await Promise.all(Array.from({ length: workerCount }, async () => {
    while (queue.length && !apiUnavailable) {
      const category = queue.shift();
      await loadFoodsForCategory(category.id);
    }
  }));
}

async function syncRemoteCatalog() {
  if (catalogSyncPromise) return catalogSyncPromise;
  catalogSyncPromise = (async () => {
    catalogLoading = true;
    updateCatalogNotice();
    if (!apiUnavailable && !remoteCategoriesLoaded) await loadCategories();
    if (!apiUnavailable && remoteCategoriesLoaded) await loadAllRemoteFoods();
    const complete = remoteCategoriesLoaded && !apiUnavailable && categories.every(category => remoteLoaded.has(String(category.id)));
    catalogLoaded = complete || (remoteFoods.length > 0 && catalogLoaded);
    if (complete) await writeCachedCatalog();
  })().catch(() => {
    apiUnavailable = true;
  }).finally(() => {
    catalogLoading = false;
    catalogSyncPromise = null;
    updateCatalogNotice();
    if (dialog.open && dialog.querySelector("#catalogContent")) renderCatalogContent();
  });
  return catalogSyncPromise;
}

async function initializeCatalog() {
  const cached = await readCachedCatalog();
  if (cached && Array.isArray(cached.categories) && Array.isArray(cached.foods)) {
    if (cached.categories.length) {
      categories = cached.categories;
      remoteCategoriesLoaded = true;
    }
    remoteFoods = cached.foods;
    remoteLoaded = new Set(Array.isArray(cached.categoryIds) ? cached.categoryIds.map(String) : []);
    catalogLoaded = cached.complete === true;
    const isFresh = catalogLoaded && Date.now() - Number(cached.fetchedAt || 0) < CATALOG_CACHE_MAX_AGE;
    if (isFresh) return;
    remoteLoaded = new Set();
    remoteCategoriesLoaded = false;
  }
  await syncRemoteCatalog();
}

function allFoods() {
  const byId = new Map();
  for (const food of [...fallbackFoods, ...remoteFoods, ...state.customFoods]) byId.set(String(food.id), food);
  return [...byId.values()];
}

function foodCalories(food) {
  return asNumber(firstValue(food, ["calories", "caloriesPer100g", "calorie", "kcal"]));
}

function apiNoticeText() {
  if (apiNeedsLogin) {
    return remoteFoods.length
      ? `اتصال تازه به فهرست کرفس نیازمند ورود است؛ ${formatNumber(remoteFoods.length)} غذای ذخیره‌شده حفظ شده است.`
      : "دریافت آنلاین فهرست کرفس به ورود نیاز دارد؛ برای استفاده بدون ورود، فهرست محلی آماده است.";
  }
  if (catalogLoading) return `در حال دریافت همه‌ی غذاها از سرور؛ ${formatNumber(remoteFoods.length)} مورد دریافت شده است.`;
  if (catalogLoaded) return `فهرست کامل ${formatNumber(remoteFoods.length)} غذای سرور روی این دستگاه ذخیره شد.`;
  if (apiUnavailable) return "بانک غذای آنلاین در دسترس نیست؛ فهرست محلی برای ثبت غذا آماده است.";
  if (remoteFoods.length) return `${formatNumber(remoteFoods.length)} غذای ذخیره‌شده آماده است؛ همگام‌سازی در پس‌زمینه ادامه دارد.`;
  return "فهرست کامل غذاها به‌محض دسترسی به سرور دریافت می‌شود.";
}

function updateCatalogNotice() {
  const notice = dialog.querySelector("#apiNotice");
  if (!notice) return;
  notice.className = `api-notice ${apiUnavailable ? "attention" : ""}`;
  notice.textContent = apiNoticeText();
}

function foodRowsMarkup(foodList) {
  if (!foodList.length) return `<div class="empty-catalog">غذایی پیدا نشد.<br>نام دیگری جست‌وجو کنید یا یک غذای شخصی بسازید.</div>`;
  return foodList.map(food => {
    const isFavorite = state.favorites.includes(String(food.id));
    return `<div class="food-row">
      <button class="favorite-button ${isFavorite ? "active" : ""}" type="button" data-action="favorite" data-id="${escapeHtml(food.id)}" aria-label="${isFavorite ? "حذف از" : "افزودن به"} پرتکرارها">${isFavorite ? "★" : "☆"}</button>
      <button class="food-select" type="button" data-action="choose-food" data-id="${escapeHtml(food.id)}"><strong>${escapeHtml(food.name)}</strong><span>${formatNumber(foodCalories(food))} کالری در ۱۰۰ گرم</span></button>
      <span class="category-meta">افزودن</span>
    </div>`;
  }).join("");
}

function renderCatalogContent() {
  const content = dialog.querySelector("#catalogContent");
  if (!content) return;
  const query = dialog.querySelector("#foodSearch")?.value.trim().toLocaleLowerCase("fa-IR") || "";
  const foods = allFoods();

  if (activeTab === "custom") {
    const matches = foods.filter(food => food.custom && (!query || food.name.toLocaleLowerCase("fa-IR").includes(query)));
    content.innerHTML = foodRowsMarkup(matches);
    return;
  }
  if (activeTab === "favorites") {
    const matches = foods.filter(food => state.favorites.includes(String(food.id)) && (!query || food.name.toLocaleLowerCase("fa-IR").includes(query)));
    content.innerHTML = foodRowsMarkup(matches);
    return;
  }
  if (query) {
    const matches = foods.filter(food => food.name.toLocaleLowerCase("fa-IR").includes(query));
    content.innerHTML = foodRowsMarkup(matches);
    return;
  }
  if (activeCategory) {
    const category = categories.find(item => String(item.id) === activeCategory);
    const matches = foods.filter(food => String(food.categoryId) === activeCategory);
    content.innerHTML = `
      <button class="category-row expanded" type="button" data-action="toggle-category" data-id="${escapeHtml(activeCategory)}">
        <svg class="category-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        <span class="category-name">${escapeHtml(category?.name || "دسته‌بندی")}</span>
        <span class="category-meta">${formatNumber(matches.length)} غذا</span>
      </button>
      ${foodRowsMarkup(matches)}`;
    return;
  }
  content.innerHTML = categories.map(category => {
    const count = foods.filter(food => String(food.categoryId) === String(category.id)).length;
    return `<button class="category-row" type="button" data-action="toggle-category" data-id="${escapeHtml(category.id)}">
      <svg class="category-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
      <span class="category-name">${escapeHtml(category.name)}</span><span class="category-meta">${formatNumber(count)} غذا</span>
    </button>`;
  }).join("");
}

function openPicker(mealId) {
  activeMeal = mealId;
  activeCategory = null;
  activeTab = "all";
  const meal = meals.find(item => item.id === mealId) || meals[0];
  dialog.innerHTML = `
    <div class="sheet-content">
      <div class="sheet-header">
        <div class="sheet-title"><span class="sheet-basket"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16l-1 12H5L4 8Zm4 0 4-5 4 5M9 12v4m6-4v4"/></svg></span><div><h2>افزودن ${meal.title}</h2><p>${new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric", month: "long" }).format(dateFromKey(selectedDate))}</p></div></div>
        <div class="sheet-actions">
          <button class="quick-calorie-button" type="button" data-action="open-quick-calorie" aria-label="ثبت سریع کالری"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>کالری سریع</span></button>
          <button class="close-button" type="button" data-action="close-dialog" aria-label="بستن">×</button>
        </div>
      </div>
      <label class="search-wrap"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></svg><input id="foodSearch" class="search-input" type="search" placeholder="غذای مورد نظر خود را جست‌وجو کنید" autocomplete="off" /></label>
      <div class="food-tabs" role="tablist" aria-label="فهرست غذا">
        <button class="food-tab active" type="button" role="tab" aria-selected="true" data-action="switch-tab" data-tab="all">همه</button>
        <button class="food-tab" type="button" role="tab" aria-selected="false" data-action="switch-tab" data-tab="favorites">پرتکرار</button>
        <button class="food-tab" type="button" role="tab" aria-selected="false" data-action="switch-tab" data-tab="custom">شخصی</button>
      </div>
      <div class="api-notice ${apiUnavailable ? "attention" : ""}" id="apiNotice">${apiNoticeText()}</div>
      <div id="catalogContent" class="catalog-content"></div>
      <button class="add-custom-button" type="button" data-action="open-custom">+ ثبت غذای جدید با کالری دلخواه</button>
    </div>`;
  renderCatalogContent();
  dialog.showModal();
  if (!catalogLoaded && !catalogSyncPromise && !apiUnavailable) syncRemoteCatalog();
}

function openQuickCalorie() {
  const meal = meals.find(item => item.id === activeMeal) || meals[0];
  dialog.innerHTML = `
    <div class="sheet-content">
      <div class="sheet-header">
        <div class="sheet-title"><span class="sheet-basket"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18"/></svg></span><div><h2>ثبت سریع کالری</h2><p>برای ${meal.title}</p></div></div>
        <div class="sheet-actions">
          <button class="close-button" type="button" data-action="back-to-picker" aria-label="بازگشت">‹</button>
          <button class="close-button" type="button" data-action="close-dialog" aria-label="بستن">×</button>
        </div>
      </div>
      <form id="quickCalorieForm" class="quick-calorie-form">
        <label class="custom-field">مقدار کالری<input name="calories" type="number" min="1" max="99999" step="1" required inputmode="numeric" placeholder="مثلا ۲۵۰" /></label>
        <label class="custom-field">یادداشت، اختیاری<input name="note" type="text" maxlength="60" placeholder="مثلا یک تکه شیرینی" /></label>
        <div class="quick-calorie-hint">این مقدار مستقیم به جمع کالری روز اضافه می‌شود.</div>
        <button class="primary-button" type="submit">ثبت در ${meal.title}</button>
      </form>
    </div>`;
  dialog.querySelector('input[name="calories"]')?.focus();
}

function openPortion(food) {
  selectedFood = food;
  const usesItem = food.unit && food.unit !== "گرم";
  const initialAmount = usesItem ? 1 : 100;
  dialog.innerHTML = `
    <div class="sheet-content">
      <div class="sheet-header">
        <div class="sheet-title"><span class="sheet-basket"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16l-1 12H5L4 8Zm4 0 4-5 4 5M9 12v4m6-4v4"/></svg></span><div><h2>افزودن ${meals.find(item => item.id === activeMeal)?.title || "غذا"}</h2><p>مقدار مصرف را وارد کنید</p></div></div>
        <button class="close-button" type="button" data-action="back-to-picker" aria-label="بازگشت">‹</button>
      </div>
      <div class="portion-form">
        <div class="selected-food"><h3>${escapeHtml(food.name)}</h3><p>${formatNumber(foodCalories(food))} کالری در ۱۰۰ گرم</p></div>
        <label class="portion-label" for="portionAmount">میزان مصرف</label>
        <div class="portion-controls">
          <button class="stepper-button" type="button" data-action="adjust-portion" data-delta="-1" aria-label="کم کردن">−</button>
          <input id="portionAmount" class="portion-input" type="number" min="0.1" step="${usesItem ? "1" : "10"}" value="${initialAmount}" inputmode="decimal" />
          <button class="stepper-button" type="button" data-action="adjust-portion" data-delta="1" aria-label="زیاد کردن">+</button>
        </div>
        <select id="portionUnit" class="portion-unit" aria-label="واحد مصرف">
          <option value="g" ${usesItem ? "" : "selected"}>گرم</option>
          ${usesItem ? `<option value="unit" selected>${escapeHtml(food.unit)} (هر واحد ${formatNumber(food.gramsPerUnit || 1)} گرم)</option>` : ""}
        </select>
        <div class="portion-preview"><span>کالری این مقدار</span><strong id="portionCalories">${formatNumber(foodCalories(food) * initialAmount / 100)} کالری</strong></div>
        <div class="nutrition-preview"><span>پروتئین <b id="portionProtein">${formatNumber(food.protein || 0)} گرم</b></span><span>کربوهیدرات <b id="portionCarbs">${formatNumber(food.carbs || 0)} گرم</b></span><span>چربی <b id="portionFat">${formatNumber(food.fat || 0)} گرم</b></span></div>
        <button class="primary-button" type="button" data-action="save-food-entry">ثبت در ${meals.find(item => item.id === activeMeal)?.title || "وعده"}</button>
      </div>
    </div>`;
  updatePortionPreview();
}

function updatePortionPreview() {
  if (!selectedFood || !dialog.querySelector("#portionAmount")) return;
  const amount = Math.max(0, asNumber(dialog.querySelector("#portionAmount").value));
  const unitMode = dialog.querySelector("#portionUnit").value;
  const grams = unitMode === "unit" ? amount * (Number(selectedFood.gramsPerUnit) || 1) : amount;
  const factor = grams / 100;
  dialog.querySelector("#portionCalories").textContent = `${formatNumber(foodCalories(selectedFood) * factor)} کالری`;
  dialog.querySelector("#portionProtein").textContent = `${formatNumber((Number(selectedFood.protein) || 0) * factor)} گرم`;
  dialog.querySelector("#portionCarbs").textContent = `${formatNumber((Number(selectedFood.carbs) || 0) * factor)} گرم`;
  dialog.querySelector("#portionFat").textContent = `${formatNumber((Number(selectedFood.fat) || 0) * factor)} گرم`;
}

function addSelectedFood() {
  if (!selectedFood) return;
  const amount = Math.max(0.1, asNumber(dialog.querySelector("#portionAmount")?.value, 100));
  const unitMode = dialog.querySelector("#portionUnit")?.value || "g";
  const grams = unitMode === "unit" ? amount * (Number(selectedFood.gramsPerUnit) || 1) : amount;
  const factor = grams / 100;
  if (!state.entries[selectedDate]) state.entries[selectedDate] = [];
  state.entries[selectedDate].push({
    id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    foodId: String(selectedFood.id),
    name: selectedFood.name,
    mealId: activeMeal,
    amount,
    unit: unitMode === "unit" ? selectedFood.unit : "گرم",
    calories: Math.round(foodCalories(selectedFood) * factor),
    protein: Math.round((Number(selectedFood.protein) || 0) * factor * 10) / 10,
    carbs: Math.round((Number(selectedFood.carbs) || 0) * factor * 10) / 10,
    fat: Math.round((Number(selectedFood.fat) || 0) * factor * 10) / 10,
    createdAt: new Date().toISOString(),
  });
  state.usage[selectedFood.id] = (Number(state.usage[selectedFood.id]) || 0) + 1;
  persist();
  dialog.close();
  selectedFood = null;
  renderDashboard();
  showToast("غذا به وعده اضافه شد.");
}

function openCustomFoodForm() {
  dialog.innerHTML = `
    <div class="sheet-content">
      <div class="sheet-header">
        <div class="sheet-title"><span class="sheet-basket"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></span><div><h2>ثبت غذای شخصی</h2><p>کالری و مقدار هر ۱۰۰ گرم را وارد کنید</p></div></div>
        <button class="close-button" type="button" data-action="back-to-picker" aria-label="بازگشت">‹</button>
      </div>
      <form id="customFoodForm" class="custom-form">
        <label class="custom-field">نام غذا<input name="name" type="text" maxlength="60" required placeholder="مثلا: خوراک خانگی" /></label>
        <label class="custom-field">کالری در ۱۰۰ گرم<input name="calories" type="number" min="0" step="1" required inputmode="decimal" placeholder="مثلا: ۱۸۰" /></label>
        <div class="custom-macros">
          <label class="custom-field">پروتئین<input name="protein" type="number" min="0" step="0.1" inputmode="decimal" placeholder="گرم" /></label>
          <label class="custom-field">کربوهیدرات<input name="carbs" type="number" min="0" step="0.1" inputmode="decimal" placeholder="گرم" /></label>
          <label class="custom-field">چربی<input name="fat" type="number" min="0" step="0.1" inputmode="decimal" placeholder="گرم" /></label>
        </div>
        <div class="custom-form-actions"><button class="secondary-button" type="button" data-action="back-to-picker">بازگشت</button><button class="primary-button" type="submit">ادامه</button></div>
      </form>
    </div>`;
  dialog.querySelector("input[name=name]")?.focus();
}

function closeDialog() {
  dialog.close();
  selectedFood = null;
}

function showToast(message) {
  document.querySelector(".toast")?.remove();
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  toast.textContent = message;
  document.body.appendChild(toast);
  window.setTimeout(() => toast.remove(), 2400);
}

document.addEventListener("click", async event => {
  const target = event.target.closest("[data-action]");
  if (!target) return;
  const action = target.dataset.action;

  if (action === "add-food") openPicker(target.dataset.meal);
  if (action === "close-dialog") closeDialog();
  if (action === "open-quick-calorie") openQuickCalorie();
  if (action === "open-custom") openCustomFoodForm();
  if (action === "back-to-picker") openPicker(activeMeal);
  if (action === "choose-food") {
    const food = allFoods().find(item => String(item.id) === String(target.dataset.id));
    if (food) openPortion(food);
  }
  if (action === "toggle-category") {
    const id = String(target.dataset.id);
    activeCategory = activeCategory === id ? null : id;
    if (activeCategory) await loadFoodsForCategory(activeCategory);
    renderCatalogContent();
    if (apiUnavailable) {
      const note = dialog.querySelector("#apiNotice");
      if (note) { note.className = "api-notice attention"; note.textContent = apiNoticeText(); }
    }
  }
  if (action === "switch-tab") {
    activeTab = target.dataset.tab || "all";
    activeCategory = null;
    dialog.querySelectorAll(".food-tab").forEach(tab => {
      const selected = tab.dataset.tab === activeTab;
      tab.classList.toggle("active", selected);
      tab.setAttribute("aria-selected", String(selected));
    });
    renderCatalogContent();
  }
  if (action === "favorite") {
    const id = String(target.dataset.id);
    state.favorites = state.favorites.includes(id) ? state.favorites.filter(item => item !== id) : [...state.favorites, id];
    persist();
    renderCatalogContent();
  }
  if (action === "adjust-portion") {
    const input = dialog.querySelector("#portionAmount");
    if (!input) return;
    const step = Number(input.step) || 1;
    input.value = String(Math.max(Number(input.min) || .1, asNumber(input.value) + Number(target.dataset.delta) * step));
    updatePortionPreview();
  }
  if (action === "save-food-entry") addSelectedFood();
  if (action === "remove-entry") {
    state.entries[selectedDate] = entriesForSelectedDate().filter(entry => String(entry.id) !== String(target.dataset.id));
    persist();
    renderDashboard();
    showToast("غذا از وعده حذف شد.");
  }
});

document.addEventListener("input", event => {
  if (event.target.id === "foodSearch") {
    renderCatalogContent();
    if (event.target.value.trim().length >= 2 && !apiUnavailable && !catalogLoaded) {
      syncRemoteCatalog().then(() => {
        if (dialog.open && dialog.querySelector("#foodSearch")) renderCatalogContent();
      });
    }
  }
  if (event.target.id === "portionAmount") updatePortionPreview();
});

document.addEventListener("change", event => {
  if (event.target.id === "portionUnit") updatePortionPreview();
});

document.addEventListener("submit", event => {
  if (event.target.id === "quickCalorieForm") {
    event.preventDefault();
    const form = new FormData(event.target);
    const calories = Math.max(1, Math.round(asNumber(form.get("calories"))));
    const note = String(form.get("note") || "").trim();
    if (!state.entries[selectedDate]) state.entries[selectedDate] = [];
    state.entries[selectedDate].push({
      id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      foodId: "quick-calories",
      name: note || "کالری سریع",
      mealId: activeMeal,
      amount: calories,
      unit: "کیلوکالری",
      calories,
      protein: 0,
      carbs: 0,
      fat: 0,
      quickCalories: true,
      createdAt: new Date().toISOString(),
    });
    persist();
    dialog.close();
    renderDashboard();
    showToast("کالری به وعده اضافه شد.");
    return;
  }
  if (event.target.id !== "customFoodForm") return;
  event.preventDefault();
  const form = new FormData(event.target);
  const food = {
    id: `custom-${Date.now()}`,
    name: String(form.get("name") || "").trim(),
    categoryId: "custom",
    calories: asNumber(form.get("calories")),
    protein: asNumber(form.get("protein")),
    carbs: asNumber(form.get("carbs")),
    fat: asNumber(form.get("fat")),
    unit: "گرم",
    gramsPerUnit: 1,
    custom: true,
  };
  if (!food.name) return;
  state.customFoods.push(food);
  persist();
  openPortion(food);
});

document.getElementById("previousDay").addEventListener("click", () => {
  const date = dateFromKey(selectedDate);
  date.setDate(date.getDate() - 1);
  selectedDate = localDateKey(date);
  renderDashboard();
});

document.getElementById("nextDay").addEventListener("click", () => {
  const date = dateFromKey(selectedDate);
  date.setDate(date.getDate() + 1);
  selectedDate = localDateKey(date);
  renderDashboard();
});

document.getElementById("goToday").addEventListener("click", () => {
  selectedDate = localDateKey(new Date());
  renderDashboard();
});

dialog.addEventListener("click", event => {
  if (event.target === dialog) closeDialog();
});

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  document.getElementById("installButton").hidden = false;
});

document.getElementById("installButton").addEventListener("click", async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  document.getElementById("installButton").hidden = true;
});

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js?v=2026-1129-3").catch(() => {}));
}

renderDashboard();
initializeCatalog().then(() => {
  if (dialog.open && dialog.querySelector("#catalogContent")) renderCatalogContent();
});
