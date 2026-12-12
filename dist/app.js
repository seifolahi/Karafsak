"use strict";

const STORAGE_KEY = "karafs-food-log-v1";
const APP_VERSION = "۱.۶.۲۳";

// Remove the speech model saved by earlier versions from this browser.
try {
  const legacyModelRemoval = indexedDB.deleteDatabase("/vosk");
  legacyModelRemoval.onerror = () => {};
  legacyModelRemoval.onblocked = () => {};
} catch (_) {}
const THEME_STORAGE_KEY = "karafsak-theme";
const THEME_PALETTE_STORAGE_KEY = "karafsak-palette";
const PALETTE_OPTIONS = [
  { id: "lavender", name: "یاس" },
  { id: "sunrise", name: "آفتاب" },
  { id: "berry", name: "تمشک" },
  { id: "rose", name: "رز" },
  { id: "forest", name: "جنگل" },
  { id: "sage", name: "زیتون" },
];
const AVAILABLE_PALETTES = new Set(PALETTE_OPTIONS.map(palette => palette.id));
const DEFAULT_GOAL = 2000;
const DEFAULT_PROTEIN_GOAL = 100;
const DEFAULT_CARBS_GOAL = 250;
const DEFAULT_FAT_GOAL = 70;
const ringLength = 270.18;
const numberFormat = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 });
const foodNameCollator = new Intl.Collator("fa-IR", { numeric: true, sensitivity: "base" });
const foodSearchNames = new WeakMap();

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
const MEAL_MACROS = {
  calories: { label: "کالری", unit: "کالری" },
  protein: { label: "پروتئین", unit: "گرم پروتئین" },
  carbs: { label: "کربوهیدرات", unit: "گرم کربوهیدرات" },
  fat: { label: "چربی", unit: "گرم چربی" },
};
const MEAL_MACRO_ORDER = Object.keys(MEAL_MACROS);

function freshState() {
  return { goal: DEFAULT_GOAL, proteinGoal: DEFAULT_PROTEIN_GOAL, carbsGoal: DEFAULT_CARBS_GOAL, fatGoal: DEFAULT_FAT_GOAL, entries: {}, exerciseLogs: {}, favorites: [], customFoods: [], usage: {} };
}

function cleanFoodName(value) {
  return String(value ?? "").replace(/\s*\(حرام در اسلام\)/g, "");
}

function storedUsageCount(usage, id) {
  const count = usage && Object.hasOwn(usage, id) ? usage[id] : undefined;
  return Number.isSafeInteger(count) && count >= 0 ? count : undefined;
}

function customUsageCounts(foods, usage, entriesByDay = {}) {
  const counts = new Map(foods.map(food => [String(food.id), storedUsageCount(usage, food.id)]));
  const missing = new Set([...counts].filter(([, count]) => count === undefined).map(([id]) => id));
  if (missing.size) {
    for (const id of missing) counts.set(id, 0);
    for (const entries of Object.values(entriesByDay)) {
      if (!Array.isArray(entries)) continue;
      for (const entry of entries) {
        const id = String(entry?.foodId);
        if (missing.has(id)) counts.set(id, counts.get(id) + 1);
      }
    }
  }
  return Object.fromEntries(counts);
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!saved || typeof saved !== "object") return freshState();
    const loaded = {
      ...freshState(),
      ...saved,
      goal: Number(saved.goal) > 0 ? Number(saved.goal) : DEFAULT_GOAL,
      proteinGoal: Number(saved.proteinGoal) > 0 ? Math.min(9999, Number(saved.proteinGoal)) : DEFAULT_PROTEIN_GOAL,
      carbsGoal: Number(saved.carbsGoal) > 0 ? Math.min(9999, Number(saved.carbsGoal)) : DEFAULT_CARBS_GOAL,
      fatGoal: Number(saved.fatGoal) > 0 ? Math.min(9999, Number(saved.fatGoal)) : DEFAULT_FAT_GOAL,
      entries: saved.entries && typeof saved.entries === "object"
        ? Object.fromEntries(Object.entries(saved.entries).map(([date, entries]) => [date, Array.isArray(entries) ? entries.map(entry => entry?.name ? { ...entry, name: cleanFoodName(entry.name) } : entry) : entries]))
        : {},
      exerciseLogs: saved.exerciseLogs && typeof saved.exerciseLogs === "object" ? saved.exerciseLogs : {},
      favorites: Array.isArray(saved.favorites) ? saved.favorites : [],
      customFoods: Array.isArray(saved.customFoods) ? saved.customFoods.map(food => food?.name ? { ...food, name: cleanFoodName(food.name) } : food) : [],
      usage: saved.usage && typeof saved.usage === "object" ? saved.usage : {},
    };
    Object.assign(loaded.usage, customUsageCounts(loaded.customFoods.filter(Boolean), loaded.usage, loaded.entries));
    return loaded;
  } catch (_) {
    return freshState();
  }
}

const state = loadState();
let selectedDate = localDateKey(new Date());
let categories = fallbackCategories.slice();
let remoteFoods = [];
let catalogLoading = true;
let catalogLoaded = false;
let catalogReadyPromise = null;
let activeMeal = "breakfast";
let activeCategory = null;
let activeTab = "all";
let pickerReturnState = null;
let activeProgressMetric = "calories";
const activeMealMetrics = Object.fromEntries(meals.map(meal => [meal.id, "calories"]));
let selectedFood = null;
let editingEntryId = null;
let editingEntryDate = null;
let deferredInstallPrompt = null;
const dialog = document.getElementById("foodDialog");
const drawer = document.getElementById("appDrawer");
const drawerBackdrop = document.getElementById("drawerBackdrop");
const restoreFileInput = document.getElementById("restoreFileInput");
let drawerCloseTimer = 0;
let swipeGesture = null;
let suppressEntryClickUntil = 0;
let activeTheme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
let activePalette = AVAILABLE_PALETTES.has(document.documentElement.dataset.palette) ? document.documentElement.dataset.palette : "sage";

function updateThemeColor() {
  const colorVariable = activeTheme === "dark" ? "--palette-dark-theme-color" : "--palette-light-theme-color";
  const themeColor = getComputedStyle(document.documentElement).getPropertyValue(colorVariable).trim();
  if (themeColor) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", themeColor);
}

function applyTheme(theme, persistPreference = false) {
  activeTheme = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = activeTheme;
  updateThemeColor();
  const toggle = document.getElementById("themeToggleButton");
  toggle?.setAttribute("aria-pressed", String(activeTheme === "dark"));
  const label = document.getElementById("themeActionLabel");
  const description = document.getElementById("themeActionDescription");
  if (label) label.textContent = activeTheme === "dark" ? "حالت روشن" : "حالت تیره";
  if (description) description.textContent = activeTheme === "dark" ? "برای روشن کردن ظاهر برنامه بزنید" : "برای تیره کردن ظاهر برنامه بزنید";
  if (persistPreference) {
    try { localStorage.setItem(THEME_STORAGE_KEY, activeTheme); } catch (_) {}
  }
}

function applyPalette(palette, persistPreference = false) {
  activePalette = AVAILABLE_PALETTES.has(palette) ? palette : "sage";
  document.documentElement.dataset.palette = activePalette;
  const activeIndex = PALETTE_OPTIONS.findIndex(option => option.id === activePalette);
  const activeOption = PALETTE_OPTIONS[activeIndex];
  const nextOption = PALETTE_OPTIONS[(activeIndex + 1) % PALETTE_OPTIONS.length];
  const cycleButton = document.getElementById("themeCycleButton");
  cycleButton?.setAttribute("data-palette", activePalette);
  cycleButton?.setAttribute("aria-label", `تم فعلی ${activeOption.name}؛ برای تغییر به ${nextOption.name} لمس کنید`);
  const paletteLabel = document.getElementById("themePaletteLabel");
  if (paletteLabel) paletteLabel.textContent = activeOption.name;
  updateThemeColor();
  if (persistPreference) {
    try { localStorage.setItem(THEME_PALETTE_STORAGE_KEY, activePalette); } catch (_) {}
  }
}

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

function asNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeDigits(value, numericInput = false) {
  const normalized = String(value).replace(/[۰-۹٠-٩]/g, digit => {
    const code = digit.charCodeAt(0);
    return String(code - (code >= 0x06f0 ? 0x06f0 : 0x0660));
  });
  return numericInput ? normalized.replace(/٫/g, ".").replace(/٬/g, "") : normalized;
}

function normalizeInputValue(input) {
  if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement) || input.type === "file") return;
  const value = normalizeDigits(input.value, input.hasAttribute("data-numeric-input"));
  if (value === input.value) return;
  const start = input.selectionStart;
  const end = input.selectionEnd;
  input.value = value;
  if (start !== null && end !== null) input.setSelectionRange(start, end);
}

function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) { showToast("ذخیره‌سازی در این مرورگر در دسترس نیست."); }
}

function clearAllData() {
  if (!window.confirm("تمام ثبت‌های غذا، هدف‌ها، غذاهای پرتکرار و غذاهای شخصی ذخیره‌شده در این مرورگر حذف شوند؟ این کار واگرد ندارد.")) return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (_) {
    showToast("پاک‌کردن اطلاعات در این مرورگر ممکن نشد.");
    return;
  }
  Object.assign(state, freshState());
  selectedDate = localDateKey(new Date());
  activeProgressMetric = "calories";
  activeCategory = null;
  activeTab = "all";
  setDrawerOpen(false);
  renderDashboard();
  showToast("همه اطلاعات برنامه پاک شد.");
}

function entriesForSelectedDate() {
  return Array.isArray(state.entries[selectedDate]) ? state.entries[selectedDate] : [];
}

function exercisesForSelectedDate() {
  return Array.isArray(state.exerciseLogs[selectedDate]) ? state.exerciseLogs[selectedDate] : [];
}

function exerciseCaloriesForSelectedDate() {
  return exercisesForSelectedDate().reduce((sum, item) => sum + Math.max(0, Number(item.calories) || 0), 0);
}

