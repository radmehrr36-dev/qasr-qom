(function () {
  "use strict";
  var SESAME_NOTE = "از کنجد ایرانی، بدون مواد افزودنی و نگهدارنده؛ طبق اعلام کانال جلوی چشم مشتری آماده می‌شود. فروش جزئی و عمده.";
  function p(id, name, category, price, unit, stock, description, icon, featured, sort, active) {
    return {
      id: id, name: name, category: category, price: price, unit: unit,
      stock: stock, description: description, image_url: "", icon: icon,
      featured: !!featured, active: active !== false, sort_order: sort
    };
  }
  window.GHASR_SEED_PRODUCTS = [

    p("seed-ardeh", "ارده", "کنجد و ارده", 460000, "هر کیلوگرم", "available",
      "بسته‌بندی ۱ کیلوگرمی و ۵۰۰ گرمی. " + SESAME_NOTE, "sesame", true, 1),
    p("seed-sesame-oil-ardeh", "روغن ارده کنجد", "کنجد و ارده", 590000, "هر کیلوگرم", "available",
      SESAME_NOTE, "oil", false, 2),
    p("seed-sesame-roasted", "کنجد بو داده", "کنجد و ارده", 500000, "هر کیلوگرم", "available",
      SESAME_NOTE, "sesame", false, 3),
    p("seed-sesame-raw", "کنجد خام", "کنجد و ارده", 440000, "هر کیلوگرم", "available",
      SESAME_NOTE, "sesame", false, 4),
    p("seed-halva-shekari", "حلوا شکری", "کنجد و ارده", 460000, "هر کیلوگرم", "available",
      SESAME_NOTE, "sesame", false, 5),
    p("seed-sesame-cream", "کرم کنجد", "کنجد و ارده", 460000, "هر کیلوگرم", "available",
      SESAME_NOTE, "sesame", false, 6),
    p("seed-halva-ardeh", "حلوا ارده", "کنجد و ارده", 350000, "هر کیلوگرم", "available",
      SESAME_NOTE, "sesame", false, 7),

    p("seed-sesame-oil-virgin", "روغن کنجد تصفیه‌نشده (بکر)", "روغن‌ها", 650000, "هر کیلوگرم", "available",
      "بطری‌های ۱ لیتری و ۵۰۰ سی‌سی. " + SESAME_NOTE, "oil", true, 8),
    p("seed-sesame-oil-refined", "روغن کنجد تصفیه‌شده", "روغن‌ها", 600000, "هر کیلوگرم", "available",
      "بطری‌های ۱ لیتری و ۵۰۰ سی‌سی. " + SESAME_NOTE, "oil", false, 9),
    p("seed-olive-oil", "روغن زیتون فرابکر", "روغن‌ها", null, "بطری ۱ لیتری / ۵۰۰ سی‌سی", "available",
      "کاملاً طبیعی و بدون مواد افزودنی؛ مناسب پخت‌وپز و سالاد. برای اطلاع از قیمت روز به ادمین پیام بدهید.", "oil", true, 10),

    p("seed-honey-chehel", "عسل چهل گیاه", "عسل", 1850000, "ظرف ۲۰ کیلویی (عمده)", "available",
      "عسل کاملاً طبیعی، فروش عمده در ظرف‌های ۲۰ کیلویی؛ طبق اعلام کانال با ضمانت و امکان تست. قیمت اعلام‌شده برای کل ظرف است.", "honey", true, 11),
    p("seed-honey-konar", "عسل کنار", "عسل", 1750000, "ظرف ۲۰ کیلویی (عمده)", "available",
      "عسل کاملاً طبیعی، فروش عمده در ظرف‌های ۲۰ کیلویی؛ طبق اعلام کانال با ضمانت و امکان تست. قیمت اعلام‌شده برای کل ظرف است.", "honey", false, 12),
    p("seed-honey-gavan", "عسل گون", "عسل", 1650000, "ظرف ۲۰ کیلویی (عمده)", "available",
      "عسل کاملاً طبیعی، فروش عمده در ظرف‌های ۲۰ کیلویی؛ طبق اعلام کانال با ضمانت و امکان تست. قیمت اعلام‌شده برای کل ظرف است.", "honey", false, 13),
    p("seed-honey-yeylagh", "عسل ییلاق", "عسل", 1350000, "ظرف ۲۰ کیلویی (عمده)", "available",
      "عسل کاملاً طبیعی، فروش عمده در ظرف‌های ۲۰ کیلویی؛ طبق اعلام کانال با ضمانت و امکان تست. قیمت اعلام‌شده برای کل ظرف است.", "honey", false, 14),

    p("seed-date-piarom", "خرما پیارم حاجی‌آباد", "خشکبار و خرما", null, "جعبه حدود ۱ کیلویی", "available",
      "خرما پیارم گوشتی، شیرین و مرغوب. برای اطلاع از قیمت روز به ادمین پیام بدهید.", "date", true, 15),
    p("seed-pistachio-akbari-raw", "پسته اکبری خام", "خشکبار و خرما", null, "عمده", "available",
      "فروش عمده. برای اطلاع از قیمت روز به ادمین پیام بدهید.", "pistachio", false, 16),
    p("seed-pistachio-akbari-salted", "پسته اکبری شور", "خشکبار و خرما", null, "عمده", "available",
      "فروش عمده. برای اطلاع از قیمت روز به ادمین پیام بدهید.", "pistachio", false, 17),
    p("seed-pistachio-ahmadi-salted", "پسته احمد آقایی شور", "خشکبار و خرما", null, "عمده", "available",
      "فروش عمده. برای اطلاع از قیمت روز به ادمین پیام بدهید.", "pistachio", false, 18),
    p("seed-pistachio-fresh-salted", "پسته تازه شور شده", "خشکبار و خرما", null, "", "available",
      "تازه شور شده و ترد؛ پس از ثبت سفارش بسته‌بندی می‌شود. برای اطلاع از قیمت روز به ادمین پیام بدهید.", "pistachio", true, 19),
    p("seed-halva-pistachio", "حلوا پسته", "خشکبار و خرما", null, "", "available",
      "برای اطلاع از قیمت روز به ادمین پیام بدهید.", "pistachio", false, 20),

    p("seed-chocolate", "شکلات", "خشکبار و خرما", null, "", "available",
      "جزئیات این محصول هنوز کامل نشده است.", "leaf", false, 21, false),

    p("seed-eggs-local", "تخم‌مرغ محلی", "برنج و تخم‌مرغ", 528000, "شانه ۳۰تایی", "limited",
      "تخم‌مرغ محلی تازه. تعداد محدود است و ارسال در سراسر قم رایگان است.", "egg", true, 22),
    p("seed-rice-hashemi", "برنج محلی ایرانی صدری هاشمی درجه یک", "برنج و تخم‌مرغ", null, "کیسه ۱۰ کیلویی", "available",
      "برنج صدری هاشمی درجه یک، معطر، دانه‌بلند و پرری. برای اطلاع از قیمت روز به ادمین پیام بدهید.", "rice", true, 23),
    p("seed-rice-tarom", "برنج طارم (ندا) استخوانی", "برنج و تخم‌مرغ", null, "", "available",
      "برنج طارم (ندا) استخوانی، خوش‌پخت و مناسب سفره‌های ایرانی. برای اطلاع از قیمت روز به ادمین پیام بدهید.", "rice", false, 24)
  ];
})();
