import { DatabaseSync } from "node:sqlite";
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { items } from "./public/catalog.js";
const db = new DatabaseSync(
  process.env.FORMA_DB ||
    fileURLToPath(new URL("./forma.sqlite", import.meta.url)),
);
const sql = (q) => db.prepare(q),
  uid = () => randomBytes(24).toString("hex");
db.exec(`
 PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT,email TEXT UNIQUE,salt TEXT,pass TEXT,role TEXT,address TEXT);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,owner TEXT,expires INTEGER);
 CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY,name TEXT,category TEXT,price INTEGER,art INTEGER,description TEXT,stock INTEGER,active INTEGER);
 CREATE TABLE IF NOT EXISTS bags(owner TEXT,id INTEGER,qty INTEGER,saved INTEGER,PRIMARY KEY(owner,id));
 CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY,owner TEXT,created INTEGER,details TEXT,status TEXT);
 CREATE TABLE IF NOT EXISTS reviews(owner TEXT,id INTEGER,stars INTEGER,body TEXT,PRIMARY KEY(owner,id));`);
function addUser(name, email, pw, role = "customer") {
  const salt = uid(),
    id = uid();
  sql("INSERT INTO users VALUES(?,?,?,?,?,?,NULL)").run(
    id,
    name,
    email,
    salt,
    scryptSync(pw, salt, 64).toString("hex"),
    role,
  );
  return id;
}
if (!sql("SELECT 1 FROM products").get())
  items.forEach(([name, category, price, , , , description], i) =>
    sql("INSERT INTO products VALUES(?,?,?,?,?,?,?,1)").run(
      i + 1,
      name,
      category,
      price,
      i + 1,
      description,
      8 + i,
    ),
  );
if (!sql("SELECT 1 FROM users WHERE role='admin'").get()) {
  const pw = process.env.FORMA_ADMIN || randomBytes(12).toString("hex");
  if (!process.env.FORMA_ADMIN)
    await writeFile(
      new URL("./ADMIN-LOGIN.txt", import.meta.url),
      "Private local administrator\nEmail: admin@forma.local\nPassword: " +
        pw +
        "\nKeep this file private.",
      { mode: 0o600 },
    );
  addUser("Store manager", "admin@forma.local", pw, "admin");
}
console.log(
  "Manager login: see ADMIN-LOGIN.txt or your configured FORMA_ADMIN password.",
);
const check = (v, msg = "Invalid request") => {
  if (!v) throw new Error(msg);
};
function text(v, max = 120, min = 1) {
  check(
    typeof v === "string" && v.trim().length >= min && v.trim().length <= max,
    "Check the form fields.",
  );
  return v.trim();
}
function int(v, min = 0, max = 1000000) {
  check(
    Number.isSafeInteger(v) && v >= min && v <= max,
    "Enter a valid whole number.",
  );
  return v;
}
function bag(owner) {
  return sql(
    "SELECT id,qty,saved FROM bags WHERE owner=? AND (qty>0 OR saved=1)",
  ).all(owner);
}
function product(id) {
  return sql("SELECT * FROM products WHERE id=?").get(int(id, 1));
}
const profile = (owner) =>
  sql("SELECT name,email,role,address FROM users WHERE id=?").get(owner);
