"use strict";

const NUMBER_WORDS = new Map(Object.entries({
  "صفر": 0, "یک": 1, "یه": 1, "یکی": 1, "دو": 2, "سه": 3, "چهار": 4, "پنج": 5,
  "شش": 6, "شیش": 6, "هفت": 7, "هشت": 8, "نه": 9, "ده": 10,
  "یازده": 11, "دوازده": 12, "سیزده": 13, "چهارده": 14, "پانزده": 15, "شانزده": 16,
  "هفده": 17, "هجده": 18, "نوزده": 19, "بیست": 20, "سی": 30, "چهل": 40,
  "پنجاه": 50, "شصت": 60, "هفتاد": 70, "هشتاد": 80, "نود": 90,
  "صد": 100, "دویست": 200, "سیصد": 300, "چهارصد": 400, "پانصد": 500,
  "ششصد": 600, "هفتصد": 700, "هشتصد": 800, "نهصد": 900, "هزار": 1000,
  "نیم": 0.5, "نصف": 0.5,
}));

const UNIT_PHRASES = [
  ["میلی", "گرم", "mg"], ["میلی", "لیتر", "ml"], ["کیلو", "گرم", "kg"],
  ["قاشق", "غذاخوری", "tablespoon"], ["قاشق", "مرباخوری", "dessertspoon"],
  ["قاشق", "چای", "خوری", "teaspoon"], ["قاشق", "چایخوری", "teaspoon"],
  ["عدد", "متوسط", "count"], ["قوطی", "کبریت", "matchbox"], ["کف", "دست", "palm"],
  ["عدد", "count"], ["دانه", "count"], ["تا", "count"], ["گرم", "g"], ["کیلوگرم", "kg"], ["کیلو", "kg"],
  ["لیتر", "l"], ["میلیلیتر", "ml"], ["میلی", "لیتری", "ml"], ["میلی", "لیتر", "ml"],
  ["قاشق", "tbsp"], ["لیوان", "cup"], ["پیمانه", "measure"], ["فنجان", "cup"],
  ["کاسه", "bowl"], ["بشقاب", "plate"], ["تکه", "piece"], ["قطعه", "piece"],
  ["برش", "slice"], ["ورق", "slice"], ["ملاقه", "ladle"], ["سیخ", "skewer"],
  ["پرس", "serving"], ["مشت", "handful"], ["حبه", "clove"], ["حلقه", "ring"],
].sort((a, b) => b.length - a.length);

const UNIT_SUFFIXES_TO_REMOVE = [
  "بدون پوست و استخوان", "بدون پوست", "با پوست", "سرخ شده", "آب پز", "آبپز",
  "گریل شده", "کبابی", "بریان شده", "سوخاری", "بخارپز", "پخته", "خام",
  "کم چرب", "پرچرب", "کم نمک", "بدون نمک", "تازه",
];

const GENERIC_FOOD_WORDS = new Set([
  "و", "با", "بدون", "خام", "پخته", "آب", "آبپز", "سرخ", "شده", "گریل", "کبابی",
  "سوخاری", "بخارپز", "کم", "پر", "چرب", "نمک", "تازه", "عدد", "متوسط", "بزرگ", "کوچک",
  ...NUMBER_WORDS.keys(),
]);

const PREFIX_SPLIT_RE = /[،,؛;()\[\]{}]/u;
const WORD_RE = /[\p{L}\p{N}]+(?:\.[\p{N}]+)?/gu;

