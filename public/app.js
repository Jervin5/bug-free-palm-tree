import { items } from "./catalog.js";
const $ = (id) => document.getElementById(id),
  panel = $("panel");
const paths = {
  search: "M18 10a8 8 0 11-16 0 8 8 0 1116 0M16 16l6 6",
  user: "M17 7a5 5 0 11-10 0 5 5 0 1110 0M3 22a9 8 0 0118 0",
  heart: "M12 21L3 12C-2 4 7-1 12 6C17-1 26 4 21 12Z",
  bag: "M4 7h16l1 14H3zM8 9V6a4 4 0 018 0v3",
  arrow: "M3 12h17m-7-7 7 7-7 7",
  left: "M21 12H4m7-7-7 7 7 7",
  plus: "M4 12h16M12 4v16",
  minus: "M4 12h16",
  close: "M5 5l14 14M19 5L5 19",
  filter: "M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8zM13 15h4v4h-4z",
  box: "M12 2l10 5v10l-10 5-10-5V7zm0 10L2 7m10 5 10-5m-10 5v10",
  truck:
    "M3 16H1V5h13v11H8m6 0V8h5l4 5v3h-2m-13 1a2.5 2.5 0 11-5 0 2.5 2.5 0 115 0m13 0a2.5 2.5 0 11-5 0 2.5 2.5 0 115 0",
  clock: "M22 12a10 10 0 11-20 0 10 10 0 1120 0M12 6v6l4 3",
};
const icon = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
  paths[k] +
  '"/></svg>';
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const money = (n) => "₹" + n.toLocaleString("en-IN");
const btn = (act, label, cls = "", id = "", alt = "") =>
  '<button type="button" data-act="' +
  act +
  '" class="' +
  cls +
  '" data-id="' +
  id +
  '" ' +
  (alt ? 'aria-label="' + esc(alt) + '" title="' + esc(alt) + '"' : "") +
  ">" +
  label +
  "</button>";
const pic = (p, alt = "") =>
  '<img draggable="false" src="/img/' +
  p.art +
  '.webp" alt="' +
  esc(alt) +
  '">';
let state,
  cat = "All",
  slide = 0,
  timer,
  studio,
  code = "",
  after = "account",
  busy = false,
  sceneId = 0,
  qty = 1;
const product = (id) => state.products.find((p) => p.id === id);
const entry = (id) =>
  state.bag.find((r) => r.id === id) || { qty: 0, saved: 0 };
const stock = (p) => p.active && p.stock > 0;
const reviews = (id) => state.reviews.filter((r) => r.id === id);
const rating = (id) =>
  reviews(id).reduce((n, r) => n + r.stars, 0) / (reviews(id).length || 1);
const heart = (p) =>
  btn(
    "save",
    icon("heart"),
    "heart " + (entry(p.id).saved ? "liked" : ""),
    p.id,
    (entry(p.id).saved ? "Unsave " : "Save ") + p.name,
  );
