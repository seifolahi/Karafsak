#!/usr/bin/env python3
"""Assign practical, approximate household portions to the Karafs food catalog."""

import json
import re
import unicodedata
from pathlib import Path


CATALOG = Path(__file__).resolve().parents[1] / "food-catalog.json"


def norm(value):
    value = unicodedata.normalize("NFKC", str(value or ""))
    value = value.translate(str.maketrans({"ي": "ی", "ى": "ی", "ك": "ک", "ۀ": "ه"}))
    value = value.replace("\u200c", " ").replace("\u200f", " ").replace("\u200b", "")
    value = "".join(ch for ch in value if not unicodedata.combining(ch))
    return re.sub(r"\s+", " ", value).strip().lower()


def portion(unit, grams):
    return {"unit": unit, "gramsPerUnit": grams}


def assign(food, category_names):
    name = norm(food.get("name"))
    cats = {norm(value) for value in category_names}
    def has(*terms):
        for term in terms:
            match = norm(term)
            if term.endswith(" "):
                match += " "
            if term.startswith(" "):
                match = " " + match
            if match in name:
                return True
        return False
    starts = lambda *terms: any(name.startswith(norm(term)) for term in terms)
    in_cat = lambda *terms: any(norm(term) in cat for cat in cats for term in terms)

    # Sauces and dips need their own small serving even when their name includes
    # salad, sandwich, rice or another complete dish.
    if starts("سس ", "سس", "چاشنی "):
        return portion("قاشق غذاخوری", 15)
    if starts("دیپ "):
        return portion("قاشق غذاخوری", 30)

    # Mixed meals first, so ingredient words such as chicken or egg do not turn
    # a salad, sandwich or stew into a single ingredient portion.
    if starts("سالاد") or (in_cat("سالاد") and not has("ساندویچ")):
        return portion("کاسه", 200)
    if starts("ساندویچ") or in_cat("ساندویچ"):
        return portion("عدد", 250)
    if has("لقمه") and not has("شکلات", "کیک", "بیسکویت", "شیرینی", "پشمک"):
        return portion("عدد", 100)
    if starts("سوپ", "آش ") or has("آبگوشت", "حلیم"):
        return portion("کاسه", 250)
    if has("خورشت", "قورمه سبزی", "قلیه ماهی", "قیمه"):
        return portion("ملاقه", 150)
    if starts("خوراک "):
        return portion("کاسه", 220)
    if starts("ترشی"):
        return portion("قاشق غذاخوری", 20)
    if has("دلمه"):
        return portion("عدد", 80)
    if has("لازانیا", "بریانی"):
        return portion("برش", 180)
    if has("موساکا"):
        return portion("پرس متوسط", 250)
    if has("ته چین"):
        return portion("برش", 180)
    if has("کتلت"):
        return portion("عدد", 80)
    if has("کوکو"):
        return portion("برش", 80)

    if has("پنیر پیتزا") and not starts("پیتزا"):
        return portion("قوطی کبریت", 30)
    if has("پیتزا"):
        return portion("برش", 100)
    if has("ناگت"):
        return portion("عدد", 25)
    if has("فلافل"):
        return portion("عدد", 40)
    if has("سیب زمینی سرخ کرده", "فرنچ فرای"):
        return portion("کاسه", 120)
    if has("قارچ سوخاری", "قارچ برگر"):
        return portion("عدد", 18)
    if has("برگر"):
        return portion("عدد", 150)

    if starts("پودر پروتئین", "پودر مکمل پروتئین", "پروتئین whey", "whey protein powder"):
        return portion("اسکوپ", 25)
    if has("پروتئین بار", "بار پروتئین", "protein bar"):
        return portion("عدد", 45)
    if has("مخلوط زرده"):
        return portion("کاسه", 150)

    if has("روغن ماهی", "روغن جگر"):
        return portion("قاشق چای‌خوری", 5)
    if starts("روغن ") or has("روغن حیوانی", "روغن کره"):
        return portion("قاشق غذاخوری", 14)

    # Rice and pilaf are easiest to estimate by spoon, as requested. Dry rice
    # and rice flour use a cup instead of a cooked-food spoon.
    if has("شیر برنج"):
        return portion("کاسه", 200)
    if has("آرد برنج", "نشاسته برنج"):
        return portion("پیمانه", 120)
    if has("سبوس برنج"):
        return portion("قاشق غذاخوری", 10)
    if "پلوها" in cats or has("پلو"):
        return portion("قاشق غذاخوری", 20)
    if has("برنج") and in_cat("پلو", "غلات"):
        if has("خام", "خشک"):
            return portion("پیمانه", 180)
        return portion("قاشق غذاخوری", 20)

    if has("ماکارونی", "پاستا", "نودل", "رشته فرنگی"):
        if has("خام", "خشک"):
            return portion("پیمانه", 70)
        return portion("کاسه", 220)

    # Portion-specific ingredients.
    if has("پودر تخم مرغ"):
        return portion("قاشق غذاخوری", 10)
    if has("سفیده تخم مرغ"):
        return portion("عدد", 33)
    if has("زرده تخم مرغ"):
        return portion("عدد", 17)
    if has("تخم مرغ", "تخممرغ") and not has("پودر"):
        return portion("عدد", 50)

    if has("کره بادام", "کره پسته", "کره فندق", "کره کنجد", "کره مغز", "ارده", "کرم کنجد", "کرم کاکائو"):
        return portion("قاشق غذاخوری", 16)
    if starts("کره", "مارگارین"):
        return portion("قاشق چای‌خوری", 5)

    # Drinks, including soy milk and juice products stored in another category.
    if has("آبغوره", "آب لیمو", "آبلیمو"):
        return portion("قاشق غذاخوری", 15)
    if has("قهوه فوری", "نسکافه", "پودر قهوه"):
        return portion("قاشق چای‌خوری", 2)
    if has("اسپرسو"):
        return portion("فنجان", 30)
    if has("چای سرد"):
        return portion("لیوان", 240)
    if has("چای", "قهوه", "دمنوش", "کاپوچینو", "لاته", "موکا"):
        return portion("فنجان", 150)
    if has("نوشابه") and has("قوطی"):
        return portion("قوطی", 330)
    if has("نوشابه") and has("بطری"):
        return portion("بطری", 500)
    if in_cat("نوشیدنی") or has("آب ", "آبمیوه", "آبميوه", "شربت", "نوشیدنی", "اسموتی", "دوغ", "شیر سویا", "شیرکاکائو", "شیر کاکائو"):
        return portion("لیوان", 240)

    # Dairy and frozen desserts.
    if has("بستنی", "یخمک", "یخی") and (has("بستنی", "یخمک", "یخی") or in_cat("شیرینی")):
        return portion("اسکوپ", 60)
    if has("پنیر"):
        if has("ورقه ای", "ورقه‌ای", "ورقی"):
            return portion("ورق", 20)
        return portion("قوطی کبریت", 30)
    if has("توفو"):
        return portion("قوطی کبریت", 30)
    if has("ماست", "دوغ"):
        return portion("کاسه", 200) if has("ماست") else portion("لیوان", 240)
    if has("شیر ", "شیرخام", "شیر پر", "شیر کم", "شیر سویا", "شیرکاکائو", "شیر کاکائو"):
        return portion("لیوان", 240)
    if has("خامه"):
        return portion("قاشق غذاخوری", 20)

    # Smaller sweet servings. Handle drinks and dairy above, then classify by
    # the form that people naturally count or spoon.
    if has("پشمک"):
        return portion("مشت کوچک", 15)
    if has("بستنی"):
        return portion("اسکوپ", 60)
    if has("ژله"):
        return portion("کاسه", 150)
    if has("پودینگ", "فرنی", "پاناکوتا", "دسر"):
        return portion("کاسه", 150)
    if has("شکلات"):
        return portion("تکه", 10)
    if has("آدامس"):
        return portion("عدد", 2)
    if has("آبنبات", "نبات", "شکر پنیر", "پاستیل", "تافی"):
        return portion("عدد", 5)
    if has("حلوا"):
        return portion("قاشق غذاخوری", 20)
    if has("باقلوا"):
        return portion("تکه", 30)
    if has("بیسکویت", "بیسکوییت", "ویفر", "کوکی", "کراکر"):
        return portion("عدد", 15)
    if has("پای ", "اشترودل"):
        return portion("برش", 80)
    if has("کیک", "مافین", "کاپ کیک", "کروسان", "تارت", "وافل", "براونی", "شیرینی"):
        return portion("برش", 80) if has("کیک", "براونی", "تارت") else portion("عدد", 60)
    if has("شکر"):
        return portion("قاشق چای‌خوری", 4)
    if has("عسل", "مربا", "شیره"):
        return portion("قاشق غذاخوری", 20)
    if in_cat("شیرینی"):
        return portion("تکه", 30)

    # Spreads, bars, nuts and seeds.
    if has("پودر نارگیل", "نارگیل خشک"):
        return portion("قاشق غذاخوری", 7)
    if has("نارگیل"):
        return portion("لیوان خردشده", 100)
    if has("تخمه", "کنجد", "چیا", "تخم شربتی"):
        return portion("قاشق غذاخوری", 12)
    if has("آجیل", "مغز مخلوط"):
        return portion("مشت کوچک", 30)
    if in_cat("مغزها") or has("بادام", "پسته", "گردو", "فندق", "بادام زمینی", "بادام هندی", "بلوط"):
        if has("گردو"):
            return portion("نصف گردو", 4)
        if has("پسته"):
            return portion("عدد", 0.7)
        if has("بادام هندی", "فندق", "بلوط"):
            return portion("عدد", 1.5 if not has("بلوط") else 20)
        if has("بادام"):
            return portion("عدد", 1.2)
        return portion("عدد", 1)

    # Common protein portions.
    if has("کالباس", "ژامبون", "بیکن", "پپرونی"):
        return portion("ورق", 20)
    if has("تن ماهی"):
        return portion("قوطی", 180)
    if has("میگو"):
        return portion("عدد", 15)
    if has("ماهی", "سالمون", "تیلاپیا"):
        return portion("فیله", 120)
    if has("سوسیس"):
        return portion("عدد", 60)
    if has("کباب"):
        return portion("سیخ", 100)
    if in_cat("گوشت"):
        if has("مرغ", "بوقلمون"):
            return portion("تکه", 120)
        return portion("کف دست", 100)

    # Vegetables are checked before fruit because some produce catalogs group
    # tomato and eggplant with fruit. Powdered vegetables stay spoon-sized.
    if has("پودر ") and (in_cat("سبزیجات", "ادویه") or has("پیاز", "سیر", "گوجه")):
        return portion("قاشق چای‌خوری", 3)
    if has("مخلوط سبزیجات", "سبزیجات گریل", "سبزیجات بخارپز"):
        return portion("لیوان", 150)
    if has("بادمجان"):
        return portion("عدد متوسط", 250)
    if has("گوجه") and (in_cat("سبزیجات", "میوه") or has("گوجه‌فرنگی", "گوجه فرنگی")):
        return portion("عدد متوسط", 120)
    if in_cat("سبزیجات"):
        if has("جعفری", "اسفناج", "کاهو", "ریحان", "شوید", "گشنیز", "تره", "سبزی خوردن", "آویشن تازه"):
            return portion("لیوان خردشده", 35)
        if has("پیاز"):
            return portion("عدد متوسط", 110)
        if has("خیار"):
            return portion("عدد متوسط", 150)
        if has("قارچ"):
            return portion("لیوان خردشده", 70)
        if has("کرفس"):
            return portion("ساقه", 40)
        if has("کدو"):
            return portion("عدد متوسط", 180)
        if has("سیب زمینی"):
            return portion("عدد متوسط", 150)
        return portion("لیوان خردشده", 100)

    # Fresh and dried fruit.
    if has("پودر نارگیل"):
        return portion("قاشق غذاخوری", 7)
    if has("آب ", "آبمیوه", "شربت"):
        return portion("لیوان", 240)
    if has("کشمش", "مویز", "توت خشک", "بلوبری خشک", "کرنبری خشک"):
        return portion("قاشق غذاخوری", 10)
    if has("برگه", "خشک") and in_cat("میوه", "تنقلات"):
        return portion("عدد", 10)
    if has("انار"):
        return portion("لیوان دانه", 150)
    if has("هندوانه", "طالبی", "خربزه"):
        return portion("قاچ متوسط", 200)
    if has("تمشک", "توت فرنگی", "توت‌فرنگی", "شاه توت", "شاتوت", "بلوبری", "زغال اخته", "انگور", "گیلاس", "آلبالو"):
        return portion("لیوان", 150)
    if has("نارنگی", "کامکوات"):
        return portion("عدد متوسط", 90)
    if has("سیب") and not has("سیب زمینی"):
        return portion("عدد متوسط", 180)
    if has("موز"):
        return portion("عدد متوسط", 120)
    if has("پرتقال", "گریپ فروت"):
        return portion("عدد متوسط", 150)
    if has("آووکادو"):
        return portion("نصف عدد", 70)
    if in_cat("میوه"):
        return portion("عدد متوسط", 150)

    # Remaining category-guided defaults cover the long tail without leaving
    # any catalog food on grams-only entry.
    if in_cat("حبوبات"):
        return portion("کاسه", 180) if has("پخته", "کنسرو", "خوراک") else portion("پیمانه", 180)
    if in_cat("نان و غلات"):
        if has("تست", "لواش", "ورق"):
            return portion("ورق", 25)
        if has("نان"):
            return portion("کف دست", 35)
        return portion("پیمانه", 100)
    if in_cat("نوشیدنی"):
        return portion("لیوان", 240)
    if in_cat("ادویه"):
        return portion("قاشق چای‌خوری", 3)
    if in_cat("تنقلات"):
        return portion("مشت کوچک", 30)
    if in_cat("گوشت"):
        return portion("کف دست", 100)
    return portion("پرس متوسط", 150)


def main():
    payload = json.loads(CATALOG.read_text(encoding="utf-8"))
    categories = {item["id"]: item["name"] for item in payload["categories"]}
    for food in payload["foods"]:
        category_names = [categories.get(cid, "") for cid in food.get("categoryIds", [])]
        food.update(assign(food, category_names))
    CATALOG.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Assigned household portions to {len(payload['foods'])} foods.")


if __name__ == "__main__":
    main()