export function normalizeFoodSpeechText(value) {
  return String(value ?? "")
    .replace(/[۰-۹]/g, digit => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, digit => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/٫/g, ".")
    .replace(/٬/g, "")
    .replace(/[ك]/g, "ک")
    .replace(/[يى]/g, "ی")
    .replace(/ۀ/g, "ه")
    .replace(/[\u200c\u200f\u202a-\u202e\u0640]/g, " ")
    .replace(/[ًٌٍَُِّْ]/g, "")
    .toLocaleLowerCase("fa-IR")
    .replace(/[^\p{L}\p{N}.]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function foodNameVariants(value) {
  const raw = String(value ?? "").replace(/\(حرام در اسلام\)/g, "");
  const variants = new Set();
  const add = text => {
    const normalized = normalizeFoodSpeechText(text);
    if (normalized.length >= 2) variants.add(normalized);
  };

  add(raw);
  const firstPart = raw.split(PREFIX_SPLIT_RE)[0];
  add(firstPart);
  let reduced = normalizeFoodSpeechText(firstPart);
  add(reduced);
  let changed = true;
  while (changed) {
    changed = false;
    for (const suffix of UNIT_SUFFIXES_TO_REMOVE) {
      const normalizedSuffix = normalizeFoodSpeechText(suffix);
      if (reduced.endsWith(` ${normalizedSuffix}`)) {
        reduced = reduced.slice(0, -(normalizedSuffix.length + 1)).trim();
        add(reduced);
        changed = true;
        break;
      }
    }
  }

  const tokens = normalizeFoodSpeechText(firstPart).split(" ").filter(Boolean);
  for (let count = 1; count <= Math.min(3, tokens.length); count += 1) add(tokens.slice(0, count).join(" "));
  for (const token of tokens) {
    if (token.length >= 3 && !GENERIC_FOOD_WORDS.has(token)) add(token);
  }
  for (let start = 1; start < tokens.length; start += 1) {
    for (let count = 2; count <= 3 && start + count <= tokens.length; count += 1) {
      add(tokens.slice(start, start + count).join(" "));
    }
  }
  const reducedTokens = reduced.split(" ").filter(Boolean);
  if (reducedTokens.length === 1) add(reduced);
  return [...variants];
}

function findOccurrences(text, phrase) {
  const found = [];
  let index = text.indexOf(phrase);
  while (index >= 0) {
    const end = index + phrase.length;
    const before = index > 0 ? text[index - 1] : "";
    const after = end < text.length ? text[end] : "";
    const beforeIsWord = before && /[\p{L}\p{N}]/u.test(before);
    const afterIsWord = after && /[\p{L}\p{N}]/u.test(after);
    if (!beforeIsWord && !afterIsWord) found.push({ start: index, end });
    index = text.indexOf(phrase, index + 1);
  }
  return found;
}

function matchUnit(tokens, index) {
  for (const [phrase, key] of UNIT_PHRASES) {
    if (phrase.every((token, offset) => tokens[index + offset]?.value === token)) {
      return { key, endIndex: index + phrase.length };
    }
  }
  return null;
}

function parseNumberAt(tokens, index) {
  const token = tokens[index]?.value;
  if (!token) return null;
  if (/^\d+(?:\.\d+)?$/u.test(token)) {
    return { amount: Number(token), endIndex: index + 1 };
  }
  if (!NUMBER_WORDS.has(token)) return null;

  const words = [];
  let cursor = index;
  while (cursor < tokens.length && cursor - index < 8) {
    const current = tokens[cursor].value;
    if (NUMBER_WORDS.has(current)) {
      words.push(current);
      cursor += 1;
      continue;
    }
    if (current === "و" && NUMBER_WORDS.has(tokens[cursor + 1]?.value)) {
      words.push(current, tokens[cursor + 1].value);
      cursor += 2;
      continue;
    }
    break;
  }

  let total = 0;
  let group = 0;
  for (const word of words) {
    if (word === "و") continue;
    const value = NUMBER_WORDS.get(word);
    if (value === 1000) {
      total += (group || 1) * 1000;
      group = 0;
    } else {
      group += value;
    }
  }
  return { amount: total + group, endIndex: cursor };
}

function extractQuantities(text) {
  const tokens = [...text.matchAll(WORD_RE)].map(match => ({ value: match[0], start: match.index, end: match.index + match[0].length }));
  const quantities = [];
  for (let index = 0; index < tokens.length;) {
    const number = parseNumberAt(tokens, index);
    if (!number || !Number.isFinite(number.amount)) {
      index += 1;
      continue;
    }
    const numberStart = tokens[index].start;
    const numberEnd = tokens[number.endIndex - 1].end;
    const unit = matchUnit(tokens, number.endIndex);
    const end = unit ? tokens[unit.endIndex - 1].end : numberEnd;
    quantities.push({ start: numberStart, end, amount: number.amount, unit: unit?.key || null });
    index = unit?.endIndex || number.endIndex;
  }
  return quantities;
}

function candidateScore(food, alias, text, nearbyText, options) {
  const fullName = normalizeFoodSpeechText(food.name);
  const firstPart = normalizeFoodSpeechText(String(food.name).split(PREFIX_SPLIT_RE)[0]);
  let score = 0;
  if (fullName === alias) score += 110;
  else if (firstPart === alias) score += 95;
  else if (nearbyText.includes(fullName)) score += 85;
  else if (nearbyText.includes(firstPart)) score += 75;
  else if (fullName.includes(` ${alias} `) || fullName.startsWith(`${alias} `) || fullName.endsWith(` ${alias}`)) score += 40;
  else if (firstPart.includes(` ${alias} `) || firstPart.startsWith(`${alias} `) || firstPart.endsWith(` ${alias}`)) score += 35;
  else score += 10;

  if (options.favorites?.includes(String(food.id))) score += 7;
  score += Math.min(4, Math.log2((Number(options.usage?.[food.id]) || 0) + 1));
  const preparationCues = [
    ["آب پز", "پخته", "آبپز"], ["سرخ شده", "نیمرو"], ["گریل", "کبابی", "بریان"],
    ["سوخاری"], ["خام"],
  ];
  for (const cues of preparationCues) {
    const heard = cues.some(cue => nearbyText.includes(normalizeFoodSpeechText(cue)));
    const candidateHas = cues.some(cue => fullName.includes(normalizeFoodSpeechText(cue)));
    if (heard && candidateHas) score += 18;
    else if (heard && !candidateHas) score -= 18;
  }
  return score;
}

function unitMatchesFoodUnit(unitKey, foodUnit) {
  const unit = normalizeFoodSpeechText(foodUnit);
  if (!unit || unit === "گرم") return false;
  const matches = {
    count: ["عدد", "دانه"], tablespoon: ["قاشق غذاخوری", "قاشق"], dessertspoon: ["قاشق مرباخوری"],
    teaspoon: ["قاشق چای خوری", "قاشق چایخوری"], cup: ["لیوان", "فنجان"], measure: ["پیمانه"],
    bowl: ["کاسه"], plate: ["بشقاب"], piece: ["تکه", "قطعه"], slice: ["برش", "ورق"],
    palm: ["کف دست"], ladle: ["ملاقه"], skewer: ["سیخ"], serving: ["پرس"],
    handful: ["مشت"], clove: ["حبه"], ring: ["حلقه"], matchbox: ["قوطی کبریت"],
  };
  return (matches[unitKey] || []).some(label => unit.includes(normalizeFoodSpeechText(label)));
}

function resolveAmount(food, quantity) {
  if (!quantity) return { amount: 0, unitMode: "g", warning: "مقدار در گفتار مشخص نشد؛ مقدار را وارد کن." };
  if (!quantity.unit) {
    if (quantity.amount <= 5 && food.unit && food.unit !== "گرم") {
      return { amount: quantity.amount, unitMode: "unit", warning: `واحد گفته نشد؛ مقدار بر اساس «${food.unit}» این غذا در نظر گرفته شد.` };
    }
    return { amount: quantity.amount, unitMode: "g", warning: "واحد گفته نشد؛ مقدار به‌عنوان گرم در نظر گرفته شد." };
  }

  if (quantity.unit === "g") return { amount: quantity.amount, unitMode: "g", warning: "" };
  if (quantity.unit === "kg") return { amount: quantity.amount * 1000, unitMode: "g", warning: "" };
  if (quantity.unit === "mg") return { amount: quantity.amount / 1000, unitMode: "g", warning: "" };
  if (quantity.unit === "ml") return { amount: quantity.amount, unitMode: "g", warning: "میلی‌لیتر تقریباً برابر گرم در نظر گرفته شد." };
  if (unitMatchesFoodUnit(quantity.unit, food.unit)) return { amount: quantity.amount, unitMode: "unit", warning: "" };

  const approximateGrams = { tablespoon: 15, dessertspoon: 10, teaspoon: 5, cup: 240, measure: 240 };
  if (approximateGrams[quantity.unit]) {
    return {
      amount: quantity.amount * approximateGrams[quantity.unit],
      unitMode: "g",
      warning: `هر واحد «${quantity.unit === "cup" ? "لیوان" : quantity.unit === "teaspoon" ? "قاشق چای‌خوری" : "قاشق"}» با مقدار تقریبی به گرم تبدیل شد.`,
    };
  }
  return { amount: 0, unitMode: "g", warning: "واحد گفته‌شده با واحد این غذا قابل‌تبدیل نبود؛ مقدار و واحد را بررسی کن." };
}

export function parseFoodTranscript(transcript, foodList, options = {}) {
  const text = normalizeFoodSpeechText(transcript);
  if (!text || !Array.isArray(foodList) || !foodList.length) return [];

  const aliases = new Map();
  for (const food of foodList) {
    if (!food?.id || !food?.name) continue;
    for (const alias of foodNameVariants(food.name)) {
      if (!aliases.has(alias)) aliases.set(alias, []);
      aliases.get(alias).push(food);
    }
  }

  const rawMatches = [];
  for (const [alias, foods] of aliases) {
    for (const occurrence of findOccurrences(text, alias)) {
      const contextStart = Math.max(0, occurrence.start - 28);
      const contextEnd = Math.min(text.length, occurrence.end + 28);
      const nearbyText = text.slice(contextStart, contextEnd);
      const candidates = [...new Map(foods.map(food => [String(food.id), food])).values()]
        .map(food => ({ food, score: candidateScore(food, alias, text, nearbyText, options) }))
        .sort((a, b) => b.score - a.score || foodNameCollatorFallback(a.food.name, b.food.name))
        .slice(0, 12)
        .map(item => item.food);
      if (candidates.length) rawMatches.push({ ...occurrence, alias, candidates });
    }
  }

  rawMatches.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));
  const matches = [];
  for (const match of rawMatches) {
    const overlaps = matches.some(existing => match.start < existing.end && match.end > existing.start);
    if (!overlaps) matches.push(match);
  }
  matches.sort((a, b) => a.start - b.start);

  const quantities = extractQuantities(text);
  const pairs = [];
  for (let foodIndex = 0; foodIndex < matches.length; foodIndex += 1) {
    for (let quantityIndex = 0; quantityIndex < quantities.length; quantityIndex += 1) {
      const foodMatch = matches[foodIndex];
      const quantity = quantities[quantityIndex];
      const distance = quantity.end <= foodMatch.start ? foodMatch.start - quantity.end
        : quantity.start >= foodMatch.end ? quantity.start - foodMatch.end
          : 0;
      if (distance <= 42) pairs.push({ foodIndex, quantityIndex, distance });
    }
  }
  pairs.sort((a, b) => a.distance - b.distance);
  const assignedQuantities = new Map();
  const usedQuantities = new Set();
  for (const pair of pairs) {
    if (assignedQuantities.has(pair.foodIndex) || usedQuantities.has(pair.quantityIndex)) continue;
    assignedQuantities.set(pair.foodIndex, quantities[pair.quantityIndex]);
    usedQuantities.add(pair.quantityIndex);
  }

  return matches.slice(0, 12).map((match, index) => {
    const food = match.candidates[0];
    const quantity = assignedQuantities.get(index) || null;
    const amount = resolveAmount(food, quantity);
    return {
      id: `voice-food-${index}-${match.start}`,
      phrase: match.alias,
      food,
      candidates: match.candidates,
      amount: amount.amount,
      unitMode: amount.unitMode,
      warning: amount.warning,
    };
  });
}

function foodNameCollatorFallback(first, second) {
  return String(first).localeCompare(String(second), "fa-IR", { numeric: true, sensitivity: "base" });
}
