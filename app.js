"use strict";

const STORAGE_KEY = "karafs-food-log-v1";
const APP_VERSION = "۱.۵.۸";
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
  return { goal: DEFAULT_GOAL, proteinGoal: DEFAULT_PROTEIN_GOAL, carbsGoal: DEFAULT_CARBS_GOAL, fatGoal: DEFAULT_FAT_GOAL, entries: {}, exerciseLogs: {}, favorites: [], customFoods: [], usage: {} };
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!saved || typeof saved !== "object") return freshState();
    return {
      ...freshState(),
      ...saved,
      goal: Number(saved.goal) > 0 ? Number(saved.goal) : DEFAULT_GOAL,
      proteinGoal: Number(saved.proteinGoal) > 0 ? Math.min(9999, Number(saved.proteinGoal)) : DEFAULT_PROTEIN_GOAL,
      carbsGoal: Number(saved.carbsGoal) > 0 ? Math.min(9999, Number(saved.carbsGoal)) : DEFAULT_CARBS_GOAL,
      fatGoal: Number(saved.fatGoal) > 0 ? Math.min(9999, Number(saved.fatGoal)) : DEFAULT_FAT_GOAL,
      entries: saved.entries && typeof saved.entries === "object" ? saved.entries : {},
      exerciseLogs: saved.exerciseLogs && typeof saved.exerciseLogs === "object" ? saved.exerciseLogs : {},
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
let catalogLoading = true;
let catalogLoaded = false;
let activeMeal = "breakfast";
let activeCategory = null;
let activeTab = "all";
let pickerReturnState = null;
let voiceRecognition = null;
let voiceListening = false;
let voiceStartPending = false;
let voiceStartAttempt = 0;
let voiceMicrophoneStream = null;
let voiceFoods = [];
let voiceFoodCandidateCache = null;
let activeProgressMetric = "calories";
let selectedFood = null;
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
    const mealCalories = items.reduce((sum, item) => sum + (Number(item.calories) || 0), 0);
    const mealProtein = items.reduce((sum, item) => sum + (Number(item.protein) || 0), 0);
    const rows = items.map(item => `
      <div class="food-entry-shell">
        <span class="swipe-delete-hint" aria-hidden="true">حذف</span>
        <button class="food-entry" type="button" data-action="edit-entry" data-id="${escapeHtml(item.id)}" aria-label="ویرایش ${escapeHtml(item.name)}">
          <span class="entry-copy"><span class="entry-name">${escapeHtml(item.name)}</span><span class="entry-amount">${item.quickCalories ? "ثبت سریع" : `${formatNumber(item.amount)} ${escapeHtml(item.unit)}`}</span></span>
          <strong class="entry-kcal">${formatNumber(item.calories)} کالری</strong>
        </button>
      </div>`).join("");
    return `
      <article class="meal-card${meal.id.startsWith("snack") ? " snack-meal" : ""}">
        <div class="meal-head">
          <div class="meal-icon" aria-hidden="true">${meal.icon}</div>
          <div class="meal-title"><h3>${meal.title}</h3><p>پیشنهاد: ${meal.suggestion} کالری</p></div>
          <div class="meal-nutrition">
            <div class="meal-calories"><strong>${formatNumber(mealCalories)}</strong><span>کالری</span></div>
            <div class="meal-protein"><strong>${formatNumber(mealProtein)}</strong><span>گرم پروتئین</span></div>
          </div>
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
    const response = await fetch("./food-catalog.json?v=2026-1201-42", { cache: "no-store" });
    if (!response.ok) throw new Error(`catalog ${response.status}`);
    const payload = await response.json();
    if (!Array.isArray(payload.categories) || !Array.isArray(payload.foods)) throw new Error("invalid catalog");
    categories = payload.categories.filter(item => item?.id && item?.name).map(item => ({ id: String(item.id), name: String(item.name) }));
    remoteFoods = payload.foods.filter(item => item?.id && item?.name).map(item => ({
      ...item,
      id: String(item.id),
      name: String(item.name),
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
    voiceFoodCandidateCache = null;
    if (dialog.open && dialog.querySelector("#catalogContent")) renderCatalogContent();
    if (dialog.open && dialog.querySelector("#voiceFoodTranscript")) analyzeVoiceTranscript();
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

const spokenNumberWords = new Map([
  ["یک", 1], ["یه", 1], ["یکی", 1], ["دوتا", 2], ["دو", 2], ["سه", 3], ["چهار", 4], ["پنج", 5],
  ["شش", 6], ["شیش", 6], ["هفت", 7], ["هشت", 8], ["نه", 9], ["ده", 10], ["یازده", 11], ["دوازده", 12],
  ["سیزده", 13], ["چهارده", 14], ["پانزده", 15], ["شانزده", 16], ["هفده", 17], ["هجده", 18], ["نوزده", 19], ["بیست", 20],
  ["نصف", 0.5], ["نیم", 0.5],
]);

const spokenUnitAliases = [
  { kind: "gram", words: ["کیلو گرم", "کیلوگرم", "کیلو", "گرمی", "گرم"] },
  { kind: "count", words: ["عدد متوسط", "عدد", "دونه", "دانه", "تا"] },
  { kind: "matchbox", words: ["قوطی کبریت"] },
  { kind: "tablespoon", words: ["قاشق غذاخوری", "قاشق خورشت خوری", "قاشق"] },
  { kind: "teaspoon", words: ["قاشق چای خوری"] },
  { kind: "palm", words: ["کف دست"] },
  { kind: "glass", words: ["لیوان", "فنجان"] },
  { kind: "cup", words: ["پیمانه"] },
  { kind: "bowl", words: ["کاسه"] },
  { kind: "scoop", words: ["کفگیر"] },
  { kind: "plate", words: ["بشقاب"] },
  { kind: "slice", words: ["ورق", "برش", "تکه"] },
];

const spokenUnitGrams = { matchbox: 30, tablespoon: 15, teaspoon: 5, palm: 30, glass: 240, cup: 200, bowl: 200, scoop: 100, plate: 350, slice: 30, count: 100 };
const spokenFoodAliases = [
  ["تخم مرغ", "تخم مرغ پخته"],
  ["سیب", "سیب زرد"],
  ["سیب زمینی", "سیب زمینی پخته"],
  ["شیر", "شیر کم چرب"],
  ["ماست", "ماست کم چرب"],
  ["پنیر", "پنیر سفید"],
  ["برنج", "برنج قهوه ای پخته"],
];

function normalizeFoodText(value) {
  return normalizeDigits(String(value ?? ""))
    .toLocaleLowerCase("fa-IR")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/آ/g, "ا")
    .replace(/[ۀة]/g, "ه")
    .replace(/[\u064b-\u065f\u0670]/g, "")
    .replace(/[\u200c\u200d]/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getFoodServingKind(unit) {
  const normalized = normalizeFoodText(unit);
  if (!normalized || normalized === "گرم") return "gram";
  for (const alias of spokenUnitAliases) {
    if (alias.words.some(word => normalized.includes(normalizeFoodText(word)))) return alias.kind;
  }
  return "other";
}

function findSpokenUnit(words) {
  const aliases = spokenUnitAliases.flatMap(alias => alias.words.map(word => ({ kind: alias.kind, words: normalizeFoodText(word).split(" ") })))
    .sort((first, second) => second.words.length - first.words.length);
  for (const alias of aliases) {
    for (let index = 0; index <= words.length - alias.words.length; index += 1) {
      if (alias.words.every((word, offset) => words[index + offset] === word)) return alias.kind;
    }
  }
  return null;
}

function parseSpokenNumber(word) {
  const numeric = Number(normalizeDigits(word, true).replace(/,/g, ""));
  return Number.isFinite(numeric) && word !== "" ? numeric : spokenNumberWords.get(word);
}

function parseVoiceQuantity(prefixWords, food) {
  let numberIndex = -1;
  let quantity = null;
  for (let index = prefixWords.length - 1; index >= 0; index -= 1) {
    const parsed = parseSpokenNumber(prefixWords[index]);
    if (parsed !== undefined && parsed !== null && Number.isFinite(parsed)) {
      numberIndex = index;
      quantity = parsed;
      break;
    }
  }
  if (numberIndex < 0 || quantity <= 0) return { amount: 100, unit: "گرم", gramsPerUnit: 1, estimated: true };

  const unitWords = prefixWords.slice(numberIndex + 1, numberIndex + 7);
  const spokenKind = findSpokenUnit(unitWords);
  const foodKind = getFoodServingKind(food.unit);
  if (spokenKind === "gram") {
    const amount = unitWords.includes("کیلو") || unitWords.includes("کیلوگرم") ? quantity * 1000 : quantity;
    return { amount, unit: "گرم", gramsPerUnit: 1, estimated: false };
  }
  if (spokenKind && spokenKind === foodKind) {
    return { amount: quantity, unit: food.unit || "گرم", gramsPerUnit: foodKind === "gram" ? 1 : Number(food.gramsPerUnit) || 1, estimated: false };
  }
  if (spokenKind) return { amount: quantity * (spokenUnitGrams[spokenKind] || 100), unit: "گرم", gramsPerUnit: 1, estimated: false };
  if (foodKind === "count" || (food.unit && food.unit !== "گرم")) {
    return { amount: quantity, unit: food.unit || "گرم", gramsPerUnit: foodKind === "gram" ? 1 : Number(food.gramsPerUnit) || 1, estimated: false };
  }
  return { amount: quantity, unit: "گرم", gramsPerUnit: 1, estimated: false };
}

function getVoiceFoodCandidates() {
  if (voiceFoodCandidateCache) return voiceFoodCandidateCache;
  const names = new Map();
  const foodsByName = new Map();
  for (const food of allFoods()) {
    const name = normalizeFoodText(food.name);
    if (!name || names.has(name)) continue;
    const candidate = { food, name, words: name.split(" "), estimatedMatch: false };
    names.set(name, candidate);
    foodsByName.set(name, candidate);
  }
  for (const [aliasName, targetName] of spokenFoodAliases) {
    const alias = normalizeFoodText(aliasName);
    const target = foodsByName.get(normalizeFoodText(targetName));
    if (target && !names.has(alias)) names.set(alias, { ...target, name: alias, words: alias.split(" "), estimatedMatch: true });
  }
  voiceFoodCandidateCache = [...names.values()].sort((first, second) => second.words.length - first.words.length || second.name.length - first.name.length);
  return voiceFoodCandidateCache;
}

function matchFoodsInVoiceTranscript(transcript) {
  const words = normalizeFoodText(transcript)
    .split(" ")
    .filter(Boolean)
    .flatMap((word, index, list) => word === "اب" && list[index + 1] === "پز" ? [] : word === "پز" && list[index - 1] === "اب" ? ["پخته"] : [word]);
  if (!words.length) return [];
  const candidates = getVoiceFoodCandidates();
  const matches = [];
  let cursor = 0;
  let previousFoodEnd = 0;
  while (cursor < words.length) {
    const candidate = candidates.find(item => cursor + item.words.length <= words.length && item.words.every((word, offset) => words[cursor + offset] === word));
    if (!candidate) {
      cursor += 1;
      continue;
    }
    const prefix = words.slice(previousFoodEnd, cursor);
    matches.push({ food: candidate.food, ...parseVoiceQuantity(prefix, candidate.food), estimatedMatch: candidate.estimatedMatch, start: cursor });
    cursor += candidate.words.length;
    previousFoodEnd = cursor;
  }
  return matches;
}

function sortFoodsByName(foodList) {
  return [...foodList].sort((first, second) => foodNameCollator.compare(first.name, second.name) || String(first.id).localeCompare(String(second.id)));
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
  const query = dialog.querySelector("#foodSearch")?.value.trim().toLocaleLowerCase("fa-IR") || "";
  const foods = allFoods();
  if (activeTab === "custom") {
    const matches = foods.filter(food => food.custom && (!query || food.name.toLocaleLowerCase("fa-IR").includes(query)));
    content.innerHTML = `<div class="custom-tab-add"><button class="add-custom-button" type="button" data-action="open-custom">+ ثبت غذای جدید با کالری دلخواه</button></div>${foodRowsMarkup(sortFoodsByName(matches), true)}`;
    return;
  }
  if (catalogLoading && !catalogLoaded) {
    content.innerHTML = `<div class="empty-catalog">در حال بارگذاری غذاها…</div>`;
    return;
  }
  if (activeTab === "favorites") {
    const matches = foods.filter(food => state.favorites.includes(String(food.id)) && (!query || food.name.toLocaleLowerCase("fa-IR").includes(query)));
    content.innerHTML = foodRowsMarkup(sortFoodsByName(matches));
    return;
  }
  if (query) {
    const matches = foods.filter(food => food.name.toLocaleLowerCase("fa-IR").includes(query));
    content.innerHTML = foodRowsMarkup(sortFoodsByName(matches));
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
      ${foodRowsMarkup(sortFoodsByName(matches))}`;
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
  stopVoiceRecognition(true);
  const restore = pickerReturnState;
  pickerReturnState = null;
  openPicker(activeMeal, restore?.tab || fallbackTab, restore);
}

