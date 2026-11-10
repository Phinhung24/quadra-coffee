/**
 * Script tải ảnh món ăn về client/public/images
 * Chạy: node scripts/fetch-images.js
 * Ảnh lỗi sẽ được fallback sang picsum.photos và tải lại local.
 */
const fs = require('fs');
const path = require('path');
const https = require('https');

const OUT = path.join(__dirname, '..', 'client', 'public', 'images');
fs.mkdirSync(OUT, { recursive: true });

const fileExists = (f) => fs.existsSync(path.join(OUT, f));

const download = (url, dest, redirects = 0) =>
  new Promise((resolve) => {
    if (redirects > 5) return resolve(false);
    const req = https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 QUADRA/1.0' }, timeout: 30000 }, (res) => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
        res.resume();
        return resolve(download(res.headers.location, dest, redirects + 1));
      }
      if (res.statusCode !== 200) {
        res.resume();
        return resolve(false);
      }
      const file = fs.createWriteStream(dest);
      res.pipe(file);
      file.on('finish', () => file.close(() => resolve(true)));
      file.on('error', () => resolve(false));
    });
    req.on('timeout', () => { req.destroy(); resolve(false); });
    req.on('error', () => resolve(false));
  });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const UNSPLASH = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=600&h=450&q=70`;

/** Danh sách ảnh: slug -> ứng viên unsplash id */
const IMAGES = {
  'ca-phe-den-nhat': ['1509042239860-f550ce710b93', '1510591509098-f4fdc6d0ff04'],
  'ca-phe-nhat-Sua': ['1572442388796-11668a67e53d', '1461023058943-07fcbe16d735'],
  'ca-phe-trung': ['1495474472287-4d71bcdd2085', '1541167760496-1628856ab772'],
  'ca-phe-den': ['1498804103079-a6351b050096', '1524350876685-274059332603'],
  'ca-phe-cacao': ['1517701550927-30cf4ba1dba5', '1542990253-0d0f5be5f0ed'],
  'cappuccino': ['1572442388796-11668a67e53d', '1534778101976-62847782c213'],
  'latte': ['1564890369478-c89ca6d9cde9', '1541167760496-1628856ab772'],
  'flat-white': ['1541167760496-1628856ab772', '1512568400610-62da28bc8a13'],
  'mocha': ['1578314675249-a6910f80cc4e', '1517578239113-b03992dcdd25'],
  'caramel-macchiato': ['1517578239113-b03992dcdd25', '1578314675249-a6910f80cc4e'],
  'americano': ['1497935586351-b67a49e012bf', '1524350876685-274059332603'],
  'espresso': ['1510707577719-ae7c14805e3a', '1610889556528-9a770e32642f'],
  'trung-viet': ['1534778101976-62847782c213', '1497935586351-b67a49e012bf'],
  'bac-xiu': ['1558857563-b7bd6e9b1e3d', '1556679343-c7306c1976bc'],
  'matcha-latte': ['1536256263959-770b48d82d0a', '1515823064-d6e0c04616a7'],
  'matcha-dau': ['1515823064-d6e0c04616a7', '1513558161293-cdaf765ed2fd'],
  'tran-chat-viet': ['1558857563-b7bd6e9b1e3d', '1544787219-7f47ccb76574'],
  'hoa-qua-tran-chat': ['1544787219-7f47ccb76574', '1558857563-b7bd6e9b1e3d'],
  'tran-sua-duong': ['1556679343-c7306c1976bc', '1544787219-7f47ccb76574'],
  'soda-viet': ['1581636625402-29b2a704ef13', '1437418747212-8d9709afab22'],
  'lemonade': ['1621263764928-df1444c5e859', '1523371683702-6d7e5b6b0e3b'],
  'tra-tai-nhot': ['1576092768241-dec231879fc3', '1544787219-7f47ccb76574'],
  'tra-sen': ['1564890369478-c89ca6d9cde9', '1544787219-7f47ccb76574'],
  'tra-tai-nong': ['1544787219-7f47ccb76574', '1576092768241-dec231879fc3'],
  'cafe-trung': ['1509042239860-f550ce710b93', '1461023058943-07fcbe16d735'],
  'ca-phe-cot': ['1514432324607-a09d9b4aefdd', '1509042239860-f550ce710b93'],
  'ca-phe-trung-viet-den': ['1497935586351-b67a49e012bf', '1610889556528-9a770e32642f'],
  'croissant': ['1555507036-ab1f4038808a', '1519915028121-7d3463d20b13'],
  'banh-mich': ['1586444248902-2f169ed4c0b5', '1509440159596-0249088772ff'],
  'banh-mi': ['1607116667981-7fda4b9d5c4f', '1541592106381-b31e96771c4e'],
  'banh-chuoi-nuong': ['1587334207810-2d3d1b6b5e1f', '1559181567-c3190ca9959b'],
  'banh-cuon': ['1562967916-eb82221dfb92', '1625938145312-20e9b2f2a1d5'],
  'banh-kem': ['1563805042-7684c019e1cb', '1587314168485-3236d6710814'],
  'tiramisu': ['1571877227200-a0d98ea607e9', '1519864600265-abb23847ef2c'],
  'cheesecake': ['1533134242443-4e8ef9d136aa', '1578985545062-69928b1d9587'],
  'pudding': ['1488477181946-6428a0291777', '1587314168485-3236d6710814'],
  'cookie': ['1499636136210-6f4ee915583e', '1558961363-fa8fdf82db35'],
  'khoai-tay-chien': ['1573080496219-bb080dd4f877', '1518013431117-eb1465fa5752'],
  'gao-lai-ga': ['1585032226651-759b368d7246', '1601050690597-df0568f70950'],
  'gao-lai-ga-chien': ['1585032226651-759b368d7246', '1573080496219-bb080dd4f877'],
  'nugget': ['1562967914-608f82629710', '1626082927389-6cd097cee6a6'],
  'onion-rings': ['1639024471283-03518883512d', '1573080496219-bb080dd4f877'],
};

const slugToFile = (slug) => `${slug}.jpg`;

(async () => {
  let ok = 0;
  let failed = [];
  for (const [slug, candidates] of Object.entries(IMAGES)) {
    const dest = path.join(OUT, slugToFile(slug));
    if (fileExists(slugToFile(slug))) { ok++; continue; }
    let done = false;
    for (const id of candidates) {
      const success = await download(UNSPLASH(id), dest);
      if (success) { done = true; break; }
      await sleep(300);
    }
    if (!done) {
      // fallback: picsum theo seed -> ảnh local vẫn tồn tại
      const fb = await download(`https://picsum.photos/seed/quadra-${slug}/600/450`, dest);
      failed.push(`${slug} (fallback=${fb})`);
    } else ok++;
    console.log(`${done ? '✔' : '✖'} ${slug}`);
    await sleep(150);
  }
  console.log(`\nDone. success=${ok}/${Object.keys(IMAGES).length}`);
  if (failed.length) console.log('Fallback used:\n' + failed.join('\n'));
})();
