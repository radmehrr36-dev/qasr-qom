// پنل مدیریت «محصولات ارگانیک قصر [قم]»
(function () {
  "use strict";
  var GQ = window.GQ, Store = window.Store;
  var $ = function (id) { return document.getElementById(id); };
  var orders = [], products = [];

  function toast(msg, isError) {
    var t = $("toast");
    t.textContent = msg;
    t.className = "toast on" + (isError ? " error" : "");
    setTimeout(function () { t.className = "toast"; }, 3400);
  }
  function mediaHtml(p) {
    if (p.image_url) {
      return '<img src="' + GQ.escapeHtml(p.image_url) + '" alt="" loading="lazy" ' +
        'onerror="this.outerHTML=window.GQ.illustration(\'' + (p.icon || "leaf") + '\')">';
    }
    return GQ.illustration(p.icon || "leaf");
  }

  // ---------- وضعیت اتصال ----------
  var banner = $("modeBanner");
  if (Store.isReal) {
    banner.className = "mode-banner real";
    banner.textContent = "✅ حالت واقعی فعال است (Supabase): درخواست مشتری‌ها از همه دستگاه‌ها اینجا دیده می‌شود.";
  } else {
    banner.className = "mode-banner";
    banner.innerHTML = "⚠️ <b>حالت دمو:</b> سایت هنوز به Supabase وصل نیست؛ درخواست‌ها و محصولات فقط در همین مرورگر ذخیره می‌شوند و درخواست مشتری روی گوشی خودش می‌ماند. برای استفاده واقعی، طبق README-fa.md پروژه رایگان Supabase را وصل کنید.";
  }

  // ---------- ورود ----------
  function showLogin() {
    $("loginCard").classList.remove("hidden");
    $("panel").classList.add("hidden");
    $("logoutBtn").classList.add("hidden");
    if (Store.isReal) {
      $("loginTitle").textContent = "ورود مدیر";
      $("loginSub").textContent = "با ایمیل و رمزی وارد شوید که در بخش Authentication سوپابیس برای مدیر ساخته‌اید.";
      $("emailField").classList.remove("hidden");
      $("password2Field").classList.add("hidden");
      $("loginBtn").textContent = "ورود به پنل";
    } else if (!Store.demoHasPassword()) {
      $("loginTitle").textContent = "ساخت رمز مدیر (دمو)";
      $("loginSub").textContent = "اولین ورود در حالت دمو است؛ یک رمز برای پنل همین مرورگر انتخاب کنید. این رمز فقط روی همین دستگاه کار می‌کند.";
      $("password2Field").classList.remove("hidden");
      $("loginBtn").textContent = "ساخت رمز و ورود";
    } else {
      $("loginTitle").textContent = "ورود مدیر (دمو)";
      $("loginSub").textContent = "رمز پنل همین مرورگر را وارد کنید.";
      $("loginBtn").textContent = "ورود به پنل";
    }
  }
  function showPanel() {
    $("loginCard").classList.add("hidden");
    $("panel").classList.remove("hidden");
    $("logoutBtn").classList.remove("hidden");
    loadAll();
  }
  $("loginForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var pw = $("inPassword").value;
    if (Store.isReal && !$("inEmail").value.trim()) { toast("ایمیل مدیر را وارد کنید.", true); return; }
    if (pw.length < 4) { toast("رمز عبور باید دست‌کم ۴ نویسه باشد.", true); return; }
    var btn = $("loginBtn"); btn.disabled = true;
    var action;
    if (Store.isReal) action = Store.realLogin($("inEmail").value, pw);
    else if (!Store.demoHasPassword()) {
      if (pw !== $("inPassword2").value) {
        btn.disabled = false; toast("رمز عبور و تکرارش یکی نیستند.", true); return;
      }
      action = Store.demoSetPassword(pw);
    } else action = Store.demoLogin(pw);
    action.then(function () { toast("خوش آمدید 🌿"); showPanel(); })
      .catch(function (err) { toast(err.message, true); })
      .finally(function () { btn.disabled = false; });
  });
  $("logoutBtn").addEventListener("click", function () {
    Store.logout(); showLogin(); toast("از پنل خارج شدید.");
  });

  // ---------- تب‌ها ----------
  document.querySelectorAll("[data-tab]").forEach(function (tab) {
    tab.addEventListener("click", function () {
      document.querySelectorAll("[data-tab]").forEach(function (t) { t.classList.remove("on"); });
      tab.classList.add("on");
      document.querySelectorAll("[data-pane]").forEach(function (pane) {
        pane.classList.toggle("hidden", pane.getAttribute("data-pane") !== tab.getAttribute("data-tab"));
      });
    });
  });

  // ---------- بارگذاری ----------
  function loadAll() {
    Promise.all([Store.listOrders(), Store.listProducts(true)])
      .then(function (res) {
        orders = res[0] || []; products = res[1] || [];
        renderAll();
      })
      .catch(function (err) {
        toast("بارگذاری داده‌ها انجام نشد: " + err.message, true);
        if (Store.isReal && !Store.isLoggedIn()) showLogin();
      });
  }
  function renderAll() { renderDashboard(); renderOrders(); renderProducts(); renderSettings(); }

  function orderRowHtml(o) {
    var items = o.items || [];
    var count = items.reduce(function (s, i) { return s + (+i.qty || 0); }, 0);
    return '<div class="order-row" data-order="' + o.id + '" role="button" tabindex="0">' +
      '<span class="who"><strong>' + GQ.escapeHtml(o.customer_name) + "</strong>" +
      "<span>" + GQ.toFaDigits(o.mobile) + " • " + GQ.toFaDigits(count) + " قلم • " +
      GQ.formatDateTime(o.created_at) + "</span></span>" +
      '<span dir="ltr" style="font-weight:800;color:var(--muted)">' + GQ.escapeHtml(o.code || "") + "</span>" +
      '<span class="status-pill status-' + o.status + '">' + GQ.statusLabel(o.status) + "</span></div>";
  }
  function renderDashboard() {
    var newCount = orders.filter(function (o) { return o.status === "new"; }).length;
    $("statNew").textContent = GQ.toFaDigits(newCount);
    $("statOrders").textContent = GQ.toFaDigits(orders.length);
    $("statProducts").textContent = GQ.toFaDigits(products.filter(function (p) { return p.active !== false; }).length);
    $("statMode").textContent = Store.isReal ? "واقعی" : "دمو";
    var badge = $("newOrdersCount");
    badge.textContent = GQ.toFaDigits(newCount);
    badge.classList.toggle("hidden", newCount === 0);
    $("recentOrders").innerHTML = orders.length
      ? orders.slice(0, 5).map(orderRowHtml).join("")
      : '<div class="empty"><span class="big">📭</span>هنوز درخواستی ثبت نشده است.</div>';
  }

  // ---------- درخواست‌ها ----------
  function renderOrders() {
    var q = GQ.toEnDigits($("orderSearch").value.trim()).toLowerCase();
    var status = $("orderStatusFilter").value;
    var list = orders.filter(function (o) {
      if (status && o.status !== status) return false;
      if (!q) return true;
      var hay = (o.customer_name + " " + o.mobile + " " + (o.code || "") + " " + (o.eitaa_id || "")).toLowerCase();
      return hay.indexOf(q) >= 0;
    });
    $("ordersList").innerHTML = list.length
      ? list.map(orderRowHtml).join("")
      : '<div class="empty"><span class="big">📭</span>درخواستی با این مشخصات پیدا نشد.</div>';
  }
  $("orderSearch").addEventListener("input", renderOrders);
  $("orderStatusFilter").addEventListener("change", renderOrders);
  $("refreshOrders").addEventListener("click", loadAll);

  function openOrder(id) {
    var o = orders.find(function (x) { return String(x.id) === String(id); });
    if (!o) return;
    var eitaaUrl = GQ.eitaaProfileUrl(o.eitaa_id);
    var totals = GQ.cartTotals(o.items || []);
    var rows = (o.items || []).map(function (it) {
      return "<tr><td>" + GQ.escapeHtml(it.name) + (it.unit ? ' <span style="color:var(--muted)">(' + GQ.escapeHtml(it.unit) + ")</span>" : "") +
        "</td><td>" + GQ.toFaDigits(it.qty) + "</td><td>" +
        (it.price == null ? "قیمت با ادمین" : GQ.formatPrice(it.price)) + "</td><td>" +
        (it.price == null ? "—" : GQ.formatPrice(it.price * it.qty)) + "</td></tr>";
    }).join("");
    $("orderModalBody").innerHTML =
      "<h3>درخواست " + GQ.escapeHtml(o.customer_name) + "</h3>" +
      '<span class="status-pill status-' + o.status + '">' + GQ.statusLabel(o.status) + "</span> " +
      '<span dir="ltr" style="font-weight:800;color:var(--muted)">' + GQ.escapeHtml(o.code || "") + "</span>" +
      '<dl class="kv">' +
      "<dt>موبایل</dt><dd>" + GQ.toFaDigits(o.mobile) + "</dd>" +
      (o.eitaa_id ? "<dt>آیدی ایتا</dt><dd dir=\"ltr\" style=\"text-align:right\">@" + GQ.escapeHtml(o.eitaa_id.replace(/^@/, "")) + "</dd>" : "") +
      (o.city ? "<dt>شهر</dt><dd>" + GQ.escapeHtml(o.city) + "</dd>" : "") +
      (o.address ? "<dt>نشانی</dt><dd>" + GQ.escapeHtml(o.address) + "</dd>" : "") +
      (o.note ? "<dt>توضیحات</dt><dd>" + GQ.escapeHtml(o.note) + "</dd>" : "") +
      "<dt>زمان ثبت</dt><dd>" + GQ.formatDateTime(o.created_at) + "</dd>" +
      "</dl>" +
      '<table class="items-table"><thead><tr><th>محصول</th><th>تعداد</th><th>قیمت واحد</th><th>جمع</th></tr></thead><tbody>' +
      rows + "</tbody></table>" +
      '<div class="total-box"><div class="row"><span>جمع اقلام قیمت‌دار</span><span>' +
      (totals.total ? GQ.formatPrice(totals.total) : "—") + "</span></div>" +
      (totals.hasUnpriced ? '<div class="note">بعضی اقلام قیمت ندارند؛ قیمتشان را هنگام تماس به مشتری اعلام کنید.</div>' : "") +
      "</div>" +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin:16px 0">' +
      '<a class="btn small" href="tel:' + GQ.escapeHtml(o.mobile) + '">📞 تماس با مشتری</a>' +
      (eitaaUrl ? '<a class="btn gold small" href="' + eitaaUrl + '" target="_blank" rel="noopener">💬 پیام در ایتا</a>' : "") +
      "</div>" +
      '<div class="field"><label for="orderStatusSelect">وضعیت درخواست</label>' +
      '<select id="orderStatusSelect">' +
      ["new", "contacted", "done", "cancelled"].map(function (s) {
        return '<option value="' + s + '"' + (o.status === s ? " selected" : "") + ">" + GQ.statusLabel(s) + "</option>";
      }).join("") + "</select></div>" +
      '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
      '<button class="btn small" id="saveStatusBtn" type="button">ذخیره وضعیت</button>' +
      '<button class="btn danger small" id="deleteOrderBtn" type="button">حذف درخواست</button></div>';

    $("orderModal").classList.add("on");
    $("saveStatusBtn").addEventListener("click", function () {
      Store.updateOrderStatus(o.id, $("orderStatusSelect").value).then(function () {
        toast("وضعیت درخواست ذخیره شد.");
        $("orderModal").classList.remove("on"); loadAll();
      }).catch(function (err) { toast(err.message, true); });
    });
    $("deleteOrderBtn").addEventListener("click", function () {
      if (!confirm("این درخواست برای همیشه حذف شود؟")) return;
      Store.deleteOrder(o.id).then(function () {
        toast("درخواست حذف شد.");
        $("orderModal").classList.remove("on"); loadAll();
      }).catch(function (err) { toast(err.message, true); });
    });
  }

  // خروجی CSV
  $("exportCsv").addEventListener("click", function () {
    var head = ["کد پیگیری", "نام مشتری", "موبایل", "آیدی ایتا", "شهر", "نشانی", "توضیحات", "اقلام", "جمع قیمت‌دار (تومان)", "وضعیت", "زمان ثبت"];
    var lines = orders.map(function (o) {
      var items = (o.items || []).map(function (i) { return i.name + " × " + i.qty; }).join(" | ");
      return [o.code, o.customer_name, o.mobile, o.eitaa_id || "", o.city || "", o.address || "",
        o.note || "", items, o.total || 0, GQ.statusLabel(o.status), o.created_at || ""];
    });
    var csv = "﻿" + [head].concat(lines).map(function (row) {
      return row.map(function (c) { return '"' + String(c == null ? "" : c).replace(/"/g, '""') + '"'; }).join(",");
    }).join("\r\n");
    download(new Blob([csv], { type: "text/csv;charset=utf-8" }), "ghasr-orders.csv");
  });
  function download(blob, name) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  // ---------- محصولات ----------
  function renderProducts() {
    $("productsList").innerHTML = products.length ? products.map(function (p) {
      return '<div class="prod-row' + (p.active === false ? " inactive" : "") + '">' +
        '<span class="thumb">' + mediaHtml(p) + "</span>" +
        '<span class="info"><strong>' + GQ.escapeHtml(p.name) + "</strong>" +
        "<span>" + GQ.escapeHtml(p.category || "") + " • " +
        (p.price == null ? "برای قیمت پیام بدهید" : GQ.formatPrice(p.price) + (p.unit ? " • " + GQ.escapeHtml(p.unit) : "")) +
        " • " + GQ.stockLabel(p.stock) + (p.active === false ? " • غیرفعال" : "") +
        (p.featured ? " • پیشنهاد قصر" : "") + "</span></span>" +
        '<span class="row-actions">' +
        '<button class="btn ghost small" data-edit="' + p.id + '" type="button">ویرایش</button>' +
        '<button class="btn ghost small" data-toggle="' + p.id + '" type="button">' +
        (p.active === false ? "فعال‌کردن" : "غیرفعال‌کردن") + "</button>" +
        '<button class="btn danger small" data-delprod="' + p.id + '" type="button">حذف</button>' +
        "</span></div>";
    }).join("") : '<div class="empty"><span class="big">🌱</span>محصولی نیست؛ از فرم بالا اولین محصول را اضافه کنید.</div>';
  }
  function resetProductForm() {
    $("productForm").reset();
    $("pfId").value = ""; $("pfActive").checked = true;
    $("saveProductBtn").textContent = "ذخیره محصول";
    $("cancelEditBtn").classList.add("hidden");
  }
  $("cancelEditBtn").addEventListener("click", resetProductForm);
  $("productForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var priceRaw = GQ.toEnDigits($("pfPrice").value).replace(/[^0-9]/g, "");
    var existing = products.find(function (x) { return String(x.id) === $("pfId").value; });
    var p = {
      id: $("pfId").value || null,
      name: $("pfName").value.trim(),
      category: $("pfCategory").value.trim(),
      price: priceRaw === "" ? null : +priceRaw,
      unit: $("pfUnit").value.trim(),
      stock: $("pfStock").value,
      icon: $("pfIcon").value,
      image_url: $("pfImage").value.trim(),
      description: $("pfDesc").value.trim(),
      featured: $("pfFeatured").checked,
      active: $("pfActive").checked,
      sort_order: existing ? (existing.sort_order || 0) : products.length + 1
    };
    if (!p.name) { toast("نام محصول را وارد کنید.", true); return; }
    var btn = $("saveProductBtn"); btn.disabled = true;
    Store.saveProduct(p).then(function () {
      toast("محصول ذخیره شد ✅"); resetProductForm(); loadAll();
    }).catch(function (err) { toast(err.message, true); })
      .finally(function () { btn.disabled = false; });
  });

  document.addEventListener("click", function (e) {
    var orderEl = e.target.closest("[data-order]");
    if (orderEl) { openOrder(orderEl.getAttribute("data-order")); return; }
    var close = e.target.closest("[data-close]");
    if (close) { $(close.getAttribute("data-close")).classList.remove("on"); return; }
    if (e.target.classList && e.target.classList.contains("modal-wrap")) e.target.classList.remove("on");

    var edit = e.target.closest("[data-edit]");
    if (edit) {
      var p = products.find(function (x) { return String(x.id) === edit.getAttribute("data-edit"); });
      if (!p) return;
      $("pfId").value = p.id; $("pfName").value = p.name || "";
      $("pfCategory").value = p.category || "";
      $("pfPrice").value = p.price == null ? "" : p.price;
      $("pfUnit").value = p.unit || ""; $("pfStock").value = p.stock || "available";
      $("pfIcon").value = p.icon || "leaf"; $("pfImage").value = p.image_url || "";
      $("pfDesc").value = p.description || "";
      $("pfFeatured").checked = !!p.featured; $("pfActive").checked = p.active !== false;
      $("saveProductBtn").textContent = "ذخیره تغییرات";
      $("cancelEditBtn").classList.remove("hidden");
      $("productForm").scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    var toggle = e.target.closest("[data-toggle]");
    if (toggle) {
      var tp = products.find(function (x) { return String(x.id) === toggle.getAttribute("data-toggle"); });
      if (!tp) return;
      Store.saveProduct(Object.assign({}, tp, { active: tp.active === false }))
        .then(function () { toast(tp.active === false ? "محصول فعال شد." : "محصول غیرفعال شد."); loadAll(); })
        .catch(function (err) { toast(err.message, true); });
      return;
    }
    var del = e.target.closest("[data-delprod]");
    if (del) {
      var dp = products.find(function (x) { return String(x.id) === del.getAttribute("data-delprod"); });
      if (!confirm("محصول «" + (dp ? dp.name : "") + "» برای همیشه حذف شود؟")) return;
      Store.deleteProduct(del.getAttribute("data-delprod"))
        .then(function () { toast("محصول حذف شد."); loadAll(); })
        .catch(function (err) { toast(err.message, true); });
    }
  });

  // ---------- تنظیمات ----------
  function renderSettings() {
    var cfg = window.GHASR_CONFIG || {};
    $("connectionInfo").innerHTML =
      '<dl class="kv">' +
      "<dt>حالت فعلی</dt><dd>" + Store.modeLabel + "</dd>" +
      "<dt>کانال ایتا</dt><dd><a href=\"" + cfg.channelUrl + "\" target=\"_blank\" rel=\"noopener\" dir=\"ltr\">" + cfg.channelHandle + "</a></dd>" +
      "<dt>ادمین</dt><dd><a href=\"" + cfg.adminUrl + "\" target=\"_blank\" rel=\"noopener\" dir=\"ltr\">" + cfg.adminHandle + "</a></dd>" +
      "<dt>Supabase</dt><dd>" + (Store.isReal
        ? "وصل است: <span dir=\"ltr\">" + GQ.escapeHtml(cfg.SUPABASE_URL) + "</span>"
        : "وصل نیست؛ نشانی پروژه و کلید anon را در فایل <code class=\"inline\">js/config.js</code> وارد کنید (راهنما در README-fa.md).") + "</dd>" +
      "<dt>انتشار</dt><dd>GitHub Pages (فایل‌های همین پروژه؛ راهنمای قدم‌به‌قدم در README-fa.md)</dd>" +
      "</dl>";
    $("demoTools").classList.toggle("hidden", Store.isReal);
  }
  $("exportJson").addEventListener("click", function () {
    download(new Blob([JSON.stringify(Store.exportDemo(), null, 2)], { type: "application/json" }),
      "ghasr-demo-backup.json");
  });
  $("importJson").addEventListener("change", function (e) {
    var file = e.target.files[0];
    if (!file) return;
    file.text().then(function (text) {
      Store.importDemo(JSON.parse(text));
      toast("داده‌ها وارد شد ✅"); loadAll();
    }).catch(function (err) { toast("ورود داده انجام نشد: " + err.message, true); });
    e.target.value = "";
  });
  $("resetDemo").addEventListener("click", function () {
    if (!confirm("همه محصولات و درخواست‌های دمو پاک و به حالت اولیه برگردد؟")) return;
    Store.resetDemo(); toast("داده‌های دمو بازنشانی شد."); loadAll();
  });

  // ---------- شروع ----------
  if (Store.isLoggedIn()) showPanel(); else showLogin();
})();
