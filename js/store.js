(function () {
  "use strict";
  var cfg = window.GHASR_CONFIG || {};
  var sbUrl = String(cfg.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  var sbAnon = String(cfg.SUPABASE_ANON_KEY || "").trim();
  var isReal = !!(sbUrl && sbAnon);

  var SS_SESSION = "ghasr_admin_session";

  function session() {
    try { return JSON.parse(sessionStorage.getItem(SS_SESSION) || "null"); }
    catch (e) { return null; }
  }
  function saveSession(data) {
    if (!data || !data.access_token) return;
    sessionStorage.setItem(SS_SESSION, JSON.stringify({
      access_token: data.access_token,
      refresh_token: data.refresh_token || "",
      expires_at: Date.now() + ((+data.expires_in || 3600) * 1000)
    }));
  }
  function clearSession() { sessionStorage.removeItem(SS_SESSION); }
  function notConfigured() {
    return Promise.reject(new Error("اتصال به سرور تنظیم نشده است."));
  }

  function sbError(data, status) {
    var msg = (data && (data.message || data.error_description || data.msg ||
      data.error || data.hint)) || "";
    if (status === 401 || status === 403) {
      return new Error(msg || "دسترسی مجاز نیست؛ دوباره وارد پنل شوید.");
    }
    if (status === 404) {
      return new Error("جدول یا تابع موردنظر در دیتابیس پیدا نشد؛ فایل supabase/setup.sql را در SQL Editor سوپابیس اجرا کنید.");
    }
    return new Error(msg || ("خطای سرور (" + status + ")"));
  }

  function rawFetch(path, options, accessToken) {
    options = options || {};
    var headers = {
      "apikey": sbAnon,
      "Authorization": "Bearer " + (accessToken || sbAnon),
      "Content-Type": "application/json"
    };
    if (options.prefer) headers["Prefer"] = options.prefer;
    return fetch(sbUrl + path, {
      method: options.method || "GET",
      headers: headers,
      body: options.body ? JSON.stringify(options.body) : undefined
    }).then(function (res) {
      return res.text().then(function (text) {
        var data = null;
        try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
        if (!res.ok) throw sbError(data, res.status);
        return data;
      });
    }, function () {
      throw new Error("اتصال به سرور برقرار نشد؛ اینترنت و تنظیمات Supabase در js/config.js را بررسی کنید. اگر پروژه رایگان مدتی بی‌فعالیت بوده، ممکن است خوابیده باشد و باید از داشبورد Supabase دوباره فعال شود.");
    });
  }

  function ensureToken() {
    var s = session();
    if (!s || !s.access_token) {
      return Promise.reject(new Error("نشست مدیر تمام شده است؛ دوباره وارد شوید."));
    }
    if (s.expires_at && s.expires_at - Date.now() > 60000) {
      return Promise.resolve(s.access_token);
    }
    if (!s.refresh_token) {
      clearSession();
      return Promise.reject(new Error("نشست مدیر تمام شده است؛ دوباره وارد شوید."));
    }
    return rawFetch("/auth/v1/token?grant_type=refresh_token", {
      method: "POST", body: { refresh_token: s.refresh_token }
    }).then(function (data) {
      saveSession(data);
      return data.access_token;
    }).catch(function (err) {
      clearSession();
      throw err;
    });
  }

  function sbFetch(path, options) {
    options = options || {};
    if (!options.auth) return rawFetch(path, options);
    return ensureToken().then(function (tok) {
      return rawFetch(path, options, tok).catch(function (err) {
        if (/دسترسی مجاز نیست|JWT|token/i.test(err.message)) clearSession();
        throw err;
      });
    });
  }

  function cleanProduct(p) {
    return {
      name: String(p.name || "").trim(),
      category: String(p.category || "عمومی").trim() || "عمومی",
      price: (p.price === "" || p.price == null) ? null : Math.max(0, Math.round(+p.price)),
      unit: String(p.unit || "").trim(),
      stock: ["available", "limited", "out"].indexOf(p.stock) >= 0 ? p.stock : "available",
      description: String(p.description || "").trim(),
      image_url: String(p.image_url || "").trim(),
      icon: ["sesame", "oil", "honey", "pistachio", "date", "rice", "egg", "leaf"].indexOf(p.icon) >= 0 ? p.icon : "leaf",
      featured: !!p.featured,
      active: p.active !== false,
      sort_order: +p.sort_order || 0
    };
  }

  var Store = {
    isReal: isReal,
    modeLabel: isReal ? "متصل" : "قطع",

    listProducts: function (admin) {
      if (!isReal) return notConfigured();
      var path = "/rest/v1/products?select=*&order=sort_order.asc,created_at.asc";
      if (!admin) path += "&active=eq.true";
      return sbFetch(path, { auth: !!admin }).then(function (rows) {
        return Array.isArray(rows) ? rows : [];
      });
    },
    saveProduct: function (p) {
      var data = cleanProduct(p);
      if (!data.name) return Promise.reject(new Error("نام محصول را وارد کنید."));
      if (isReal) {
        if (p.id) {
          return sbFetch("/rest/v1/products?id=eq." + encodeURIComponent(p.id), {
            method: "PATCH", auth: true, body: data, prefer: "return=representation"
          }).then(function (rows) { return (rows && rows[0]) || data; });
        }
        return sbFetch("/rest/v1/products", {
          method: "POST", auth: true, body: data, prefer: "return=representation"
        }).then(function (rows) { return (rows && rows[0]) || data; });
      }
      return notConfigured();
    },
    deleteProduct: function (id) {
      if (!isReal) return notConfigured();
      return sbFetch("/rest/v1/products?id=eq." + encodeURIComponent(id),
        { method: "DELETE", auth: true });
    },

    createOrder: function (order) {
      var payload = {
        code: order.code,
        customer_name: order.customer_name,
        mobile: order.mobile,
        eitaa_id: order.eitaa_id || "",
        city: order.city || "",
        address: order.address || "",
        note: order.note || "",
        items: order.items,
        total: order.total,
        has_unpriced: !!order.has_unpriced,
        status: "new"
      };
      if (isReal) {

        return sbFetch("/rest/v1/rpc/create_order", {
          method: "POST",
          body: {
            p_customer_name: payload.customer_name,
            p_mobile: payload.mobile,
            p_eitaa_id: payload.eitaa_id,
            p_city: payload.city,
            p_address: payload.address,
            p_note: payload.note,
            p_items: (order.items || []).map(function (it) {
              return { product_id: it.product_id, qty: it.qty };
            })
          }
        }).then(function (data) {
          var saved = Array.isArray(data) ? data[0] : data;
          return Object.assign({}, payload, saved || {});
        });
      }
      return notConfigured();
    },
    listOrders: function () {
      if (!isReal) return notConfigured();
      return sbFetch("/rest/v1/orders?select=*&order=created_at.desc", { auth: true })
        .then(function (rows) { return Array.isArray(rows) ? rows : []; });
    },
    updateOrderStatus: function (id, status) {
      if (!isReal) return notConfigured();
      return sbFetch("/rest/v1/orders?id=eq." + encodeURIComponent(id), {
        method: "PATCH", auth: true, body: { status: status },
        prefer: "return=representation"
      });
    },
    deleteOrder: function (id) {
      if (!isReal) return notConfigured();
      return sbFetch("/rest/v1/orders?id=eq." + encodeURIComponent(id),
        { method: "DELETE", auth: true });
    },

    isLoggedIn: function () {
      var s = session();
      return !!(s && s.access_token &&
        (!s.expires_at || s.expires_at > Date.now() || s.refresh_token));
    },
    realLogin: function (email, password) {
      return rawFetch("/auth/v1/token?grant_type=password", {
        method: "POST",
        body: { email: String(email || "").trim(), password: password }
      }).then(function (data) {
        if (!data || !data.access_token) {
          throw new Error("ورود انجام نشد؛ ایمیل و رمز مدیر را بررسی کنید.");
        }
        saveSession(data);
      }).catch(function (err) {
        if (/Invalid login credentials/i.test(err.message)) {
          throw new Error("ایمیل یا رمز عبور اشتباه است.");
        }
        throw err;
      });
    },
    logout: function () {
      var s = session();
      clearSession();
      if (isReal && s && s.access_token) {
        rawFetch("/auth/v1/logout", { method: "POST" }, s.access_token)
          .catch(function () {  });
      }
    }
  };

  window.Store = Store;
})();
