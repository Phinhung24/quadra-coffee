/* eslint-disable no-console */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Category = require('../models/Category');
const Ingredient = require('../models/Ingredient');
const Product = require('../models/Product');
const Table = require('../models/Table');
const Settings = require('../models/Settings');
const Transaction = require('../models/Transaction');
const Order = require('../models/Order');

const IMG = (slug) => `/images/${slug}.jpg`;

/** ================== DANH MỤC ================== */
const categories = [
  { name: 'Cà phê', slug: 'ca-phe', icon: '☕', color: '#C89B7B', sortOrder: 1 },
  { name: 'Trà sữa', slug: 'tra-sua', icon: '🧋', color: '#F4A7BB', sortOrder: 2 },
  { name: 'Trà & Thảo mộc', slug: 'tra-thamoc', icon: '🍵', color: '#A8D5BA', sortOrder: 3 },
  { name: 'Đá xay & Smoothie', slug: 'da-xay', icon: '🥤', color: '#8FC7E8', sortOrder: 4 },
  { name: 'Bánh mặn', slug: 'banh-men', icon: '🥐', color: '#F5C26B', sortOrder: 5 },
  { name: 'Bánh ngọt', slug: 'banh-ngot', icon: '🍰', color: '#D9A7C7', sortOrder: 6 },
  { name: 'Đồ ăn vặt', slug: 'do-an-vat', icon: '🍟', color: '#B8A9D9', sortOrder: 7 },
];

/** ================== NGUYÊN LIỆU ================== */
const ingredients = [
  { name: 'Hạt cà phê Arabica', unit: 'kg', stock: 12, minStock: 3, costPrice: 320000, supplier: 'Cà phê Đắng Lạ' },
  { name: 'Hạt cà phê Robusta', unit: 'kg', stock: 8, minStock: 2, costPrice: 210000, supplier: 'Cà phê Đắng Lạ' },
  { name: 'Sữa tươi', unit: 'l', stock: 25, minStock: 8, costPrice: 24000, supplier: 'Vinamilk' },
  { name: 'Sữa đặc', unit: 'hộp', stock: 18, minStock: 6, costPrice: 12000, supplier: 'Nguyên Hà' },
  { name: 'Bột trà xanh Matcha', unit: 'g', stock: 1200, minStock: 400, costPrice: 90, supplier: 'Matcha Việt' },
  { name: 'Trà tử bội', unit: 'g', stock: 800, minStock: 200, costPrice: 45, supplier: 'Trà Tây Bắc' },
  { name: 'Trà sen', unit: 'g', stock: 600, minStock: 200, costPrice: 120, supplier: 'Tây Bắc Lễ' },
  { name: 'Đường mía', unit: 'kg', stock: 20, minStock: 5, costPrice: 12000, supplier: 'Đường Việt' },
  { name: 'Syrup caramel', unit: 'l', stock: 6, minStock: 2, costPrice: 85000, supplier: 'Monin' },
  { name: 'Syrup chocolate', unit: 'l', stock: 5, minStock: 2, costPrice: 90000, supplier: 'Monin' },
  { name: 'Syrup bạc xỉu', unit: 'l', stock: 4, minStock: 2, costPrice: 88000, supplier: 'Monin' },
  { name: 'Kem tươi', unit: 'l', stock: 7, minStock: 3, costPrice: 120000, supplier: 'Rich Farm' },
  { name: 'Trà ô long', unit: 'l', stock: 9, minStock: 3, costPrice: 15000, supplier: 'Tea+ ' },
  { name: 'Nước dừa tươi', unit: 'l', stock: 10, minStock: 3, costPrice: 22000, supplier: 'Coconut' },
  { name: 'Bột tapioca', unit: 'kg', stock: 6, minStock: 2, costPrice: 45000, supplier: 'Tan Nhat' },
  { name: 'Trân châu', unit: 'kg', stock: 5, minStock: 2, costPrice: 60000, supplier: 'Tan Nhat' },
  { name: 'Bột croissant', unit: 'kg', stock: 4, minStock: 1.5, costPrice: 95000, supplier: 'Rich Farm' },
  { name: 'Bơ', unit: 'kg', stock: 5, minStock: 1.5, costPrice: 110000, supplier: 'Anchor' },
  { name: 'Trứng gà', unit: 'hạt', stock: 120, minStock: 40, costPrice: 3500, supplier: 'Trại Trứng Mỹ' },
  { name: 'Bột mì', unit: 'kg', stock: 15, minStock: 4, costPrice: 18000, supplier: 'Mekong' },
  { name: 'Chuối', unit: 'kg', stock: 6, minStock: 2, costPrice: 22000, supplier: 'Chợ Đầu Mối' },
  { name: 'Chanh tươi', unit: 'kg', stock: 5, minStock: 1.5, costPrice: 30000, supplier: 'Chợ Đầu Mối' },
  { name: 'Dâu tây', unit: 'kg', stock: 3, minStock: 1, costPrice: 95000, supplier: 'Chợ Đầu Mối' },
  { name: 'Khoai tây', unit: 'kg', stock: 20, minStock: 6, costPrice: 16000, supplier: 'Chợ Đầu Mối' },
  { name: 'Cánh gà chiên giòn', unit: 'kg', stock: 8, minStock: 2, costPrice: 110000, supplier: 'CJ Foods' },
  { name: 'Phô mai mozzarella', unit: 'kg', stock: 4, minStock: 1.5, costPrice: 180000, supplier: 'La Fresca' },
  { name: 'Thịt lợi', unit: 'kg', stock: 10, minStock: 3, costPrice: 130000, supplier: 'Ba Ria' },
  { name: 'Bánh mì baguette', unit: 'cái', stock: 40, minStock: 15, costPrice: 5000, supplier: 'Tiệm Bánh Mỹ' },
  { name: 'Kem vanilla', unit: 'l', stock: 6, minStock: 2, costPrice: 145000, supplier: 'Kem nền' },
  { name: 'Chocolate đen 70%', unit: 'kg', stock: 3, minStock: 1, costPrice: 320000, supplier: 'Sapa Chocolate' },
  { name: 'Bột matcha đá xay', unit: 'g', stock: 900, minStock: 300, costPrice: 110, supplier: 'Matcha Việt' },
  { name: 'Nước khoáng', unit: 'l', stock: 60, minStock: 20, costPrice: 5000, supplier: 'Lavite' },
];

