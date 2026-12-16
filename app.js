"use strict";

const STORAGE_KEY = "karafs-food-log-v1";
const ASSISTANT_KEY_STORAGE = "karafsak-avalai-key";
const ASSISTANT_CHATS_STORAGE = "karafsak-chats-v1";
const LAST_BACKUP_STORAGE_KEY = "karafsak-last-backup-at";
const APP_VERSION = "۴.۱.۳";

// Remove the speech model saved by earlier versions from this browser.
try {
  const legacyModelRemoval = indexedDB.deleteDatabase("/vosk");
  legacyModelRemoval.onerror = () => {};
  legacyModelRemoval.onblocked = () => {};
} catch (_) {}
const THEME_STORAGE_KEY = "karafsak-theme";
const THEME_PALETTE_STORAGE_KEY = "karafsak-palette";
const PALETTE_OPTIONS = [
  { id: "sage", name: "زمرد" },
  { id: "lavender", name: "یاس" },
  { id: "sunrise", name: "آفتاب" },
  { id: "berry", name: "تمشک" },
  { id: "rose", name: "رز" },
  { id: "forest", name: "جنگل" },
];
const AVAILABLE_PALETTES = new Set(PALETTE_OPTIONS.map(palette => palette.id));
const DEFAULT_GOAL = 2000;
const DEFAULT_PROTEIN_GOAL = 100;
const DEFAULT_CARBS_GOAL = 250;
const DEFAULT_FAT_GOAL = 70;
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
  { id: "breakfast", title: "صبحانه", calorieShare: 0.20 },
  { id: "snack1", title: "میان‌وعده اول", calorieShare: 0.10 },
  { id: "lunch", title: "ناهار", calorieShare: 0.35 },
  { id: "snack2", title: "میان‌وعده دوم", calorieShare: 0.10 },
  { id: "dinner", title: "شام", calorieShare: 0.20 },
  { id: "snack3", title: "میان‌وعده سوم", calorieShare: 0.05 },
];
const MEAL_CALORIE_TOLERANCE = 0.05;
const MEAL_MACROS = {
  calories: { label: "کالری", unit: "کالری" },
  protein: { label: "پروتئین", unit: "گرم پروتئین" },
  carbs: { label: "کربوهیدرات", unit: "گرم کربوهیدرات" },
  fat: { label: "چربی", unit: "گرم چربی" },
};
const MEAL_MACRO_ORDER = Object.keys(MEAL_MACROS);

const PROFILE_ACTIVITY = {
  inactive: ["کم‌تحرک (بیشتر روز نشسته)", 1.2],
  lowActive: ["فعالیت سبک (۱ تا ۳ روز ورزش در هفته)", 1.375],
  active: ["فعالیت متوسط (۳ تا ۵ روز ورزش در هفته)", 1.55],
  veryActive: ["فعالیت زیاد (۶ تا ۷ روز ورزش در هفته)", 1.725],
};

const CALORIES_PER_KG = 7700;

const DIET_OPTIONS = [
  ["maintain", "حفظ وزن", 1],
  ["cut300", "کاهش وزن", 1, 300],
  ["cut500", "کاهش وزن", 1, 500],
  ["cut700", "کاهش وزن", 1, 700],
  ["leanBulk", "حجم خشک", 1.05],
];

function freshState() {
  return { profile: null, diet: null, goalExcludesExercise: false, goal: DEFAULT_GOAL, proteinGoal: DEFAULT_PROTEIN_GOAL, carbsGoal: DEFAULT_CARBS_GOAL, fatGoal: DEFAULT_FAT_GOAL, entries: {}, exerciseLogs: {}, favorites: [], customFoods: [], usage: {} };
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

function loadState(serialized) {
  try {
    const saved = JSON.parse((serialized === undefined ? localStorage.getItem(STORAGE_KEY) : serialized) || "null");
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
let activeAppPage = "";
let activeReportPeriod = 30;
let activeReportMetric = "calories";
let selectedFood = null;
let editingEntryId = null;
let editingEntryDate = null;
let deferredInstallPrompt = null;
const dialog = document.getElementById("foodDialog");
const appTabs = [...document.querySelectorAll(".bottom-navigation a")];
const reportsPage = document.getElementById("reports");
const restoreFileInput = document.getElementById("restoreFileInput");
const backupAge = document.getElementById("backupAge");
let lastBackupAt = 0;
let swipeGesture = null;
let openSwipe = null;
let ignoreSwipeClick = false;
let activeTheme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
let activePalette = AVAILABLE_PALETTES.has(document.documentElement.dataset.palette) ? document.documentElement.dataset.palette : "sage";

function updateThemeColor() {
  const themeColor = getComputedStyle(document.querySelector(".topbar")).backgroundColor;
  if (themeColor) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", themeColor);
}

function applyTheme(theme, persistPreference = false) {
  activeTheme = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = activeTheme;
  updateThemeColor();
  const toggle = document.getElementById("themeToggleButton");
  toggle?.setAttribute("aria-pressed", String(activeTheme === "dark"));
  const description = document.getElementById("themeActionDescription");
  if (description) description.textContent = activeTheme === "dark" ? "روشن" : "خاموش";
  if (persistPreference) {
    try { localStorage.setItem(THEME_STORAGE_KEY, activeTheme); } catch (_) {}
  }
}

document.getElementById("paletteChoices").innerHTML = PALETTE_OPTIONS.map(({ id, name }) => `
  <button type="button" class="palette-choice" data-action="set-palette" data-palette="${id}" aria-label="${name}" title="${name}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5L19 7"/></svg>
  </button>`).join("");

function applyPalette(palette, persistPreference = false) {
  activePalette = AVAILABLE_PALETTES.has(palette) ? palette : "sage";
  document.documentElement.dataset.palette = activePalette;
  document.getElementById("themePaletteLabel").textContent = PALETTE_OPTIONS.find(option => option.id === activePalette).name;
  document.querySelectorAll(".palette-choice").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.palette === activePalette));
  });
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
  if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement) ||
      input.type === "file" || input.type === "password" || input.id === "assistantMessage") return;
  const value = normalizeDigits(input.value, input.hasAttribute("data-numeric-input"));
  if (value === input.value) return;
  const start = input.selectionStart;
  const end = input.selectionEnd;
  input.value = value;
  if (start !== null && end !== null) input.setSelectionRange(start, end);
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (_) {
    showToast("ذخیره‌سازی در این مرورگر در دسترس نیست.");
    return false;
  }
}

function clearAllData() {
  if (!window.confirm("تمام ثبت‌های غذا، فعالیت‌ها، مشخصات، هدف‌ها، فهرست‌های شخصی، گفتگوها و کلیدهای دستیار در این مرورگر حذف شوند؟ این کار واگرد ندارد.")) return;
  try {
    localStorage.removeItem(ASSISTANT_CHATS_STORAGE);
    localStorage.removeItem(ASSISTANT_KEY_STORAGE);
    // Clear assistant settings from older versions as well.
    localStorage.removeItem("karafsak-openai-key");
    localStorage.removeItem("karafsak-ai-provider");
    localStorage.removeItem(STORAGE_KEY);
  } catch (_) {
    showToast("پاک‌کردن اطلاعات در این مرورگر ممکن نشد.");
    return;
  }
  Object.assign(state, freshState());
  document.dispatchEvent(new Event("diary-reset"));
  selectedDate = localDateKey(new Date());
  activeProgressMetric = "calories";
  activeCategory = null;
  activeTab = "all";
  renderDashboard();
  showToast("همه اطلاعات برنامه پاک شد.");
}

function entriesForSelectedDate() {
  return Array.isArray(state.entries[selectedDate]) ? state.entries[selectedDate] : [];
}

function exercisesForSelectedDate() {
  return Array.isArray(state.exerciseLogs[selectedDate]) ? state.exerciseLogs[selectedDate] : [];
}

function exerciseCaloriesForDate(date) {
  const exercises = state.exerciseLogs[date];
  return Array.isArray(exercises) ? exercises.reduce((sum, item) => sum + Math.max(0, Number(item.calories) || 0), 0) : 0;
}

function exerciseSubtitle(details) {
  if (!details) return "";
  const variant = exerciseActivities.get(details.activityId)?.variants.find(item => item.code === details.variantCode);
  if (!variant) return "";
  return `<span class="entry-amount">${formatNumber(details.minutes)} دقیقه${variant.label ? " · " + variant.label : ""}</span>`;
}

function swipeDeleteButton(item, action) {
  return `<button type="button" class="swipe-delete" data-action="${action}" data-id="${escapeHtml(item.id)}"
    aria-label="حذف ${escapeHtml(item.name ?? item.title)}" inert>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3"/></svg>
    حذف
  </button>`;
}