function renderExerciseSection() {
  const exercises = exercisesForSelectedDate();
  document.getElementById("exerciseTotal").textContent = formatNumber(exerciseCaloriesForSelectedDate());
  document.getElementById("exerciseEntries").innerHTML = exercises.map(item => `
    <div class="exercise-entry-shell">
      <span class="swipe-delete-hint" aria-hidden="true">حذف</span>
      <button class="exercise-entry" type="button" data-action="edit-exercise" data-id="${escapeHtml(item.id)}" aria-label="ویرایش فعالیت ${escapeHtml(item.title)}">
        <span class="exercise-entry-icon" aria-hidden="true">🏃</span>
        <strong class="exercise-entry-title">${escapeHtml(item.title)}</strong>
        <span class="exercise-entry-calories">${formatNumber(item.calories)} کیلوکالری</span>
      </button>
    </div>`).join("");
  document.getElementById("exerciseEmpty").hidden = exercises.length > 0;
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
  const exerciseCalories = exerciseCaloriesForSelectedDate();
  const metricNames = { calories: "کالری", protein: "پروتئین", carbs: "کربوهیدرات", fat: "چربی" };
  const metricGoals = {
    calories: (Number(state.goal) || DEFAULT_GOAL) + exerciseCalories,
    protein: Number(state.proteinGoal) || DEFAULT_PROTEIN_GOAL,
    carbs: Number(state.carbsGoal) || DEFAULT_CARBS_GOAL,
    fat: Number(state.fatGoal) || DEFAULT_FAT_GOAL,
  };
  const showingCalories = activeProgressMetric === "calories";
  const metricName = metricNames[activeProgressMetric] || metricNames.calories;
  const goal = metricGoals[activeProgressMetric] || metricGoals.calories;
  const consumed = Number(totals[activeProgressMetric]) || 0;
  const remaining = Math.max(0, goal - consumed);
  const ratio = Math.min(1, consumed / goal);
  const ring = document.getElementById("ringValue");
  const ringContainer = document.getElementById("progressRing");
  ringContainer.dataset.metric = activeProgressMetric;
  ringContainer.setAttribute("aria-label", `پیشرفت دریافت ${metricName}`);
  ring.style.strokeDashoffset = String(ringLength * (1 - ratio));
  document.getElementById("summaryKicker").textContent = `${metricName} باقی‌مانده`;
  document.getElementById("remainingCalories").textContent = formatNumber(remaining);
  document.getElementById("remainingUnit").textContent = showingCalories ? "کیلوکالری" : "گرم";
  document.getElementById("consumedCalories").textContent = formatNumber(consumed);
  document.getElementById("ringCaption").textContent = showingCalories ? "مصرف‌شده" : `از ${formatNumber(goal)} گرم`;
  document.getElementById("goalLabel").textContent = showingCalories ? (exerciseCalories > 0 ? "هدف روزانه + ورزش" : "هدف روزانه") : `هدف ${metricName}`;
  document.getElementById("goalCalories").textContent = formatNumber(goal);
  document.getElementById("goalUnit").textContent = showingCalories ? "" : "گرم";
  document.getElementById("proteinTotal").textContent = formatNumber(totals.protein);
  document.getElementById("carbsTotal").textContent = formatNumber(totals.carbs);
  document.getElementById("fatTotal").textContent = formatNumber(totals.fat);
  document.querySelectorAll(".macro-progress-button").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.metric === activeProgressMetric));
  });

  const mealEntries = entriesForSelectedDate();
  document.getElementById("mealList").innerHTML = meals.map(meal => {
    const items = mealEntries.filter(entry => entry.mealId === meal.id);
    const mealMetric = MEAL_MACROS[activeMealMetrics[meal.id]] ? activeMealMetrics[meal.id] : "calories";
    const mealMacro = MEAL_MACROS[mealMetric];
    const mealMacroTotal = items.reduce((sum, item) => sum + (Number(item[mealMetric]) || 0), 0);
    const rows = items.map(item => `
      <div class="food-entry-shell">
        <span class="swipe-delete-hint" aria-hidden="true">حذف</span>
        <button class="food-entry" type="button" data-action="edit-entry" data-id="${escapeHtml(item.id)}" aria-label="ویرایش ${escapeHtml(cleanFoodName(item.name))}">
          <span class="entry-copy"><span class="entry-name">${escapeHtml(cleanFoodName(item.name))}</span><span class="entry-amount">${item.quickCalories ? "ثبت سریع" : `${formatNumber(item.amount)} ${escapeHtml(item.unit)}`}</span></span>
          <strong class="entry-kcal">${formatNumber(item.calories)} کالری</strong>
        </button>
      </div>`).join("");
    return `
      <article class="meal-card${meal.id.startsWith("snack") ? " snack-meal" : ""}">
        <div class="meal-head">
          <div class="meal-icon" aria-hidden="true">${meal.icon}</div>
          <div class="meal-title"><h3>${meal.title}</h3><p>پیشنهاد: ${meal.suggestion} کالری</p></div>
          <button class="meal-nutrition" type="button" data-action="cycle-meal-macro" data-meal="${meal.id}" data-metric="${mealMetric}" aria-label="${meal.title}، ${mealMacro.unit}: ${formatNumber(mealMacroTotal)}؛ برای تغییر به ${MEAL_MACRO_ORDER.map(metric => MEAL_MACROS[metric].label).join("، ")} لمس کنید">
            <strong>${formatNumber(mealMacroTotal)}</strong><span>${mealMacro.unit}</span>
          </button>
        </div>
        ${items.length ? `<div class="food-entries">${rows}</div>` : ""}
        <button class="meal-add" type="button" data-action="add-food" data-meal="${meal.id}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
          افزودن ${meal.title}
        </button>
      </article>`;
  }).join("");
  renderExerciseSection();
}

async function initializeCatalog() {
  try {
    const response = await fetch("./food-catalog.json?v=2026-1212-01", { cache: "no-store" });
    if (!response.ok) throw new Error(`catalog ${response.status}`);
    const payload = await response.json();
    if (!Array.isArray(payload.categories) || !Array.isArray(payload.foods)) throw new Error("invalid catalog");
    categories = payload.categories.filter(item => item?.id && item?.name).map(item => ({ id: String(item.id), name: String(item.name) }));
    remoteFoods = payload.foods.filter(item => item?.id && item?.name).map(item => ({
      ...item,
      id: String(item.id),
      name: cleanFoodName(item.name),
      categoryIds: Array.isArray(item.categoryIds) ? item.categoryIds.map(String) : [],
      calories: asNumber(item.calories),
      protein: asNumber(item.protein),
      carbs: asNumber(item.carbs),
      fat: asNumber(item.fat),
      unit: item.unit ? String(item.unit) : "گرم",
      gramsPerUnit: Number(item.gramsPerUnit) > 0 ? Math.min(Number(item.gramsPerUnit), 5000) : 1,
      source: "catalog",
    }));
    catalogLoaded = true;
  } catch (_) {
    categories = fallbackCategories.slice();
    remoteFoods = [];
  } finally {
    catalogLoading = false;
    if (dialog.open && dialog.querySelector("#catalogContent")) renderCatalogContent();
  }
}

function allFoods() {
  const byId = new Map();
  const baseFoods = catalogLoaded ? remoteFoods : fallbackFoods;
  for (const food of [...baseFoods, ...state.customFoods]) byId.set(String(food.id), food);
  return [...byId.values()];
}

function belongsToCategory(food, categoryId) {
  if (Array.isArray(food.categoryIds)) return food.categoryIds.some(id => String(id) === String(categoryId));
  return String(food.categoryId) === String(categoryId);
}

function foodCalories(food) {
  return asNumber(food?.calories ?? food?.caloriesPer100g ?? food?.calorie ?? food?.kcal);
}

function compareFoodNames(first, second) {
  return foodNameCollator.compare(first.name, second.name) || String(first.id).localeCompare(String(second.id));
}

function compareFoodUsage(first, second) {
  return (storedUsageCount(state.usage, second.id) ?? 0) - (storedUsageCount(state.usage, first.id) ?? 0)
    || compareFoodNames(first, second);
}

function normalizeFoodSearch(value) {
  return normalizeDigits(String(value ?? "").normalize("NFKC"))
    .toLocaleLowerCase("fa-IR")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\p{M}ـ]/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function editDistance(query, candidate) {
  let previousPrevious;
  let previous = Array.from({ length: candidate.length + 1 }, (_, index) => index);
  let current = new Array(candidate.length + 1);
  for (let row = 1; row <= query.length; row++) {
    current[0] = row;
    for (let column = 1; column <= candidate.length; column++) {
      current[column] = Math.min(
        previous[column] + 1,
        current[column - 1] + 1,
        previous[column - 1] + Number(query[row - 1] !== candidate[column - 1]),
      );
      if (row > 1 && column > 1 && query[row - 1] === candidate[column - 2] && query[row - 2] === candidate[column - 1]) {
        current[column] = Math.min(current[column], previousPrevious[column - 2] + 1);
      }
    }
    const spare = previousPrevious;
    previousPrevious = previous;
    previous = current;
    current = spare ?? new Array(candidate.length + 1);
  }
  return previous[candidate.length];
}

function foodSearchDistance(query, words, limit) {
  let best = limit + 1;
  // Compare whole words and adjacent word groups so extra words in the food name are free.
  for (let start = 0; start < words.length; start++) {
    let candidate = "";
    for (let end = start; end < words.length; end++) {
      candidate += words[end];
      if (candidate.length > query.length + limit) break;
      if (Math.abs(candidate.length - query.length) < best) {
        best = Math.min(best, editDistance(query, candidate));
        if (best === 1) return best;
      }
    }
  }
  return best;
}

function searchFoods(foods, query, compareFoods, prioritizeExact) {
  const compactQuery = query.replaceAll(" ", "");
  const limit = compactQuery.length < 3 ? 0 : compactQuery.length < 7 ? 1 : 2;
  const direct = [];
  const nearby = [];
  for (const food of foods) {
    let searchName = foodSearchNames.get(food);
    if (!searchName || searchName.original !== food.name) {
      const normalized = normalizeFoodSearch(food.name);
      searchName = { original: food.name, compact: normalized.replaceAll(" ", ""), words: normalized.split(" ") };
      foodSearchNames.set(food, searchName);
    }
    if (searchName.compact.includes(compactQuery)) {
      direct.push({ food, exact: searchName.compact === compactQuery });
    } else if (limit && searchName.compact) {
      const distance = foodSearchDistance(compactQuery, searchName.words, limit);
      if (distance <= limit) nearby.push({ food, distance });
    }
  }
  direct.sort((first, second) => (prioritizeExact ? Number(second.exact) - Number(first.exact) : 0)
    || compareFoods(first.food, second.food));
  nearby.sort((first, second) => first.distance - second.distance || compareFoods(first.food, second.food));
  return {
    direct: direct.map(item => item.food),
    nearby: nearby.slice(0, 8).map(item => item.food),
  };
}

function foodRowsMarkup(foodList, manageCustomFoods = false) {
  if (!foodList.length) return `<div class="empty-catalog">غذایی پیدا نشد.<br>نام دیگری جست‌وجو کنید یا یک غذای شخصی بسازید.</div>`;
  return foodList.map(food => {
    const isFavorite = state.favorites.includes(String(food.id));
    const customActions = manageCustomFoods && food.custom
      ? `<span class="custom-food-actions"><button class="custom-food-action edit" type="button" data-action="edit-custom-food" data-id="${escapeHtml(food.id)}">ویرایش</button><button class="custom-food-action delete" type="button" data-action="delete-custom-food" data-id="${escapeHtml(food.id)}">حذف</button></span>`
      : `<span class="category-meta">افزودن</span>`;
    return `<div class="food-row">
      <button class="favorite-button ${isFavorite ? "active" : ""}" type="button" data-action="favorite" data-id="${escapeHtml(food.id)}" aria-label="${isFavorite ? "حذف از" : "افزودن به"} پرتکرارها">${isFavorite ? "★" : "☆"}</button>
      <button class="food-select" type="button" data-action="choose-food" data-id="${escapeHtml(food.id)}"><strong>${escapeHtml(food.name)}</strong><span>${formatNumber(foodCalories(food))} کالری در ۱۰۰ گرم</span></button>
      ${customActions}
    </div>`;
  }).join("");
}

