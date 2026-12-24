# Forma | Full-stack shopping demo

A local technology shop with 12 original 3D product designs, customer accounts, persistent bags, wishlists, discount codes, order tracking, reviews and store management. The browser uses standard JavaScript, CSS, HTML, WebGL and a local copy of Three.js. Node.js serves the API and keeps the database in SQLite. No cloud accounts or runtime package installation required.

## Start on Windows

1. Download Node.js 24 LTS from https://nodejs.org/ if needed. Confirm with node -v in a new terminal.
2. Extract the complete ZIP to a writable folder. Open the Forma folder and double-click START.bat.
3. Open http://127.0.0.1:4188 if your default browser does not open. Keep the terminal running. Stop with Ctrl+C. Restart from the same folder to retain orders.

On macOS, Linux or Windows, open a terminal in Forma and run node server.mjs or npm start. The local Node server serves both website and API. Do not open index.html directly or upload just public to a static host. If the port is busy, stop the other instance or set PORT before starting. In PowerShell use $env:PORT=4200 then node server.mjs.

## Try the customer flow

- Open a card or View in 3D. Drag the item, use the arrows or turn on Auto spin. A static illustration is available when WebGL 2 is unavailable.
- Use the heart for the wishlist. Use + to add directly. A bag stores up to 10 units of each item and does not reserve inventory.
- Enter FORMA10 in the bag for 10% off, rounded to whole rupees. Delivery costs ₹99 below ₹2,500 before discount. Orders at or above that threshold ship free.
- Select Checkout. Create an account or sign in to merge the guest bag and wishlist into the account. Review the merged bag and select Checkout again.
- Use fictional details only. For example, try shopper@example.com, 9000000000, 10 Sample Street, Bengaluru, 560001. Use a unique demo password with at least eight characters. The address is saved when an order succeeds.
- Choose demo cash on delivery or simulated online payment. No real payment, shipping request, email or SMS is sent. Never enter payment credentials.
- Follow progress through Account → My orders. Customers may cancel placed and packed orders. The inventory is restored once. Customers can post or edit a review after delivery.

## Run the store as manager

On first start, the app creates forma.sqlite and ADMIN-LOGIN.txt in the project folder. The manager email is admin@forma.local. The password is randomly generated per new database and appears in that private file. Keep both files private. If FORMA_ADMIN was set before initial creation, use its value instead. Changing the environment later does not change an existing account.

Use a separate private window or browser profile so the manager and customer can stay signed in together. Click the person icon and sign in. Under Account select Manage products to create, edit or archive products, set prices and adjust stock. Each listing uses one of the 12 supplied design presets for artwork, specifications, finish and category. Archived listings cannot be purchased. Use Manage orders to progress an order from Placed to Packed, Shipped and Delivered. Reopen My orders in the customer window to see the change.

## Source and maintenance

- server.mjs contains the session, role, catalog, pricing, inventory and order logic. SQLite transactions prevent competing checkouts from consuming the same final unit.
- public/index.html, public/style.css and public/app.js contain the interface. public/catalog.js supplies initial product records and the viewer presets. Changes to initial prices or names do not overwrite the live database. Use Manage products for existing products.
- public/studio.js creates original geometry, materials, camera and rotation controls. public/img contains the pre-rendered product images. public/lib contains the local Three.js runtime and helpers. See licenses for the included fonts and Three.js.
- tools/render.py is an optional asset regeneration tool. Instructions in that file require Python and Playwright. No Python or build tools are needed to run the shop.
- Run npm test for the API regression suite using a separate temporary database. Optional browser test from the project directory with Python Playwright and Chromium installed uses python tests/ui.py. The script starts a separate in-memory test server. CHROME_PATH can specify a Chromium executable.

## Scope

This release runs on loopback for local demonstration and portfolio use. It includes demo payments and fulfillment only. It has no production payment gateway, password recovery, email verification, tax invoicing or shipping carrier integration. Before any public deployment, arrange HTTPS, secret management, rate limiting, backups and security review. Use fictional customer details for all demonstrations. Back up the SQLite file only after stopping the server.