/** ================== MÓN ĂN (30+) ================== */
const products = [
  // --- Cà phê ---
  { name: 'Cà phê Đen nóng', cat: 'ca-phe', price: 22000, cost: 7000, img: 'ca-phe-den-nhat', desc: 'Cà phê phin truyền thống đậm đà, không đường', sizes: [{ name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 5000 }], toppings: [] },
  { name: 'Cà phê Đen đá', cat: 'ca-phe', price: 25000, cost: 7000, img: 'ca-phe-den', desc: 'Cà phê phin dâng đá mát lạnh', sizes: [{ name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 5000 }], toppings: [] },
  { name: 'Cà phê Sữa nóng', cat: 'ca-phe', price: 32000, cost: 10000, img: 'ca-phe-nhat-Sua', desc: 'Cà phê phin sữa đặc truyền thống Hà Nội', sizes: [{ name: 'S', priceAdjust: -5000 }, { name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 8000 }], toppings: [] },
  { name: 'Cà phê Sữa đá', cat: 'ca-phe', price: 35000, cost: 10000, img: 'ca-phe-trung', desc: 'Cà phê sữa đá quen thuộc, ngọt vừa', sizes: [{ name: 'S', priceAdjust: -5000 }, { name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 8000 }], toppings: [] },
  { name: 'Cà phê Trứng (Egg Coffee)', cat: 'ca-phe', price: 45000, cost: 15000, img: 'ca-phe-cacao', desc: 'Cà phê trứng Đà Lạt béo ngậy, không đường', sizes: [{ name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 7000 }], toppings: [] },
  { name: 'Cà phê Cốt Dừa', cat: 'ca-phe', price: 49000, cost: 16000, img: 'ca-phe-cot', desc: 'Cà phê đen kết hợp nước dừa tươi', sizes: [{ name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 8000 }], toppings: [] },
  { name: 'Cappuccino', cat: 'ca-phe', price: 45000, cost: 15000, img: 'cappuccino', desc: 'Espresso kết hợp sữa bọt mịn và bột mật dừa', sizes: [{ name: 'S', priceAdjust: -5000 }, { name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 9000 }], toppings: [] },
  { name: 'Café Latte', cat: 'ca-phe', price: 45000, cost: 15000, img: 'latte', desc: 'Espresso với sữa tươi mềm mại', sizes: [{ name: 'S', priceAdjust: -5000 }, { name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 9000 }], toppings: [] },
  { name: 'Flat White', cat: 'ca-phe', price: 47000, cost: 16000, img: 'flat-white', desc: 'Lớp bọt sữa mịn màng đặc trưng', sizes: [{ name: 'S', priceAdjust: -5000 }, { name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 9000 }], toppings: [] },
  { name: 'Mocha', cat: 'ca-phe', price: 52000, cost: 18000, img: 'mocha', desc: 'Cà phê sô cô la đậm đà', sizes: [{ name: 'S', priceAdjust: -5000 }, { name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 10000 }], toppings: [] },
  { name: 'Caramel Macchiato', cat: 'ca-phe', price: 55000, cost: 19000, img: 'caramel-macchiato', desc: 'Lớp caramel và sữa tươi trên espresso', sizes: [{ name: 'S', priceAdjust: -5000 }, { name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 10000 }], toppings: [] },
  { name: 'Americano', cat: 'ca-phe', price: 38000, cost: 12000, img: 'americano', desc: 'Espresso pha loãng với nước nóng/đá', sizes: [{ name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 8000 }], toppings: [] },
  { name: 'Espresso Đen', cat: 'ca-phe', price: 28000, cost: 9000, img: 'espresso', desc: 'Shot espresso đơn đậm đà', sizes: [{ name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 6000 }], toppings: [] },
  { name: 'Cà phê Trứng Vịt Đắng Lạ', cat: 'ca-phe', price: 52000, cost: 18000, img: 'ca-phe-trung-viet-den', desc: 'Cà phê trứng đặc trưng Đắng Lạ', sizes: [{ name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 8000 }], toppings: [] },

  // --- Trà sữa ---
  { name: 'Trà sữa Trân Châu', cat: 'tra-sua', price: 45000, cost: 14000, img: 'tran-chat-viet', desc: 'Trà sữa trân châu đường đen nhuyền', sizes: [{ name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 7000 }], toppings: [{ name: 'Trân châu', price: 0 }, { name: 'Trân châu trắng', price: 3000 }] },
  { name: 'Trà sữa Thái', cat: 'tra-sua', price: 42000, cost: 13000, img: 'tran-sua-duong', desc: 'Vị trà sữa Thái đậm đà, ngọt vừa', sizes: [{ name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 7000 }], toppings: [] },
  { name: 'Trà sữa Bạc Xỉu', cat: 'tra-sua', price: 48000, cost: 16000, img: 'bac-xiu', desc: 'Trà sữa sốt bạc xỉu béo ngậy', sizes: [{ name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 7000 }], toppings: [] },
  { name: 'Trà sữa Hoa Quả', cat: 'tra-sua', price: 52000, cost: 17000, img: 'hoa-qua-tran-chat', desc: 'Trà sữa trộn nước ép trái cây tươi', sizes: [{ name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 8000 }], toppings: [] },
  { name: 'Trà Ô Long Trân Châu', cat: 'tra-sua', price: 48000, cost: 15000, img: 'tran-sua-duong', desc: 'Trà ô long thơm dịu kết hợp trân châu', sizes: [{ name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 7000 }], toppings: [] },

  // --- Trà & Thảo mộc ---
  { name: 'Trà Tắc Nóng', cat: 'tra-thamoc', price: 30000, cost: 9000, img: 'tra-tai-nong', desc: 'Trà tắc nóng giải khát, tốt cho dạ dày', sizes: [{ name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 6000 }], toppings: [] },
  { name: 'Trà Tắc Đá', cat: 'tra-thamoc', price: 32000, cost: 9000, img: 'tra-tai-nhot', desc: 'Trà tắc pha đá mát lạnh', sizes: [{ name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 6000 }], toppings: [] },
  { name: 'Trà Sen Nóng', cat: 'tra-thamoc', price: 32000, cost: 10000, img: 'tra-sen', desc: 'Trà sen thơm dịu, an thần', sizes: [{ name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 6000 }], toppings: [] },
  { name: 'Trà Nóng Tổng Hợp', cat: 'tra-thamoc', price: 28000, cost: 8000, img: 'tra-tai-nong', desc: 'Trà tử bội pha nóng, thanh nhẹ', sizes: [{ name: 'M', priceAdjust: 0 }], toppings: [] },

  // --- Đá xay & Smoothie ---
  { name: 'Matcha Latte', cat: 'da-xay', price: 55000, cost: 19000, img: 'matcha-latte', desc: 'Matcha Nhật kết hợp sữa tươi', sizes: [{ name: 'S', priceAdjust: -5000 }, { name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 10000 }], toppings: [{ name: 'Kem tươi', price: 8000 }, { name: 'Trân châu', price: 5000 }] },
  { name: 'Matcha Đá Xay', cat: 'da-xay', price: 52000, cost: 17000, img: 'matcha-dau', desc: 'Matcha xay nhuyễn đá, đậm đà', sizes: [{ name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 8000 }], toppings: [] },
  { name: 'Soda Việt Hồng', cat: 'da-xay', price: 45000, cost: 14000, img: 'soda-viet', desc: 'Soda hoa quả truyền thống Việt Nam', sizes: [{ name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 8000 }], toppings: [] },
  { name: 'Chanh Dây Đá Xay', cat: 'da-xay', price: 42000, cost: 13000, img: 'lemonade', desc: 'Chanh dây tươi xay đá mát lạnh', sizes: [{ name: 'M', priceAdjust: 0 }, { name: 'L', priceAdjust: 8000 }], toppings: [] },

  // --- Bánh mặn ---
  { name: 'Croissant Bơ Pháp', cat: 'banh-men', price: 32000, cost: 12000, img: 'croissant', desc: 'Croissant giòn tan vị bơ Pháp', sizes: [], toppings: [] },
  { name: 'Bánh Mì Thịt Nướng', cat: 'banh-men', price: 35000, cost: 15000, img: 'banh-mi', desc: 'Bánh mì thịt nướng đầy ưu đãi', sizes: [], toppings: [{ name: 'Thêm phô mai', price: 8000 }] },
  { name: 'Bánh Chuối Nướng', cat: 'banh-men', price: 28000, cost: 10000, img: 'banh-chuoi-nuong', desc: 'Bánh chuối nướng dẻo thơm', sizes: [], toppings: [] },
  { name: 'Bánh Cuốn', cat: 'banh-men', price: 35000, cost: 15000, img: 'banh-cuon', desc: 'Bánh cuốn nhân thịt nấm', sizes: [], toppings: [] },
  { name: 'Bánh Mì Nướng Khaki', cat: 'banh-men', price: 25000, cost: 9000, img: 'banh-mich', desc: 'Bánh mì nướng dẻo, ăn kèm sữa tươi', sizes: [], toppings: [] },

  // --- Bánh ngọt ---
  { name: 'Bánh Kem Chocolate', cat: 'banh-ngot', price: 38000, cost: 16000, img: 'banh-kem', desc: 'Bánh kem sô cô la béo ngậy', sizes: [], toppings: [] },
  { name: 'Tiramisu', cat: 'banh-ngot', price: 45000, cost: 19000, img: 'tiramisu', desc: 'Tiramisu phô mai mascarpone Ý', sizes: [], toppings: [] },
  { name: 'Cheesecake Chanh dây', cat: 'banh-ngot', price: 42000, cost: 17000, img: 'cheesecake', desc: 'Cheesecake chanh dây chua nhẹ', sizes: [], toppings: [] },
  { name: 'Pudding Caramel', cat: 'banh-ngot', price: 30000, cost: 12000, img: 'pudding', desc: 'Pudding caramen mềm mịn', sizes: [], toppings: [] },
  { name: 'Cookie Sô cô la chip', cat: 'banh-ngot', price: 25000, cost: 9000, img: 'cookie', desc: 'Cookie giòn rụm vị sô cô la', sizes: [], toppings: [] },

  // --- Đồ ăn vặt ---
  { name: 'Khoai tây chiên', cat: 'do-an-vat', price: 30000, cost: 12000, img: 'khoai-tay-chien', desc: 'Khoai tây chiên giòn rụm, xốt cà chua', sizes: [], toppings: [{ name: 'Xốt phô mai', price: 5000 }] },
  { name: 'Gạo lẩu gà', cat: 'do-an-vat', price: 35000, cost: 15000, img: 'gao-lai-ga', desc: 'Gạo lẩu gà ấm áp', sizes: [], toppings: [] },
  { name: 'Gạo lẩu gà chiên giòn', cat: 'do-an-vat', price: 40000, cost: 17000, img: 'gao-lai-ga-chien', desc: 'Gạo lẩu gà chiên giòn', sizes: [], toppings: [] },
  { name: 'Cánh gà chiên giòn', cat: 'do-an-vat', price: 45000, cost: 19000, img: 'nugget', desc: 'Cánh gà chiên không xương', sizes: [], toppings: [{ name: 'Xốt cà chua', price: 3000 }, { name: 'Xốt mayo', price: 3000 }] },
  { name: 'Khoai tây nhân phô mai', cat: 'do-an-vat', price: 42000, cost: 18000, img: 'onion-rings', desc: 'Khoai tây nhân phô mai mozzarella', sizes: [], toppings: [] },
];