function renderExerciseSection() {
  const exercises = exercisesForSelectedDate();
  document.getElementById("exerciseTotal").textContent = formatNumber(exerciseCaloriesForDate(selectedDate));
  document.getElementById("exerciseEntries").innerHTML = exercises.map(item => `
    <div class="exercise-entry-shell">
      ${swipeDeleteButton(item, "remove-exercise")}
      <button class="exercise-entry" type="button" data-action="edit-exercise" data-id="${escapeHtml(item.id)}" title="ویرایش فعالیت">
        <span class="visually-hidden">ویرایش فعالیت</span>
        <span class="exercise-entry-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M2 12h5l4-9 4 18 3-9h4"/></svg></span>
        <span class="entry-copy"><strong class="exercise-entry-title">${escapeHtml(item.title)}</strong>${exerciseSubtitle(item.details)}</span>
        <span class="exercise-entry-calories">${formatNumber(item.calories)} کیلوکالری</span>
      </button>
    </div>`).join("");
}

function totalsForEntries(entries) {
  return entries.reduce((totals, entry) => {
    totals.calories += Number(entry.calories) || 0;
    totals.protein += Number(entry.protein) || 0;
    totals.carbs += Number(entry.carbs) || 0;
    totals.fat += Number(entry.fat) || 0;
    return totals;
  }, { calories: 0, protein: 0, carbs: 0, fat: 0 });
}

function baseMetricGoals() {
  return {
    calories: Number(state.goal) || DEFAULT_GOAL,
    protein: Number(state.proteinGoal) || DEFAULT_PROTEIN_GOAL,
    carbs: Number(state.carbsGoal) || DEFAULT_CARBS_GOAL,
    fat: Number(state.fatGoal) || DEFAULT_FAT_GOAL,
  };
}

function metricGoalsForDate(date) {
  const goals = baseMetricGoals();
  if (!state.diet || state.goalExcludesExercise) goals.calories += exerciseCaloriesForDate(date);
  return goals;
}

function renderDashboard() {
  dismissEntrySwipe();
  const date = dateFromKey(selectedDate);
  const today = localDateKey(new Date());
  const day = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { weekday: "long" }).format(date);
  const dateLabel = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric", month: "long", year: "numeric" }).format(date);
  document.getElementById("selectedDate").textContent = selectedDate === today ? "امروز" : day;
  document.getElementById("dateCaption").textContent = selectedDate === today ? `${day}، ${dateLabel}` : dateLabel;
  document.getElementById("goToday").hidden = selectedDate === today;

  const totals = totalsForEntries(entriesForSelectedDate());
  const metricNames = { calories: "کالری", protein: "پروتئین", carbs: "کربوهیدرات", fat: "چربی" };
  const metricGoals = metricGoalsForDate(selectedDate);
  const showingCalories = activeProgressMetric === "calories";
  const metricName = metricNames[activeProgressMetric] || metricNames.calories;
  const goal = metricGoals[activeProgressMetric] || metricGoals.calories;
  const consumed = Number(totals[activeProgressMetric]) || 0;
  const remaining = Math.max(0, goal - consumed);
  const ratio = Math.min(1, consumed / goal);
  const ring = document.getElementById("ringValue");
  const ringContainer = document.getElementById("progressRing");
  ringContainer.dataset.metric = activeProgressMetric;
  const unit = showingCalories ? "کیلوکالری" : "گرم";
  ringContainer.setAttribute("aria-label", `${metricName}، ${formatNumber(remaining)} ${unit} باقی‌مانده از ${formatNumber(goal)}`);
  ring.style.strokeDashoffset = String(100 * (1 - ratio));
  ringContainer.style.setProperty("--angle", `${ratio}turn`);
  const ringMetric = document.getElementById("ringMetric");
  ringMetric.hidden = showingCalories;
  ringMetric.textContent = metricName;
  document.getElementById("summaryKicker").textContent = showingCalories ? "کالری باقی‌مانده" : "گرم باقی‌مانده";
  const remainingValue = document.getElementById("remainingCalories");
  remainingValue.textContent = formatNumber(remaining);
  remainingValue.classList.toggle("long-number", remainingValue.textContent.length > 5);
  document.getElementById("consumedCalories").textContent = formatNumber(consumed);
  document.getElementById("goalLabel").textContent = showingCalories && metricGoals.calories > state.goal ? "هدف با ورزش" : "هدف روزانه";
  document.getElementById("goalCalories").textContent = formatNumber(goal);
  document.querySelectorAll(".macro-button").forEach(button => {
    const metric = button.dataset.metric;
    const selected = metric === activeProgressMetric;
    button.setAttribute("aria-pressed", String(selected));
    button.title = selected ? "بازگشت به کالری" : `نمایش پیشرفت ${metricNames[metric]}`;
    button.querySelector(".macro-value b").textContent = formatNumber(totals[metric]);
    button.querySelector(".macro-goal").textContent = formatNumber(metricGoals[metric]);
    button.style.setProperty("--progress", Math.min(100, 100 * totals[metric] / metricGoals[metric]) + "%");
  });

  const mealEntries = entriesForSelectedDate();
  document.getElementById("mealList").innerHTML = meals.map(meal => {
    const items = mealEntries.filter(entry => entry.mealId === meal.id);
    const mealMetric = MEAL_MACROS[activeMealMetrics[meal.id]] ? activeMealMetrics[meal.id] : "calories";
    const mealMacro = MEAL_MACROS[mealMetric];
    const mealMacroTotal = items.reduce((sum, item) => sum + (Number(item[mealMetric]) || 0), 0);
    const mealCalorieTarget = metricGoals.calories * meal.calorieShare;
    const minCalories = Math.round(mealCalorieTarget * (1 - MEAL_CALORIE_TOLERANCE));
    const maxCalories = Math.round(mealCalorieTarget * (1 + MEAL_CALORIE_TOLERANCE));
    const suggestion = minCalories === maxCalories
      ? formatNumber(minCalories)
      : `${formatNumber(minCalories)} تا ${formatNumber(maxCalories)}`;
    const rows = items.map(item => `
      <div class="food-entry-shell">
        ${swipeDeleteButton(item, "remove-entry")}
        <button class="food-entry" type="button" data-action="edit-entry" data-id="${escapeHtml(item.id)}" title="ویرایش غذا">
          <span class="visually-hidden">ویرایش غذا</span>
          <span class="entry-copy"><span class="entry-name">${escapeHtml(cleanFoodName(item.name))}</span><span class="entry-amount">${item.estimatedNutrition ? `ثبت سریع تخمینی · ${formatNumber(item.grams)} گرم` : item.quickCalories ? "ثبت سریع" : `${formatNumber(item.amount)} ${escapeHtml(item.unit)}`}</span></span>
          <strong class="entry-kcal">${formatNumber(item.calories)} کالری</strong>
        </button>
      </div>`).join("");
    return `
      <article class="meal-card">
        <div class="meal-head">
          <div class="meal-icon ${meal.id}" aria-hidden="true"></div>
          <div class="meal-title"><h3>${meal.title}</h3><p>پیشنهاد <bdi>${suggestion}</bdi> کالری</p></div>
          <button class="meal-nutrition" type="button" data-action="cycle-meal-macro" title="تغییر شاخص وعده" data-meal="${meal.id}" data-metric="${mealMetric}" aria-label="${formatNumber(mealMacroTotal)} ${mealMacro.unit}، ${meal.title}، تغییر شاخص وعده">
            <strong>${formatNumber(mealMacroTotal)}</strong><span>${mealMacro.unit}</span>
          </button>
          <button class="meal-add" type="button" data-action="add-food" data-meal="${meal.id}" aria-label="افزودن ${meal.title}" title="افزودن ${meal.title}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
          </button>
        </div>
        ${items.length ? `<div class="food-entries">${rows}</div>` : ""}
      </article>`;
  }).join("");
  renderExerciseSection();
  if (activeAppPage === "reports") renderCalorieReport();
}

async function initializeCatalog() {
  try {
    const response = await fetch("./food-catalog.json?v=2026-1213-12", { cache: "no-store" });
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
        if (best === 0) return best;
      }
    }
  }
  return best;
}

function foodSearchName(food) {
  let name = foodSearchNames.get(food);
  if (!name || name.original !== food.name) {
    const normalized = normalizeFoodSearch(food.name);
    name = { original: food.name, normalized, compact: normalized.replaceAll(" ", ""), words: normalized.split(" ") };
    foodSearchNames.set(food, name);
  }
  return name;
}