function notify(text) {
  clearTimeout(timer);
  const el = $("message");
  (panel.open ? panel : document.body).append(el);
  el.textContent = text;
  timer = setTimeout(() => (el.textContent = ""), 3000);
}
function clean() {
  document.body.append($("message"));
  $("message").textContent = "";
  studio?.destroy();
  studio = null;
  sceneId++;
}
function close() {
  clean();
  panel.close();
}
panel.oncancel = clean;
panel.onclick = (e) => {
  if (e.target === panel && e.clientX < panel.getBoundingClientRect().left)
    close();
};
function open(title, body, type = "drawer") {
  clean();
  panel.className = type;
  panel.innerHTML =
    '<div class="line title"><h2>' +
    title +
    "</h2>" +
    btn("close", icon("close"), "round", "", "Close") +
    "</div>" +
    body;
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}
async function api(action = "state", args = {}) {
  if (busy) return false;
  busy = true;
  try {
    const res = await fetch("/api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...args, action }),
    });
    const r = await res.json();
    if (!res.ok) {
      notify(r.error);
      return false;
    }
    state = r;
    render();
    return true;
  } catch {
    notify("Could not connect. Check the local server.");
    return false;
  } finally {
    busy = false;
  }
}
const headings = [
  ["Sound in", "full color."],
  ["Make every", "key count."],
  ["Your time,", "your pace."],
];
function hero() {
  const p =
    state.products.find((p) => p.id === slide + 1 && p.active) ||
    state.products.find((p) => p.active);
  if (!p) {
    $("hero").hidden = true;
    return;
  }
  $("hero").hidden = false;
  const copy = items[p.art - 1];
  const [h, l] = headings[slide];
  $("hero").className = "slide" + slide;
  $("hero").innerHTML =
    `<div class="copy"><label><i></i> FEATURED DROP &nbsp;/&nbsp; 0${slide + 1}</label><h1>${p.art === slide + 1 ? h + "<br>" + l : "Design for<br>every day."}</h1><p>${esc(p.name)} · ${esc(copy[5])}</p><div class="actions">${btn("view", "Shop now " + icon("arrow"), "primary", p.id)}<b>${money(p.price)}</b></div></div>
 <div class="orbit"><div class="ring"></div><div class="ring inner"></div></div>
 ${btn("view", pic(p, p.name), "showpiece", p.id, "Explore " + p.name)}
 ${btn("view", icon("box") + " View in 3D", "inspect", p.id)}
 <div class="slidecontrols">${btn("prev", icon("left"), "round", "", "Previous slide")}${btn("next", icon("arrow"), "round", "", "Next slide")}</div>
 <div class="dots">${[0, 1, 2].map((i) => btn("slide", "", slide === i ? "active" : "", i, "Slide " + (i + 1))).join("")}</div>`;
}
function grid() {
  const q = $("query").value.trim().toLowerCase();
  let ps = state.products.filter(
    (p) =>
      p.active &&
      (cat === "All" || p.category === cat) &&
      p.price <= +$("range").value &&
      (!$("available").checked || stock(p)) &&
      q
        .split(/\s+/)
        .every((w) =>
          [p.name, p.description, p.category, ...items[p.art - 1]]
            .join(" ")
            .toLowerCase()
            .includes(w),
        ),
  );
  const sort = $("sort").value;
  if (sort !== "default")
    ps.sort((a, b) =>
      sort === "low"
        ? a.price - b.price
        : sort === "high"
          ? b.price - a.price
          : rating(b.id) - rating(a.id),
    );
  $("heading").textContent = q
    ? "Search results (" + ps.length + ")"
    : "Shop the collection";
  $("cats").innerHTML = ["All", "Audio", "Desk", "Wearables"]
    .map(
      (t) =>
        '<button data-cat="' +
        t +
        '" aria-pressed="' +
        (t === cat) +
        '">' +
        t +
        "</button>",
    )
    .join("");
  $("grid").innerHTML =
    ps
      .map(
        (
          p,
        ) => `<article><div class="tile ${!stock(p) ? "unavailable" : ""}">${btn("view", pic(p, p.name), "object", p.id, "View " + p.name)}${heart(p)}${!stock(p) ? "<small>Sold out</small>" : p.stock < 4 ? "<small>Only " + p.stock + " left</small>" : ""}</div>
 <div class="line cardtext"><div><small>${p.category} / ${items[p.art - 1][5]}</small>${btn("view", esc(p.name), "name", p.id)}<b>${money(p.price)}</b> ${rating(p.id) ? "<small> ★ " + rating(p.id).toFixed(1) + "</small>" : ""}</div>${stock(p) ? btn("add", icon("plus"), "round add", p.id, "Add " + p.name) : ""}</div></article>`,
      )
      .join("") ||
    '<div class="empty">No matching products. ' +
      btn("reset", "Reset filters", "link") +
      "</div>";
}
function render() {
  const count = state.bag.reduce((v, r) => v + r.qty, 0),
    saved = state.bag.filter((r) => r.saved).length;
  $("wishlist").innerHTML =
    icon("heart") + (saved ? "<em>" + saved + "</em>" : "");
  $("bag").innerHTML = icon("bag") + (count ? "<em>" + count + "</em>" : "");
  document.querySelector("[data-act=account]").innerHTML = state.user
    ? "<strong>" + esc(state.user.name[0].toUpperCase()) + "</strong>"
    : icon("user");
  const limit = Math.max(6000, ...state.products.map((p) => p.price));
  if (!$("range").dataset.init || +$("range").value === +$("range").max) {
    $("range").max = limit;
    $("range").value = limit;
    $("range").dataset.init = "yes";
  }
  $("limit").textContent = money(+$("range").value);
  if (!$("hero").innerHTML) hero();
  grid();
}
function reset() {
  cat = "All";
  $("sort").value = "default";
  $("query").value = "";
  $("available").checked = false;
  $("range").value = $("range").max;
  render();
}
$("query").oninput = () => {
  if (state) {
    grid();
    $("shop").scrollIntoView();
  }
};
$("sort").onchange = grid;
$("range").oninput = render;
$("available").onchange = grid;
const quantity = (id, n, max, local = false) =>
  `<div class="quantity"><button data-act="${local ? "less" : "minus"}" data-id="${id}" aria-label="Decrease quantity" ${local && n === 1 ? "disabled" : ""}>${icon("minus")}</button><b>${n}</b><button data-act="${local ? "more" : "plus"}" data-id="${id}" aria-label="Increase quantity" ${n >= max ? "disabled" : ""}>${icon("plus")}</button></div>`;