function openPicker(mealId, initialTab = "all", restore = null) {
  dialog.classList.add("picker-dialog");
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
          <button class="voice-food-button" type="button" data-action="open-voice-food" aria-label="ثبت غذا با صدا"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v3m-4 0h8"/></svg><span>با صدا</span></button>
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

function setVoiceStatus(message, stateName = "neutral") {
  const status = dialog.querySelector("#voiceStatus");
  if (!status) return;
  status.dataset.state = stateName;
  status.textContent = message;
}

function updateVoiceControls() {
  const start = dialog.querySelector('[data-action="start-voice-recognition"]');
  const stop = dialog.querySelector('[data-action="stop-voice-recognition"]');
  const add = dialog.querySelector("#voiceAddButton");
  const transcript = dialog.querySelector("#voiceFoodTranscript");
  if (start) start.disabled = voiceListening || voiceStartPending;
  if (stop) stop.disabled = !voiceListening;
  if (add) add.disabled = !voiceFoods.length || voiceListening;
  if (transcript) transcript.readOnly = voiceListening;
}

function updateVoiceFoodNumbers() {
  let totalCalories = 0;
  voiceFoods.forEach((item, index) => {
    const grams = Math.max(0, asNumber(item.amount)) * (Number(item.gramsPerUnit) || 1);
    const calories = Math.max(0, foodCalories(item.food)) * grams / 100;
    totalCalories += calories;
    const row = dialog.querySelector(`[data-voice-food-index="${index}"]`);
    if (row) row.querySelector("[data-voice-food-calories]").textContent = `${formatNumber(Math.round(calories))} کالری`;
  });
  const total = dialog.querySelector("#voiceFoodTotal");
  if (total) total.textContent = `${formatNumber(Math.round(totalCalories))} کالری`;
}

function renderVoiceFoodReview() {
  const preview = dialog.querySelector("#voiceFoodPreview");
  if (!preview) return;
  if (!voiceFoods.length) {
    const transcript = dialog.querySelector("#voiceFoodTranscript")?.value.trim();
    preview.innerHTML = transcript
      ? `<div class="voice-food-empty">از متن، غذایی در فهرست پیدا نشد. نام غذا را واضح‌تر بگویید یا متن را اصلاح کنید.</div>`
      : `<div class="voice-food-empty">غذاهای پیدا‌شده پس از گفتن یا نوشتن متن اینجا نمایش داده می‌شوند.</div>`;
    updateVoiceControls();
    return;
  }
  preview.innerHTML = `<div class="voice-food-results">${voiceFoods.map((item, index) => `
    <article class="voice-food-result" data-voice-food-index="${index}">
      <div class="voice-food-name"><strong>${escapeHtml(item.food.name)}</strong>${item.estimatedMatch ? `<small>نام کلی بود؛ تطبیق تخمینی است. قبل از ثبت بررسی کنید.</small>` : ""}${item.estimated ? `<small>مقدار گفته نشد؛ پیش‌فرض ۱۰۰ گرم</small>` : ""}</div>
      <div class="voice-food-amount">
        <button class="voice-amount-step" type="button" data-action="adjust-voice-amount" data-index="${index}" data-delta="-1" aria-label="کم کردن مقدار">−</button>
        <input type="text" data-numeric-input data-voice-amount="${index}" aria-label="مقدار ${escapeHtml(item.food.name)}" value="${escapeHtml(item.amount)}" inputmode="decimal" />
        <span>${escapeHtml(item.unit)}</span>
        <button class="voice-amount-step" type="button" data-action="adjust-voice-amount" data-index="${index}" data-delta="1" aria-label="زیاد کردن مقدار">+</button>
        <button class="voice-food-remove" type="button" data-action="remove-voice-food" data-index="${index}" aria-label="حذف ${escapeHtml(item.food.name)}">×</button>
      </div>
      <small class="voice-food-calories" data-voice-food-calories></small>
    </article>`).join("")}</div>
    <div class="voice-food-total"><span>جمع این وعده</span><strong id="voiceFoodTotal"></strong></div>`;
  updateVoiceFoodNumbers();
  updateVoiceControls();
}

function analyzeVoiceTranscript(automatic = false) {
  const transcript = dialog.querySelector("#voiceFoodTranscript")?.value || "";
  voiceFoods = matchFoodsInVoiceTranscript(transcript);
  renderVoiceFoodReview();
  if (voiceListening) return;
  if (!transcript.trim()) setVoiceStatus("متن گفتار اینجا نمایش داده می‌شود. می‌توانید آن را هم دستی بنویسید.", "neutral");
  else if (voiceFoods.length) setVoiceStatus(`${formatNumber(voiceFoods.length)} غذا پیدا شد؛ مقدارها را بررسی کنید و همه را با هم ثبت کنید.`, "success");
  else setVoiceStatus(automatic ? "گفتار دریافت شد، اما غذایی از فهرست پیدا نشد." : "غذایی از فهرست پیدا نشد؛ متن را اصلاح یا واضح‌تر کنید.", "warning");
}

function renderVoiceFoodDialog() {
  const meal = meals.find(item => item.id === activeMeal) || meals[0];
  dialog.classList.remove("picker-dialog");
  dialog.innerHTML = `
    <div class="sheet-content voice-sheet">
      <div class="sheet-header">
        <div class="sheet-title"><span class="sheet-basket voice-basket"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v3m-4 0h8"/></svg></span><div><h2>ثبت غذا با صدا</h2><p>برای ${meal.title}</p></div></div>
        <div class="sheet-actions">
          <button class="close-button" type="button" data-action="back-to-picker" aria-label="بازگشت به فهرست غذا"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>
          <button class="close-button" type="button" data-action="close-dialog" aria-label="بستن">×</button>
        </div>
      </div>
      <p class="voice-intro">غذاها را همراه مقدارشان بگویید؛ مثلاً «دو عدد تخم‌مرغ آب‌پز و یک لیوان شیر». با زدن شروع شنیدن، درخواست دسترسی میکروفون به مرورگر فرستاده می‌شود؛ تشخیص گفتار فارسی هم به سرویس گفتار مرورگر نیاز دارد.</p>
      <div id="voiceStatus" class="voice-status" role="status" aria-live="polite">برای شروع، دکمهٔ شنیدن را بزنید یا متن را دستی وارد کنید.</div>
      <div class="voice-control-row">
        <button class="primary-button voice-start-button" type="button" data-action="start-voice-recognition"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v3m-4 0h8"/></svg>شروع شنیدن</button>
        <button class="secondary-button voice-stop-button" type="button" data-action="stop-voice-recognition" disabled>پایان گفتار</button>
      </div>
      <label class="voice-transcript-label" for="voiceFoodTranscript">متن گفتار (قابل ویرایش)</label>
      <textarea id="voiceFoodTranscript" class="voice-transcript" rows="3" placeholder="مثلاً: دو عدد تخم‌مرغ آب‌پز و یک سیب" spellcheck="false"></textarea>
      <button class="voice-analyze-button" type="button" data-action="analyze-voice-transcript">بررسی غذاها</button>
      <div id="voiceFoodPreview" class="voice-food-preview"></div>
      <button id="voiceAddButton" class="primary-button voice-add-button" type="button" data-action="add-voice-foods" disabled>ثبت همه در ${meal.title}</button>
    </div>`;
  if (!dialog.open) dialog.showModal();
  renderVoiceFoodReview();
}

function openVoiceFoodLogging() {
  pickerReturnState = capturePickerReturnState();
  voiceFoods = [];
  voiceFoodCandidateCache = null;
  renderVoiceFoodDialog();
}

function stopVoiceMicrophone() {
  if (!voiceMicrophoneStream) return;
  voiceMicrophoneStream.getTracks().forEach(track => track.stop());
  voiceMicrophoneStream = null;
}

function microphonePermissionError(error) {
  if (error?.name === "NotAllowedError" || error?.name === "PermissionDeniedError") {
    return "دسترسی میکروفون رد شده یا قبلاً مسدود شده است. مجوز میکروفون این سایت را از تنظیمات مرورگر روی «مجاز» بگذارید و دوباره تلاش کنید.";
  }
  if (error?.name === "NotFoundError" || error?.name === "DevicesNotFoundError") {
    return "میکروفونی روی این دستگاه پیدا نشد.";
  }
  if (error?.name === "NotReadableError" || error?.name === "TrackStartError") {
    return "میکروفون در دسترس نیست؛ دسترسی برنامه به میکروفون را در تنظیمات دستگاه بررسی کنید.";
  }
  if (!window.isSecureContext) return "برای استفاده از میکروفون، سایت باید با اتصال امن HTTPS باز شود.";
  return "دسترسی به میکروفون ممکن نشد؛ مجوز مرورگر و تنظیمات دستگاه را بررسی کنید.";
}

async function startVoiceRecognition() {
  if (voiceRecognition || voiceStartPending) return;
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    setVoiceStatus("این مرورگر تشخیص گفتار را پشتیبانی نمی‌کند؛ متن را در کادر وارد کنید تا غذاها پیدا شوند.", "warning");
    return;
  }
  if (!window.isSecureContext) {
    setVoiceStatus("برای درخواست میکروفون، سایت باید با اتصال امن HTTPS باز شود. متن را می‌توانید دستی وارد کنید.", "warning");
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    setVoiceStatus("این مرورگر امکان درخواست مستقیم دسترسی میکروفون را ندارد. سایت را در مرورگر به‌روز باز کنید یا متن را دستی وارد کنید.", "warning");
    return;
  }

  const attempt = ++voiceStartAttempt;
  voiceStartPending = true;
  updateVoiceControls();
  setVoiceStatus("در حال بررسی مجوز و درخواست دسترسی میکروفون…", "listening");

  let microphoneStream;
  try {
    // Call getUserMedia before the first await so the tap remains a direct permission gesture.
    microphoneStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
  } catch (error) {
    if (attempt !== voiceStartAttempt) return;
    voiceStartPending = false;
    let permission;
    try { permission = await navigator.permissions?.query?.({ name: "microphone" }); } catch (_) {}
    const message = permission?.state === "denied"
      ? "مجوز میکروفون قبلاً برای این سایت مسدود شده است؛ مرورگر در این حالت پنجرهٔ اجازه را دوباره نشان نمی‌دهد. از تنظیمات سایت، میکروفون را روی «مجاز» بگذارید."
      : microphonePermissionError(error);
    setVoiceStatus(message, "warning");
    updateVoiceControls();
    return;
  }
  if (attempt !== voiceStartAttempt || !dialog.open) {
    microphoneStream.getTracks().forEach(track => track.stop());
    voiceStartPending = false;
    updateVoiceControls();
    return;
  }

  const baseTranscript = dialog.querySelector("#voiceFoodTranscript")?.value.trim() || "";
  let recognition;
  try {
    recognition = new Recognition();
  } catch (_) {
    microphoneStream.getTracks().forEach(track => track.stop());
    voiceStartPending = false;
    setVoiceStatus("ساخت سرویس تشخیص گفتار ممکن نشد؛ متن را در کادر وارد کنید.", "warning");
    updateVoiceControls();
    return;
  }
  voiceMicrophoneStream = microphoneStream;
  voiceRecognition = recognition;
  voiceListening = false;
  recognition.lang = "fa-IR";
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  recognition.onresult = event => {
    if (voiceRecognition !== recognition) return;
    const spoken = Array.from(event.results).map(result => result[0]?.transcript || "").filter(Boolean).join(" ").trim();
    const input = dialog.querySelector("#voiceFoodTranscript");
    if (input) input.value = [baseTranscript, spoken].filter(Boolean).join(" ");
    voiceFoods = matchFoodsInVoiceTranscript(input?.value || "");
    renderVoiceFoodReview();
    setVoiceStatus("در حال شنیدن… برای پایان، دکمهٔ پایان گفتار را بزنید.", "listening");
  };
  recognition.onerror = event => {
    if (voiceRecognition !== recognition) return;
    const errors = {
      "not-allowed": "میکروفون باز شد، اما مرورگر شروع تشخیص گفتار را مسدود کرد. پشتیبانی سرویس گفتار مرورگر و تنظیمات حریم خصوصی را بررسی کنید.",
      "service-not-allowed": "مجوز میکروفون دریافت شد، اما سرویس تشخیص گفتار فارسی در این مرورگر در دسترس یا مجاز نیست. مرورگر و سرویس گفتار دستگاه را به‌روز کنید یا متن را دستی وارد کنید.",
      network: "میکروفون مجاز است، اما سرویس تشخیص گفتار به شبکه دسترسی ندارد؛ اتصال اینترنت را بررسی کنید.",
      "no-speech": "گفتاری شنیده نشد؛ دوباره تلاش کنید.",
      "language-not-supported": "تشخیص گفتار فارسی در این مرورگر در دسترس نیست.",
      "audio-capture": "مرورگر نتوانست صدای میکروفون را دریافت کند؛ تنظیمات دستگاه را بررسی کنید.",
    };
    voiceListening = false;
    voiceRecognition = null;
    voiceStartPending = false;
    stopVoiceMicrophone();
    analyzeVoiceTranscript();
    updateVoiceControls();
    setVoiceStatus(errors[event.error] || "تشخیص گفتار متوقف شد؛ می‌توانید دوباره تلاش کنید یا متن را بنویسید.", "warning");
  };
  recognition.onend = () => {
    if (voiceRecognition !== recognition) return;
    voiceRecognition = null;
    voiceListening = false;
    voiceStartPending = false;
    stopVoiceMicrophone();
    analyzeVoiceTranscript(true);
    updateVoiceControls();
  };
  recognition.onstart = () => {
    if (voiceRecognition !== recognition) return;
    voiceStartPending = false;
    voiceListening = true;
    setVoiceStatus("در حال شنیدن… غذاها را همراه مقدارشان بگویید.", "listening");
    updateVoiceControls();
  };
  try {
    const audioTrack = microphoneStream.getAudioTracks()[0];
    if (!audioTrack) throw new Error("No microphone audio track");
    try {
      recognition.start(audioTrack);
    } catch (startError) {
      if (!(startError instanceof TypeError) && startError?.name !== "NotSupportedError") throw startError;
      stopVoiceMicrophone();
      recognition.start();
    }
    voiceStartPending = false;
    voiceListening = true;
    setVoiceStatus("در حال شنیدن… غذاها را همراه مقدارشان بگویید.", "listening");
    updateVoiceControls();
  } catch (_) {
    voiceRecognition = null;
    voiceListening = false;
    voiceStartPending = false;
    stopVoiceMicrophone();
    setVoiceStatus("دسترسی میکروفون فعال است، اما شروع سرویس تشخیص گفتار ممکن نشد. پشتیبانی گفتار فارسی مرورگر را بررسی کنید یا متن را دستی وارد کنید.", "warning");
    updateVoiceControls();
  }
}