function searchFoods(foods, query, compareFoods, prioritizeExact) {
  const compactQuery = query.replaceAll(" ", "");
  const limit = compactQuery.length < 3 ? 0 : compactQuery.length < 7 ? 1 : 2;
  const direct = [];
  const nearby = [];
  for (const food of foods) {
    const searchName = foodSearchName(food);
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
      : `<button class="food-add" type="button" data-action="choose-food" data-id="${escapeHtml(food.id)}" aria-label="افزودن ${escapeHtml(food.name)}">+</button>`;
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
      <label class="search-wrap"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></svg><input id="foodSearch" aria-label="جست‌وجوی غذا" class="search-input" type="search" placeholder="غذای مورد نظر خود را جست‌وجو کنید" autocomplete="off" value="${escapeHtml(restore?.query || "")}" /></label>
      <div class="food-tabs" role="tablist" aria-label="فهرست غذا">
        <button class="food-tab ${activeTab === "all" ? "active" : ""}" type="button" role="tab" aria-selected="${activeTab === "all"}" aria-controls="catalogContent" data-action="switch-tab" data-tab="all">همه</button>
        <button class="food-tab ${activeTab === "favorites" ? "active" : ""}" type="button" role="tab" aria-selected="${activeTab === "favorites"}" aria-controls="catalogContent" data-action="switch-tab" data-tab="favorites">پرتکرار</button>
        <button class="food-tab ${activeTab === "custom" ? "active" : ""}" type="button" role="tab" aria-selected="${activeTab === "custom"}" aria-controls="catalogContent" data-action="switch-tab" data-tab="custom">شخصی</button>
      </div>
      <div id="catalogContent" class="catalog-content" role="tabpanel" aria-label="فهرست غذا"></div>
    </div>`;
  dialog.querySelectorAll(".food-tab").forEach(tab => { tab.tabIndex = tab.dataset.tab === activeTab ? 0 : -1; });
  renderCatalogContent();
  showAppDialog();
  if (restore) requestAnimationFrame(() => {
    const content = dialog.querySelector("#catalogContent");
    if (content) content.scrollTop = Math.max(0, Number(restore.scrollTop) || 0);
  });
}

function openQuickCalorie(chooseMeal = false) {
  pickerReturnState = chooseMeal ? null : capturePickerReturnState();
  dialog.classList.remove("picker-dialog");
  editingEntryId = null;
  editingEntryDate = null;
  const meal = meals.find(item => item.id === activeMeal) || meals[0];
  dialog.innerHTML = `
    <div class="sheet-content">
      <div class="sheet-header">
        <div class="sheet-title"><span class="sheet-basket"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18"/></svg></span><div><h2>ثبت سریع کالری</h2><p>${chooseMeal ? document.getElementById("dateCaption").textContent : `برای ${meal.title}`}</p></div></div>
        <div class="sheet-actions">
          ${chooseMeal ? "" : `<button class="close-button" type="button" data-action="back-to-picker" aria-label="بازگشت"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>`}
          <button class="close-button" type="button" data-action="close-dialog" aria-label="بستن">×</button>
        </div>
      </div>
      <form id="quickCalorieForm" class="quick-calorie-form">
        ${chooseMeal ? `<label class="custom-field">وعدهٔ غذایی
          <select class="smart-select" name="meal" required>
            <option value="">انتخاب وعده</option>
            ${meals.map(item => `<option value="${item.id}">${item.title}</option>`).join("")}
          </select>
        </label>` : ""}
        <label class="custom-field">مقدار کالری<input name="calories" type="text" data-numeric-input required inputmode="numeric" placeholder="مثلا ۲۵۰" /></label>
        <label class="custom-field">پروتئین، اختیاری (گرم)<input name="protein" type="text" data-numeric-input inputmode="decimal" placeholder="مثلا ۱۰" /></label>
        <label class="custom-field">یادداشت، اختیاری<input name="note" type="text" maxlength="60" placeholder="مثلا یک تکه شیرینی" /></label>
        <div class="quick-calorie-hint">این مقدار مستقیم به جمع کالری روز اضافه می‌شود.</div>
        <button class="primary-button" type="submit">${chooseMeal ? "ثبت کالری" : `ثبت در ${meal.title}`}</button>
      </form>
    </div>`;
  showAppDialog();
  dialog.querySelector(chooseMeal ? 'select[name="meal"]' : 'input[name="calories"]')?.focus();
}

function removeEntryButton(item, isExercise = false) {
  if (!item) return "";
  return `<button class="remove-entry" type="button" data-action="${isExercise ? "remove-exercise" : "remove-entry"}" data-id="${escapeHtml(item.id)}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3"/></svg>
    ${isExercise ? "حذف فعالیت" : "حذف از وعده"}
  </button>`;
}

function exerciseDateLabel() {
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric", month: "long" }).format(dateFromKey(selectedDate));
}

function searchExerciseCatalog(activities, query) {
  const words = normalizeFoodSearch(query).split(" ").filter(Boolean);
  if (!words.length) return [];
  const compact = text => normalizeFoodSearch(text).replaceAll(" ", "");
  const results = [];
  for (const activity of activities) {
    const title = compact(activity.title);
    const aliases = compact(activity.aliases);
    const rest = words.filter(word => !title.includes(word) && !aliases.includes(word));
    const match = rest.length
      ? activity.variants.find(option => rest.every(word => compact(option.label).includes(word)))
      : null;
    if (rest.length && !match) continue;
    const rank = title === words.join("") ? 0 : title.startsWith(words[0]) ? 1 : 2;
    results.push({ ...activity, match, rank });
  }
  return results.sort((first, second) => first.rank - second.rank);
}

function openExercisePicker(existing = null, draft = {}) {
  const activities = [...exerciseActivities.values()];
  const popular = ["17190", "12150", "02054", "01016", "18310", "15610", "02175", "05030"];
  dialog.classList.add("picker-dialog");
  dialog.innerHTML = `
    <div class="sheet-content picker-sheet">
      <div class="sheet-header">
        <div class="sheet-title"><div><h2 tabindex="-1">انتخاب فعالیت</h2><p>${exerciseDateLabel()} · ${formatNumber(activities.length)} فعالیت</p></div></div>
        <div class="sheet-actions">
          <button type="button" class="quick-calorie-button" id="manualExercise">ثبت دستی</button>
          <button class="close-button" type="button" data-action="close-dialog" aria-label="بستن">×</button>
        </div>
      </div>
      <label class="search-wrap"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></svg>
        <input id="exerciseSearch" class="search-input" type="search" aria-label="جست‌وجوی فعالیت" placeholder="جست‌وجو، مثلاً شنا، دویدن یا جارو زدن" autocomplete="off">
      </label>
      <select id="exerciseCategory" class="smart-select" aria-label="دسته فعالیت">
        <option value="">همه دسته‌ها</option>
        ${Object.keys(EXERCISE_CATALOG).map(name => `<option>${name}</option>`).join("")}
      </select>
      <div class="catalog-content" id="exerciseList" aria-label="فهرست فعالیت‌ها"></div>
    </div>`;
  const search = dialog.querySelector("#exerciseSearch");
  const category = dialog.querySelector("#exerciseCategory");
  const list = dialog.querySelector("#exerciseList");
  function render() {
    const query = normalizeFoodSearch(search.value);
    const sections = new Map();
    const filtered = category.value ? activities.filter(activity => activity.category === category.value) : activities;
    if (query) {
      const results = searchExerciseCatalog(filtered, query);
      if (results.length) sections.set(`نتایج جست‌وجو (${formatNumber(results.length)})`, results);
    } else {
      if (!category.value) sections.set("فعالیت‌های رایج", popular.map(id => exerciseActivities.get(id)));
      for (const activity of filtered) {
        if (!sections.has(activity.category)) sections.set(activity.category, []);
        sections.get(activity.category).push(activity);
      }
    }
    list.innerHTML = [...sections].map(([heading, items]) => `
      <h3 class="nearby-food-heading">${heading}</h3>
      ${items.map(({ id, title, variants, match }) => `
        <button type="button" class="category-row" data-activity="${id}" data-variant="${match?.code || id}">
          <span class="category-name">${title}${match ? `<small>${match.label}</small>` : ""}</span>
          <span class="category-meta">${variants.length > 1 ? formatNumber(variants.length) + " حالت" : ""}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>
        </button>`).join("")}`).join("") ||
      '<p class="empty-catalog">فعالیتی پیدا نشد. دسته یا عبارت را تغییر دهید یا از «ثبت دستی» استفاده کنید.</p>';
    list.scrollTop = 0;
  }
  search.value = draft.query || "";
  category.value = draft.category || "";
  search.addEventListener("input", render);
  category.addEventListener("change", render);
  list.addEventListener("click", event => {
    const row = event.target.closest("[data-activity]");
    if (!row) return;
    openExerciseForm(existing, {
      ...(draft.activityId ? draft : {}), activityId: row.dataset.activity, variantCode: row.dataset.variant,
      query: search.value, category: category.value, scroll: list.scrollTop,
    });
  });
  dialog.querySelector("#manualExercise").onclick = () => openExerciseForm(existing, {
    title: search.value.trim() || draft.title, calories: draft.calories ?? existing?.calories,
  });
  render();
  showAppDialog();
  dialog.querySelector("h2").focus();
  list.scrollTop = draft.scroll || 0;
}

function openExerciseForm(existing = null, draft = null) {
  const values = draft || restoreExerciseDetails(existing?.details) || {};
  const activity = exerciseActivities.get(values.activityId);
  const profile = Object.hasOwn(values, "profile") ? values.profile : exerciseProfile(state.profile);
  const weight = values.weight ?? state.profile?.weight ?? "";
  const title = activity?.title || values.title || existing?.title || "";
  const editing = Boolean(existing);
  const profileText = profile
    ? `${profile.sex === "male" ? "مرد" : "زن"}، ${formatNumber(profile.age)} سال، ${formatNumber(profile.height)} سانتی‌متر`
    : "با وزن به‌تنهایی هم می‌توانید تخمین بزنید.";
  showSheetStep(editing ? "ویرایش فعالیت" : "ثبت فعالیت", exerciseDateLabel(), `
    <form id="exerciseForm" class="custom-form exercise-form">
      <div class="exercise-choice">
        <h3>${activity ? escapeHtml(title) : "ثبت دستی"}</h3>
        <button type="button" id="changeExercise" class="goal-profile-link">${activity ? "تغییر فعالیت" : "انتخاب از فهرست"}</button>
      </div>
      ${activity ? `
        ${activity.variants.length > 1 ? `<label class="custom-field">نوع یا شدت فعالیت
          <select class="smart-select" name="variantCode">
            ${activity.variants.map(({code, label}) => `<option value="${code}" ${code === values.variantCode ? "selected" : ""}>${label}</option>`).join("")}
          </select>
        </label>` : ""}
        <div class="smart-fields-grid">
          <label class="custom-field">مدت (دقیقه)
            <input name="minutes" type="text" inputmode="numeric" data-numeric-input required value="${escapeHtml(values.minutes ?? 30)}">
          </label>
          <label class="custom-field">وزن (کیلوگرم)
            <input name="weight" type="text" inputmode="decimal" data-numeric-input required placeholder="وزن شما" value="${escapeHtml(weight)}">
          </label>
        </div>
        <div class="exercise-person">
          <span class="smart-goal-note">${profileText}</span>
          <button class="goal-profile-link" type="button" id="exerciseProfile">${state.profile ? "مشخصات من" : "تکمیل مشخصات"}</button>
        </div>
        <div class="exercise-estimate" aria-live="polite">
          <div class="exercise-choice"><span>کالری فعال تخمینی</span><strong id="exerciseEstimate"></strong></div>
          <p id="estimateNote"></p>
          <button class="goal-profile-link" id="useEstimate" type="button" hidden>استفاده از تخمین</button>
        </div>` : `
        <label class="custom-field">عنوان فعالیت
          <input name="title" type="text" maxlength="80" autocomplete="off" placeholder="مثلاً پیاده‌روی" required value="${escapeHtml(title.slice(0, 80))}">
        </label>`}
      <div class="custom-field">
        <label for="exerciseCalories">کالری برای ثبت (کیلوکالری)</label>
        <div class="exercise-calorie-controls">
          <button class="stepper-button" type="button" data-delta="1" aria-label="افزایش ۵۰ کالری">+</button>
          <input id="exerciseCalories" class="portion-input" name="calories" type="text" data-numeric-input inputmode="numeric" required>
          <button class="stepper-button" type="button" data-delta="-1" aria-label="کاهش ۵۰ کالری">−</button>
        </div>
      </div>
      <div class="custom-form-actions"><button class="secondary-button" type="button" data-action="close-dialog">انصراف</button><button class="primary-button" type="submit">${editing ? "ذخیره تغییرات" : "ثبت فعالیت"}</button></div>
      ${removeEntryButton(existing, true)}
    </form>`);
  const form = dialog.querySelector("#exerciseForm");
  const fields = form.elements;
  const calories = fields.calories;
  const number = input => {
    const text = normalizeDigits(input.value, true).trim();
    return /^\d+(?:\.\d+)?$/.test(text) ? Number(text) : NaN;
  };
  const getDraft = () => ({
    query: values.query, category: values.category, scroll: values.scroll,
    activityId: activity.id, variantCode: fields.variantCode?.value || activity.id,
    profile, minutes: fields.minutes.value, weight: fields.weight.value,
  });
  const details = () => exerciseEstimate(activity.id, fields.variantCode?.value || activity.id,
    number(fields.minutes), number(fields.weight), profile);

  function preview(recalculate) {
    if (!activity) return;
    const result = details();
    const estimate = result?.estimate;
    if (recalculate) calories.value = estimate || "";
    form.querySelector("#exerciseEstimate").textContent = result ? `${formatNumber(estimate)} کیلوکالری` : "—";
    const note = form.querySelector("#estimateNote");
    if (!result) {
      note.textContent = !(number(fields.weight) >= 30 && number(fields.weight) <= 300)
        ? "وزن را بین ۳۰ تا ۳۰۰ کیلوگرم وارد کنید."
        : "مدت را به دقیقهٔ کامل، بین ۱ تا ۱۴۴۰ وارد کنید.";
    } else {
      const seniorMet = activity.variants.find(item => item.code === result.variantCode).seniorMet;
      note.textContent = (estimate
        ? "مصرف انرژی در حالت استراحت کسر شده است."
        : "تخمین کمتر از یک کیلوکالری است. مدت یا کالری ثبت را بررسی کنید.") +
        (profile?.age >= 60 && !seniorMet ? " برای این فعالیت از مقدار عمومی ۱۹ تا ۵۹ سال استفاده شده است." : "");
    }
    form.querySelector("#useEstimate").hidden = !estimate || number(calories) === estimate;
  }

  form.querySelector("#changeExercise").onclick = () => openExercisePicker(existing, activity ? getDraft() : {
    title: fields.title.value, calories: calories.value,
  });
  if (activity) {
    form.querySelector("#exerciseProfile").onclick = () => {
      const current = getDraft();
      openProfile(false, updated => openExerciseForm(existing, updated
        ? { ...current, profile: exerciseProfile(updated), weight: updated.weight }
        : { ...current, calories: calories.value }), current.weight);
    };
    form.querySelector("#useEstimate").onclick = () => preview(true);
    form.addEventListener("input", event => preview(event.target !== calories));
    fields.variantCode?.addEventListener("change", () => preview(true));
  }
  for (const button of form.querySelectorAll("[data-delta]")) {
    button.onclick = () => {
      calories.value = Math.max(0, Math.min(99999, asNumber(calories.value) + Number(button.dataset.delta) * 50)) || "";
      preview(false);
    };
  }
  calories.value = draft ? (draft.calories ?? "") : (existing?.calories ?? "");
  preview(draft != null && !Object.hasOwn(draft, "calories"));
  form.onsubmit = event => {
    event.preventDefault();
    const name = activity?.title ?? fields.title.value.trim();
    const amount = Math.round(number(calories));
    const calculation = activity ? details() : null;
    if (activity && !calculation) return showToast(form.querySelector("#estimateNote").textContent);
    if (!name || !(amount > 0 && amount <= 99999)) return showToast("عنوان و کالری بین ۱ تا ۹۹٬۹۹۹ را وارد کنید.");
    const now = new Date().toISOString();
    const entry = {
      ...(existing ? { ...existing, updatedAt: now } : {
        id: `exercise-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, createdAt: now,
      }),
      title: name.slice(0, 80), calories: amount, details: calculation,
    };
    const previous = exercisesForSelectedDate();
    state.exerciseLogs[selectedDate] = existing
      ? previous.map(item => item === existing ? entry : item)
      : [...previous, entry];
    if (!persist()) {
      state.exerciseLogs[selectedDate] = previous;
      return;
    }
    dialog.close();
    renderDashboard();
    showToast(editing ? "فعالیت ویرایش شد." : "فعالیت ثبت شد.");
  };
}