async function details(p) {
  const it = items[p.art - 1],
    max = Math.min(10, p.stock) - entry(p.id).qty;
  qty = 1;
  open(
    "Product studio",
    `<div class="detail"><div class="stage">${pic(p, p.name)}<canvas hidden aria-label="Rotate product by dragging"></canvas><div id="rotate">Loading 3D…</div></div>
 <div class="info"><small>${p.category} / ${it[5]}</small><div class="line"><h2>${esc(p.name)}</h2>${heart(p)}</div><h3>${money(p.price)}</h3><p>${esc(p.description)}</p><div class="specs">${it[7]
   .split("|")
   .map((t) => "<span>" + t + "</span>")
   .join("")}</div><p>${stock(p) ? p.stock + " in stock" : "Unavailable"}</p>
 <div class="actions">${stock(p) && max > 0 ? '<div id="amount">' + quantity(p.id, 1, max, true) + "</div>" + btn("add", "Add to bag", "primary", p.id) : btn("cart", "View bag", "primary")}</div>
 <h4>Verified reviews (${reviews(p.id).length})</h4>${
   reviews(p.id)
     .map((r) => "<p>★ " + r.stars + " · " + esc(r.body) + "</p>")
     .join("") || "<p>No reviews yet.</p>"
 }</div></div>`,
    "wide",
  );
  const key = sceneId;
  try {
    const mod = await import("./studio.js");
    if (key !== sceneId) return;
    const c = panel.querySelector("canvas");
    studio = mod.studio(c);
    studio.load(it[3], it[4]);
    c.hidden = false;
    c.previousElementSibling.hidden = true;
    $("rotate").innerHTML =
      btn("left", "↶", "round", "", "Rotate left") +
      btn("spin", "Auto spin", "pill") +
      btn("right", "↷", "round", "", "Rotate right");
  } catch {
    if (key === sceneId)
      $("rotate").textContent = "Product image · 3D unavailable";
  }
}
function cartData() {
  const lines = state.bag
    .filter((r) => r.qty)
    .map((r) => ({ ...product(r.id), qty: r.qty }))
    .sort((a, b) => a.id - b.id);
  const subtotal = lines.reduce((a, p) => a + p.price * p.qty, 0),
    discount = code ? Math.round(subtotal * 0.1) : 0,
    delivery = subtotal >= 2500 ? 0 : 99;
  return {
    lines,
    subtotal,
    discount,
    delivery,
    total: subtotal - discount + delivery,
  };
}
function totals(c) {
  return `<div class="totals"><div class="line">Subtotal <b>${money(c.subtotal)}</b></div>${c.discount ? '<div class="line">FORMA10 <b>−' + money(c.discount) + "</b></div>" : ""}<div class="line">Delivery <b>${c.delivery ? money(c.delivery) : "Free"}</b></div><h3 class="line">Total <b>${money(c.total)}</b></h3></div>`;
}
const empty = (t) =>
  '<div class="empty">' +
  t +
  btn("close", "Continue shopping", "primary") +
  "</div>";