function renderCatalogContent() {
  const content = dialog.querySelector("#catalogContent");
  if (!content) return;
  const query = normalizeFoodSearch(dialog.querySelector("#foodSearch")?.value ?? "");
  const custom = activeTab === "custom";
  if (!custom && catalogLoading && !catalogLoaded) {
    content.innerHTML = `<div class="empty-catalog">در حال بارگذاری غذاها…</div>`;
    return;
  }
  const foods = allFoods();
  const tabFoods = custom ? foods.filter(food => food.custom)
    : activeTab === "favorites" ? foods.filter(food => state.favorites.includes(String(food.id))) : foods;
  const compareFoods = custom ? compareFoodUsage : compareFoodNames;
  const addCustomMarkup = custom
    ? `<div class="custom-tab-add"><button class="add-custom-button" type="button" data-action="open-custom">+ ثبت غذای جدید با کالری دلخواه</button></div>`
    : "";
  if (query) {
    const { direct, nearby } = searchFoods(tabFoods, query, compareFoods, !custom);
    const directMarkup = direct.length || !nearby.length ? foodRowsMarkup(direct, custom) : "";
    const nearbyMarkup = nearby.length
      ? `<section aria-labelledby="nearbyFoodHeading"><h3 id="nearbyFoodHeading" class="nearby-food-heading">نتایج نزدیک</h3>${foodRowsMarkup(nearby, custom)}</section>`
      : "";
    content.innerHTML = addCustomMarkup + directMarkup + nearbyMarkup;
    return;
  }
  if (activeTab !== "all") {
    content.innerHTML = addCustomMarkup + foodRowsMarkup(tabFoods.sort(compareFoods), custom);
    return;
  }
  if (activeCategory) {
    const category = categories.find(item => String(item.id) === activeCategory);
    const matches = foods.filter(food => belongsToCategory(food, activeCategory));
    content.innerHTML = `
      <button class="category-row expanded" type="button" data-action="toggle-category" data-id="${escapeHtml(activeCategory)}">
        <svg class="category-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        <span class="category-name">${escapeHtml(category?.name || "دسته‌بندی")}</span>
        <span class="category-meta">${formatNumber(matches.length)} غذا</span>
      </button>
      ${foodRowsMarkup(matches.sort(compareFoodNames))}`;
    return;
  }
  content.innerHTML = categories.map(category => {
    const count = foods.filter(food => belongsToCategory(food, category.id)).length;
    return `<button class="category-row" type="button" data-action="toggle-category" data-id="${escapeHtml(category.id)}">
      <svg class="category-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
      <span class="category-name">${escapeHtml(category.name)}</span><span class="category-meta">${formatNumber(count)} غذا</span>
    </button>`;
  }).join("");
}

function capturePickerReturnState() {
  const content = dialog.querySelector("#catalogContent");
  if (!content) return null;
  return {
    tab: activeTab,
    category: activeCategory,
    query: dialog.querySelector("#foodSearch")?.value || "",
    scrollTop: content.scrollTop,
  };
}

function returnToPicker(fallbackTab = "all") {
  const restore = pickerReturnState;
  pickerReturnState = null;
  openPicker(activeMeal, restore?.tab || fallbackTab, restore);
}

function openPicker(mealId, initialTab = "all", restore = null) {
  dialog.classList.add("picker-dialog");
  editingEntryId = null;
  editingEntryDate = null;
  activeMeal = mealId;
  activeCategory = restore?.category || null;
  const requestedTab = restore?.tab || initialTab;
  activeTab = ["all", "favorites", "custom"].includes(requestedTab) ? requestedTab : "all";
  const meal = meals.find(item => item.id === mealId) || meals[0];
  dialog.innerHTML = `
    <div class="sheet-content picker-sheet">
      <div class="sheet-header">
        <div class="sheet-title"><span class="sheet-basket"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16l-1 12H5L4 8Zm4 0 4-5 4 5M9 12v4m6-4v4"/></svg></span><div><h2>افزودن ${meal.title}</h2><p>${new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric", month: "long" }).format(dateFromKey(selectedDate))}</p></div></div>
        <div class="sheet-actions">
          <button class="quick-calorie-button" type="button" data-action="open-quick-calorie" aria-label="ثبت سریع کالری"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>کالری سریع</span></button>
          <button class="close-button" type="button" data-action="close-dialog" aria-label="بستن">×</button>
        </div>
      </div>
      <label class="search-wrap"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></svg><input id="foodSearch" class="search-input" type="search" placeholder="غذای مورد نظر خود را جست‌وجو کنید" autocomplete="off" value="${escapeHtml(restore?.query || "")}" /></label>
      <div class="food-tabs" role="tablist" aria-label="فهرست غذا">
        <button class="food-tab ${activeTab === "all" ? "active" : ""}" type="button" role="tab" aria-selected="${activeTab === "all"}" data-action="switch-tab" data-tab="all">همه</button>
        <button class="food-tab ${activeTab === "favorites" ? "active" : ""}" type="button" role="tab" aria-selected="${activeTab === "favorites"}" data-action="switch-tab" data-tab="favorites">پرتکرار</button>
        <button class="food-tab ${activeTab === "custom" ? "active" : ""}" type="button" role="tab" aria-selected="${activeTab === "custom"}" data-action="switch-tab" data-tab="custom">شخصی</button>
      </div>
      <div id="catalogContent" class="catalog-content"></div>
    </div>`;
  renderCatalogContent();
  dialog.showModal();
  if (restore) requestAnimationFrame(() => {
    const content = dialog.querySelector("#catalogContent");
    if (content) content.scrollTop = Math.max(0, Number(restore.scrollTop) || 0);
  });
}

function openQuickCalorie() {
  pickerReturnState = capturePickerReturnState();
  dialog.classList.remove("picker-dialog");
  editingEntryId = null;
  editingEntryDate = null;
  const meal = meals.find(item => item.id === activeMeal) || meals[0];
  dialog.innerHTML = `
    <div class="sheet-content">
      <div class="sheet-header">
        <div class="sheet-title"><span class="sheet-basket"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18"/></svg></span><div><h2>ثبت سریع کالری</h2><p>برای ${meal.title}</p></div></div>
        <div class="sheet-actions">
          <button class="close-button" type="button" data-action="back-to-picker" aria-label="بازگشت"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>
          <button class="close-button" type="button" data-action="close-dialog" aria-label="بستن">×</button>
        </div>
      </div>
      <form id="quickCalorieForm" class="quick-calorie-form">
        <label class="custom-field">مقدار کالری<input name="calories" type="text" data-numeric-input required inputmode="numeric" placeholder="مثلا ۲۵۰" /></label>
        <label class="custom-field">پروتئین، اختیاری (گرم)<input name="protein" type="text" data-numeric-input inputmode="decimal" placeholder="مثلا ۱۰" /></label>
        <label class="custom-field">یادداشت، اختیاری<input name="note" type="text" maxlength="60" placeholder="مثلا یک تکه شیرینی" /></label>
        <div class="quick-calorie-hint">این مقدار مستقیم به جمع کالری روز اضافه می‌شود.</div>
        <button class="primary-button" type="submit">ثبت در ${meal.title}</button>
      </form>
    </div>`;
  dialog.querySelector('input[name="calories"]')?.focus();
}

function openExerciseForm(existingExercise = null) {
  dialog.classList.remove("picker-dialog");
  const editing = Boolean(existingExercise);
  const dateLabel = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric", month: "long" }).format(dateFromKey(selectedDate));
  dialog.innerHTML = `
    <div class="sheet-content">
      <div class="sheet-header">
        <div class="sheet-title"><span class="sheet-basket"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M8 8l-4 4 4 4m8-8 4 4-4 4"/></svg></span><div><h2>${editing ? "ویرایش فعالیت ورزشی" : "افزودن فعالیت ورزشی"}</h2><p>${dateLabel}</p></div></div>
        <button id="exerciseDialogClose" class="close-button" type="button" data-action="close-dialog" aria-label="بستن">×</button>
      </div>
      <form id="exerciseForm" class="custom-form exercise-form" ${editing ? `data-exercise-id="${escapeHtml(existingExercise.id)}"` : ""}>
        <label class="custom-field">عنوان فعالیت<input name="title" type="text" maxlength="80" autocomplete="off" placeholder="مثلاً پیاده‌روی" required value="${escapeHtml(editing ? existingExercise.title : "پیاده‌روی")}" /></label>
        <label class="custom-field">کالری سوزانده‌شده (کیلوکالری)
          <div class="exercise-calorie-controls">
            <button class="stepper-button exercise-stepper-button" type="button" data-action="adjust-exercise-calories" data-delta="1" aria-label="افزایش ۵۰ کالری">+</button>
            <input id="exerciseCalories" class="portion-input" name="calories" type="text" data-numeric-input inputmode="numeric" required ${editing ? `value="${formatNumber(existingExercise.calories)}"` : ""} />
            <button class="stepper-button exercise-stepper-button" type="button" data-action="adjust-exercise-calories" data-delta="-1" aria-label="کاهش ۵۰ کالری">−</button>
          </div>
        </label>
        <div class="custom-form-actions"><button class="secondary-button" type="button" data-action="close-dialog">انصراف</button><button class="primary-button" type="submit">${editing ? "ذخیره تغییرات" : "ثبت فعالیت"}</button></div>
      </form>
    </div>`;
  dialog.showModal();
  dialog.querySelector("#exerciseDialogClose")?.focus({ preventScroll: true });
}

function openGoalSettings() {
  dialog.classList.remove("picker-dialog");
  dialog.innerHTML = `
    <div class="sheet-content">
      <div class="sheet-header">
        <div class="sheet-title"><span class="sheet-basket"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19h16M6 16l9-9 3 3-9 9-4 1 1-4Z"/></svg></span><div><h2>هدف‌های روزانه</h2><p>هدف کالری و پروتئین را تنظیم کنید</p></div></div>
        <button class="close-button" type="button" data-action="close-dialog" aria-label="بستن">×</button>
      </div>
      <form id="dailyGoalForm" class="custom-form">
        <label class="custom-field">هدف روزانه (کیلوکالری)<input name="goal" type="text" data-numeric-input required inputmode="numeric" value="${escapeHtml(state.goal)}" /></label>
        <label class="custom-field">هدف پروتئین روزانه (گرم)<input name="proteinGoal" type="text" data-numeric-input required inputmode="decimal" value="${escapeHtml(state.proteinGoal)}" /></label>
        <label class="custom-field">هدف کربوهیدرات روزانه (گرم)<input name="carbsGoal" type="text" data-numeric-input required inputmode="decimal" value="${escapeHtml(state.carbsGoal)}" /></label>
        <label class="custom-field">هدف چربی روزانه (گرم)<input name="fatGoal" type="text" data-numeric-input required inputmode="decimal" value="${escapeHtml(state.fatGoal)}" /></label>
        <div class="quick-calorie-hint">هدف‌های درشت‌مغذی‌ها در صفحهٔ اصلی فقط با زدن روی بخش مربوط نمایش داده می‌شوند.</div>
        <div class="custom-form-actions"><button class="secondary-button" type="button" data-action="close-dialog">انصراف</button><button class="primary-button" type="submit">ذخیره هدف</button></div>
      </form>
    </div>`;
  dialog.showModal();
  dialog.querySelector('input[name="goal"]')?.focus();
}