const standardToppings = [
  { name: 'Trân châu', price: 5000, isAvailable: true },
  { name: 'Trân châu trắng', price: 5000, isAvailable: true },
  { name: 'Kem tươi', price: 8000, isAvailable: true },
  { name: 'Thạch dừa', price: 4000, isAvailable: true },
  { name: 'Sốt caramel', price: 5000, isAvailable: true },
  { name: 'Sốt chocolate', price: 5000, isAvailable: true },
  { name: 'Hạt nổ', price: 4000, isAvailable: true },
  { name: 'Bột cacao', price: 3000, isAvailable: true },
];

const standardOptions = {
  ice: ['0', '30', '50', '70', '100'],
  sugar: ['0', '30', '50', '70', '100'],
};

/** ================== BÀN ================== */
const tables = [];
const areas = ['Khu vực chính', 'Khu vực sân thượng', 'Khu vực ngoài trời'];
areas.forEach((area) => {
  const count = area === 'Khu vực chính' ? 8 : 4;
  for (let i = 1; i <= count; i += 1) {
    const prefix = area === 'Khu vực chính' ? 'A' : area === 'Khu vực sân thượng' ? 'B' : 'C';
    tables.push({
      name: `${prefix}${i}`,
      area,
      capacity: i % 3 === 0 ? 4 : 2,
      status: 'available',
      x: ((i - 1) % 4) * 180 + 40,
      y: Math.floor((i - 1) / 4) * 150 + 40,
      shape: i % 3 === 0 ? 'round' : 'square',
    });
  }
});