function cart(saved = false) {
  const c = cartData(),
    ps = saved
      ? state.bag.filter((r) => r.saved).map((r) => product(r.id))
      : c.lines;
  const blocked = ps.some((p) => !stock(p) || p.stock < p.qty);
  open(
    saved ? "Wishlist" : "Shopping bag",
    !ps.length
      ? empty(saved ? "Your wishlist is empty." : "Your bag is empty.")
      : ps
          .map(
            (p) =>
              `<div class="item">${btn("view", pic(p), "thumb", p.id, "View " + p.name)}<div><b>${esc(p.name)}</b><p>${money(p.price)} ${!stock(p) || p.stock < p.qty ? " · Unavailable quantity" : ""}</p>${saved ? (stock(p) ? btn("add", "Add to bag", "link", p.id) : "") : quantity(p.id, p.qty, Math.min(p.stock, 10))}</div>${btn(saved ? "unsave" : "remove", icon("close"), "round", p.id, "Remove " + p.name)}</div>`,
          )
          .join("") +
          (saved
            ? ""
            : `<form id="coupon" class="actions"><input aria-label="Promo code" placeholder="Promo code" name="code" value="${code}"><button class="pill">${code ? "Remove" : "Apply"}</button></form>${totals(c)}${blocked ? "<p>Remove or reduce unavailable items.</p>" : btn("checkout", "Checkout " + icon("arrow"), "primary full")} `),
  );
}
const field = (name, label, val = "", type = "text", attrs = "") =>
  `<label>${label}<input required name="${name}" type="${type}" value="${esc(val)}" ${attrs}></label>`;