function calculateSmartTargets(values) {
  const numeric = name => asNumber(normalizeDigits(String(values.get(name) ?? ""), true), NaN);
  const age = numeric("age");
  const height = numeric("height");
  const weight = numeric("weight");
  const sex = String(values.get("sex") || "");
  const activity = String(values.get("activity") || "");
  const weightGoal = String(values.get("weightGoal") || "");
  if (!Number.isInteger(age) || age < 19 || age > 100) return { error: "سن را بین ۱۹ تا ۱۰۰ سال وارد کنید." };
  if (sex !== "female" && sex !== "male") return { error: "جنسیت را برای محاسبه انتخاب کنید." };
  if (!Number.isFinite(height) || height < 100 || height > 250) return { error: "قد را بین ۱۰۰ تا ۲۵۰ سانتی‌متر وارد کنید." };
  if (!Number.isFinite(weight) || weight < 30 || weight > 300) return { error: "وزن را بین ۳۰ تا ۳۰۰ کیلوگرم وارد کنید." };

  const equations = {
    male: {
      inactive: [753.07, -10.83, 6.50, 14.10],
      lowActive: [581.47, -10.83, 8.30, 14.94],
      active: [1004.82, -10.83, 6.52, 15.91],
      veryActive: [-517.88, -10.83, 15.61, 19.11],
    },
    female: {
      inactive: [584.90, -7.01, 5.72, 11.71],
      lowActive: [575.77, -7.01, 6.60, 12.14],
      active: [710.25, -7.01, 6.54, 12.34],
      veryActive: [511.83, -7.01, 9.07, 12.56],
    },
  };
  const coefficients = equations[sex][activity];
  const multipliers = { lose: 0.9, maintain: 1, gain: 1.1 };
  if (!coefficients || !multipliers[weightGoal]) return { error: "سطح فعالیت و هدف وزنی را انتخاب کنید." };

  const [base, ageFactor, heightFactor, weightFactor] = coefficients;
  const maintenanceCalories = base + ageFactor * age + heightFactor * height + weightFactor * weight;
  const calories = Math.round(maintenanceCalories * multipliers[weightGoal] / 10) * 10;
  if (!Number.isFinite(calories) || calories < 1 || calories > 99999) return { error: "هدف محاسبه‌شده در محدودهٔ قابل استفاده نیست؛ اطلاعات را بررسی کنید." };

  return {
    calories,
    protein: Math.round(calories * 0.20 / 4),
    carbs: Math.round(calories * 0.50 / 4),
    fat: Math.round(calories * 0.30 / 9),
    maintenanceCalories: Math.round(maintenanceCalories / 10) * 10,
    weightGoal,
  };
}

function updateSmartGoalPreview(form) {
  const result = calculateSmartTargets(new FormData(form));
  const calories = document.getElementById("smartGoalCalories");
  const protein = document.getElementById("smartGoalProtein");
  const carbs = document.getElementById("smartGoalCarbs");
  const fat = document.getElementById("smartGoalFat");
  const hint = document.getElementById("smartGoalHint");
  if (!calories || !protein || !carbs || !fat || !hint) return;
  if (result.error) {
    [calories, protein, carbs, fat].forEach(item => item.textContent = "—");
    hint.textContent = result.error;
    return;
  }
  calories.textContent = formatNumber(result.calories);
  protein.textContent = `${formatNumber(result.protein)} گرم`;
  carbs.textContent = `${formatNumber(result.carbs)} گرم`;
  fat.textContent = `${formatNumber(result.fat)} گرم`;
  const goalLabels = { lose: "کاهش وزن ملایم", maintain: "حفظ وزن", gain: "افزایش وزن ملایم" };
  hint.textContent = `انرژی نگهدارنده حدود ${formatNumber(result.maintenanceCalories)} کیلوکالری است؛ هدف «${goalLabels[result.weightGoal]}» با تعدیل ۱۰٪ محاسبه شده.`;
}

function openSmartGoalSettings() {
  dialog.classList.remove("picker-dialog");
  dialog.innerHTML = `
    <div class="sheet-content">
      <div class="sheet-header">
        <div class="sheet-title"><span class="sheet-basket"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6m-5 3h4m-5-7.2a6 6 0 1 1 6 0c-.75.55-1 1.2-1 2.2h-4c0-1-.25-1.65-1-2.2Z"/><path d="m19 3 .6 1.8 1.9.7-1.9.7L19 8l-.6-1.8-1.9-.7 1.9-.7L19 3Z"/></svg></span><div><h2>تنظیم هدف هوشمند</h2><p>برآورد کالری و درشت‌مغذی‌های روزانه</p></div></div>
        <button class="close-button" type="button" data-action="close-dialog" aria-label="بستن">×</button>
      </div>
      <form id="smartGoalForm" class="custom-form smart-goal-form">
        <div class="smart-fields-grid">
          <label class="custom-field">سن (سال)<input name="age" type="text" data-numeric-input required inputmode="numeric" placeholder="مثلا ۳۰" /></label>
          <label class="custom-field">جنسیت (برای محاسبه)<select name="sex" class="smart-select" required><option value="">انتخاب کنید</option><option value="female">زن</option><option value="male">مرد</option></select></label>
          <label class="custom-field">وزن (کیلوگرم)<input name="weight" type="text" data-numeric-input required inputmode="decimal" placeholder="مثلا ۷۰" /></label>
          <label class="custom-field">قد (سانتی‌متر)<input name="height" type="text" data-numeric-input required inputmode="decimal" placeholder="مثلا ۱۷۰" /></label>
        </div>
        <label class="custom-field">سطح فعالیت روزانه<select name="activity" class="smart-select" required><option value="">انتخاب کنید</option><option value="inactive">کم‌تحرک</option><option value="lowActive">کم‌فعال</option><option value="active">فعال</option><option value="veryActive">بسیار فعال</option></select></label>
        <label class="custom-field">هدف وزنی<select name="weightGoal" class="smart-select" required><option value="maintain">حفظ وزن</option><option value="lose">کاهش وزن ملایم</option><option value="gain">افزایش وزن ملایم</option></select></label>
        <div class="smart-goal-preview" aria-live="polite">
          <div class="smart-preview-grid">
            <div><span>کالری روزانه</span><strong id="smartGoalCalories">—</strong></div>
            <div><span>پروتئین</span><strong id="smartGoalProtein">—</strong></div>
            <div><span>کربوهیدرات</span><strong id="smartGoalCarbs">—</strong></div>
            <div><span>چربی</span><strong id="smartGoalFat">—</strong></div>
          </div>
          <p id="smartGoalHint">برای دیدن برآورد، اطلاعات لازم را وارد کنید.</p>
        </div>
        <p class="smart-goal-note">این برآورد عمومی برای بزرگسالان ۱۹ سال به بالا است. نسبت ماکروها ۵۰٪ کربوهیدرات، ۲۰٪ پروتئین و ۳۰٪ چربی در نظر گرفته می‌شود. برای بارداری، شیردهی یا شرایط پزشکی، هدف را با متخصص تنظیم کنید.</p>
        <div class="custom-form-actions"><button class="secondary-button" type="button" data-action="close-dialog">انصراف</button><button class="primary-button" type="submit">اعمال هدف‌ها</button></div>
      </form>
    </div>`;
  dialog.showModal();
  const form = dialog.querySelector("#smartGoalForm");
  form?.addEventListener("input", () => updateSmartGoalPreview(form));
  form?.addEventListener("change", () => updateSmartGoalPreview(form));
}

function openPortion(food, existingEntry = null, existingEntryDate = selectedDate) {
  pickerReturnState = capturePickerReturnState();
  dialog.classList.remove("picker-dialog");
  selectedFood = food;
  editingEntryId = existingEntry ? String(existingEntry.id) : null;
  editingEntryDate = existingEntry ? existingEntryDate : null;
  const meal = meals.find(item => item.id === (existingEntry?.mealId || activeMeal)) || meals[0];
  const usesItem = food.unit && food.unit !== "گرم";
  const initialUnit = existingEntry && usesItem && existingEntry.unit === food.unit ? "unit" : "g";
  let initialAmount = "";
  if (existingEntry) {
    if (existingEntry.unit === "گرم" || initialUnit === "unit") {
      initialAmount = existingEntry.amount;
    } else {
      const loggedGrams = Number(existingEntry.grams);
      const estimatedGrams = loggedGrams > 0
        ? loggedGrams
        : foodCalories(food) > 0 && Number(existingEntry.calories) > 0
          ? Number(existingEntry.calories) / foodCalories(food) * 100
          : asNumber(existingEntry.amount);
      initialAmount = estimatedGrams;
    }
  }
  dialog.innerHTML = `
    <div class="sheet-content">
      <div class="sheet-header">
        <div class="sheet-title"><span class="sheet-basket"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16l-1 12H5L4 8Zm4 0 4-5 4 5M9 12v4m6-4v4"/></svg></span><div><h2>${existingEntry ? "ویرایش غذا" : `افزودن ${meal.title}`}</h2>${existingEntry ? `<p>وعدهٔ ${meal.title}</p>` : ""}</div></div>
        ${existingEntry ? `<button class="close-button" type="button" data-action="close-dialog" aria-label="بستن">×</button>` : `<button class="close-button" type="button" data-action="back-to-picker" aria-label="بازگشت"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>`}
      </div>
      <div class="portion-form">
        <div class="selected-food"><h3>${escapeHtml(food.name)}</h3><p>${formatNumber(foodCalories(food))} کالری در ۱۰۰ گرم</p></div>
        <div class="portion-controls">
          <button class="stepper-button" type="button" data-action="adjust-portion" data-delta="1" aria-label="زیاد کردن">+</button>
          <input id="portionAmount" class="portion-input" aria-label="میزان مصرف" type="text" data-numeric-input value="${escapeHtml(initialAmount)}" inputmode="decimal" />
          <button class="stepper-button" type="button" data-action="adjust-portion" data-delta="-1" aria-label="کم کردن">−</button>
        </div>
        <div class="food-tabs portion-units" role="group" aria-label="واحد مصرف">
          <label><input type="radio" name="portionUnit" value="g" ${initialUnit === "g" ? "checked" : ""}><span class="food-tab">گرم</span></label>
          ${usesItem ? `<label><input type="radio" name="portionUnit" value="unit" ${initialUnit === "unit" ? "checked" : ""}><span class="food-tab">${escapeHtml(food.unit)} (حدود ${formatNumber(food.gramsPerUnit || 1)} گرم)</span></label>` : ""}
        </div>
        <div class="portion-preview"><span>کالری این مقدار</span><strong id="portionCalories">${formatNumber(foodCalories(food) * initialAmount / 100)} کالری</strong></div>
        <div class="nutrition-preview"><span>پروتئین <b id="portionProtein">${formatNumber(food.protein || 0)} گرم</b></span><span>کربوهیدرات <b id="portionCarbs">${formatNumber(food.carbs || 0)} گرم</b></span><span>چربی <b id="portionFat">${formatNumber(food.fat || 0)} گرم</b></span></div>
        <button class="primary-button" type="button" data-action="save-food-entry">${existingEntry ? "ذخیره تغییرات" : `ثبت در ${meal.title}`}</button>
      </div>
    </div>`;
  if (!dialog.open) dialog.showModal();
  updatePortionPreview();
}