(async () => {
  try {
    await connectDB();
    console.log('🧹 Xoá dữ liệu cũ...');
    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Ingredient.deleteMany({}),
      Product.deleteMany({}),
      Table.deleteMany({}),
      Settings.deleteMany({}),
      Transaction.deleteMany({}),
      Order.deleteMany({}),
    ]);

    // Tài khoản
    await User.create([
      { username: 'admin', password: 'admin123', fullName: 'Chủ Quán QUADRA', email: 'admin@quadra.vn', phone: '0900000001', role: 'admin' },
      { username: 'staff', password: 'staff123', fullName: 'Nhân Viên Bán Hàng', email: 'staff@quadra.vn', phone: '0900000002', role: 'staff' },
      { username: 'nhanvien', password: 'nhanvien123', fullName: 'Minh Anh', phone: '0900000003', role: 'staff' },
    ]);
    console.log('✔ Tài khoản: admin/admin123, staff/staff123');

    // Danh mục
    const catDocs = await Category.insertMany(categories);
    const catMap = new Map(catDocs.map((c) => [c.slug, c._id]));
    console.log(`✔ ${catDocs.length} danh mục`);

    // Nguyên liệu
    const ingDocs = await Ingredient.insertMany(ingredients);
    const ingMap = new Map(ingDocs.map((i) => [i.name, i._id]));
    console.log(`✔ ${ingDocs.length} nguyên liệu`);

    // Món ăn + định lượng nguyên liệu
    const recipes = {
      'Cà phê Đen nóng': [['Hạt cà phê Arabica', 0.018], ['Đường mía', 0.008]],
      'Cà phê Đen đá': [['Hạt cà phê Arabica', 0.018], ['Đường mía', 0.01]],
      'Cà phê Sữa nóng': [['Hạt cà phê Arabica', 0.018], ['Sữa đặc', 0.02], ['Đường mía', 0.012]],
      'Cà phê Sữa đá': [['Hạt cà phê Arabica', 0.018], ['Sữa đặc', 0.02], ['Đường mía', 0.015]],
      'Cà phê Trứng (Egg Coffee)': [['Hạt cà phê Arabica', 0.02], ['Sữa tươi', 0.06], ['Trứng gà', 1], ['Đường mía', 0.015]],
      'Cà phê Cốt Dừa': [['Hạt cà phê Robusta', 0.02], ['Nước dừa tươi', 0.15], ['Đường mía', 0.01]],
      Cappuccino: [['Hạt cà phê Arabica', 0.018], ['Sữa tươi', 0.15]],
      'Café Latte': [['Hạt cà phê Arabica', 0.018], ['Sữa tươi', 0.18]],
      'Flat White': [['Hạt cà phê Arabica', 0.02], ['Sữa tươi', 0.16]],
      Mocha: [['Hạt cà phê Arabica', 0.018], ['Sữa tươi', 0.16], ['Syrup chocolate', 0.02]],
      'Caramel Macchiato': [['Hạt cà phê Arabica', 0.018], ['Sữa tươi', 0.16], ['Syrup caramel', 0.02]],
      Americano: [['Hạt cà phê Robusta', 0.018]],
      Espresso: [['Hạt cà phê Robusta', 0.016]],
      'Cà phê Trứng Vịt Đắng Lạ': [['Hạt cà phê Robusta', 0.02], ['Sữa đặc', 0.03], ['Trứng gà', 1]],
      'Trà sữa Trân Châu': [['Trà tử bội', 0.008], ['Sữa đặc', 0.02], ['Trân châu', 0.03], ['Đường mía', 0.015]],
      'Trà sữa Thái': [['Trà tử bội', 0.01], ['Sữa đặc', 0.025], ['Đường mía', 0.015]],
      'Trà sữa Bạc Xỉu': [['Trà tử bội', 0.008], ['Sữa đặc', 0.02], ['Syrup bạc xỉu', 0.015]],
      'Trà sữa Hoa Quả': [['Trà tử bội', 0.008], ['Sữa đặc', 0.02], ['Chanh tươi', 0.02]],
      'Trà Ô Long Trân Châu': [['Trà ô long', 0.1], ['Trân châu', 0.03], ['Đường mía', 0.01]],
      'Trà Tắc Nóng': [['Trà tử bội', 0.008], ['Chanh tươi', 0.02], ['Đường mía', 0.012]],
      'Trà Tắc Đá': [['Trà tử bội', 0.008], ['Chanh tươi', 0.025], ['Đường mía', 0.015]],
      'Trà Sen Nóng': [['Trà sen', 0.006], ['Đường mía', 0.01]],
      'Trà Nóng Tổng Hợp': [['Trà tử bội', 0.008]],
      'Matcha Latte': [['Bột trà xanh Matcha', 0.004], ['Sữa tươi', 0.18], ['Đường mía', 0.015]],
      'Matcha Đá Xay': [['Bột matcha đá xay', 0.006], ['Sữa tươi', 0.16], ['Đường mía', 0.02]],
      'Soda Việt Hồng': [['Nước khoáng', 0.1], ['Đường mía', 0.03]],
      'Chanh Dây Đá Xay': [['Chanh tươi', 0.03], ['Đường mía', 0.03], ['Nước khoáng', 0.1]],
      'Croissant Bơ Pháp': [['Bột croissant', 0.08], ['Bơ', 0.03]],
      'Bánh Mì Thịt Nướng': [['Bánh mì baguette', 1], ['Thịt lợi', 0.12], ['Bơ', 0.01]],
      'Bánh Chuối Nướng': [['Chuối', 0.18], ['Bột mì', 0.03], ['Trứng gà', 1]],
      'Bánh Cuốn': [['Bột mì', 0.05], ['Thịt lợi', 0.08]],
      'Bánh Mì Nướng Khaki': [['Bánh mì baguette', 1], ['Sữa tươi', 0.05]],
      'Bánh Kem Chocolate': [['Kem vanilla', 0.06], ['Chocolate đen 70%', 0.02]],
      Tiramisu: [['Kem vanilla', 0.08], ['Trứng gà', 2], ['Bột mì', 0.02]],
      'Cheesecake Chanh dây': [['Kem vanilla', 0.07], ['Trứng gà', 1], ['Bột mì', 0.02]],
      'Pudding Caramel': [['Sữa tươi', 0.12], ['Trứng gà', 1], ['Đường mía', 0.02]],
      'Cookie Sô cô la chip': [['Bột mì', 0.05], ['Bơ', 0.025], ['Trứng gà', 1], ['Chocolate đen 70%', 0.015]],
      'Khoai tây chiên': [['Khoai tây', 0.18]],
      'Gạo lẩu gà': [['Cánh gà chiên giòn', 0.12], ['Đường mía', 0.01]],
      'Gạo lẩu gà chiên giòn': [['Cánh gà chiên giòn', 0.15]],
      'Cánh gà chiên giòn': [['Cánh gà chiên giòn', 0.15]],
      'Khoai tây nhân phô mai': [['Khoai tây', 0.18], ['Phô mai mozzarella', 0.04]],
    };

    const productDocs = [];
    products.forEach((p, index) => {
      const recipe = recipes[p.name] || [];
      productDocs.push({
        name: p.name,
        description: p.desc,
        image: IMG(p.img),
        price: p.price,
        costPrice: p.cost,
        category: catMap.get(p.cat),
        sizes: p.sizes || [],
        toppings: p.toppings && p.toppings.length ? p.toppings : standardToppings,
        options: standardOptions,
        ingredients: recipe
          .filter(([name]) => ingMap.has(name))
          .map(([name, qty]) => ({
            ingredient: ingMap.get(name),
            quantity: qty,
            unit: ingredients.find((i) => i.name === name).unit,
          })),
        isAvailable: true,
        isFeatured: index < 6,
        preparationTime: 3 + (index % 5),
      });
    });

    await Product.insertMany(productDocs);
    console.log(`✔ ${productDocs.length} món ăn`);

    await Table.insertMany(tables);
    console.log(`✔ ${tables.length} bàn`);

    await Settings.create({
      shopName: 'QUADRA Coffee',
      tagline: 'Cà phê & Trà sữa chất lượng',
      address: '36 Hoàng Quốc Việt, Nghĩa Đô, Hà Nội',
      phone: '0909 000 555',
      email: 'hello@quadra.vn',
      taxRate: 8,
      defaultDiscount: 0,
      bank: {
        bankName: 'Ngân hàng TMCP Quân đội (MB)',
        accountNumber: '0397958694',
        accountName: 'DANG THI PHI NHUNG',
      },
      vietqr: {
        enabled: true,
        bankCode: '970422', // MB Bank
        accountNumber: '0397958694',
        accountName: 'DANG THI PHI NHUNG',
      },
    });
    console.log('✔ Cài đặt quán');

    console.log('\n🎉 Seed dữ liệu QUADRA Coffee hoàn tất!');
    console.log('   Admin: admin / admin123');
    console.log('   Staff: staff / staff123');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed lỗi:', err.message);
    console.error(err);
    process.exit(1);
  }
})();