function openGoalSettings() {
  showSheetStep("تنظیم هدف", "هدف کالری و درشت‌مغذی‌های روزانه", `
    <div class="goal-profile-note">
      <p class="smart-goal-note" id="goalProfileDescription">${state.profile
        ? "پیشنهاد خودکار کالری بر اساس مشخصات بدنی و سطح فعالیت شماست. اگر وزن یا فعالیتتان تغییر کرده، مشخصاتتان را به‌روز کنید."
        : "برای دریافت پیشنهاد خودکار کالری، مشخصات بدنی و سطح فعالیتتان را وارد کنید."}</p>
      <button class="goal-profile-link" type="button" data-action="open-profile" data-return-to-goals aria-describedby="goalProfileDescription">${state.profile ? "ویرایش مشخصات" : "تکمیل مشخصات"}</button>
    </div>
    <div class="food-tabs goal-tabs" role="tablist" aria-label="روش تنظیم هدف">
      <button id="automaticGoalTab" class="food-tab active" type="button" role="tab" aria-selected="true" aria-controls="automaticGoalPanel" data-action="switch-goal-tab">تنظیم خودکار</button>
      <button id="manualGoalTab" class="food-tab" type="button" role="tab" aria-selected="false" aria-controls="manualGoalPanel" data-action="switch-goal-tab" tabindex="-1">تنظیم دستی</button>
    </div>
    <section id="automaticGoalPanel" role="tabpanel" aria-labelledby="automaticGoalTab">
      ${state.profile ? automaticGoalForm() : ""}
    </section>
    <section id="manualGoalPanel" role="tabpanel" aria-labelledby="manualGoalTab" hidden>
      <form id="dailyGoalForm" class="custom-form">
        <label class="custom-field">هدف روزانه (کیلوکالری)<input name="goal" type="text" data-numeric-input required inputmode="numeric" value="${escapeHtml(state.goal)}" /></label>
        <div class="custom-macros">
          <label class="custom-field">پروتئین (گرم)<input name="proteinGoal" type="text" data-numeric-input required inputmode="decimal" value="${escapeHtml(state.proteinGoal)}" /></label>
          <label class="custom-field">کربوهیدرات (گرم)<input name="carbsGoal" type="text" data-numeric-input required inputmode="decimal" value="${escapeHtml(state.carbsGoal)}" /></label>
          <label class="custom-field">چربی (گرم)<input name="fatGoal" type="text" data-numeric-input required inputmode="decimal" value="${escapeHtml(state.fatGoal)}" /></label>
        </div>
        <p class="smart-goal-note">با تغییر کالری، مقدار پیشنهادی ماکروها محاسبه می‌شود. می‌توانید مقدار هرکدام را تغییر دهید.</p>
        <div class="custom-form-actions"><button class="secondary-button" type="button" data-action="close-dialog">انصراف</button><button class="primary-button" type="submit">ذخیره هدف</button></div>
      </form>
    </section>`);
}