function stopVoiceRecognition(abort = false) {
  voiceStartAttempt += 1;
  voiceStartPending = false;
  const recognition = voiceRecognition;
  if (!recognition) {
    voiceListening = false;
    stopVoiceMicrophone();
    updateVoiceControls();
    return;
  }
  if (abort) {
    voiceRecognition = null;
    voiceListening = false;
    try { recognition.abort(); } catch (_) {}
    stopVoiceMicrophone();
    updateVoiceControls();
    return;
  }
  try {
    recognition.stop();
    setVoiceStatus("در حال پایان دادن به گفتار…", "listening");
  } catch (_) {
    voiceRecognition = null;
    voiceListening = false;
    stopVoiceMicrophone();
    updateVoiceControls();
  }
}

function addVoiceFoods() {
  if (voiceListening) {
    showToast("ابتدا گفتار را پایان دهید تا فهرست غذاها کامل شود.");
    return;
  }
  const validFoods = voiceFoods.filter(item => asNumber(item.amount) > 0);
  if (!validFoods.length) {
    showToast("مقدار غذاهای پیدا‌شده را بررسی کنید.");
    return;
  }
  if (!state.entries[selectedDate]) state.entries[selectedDate] = [];
  const createdAt = new Date().toISOString();
  for (const item of validFoods) {
    const food = item.food;
    const grams = Math.max(0, asNumber(item.amount)) * (Number(item.gramsPerUnit) || 1);
    const factor = grams / 100;
    state.entries[selectedDate].push({
      id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      foodId: String(food.id),
      name: String(food.name),
      mealId: activeMeal,
      amount: Math.round(asNumber(item.amount) * 10) / 10,
      unit: String(item.unit || "گرم"),
      calories: Math.round(Math.max(0, foodCalories(food)) * factor),
      protein: Math.round(Math.max(0, asNumber(food.protein)) * factor * 10) / 10,
      carbs: Math.round(Math.max(0, asNumber(food.carbs)) * factor * 10) / 10,
      fat: Math.round(Math.max(0, asNumber(food.fat)) * factor * 10) / 10,
      createdAt,
    });
    state.usage[food.id] = (Number(state.usage[food.id]) || 0) + 1;
  }
  const count = validFoods.length;
  stopVoiceRecognition(true);
  persist();
  dialog.close();
  renderDashboard();
  showToast(`${formatNumber(count)} غذا در ${meals.find(item => item.id === activeMeal)?.title || "وعده"} ثبت شد.`);
}