const next = { Placed: "Packed", Packed: "Shipped", Shipped: "Delivered" };
function processRequest(req, d) {
  const previous =
    req.headers.cookie?.match(/(?:^|; )forma=([a-f0-9]{48})(?:;|$)/)?.[1] || "";
  const session = sql("SELECT * FROM sessions WHERE token=? AND expires>?").get(
    previous,
    Date.now(),
  );
  let owner = session?.owner || uid(),
    token = session?.token || uid(),
    user = profile(owner),
    extra = {};
  const rotate = () => {
    sql("DELETE FROM sessions WHERE token=?").run(previous);
    token = uid();
  };
  const admin = () => check(user?.role === "admin", "Manager access only.");
  const login = () => check(user, "Please sign in first.");
  const action = d.action;
  if (action === "register" || action === "login") {
    check(!user, "Sign out first.");
    const email = text(d.email, 150).toLowerCase(),
      pw = text(d.password, 128, 8);
    check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), "Enter a valid email.");
    const account = sql("SELECT * FROM users WHERE email=?").get(email);
    let target;
    if (action === "login") {
      check(
        account &&
          timingSafeEqual(
            Buffer.from(account.pass, "hex"),
            scryptSync(pw, account.salt, 64),
          ),
        "Email or password is incorrect.",
      );
      target = account.id;
    } else {
      check(!account, "This email is registered. Please sign in.");
      target = addUser(text(d.name, 60), email, pw);
    }
    for (const r of bag(owner))
      sql(
        "INSERT INTO bags VALUES(?,?,?,?) ON CONFLICT(owner,id) DO UPDATE SET qty=min(10,bags.qty+excluded.qty),saved=max(bags.saved,excluded.saved)",
      ).run(target, r.id, r.qty, r.saved);
    sql("DELETE FROM bags WHERE owner=?").run(owner);
    owner = target;
    rotate();
  } else if (action === "logout") {
    rotate();
    owner = uid();
  } else if (action === "change") {
    const p = product(d.id);
    check(p, "Unknown product.");
    let r = bag(owner).find((x) => x.id === d.id) || { qty: 0, saved: 0 };
    if (d.save === true) r.saved = 1 - r.saved;
    else {
      const qty = int(d.qty, 0, 10);
      check(
        qty <= r.qty || (p.active && qty <= p.stock),
        "There is not enough stock.",
      );
      r.qty = qty;
    }
    sql("INSERT OR REPLACE INTO bags VALUES(?,?,?,?)").run(
      owner,
      p.id,
      r.qty,
      r.saved,
    );
  } else if (action === "checkout") {
    login();
    const lines = bag(owner)
      .filter((l) => l.qty)
      .map((l) => {
        const p = product(l.id);
        check(p.active && l.qty <= p.stock, "Stock changed. Review your bag.");
        return {
          id: p.id,
          name: p.name,
          price: p.price,
          qty: l.qty,
          art: p.art,
        };
      })
      .sort((a, b) => a.id - b.id);
    check(
      lines.length &&
        JSON.stringify(lines.map((l) => [l.id, l.qty, l.price])) ===
          JSON.stringify(d.lines),
      "Your bag or prices changed. Please review again.",
    );
    const address = {
      name: text(d.name, 60),
      phone: text(d.phone, 10, 10),
      street: text(d.street, 160, 5),
      city: text(d.city, 70),
      pin: text(d.pin, 6, 6),
    };
    check(
      /^[6-9]\d{9}$/.test(address.phone) && /^[1-9]\d{5}$/.test(address.pin),
      "Enter an Indian mobile number and PIN.",
    );
    check(["COD", "Demo"].includes(d.payment), "Select a payment method.");
    check(["", "FORMA10"].includes(d.code), "Coupon is not valid.");
    const subtotal = lines.reduce((a, b) => a + b.price * b.qty, 0),
      discount = d.code ? Math.round(subtotal * 0.1) : 0,
      delivery = subtotal >= 2500 ? 0 : 99,
      total = subtotal - discount + delivery;
    check(total === d.total, "Price changed. Refresh and check your order.");
    for (const l of lines)
      sql("UPDATE products SET stock=stock-? WHERE id=?").run(l.qty, l.id);
    const data = {
      address,
      lines,
      payment: d.payment,
      subtotal,
      discount,
      delivery,
      total,
    };
    extra.order = Number(
      sql(
        "INSERT INTO orders(owner,created,details,status) VALUES(?,?,?,'Placed')",
      ).run(owner, Date.now(), JSON.stringify(data)).lastInsertRowid,
    );
    sql("UPDATE users SET address=? WHERE id=?").run(
      JSON.stringify(address),
      owner,
    );
    sql("UPDATE bags SET qty=0 WHERE owner=?").run(owner);
  } else if (action === "status") {
    login();
    const o = sql("SELECT * FROM orders WHERE id=?").get(int(d.id, 1));
    check(
      o && (o.owner === owner || user.role === "admin"),
      "Order unavailable.",
    );
    if (d.status === "Cancelled") {
      check(
        ["Placed", "Packed"].includes(o.status),
        "Order cannot be cancelled.",
      );
      for (const l of JSON.parse(o.details).lines)
        sql("UPDATE products SET stock=stock+? WHERE id=?").run(l.qty, l.id);
    } else {
      admin();
      check(
        typeof d.status === "string" && next[o.status] === d.status,
        "Invalid order status.",
      );
    }
    sql("UPDATE orders SET status=? WHERE id=?").run(d.status, o.id);
  } else if (action === "product") {
    admin();
    const art = int(d.art, 1, items.length),
      values = [
        text(d.name, 60),
        items[art - 1][1],
        int(d.price, 1, 999999),
        art,
        text(d.description, 400),
        int(d.stock, 0, 9999),
        int(d.active, 0, 1),
      ];
    if (d.id) {
      const old = product(d.id);
      check(
        old && old.stock === d.lastStock,
        "Stock changed. Reopen product and try again.",
      );
      sql(
        "UPDATE products SET name=?,category=?,price=?,art=?,description=?,stock=?,active=? WHERE id=?",
      ).run(...values, d.id);
    } else
      sql(
        "INSERT INTO products(name,category,price,art,description,stock,active) VALUES(?,?,?,?,?,?,?)",
      ).run(...values);
  } else if (action === "review") {
    login();
    check(
      sql("SELECT details FROM orders WHERE owner=? AND status='Delivered'")
        .all(owner)
        .some((o) => JSON.parse(o.details).lines.some((l) => l.id === d.id)),
      "Only delivered items can be reviewed.",
    );
    sql("INSERT OR REPLACE INTO reviews VALUES(?,?,?,?)").run(
      owner,
      d.id,
      int(d.stars, 1, 5),
      text(d.body, 300),
    );
  } else check(action === "state");
  user = profile(owner);
  if (user?.address) user.address = JSON.parse(user.address);
  sql("INSERT OR REPLACE INTO sessions VALUES(?,?,?)").run(
    token,
    owner,
    Date.now() + 30 * 86400000,
  );
  sql("DELETE FROM sessions WHERE expires<?").run(Date.now());
  const manager = user?.role === "admin";
  const orders = !user
    ? []
    : (manager
        ? sql("SELECT * FROM orders ORDER BY id DESC").all()
        : sql("SELECT * FROM orders WHERE owner=? ORDER BY id DESC").all(owner)
      ).map((o) => ({
        id: o.id,
        created: o.created,
        status: o.status,
        ...JSON.parse(o.details),
      }));
  const products = sql(
    "SELECT * FROM products WHERE active=1 OR ?=1 OR id IN (SELECT id FROM bags WHERE owner=? AND (qty>0 OR saved=1)) ORDER BY id",
  ).all(manager ? 1 : 0, owner);
  const reviews = sql("SELECT id,stars,body FROM reviews").all();
  return {
    token,
    data: {
      user: user || null,
      products,
      orders,
      reviews,
      bag: bag(owner),
      ...extra,
    },
  };
}
const files = {
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  woff2: "font/woff2",
  webp: "image/webp",
  svg: "image/svg+xml",
};
const server = createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'",
  );
  if (req.url === "/api" && req.method === "POST") {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    try {
      check(
        req.headers["content-type"] === "application/json" &&
          (!req.headers.origin ||
            req.headers.origin === "http://" + req.headers.host),
        "Origin not allowed.",
      );
      let b = "";
      req.setEncoding("utf8");
      for await (const c of req) {
        b += c;
        check(b.length < 16000);
      }
      const d = JSON.parse(b);
      db.exec("BEGIN IMMEDIATE");
      try {
        const { data, token } = processRequest(req, d);
        db.exec("COMMIT");
        res.setHeader(
          "Set-Cookie",
          "forma=" +
            token +
            "; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000",
        );
        res.end(JSON.stringify(data));
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    } catch (e) {
      res.statusCode = 400;
      res.end(
        JSON.stringify({
          error:
            e.constructor === Error && !e.code
              ? e.message
              : "Could not process request.",
        }),
      );
    }
    return;
  }
  try {
    const path = req.url === "/" ? "/index.html" : req.url;
    if (
      !/^\/(?:lib\/|img\/)?[a-z0-9.-]+\.(js|html|css|webp|woff2|svg)$/i.test(
        path,
      )
    )
      throw Error();
    const body = await readFile(new URL("./public" + path, import.meta.url));
    res.writeHead(200, { "Content-Type": files[path.split(".").pop()] });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
server.on("error", (e) => {
  console.error(e.message);
  process.exitCode = 1;
});
server.listen(Number(process.env.PORT ?? 4188), "127.0.0.1", () => {
  const url = "http://127.0.0.1:" + server.address().port;
  console.log(url);
  if (process.argv.includes("--open") && process.platform === "win32")
    execFile("explorer.exe", [url]);
});