function parseManualCalorieGoal(value) {
  const calories = asNumber(value);
  return calories > 0 ? Math.max(1, Math.min(99999, Math.round(calories))) : 0;
}

function roundMacroGoal(grams) {
  return Math.round(Math.min(9999, Math.max(1, grams)) * 10) / 10;
}

function suggestedMacroGoals(calories) {
  return {
    proteinGoal: roundMacroGoal(calories * 0.20 / 4),
    carbsGoal: roundMacroGoal(calories * 0.50 / 4),
    fatGoal: roundMacroGoal(calories * 0.30 / 9),
  };
}

function saveDailyGoals(nextGoals) {
  const previous = Object.fromEntries(Object.keys(nextGoals).map(key => [key, state[key]]));
  Object.assign(state, nextGoals);
  if (!persist()) {
    Object.assign(state, previous);
    return;
  }
  dialog.close();
  renderDashboard();
  showToast("هدف‌های روزانه ذخیره شدند.");
}

function readProfile(values) {
  const numeric = name => {
    const value = normalizeDigits(String(values.get(name) ?? ""), true).trim();
    return /^\d+(?:\.\d+)?$/.test(value) ? Number(value) : NaN;
  };
  const age = numeric("age");
  const height = numeric("height");
  const weight = numeric("weight");
  const sex = values.get("sex");
  const activity = values.get("activity");
  const bodyFat = String(values.get("bodyFat") ?? "").trim() === "" ? null : numeric("bodyFat");


  if (!Number.isInteger(age) || age < 19 || age > 100) return { error: "سن را بین ۱۹ تا ۱۰۰ سال وارد کنید." };
  if (sex !== "female" && sex !== "male") return { error: "جنسیت را برای محاسبه انتخاب کنید." };
  if (!(height >= 100 && height <= 250)) return { error: "قد را بین ۱۰۰ تا ۲۵۰ سانتی‌متر وارد کنید." };
  if (!(weight >= 30 && weight <= 300)) return { error: "وزن را بین ۳۰ تا ۳۰۰ کیلوگرم وارد کنید." };
  if (!Object.hasOwn(PROFILE_ACTIVITY, activity)) return { error: "سطح فعالیت را انتخاب کنید." };
  if (bodyFat !== null && !(bodyFat >= 3 && bodyFat <= 75)) return { error: "درصد چربی بدن را بین ۳ تا ۷۵ وارد کنید یا خالی بگذارید." };
  return { age, height, weight, sex, activity, bodyFat };
}

function estimateMaintenance({ age, height, weight, sex, activity, bodyFat }) {
  const restingCalories = bodyFat === null
    ? 10 * weight + 6.25 * height - 5 * age + (sex === "male" ? 5 : -161)
    : 500 + 22 * weight * (1 - bodyFat / 100);
  return restingCalories * PROFILE_ACTIVITY[activity]?.[1];
}

function calorieSuggestions(profile) {
  const maintenance = estimateMaintenance(profile);
  return DIET_OPTIONS.map(([id, label, factor, deficit = 0]) => ({
    id, label, deficit, calories: Math.round(maintenance * factor / 10) * 10 - deficit,
  }));
}

function showSheetStep(title, description, content, headerControls = "") {
  dialog.classList.remove("picker-dialog");
  dialog.innerHTML = `
    <div class="sheet-content">
      <div class="sheet-header">
        <div class="sheet-title"><div><h2 id="sheetTitle" tabindex="-1">${title}</h2><p>${description}</p></div></div>
        ${headerControls}
        <button class="close-button" type="button" data-action="close-dialog" aria-label="بستن">×</button>
      </div>
      ${content}
    </div>`;
  showAppDialog();
  dialog.querySelector("h2").focus();
}

function openProfile(returnToGoals = false, returnToExercise = null, initialWeight = "") {
  const profile = state.profile ?? { weight: initialWeight };
  const field = (name, label, inputmode, required = true) => `
    <label class="custom-field">${label}
      <input name="${name}" type="text" data-numeric-input inputmode="${inputmode}" ${required ? "required" : ""} value="${escapeHtml(profile[name])}" />
    </label>`;
  const select = (name, label, options) => `
    <label class="custom-field">${label}
      <select name="${name}" class="smart-select" required>
        <option value="">انتخاب کنید</option>
        ${options.map(([id, text]) => `<option value="${id}" ${profile[name] === id ? "selected" : ""}>${text}</option>`).join("")}
      </select>
    </label>`;

  showSheetStep("مشخصات من", "برای برآورد کالری روزانه و فعالیت‌ها", `
    <form id="profileForm" class="custom-form">
      <div class="smart-fields-grid">
        ${field("age", "سن (سال)", "numeric")}
        ${select("sex", "جنسیت برای محاسبه", [["female", "زن"], ["male", "مرد"]])}
        ${field("weight", "وزن (کیلوگرم)", "decimal")}
        ${field("height", "قد (سانتی‌متر)", "decimal")}
      </div>
      ${select("activity", "سطح فعالیت روزانه", Object.entries(PROFILE_ACTIVITY).map(([id, [label]]) => [id, label]))}
      ${field("bodyFat", "درصد چربی بدن (اختیاری)", "decimal", false)}
      <p class="smart-goal-note">اگر درصد چربی بدنتان را نمی‌دانید، این فیلد را خالی بگذارید.</p>
      <div class="custom-form-actions">
        ${returnToExercise ? '<button class="secondary-button" type="button" id="backToExercise">بازگشت به فعالیت</button>'
          : '<button class="secondary-button" type="button" data-action="open-goal-settings">تنظیم هدف</button>'}
        <button class="primary-button" type="submit">ذخیره</button>
      </div>
    </form>`);
  if (returnToExercise) dialog.querySelector("#backToExercise").onclick = () => returnToExercise(null);
  dialog.querySelector("#profileForm").onsubmit = event => {
    event.preventDefault();
    const updated = readProfile(new FormData(event.target));
    if (updated.error) return showToast(updated.error);
    const previousProfile = state.profile;
    state.profile = updated;
    if (!persist()) {
      state.profile = previousProfile;
      return;
    }
    if (returnToGoals) openGoalSettings();
    if (returnToExercise) return returnToExercise(updated);
    showToast("مشخصات ذخیره شد.");
  };
}

function automaticGoalForm() {
  const profile = state.profile;
  const formula = profile.bodyFat === null ? "میفلین–سن ژئور" : "کانینگهام (بر اساس تودهٔ بدون چربی)";
  return `
    <form id="calorieSuggestionForm" class="custom-form">
      <p class="smart-goal-note">پیشنهادها شامل برآورد کالری ورزش‌اند.</p>
      ${calorieSuggestions(profile).map(({ id, label, calories, deficit }) => `
        <label class="calorie-option">
          <input type="radio" name="diet" value="${id}" required ${calories < 1000 ? "disabled" : ""} ${state.diet === id ? "checked" : ""} />
          <span>${label}${deficit ? ` · کسری ${formatNumber(deficit)} کالری` : ""}</span>
          <strong>${calories < 1000 ? "—" : formatNumber(calories)} <small>کیلوکالری</small></strong>
          ${deficit ? `<small class="calorie-option-detail">${calories < 1000
            ? "هدف روزانه با این کسری زیر ۱٬۰۰۰ کالری می‌شود."
            : `کاهش تقریبی در ۳۰ روز: ${formatNumber(Math.round(deficit * 30 / CALORIES_PER_KG * 10) / 10)} کیلوگرم`}</small>` : ""}
        </label>`).join("")}
      <p class="smart-goal-note">روش برآورد: ${formula}. کاهش وزن واقعی ممکن است با برآورد فرق کند.</p>
      <button class="primary-button" type="submit">انتخاب هدف کالری</button>
    </form>`;
}

function lastFoodPortion(foodId, endDate) {
  const date = dateFromKey(endDate);
  for (let offset = 0; offset < 7; offset += 1) {
    const entries = state.entries[localDateKey(date)];
    if (Array.isArray(entries)) {
      const match = entries.findLast(entry =>
        String(entry?.foodId) === String(foodId) && asNumber(entry.amount) > 0
      );
      if (match) return match;
    }
    date.setDate(date.getDate() - 1);
  }
  return null;
}