function portionStep() {
  const unitMode = dialog.querySelector('input[name="portionUnit"]:checked')?.value;
  if (unitMode === "unit") {
    const gramsPerUnit = Number(selectedFood.gramsPerUnit) || 1;
    if (gramsPerUnit < 10) return 5;
    if (gramsPerUnit > 50) return 0.5;
    return 1;
  }

  const caloriesPerGram = foodCalories(selectedFood) / 100;
  if (caloriesPerGram > 2) return 5;
  if (caloriesPerGram >= 1) return 10;
  return 20;
}

function updatePortionPreview() {
  if (!selectedFood || !dialog.querySelector("#portionAmount")) return;
  const amount = Math.max(0, asNumber(dialog.querySelector("#portionAmount").value));
  const unitMode = dialog.querySelector('input[name="portionUnit"]:checked').value;
  const grams = unitMode === "unit" ? amount * (Number(selectedFood.gramsPerUnit) || 1) : amount;
  const factor = grams / 100;
  dialog.querySelector("#portionCalories").textContent = `${formatNumber(foodCalories(selectedFood) * factor)} کالری`;
  dialog.querySelector("#portionProtein").textContent = `${formatNumber((Number(selectedFood.protein) || 0) * factor)} گرم`;
  dialog.querySelector("#portionCarbs").textContent = `${formatNumber((Number(selectedFood.carbs) || 0) * factor)} گرم`;
  dialog.querySelector("#portionFat").textContent = `${formatNumber((Number(selectedFood.fat) || 0) * factor)} گرم`;
}

function addSelectedFood() {
  if (!selectedFood) return;
  const amount = asNumber(dialog.querySelector("#portionAmount")?.value, 0);
  if (amount <= 0) {
    showToast("مقدار مصرف را وارد کنید.");
    dialog.querySelector("#portionAmount")?.focus();
    return;
  }
  const unitMode = dialog.querySelector('input[name="portionUnit"]:checked')?.value || "g";
  const grams = unitMode === "unit" ? amount * (Number(selectedFood.gramsPerUnit) || 1) : amount;
  const factor = grams / 100;
  const entryDate = editingEntryId ? (editingEntryDate || selectedDate) : selectedDate;
  if (!Array.isArray(state.entries[entryDate])) state.entries[entryDate] = [];
  const entries = state.entries[entryDate];
  const existingEntry = editingEntryId ? entries.find(item => String(item.id) === editingEntryId) : null;
  if (editingEntryId && !existingEntry) {
    showToast("ثبت غذا پیدا نشد.");
    return;
  }
  const entryData = {
    foodId: String(selectedFood.id),
    name: selectedFood.name,
    mealId: existingEntry?.mealId || activeMeal,
    amount,
    unit: unitMode === "unit" ? selectedFood.unit : "گرم",
    grams,
    calories: Math.round(foodCalories(selectedFood) * factor),
    protein: Math.round((Number(selectedFood.protein) || 0) * factor * 10) / 10,
    carbs: Math.round((Number(selectedFood.carbs) || 0) * factor * 10) / 10,
    fat: Math.round((Number(selectedFood.fat) || 0) * factor * 10) / 10,
  };
  if (existingEntry) {
    Object.assign(existingEntry, entryData, { updatedAt: new Date().toISOString() });
  } else {
    entries.push({
      id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ...entryData,
      createdAt: new Date().toISOString(),
    });
    state.usage[selectedFood.id] = (storedUsageCount(state.usage, selectedFood.id) ?? 0) + 1;
  }
  persist();
  const wasEditing = Boolean(existingEntry);
  dialog.close();
  selectedFood = null;
  editingEntryId = null;
  editingEntryDate = null;
  renderDashboard();
  showToast(wasEditing ? "غذا ویرایش شد." : "غذا به وعده اضافه شد.");
}

async function openEditEntry(entryId) {
  const entryDate = selectedDate;
  const entry = (Array.isArray(state.entries[entryDate]) ? state.entries[entryDate] : []).find(item => String(item.id) === String(entryId));
  if (!entry) return;
  const quick = entry.quickCalories === true;
  if (!quick && catalogReadyPromise) await catalogReadyPromise;
  if (selectedDate !== entryDate) return;
  const foods = !quick ? allFoods() : [];
  const databaseFood = !quick
    ? foods.find(food => String(food.id) === String(entry.foodId))
      || (foods.filter(food => cleanFoodName(food.name).trim() === cleanFoodName(entry.name).trim()).length === 1
        ? foods.find(food => cleanFoodName(food.name).trim() === cleanFoodName(entry.name).trim())
        : null)
    : null;
  if (databaseFood) {
    openPortion(databaseFood, entry, entryDate);
    return;
  }
  dialog.classList.remove("picker-dialog");
  selectedFood = null;
  editingEntryId = null;
  editingEntryDate = null;
  const meal = meals.find(item => item.id === entry.mealId) || meals[0];
  dialog.innerHTML = `
    <div class="sheet-content">
      <div class="sheet-header">
        <div class="sheet-title"><span class="sheet-basket"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16l-1 12H5L4 8Zm4 0 4-5 4 5M9 12v4m6-4v4"/></svg></span><div><h2>ویرایش ${quick ? "ثبت سریع" : "غذا"}</h2><p>وعدهٔ ${meal.title}</p></div></div>
        <button class="close-button" type="button" data-action="close-dialog" aria-label="بستن">×</button>
      </div>
      <form id="editFoodForm" class="custom-form" data-entry-id="${escapeHtml(entry.id)}" data-original-amount="${escapeHtml(entry.amount)}" data-original-calories="${escapeHtml(entry.calories)}" data-original-protein="${escapeHtml(entry.protein)}" data-original-carbs="${escapeHtml(entry.carbs)}" data-original-fat="${escapeHtml(entry.fat)}">
        <label class="custom-field">نام غذا<input name="name" type="text" maxlength="100" required value="${escapeHtml(cleanFoodName(entry.name))}" /></label>
        ${quick ? "" : `<label class="custom-field">مقدار مصرف (${escapeHtml(entry.unit || "گرم")})<input name="amount" type="text" data-numeric-input required inputmode="decimal" value="${escapeHtml(entry.amount)}" /></label>
          <div class="quick-calorie-hint">با تغییر مقدار، کالری و درشت‌مغذی‌ها متناسب تنظیم می‌شوند؛ بعد می‌توانید هرکدام را دستی اصلاح کنید.</div>`}
        <label class="custom-field">کالری کل<input name="calories" type="text" data-numeric-input required inputmode="decimal" value="${escapeHtml(entry.calories)}" /></label>
        <div class="custom-macros">
          <label class="custom-field">پروتئین (گرم)<input name="protein" type="text" data-numeric-input inputmode="decimal" value="${escapeHtml(entry.protein || 0)}" /></label>
          <label class="custom-field">کربوهیدرات (گرم)<input name="carbs" type="text" data-numeric-input inputmode="decimal" value="${escapeHtml(entry.carbs || 0)}" /></label>
          <label class="custom-field">چربی (گرم)<input name="fat" type="text" data-numeric-input inputmode="decimal" value="${escapeHtml(entry.fat || 0)}" /></label>
        </div>
        <div class="custom-form-actions"><button class="secondary-button" type="button" data-action="close-dialog">انصراف</button><button class="primary-button" type="submit">ذخیره تغییرات</button></div>
      </form>
    </div>`;
  dialog.showModal();
  dialog.querySelector('input[name="name"]')?.focus();
}

function updateEditEntryNutrition() {
  const form = dialog.querySelector("#editFoodForm");
  const amountInput = form?.elements.namedItem("amount");
  if (!form || !amountInput) return;
  const originalAmount = asNumber(form.dataset.originalAmount);
  if (originalAmount <= 0) return;
  const factor = Math.max(0, asNumber(amountInput.value)) / originalAmount;
  for (const name of ["calories", "protein", "carbs", "fat"]) {
    const input = form.elements.namedItem(name);
    const originalValue = asNumber(form.dataset[`original${name[0].toUpperCase()}${name.slice(1)}`]);
    const precision = name === "calories" ? 0 : 1;
    const scale = 10 ** precision;
    input.value = String(Math.round(originalValue * factor * scale) / scale);
  }
}

function openCustomFoodForm(existingFood = null) {
  pickerReturnState = capturePickerReturnState();
  dialog.classList.remove("picker-dialog");
  editingEntryId = null;
  editingEntryDate = null;
  const editing = Boolean(existingFood);
  const returnAction = editing ? "back-to-custom" : "back-to-picker";
  const hasAlternateUnit = editing && existingFood.unit && existingFood.unit !== "گرم" && Number(existingFood.gramsPerUnit) > 0;
  dialog.innerHTML = `
    <div class="sheet-content">
      <div class="sheet-header">
        <div class="sheet-title"><span class="sheet-basket"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></span><div><h2>${editing ? "ویرایش غذای شخصی" : "ثبت غذای شخصی"}</h2><p>کالری و مقدار هر ۱۰۰ گرم را وارد کنید</p></div></div>
        <button class="close-button" type="button" data-action="${returnAction}" aria-label="بازگشت"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>
      </div>
      <form id="customFoodForm" class="custom-form" ${editing ? `data-food-id="${escapeHtml(existingFood.id)}"` : ""}>
        <label class="custom-field">نام غذا<input name="name" type="text" maxlength="60" required placeholder="مثلا: خوراک خانگی" value="${editing ? escapeHtml(cleanFoodName(existingFood.name)) : ""}" /></label>
        <label class="custom-field">کالری در ۱۰۰ گرم<input name="calories" type="text" data-numeric-input required inputmode="decimal" placeholder="مثلا: ۱۸۰" value="${editing ? escapeHtml(existingFood.calories) : ""}" /></label>
        <div class="custom-macros">
          <label class="custom-field">پروتئین<input name="protein" type="text" data-numeric-input inputmode="decimal" placeholder="گرم" value="${editing ? escapeHtml(existingFood.protein || 0) : ""}" /></label>
          <label class="custom-field">کربوهیدرات<input name="carbs" type="text" data-numeric-input inputmode="decimal" placeholder="گرم" value="${editing ? escapeHtml(existingFood.carbs || 0) : ""}" /></label>
          <label class="custom-field">چربی<input name="fat" type="text" data-numeric-input inputmode="decimal" placeholder="گرم" value="${editing ? escapeHtml(existingFood.fat || 0) : ""}" /></label>
        </div>
        <div class="custom-serving-grid">
          <label class="custom-field">واحد دوم (اختیاری)<input name="unit" type="text" maxlength="40" placeholder="مثلا: قاشق" value="${hasAlternateUnit ? escapeHtml(existingFood.unit) : ""}" /></label>
          <label class="custom-field">وزن هر واحد (گرم)<input name="gramsPerUnit" type="text" data-numeric-input inputmode="decimal" placeholder="مثلا: ۱۵" value="${hasAlternateUnit ? escapeHtml(existingFood.gramsPerUnit) : ""}" /></label>
        </div>
        <p class="custom-serving-hint">گرم همیشه در دسترس می‌ماند؛ با تکمیل هر دو مورد، واحد دوم هم در ثبت غذا قابل انتخاب است.</p>
        <div class="custom-form-actions"><button class="secondary-button" type="button" data-action="${returnAction}">بازگشت</button><button class="primary-button" type="submit">${editing ? "ذخیره تغییرات" : "ادامه"}</button></div>
      </form>
    </div>`;
  dialog.querySelector("input[name=name]")?.focus();
}

