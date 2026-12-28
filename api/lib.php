<?php
/* Babyglee backend: shared helpers (config, database, settings, products). PHP 7.4+ / 8.x, MySQL (cPanel) or SQLite (local testing). */
declare(strict_types=1);
date_default_timezone_set('Asia/Dhaka');

const BG_STATUSES = ['pending' => 'Pending', 'confirmed' => 'Confirmed', 'shipped' => 'Shipped', 'delivered' => 'Delivered', 'cancelled' => 'Cancelled', 'returned' => 'Returned'];
const BG_SIZES = [21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36];
const BG_DEFAULTS = ['whatsapp' => '8801974974973', 'delivery_dhaka' => '60', 'delivery_outside' => '120', 'reviews_label' => '500+ reviews', 'gtm_id' => '', 'gtm_src' => '',
    'meta_pixel_id' => '', 'meta_capi_token' => '', 'meta_test_code' => '', 'meta_api_version' => 'v23.0', 'sgtm_mp_url' => '', 'sgtm_mode' => 'recovered',
    'biz_name' => 'Babyglee', 'biz_phone' => '+880 1974-974973', 'biz_address' => 'Pallabi, Mirpur 12, Dhaka', 'invoice_note' => 'Exchange within 72 hours of delivery. Thank you for shopping with Babyglee!'];

function cfg(): array {
    static $c = null;
    if ($c === null) {
        $f = getenv('BG_CONFIG') ?: __DIR__ . '/config.php';
        if (!is_file($f)) { http_response_code(503); header('Content-Type: text/plain'); exit('Backend is not configured yet: copy api/config.sample.php to api/config.php and fill it in.'); }
        $c = require $f;
    }
    return $c;
}

function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $d = cfg()['db'];
    try {
        if (($d['driver'] ?? 'mysql') === 'sqlite') {
            $pdo = new PDO('sqlite:' . $d['path']);
            $pdo->exec('PRAGMA busy_timeout = 5000');
        } else {
            $pdo = new PDO('mysql:host=' . ($d['host'] ?? 'localhost') . ';dbname=' . $d['name'] . ';charset=utf8mb4', $d['user'], $d['pass']);
        }
    } catch (Throwable $e) {
        error_log('Babyglee DB connect failed: ' . $e->getMessage());
        http_response_code(503); header('Content-Type: text/plain'); exit('Database connection failed. Check api/config.php.');
    }
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    migrate($pdo, ($d['driver'] ?? 'mysql') === 'sqlite');
    return $pdo;
}