function openPortion(food, existingEntry = null, existingEntryDate = selectedDate) {
  pickerReturnState = capturePickerReturnState();
  dialog.classList.remove("picker-dialog");
  selectedFood = food;
  editingEntryId = existingEntry ? String(existingEntry.id) : null;
  editingEntryDate = existingEntry ? existingEntryDate : null;
  const meal = meals.find(item => item.id === (existingEntry?.mealId || activeMeal)) || meals[0];
  const usesItem = food.unit && food.unit !== "گرم";
  const portion = existingEntry ?? lastFoodPortion(food.id, selectedDate);
  const initialUnit = usesItem && portion?.unit === food.unit ? "unit" : "g";
  let initialAmount = "";
  if (portion) {
    if (portion.unit === "گرم" || initialUnit === "unit") {
      initialAmount = portion.amount;
    } else {
      const loggedGrams = Number(portion.grams);
      const estimatedGrams = loggedGrams > 0
        ? loggedGrams
        : foodCalories(food) > 0 && Number(portion.calories) > 0
          ? Number(portion.calories) / foodCalories(food) * 100
          : asNumber(portion.amount);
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
        ${removeEntryButton(existingEntry)}
      </div>
    </div>`;
  showAppDialog();
  dialog.querySelector(".close-button").focus({ preventScroll: true });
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

function foodEntryData(food, mealId, amount, unitMode) {
  const grams = unitMode === "unit" ? amount * (Number(food.gramsPerUnit) || 1) : amount;
  const factor = grams / 100;
  return {
    foodId: String(food.id),
    name: food.name,
    mealId,
    amount,
    unit: unitMode === "unit" ? food.unit : "گرم",
    grams,
    calories: Math.round(foodCalories(food) * factor),
    protein: Math.round((Number(food.protein) || 0) * factor * 10) / 10,
    carbs: Math.round((Number(food.carbs) || 0) * factor * 10) / 10,
    fat: Math.round((Number(food.fat) || 0) * factor * 10) / 10,
  };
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
  const entryDate = editingEntryId ? (editingEntryDate || selectedDate) : selectedDate;
  if (!Array.isArray(state.entries[entryDate])) state.entries[entryDate] = [];
  const entries = state.entries[entryDate];
  const existingEntry = editingEntryId ? entries.find(item => String(item.id) === editingEntryId) : null;
  if (editingEntryId && !existingEntry) {
    showToast("ثبت غذا پیدا نشد.");
    return;
  }
  const entryData = foodEntryData(selectedFood, existingEntry?.mealId || activeMeal, amount, unitMode);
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
        ${removeEntryButton(entry)}
      </form>
    </div>`;
  showAppDialog();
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
  showAppDialog();
  dialog.querySelector("input[name=name]")?.focus();
}

let dialogPageScroll = null;

function showAppDialog() {
  const heading = dialog.querySelector("h2");
  if (heading) {
    heading.id = "sheetTitle";
    dialog.setAttribute("aria-labelledby", heading.id);
  }
  if (dialog.open) return;
  if (dialogPageScroll === null) {
    dialogPageScroll = window.scrollY;
    document.body.style.setProperty("--dialog-page-offset", `-${dialogPageScroll}px`);
    document.documentElement.classList.add("dialog-scroll-lock");
  }
  dialog.showModal();
}

function closeDialog() {
  dialog.close();
  dialog.classList.remove("picker-dialog");
  selectedFood = null;
  editingEntryId = null;
  editingEntryDate = null;
  pickerReturnState = null;
}

function showAppPage(hash, focus = false) {
  const activeLink = appTabs.find(tab => tab.hash === hash) ?? appTabs[0];
  const pageId = activeLink.hash.slice(1);
  if (activeAppPage === pageId) return;
  if (dialog.open) {
    dialogPageScroll = 0;
    closeDialog();
  }
  for (const tab of appTabs) {
    const active = tab === activeLink;
    document.getElementById(tab.hash.slice(1)).hidden = !active;
    if (active) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  }
  if (activeAppPage) window.scrollTo(0, 0);
  activeAppPage = pageId;
  if (pageId === "reports") renderCalorieReport();
  if (pageId === "settings") updateBackupAge();
  document.dispatchEvent(new Event("app-page-change"));
  if (focus) {
    const page = document.getElementById(pageId);
    document.getElementById(page.getAttribute("aria-labelledby")).focus({ preventScroll: true });
  }
}

function navigateAppPage(hash) {
  if (location.hash !== hash) history.pushState(null, "", hash);
  showAppPage(hash, true);
}

function recentDateKeys(endKey) {
  return Array.from({ length: 30 }, (_, index) => {
    const date = dateFromKey(endKey);
    date.setDate(date.getDate() - 29 + index);
    return localDateKey(date);
  });
}

function reportDifference(value, target) {
  const difference = Math.round((value - target) * 10) / 10;
  if (difference === 0) return "برابر با هدف";
  return `${formatNumber(Math.abs(difference))} ${difference > 0 ? "بالاتر" : "پایین‌تر"} از هدف`;
}

function reportWeightChange(total, count, maintenance) {
  const change = (total - maintenance * count) / CALORIES_PER_KG;
  const magnitude = Math.round(Math.abs(change) * 10) / 10;
  if (magnitude === 0) return "کمتر از ۰٫۱ کیلوگرم";
  return `${formatNumber(magnitude)} کیلوگرم ${change < 0 ? "کاهش" : "افزایش"}`;
}

function reportChart(days, metric, target, unit) {
  const peak = Math.max(target, ...days.map(day => day.totals[metric]));
  const step = metric === "calories" ? 500 : 20;
  const ceiling = Math.ceil(peak * 1.1 / step) * step;
  const columns = days.map(day => {
    const value = day.totals[metric];
    const label = day.entries.length ? `${formatNumber(value)} ${unit}` : "بدون ثبت";
    const excess = value > target ? (value - target) / value * 100 : 0;
    return `
      <button type="button" class="calorie-chart-column${day.entries.length ? "" : " is-unrecorded"}" tabindex="-1" aria-pressed="false"
          aria-label="${day.label}، ${label}" style="--height: ${value / ceiling * 100}%; --excess: ${excess}%">
        ${day.entries.length ? '<span aria-hidden="true"></span>' : ""}
      </button>`;
  });
  const ticks = days.length === 7 ? days : [days[0], days[9], days[19], days.at(-1)];
  return `
    <div class="calorie-chart" dir="ltr">
      <div class="calorie-chart-scale" aria-hidden="true">
        <span>${formatNumber(ceiling)}</span><span>${formatNumber(ceiling / 2)}</span><span>۰</span>
      </div>
      <div class="calorie-chart-bars" role="group" aria-label="مصرف روزانهٔ ${MEAL_MACROS[metric].label}">
        <span class="calorie-target-line" style="bottom: ${target / ceiling * 100}%"></span>
        ${columns.join("")}
      </div>
      <div class="calorie-chart-dates${days.length === 7 ? " weekly" : ""}" aria-hidden="true">
        ${ticks.map(day => `<span dir="rtl">${days.length === 7 ? day.weekday : day.label}</span>`).join("")}
      </div>
    </div>`;
}

function reportMeals(entries, metric) {
  const groups = [
    ["breakfast", "صبحانه"], ["lunch", "ناهار"], ["dinner", "شام"], ["snack", "میان‌وعده"],
  ];
  return groups.map(([id, label]) => {
    const items = entries.filter(entry => entry.mealId?.startsWith(id));
    const value = items.length ? formatNumber(totalsForEntries(items)[metric]) : "—";
    return `<div><span>${label}</span><b>${value}</b></div>`;
  }).join("");
}

function renderReportPeriod(container, days, metric, initialIndex) {
  const logged = days.filter(day => day.entries.length);
  const target = baseMetricGoals()[metric];
  const unit = metric === "calories" ? "کیلوکالری" : "گرم";
  const total = logged.reduce((sum, day) => sum + day.totals[metric], 0);
  const average = logged.length ? total / logged.length : null;
  const above = logged.filter(day => Math.round((day.totals[metric] - target) * 10) > 0).length;
  const coverage = logged.length === days.length
    ? `برای هر ${formatNumber(days.length)} روز غذا ثبت شده است.`
    : `محاسبه فقط بر اساس ${formatNumber(logged.length)} روز ثبت‌شده از ${formatNumber(days.length)} روز است.`;

  let weightEstimate = "—";
  let weightNote = "";
  if (metric === "calories" && logged.length) {
    const maintenance = state.profile && estimateMaintenance(state.profile);
    if (Number.isFinite(maintenance) && maintenance > 0) {
      weightEstimate = reportWeightChange(total, logged.length, maintenance);
      weightNote = `برآورد وزن بر اساس ${formatNumber(Math.round(maintenance))} کیلوکالری نگهدارنده در روز است.`;
    } else {
      weightEstimate = '<button class="report-link" type="button" data-action="open-profile">تکمیل مشخصات</button>';
    }
  }

  container.innerHTML = `
    <div class="report-average">
      <div>
        <span>میانگین روزانه</span>
        <p><strong>${logged.length ? formatNumber(average) : "—"}</strong> ${unit}</p>
      </div>
      <div class="report-target">
        <span>هدف پایهٔ فعلی <b>${formatNumber(target)}</b></span>
        <p>${logged.length ? reportDifference(average, target) : "—"}</p>
      </div>
    </div>
    ${reportChart(days, metric, target, unit)}
    <section class="report-day" aria-label="جزئیات روز">
      <div class="report-day-header">
        <div class="report-day-nav" dir="ltr">
          <button type="button" class="icon-button" aria-label="روز قبل" data-step="-1">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>
          </button>
          <b dir="rtl" id="reportDate"></b>
          <button type="button" class="icon-button" aria-label="روز بعد" data-step="1">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
          </button>
        </div>
        <button type="button" class="report-link" id="viewReportDay">مشاهدهٔ روز</button>
      </div>
      <div id="calorieReportValue" aria-live="polite" aria-atomic="true"></div>
    </section>
    <div class="report-summary">
      <div><span>مجموع مصرف</span><strong>${logged.length ? formatNumber(total) : "—"} ${unit}</strong></div>
      <div><span>بالاتر از هدف</span><strong>${logged.length ? formatNumber(above) : "—"} روز</strong></div>
      ${metric === "calories" ? `<div><span>تغییر وزن تخمینی</span><strong>${weightEstimate}</strong></div>` : ""}
    </div>
    <div class="report-coverage">
      <p>${logged.length ? coverage : `در این ${formatNumber(days.length)} روز غذایی ثبت نشده است.`}</p>
      ${weightNote ? `<p>${weightNote}</p>` : ""}
    </div>
  `;
  bindReportDays(container, days, metric, target, unit, initialIndex);
}

function bindReportDays(container, days, metric, target, unit, initialIndex) {
  const bars = container.querySelectorAll(".calorie-chart-column");
  const previous = container.querySelector('[data-step="-1"]');
  const next = container.querySelector('[data-step="1"]');
  const value = container.querySelector("#calorieReportValue");
  const date = container.querySelector("#reportDate");
  let index = initialIndex;

  function selectDay(newIndex) {
    if (!days[newIndex]) return;
    bars[index].setAttribute("aria-pressed", "false");
    bars[index].tabIndex = -1;
    index = newIndex;
    const day = days[index];
    bars[index].setAttribute("aria-pressed", "true");
    bars[index].tabIndex = 0;
    previous.disabled = index === 0;
    next.disabled = index === days.length - 1;
    date.textContent = `${day.weekday} ${day.label}`;
    date.dataset.key = day.key;
    value.scrollTop = 0;
    if (!day.entries.length) {
      value.innerHTML = `<p class="report-empty-day">برای ${day.label} غذایی ثبت نشده است.</p>`;
      return;
    }
    const amount = day.totals[metric];
    value.innerHTML = `
      <div class="report-day-amount"><strong>${formatNumber(amount)} ${unit}</strong><span>${reportDifference(amount, target)}</span></div>
      <div class="report-meals">${reportMeals(day.entries, metric)}</div>`;
  }

  bars.forEach((bar, i) => bar.addEventListener("click", () => selectDay(i)));
  container.querySelector(".calorie-chart-bars").addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    selectDay(index + (event.key === "ArrowLeft" ? -1 : 1));
    bars[index].focus({ preventScroll: true });
  });
  previous.addEventListener("click", () => selectDay(index - 1));
  next.addEventListener("click", () => selectDay(index + 1));
  container.querySelector("#viewReportDay").addEventListener("click", () => {
    selectedDate = days[index].key;
    activeProgressMetric = metric;
    renderDashboard();
    navigateAppPage("#diary");
  });
  selectDay(index);
}

