// ابزارهای مشترک فروشگاه و پنل مدیریت
(function () {
  "use strict";

  var FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
  var AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

  function toFaDigits(value) {
    return String(value).replace(/[0-9]/g, function (d) { return FA_DIGITS[+d]; });
  }
  function toEnDigits(value) {
    return String(value == null ? "" : value)
      .replace(/[۰-۹]/g, function (d) { return String(FA_DIGITS.indexOf(d)); })
      .replace(/[٠-٩]/g, function (d) { return String(AR_DIGITS.indexOf(d)); });
  }
  function formatNumber(n) {
    if (n == null || n === "" || isNaN(+n)) return "—";
    var parts = String(Math.round(+n)).split("");
    var out = "";
    for (var i = 0; i < parts.length; i++) {
      if (i > 0 && (parts.length - i) % 3 === 0) out += "٬";
      out += parts[i];
    }
    return toFaDigits(out);
  }
  function formatPrice(n) {
    if (n == null || n === "") return "برای قیمت پیام بدهید";
    return formatNumber(n) + " تومان";
  }
  function normalizeMobile(raw) {
    var m = toEnDigits(raw).replace(/[\s\-()]/g, "");
    if (m.indexOf("+98") === 0) m = "0" + m.slice(3);
    else if (m.indexOf("0098") === 0) m = "0" + m.slice(4);
    else if (m.indexOf("98") === 0 && m.length === 12) m = "0" + m.slice(2);
    return m;
  }
  function isValidMobile(raw) {
    return /^09\d{9}$/.test(normalizeMobile(raw));
  }
  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function genCode() {
    var chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    var s = "";
    for (var i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return "GQ-" + s;
  }
  function genId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }
  function formatDateTime(iso) {
    if (!iso) return "—";
    try {
      return new Intl.DateTimeFormat("fa-IR", {
        dateStyle: "medium", timeStyle: "short"
      }).format(new Date(iso));
    } catch (e) { return String(iso); }
  }
  function cartTotals(items) {
    var total = 0, count = 0, hasUnpriced = false;
    (items || []).forEach(function (it) {
      count += +it.qty || 0;
      if (it.price == null || it.price === "") hasUnpriced = true;
      else total += (+it.price) * (+it.qty || 0);
    });
    return { total: total, count: count, hasUnpriced: hasUnpriced };
  }
  function stockLabel(stock) {
    return { available: "موجود", limited: "تعداد محدود", out: "ناموجود" }[stock] || "موجود";
  }
  function statusLabel(status) {
    return {
      new: "جدید", contacted: "تماس گرفته شد", done: "تکمیل شد", cancelled: "لغو شد"
    }[status] || status;
  }
  function eitaaProfileUrl(id) {
    var clean = String(id || "").trim().replace(/^@/, "").replace(/^https?:\/\/eitaa\.com\//i, "");
    if (!/^[A-Za-z0-9_]{3,}$/.test(clean)) return "";
    return "https://eitaa.com/" + clean;
  }

  // ---------- تصویرهای داخلی (SVG)؛ عکس جعلی استفاده نمی‌شود ----------
  function illustration(icon, cls) {
    cls = cls || "";
    if (icon === "egg") {
      return '<svg class="' + cls + '" viewBox="0 0 320 240" role="img" aria-label="تصویر تخم‌مرغ">' +
        '<rect width="320" height="240" fill="#F7E8C8"/>' +
        '<circle cx="262" cy="46" r="30" fill="#EFC65E"/>' +
        '<path d="M0 196 Q80 168 160 192 T320 188 V240 H0 Z" fill="#DCE8C9"/>' +
        '<g>' +
        egg(88, 118, 34, "#FFFDF6") + egg(160, 104, 38, "#FFF6E0") + egg(232, 118, 34, "#FFFDF6") +
        egg(124, 142, 32, "#FBEFD2") + egg(196, 142, 32, "#FFF9EA") +
        '</g>' +
        '<path d="M52 176 h216 l-14 34 H66 Z" fill="#C99A3C"/>' +
        '<path d="M52 176 h216 l-4 10 H56 Z" fill="#A87E2C"/>' +
        leaf(52, 58, 1) + leaf(276, 108, -1) +
        '</svg>';
    }
    if (icon === "rice") {
      return '<svg class="' + cls + '" viewBox="0 0 320 240" role="img" aria-label="تصویر برنج">' +
        '<rect width="320" height="240" fill="#E4EED6"/>' +
        '<circle cx="56" cy="48" r="28" fill="#F2D98C"/>' +
        '<path d="M0 200 Q90 172 180 196 T320 192 V240 H0 Z" fill="#CBDDB2"/>' +
        '<path d="M104 208 L118 104 Q160 88 202 104 L216 208 Z" fill="#F3E3BC"/>' +
        '<path d="M118 104 Q160 88 202 104 L206 130 Q160 116 114 130 Z" fill="#C99A3C"/>' +
        '<ellipse cx="160" cy="168" rx="34" ry="24" fill="#FFFDF4"/>' +
        '<g fill="#E9D9AE">' + grains() + '</g>' +
        riceStalk(78, 196) + riceStalk(242, 196) +
        '</svg>';
    }
    if (icon === "sesame") {
      return '<svg class="' + cls + '" viewBox="0 0 320 240" role="img" aria-label="تصویر کنجد و ارده">' +
        '<rect width="320" height="240" fill="#F7E8C8"/>' +
        '<circle cx="266" cy="44" r="28" fill="#EFC65E"/>' +
        '<path d="M0 200 Q90 174 180 196 T320 192 V240 H0 Z" fill="#DCE8C9"/>' +
        '<path d="M84 118 h152 l-16 84 a10 10 0 0 1 -10 8 H110 a10 10 0 0 1 -10 -8 Z" fill="#1E5B3F"/>' +
        '<ellipse cx="160" cy="118" rx="76" ry="16" fill="#2E7D52"/>' +
        '<ellipse cx="160" cy="114" rx="64" ry="13" fill="#EAD9AC"/>' +
        '<g fill="#C9A75A">' + seedDots() + '</g>' +
        '<path d="M118 160 q42 18 84 0" stroke="#C99A3C" stroke-width="6" fill="none" stroke-linecap="round"/>' +
        leaf(46, 66, 1) + leaf(282, 116, -1) +
        '</svg>';
    }
    if (icon === "oil") {
      return '<svg class="' + cls + '" viewBox="0 0 320 240" role="img" aria-label="تصویر روغن">' +
        '<rect width="320" height="240" fill="#E9EFD8"/>' +
        '<circle cx="58" cy="46" r="27" fill="#F2D98C"/>' +
        '<path d="M0 204 Q90 178 180 200 T320 196 V240 H0 Z" fill="#CBDDB2"/>' +
        '<rect x="146" y="34" width="28" height="22" rx="4" fill="#8A6420"/>' +
        '<path d="M146 56 h28 v22 q30 14 30 46 v78 a12 12 0 0 1 -12 12 h-64 a12 12 0 0 1 -12 -12 v-78 q0 -32 30 -46 Z" fill="#D9A83E"/>' +
        '<path d="M128 96 q-6 52 0 104" stroke="#F6DC9A" stroke-width="9" fill="none" stroke-linecap="round"/>' +
        '<rect x="130" y="132" width="60" height="52" rx="8" fill="#FFF8E6"/>' +
        '<path d="M160 172 C160 152 160 142 160 134" stroke="#1E5B3F" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M160 152 C146 152 138 144 137 132 C150 133 158 140 160 152Z" fill="#2E7D52"/>' +
        '<path d="M160 146 C173 146 181 139 182 128 C170 128 162 134 160 146Z" fill="#57A773"/>' +
        leaf(84, 120, 1) + leaf(244, 96, -1) +
        '</svg>';
    }
    if (icon === "honey") {
      return '<svg class="' + cls + '" viewBox="0 0 320 240" role="img" aria-label="تصویر عسل">' +
        '<rect width="320" height="240" fill="#FBEDC4"/>' +
        '<circle cx="264" cy="46" r="28" fill="#F2C94C"/>' +
        '<path d="M0 204 Q90 178 180 200 T320 196 V240 H0 Z" fill="#E4D29A"/>' +
        '<rect x="112" y="66" width="96" height="24" rx="8" fill="#8A6420"/>' +
        '<path d="M104 90 h112 v100 a18 18 0 0 1 -18 18 h-76 a18 18 0 0 1 -18 -18 Z" fill="#E8A81C"/>' +
        '<path d="M104 122 q28 16 56 0 t56 0 v68 a18 18 0 0 1 -18 18 h-76 a18 18 0 0 1 -18 -18 Z" fill="#D9930D"/>' +
        '<rect x="128" y="140" width="64" height="44" rx="8" fill="#FFF8E6"/>' +
        '<path d="M160 176 l14 -10 v-16 l-14 -10 -14 10 v16 Z" fill="none" stroke="#C99A3C" stroke-width="4" stroke-linejoin="round"/>' +
        '<g stroke="#8A6420" stroke-width="7" stroke-linecap="round"><path d="M228 44 L196 108"/></g>' +
        '<ellipse cx="192" cy="118" rx="17" ry="22" fill="#C98F2D" transform="rotate(24 192 118)"/>' +
        '<path d="M182 106 q10 6 20 2 M180 118 q12 6 24 2 M184 130 q10 5 18 1" stroke="#8A6420" stroke-width="4" fill="none"/>' +
        leaf(58, 96, 1) +
        '</svg>';
    }
    if (icon === "pistachio") {
      return '<svg class="' + cls + '" viewBox="0 0 320 240" role="img" aria-label="تصویر پسته">' +
        '<rect width="320" height="240" fill="#E7EFE0"/>' +
        '<circle cx="60" cy="46" r="27" fill="#F2D98C"/>' +
        '<path d="M0 200 Q90 174 180 196 T320 192 V240 H0 Z" fill="#CBDDB2"/>' +
        pistachio(112, 118, -18) + pistachio(176, 96, 10) + pistachio(222, 142, 26) +
        pistachio(140, 166, 6) + pistachio(196, 180, -12) +
        leaf(268, 66, -1) + leaf(46, 130, 1) +
        '</svg>';
    }
    if (icon === "date") {
      return '<svg class="' + cls + '" viewBox="0 0 320 240" role="img" aria-label="تصویر خرما">' +
        '<rect width="320" height="240" fill="#F6E3C2"/>' +
        '<circle cx="262" cy="46" r="28" fill="#EFC65E"/>' +
        '<path d="M0 204 Q90 178 180 200 T320 196 V240 H0 Z" fill="#DEC79B"/>' +
        '<path d="M160 34 C120 20 84 28 58 56 M160 34 C196 18 234 26 262 52 M160 34 C158 14 146 4 128 -2 M160 34 C176 14 194 6 214 4" stroke="#2E7D52" stroke-width="8" fill="none" stroke-linecap="round"/>' +
        '<path d="M160 36 v34" stroke="#8A6420" stroke-width="7" stroke-linecap="round"/>' +
        '<g>' + dateCluster() + '</g>' +
        '<path d="M86 206 h148 l-12 22 H98 Z" fill="#C99A3C"/>' +
        '</svg>';
    }
    return '<svg class="' + cls + '" viewBox="0 0 320 240" role="img" aria-label="تصویر محصول ارگانیک">' +
      '<rect width="320" height="240" fill="#E7EFE0"/>' +
      '<circle cx="160" cy="118" r="66" fill="#F7E8C8"/>' +
      '<path d="M160 176 C160 120 160 84 160 58" stroke="#1E5B3F" stroke-width="7" stroke-linecap="round" fill="none"/>' +
      '<path d="M160 112 C120 112 96 88 94 52 C132 54 156 76 160 112Z" fill="#2E7D52"/>' +
      '<path d="M160 96 C196 96 220 74 224 40 C188 40 164 60 160 96Z" fill="#57A773"/>' +
      '<path d="M96 196 Q160 178 224 196" stroke="#C99A3C" stroke-width="8" stroke-linecap="round" fill="none"/>' +
      '</svg>';
  }
  function egg(cx, cy, r, fill) {
    return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + (r * 0.78) + '" ry="' + r + '" fill="' + fill + '" stroke="#E3C98F" stroke-width="3"/>' +
      '<ellipse cx="' + (cx - r * 0.28) + '" cy="' + (cy - r * 0.35) + '" rx="' + (r * 0.2) + '" ry="' + (r * 0.32) + '" fill="#FFFFFF" opacity="0.75"/>';
  }
  function leaf(x, y, dir) {
    return '<path d="M' + x + ' ' + y + ' q' + (26 * dir) + ' -22 ' + (44 * dir) + ' -6 q' + (-18 * dir) + ' 24 ' + (-44 * dir) + ' 6Z" fill="#57A773"/>';
  }
  function grains() {
    var s = "", pts = [[140,158],[160,150],[180,158],[148,172],[172,172],[160,182]];
    pts.forEach(function (p) {
      s += '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="9" ry="3.4" transform="rotate(-24 ' + p[0] + ' ' + p[1] + ')"/>';
    });
    return s;
  }
  function riceStalk(x, y) {
    var s = '<path d="M' + x + ' ' + y + ' C ' + (x - 4) + ' ' + (y - 52) + ' ' + (x + 2) + ' ' + (y - 92) + ' ' + (x + 14) + ' ' + (y - 118) +
      '" stroke="#B98A2E" stroke-width="5" fill="none" stroke-linecap="round"/>';
    for (var i = 0; i < 6; i++) {
      var gy = y - 66 - i * 10, gx = x + 4 + i * 2;
      s += '<ellipse cx="' + (gx - 10) + '" cy="' + gy + '" rx="11" ry="4.4" fill="#E3BE62" transform="rotate(38 ' + (gx - 10) + ' ' + gy + ')"/>' +
           '<ellipse cx="' + (gx + 12) + '" cy="' + (gy - 4) + '" rx="11" ry="4.4" fill="#EFC65E" transform="rotate(-38 ' + (gx + 12) + ' ' + (gy - 4) + ')"/>';
    }
    return s;
  }

  function seedDots() {
    var s = "", pts = [[118,110],[142,104],[168,108],[194,104],[130,118],[158,116],[186,118],[206,112]];
    pts.forEach(function (p) {
      s += '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="7" ry="3" transform="rotate(-20 ' + p[0] + ' ' + p[1] + ')"/>';
    });
    return s;
  }
  function pistachio(cx, cy, rot) {
    return '<g transform="rotate(' + rot + ' ' + cx + ' ' + cy + ')">' +
      '<ellipse cx="' + cx + '" cy="' + cy + '" rx="27" ry="36" fill="#F1E3C0"/>' +
      '<path d="M' + cx + ' ' + (cy - 36) + ' C ' + (cx - 20) + ' ' + (cy - 12) + ' ' + (cx - 18) + ' ' + (cy + 18) + ' ' + cx + ' ' + (cy + 36) +
      ' C ' + (cx + 18) + ' ' + (cy + 18) + ' ' + (cx + 20) + ' ' + (cy - 12) + ' ' + cx + ' ' + (cy - 36) + 'Z" fill="#7A4A2B"/>' +
      '<ellipse cx="' + cx + '" cy="' + cy + '" rx="13" ry="27" fill="#6FA84F"/>' +
      '<ellipse cx="' + (cx - 4) + '" cy="' + (cy - 8) + '" rx="4" ry="13" fill="#93C46F"/></g>';
  }
  function dateCluster() {
    var s = "", pts = [[128,96],[160,88],[192,96],[116,128],[148,122],[180,122],[208,130],[132,158],[164,154],[196,160],[160,184]];
    pts.forEach(function (p, i) {
      var fill = i % 3 === 0 ? "#7A3E1D" : (i % 3 === 1 ? "#93512A" : "#6B3418");
      s += '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="17" ry="26" fill="' + fill + '" transform="rotate(' + ((i % 5) - 2) * 7 + ' ' + p[0] + ' ' + p[1] + ')"/>' +
        '<ellipse cx="' + (p[0] - 5) + '" cy="' + (p[1] - 8) + '" rx="4" ry="10" fill="#C98A5A" opacity="0.8"/>';
    });
    return s;
  }

  window.GQ = {
    toFaDigits: toFaDigits, toEnDigits: toEnDigits,
    formatNumber: formatNumber, formatPrice: formatPrice,
    normalizeMobile: normalizeMobile, isValidMobile: isValidMobile,
    escapeHtml: escapeHtml, genCode: genCode, genId: genId,
    formatDateTime: formatDateTime, cartTotals: cartTotals,
    stockLabel: stockLabel, statusLabel: statusLabel,
    eitaaProfileUrl: eitaaProfileUrl, illustration: illustration
  };
})();