function closeDialog() {
  dialog.close();
  dialog.classList.remove("picker-dialog");
  selectedFood = null;
  editingEntryId = null;
  editingEntryDate = null;
  pickerReturnState = null;
}

function setDrawerOpen(open) {
  if (!drawer || !drawerBackdrop) return;
  const menuButton = document.getElementById("appMenuButton");
  window.clearTimeout(drawerCloseTimer);
  if (open) {
    drawer.hidden = false;
    drawerBackdrop.hidden = false;
    drawer.inert = false;
    drawer.setAttribute("aria-hidden", "false");
    menuButton?.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
    window.requestAnimationFrame(() => {
      drawer.classList.add("open");
      drawerBackdrop.classList.add("visible");
    });
    drawer.querySelector('[data-action="close-drawer"]')?.focus();
    return;
  }
  drawer.classList.remove("open");
  drawerBackdrop.classList.remove("visible");
  drawer.inert = true;
  drawer.setAttribute("aria-hidden", "true");
  menuButton?.setAttribute("aria-expanded", "false");
  document.body.style.overflow = "";
  drawerCloseTimer = window.setTimeout(() => {
    drawer.hidden = true;
    drawerBackdrop.hidden = true;
  }, 240);
  menuButton?.focus();
}

function downloadBackup() {
  const today = localDateKey(new Date());
  const backupDates = Array.from({ length: 30 }, (_, index) => {
    const date = dateFromKey(today);
    date.setDate(date.getDate() - 29 + index);
    return localDateKey(date);
  });
  const targets = {
    calories: Number(state.goal) || DEFAULT_GOAL,
    protein: Number(state.proteinGoal) || DEFAULT_PROTEIN_GOAL,
    carbs: Number(state.carbsGoal) || DEFAULT_CARBS_GOAL,
    fat: Number(state.fatGoal) || DEFAULT_FAT_GOAL,
  };
  const payload = {
    app: "karafsak",
    version: 7,
    day: today,
    targets,
    goal: targets.calories,
    proteinGoal: targets.protein,
    carbsGoal: targets.carbs,
    fatGoal: targets.fat,
    backedUpAt: new Date().toISOString(),
    entriesByDay: Object.fromEntries(backupDates.map(date => [date, Array.isArray(state.entries[date]) ? state.entries[date] : []])),
    exerciseLogsByDay: Object.fromEntries(backupDates.map(date => [date, Array.isArray(state.exerciseLogs[date]) ? state.exerciseLogs[date] : []])),
    todayEntries: Array.isArray(state.entries[today]) ? state.entries[today] : [],
    todayExercises: Array.isArray(state.exerciseLogs[today]) ? state.exerciseLogs[today] : [],
    favorites: state.favorites,
    customFoods: state.customFoods,
    customFoodUsage: customUsageCounts(state.customFoods, state.usage),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `karafsak-backup-${today}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast("فایل پشتیبان آماده شد.");
}

async function shareApp() {
  const url = new URL("./", window.location.href).href;
  const message = "کرفسک؛ ابزار سادهٔ ثبت غذا و پیگیری کالری، پروتئین، کربوهیدرات و چربی روزانه، بدون نیاز به حساب کاربری.";
  const shareData = { title: "کرفسک", text: message, url };
  const clipboardText = `${message}\n${url}`;
  setDrawerOpen(false);
  if (navigator.share) {
    try {
      await navigator.share(shareData);
      return;
    } catch (error) {
      if (error?.name === "AbortError") return;
    }
  }
  try {
    await navigator.clipboard.writeText(clipboardText);
    showToast("معرفی و لینک برنامه کپی شد.");
  } catch (_) {
    window.prompt("معرفی و لینک برنامه را کپی کنید:", clipboardText);
  }
}

function restoreBackup(payload) {
  const supportedVersion = [1, 2, 3, 4, 5, 6, 7].includes(payload?.version);
  const backupTargets = payload?.targets && typeof payload.targets === "object" && !Array.isArray(payload.targets) ? payload.targets : {};
  const backupGoalValue = Number(backupTargets.calories ?? payload?.goal);
  const hasBackupGoal = Number.isFinite(backupGoalValue) && backupGoalValue > 0;
  const backupProteinGoalValue = Number(backupTargets.protein ?? payload?.proteinGoal);
  const hasBackupProteinGoal = Number.isFinite(backupProteinGoalValue) && backupProteinGoalValue > 0;
  const backupCarbsGoalValue = Number(backupTargets.carbs ?? payload?.carbsGoal);
  const hasBackupCarbsGoal = Number.isFinite(backupCarbsGoalValue) && backupCarbsGoalValue > 0;
  const backupFatGoalValue = Number(backupTargets.fat ?? payload?.fatGoal);
  const hasBackupFatGoal = Number.isFinite(backupFatGoalValue) && backupFatGoalValue > 0;
  const hasAllTargets = hasBackupGoal && hasBackupProteinGoal && hasBackupCarbsGoal && hasBackupFatGoal;
  const hasMonthlyEntries = payload?.version >= 6 && payload.entriesByDay && typeof payload.entriesByDay === "object" && !Array.isArray(payload.entriesByDay);
  const hasMonthlyExercises = payload?.version >= 7 && payload.exerciseLogsByDay && typeof payload.exerciseLogsByDay === "object" && !Array.isArray(payload.exerciseLogsByDay);
  const isDateKey = value => /^\d{4}-\d{2}-\d{2}$/.test(String(value || "")) && localDateKey(dateFromKey(String(value))) === String(value);
  const validBackupDate = isDateKey(payload?.day);
  const supportedApp = payload?.app === "karafsak" || payload?.app === "seh-lari";
  if (!payload || !supportedApp || !supportedVersion || (payload.version >= 2 && !hasBackupGoal) || (payload.version >= 3 && !hasBackupProteinGoal) || (payload.version >= 4 && (!hasBackupCarbsGoal || !hasBackupFatGoal)) || (payload.version >= 5 && !Array.isArray(payload.todayExercises)) || (payload.version >= 6 && (!hasAllTargets || !hasMonthlyEntries || !validBackupDate)) || (payload.version >= 7 && !hasMonthlyExercises) || !Array.isArray(payload.todayEntries) || !Array.isArray(payload.favorites) || !Array.isArray(payload.customFoods)) {
    throw new Error("فایل پشتیبان معتبر نیست.");
  }
  const today = localDateKey(new Date());
  const backupEndKey = validBackupDate ? String(payload.day) : today;
  const backupDates = Array.from({ length: 30 }, (_, index) => {
    const date = dateFromKey(backupEndKey);
    date.setDate(date.getDate() - 29 + index);
    return localDateKey(date);
  });
  const restoredGoal = hasBackupGoal ? Math.min(99999, Math.round(backupGoalValue)) : state.goal;
  const restoredProteinGoal = hasBackupProteinGoal ? Math.min(9999, backupProteinGoalValue) : state.proteinGoal;
  const restoredCarbsGoal = hasBackupCarbsGoal ? Math.min(9999, backupCarbsGoalValue) : state.carbsGoal;
  const restoredFatGoal = hasBackupFatGoal ? Math.min(9999, backupFatGoalValue) : state.fatGoal;
  const includedGoals = [hasBackupGoal && "هدف کالری", hasBackupProteinGoal && "هدف پروتئین", hasBackupCarbsGoal && "هدف کربوهیدرات", hasBackupFatGoal && "هدف چربی"].filter(Boolean);
  const goalNotice = includedGoals.length ? `${includedGoals.join(" و ")} از فایل بازیابی می‌شود.` : "هدف‌های فعلی حفظ می‌شوند.";
  const sanitizeEntries = entries => entries.map((entry, index) => {
    if (!entry || typeof entry !== "object" || !String(entry.name || "").trim() || !Number.isFinite(Number(entry.calories))) return null;
    const mealId = meals.some(meal => meal.id === entry.mealId) ? entry.mealId : meals[0].id;
    return {
      id: String(entry.id || `restored-${Date.now()}-${index}`),
      foodId: String(entry.foodId || "restored-food"),
      name: cleanFoodName(entry.name).trim().slice(0, 100),
      mealId,
      amount: Math.max(0, asNumber(entry.amount)),
      unit: String(entry.unit || "گرم").slice(0, 40),
      grams: Math.max(0, asNumber(entry.grams)),
      calories: Math.max(0, Math.round(asNumber(entry.calories))),
      protein: Math.max(0, asNumber(entry.protein)),
      carbs: Math.max(0, asNumber(entry.carbs)),
      fat: Math.max(0, asNumber(entry.fat)),
      quickCalories: entry.quickCalories === true,
      createdAt: typeof entry.createdAt === "string" ? entry.createdAt : new Date().toISOString(),
    };
  }).filter(Boolean);
  const todayEntries = sanitizeEntries(payload.todayEntries);
  const entriesByDay = hasMonthlyEntries
    ? Object.fromEntries(backupDates.map(date => [date, sanitizeEntries(Array.isArray(payload.entriesByDay[date]) ? payload.entriesByDay[date] : [])]))
    : null;
  const sanitizeExercises = items => items.map((item, index) => {
    if (!item || typeof item !== "object" || !String(item.title || "").trim() || !Number.isFinite(Number(item.calories)) || Number(item.calories) <= 0) return null;
    return {
      id: String(item.id || `restored-exercise-${Date.now()}-${index}`),
      title: String(item.title).trim().slice(0, 80),
      calories: Math.min(99999, Math.round(asNumber(item.calories))),
      createdAt: typeof item.createdAt === "string" ? item.createdAt : new Date().toISOString(),
    };
  }).filter(Boolean);
  const exercises = payload.version >= 5 ? sanitizeExercises(payload.todayExercises) : null;
  const exercisesByDay = hasMonthlyExercises
    ? Object.fromEntries(backupDates.map(date => [date, sanitizeExercises(Array.isArray(payload.exerciseLogsByDay[date]) ? payload.exerciseLogsByDay[date] : [])]))
    : null;
  const favorites = [...new Set(payload.favorites.filter(id => typeof id === "string" && id.trim()).map(id => id.trim()))];
  const customFoods = payload.customFoods.filter(food => food && typeof food === "object" && String(food.id || "").trim() && String(food.name || "").trim()).map(food => {
    const unit = String(food.unit || "گرم").trim();
    const gramsPerUnit = asNumber(food.gramsPerUnit);
    const hasAlternateUnit = Boolean(unit && unit !== "گرم" && gramsPerUnit > 0 && gramsPerUnit <= 5000);
    return {
      id: String(food.id),
      name: cleanFoodName(food.name).trim().slice(0, 60),
      categoryId: "custom",
      calories: Math.max(0, asNumber(food.calories)),
      protein: Math.max(0, asNumber(food.protein)),
      carbs: Math.max(0, asNumber(food.carbs)),
      fat: Math.max(0, asNumber(food.fat)),
      unit: hasAlternateUnit ? unit.slice(0, 40) : "گرم",
      gramsPerUnit: hasAlternateUnit ? gramsPerUnit : 1,
      custom: true,
    };
  });
  const restoreDate = entriesByDay ? backupEndKey : today;
  const exerciseNotice = exercisesByDay ? "فعالیت‌های ورزشی ۳۰ روز منتهی به تاریخ پشتیبان هم بازیابی می‌شوند." : exercises ? "فعالیت ورزشی روز پشتیبان هم بازیابی می‌شود." : "فعالیت‌های ورزشی فعلی بدون تغییر می‌مانند.";
  const foodNotice = entriesByDay ? "غذاهای ۳۰ روز منتهی به تاریخ پشتیبان" : "غذاهای امروز";
  const message = `پشتیبان ${validBackupDate ? backupEndKey : "نامشخص"} بازیابی می‌شود. ${foodNotice}، پرتکرارها و غذاهای شخصی فعلی جایگزین می‌شوند؛ ${exerciseNotice} ${goalNotice} ثبت‌های خارج از این بازه حفظ می‌شوند. ادامه می‌دهید؟`;
  if (!window.confirm(message)) return false;
  if (entriesByDay) {
    for (const date of backupDates) state.entries[date] = entriesByDay[date];
  } else {
    state.entries[today] = todayEntries;
  }
  if (exercisesByDay) {
    for (const date of backupDates) state.exerciseLogs[date] = exercisesByDay[date];
  } else if (exercises) {
    state.exerciseLogs[restoreDate] = exercises;
  }
  state.favorites = favorites;
  const savedCounts = Object.fromEntries(customFoods.map(({ id }) => [
    id, storedUsageCount(payload.customFoodUsage, id) ?? storedUsageCount(state.usage, id),
  ]));
  for (const food of state.customFoods) delete state.usage[food.id];
  state.customFoods = customFoods;
  Object.assign(state.usage, customUsageCounts(customFoods, savedCounts, state.entries));
  state.goal = restoredGoal;
  state.proteinGoal = restoredProteinGoal;
  state.carbsGoal = restoredCarbsGoal;
  state.fatGoal = restoredFatGoal;
  selectedDate = restoreDate;
  persist();
  renderDashboard();
  setDrawerOpen(false);
  showToast("پشتیبان بازیابی شد.");
  return true;
}

function removeEntry(entryId) {
  const date = selectedDate;
  const entries = Array.isArray(state.entries[date]) ? [...state.entries[date]] : [];
  const index = entries.findIndex(entry => String(entry.id) === String(entryId));
  if (index < 0) return;
  const [removed] = entries.splice(index, 1);
  state.entries[date] = entries;
  persist();
  renderDashboard();
  showToast("غذا حذف شد.", {
    label: "واگرد",
    onClick: () => {
      const restored = Array.isArray(state.entries[date]) ? [...state.entries[date]] : [];
      restored.splice(Math.min(index, restored.length), 0, removed);
      state.entries[date] = restored;
      persist();
      renderDashboard();
      showToast("غذا بازگردانده شد.");
    },
  });
}

function removeExerciseEntry(exerciseId) {
  const date = selectedDate;
  const exercises = Array.isArray(state.exerciseLogs[date]) ? [...state.exerciseLogs[date]] : [];
  const index = exercises.findIndex(item => String(item.id) === String(exerciseId));
  if (index < 0) return;
  const [removed] = exercises.splice(index, 1);
  state.exerciseLogs[date] = exercises;
  persist();
  renderDashboard();
  showToast("فعالیت ورزشی حذف شد.", {
    label: "واگرد",
    onClick: () => {
      const restored = Array.isArray(state.exerciseLogs[date]) ? [...state.exerciseLogs[date]] : [];
      restored.splice(Math.min(index, restored.length), 0, removed);
      state.exerciseLogs[date] = restored;
      persist();
      renderDashboard();
      showToast("فعالیت ورزشی بازگردانده شد.");
    },
  });
}

function showToast(message, action = null) {
  document.querySelector(".toast")?.remove();
  const toast = document.createElement("div");
  toast.className = `toast${action ? " toast-with-action" : ""}`;
  toast.setAttribute("role", "status");
  const text = document.createElement("span");
  text.textContent = message;
  toast.appendChild(text);
  if (action?.label && typeof action.onClick === "function") {
    const button = document.createElement("button");
    button.className = "toast-action";
    button.type = "button";
    button.textContent = action.label;
    button.addEventListener("click", () => {
      toast.remove();
      action.onClick();
    });
    toast.appendChild(button);
  }
  document.body.appendChild(toast);
  window.setTimeout(() => toast.remove(), action ? 5000 : 2400);
}

document.addEventListener("pointerdown", event => {
  const row = event.target.closest?.(".food-entry[data-action='edit-entry'], .exercise-entry[data-action='edit-exercise']");
  if (!row || !event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
  swipeGesture = { row, id: row.dataset.id, action: row.dataset.action, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, deltaX: 0, horizontal: false, vertical: false };
  try { row.setPointerCapture(event.pointerId); } catch (_) {}
}, { passive: true });

document.addEventListener("pointermove", event => {
  if (!swipeGesture || event.pointerId !== swipeGesture.pointerId) return;
  const gesture = swipeGesture;
  const deltaX = event.clientX - gesture.startX;
  const deltaY = event.clientY - gesture.startY;
  if (!gesture.horizontal && !gesture.vertical && (Math.abs(deltaX) > 10 || Math.abs(deltaY) > 10)) {
    if (Math.abs(deltaX) > Math.abs(deltaY) * 1.2) gesture.horizontal = true;
    else if (Math.abs(deltaY) > Math.abs(deltaX) * 1.2) gesture.vertical = true;
  }
  if (!gesture.horizontal) return;
  if (event.cancelable) event.preventDefault();
  gesture.deltaX = deltaX;
  gesture.row.classList.add("swiping");
  const shell = gesture.row.parentElement;
  shell?.classList.add("swipe-delete-visible");
  shell?.classList.toggle("swipe-left", deltaX < 0);
  shell?.classList.toggle("swipe-right", deltaX > 0);
  const limit = Math.max(88, Math.min(150, gesture.row.offsetWidth * 0.65));
  gesture.row.style.transform = `translateX(${Math.max(-limit, Math.min(limit, deltaX))}px)`;
}, { passive: false });

document.addEventListener("pointerup", event => {
  if (!swipeGesture || event.pointerId !== swipeGesture.pointerId) return;
  const gesture = swipeGesture;
  swipeGesture = null;
  gesture.row.classList.remove("swiping");
  gesture.row.parentElement?.classList.remove("swipe-delete-visible", "swipe-left", "swipe-right");
  gesture.row.style.transform = "";
  if (!gesture.horizontal) return;
  suppressEntryClickUntil = Date.now() + 450;
  const threshold = Math.min(120, Math.max(88, gesture.row.offsetWidth * 0.28));
  if (Math.abs(gesture.deltaX) >= threshold) {
    if (gesture.action === "edit-entry") removeEntry(gesture.id);
    if (gesture.action === "edit-exercise") removeExerciseEntry(gesture.id);
  }
});

document.addEventListener("pointercancel", event => {
  if (!swipeGesture || event.pointerId !== swipeGesture.pointerId) return;
  swipeGesture.row.classList.remove("swiping");
  swipeGesture.row.parentElement?.classList.remove("swipe-delete-visible", "swipe-left", "swipe-right");
  swipeGesture.row.style.transform = "";
  swipeGesture = null;
});

document.addEventListener("click", async event => {
  const target = event.target.closest("[data-action]");
  if (!target) return;
  const action = target.dataset.action;

  if (action === "open-drawer") setDrawerOpen(true);
  if (action === "close-drawer") setDrawerOpen(false);
  if (action === "toggle-theme") applyTheme(activeTheme === "dark" ? "light" : "dark", true);
  if (action === "cycle-palette") {
    const activeIndex = PALETTE_OPTIONS.findIndex(option => option.id === activePalette);
    const nextOption = PALETTE_OPTIONS[(activeIndex + 1) % PALETTE_OPTIONS.length];
    applyPalette(nextOption.id, true);
  }
  if (action === "open-goal-settings") {
    setDrawerOpen(false);
    openGoalSettings();
  }
  if (action === "open-smart-goal-settings") {
    setDrawerOpen(false);
    openSmartGoalSettings();
  }
  if (action === "backup-data") downloadBackup();
  if (action === "restore-data") restoreFileInput?.click();
  if (action === "delete-all-data") clearAllData();
  if (action === "share-app") shareApp();
  if (action === "add-food") openPicker(target.dataset.meal);
  if (action === "add-exercise") openExerciseForm();
  if (action === "edit-custom-food") {
    const food = state.customFoods.find(item => String(item.id) === String(target.dataset.id));
    if (food) openCustomFoodForm(food);
  }
  if (action === "delete-custom-food") {
    const id = String(target.dataset.id);
    const food = state.customFoods.find(item => String(item.id) === id);
    if (!food || !window.confirm(`غذای «${food.name}» از فهرست غذاهای شخصی حذف شود؟ ثبت‌های قبلی این غذا در وعده‌ها باقی می‌مانند.`)) return;
    state.customFoods = state.customFoods.filter(item => String(item.id) !== id);
    state.favorites = state.favorites.filter(item => String(item) !== id);
    delete state.usage[id];
    persist();
    renderCatalogContent();
    showToast("غذای شخصی حذف شد؛ ثبت‌های قبلی حفظ شدند.");
  }
  if (action === "edit-entry") {
    if (Date.now() < suppressEntryClickUntil) return;
    openEditEntry(target.dataset.id);
  }
  if (action === "edit-exercise") {
    if (Date.now() < suppressEntryClickUntil) return;
    const exercise = exercisesForSelectedDate().find(item => String(item.id) === String(target.dataset.id));
    if (exercise) openExerciseForm(exercise);
  }
  if (action === "close-dialog") closeDialog();
  if (action === "open-quick-calorie") openQuickCalorie();
  if (action === "toggle-macro-progress") {
    const metric = target.dataset.metric;
    if (!["protein", "carbs", "fat"].includes(metric)) return;
    activeProgressMetric = activeProgressMetric === metric ? "calories" : metric;
    renderDashboard();
  }
  if (action === "cycle-meal-macro") {
    const mealId = String(target.dataset.meal || "");
    if (!meals.some(meal => meal.id === mealId)) return;
    const currentIndex = MEAL_MACRO_ORDER.indexOf(activeMealMetrics[mealId] || "calories");
    activeMealMetrics[mealId] = MEAL_MACRO_ORDER[(currentIndex + 1) % MEAL_MACRO_ORDER.length];
    renderDashboard();
  }
  if (action === "open-custom") openCustomFoodForm();
  if (action === "back-to-picker") returnToPicker("all");
  if (action === "back-to-custom") returnToPicker("custom");
  if (action === "choose-food") {
    const food = allFoods().find(item => String(item.id) === String(target.dataset.id));
    if (food) openPortion(food);
  }
  if (action === "toggle-category") {
    const id = String(target.dataset.id);
    activeCategory = activeCategory === id ? null : id;
    renderCatalogContent();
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
    const step = portionStep();
    const amount = Math.max(0, asNumber(input.value));
    const nextAmount = Number(Math.max(0, amount + Number(target.dataset.delta) * step).toFixed(8));
    input.value = nextAmount === 0 ? "" : String(nextAmount);
    updatePortionPreview();
  }
  if (action === "adjust-exercise-calories") {
    const input = dialog.querySelector("#exerciseCalories");
    if (!input) return;
    const nextCalories = Math.max(0, Math.min(99999, asNumber(input.value) + Number(target.dataset.delta) * 50));
    input.value = nextCalories === 0 ? "" : String(nextCalories);
  }
  if (action === "save-food-entry") addSelectedFood();
});

restoreFileInput?.addEventListener("change", async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) {
    showToast("حجم فایل پشتیبان بیش از حد مجاز است.");
    event.target.value = "";
    return;
  }
  try {
    restoreBackup(JSON.parse(await file.text()));
  } catch (error) {
    showToast(error instanceof Error ? error.message : "خواندن فایل پشتیبان ممکن نشد.");
  } finally {
    event.target.value = "";
  }
});

drawerBackdrop?.addEventListener("click", () => setDrawerOpen(false));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && drawer && !drawer.hidden) setDrawerOpen(false);
});

const preventBrowserZoom = event => {
  if (event.cancelable) event.preventDefault();
};
["gesturestart", "gesturechange", "gestureend"].forEach(type => {
  document.addEventListener(type, preventBrowserZoom, { passive: false });
});

document.addEventListener("input", event => {
  normalizeInputValue(event.target);
  if (event.target.name === "amount" && event.target.form?.id === "editFoodForm") updateEditEntryNutrition();
  if (event.target.id === "foodSearch") {
    renderCatalogContent();
  }
  if (event.target.id === "portionAmount") updatePortionPreview();
});

document.addEventListener("change", event => {
  if (event.target.name === "portionUnit") {
    const input = dialog.querySelector("#portionAmount");
    if (!input) return;
    input.value = "";
    updatePortionPreview();
  }
});

document.addEventListener("submit", event => {
  if (event.target.id === "editFoodForm") {
    event.preventDefault();
    const form = event.target;
    const entry = entriesForSelectedDate().find(item => String(item.id) === String(form.dataset.entryId));
    if (!entry) return;
    const values = new FormData(form);
    const name = String(values.get("name") || "").trim();
    const calories = Math.max(0, Math.round(asNumber(values.get("calories"))));
    const amount = entry.quickCalories ? calories : Math.max(0, asNumber(values.get("amount")));
    if (!name || (!entry.quickCalories && amount <= 0) || (entry.quickCalories && calories <= 0)) {
      showToast("نام، مقدار و کالری را بررسی کنید.");
      return;
    }
    entry.name = name;
    entry.amount = amount;
    entry.calories = calories;
    entry.protein = Math.round(Math.max(0, asNumber(values.get("protein"))) * 10) / 10;
    entry.carbs = Math.round(Math.max(0, asNumber(values.get("carbs"))) * 10) / 10;
    entry.fat = Math.round(Math.max(0, asNumber(values.get("fat"))) * 10) / 10;
    entry.updatedAt = new Date().toISOString();
    persist();
    dialog.close();
    renderDashboard();
    showToast("تغییرات غذا ذخیره شد.");
    return;
  }
  if (event.target.id === "dailyGoalForm") {
    event.preventDefault();
    const form = new FormData(event.target);
    state.goal = Math.max(1, Math.min(99999, Math.round(asNumber(form.get("goal"), DEFAULT_GOAL))));
    state.proteinGoal = Math.round(Math.min(9999, Math.max(1, asNumber(form.get("proteinGoal"), DEFAULT_PROTEIN_GOAL))) * 10) / 10;
    state.carbsGoal = Math.round(Math.min(9999, Math.max(1, asNumber(form.get("carbsGoal"), DEFAULT_CARBS_GOAL))) * 10) / 10;
    state.fatGoal = Math.round(Math.min(9999, Math.max(1, asNumber(form.get("fatGoal"), DEFAULT_FAT_GOAL))) * 10) / 10;
    persist();
    dialog.close();
    renderDashboard();
    showToast("هدف‌های روزانه ذخیره شدند.");
    return;
  }
  if (event.target.id === "smartGoalForm") {
    event.preventDefault();
    const result = calculateSmartTargets(new FormData(event.target));
    if (result.error) {
      showToast(result.error);
      return;
    }
    state.goal = result.calories;
    state.proteinGoal = result.protein;
    state.carbsGoal = result.carbs;
    state.fatGoal = result.fat;
    persist();
    dialog.close();
    renderDashboard();
    showToast("هدف‌های هوشمند روزانه اعمال شدند.");
    return;
  }
  if (event.target.id === "quickCalorieForm") {
    event.preventDefault();
    const form = new FormData(event.target);
    const calories = Math.max(1, Math.min(99999, Math.round(asNumber(form.get("calories")))));
    const note = String(form.get("note") || "").trim();
    const protein = Math.round(Math.min(9999, Math.max(0, asNumber(form.get("protein")))) * 10) / 10;
    if (!state.entries[selectedDate]) state.entries[selectedDate] = [];
    state.entries[selectedDate].push({
      id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      foodId: "quick-calories",
      name: note || "کالری سریع",
      mealId: activeMeal,
      amount: calories,
      unit: "کیلوکالری",
      calories,
      protein,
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
  if (event.target.id === "exerciseForm") {
    event.preventDefault();
    const form = new FormData(event.target);
    const title = String(form.get("title") || "").trim();
    const calories = Math.min(99999, Math.round(asNumber(form.get("calories"))));
    if (!title || calories <= 0) {
      showToast("عنوان و کالری سوزانده‌شده را وارد کنید.");
      return;
    }
    const exerciseId = event.target.dataset.exerciseId;
    if (exerciseId) {
      const exercise = exercisesForSelectedDate().find(item => String(item.id) === String(exerciseId));
      if (!exercise) {
        showToast("فعالیت ورزشی پیدا نشد.");
        return;
      }
      exercise.title = title.slice(0, 80);
      exercise.calories = calories;
      exercise.updatedAt = new Date().toISOString();
    } else {
      if (!state.exerciseLogs[selectedDate]) state.exerciseLogs[selectedDate] = [];
      state.exerciseLogs[selectedDate].push({
        id: `exercise-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: title.slice(0, 80),
        calories,
        createdAt: new Date().toISOString(),
      });
    }
    persist();
    dialog.close();
    renderDashboard();
    showToast(exerciseId ? "فعالیت ورزشی ویرایش شد." : "فعالیت ورزشی ثبت شد.");
    return;
  }
  if (event.target.id !== "customFoodForm") return;
  event.preventDefault();
  const form = new FormData(event.target);
  const alternateUnit = String(form.get("unit") || "").trim();
  const alternateUnitGrams = asNumber(form.get("gramsPerUnit"));
  if (alternateUnit && alternateUnit === "گرم") {
    showToast("واحد دوم باید با گرم متفاوت باشد.");
    event.target.elements.namedItem("unit")?.focus();
    return;
  }
  if (alternateUnit && (alternateUnitGrams <= 0 || alternateUnitGrams > 5000)) {
    showToast("وزن هر واحد باید بین ۱ تا ۵۰۰۰ گرم باشد.");
    event.target.elements.namedItem("gramsPerUnit")?.focus();
    return;
  }
  if (!alternateUnit && alternateUnitGrams > 0) {
    showToast("برای وزن واحد، نام واحد را هم وارد کنید.");
    event.target.elements.namedItem("unit")?.focus();
    return;
  }
  const foodData = {
    name: String(form.get("name") || "").trim(),
    categoryId: "custom",
    calories: Math.max(0, asNumber(form.get("calories"))),
    protein: Math.max(0, asNumber(form.get("protein"))),
    carbs: Math.max(0, asNumber(form.get("carbs"))),
    fat: Math.max(0, asNumber(form.get("fat"))),
    unit: alternateUnit || "گرم",
    gramsPerUnit: alternateUnit ? alternateUnitGrams : 1,
    custom: true,
  };
  if (!foodData.name) return;
  const existingId = event.target.dataset.foodId;
  if (existingId) {
    const existingFood = state.customFoods.find(item => String(item.id) === String(existingId));
    if (!existingFood) {
      showToast("غذای شخصی پیدا نشد.");
      openPicker(activeMeal, "custom");
      return;
    }
    Object.assign(existingFood, foodData);
    persist();
    openPicker(activeMeal, "custom");
    showToast("غذای شخصی ویرایش شد؛ ثبت‌های قبلی بدون تغییر ماندند.");
    return;
  }
  const food = { id: `custom-${Date.now()}`, ...foodData };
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

dialog.addEventListener("close", () => {
  pickerReturnState = null;
  selectedFood = null;
  editingEntryId = null;
  editingEntryDate = null;
  dialog.classList.remove("picker-dialog");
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
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js?v=2026-1212-07").catch(() => {}));
}

applyPalette(activePalette);
applyTheme(activeTheme);
document.getElementById("appVersion").textContent = APP_VERSION;
renderDashboard();
catalogReadyPromise = initializeCatalog();
catalogReadyPromise.then(() => {
  if (dialog.open && dialog.querySelector("#catalogContent")) renderCatalogContent();
});