function renderCalorieReport() {
  const dateLabel = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric", month: "short" });
  const weekday = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { weekday: "long" });
  const days = recentDateKeys(localDateKey(new Date())).slice(-activeReportPeriod).map(key => {
    const entries = Array.isArray(state.entries[key]) ? state.entries[key] : [];
    const date = dateFromKey(key);
    return { key, label: dateLabel.format(date), weekday: weekday.format(date), entries, totals: totalsForEntries(entries) };
  });
  const content = reportsPage.querySelector(".report-content");
  const previousKey = content.querySelector("#reportDate")?.dataset.key;
  const selected = days.findIndex(day => day.key === previousKey);
  const latest = days.findLastIndex(day => day.entries.length);
  const initialIndex = selected >= 0 ? selected : latest;
  document.getElementById("reportRange").textContent = `${days[0].label} تا ${days.at(-1).label}`;
  reportsPage.querySelectorAll("[data-period]").forEach(button => {
    button.setAttribute("aria-pressed", String(Number(button.dataset.period) === activeReportPeriod));
  });
  reportsPage.querySelectorAll("[data-report-metric]").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.reportMetric === activeReportMetric));
  });
  renderReportPeriod(content, days, activeReportMetric, initialIndex < 0 ? days.length - 1 : initialIndex);
}

function updateBackupAge() {
  if (!backupAge) return;
  try {
    const storedTimestamp = Date.parse(localStorage.getItem(LAST_BACKUP_STORAGE_KEY));
    if (Number.isFinite(storedTimestamp)) lastBackupAt = Math.max(lastBackupAt, storedTimestamp);
  } catch (_) {}

  if (!lastBackupAt) {
    backupAge.textContent = "هنوز ثبت نشده";
    return;
  }

  const minutes = Math.floor(Math.max(0, Date.now() - lastBackupAt) / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days >= 7) backupAge.textContent = `${formatNumber(Math.floor(days / 7))} هفته پیش`;
  else if (days) backupAge.textContent = `${formatNumber(days)} روز پیش`;
  else if (hours) backupAge.textContent = `${formatNumber(hours)} ساعت پیش`;
  else backupAge.textContent = minutes ? "کمتر از ۱ ساعت پیش" : "همین حالا";
}