function auth(reg = false) {
  open(
    reg ? "Create account" : "Sign in",
    `<form id="${reg ? "register" : "login"}">${reg ? field("name", "Full name", "", "text", 'maxlength="60"') : ""}${field("email", "Email", "", "email")}${field("password", "Password · 8 or more characters", "", "password", 'minlength="8" maxlength="128"')}<button class="primary full">${reg ? "Register" : "Sign in"}</button>${btn(reg ? "login" : "register", reg ? "Already registered? Sign in" : "Create an account", "link full")}</form>`,
  );
}
function account() {
  if (!state.user) {
    after = "account";
    return auth();
  }
  open(
    "My account",
    `<h3>${esc(state.user.name)}</h3><p>${esc(state.user.email)}</p>${state.user.role === "admin" ? btn("manage", "Manage products", "primary full") : ""}${btn("orders", state.user.role === "admin" ? "Manage orders" : "My orders", "pill full")}${btn("wishlist", "Wishlist", "pill full")}${btn("logout", "Sign out", "link full")}`,
  );
}
function checkout() {
  if (!state.user) {
    after = "checkout";
    return auth();
  }
  const c = cartData(),
    a = state.user.address || {};
  open(
    "Checkout",
    `<p>Demo store · No real payment or shipment. Use sample address details.</p><form id="checkout">${field("name", "Recipient", a.name || state.user.name)}${field("phone", "Mobile number", a.phone, "tel", 'pattern="[6-9][0-9]{9}" maxlength="10"')}${field("street", "Delivery address", a.street, "text", 'minlength="5"')}${field("city", "City", a.city)}${field("pin", "PIN code", a.pin, "text", 'pattern="[1-9][0-9]{5}" maxlength="6"')}<label>Payment<select name="payment"><option value="COD">Cash on delivery · demo</option><option value="Demo">Simulated online payment</option></select></label>${c.lines.map((p) => "<p>" + esc(p.name) + " × " + p.qty + "</p>").join("")}${totals(c)}<button class="primary full">Place order · ${money(c.total)}</button></form>`,
  );
}
function orders(id) {
  if (!state.user) {
    after = "orders";
    return auth();
  }
  const list = state.orders.filter((o) => !id || o.id === id),
    manager = state.user.role === "admin";
  open(
    id ? "Order confirmed ✓" : manager ? "All orders" : "My orders",
    list
      .map((o) => {
        const a = o.address,
          steps = ["Placed", "Packed", "Shipped", "Delivered"],
          idx = steps.indexOf(o.status);
        return `<section class="receipt"><div class="line"><b>#FM${String(o.id).padStart(5, "0")}</b><small>${new Date(o.created).toLocaleDateString("en-IN")}</small></div>
 ${idx < 0 ? "<p>Cancelled</p>" : '<div class="tracking">' + steps.map((s, i) => '<span class="' + (i <= idx ? "done" : "") + '">' + s + "</span>").join("") + "</div>"}
 ${o.lines.map((l) => '<div class="item">' + pic(l) + "<div>" + esc(l.name) + " × " + l.qty + "<br>" + money(l.price * l.qty) + (idx === 3 ? btn("review", "Rate item", "link", l.id) : "") + "</div></div>").join("")}
 <p>${esc(a.name)} · ${esc(a.phone)}<br>${esc(a.street)}, ${esc(a.city)} ${esc(a.pin)}<br>${o.payment === "COD" ? "Cash on delivery" : "Simulated payment"} · Demo order</p>${totals(o)}
 ${manager && idx >= 0 && idx < 3 ? btn("advance", "Mark as " + steps[idx + 1], "primary full", o.id) : ""}
 ${idx === 0 || idx === 1 ? btn("cancel", "Cancel order", "link full", o.id) : ""}</section>`;
      })
      .join("") || empty("No orders yet."),
  );
}
function manage() {
  open(
    "Product manager",
    btn("new", "New product +", "primary full") +
      state.products
        .map(
          (p) =>
            '<div class="item">' +
            pic(p) +
            "<div>" +
            esc(p.name) +
            "<p>" +
            p.stock +
            " units · " +
            (p.active ? "Active" : "Archived") +
            "</p></div>" +
            btn("edit", "Edit", "link", p.id) +
            "</div>",
        )
        .join(""),
  );
}
function edit(p = {}) {
  open(
    p.id ? "Edit product" : "New product",
    `<form id="product" data-id="${p.id || 0}" data-stock="${p.stock || 0}">${field("name", "Product name", p.name)}<label>Design, specifications &amp; category<select name="art">${items.map((i, j) => '<option value="' + (j + 1) + '" ' + (p.art === j + 1 ? "selected" : "") + ">" + i[0] + " · " + i[1] + "</option>").join("")}</select></label>${field("price", "Price in ₹", p.price, "number", 'min="1"')}${field("stock", "Stock", p.stock, "number", 'min="0"')}${field("description", "Description", p.description)}<label>Status<select name="active"><option value="1">Active</option><option value="0" ${p.active === 0 ? "selected" : ""}>Archived</option></select></label><button class="primary full">Save product</button></form>`,
  );
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (!b || !state || busy) return;
  const { act, cat: category } = b.dataset,
    id = Number(b.dataset.id),
    p = product(id),
    r = entry(id);
  if (category) {
    cat = category;
    $("query").value = "";
    grid();
    if (b.closest("nav")) $("shop").scrollIntoView();
    return;
  }
  switch (act) {
    case "next":
    case "prev":
    case "slide":
      slide = act === "slide" ? id : (slide + (act === "next" ? 1 : 2)) % 3;
      hero();
      break;
    case "view":
      details(p);
      break;
    case "filter":
      $("extra").hidden = !$("extra").hidden;
      break;
    case "reset":
      reset();
      break;
    case "close":
      close();
      break;
    case "cart":
      if (await api()) cart();
      break;
    case "wishlist":
      cart(true);
      break;
    case "more":
    case "less":
      qty += act === "more" ? 1 : -1;
      $("amount").innerHTML = quantity(
        id,
        qty,
        Math.min(10, p.stock) - r.qty,
        true,
      );
      break;
    case "spin":
      b.textContent = studio.auto() ? "Pause" : "Auto spin";
      break;
    case "left":
    case "right":
      studio.turn(act === "left" ? -0.5 : 0.5);
      break;
    case "save":
    case "unsave":
      if (await api("change", { id, save: true })) {
        if (act === "unsave") cart(true);
        else if (panel.open) b.outerHTML = heart(p);
        notify(r.saved ? "Removed from wishlist" : "Saved to wishlist");
      }
      break;
    case "add":
    case "minus":
    case "plus":
    case "remove": {
      const n =
        act === "remove"
          ? 0
          : r.qty +
            (act === "minus"
              ? -1
              : act === "add" && b.closest(".info")
                ? qty
                : 1);
      if (n > 10) return notify("Maximum 10 of each item.");
      if (await api("change", { id, qty: n })) {
        if (act !== "add" || panel.open) cart();
        if (act === "add") {
          notify("Added " + p.name + " to your bag");
          $("bag").animate(
            [{ transform: "scale(1.3)" }, { transform: "scale(1)" }],
            300,
          );
        }
      }
      break;
    }
    case "account":
      if (await api()) account();
      break;
    case "login":
    case "register":
      auth(act === "register");
      break;
    case "logout":
      if (await api("logout")) {
        code = "";
        close();
        hero();
        notify("Signed out");
      }
      break;
    case "checkout":
      checkout();
      break;
    case "orders":
      if (await api()) orders();
      break;
    case "cancel":
      open(
        "Cancel this order?",
        "<p>All items in this order will be returned to stock.</p>" +
          btn("confirm", "Yes, cancel order", "primary full", id) +
          btn("orders", "Keep my order", "link full"),
      );
      break;
    case "confirm":
    case "advance": {
      const o = state.orders.find((o) => o.id === id);
      if (
        await api("status", {
          id,
          status:
            act === "confirm"
              ? "Cancelled"
              : { Placed: "Packed", Packed: "Shipped", Shipped: "Delivered" }[
                  o.status
                ],
        })
      )
        orders();
      break;
    }
    case "review":
      open(
        "Product review",
        `<form id="review" data-id="${id}"><label>Stars<select name="stars">${[5, 4, 3, 2, 1].map((s) => "<option>" + s + "</option>").join("")}</select></label>${field("body", "Your review", "", "text", 'maxlength="300"')}<button class="primary full">Save review</button></form>`,
      );
      break;
    case "manage":
      manage();
      break;
    case "new":
      edit();
      break;
    case "edit":
      edit(p);
      break;
    case "help":
      open(
        "Shopping guide",
        "<p>Shipping is ₹99 or free from ₹2,500 before discounts. Use FORMA10 to save 10% on products. A bag does not reserve inventory.</p><p>Register to order. Track purchases in My orders. You can cancel until shipping, then review a product once delivered.</p><p>This local demo never collects payment details or sends shipments.</p>",
      );
      break;
  }
});
document.addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.target,
    d = Object.fromEntries(new FormData(form)),
    action = form.id;
  if (action === "coupon") {
    if (!code && d.code.trim().toUpperCase() !== "FORMA10")
      return notify("Enter FORMA10 for 10% off.");
    code = code ? "" : "FORMA10";
    cart();
    return;
  }
  if (action === "product") {
    for (const k of ["stock", "price", "art", "active"]) d[k] = Number(d[k]);
    d.id = Number(form.dataset.id);
    d.lastStock = Number(form.dataset.stock);
  }
  if (action === "review") {
    d.id = Number(form.dataset.id);
    d.stars = Number(d.stars);
  }
  if (action === "checkout") {
    const c = cartData();
    d.total = c.total;
    d.lines = c.lines.map((p) => [p.id, p.qty, p.price]);
    d.code = code;
  }
  if (!(await api(action, d))) {
    if (action === "checkout") {
      if (await api()) {
        cart();
        notify("Check your details, quantities and current prices.");
      }
    }
    return;
  }
  if (action === "register" || action === "login") {
    const route = after;
    after = "account";
    if (route === "checkout") cart();
    else if (route === "orders") orders();
    else account();
  } else if (action === "product") {
    hero();
    manage();
    notify("Product saved");
  } else if (action === "review") {
    orders();
    notify("Review saved");
  } else if (action === "checkout") {
    code = "";
    orders(state.order);
  }
});
api();