function migrate(PDO $pdo, bool $sqlite): void {
    $ai = $sqlite ? 'INTEGER PRIMARY KEY AUTOINCREMENT' : 'INT AUTO_INCREMENT PRIMARY KEY';
    $eng = $sqlite ? '' : ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4';
    $ver = 0;
    try { $ver = (int) $pdo->query("SELECT v FROM settings WHERE k = 'schema_version'")->fetchColumn(); } catch (Throwable $e) { /* first run */ }
    if ($ver >= 17) return;
    if ($ver === 16) { migrate_17($pdo); return; }
    if ($ver === 15) { migrate_16($pdo); return; }
    if ($ver === 14) { migrate_15($pdo); return; }
    if ($ver === 13) { migrate_14($pdo); return; }   // only the new steps: the older ones would put back names and prices changed in the admin
    if ($ver < 1) {
    $ai = $sqlite ? 'INTEGER PRIMARY KEY AUTOINCREMENT' : 'INT AUTO_INCREMENT PRIMARY KEY';
    $eng = $sqlite ? '' : ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4';
    $pdo->exec("CREATE TABLE IF NOT EXISTS settings (k VARCHAR(64) PRIMARY KEY, v TEXT)$eng");
    $pdo->exec("CREATE TABLE IF NOT EXISTS products (id $ai, slug VARCHAR(80) NOT NULL UNIQUE, sku VARCHAR(60) NOT NULL, name VARCHAR(150) NOT NULL, color VARCHAR(80) NOT NULL DEFAULT '',
        color_hex VARCHAR(9) NOT NULL DEFAULT '#24babc', img VARCHAR(255) NOT NULL DEFAULT '', price INT NOT NULL, list_price INT NOT NULL, price_usd INT NOT NULL DEFAULT 0,
        sizes VARCHAR(255) NOT NULL DEFAULT '', page VARCHAR(120) NOT NULL DEFAULT '', active TINYINT NOT NULL DEFAULT 1, sort INT NOT NULL DEFAULT 0, created_at DATETIME NOT NULL)$eng");
    $pdo->exec("CREATE TABLE IF NOT EXISTS orders (id VARCHAR(20) PRIMARY KEY, created_at DATETIME NOT NULL, status VARCHAR(20) NOT NULL DEFAULT 'pending', source VARCHAR(20) NOT NULL DEFAULT 'store',
        name VARCHAR(120) NOT NULL, phone VARCHAR(20) NOT NULL, email VARCHAR(160) NOT NULL DEFAULT '', district VARCHAR(60) NOT NULL DEFAULT '', address TEXT, area VARCHAR(30) NOT NULL DEFAULT '',
        subtotal INT NOT NULL, delivery INT NOT NULL, total INT NOT NULL, payment VARCHAR(40) NOT NULL DEFAULT 'Cash on Delivery', items TEXT, tracking TEXT,
        ip VARCHAR(45) NOT NULL DEFAULT '', user_agent VARCHAR(400) NOT NULL DEFAULT '', note TEXT, capi_status VARCHAR(120) NOT NULL DEFAULT '')$eng");
    $pdo->exec("CREATE TABLE IF NOT EXISTS order_log (id $ai, order_id VARCHAR(20) NOT NULL, created_at DATETIME NOT NULL, status VARCHAR(20) NOT NULL, note TEXT)$eng");
    $pdo->exec("CREATE TABLE IF NOT EXISTS login_attempts (id $ai, ip VARCHAR(45) NOT NULL, created_at DATETIME NOT NULL)$eng");
    foreach (['CREATE INDEX idx_orders_created ON orders (created_at)', 'CREATE INDEX idx_orders_status ON orders (status)', 'CREATE INDEX idx_orders_phone ON orders (phone)', 'CREATE INDEX idx_log_order ON order_log (order_id)'] as $q) {
        try { $pdo->exec($q); } catch (Throwable $e) { /* index already exists */ }
    }
    if (!(int) $pdo->query('SELECT COUNT(*) FROM products')->fetchColumn()) {
        $seed = [['blue-beige', 'Blue & Beige', '#3d7fa5', 'blue-beige'], ['grey', 'Charcoal Grey', '#8a9096', 'grey'],
            ['navy-brown', 'Dark Navy', '#26335a', 'navy-brown'], ['black', 'Black', '#262626', 'black'], ['sky-blue', 'Multi Color', '#3fb4e8', 'sky-blue-yellow']];
        $st = $pdo->prepare('INSERT INTO products (slug, sku, name, color, color_hex, img, price, list_price, price_usd, sizes, page, active, sort, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,1,?,?)');
        foreach ($seed as $i => $s) {
            $st->execute(['bounce-' . $s[0], 'BSTD-01-' . strtoupper($s[0]), 'Sneaker – ' . $s[1], $s[1], $s[2], 'img/' . $s[3] . '.webp', $s[0] === 'sky-blue' ? 1800 : 1290, 1800, 35, implode(',', BG_SIZES), '#shop', $i, now()]);
        }
    }
    }
    /* version 2: purchase price (cost) for profit, courier details on orders */
    foreach (["ALTER TABLE products ADD COLUMN cost INT NOT NULL DEFAULT 0", "ALTER TABLE orders ADD COLUMN cost INT NOT NULL DEFAULT 0",
        "ALTER TABLE orders ADD COLUMN courier VARCHAR(60) NOT NULL DEFAULT ''", "ALTER TABLE orders ADD COLUMN tracking_code VARCHAR(80) NOT NULL DEFAULT ''"] as $q) {
        try { $pdo->exec($q); } catch (Throwable $e) { /* column already exists */ }
    }
    /* version 3: size variations with their own stock */
    $pdo->exec("CREATE TABLE IF NOT EXISTS variants (product_id INT NOT NULL, size INT NOT NULL, stock INT NOT NULL DEFAULT 0, PRIMARY KEY (product_id, size))" . ($sqlite ? '' : ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'));
    foreach (["ALTER TABLE products ADD COLUMN track_stock TINYINT NOT NULL DEFAULT 0", "ALTER TABLE orders ADD COLUMN stock_held TINYINT NOT NULL DEFAULT 0"] as $q) {
        try { $pdo->exec($q); } catch (Throwable $e) { /* column already exists */ }
    }
    $has = $pdo->prepare('SELECT COUNT(*) FROM variants WHERE product_id = ?'); $ins = $pdo->prepare('INSERT INTO variants (product_id, size, stock) VALUES (?, ?, 0)');
    foreach ($pdo->query('SELECT id, sizes FROM products')->fetchAll() as $r) {
        $has->execute([$r['id']]); if ((int) $has->fetchColumn()) continue;
        foreach (array_unique(array_filter(array_map('intval', explode(',', (string) $r['sizes'])))) as $s) $ins->execute([$r['id'], $s]);
    }
    /* version 4: incomplete orders (checkout started, not finished) */
    $pdo->exec("CREATE TABLE IF NOT EXISTS leads (id $ai, token VARCHAR(40) NOT NULL UNIQUE, created_at DATETIME NOT NULL, updated_at DATETIME NOT NULL, status VARCHAR(12) NOT NULL DEFAULT 'new',
        source VARCHAR(20) NOT NULL DEFAULT 'store', name VARCHAR(120) NOT NULL DEFAULT '', phone VARCHAR(20) NOT NULL, email VARCHAR(160) NOT NULL DEFAULT '', district VARCHAR(60) NOT NULL DEFAULT '',
        address TEXT, area VARCHAR(30) NOT NULL DEFAULT '', items TEXT, tracking TEXT, ip VARCHAR(45) NOT NULL DEFAULT '', note TEXT)$eng");
    try { $pdo->exec('CREATE INDEX idx_leads_phone ON leads (phone)'); } catch (Throwable $e) { /* index already exists */ }
    /* version 5: staff accounts, who did what, ad spend */
    $pdo->exec("CREATE TABLE IF NOT EXISTS users (id $ai, username VARCHAR(40) NOT NULL UNIQUE, name VARCHAR(80) NOT NULL, pass_hash VARCHAR(255) NOT NULL, role VARCHAR(10) NOT NULL DEFAULT 'staff', active TINYINT NOT NULL DEFAULT 1, created_at DATETIME NOT NULL)$eng");
    $pdo->exec("CREATE TABLE IF NOT EXISTS ad_spend (id $ai, day DATE NOT NULL, campaign VARCHAR(190) NOT NULL, amount INT NOT NULL, note VARCHAR(200) NOT NULL DEFAULT '')$eng");
    foreach (["ALTER TABLE order_log ADD COLUMN by_user VARCHAR(80) NOT NULL DEFAULT ''", "ALTER TABLE orders ADD COLUMN created_by VARCHAR(80) NOT NULL DEFAULT ''"] as $q) {
        try { $pdo->exec($q); } catch (Throwable $e) { /* column already exists */ }
    }
    /* the single admin password of earlier versions becomes the user "admin" */
    $old = $pdo->query("SELECT v FROM settings WHERE k = 'admin_hash'")->fetchColumn();
    if ($old && !(int) $pdo->query('SELECT COUNT(*) FROM users')->fetchColumn()) {
        $pdo->prepare("INSERT INTO users (username, name, pass_hash, role, active, created_at) VALUES ('admin', 'Admin', ?, 'admin', 1, ?)")->execute([$old, now()]);
        $pdo->exec("DELETE FROM settings WHERE k = 'admin_hash'");
    }
    /* version 6: product photo gallery and customer reviews (text or screenshot, added by the admin) */
    try { $pdo->exec("ALTER TABLE products ADD COLUMN images TEXT"); } catch (Throwable $e) { /* column already exists */ }
    $pdo->exec("CREATE TABLE IF NOT EXISTS reviews (id $ai, name VARCHAR(80) NOT NULL, city VARCHAR(60) NOT NULL DEFAULT '', rating INT NOT NULL DEFAULT 5, body TEXT, img VARCHAR(255) NOT NULL DEFAULT '',
        active TINYINT NOT NULL DEFAULT 1, sort INT NOT NULL DEFAULT 0, created_at DATETIME NOT NULL)$eng");
    set_setting('schema_version', '6');
    /* version 7: durable delivery of server-side Purchase events (state, tries, next try) and the customer's user agent on incomplete orders */
    foreach (["ALTER TABLE orders ADD COLUMN dispatch TEXT", "ALTER TABLE orders ADD COLUMN dispatch_state VARCHAR(10) NOT NULL DEFAULT ''", "ALTER TABLE orders ADD COLUMN dispatch_next DATETIME NULL",
        "ALTER TABLE leads ADD COLUMN user_agent VARCHAR(400) NOT NULL DEFAULT ''"] as $q) {
        try { $pdo->exec($q); } catch (Throwable $e) { /* column already exists */ }
    }
    set_setting('schema_version', '7');
    /* version 8: the international price is US$30 (was US$15): only products still at the old default 15 are changed, a price you set yourself is kept */
    try { $pdo->exec("UPDATE products SET price_usd = 30 WHERE price_usd = 15"); } catch (Throwable $e) { /* products table cannot be missing here */ }
    set_setting('schema_version', '8');
    /* version 9: the international price is EUR 35 (the field price_usd keeps its name): only products still at an old default (15 or 30) are changed, a price you set yourself is kept.
       The five products get the new names and colours (matched by slug; slug, SKU and photo stay). */
    try { $pdo->exec("UPDATE products SET price_usd = 35 WHERE price_usd IN (15, 30)"); } catch (Throwable $e) { /* products table cannot be missing here */ }
    foreach (['bounce-sky-blue' => 'Multi Color', 'bounce-blue-beige' => 'Blue & Beige', 'bounce-grey' => 'Charcoal Grey', 'bounce-navy-brown' => 'Dark Navy', 'bounce-black' => 'Black'] as $slug => $color) {
        try { $pdo->prepare('UPDATE products SET name = ?, color = ? WHERE slug = ?')->execute(['Sneaker – ' . $color, $color, $slug]); } catch (Throwable $e) { /* keep going */ }
    }
    set_setting('schema_version', '9');
    /* version 10: the owner's real customer reviews from the main website (babygleebd.com/welcome/Bangladesh, the Facebook page reviews), as given by the owner.
       Only when no review exists yet, so reviews added in Admin are never duplicated. Name and text exactly as published (a cut-off sentence is shortened to its last full sentence, nothing is added),
       no photos and no star rating (rating 0 shows no stars and is not counted in the average). Edit or remove them in Admin > Reviews. */
    try {
        if (!(int) $pdo->query('SELECT COUNT(*) FROM reviews')->fetchColumn()) {
            $rv = [['Arnia Antor', 'Third time purchase from Babyglee. Alhamdulillah products are same as the picture.'],
                ['Tyeba Ahasan', '1st time purchased from here and the shoe is so nice and comfortable, my son loves it sooo much.'],
                ['Hafsa Akther', 'There product are awesome'],
                ['Shirajum Munira Reme', '1st purchased from Babyglee..my baby loves them so much.'],
                ['Sumya Rani', 'very happy after getting the product. products are the same as shown in the picture.'],
                ['Sumaiya Farhin Mou', "I'm a regular customer of Babyglee. Must say their product quality is good."],
                ['Sabab Sohani Kazi', 'I have bought 5 pairs of shoes from babyglee.'],
                ['Sumona Ahmed Mim', 'So much adorable and soft designed shoes I have ever seen.'],
                ['Naz Mahmud', 'It’s really nice experience with Babyglee. Very nice products with quality service . Thank you...'],
                ['Sharmin Simi', 'Happy with Babyglee super first service nd there products are also good..thank you Babyglee..']];
            $ins = $pdo->prepare("INSERT INTO reviews (name, city, rating, body, img, active, sort, created_at) VALUES (?, '', 0, ?, '', 1, ?, ?)");
            foreach ($rv as $i => $r) $ins->execute([$r[0], $r[1], 100 - $i, now()]);
        }
    } catch (Throwable $e) { /* reviews table missing: nothing to seed */ }
    set_setting('schema_version', '10');
    /* version 11: Multi Color is sold at its full price, 1,800 taka, without a discount: the old price equals the price, so the shop shows no strike-through and no "Save %".
       Only while it still has the old 1,290 price, so a price you set yourself in Admin > Products is kept. */
    try { $pdo->exec("UPDATE products SET price = 1800, list_price = 1800 WHERE (slug = 'bounce-sky-blue' OR sku = 'BSTD-01-SKY-BLUE') AND price = 1290"); } catch (Throwable $e) { error_log('Babyglee migration 11: ' . $e->getMessage()); }
    set_setting('schema_version', '11');
    /* version 12: the products without a discount go last, so Multi Color (full price, no discount) moves to the end of the list.
       Only while it is still the first one, so an order you set yourself in Admin > Products is kept. */
    try {
        $mc = $pdo->query("SELECT id, sort FROM products WHERE slug = 'bounce-sky-blue' OR sku = 'BSTD-01-SKY-BLUE' ORDER BY id LIMIT 1")->fetch();
        $mm = $pdo->query('SELECT MIN(sort) AS lo, MAX(sort) AS hi FROM products')->fetch();
        if ($mc && (int) $mc['sort'] <= (int) $mm['lo']) $pdo->prepare('UPDATE products SET sort = ? WHERE id = ?')->execute([(int) $mm['hi'] + 1, $mc['id']]);
    } catch (Throwable $e) { error_log('Babyglee migration 12: ' . $e->getMessage()); }
    set_setting('schema_version', '12');
    /* version 13: product label (e.g. "New · Exclusive") and the exclusive Macaw Series, added first in the shop (EU 26-30, stock not counted).
       Only added once; after that it is edited in Admin > Products like any other product. */
    try { $pdo->exec("ALTER TABLE products ADD COLUMN tag VARCHAR(40) NOT NULL DEFAULT ''"); } catch (Throwable $e) { /* column already exists */ }
    try {
        $have = $pdo->prepare('SELECT COUNT(*) FROM products WHERE slug = ?'); $have->execute(['macaw-series']);
        if (!(int) $have->fetchColumn()) {
            $lo = (int) $pdo->query('SELECT COALESCE(MIN(sort), 0) FROM products')->fetchColumn();
            $pdo->prepare('INSERT INTO products (slug, sku, name, color, color_hex, img, images, price, list_price, price_usd, sizes, page, active, sort, tag, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1,?,?,?)')
                ->execute(['macaw-series', 'BMAC-01-MACAW', 'Sneaker – Macaw Series', 'Macaw Series', '#2f5fae', 'img/macaw-1.webp', json_encode(['img/macaw-2.webp', 'img/macaw-3.webp', 'img/macaw-4.webp', 'img/macaw-5.webp', 'img/macaw-6.webp', 'img/macaw-7.webp']),
                    2190, 2190, 0, '26,27,28,29,30', '#shop', $lo - 1, 'New · Exclusive', now()]);
            $pid = (int) $pdo->query("SELECT id FROM products WHERE slug = 'macaw-series'")->fetchColumn();
            $vi = $pdo->prepare('INSERT INTO variants (product_id, size, stock) VALUES (?, ?, 0)');
            foreach ([26, 27, 28, 29, 30] as $sz) $vi->execute([$pid, $sz]);
        }
    } catch (Throwable $e) { error_log('Babyglee migration 13: ' . $e->getMessage()); }
    set_setting('schema_version', '13');
    migrate_14($pdo);
}

function migrate_14(PDO $pdo): void {
    /* version 14: the owner's photo galleries for the five Bounce products: the first photo becomes the main photo, the rest go under "More photos".
       Only for a product that still has its original cut-out photo and no gallery, so photos you set yourself in Admin > Products are kept. */
    foreach ([
        'bounce-blue-beige' => ['blue-beige', ['blue-beige-01-angled-pair', 'blue-beige-02-front-pair', 'blue-beige-03-front-and-side', 'blue-beige-04-top-and-side']],
        'bounce-grey' => ['grey', ['grey-01-outsole-and-front', 'grey-02-front-pair', 'grey-03-top-and-side', 'grey-04-side-pair']],
        'bounce-navy-brown' => ['navy-brown', ['navy-01-angled-pair', 'navy-02-outsole-and-front', 'navy-03-front-pair', 'navy-04-rear-quarter-pair', 'navy-05-side-pair']],
        'bounce-black' => ['black', ['black-01-angled-pair', 'black-02-upper-detail', 'black-03-outsole-and-front', 'black-04-side-pair', 'black-05-top-and-side']],
        'bounce-sky-blue' => ['sky-blue-yellow', ['multi-color-01-front-pair', 'multi-color-02-angled-pair', 'multi-color-03-side-profile', 'multi-color-04-front-and-side']],
    ] as $slug => [$old, $g]) {
        try {
            $g = array_map(fn($n) => 'img/' . $n . '.webp', $g);
            $pdo->prepare("UPDATE products SET img = ?, images = ? WHERE slug = ? AND img = ? AND (images IS NULL OR images IN ('', '[]'))")->execute([$g[0], json_encode(array_slice($g, 1)), $slug, 'img/' . $old . '.webp']);
        } catch (Throwable $e) { error_log('Babyglee migration 14: ' . $e->getMessage()); }
    }
    set_setting('schema_version', '14');
    migrate_15($pdo);
}

/* version 15: the Macaw no longer shows the old price 4,500 (no record that it was ever sold at it). Runs once and only if that price is still there; set a verified regular price in Admin > Products > Old price. */
function migrate_15(PDO $pdo): void {
    try { $pdo->exec("UPDATE products SET list_price = price WHERE sku = 'BMAC-01-MACAW' AND list_price = 4500"); } catch (Throwable $e) { error_log('Babyglee migration 15: ' . $e->getMessage()); }
    set_setting('schema_version', '15');
    migrate_16($pdo);
}

/* version 16: the on-foot photo becomes the second photo of the six styles. Runs once; the main photo and the other photos stay as they are in the admin. */
function migrate_16(PDO $pdo): void {
    foreach (['macaw-series' => 'macaw', 'bounce-blue-beige' => 'blue-beige', 'bounce-grey' => 'grey', 'bounce-navy-brown' => 'navy', 'bounce-black' => 'black', 'bounce-sky-blue' => 'multi-color'] as $slug => $n) {
        try {
            $new = 'img/' . $n . '-on-foot.webp';
            $q = $pdo->prepare('SELECT images FROM products WHERE slug = ?'); $q->execute([$slug]);
            if (($cur = $q->fetchColumn()) === false) continue;
            $cur = array_values(array_filter((array) (json_decode((string) $cur, true) ?: []), 'is_string'));
            if (in_array($new, $cur, true) || count($cur) >= 7) continue;   // 7 = the most extra photos a product can have
            $pdo->prepare('UPDATE products SET images = ? WHERE slug = ?')->execute([json_encode(array_merge([$new], $cur)), $slug]);
        } catch (Throwable $e) { error_log('Babyglee migration 16: ' . $e->getMessage()); }
    }
    set_setting('schema_version', '16');
    migrate_17($pdo);
}

/* version 17: prices confirmed by the owner (Macaw regular price 3,000; international price EUR 75 for Macaw, EUR 45 for Bounce) and the front view as the first Grey photo.
   Runs once, and only where the value from before is still there: anything set in Admin > Products is kept. */
function migrate_17(PDO $pdo): void {
    try {
        $pdo->exec("UPDATE products SET list_price = 3000 WHERE slug = 'macaw-series' AND list_price = price AND price < 3000");
        $pdo->exec("UPDATE products SET price_usd = 75 WHERE slug = 'macaw-series' AND price_usd = 0");
        $pdo->exec("UPDATE products SET price_usd = 45 WHERE slug IN ('bounce-blue-beige', 'bounce-grey', 'bounce-navy-brown', 'bounce-black', 'bounce-sky-blue') AND price_usd = 35");
        $old = 'img/grey-01-outsole-and-front.webp'; $new = 'img/grey-02-front-pair.webp';
        $q = $pdo->prepare("SELECT images FROM products WHERE slug = 'bounce-grey' AND img = ?"); $q->execute([$old]);
        $cur = $q->fetchColumn(); $cur = $cur === false ? [] : (array) (json_decode((string) $cur, true) ?: []);
        if (in_array($new, $cur, true)) {   // the two photos change places, the others stay where they are
            $pdo->prepare("UPDATE products SET img = ?, images = ? WHERE slug = 'bounce-grey'")->execute([$new, json_encode(array_map(fn($u) => $u === $new ? $old : $u, $cur))]);
        }
    } catch (Throwable $e) { error_log('Babyglee migration 17: ' . $e->getMessage()); }
    set_setting('schema_version', '17');
}

function now(): string { return date('Y-m-d H:i:s'); }
function h($s): string { return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function taka($n): string { $n = (int) round((float) $n); return ($n < 0 ? '-' : '') . '৳' . number_format(abs($n)); }

function setting(string $k, ?string $default = null): string {
    static $all = null;
    if ($k === '__reset') { $all = null; return ''; }
    if ($all === null) { $all = []; foreach (db()->query('SELECT k, v FROM settings') as $r) $all[$r['k']] = (string) $r['v']; }
    return $all[$k] ?? ($default ?? (BG_DEFAULTS[$k] ?? ''));
}
function set_setting(string $k, string $v): void {
    $pdo = db();
    $pdo->prepare('DELETE FROM settings WHERE k = ?')->execute([$k]);
    $pdo->prepare('INSERT INTO settings (k, v) VALUES (?, ?)')->execute([$k, $v]);
    setting('__reset');
}

function products(bool $activeOnly = true): array {
    $rows = db()->query('SELECT * FROM products' . ($activeOnly ? ' WHERE active = 1' : '') . ' ORDER BY sort, id')->fetchAll();
    $out = [];
    $vars = [];
    foreach (db()->query('SELECT product_id, size, stock FROM variants ORDER BY size') as $v) $vars[(int) $v['product_id']][(int) $v['size']] = (int) $v['stock'];
    foreach ($rows as $r) {
        $r['variants'] = $vars[(int) $r['id']] ?? [];                 // size => pairs in stock
        $r['track'] = (int) ($r['track_stock'] ?? 0) === 1;           // false = stock is not counted (always available)
        $r['size_list'] = array_keys($r['variants']);
        $r['image_list'] = array_values(array_filter((array) (json_decode((string) ($r['images'] ?? '[]'), true) ?: []), 'is_string'));
        $out[$r['slug']] = $r;
    }
    return $out;
}

/* Adds (+1) or removes (-1) the pairs of an order from stock, for products that count stock. */
function stock_apply(PDO $pdo, array $items, int $dir): void {
    $find = $pdo->prepare('SELECT id, track_stock FROM products WHERE slug = ?');
    $upd = $pdo->prepare('UPDATE variants SET stock = stock + ? WHERE product_id = ? AND size = ?');
    foreach ($items as $i) {
        $find->execute([(string) ($i['slug'] ?? '')]); $p = $find->fetch();
        if ($p && (int) $p['track_stock'] === 1) $upd->execute([$dir * (int) $i['qty'], $p['id'], (int) $i['size']]);
    }
}

/* Keeps stock in step with the order status: cancelled / returned orders give their pairs back; re-opened orders take them again. */
function order_stock_sync(PDO $pdo, string $id, string $status): void {
    $st = $pdo->prepare('SELECT items, stock_held FROM orders WHERE id = ?'); $st->execute([$id]); $o = $st->fetch();
    if (!$o) return;
    $want = in_array($status, ['cancelled', 'returned'], true) ? 0 : 1;
    if ($want === (int) $o['stock_held']) return;
    stock_apply($pdo, json_decode((string) $o['items'], true) ?: [], $want ? -1 : 1);
    $pdo->prepare('UPDATE orders SET stock_held = ? WHERE id = ?')->execute([$want, $id]);
}

/* Cloudflare's proxy ranges (https://www.cloudflare.com/ips/). Check that page now and then: Cloudflare adds ranges rarely. */
const BG_CF_RANGES = ['173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22', '141.101.64.0/18', '108.162.192.0/18', '190.93.240.0/20', '188.114.96.0/20', '197.234.240.0/22',
    '198.41.128.0/17', '162.158.0.0/15', '104.16.0.0/13', '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22',
    '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32', '2405:b500::/32', '2405:8100::/32', '2a06:98c0::/29', '2c0f:f248::/32'];
function ip_in_range(string $ip, string $cidr): bool {
    [$net, $bits] = array_pad(explode('/', $cidr, 2), 2, '');
    $a = @inet_pton($ip); $b = @inet_pton($net);
    if ($a === false || $b === false || strlen($a) !== strlen($b)) return false;
    $bits = (int) $bits; $bytes = intdiv($bits, 8); $rem = $bits % 8;
    if ($bytes > 0 && substr($a, 0, $bytes) !== substr($b, 0, $bytes)) return false;
    if ($rem === 0) return true;
    $mask = (0xFF << (8 - $rem)) & 0xFF;
    return (ord($a[$bytes]) & $mask) === (ord($b[$bytes]) & $mask);
}
/* The visitor's own IP address. Behind Cloudflare, REMOTE_ADDR is a Cloudflare address shared by many visitors (order limits and the IP sent to Meta would be wrong),
   so the CF-Connecting-IP header is used, but only when the request really comes from a Cloudflare address (anyone can send that header to the server directly). */
function client_ip(): string {
    $remote = (string) ($_SERVER['REMOTE_ADDR'] ?? '');
    $cf = trim((string) ($_SERVER['HTTP_CF_CONNECTING_IP'] ?? ''));
    if ($cf !== '' && filter_var($cf, FILTER_VALIDATE_IP)) {
        foreach (BG_CF_RANGES as $range) if (ip_in_range($remote, $range)) return substr($cf, 0, 45);
    }
    return substr($remote, 0, 45);
}

/* Country of the visitor (two letters, for example BD) as Cloudflare reports it in the CF-IPCountry header. Trusted only when the request really comes from a Cloudflare
   address (anyone can send that header to the server directly). Empty when unknown (no Cloudflare, or Cloudflare could not tell). */
function client_country(): string {
    $remote = (string) ($_SERVER['REMOTE_ADDR'] ?? '');
    $c = strtoupper(trim((string) ($_SERVER['HTTP_CF_IPCOUNTRY'] ?? '')));
    if ($remote === '' || !preg_match('/^[A-Z]{2}$/', $c) || in_array($c, ['XX', 'T1'], true)) return '';   // XX = unknown, T1 = Tor
    foreach (BG_CF_RANGES as $range) if (ip_in_range($remote, $range)) return $c;
    return '';
}

/* Device, system and browser from the user agent (no library, the usual cases: phones in Bangladesh, the Facebook / Instagram in-app browsers, desktops). */
function ua_details(string $ua): array {
    $ua = mb_substr($ua, 0, 400);
    if ($ua === '') return [];
    $device = 'Desktop';
    if (preg_match('/bot|crawl|spider|facebookexternalhit|facebot|slurp|preview/i', $ua)) $device = 'Bot';
    elseif (preg_match('/iPad|Tablet|PlayBook|Silk|Android(?!.*Mobile)/i', $ua)) $device = 'Tablet';
    elseif (preg_match('/Mobi|iPhone|iPod|Android|Windows Phone|Opera Mini/i', $ua)) $device = 'Mobile';
    $os = 'Other';
    if (preg_match('/Android\s*([\d.]+)?/i', $ua, $m)) $os = 'Android' . (!empty($m[1]) ? ' ' . explode('.', $m[1])[0] : '');
    elseif (preg_match('/iPhone OS ([\d_]+)|iPad.*OS ([\d_]+)|CPU OS ([\d_]+)/i', $ua, $m)) $os = 'iOS ' . explode('_', ($m[1] ?: ($m[2] ?: ($m[3] ?? ''))))[0];
    elseif (stripos($ua, 'Windows') !== false) $os = 'Windows';
    elseif (stripos($ua, 'Mac OS X') !== false || stripos($ua, 'Macintosh') !== false) $os = 'macOS';
    elseif (stripos($ua, 'CrOS') !== false) $os = 'ChromeOS';
    elseif (stripos($ua, 'Linux') !== false) $os = 'Linux';
    $browser = 'Other';
    if (preg_match('/FBAN|FBAV|FB_IAB|FBIOS/i', $ua)) $browser = (stripos($ua, 'Messenger') !== false || stripos($ua, 'FBAN/Orca') !== false || stripos($ua, 'MessengerForiOS') !== false) ? 'Messenger app' : 'Facebook app';
    elseif (stripos($ua, 'Instagram') !== false) $browser = 'Instagram app';
    elseif (preg_match('/musical_ly|BytedanceWebview|TikTok/i', $ua)) $browser = 'TikTok app';
    elseif (preg_match('/Line\//i', $ua)) $browser = 'LINE app';
    elseif (stripos($ua, 'SamsungBrowser') !== false) $browser = 'Samsung Internet';
    elseif (preg_match('/OPR\/|Opera|OPiOS/i', $ua)) $browser = 'Opera';
    elseif (preg_match('/Edg(e|A|iOS)?\//i', $ua)) $browser = 'Edge';
    elseif (preg_match('/Firefox|FxiOS/i', $ua)) $browser = 'Firefox';
    elseif (preg_match('/UCBrowser|UCWEB/i', $ua)) $browser = 'UC Browser';
    elseif (preg_match('/Chrome|CriOS/i', $ua)) $browser = 'Chrome';
    elseif (stripos($ua, 'Safari') !== false) $browser = 'Safari';
    return ['device' => $device, 'os' => $os, 'browser' => $browser];
}

/* The tracking fields kept with an order or an incomplete order: what the ad link carries (UTM names, ids, placement), click ids and browser ids. Each one is cut to 500 characters. */
const BG_TRACKING_FIELDS = ['event_id', 'fbp', 'fbc', 'fbclid', 'gclid', 'gbraid', 'wbraid', 'ttclid',
    'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id', 'adset_id', 'ad_id', 'placement', 'site_source',
    'first_utm_source', 'first_utm_campaign', 'ga', 'page_url', 'referrer'];

/* One readable line about where an order came from and on what device, written into the order note when the order arrives (the figures themselves stay in the tracking data). */
function ad_note_line(array $t): string {
    $src = trim((string) ($t['utm_source'] ?? '')); $med = trim((string) ($t['utm_medium'] ?? ''));
    if ($src === '') $src = !empty($t['fbclid']) ? 'facebook (click id, no UTM)' : (!empty($t['gclid']) ? 'google (click id, no UTM)' : (!empty($t['ttclid']) ? 'tiktok (click id, no UTM)' : 'direct / unknown'));
    $parts = ['Source: ' . $src . ($med !== '' ? ' / ' . $med : '')];
    foreach (['utm_campaign' => 'Campaign', 'utm_term' => 'Ad set', 'utm_content' => 'Ad'] as $k => $l) if (!empty($t[$k])) $parts[] = $l . ': ' . $t[$k];
    if (!empty($t['placement'])) $parts[] = 'Placement: ' . $t['placement'] . (!empty($t['site_source']) ? ' (' . $t['site_source'] . ')' : '');
    elseif (!empty($t['site_source'])) $parts[] = 'Site: ' . $t['site_source'];
    $dev = array_filter([$t['device'] ?? '', $t['os'] ?? '', $t['browser'] ?? '']);
    if ($dev) $parts[] = 'Device: ' . implode(', ', $dev);
    if (!empty($t['country'])) $parts[] = 'Country: ' . $t['country'];
    return mb_substr('[Ad info] ' . implode(' · ', $parts), 0, 900);
}

/* Normalises a Bangladeshi mobile number to 8801XXXXXXXXX (digits only) or returns '' when invalid. */
function bd_phone(string $raw): string {
    $d = preg_replace('/\D+/', '', $raw) ?? '';
    if (strpos($d, '880') === 0) $d = substr($d, 3);
    if (strpos($d, '0') === 0) $d = substr($d, 1);
    return preg_match('/^1[3-9]\d{8}$/', $d) ? '880' . $d : '';
}

function json_out(array $data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/* Answers the visitor first, then runs $after (slow work such as sending the Purchase to Meta or server GTM), so the customer never waits for it. */
function json_out_then(array $data, callable $after): void {
    $body = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    http_response_code(200);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('Content-Length: ' . strlen((string) $body));
    header('Connection: close');
    ignore_user_abort(true);
    echo $body;
    if (function_exists('fastcgi_finish_request')) fastcgi_finish_request();
    elseif (function_exists('litespeed_finish_request')) litespeed_finish_request();
    else { while (ob_get_level() > 0) @ob_end_flush(); flush(); }
    try { $after(); } catch (Throwable $e) { error_log('Babyglee after-response work: ' . $e->getMessage()); }
    exit;
}

/* Site base path, e.g. "/" or "/shop/" (the folder that contains api/ and admin/). */
function base_path(): string {
    $dir = str_replace('\\', '/', dirname(dirname((string) ($_SERVER['SCRIPT_NAME'] ?? '/api/x.php'))));
    return rtrim($dir, '/') . '/';
}