function downloadBackup() {
  const backupDate = new Date();
  const today = localDateKey(backupDate);
  const backupDates = recentDateKeys(today);
  const targets = baseMetricGoals();
  const payload = {
    app: "karafsak",
    version: 7,
    day: today,
    targets,
    profile: state.profile,
    diet: state.diet,
    goalExcludesExercise: state.goalExcludesExercise,
    goal: targets.calories,
    proteinGoal: targets.protein,
    carbsGoal: targets.carbs,
    fatGoal: targets.fat,
    backedUpAt: backupDate.toISOString(),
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
  lastBackupAt = backupDate.getTime();
  try { localStorage.setItem(LAST_BACKUP_STORAGE_KEY, payload.backedUpAt); } catch (_) {}
  updateBackupAge();
  showToast("فایل پشتیبان آماده شد.");
}

async function shareApp() {
  const url = new URL("./", window.location.href).href;
  const message = "کرفسک؛ ابزار سادهٔ ثبت غذا و پیگیری کالری، پروتئین، کربوهیدرات و چربی روزانه، بدون نیاز به حساب کاربری.";
  const shareData = { title: "کرفسک", text: message, url };
  const clipboardText = `${message}\n${url}`;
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
      estimatedNutrition: entry.quickCalories === true && entry.estimatedNutrition === true,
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
      details: restoreExerciseDetails(item.details),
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
  document.dispatchEvent(new Event("diary-reset"));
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
  if (Object.hasOwn(payload, "profile")) {
    const profile = readProfile(new Map(Object.entries(payload.profile ?? {})));
    state.profile = profile.error ? null : profile;
  }
  if (hasBackupGoal) {
    state.diet = (payload.diet === "cut" || DIET_OPTIONS.some(([id]) => id === payload.diet)) ? payload.diet : null;
    state.goalExcludesExercise = payload.goalExcludesExercise === true;
  }
  state.goal = restoredGoal;
  state.proteinGoal = restoredProteinGoal;
  state.carbsGoal = restoredCarbsGoal;
  state.fatGoal = restoredFatGoal;
  selectedDate = restoreDate;
  persist();
  renderDashboard();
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
  (dialog.open ? dialog : document.body).appendChild(toast);
  window.setTimeout(() => toast.remove(), action ? 5000 : 2400);
}

function positionSwipe({ row, shell }, offset) {
  if (offset) shell.classList.toggle("swipe-right", offset > 0);
  row.style.setProperty("--swipe-x", offset ? offset + "px" : "");
}

function settleEntrySwipe(gesture, offset = 0) {
  gesture.shell.classList.remove("swiping", "swipe-ready");
  gesture.button.inert = !offset;
  positionSwipe(gesture, offset);
  openSwipe = offset ? gesture : null;
}

function dismissEntrySwipe() {
  const gesture = swipeGesture ?? openSwipe;
  if (swipeGesture) ignoreSwipeClick = true;
  swipeGesture = null;
  if (gesture) settleEntrySwipe(gesture);
}

document.addEventListener("pointerdown", event => {
  if (!event.isPrimary) return dismissEntrySwipe();
  ignoreSwipeClick = false;
  if (event.button !== 0 || event.target.closest?.(".swipe-delete")) return;
  const row = event.target.closest?.(".food-entry, .exercise-entry");
  if (openSwipe && openSwipe.row !== row) dismissEntrySwipe();
  if (!row) return;

  // Measure once, including any in-flight snap animation, so a second drag starts under the finger.
  const shell = row.parentElement;
  const button = shell.querySelector(".swipe-delete");
  const rect = row.getBoundingClientRect();
  const startOffset = rect.left - shell.getBoundingClientRect().left;
  const reveal = button.offsetWidth;
  const wasOpen = Boolean(openSwipe);
  openSwipe = null;
  swipeGesture = {
    row, shell, button, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY,
    startOffset, wasOpen, reveal, horizontal: false,
    deleteAt: wasOpen ? reveal + 36 : Math.min(112, Math.max(reveal + 16, rect.width * 0.26)),
  };
  shell.classList.add("swiping");
  positionSwipe(swipeGesture, startOffset);
  try { row.setPointerCapture(event.pointerId); } catch (_) {}
}, { passive: true });

function swipeOffset(gesture, clientX) {
  const offset = gesture.startOffset + clientX - gesture.startX;
  // Dragging a revealed row back past its origin only closes it.
  return gesture.wasOpen && offset * gesture.startOffset < 0 ? 0 : offset;
}

function lockHorizontalSwipe(gesture, point) {
  if (gesture.horizontal) return true;
  const dx = Math.abs(point.clientX - gesture.startX);
  const dy = Math.abs(point.clientY - gesture.startY);
  // Let a small initial vertical wobble settle before committing to a scroll.
  if (dy >= dx && dy >= 14) {
    dismissEntrySwipe();
    return false;
  }
  if (dx < 6 || dx <= dy) return false;
  gesture.horizontal = true;
  gesture.button.inert = true;
  return true;
}

// Pointer capture alone cannot stop native scrolling from cancelling the drag.
// Block scrolling from the first cancelable touchmove once the drag is horizontal.
for (const id of ["mealList", "exerciseEntries"]) {
  document.getElementById(id).addEventListener("touchmove", event => {
    const gesture = swipeGesture;
    if (!gesture || !event.cancelable || event.touches.length !== 1 || !gesture.row.contains(event.target)) return;
    if (lockHorizontalSwipe(gesture, event.touches[0])) event.preventDefault();
  }, { passive: false });
}

document.addEventListener("pointermove", event => {
  const gesture = swipeGesture;
  if (!gesture || event.pointerId !== gesture.pointerId || !lockHorizontalSwipe(gesture, event)) return;
  const offset = swipeOffset(gesture, event.clientX);
  gesture.shell.classList.toggle("swipe-ready", Math.abs(offset) >= gesture.deleteAt);
  positionSwipe(gesture, offset);
}, { passive: true });

document.addEventListener("pointerup", event => {
  const gesture = swipeGesture;
  if (!gesture || event.pointerId !== gesture.pointerId) return;
  swipeGesture = null;
  ignoreSwipeClick = gesture.horizontal || gesture.wasOpen;
  if (!gesture.horizontal) return settleEntrySwipe(gesture);

  const offset = swipeOffset(gesture, event.clientX);
  if (Math.abs(offset) >= gesture.deleteAt) {
    if (gesture.row.dataset.action === "edit-exercise") removeExerciseEntry(gesture.row.dataset.id);
    else removeEntry(gesture.row.dataset.id);
    return;
  }
  const revealAt = gesture.reveal * (gesture.wasOpen ? 0.65 : 0.35);
  settleEntrySwipe(gesture, Math.abs(offset) >= revealAt ? Math.sign(offset) * gesture.reveal : 0);
});

document.addEventListener("pointercancel", event => {
  if (event.pointerId === swipeGesture?.pointerId) dismissEntrySwipe();
});
document.addEventListener("lostpointercapture", event => {
  if (event.target === swipeGesture?.row && event.pointerId === swipeGesture.pointerId) dismissEntrySwipe();
});
document.addEventListener("app-page-change", dismissEntrySwipe);
window.addEventListener("blur", dismissEntrySwipe);

document.addEventListener("click", async event => {
  const tab = event.target.closest(".bottom-navigation a, [data-app-link]");
  if (tab && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    navigateAppPage(tab.hash);
    return;
  }
  const target = event.target.closest("[data-action]");
  if (!target) return;
  // Ignore only the synthetic click following this drag. A fresh press or keyboard activation works immediately.
  if (ignoreSwipeClick && event.detail && target.matches(".food-entry, .exercise-entry, .swipe-delete")) return;
  const action = target.dataset.action;

  if (action === "toggle-theme") applyTheme(activeTheme === "dark" ? "light" : "dark", true);
  if (action === "set-palette") applyPalette(target.dataset.palette, true);
  if (action === "quick-add") openQuickCalorie(true);
  if (action === "open-goal-settings") openGoalSettings();
  if (action === "switch-goal-tab") {
    target.closest('[role="tablist"]').querySelectorAll('[role="tab"]').forEach(tab => {
      const selected = tab === target;
      tab.classList.toggle("active", selected);
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      document.getElementById(tab.getAttribute("aria-controls")).hidden = !selected;
    });
  }
  if (action === "open-profile") openProfile(target.hasAttribute("data-return-to-goals"));
  if (action === "backup-data") downloadBackup();
  if (action === "restore-data") restoreFileInput?.click();
  if (action === "delete-all-data") clearAllData();
  if (action === "share-app") shareApp();
  if (action === "add-food") openPicker(target.dataset.meal);
  if (action === "add-exercise") openExercisePicker();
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
  if (action === "edit-entry") openEditEntry(target.dataset.id);
  if (action === "edit-exercise") {
    const exercise = exercisesForSelectedDate().find(item => String(item.id) === String(target.dataset.id));
    if (exercise) openExerciseForm(exercise);
  }
  if (action === "remove-entry" || action === "remove-exercise") {
    if (dialog.open) closeDialog();
    if (action === "remove-entry") removeEntry(target.dataset.id);
    else removeExerciseEntry(target.dataset.id);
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
    document.querySelector(`.meal-nutrition[data-meal="${mealId}"]`)?.focus({ preventScroll: true });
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
      tab.tabIndex = selected ? 0 : -1;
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

document.addEventListener("keydown", event => {
  if (event.key === "Escape") dismissEntrySwipe();
  if (event.target.matches?.(".food-tab[role=tab]") && ["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) {
    event.preventDefault();
    const tabs = Array.from(event.target.closest('[role="tablist"]').querySelectorAll('[role="tab"]'));
    const step = event.key === "ArrowRight" ? -1 : 1;
    const index = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1
      : (tabs.indexOf(event.target) + step + tabs.length) % tabs.length;
    tabs[index].focus();
    tabs[index].click();
  }
});

document.addEventListener("input", event => {
  normalizeInputValue(event.target);
  if (event.target.name === "amount" && event.target.form?.id === "editFoodForm") updateEditEntryNutrition();
  if (event.target.name === "goal" && event.target.form?.id === "dailyGoalForm") {
    const calories = parseManualCalorieGoal(event.target.value);
    if (calories) {
      for (const [name, grams] of Object.entries(suggestedMacroGoals(calories))) {
        event.target.form.elements.namedItem(name).value = String(grams);
      }
    }
  }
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
    const goal = parseManualCalorieGoal(form.get("goal"));
    if (!goal) {
      showToast("هدف کالری روزانه را وارد کنید.");
      return;
    }
    saveDailyGoals({
      goal,
      diet: null,
      goalExcludesExercise: false,
      proteinGoal: roundMacroGoal(asNumber(form.get("proteinGoal"), DEFAULT_PROTEIN_GOAL)),
      carbsGoal: roundMacroGoal(asNumber(form.get("carbsGoal"), DEFAULT_CARBS_GOAL)),
      fatGoal: roundMacroGoal(asNumber(form.get("fatGoal"), DEFAULT_FAT_GOAL)),
    });
    return;
  }
  if (event.target.id === "calorieSuggestionForm") {
    event.preventDefault();
    const choice = new FormData(event.target).get("diet");
    const result = calorieSuggestions(state.profile).find(option => option.id === choice);
    if (!result || result.calories < 1000) return;
    saveDailyGoals({ goal: result.calories, diet: result.id, goalExcludesExercise: false });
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
      mealId: form.get("meal") || activeMeal,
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
  if (dialog.open) return;
  dialog.removeAttribute("aria-labelledby");
  if (dialogPageScroll !== null) {
    document.documentElement.classList.remove("dialog-scroll-lock");
    document.body.style.removeProperty("--dialog-page-offset");
    window.scrollTo({ top: dialogPageScroll, behavior: "instant" });
    dialogPageScroll = null;
  }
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
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js?v=2026-1216-04").catch(() => {}));
}

reportsPage.querySelector(".report-metrics").innerHTML = MEAL_MACRO_ORDER.map(key =>
  `<button type="button" data-report-metric="${key}">${MEAL_MACROS[key].label}</button>`).join("");
reportsPage.addEventListener("click", event => {
  const button = event.target.closest("[data-period], [data-report-metric]");
  if (!button) return;
  if (button.dataset.period) activeReportPeriod = Number(button.dataset.period);
  else activeReportMetric = button.dataset.reportMetric;
  renderCalorieReport();
});
window.addEventListener("hashchange", () => showAppPage(location.hash));
window.addEventListener("popstate", () => showAppPage(location.hash));
applyPalette(activePalette);
applyTheme(activeTheme);
document.getElementById("appVersion").textContent = APP_VERSION;
renderDashboard();
showAppPage(location.hash);
catalogReadyPromise = initializeCatalog();
catalogReadyPromise.then(() => {
  if (dialog.open && dialog.querySelector("#catalogContent")) renderCatalogContent();
});