function openQuickCalorie() {
  pickerReturnState = capturePickerReturnState();
  dialog.classList.remove("picker-dialog");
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

function openPortion(food) {
  pickerReturnState = capturePickerReturnState();
  dialog.classList.remove("picker-dialog");
  selectedFood = food;
  const usesItem = food.unit && food.unit !== "گرم";
  const initialAmount = "";
  dialog.innerHTML = `
    <div class="sheet-content">
      <div class="sheet-header">
        <div class="sheet-title"><span class="sheet-basket"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16l-1 12H5L4 8Zm4 0 4-5 4 5M9 12v4m6-4v4"/></svg></span><div><h2>افزودن ${meals.find(item => item.id === activeMeal)?.title || "غذا"}</h2><p>مقدار مصرف را وارد کنید</p></div></div>
        <button class="close-button" type="button" data-action="back-to-picker" aria-label="بازگشت"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>
      </div>
      <div class="portion-form">
        <div class="selected-food"><h3>${escapeHtml(food.name)}</h3><p>${formatNumber(foodCalories(food))} کالری در ۱۰۰ گرم</p></div>
        <label class="portion-label" for="portionAmount">میزان مصرف</label>
        <div class="portion-controls">
          <button class="stepper-button" type="button" data-action="adjust-portion" data-delta="-1" data-step="10" aria-label="کم کردن">−</button>
          <input id="portionAmount" class="portion-input" type="text" data-numeric-input value="${initialAmount}" placeholder="۰" inputmode="decimal" />
          <button class="stepper-button" type="button" data-action="adjust-portion" data-delta="1" data-step="10" aria-label="زیاد کردن">+</button>
        </div>
        <select id="portionUnit" class="portion-unit" aria-label="واحد مصرف">
          <option value="g" selected>گرم</option>
          ${usesItem ? `<option value="unit">${escapeHtml(food.unit)} (حدود ${formatNumber(food.gramsPerUnit || 1)} گرم)</option>` : ""}
        </select>
        <div class="portion-preview"><span>کالری این مقدار</span><strong id="portionCalories">${formatNumber(foodCalories(food) * initialAmount / 100)} کالری</strong></div>
        <div class="nutrition-preview"><span>پروتئین <b id="portionProtein">${formatNumber(food.protein || 0)} گرم</b></span><span>کربوهیدرات <b id="portionCarbs">${formatNumber(food.carbs || 0)} گرم</b></span><span>چربی <b id="portionFat">${formatNumber(food.fat || 0)} گرم</b></span></div>
        <button class="primary-button" type="button" data-action="save-food-entry">ثبت در ${meals.find(item => item.id === activeMeal)?.title || "وعده"}</button>
      </div>
    </div>`;
  updatePortionSteps();
  updatePortionPreview();
}

function updatePortionSteps() {
  const step = dialog.querySelector("#portionUnit")?.value === "unit" ? 1 : 10;
  dialog.querySelectorAll('[data-action="adjust-portion"]').forEach(button => {
    button.dataset.step = String(step);
  });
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
  const amount = asNumber(dialog.querySelector("#portionAmount")?.value, 0);
  if (amount <= 0) {
    showToast("مقدار مصرف را وارد کنید.");
    dialog.querySelector("#portionAmount")?.focus();
    return;
  }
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

function openEditEntry(entryId) {
  const entry = entriesForSelectedDate().find(item => String(item.id) === String(entryId));
  if (!entry) return;
  dialog.classList.remove("picker-dialog");
  selectedFood = null;
  const quick = entry.quickCalories === true;
  const meal = meals.find(item => item.id === entry.mealId) || meals[0];
  dialog.innerHTML = `
    <div class="sheet-content">
      <div class="sheet-header">
        <div class="sheet-title"><span class="sheet-basket"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16l-1 12H5L4 8Zm4 0 4-5 4 5M9 12v4m6-4v4"/></svg></span><div><h2>ویرایش ${quick ? "ثبت سریع" : "غذا"}</h2><p>وعدهٔ ${meal.title}</p></div></div>
        <button class="close-button" type="button" data-action="close-dialog" aria-label="بستن">×</button>
      </div>
      <form id="editFoodForm" class="custom-form" data-entry-id="${escapeHtml(entry.id)}" data-original-amount="${escapeHtml(entry.amount)}" data-original-calories="${escapeHtml(entry.calories)}" data-original-protein="${escapeHtml(entry.protein)}" data-original-carbs="${escapeHtml(entry.carbs)}" data-original-fat="${escapeHtml(entry.fat)}">
        <label class="custom-field">نام غذا<input name="name" type="text" maxlength="100" required value="${escapeHtml(entry.name)}" /></label>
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
  const editing = Boolean(existingFood);
  const returnAction = editing ? "back-to-custom" : "back-to-picker";
  dialog.innerHTML = `
    <div class="sheet-content">
      <div class="sheet-header">
        <div class="sheet-title"><span class="sheet-basket"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></span><div><h2>${editing ? "ویرایش غذای شخصی" : "ثبت غذای شخصی"}</h2><p>کالری و مقدار هر ۱۰۰ گرم را وارد کنید</p></div></div>
        <button class="close-button" type="button" data-action="${returnAction}" aria-label="بازگشت"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>
      </div>
      <form id="customFoodForm" class="custom-form" ${editing ? `data-food-id="${escapeHtml(existingFood.id)}"` : ""}>
        <label class="custom-field">نام غذا<input name="name" type="text" maxlength="60" required placeholder="مثلا: خوراک خانگی" value="${editing ? escapeHtml(existingFood.name) : ""}" /></label>
        <label class="custom-field">کالری در ۱۰۰ گرم<input name="calories" type="text" data-numeric-input required inputmode="decimal" placeholder="مثلا: ۱۸۰" value="${editing ? escapeHtml(existingFood.calories) : ""}" /></label>
        <div class="custom-macros">
          <label class="custom-field">پروتئین<input name="protein" type="text" data-numeric-input inputmode="decimal" placeholder="گرم" value="${editing ? escapeHtml(existingFood.protein || 0) : ""}" /></label>
          <label class="custom-field">کربوهیدرات<input name="carbs" type="text" data-numeric-input inputmode="decimal" placeholder="گرم" value="${editing ? escapeHtml(existingFood.carbs || 0) : ""}" /></label>
          <label class="custom-field">چربی<input name="fat" type="text" data-numeric-input inputmode="decimal" placeholder="گرم" value="${editing ? escapeHtml(existingFood.fat || 0) : ""}" /></label>
        </div>
        <div class="custom-form-actions"><button class="secondary-button" type="button" data-action="${returnAction}">بازگشت</button><button class="primary-button" type="submit">${editing ? "ذخیره تغییرات" : "ادامه"}</button></div>
      </form>
    </div>`;
  dialog.querySelector("input[name=name]")?.focus();
}

function closeDialog() {
  stopVoiceRecognition(true);
  dialog.close();
  dialog.classList.remove("picker-dialog");
  selectedFood = null;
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
  const payload = {
    app: "karafsak",
    version: 5,
    day: today,
    goal: Number(state.goal) || DEFAULT_GOAL,
    proteinGoal: Number(state.proteinGoal) || DEFAULT_PROTEIN_GOAL,
    carbsGoal: Number(state.carbsGoal) || DEFAULT_CARBS_GOAL,
    fatGoal: Number(state.fatGoal) || DEFAULT_FAT_GOAL,
    backedUpAt: new Date().toISOString(),
    todayEntries: Array.isArray(state.entries[today]) ? state.entries[today] : [],
    todayExercises: Array.isArray(state.exerciseLogs[today]) ? state.exerciseLogs[today] : [],
    favorites: state.favorites,
    customFoods: state.customFoods,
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
  const supportedVersion = payload?.version === 1 || payload?.version === 2 || payload?.version === 3 || payload?.version === 4 || payload?.version === 5;
  const backupGoalValue = Number(payload?.goal);
  const hasBackupGoal = Number.isFinite(backupGoalValue) && backupGoalValue > 0;
  const backupProteinGoalValue = Number(payload?.proteinGoal);
  const hasBackupProteinGoal = Number.isFinite(backupProteinGoalValue) && backupProteinGoalValue > 0;
  const backupCarbsGoalValue = Number(payload?.carbsGoal);
  const hasBackupCarbsGoal = Number.isFinite(backupCarbsGoalValue) && backupCarbsGoalValue > 0;
  const backupFatGoalValue = Number(payload?.fatGoal);
  const hasBackupFatGoal = Number.isFinite(backupFatGoalValue) && backupFatGoalValue > 0;
  const supportedApp = payload?.app === "karafsak" || payload?.app === "seh-lari";
  if (!payload || !supportedApp || !supportedVersion || (payload.version >= 2 && !hasBackupGoal) || (payload.version >= 3 && !hasBackupProteinGoal) || (payload.version >= 4 && (!hasBackupCarbsGoal || !hasBackupFatGoal)) || (payload.version >= 5 && !Array.isArray(payload.todayExercises)) || !Array.isArray(payload.todayEntries) || !Array.isArray(payload.favorites) || !Array.isArray(payload.customFoods)) {
    throw new Error("فایل پشتیبان معتبر نیست.");
  }
  const today = localDateKey(new Date());
  const restoredGoal = hasBackupGoal ? Math.min(99999, Math.round(backupGoalValue)) : state.goal;
  const restoredProteinGoal = hasBackupProteinGoal ? Math.min(9999, backupProteinGoalValue) : state.proteinGoal;
  const restoredCarbsGoal = hasBackupCarbsGoal ? Math.min(9999, backupCarbsGoalValue) : state.carbsGoal;
  const restoredFatGoal = hasBackupFatGoal ? Math.min(9999, backupFatGoalValue) : state.fatGoal;
  const includedGoals = [hasBackupGoal && "هدف کالری", hasBackupProteinGoal && "هدف پروتئین", hasBackupCarbsGoal && "هدف کربوهیدرات", hasBackupFatGoal && "هدف چربی"].filter(Boolean);
  const goalNotice = includedGoals.length ? `${includedGoals.join(" و ")} از فایل بازیابی می‌شود.` : "هدف‌های فعلی حفظ می‌شوند.";
  const backupDay = /^\d{4}-\d{2}-\d{2}$/.test(String(payload.day || "")) ? payload.day : "نامشخص";
  const entries = payload.todayEntries.map((entry, index) => {
    if (!entry || typeof entry !== "object" || !String(entry.name || "").trim() || !Number.isFinite(Number(entry.calories))) return null;
    const mealId = meals.some(meal => meal.id === entry.mealId) ? entry.mealId : meals[0].id;
    return {
      id: String(entry.id || `restored-${Date.now()}-${index}`),
      foodId: String(entry.foodId || "restored-food"),
      name: String(entry.name).trim().slice(0, 100),
      mealId,
      amount: Math.max(0, asNumber(entry.amount)),
      unit: String(entry.unit || "گرم").slice(0, 40),
      calories: Math.max(0, Math.round(asNumber(entry.calories))),
      protein: Math.max(0, asNumber(entry.protein)),
      carbs: Math.max(0, asNumber(entry.carbs)),
      fat: Math.max(0, asNumber(entry.fat)),
      quickCalories: entry.quickCalories === true,
      createdAt: typeof entry.createdAt === "string" ? entry.createdAt : new Date().toISOString(),
    };
  }).filter(Boolean);
  const exercises = payload.version >= 5 ? payload.todayExercises.map((item, index) => {
    if (!item || typeof item !== "object" || !String(item.title || "").trim() || !Number.isFinite(Number(item.calories)) || Number(item.calories) <= 0) return null;
    return {
      id: String(item.id || `restored-exercise-${Date.now()}-${index}`),
      title: String(item.title).trim().slice(0, 80),
      calories: Math.min(99999, Math.round(asNumber(item.calories))),
      createdAt: typeof item.createdAt === "string" ? item.createdAt : new Date().toISOString(),
    };
  }).filter(Boolean) : null;
  const favorites = [...new Set(payload.favorites.filter(id => typeof id === "string" && id.trim()).map(id => id.trim()))];
  const customFoods = payload.customFoods.filter(food => food && typeof food === "object" && String(food.id || "").trim() && String(food.name || "").trim()).map(food => ({
    id: String(food.id),
    name: String(food.name).trim().slice(0, 60),
    categoryId: "custom",
    calories: Math.max(0, asNumber(food.calories)),
    protein: Math.max(0, asNumber(food.protein)),
    carbs: Math.max(0, asNumber(food.carbs)),
    fat: Math.max(0, asNumber(food.fat)),
    unit: "گرم",
    gramsPerUnit: 1,
    custom: true,
  }));
  const exerciseNotice = exercises ? "فعالیت‌های ورزشی امروز هم از فایل بازیابی می‌شوند." : "فعالیت‌های ورزشی فعلی بدون تغییر می‌مانند.";
  const message = `پشتیبان ${backupDay} برای امروز بازیابی می‌شود. غذاهای امروز، پرتکرارها و غذاهای شخصی فعلی جایگزین می‌شوند؛ ${exerciseNotice} ${goalNotice} غذاهای روزهای دیگر حفظ می‌شوند. ادامه می‌دهید؟`;
  if (!window.confirm(message)) return false;
  state.entries[today] = entries;
  if (exercises) state.exerciseLogs[today] = exercises;
  state.favorites = favorites;
  state.customFoods = customFoods;
  state.goal = restoredGoal;
  state.proteinGoal = restoredProteinGoal;
  state.carbsGoal = restoredCarbsGoal;
  state.fatGoal = restoredFatGoal;
  selectedDate = today;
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
  if (action === "open-voice-food") openVoiceFoodLogging();
  if (action === "start-voice-recognition") startVoiceRecognition();
  if (action === "stop-voice-recognition") stopVoiceRecognition();
  if (action === "analyze-voice-transcript") analyzeVoiceTranscript();
  if (action === "add-voice-foods") addVoiceFoods();
  if (action === "remove-voice-food") {
    const index = Number(target.dataset.index);
    if (Number.isInteger(index) && index >= 0 && index < voiceFoods.length) {
      voiceFoods.splice(index, 1);
      renderVoiceFoodReview();
    }
  }
  if (action === "adjust-voice-amount") {
    const index = Number(target.dataset.index);
    const item = voiceFoods[index];
    if (!item) return;
    const input = dialog.querySelector(`[data-voice-amount="${index}"]`);
    const step = item.unit === "گرم" ? 10 : 1;
    const nextAmount = Math.max(0, asNumber(input?.value) + Number(target.dataset.delta) * step);
    item.amount = nextAmount;
    item.estimated = false;
    if (input) input.value = nextAmount ? String(nextAmount) : "";
    updateVoiceFoodNumbers();
  }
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
    const step = dialog.querySelector("#portionUnit")?.value === "unit" ? 1 : 10;
    const nextAmount = Math.max(0, asNumber(input.value) + Number(target.dataset.delta) * step);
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
  if (event.target.id === "voiceFoodTranscript") analyzeVoiceTranscript();
  if (event.target.hasAttribute("data-voice-amount")) {
    const index = Number(event.target.dataset.voiceAmount);
    const item = voiceFoods[index];
    if (item) {
      item.amount = Math.max(0, asNumber(event.target.value));
      item.estimated = false;
      updateVoiceFoodNumbers();
    }
  }
});

document.addEventListener("change", event => {
  if (event.target.id === "portionUnit") {
    updatePortionSteps();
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
  const foodData = {
    name: String(form.get("name") || "").trim(),
    categoryId: "custom",
    calories: Math.max(0, asNumber(form.get("calories"))),
    protein: Math.max(0, asNumber(form.get("protein"))),
    carbs: Math.max(0, asNumber(form.get("carbs"))),
    fat: Math.max(0, asNumber(form.get("fat"))),
    unit: "گرم",
    gramsPerUnit: 1,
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
  stopVoiceRecognition(true);
  voiceFoods = [];
  pickerReturnState = null;
  selectedFood = null;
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
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js?v=2026-1201-42").catch(() => {}));
}

applyPalette(activePalette);
applyTheme(activeTheme);
document.getElementById("appVersion").textContent = APP_VERSION;
renderDashboard();
initializeCatalog().then(() => {
  if (dialog.open && dialog.querySelector("#catalogContent")) renderCatalogContent();
});
