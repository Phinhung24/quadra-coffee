import { create } from 'zustand';

const generateKey = (item) =>
  [item.product, item.size, item.ice, item.sugar, (item.toppings || []).map((t) => t.name).join('+')].join('|');

/**
 * Zustand store cho POS: giỏ hàng, loại phục vụ, bàn, chiết khấu.
 */
export const useCartStore = create((set, get) => ({
  // ----- Giỏ hàng -----
  items: [],
  orderType: 'dine-in', // dine-in | takeaway | delivery
  table: null, // { _id, name }
  customer: { name: '', phone: '', address: '' },
  discount: 0,
  discountType: 'amount', // amount | percent
  shippingFee: 0,
  note: '',

  // ----- Actions -----
  addItem: (product, options = {}) => {
    const { size = '', ice = '100', sugar = '100', toppings = [], note = '' } = options;
    const sizeAdj =
      product.sizes?.find((s) => s.name === size)?.priceAdjust || 0;
    const toppingTotal = (toppings || []).reduce((sum, t) => sum + Number(t.price || 0), 0);
    const unitPrice = Number(product.price) + Number(sizeAdj) + toppingTotal;

    const key = generateKey({
      product: product._id,
      size,
      ice,
      sugar,
      toppings,
    });

    set((state) => {
      const exist = state.items.find((i) => i.key === key);
      if (exist) {
        return {
          items: state.items.map((i) =>
            i.key === key
              ? { ...i, quantity: i.quantity + 1, total: i.unitPrice * (i.quantity + 1) }
              : i
          ),
        };
      }
      const newItem = {
        key,
        product: product._id,
        name: product.name,
        image: product.image,
        price: product.price,
        quantity: 1,
        size,
        ice,
        sugar,
        toppings,
        note,
        unitPrice,
        total: unitPrice,
      };
      return { items: [...state.items, newItem] };
    });
  },

  updateQuantity: (key, quantity) => {
    if (quantity <= 0) {
      set((state) => ({ items: state.items.filter((i) => i.key !== key) }));
      return;
    }
    set((state) => ({
      items: state.items.map((i) =>
        i.key === key ? { ...i, quantity, total: i.unitPrice * quantity } : i
      ),
    }));
  },

  removeItem: (key) =>
    set((state) => ({ items: state.items.filter((i) => i.key !== key) })),

  clear: () =>
    set({
      items: [],
      table: null,
      customer: { name: '', phone: '', address: '' },
      discount: 0,
      discountType: 'amount',
      shippingFee: 0,
      note: '',
      orderType: 'dine-in',
    }),

  setOrderType: (orderType) => set({ orderType }),
  setTable: (table) => set({ table }),
  setCustomer: (customer) => set({ customer }),
  setDiscount: (discount) => set({ discount }),
  setDiscountType: (discountType) => set({ discountType }),
  setShippingFee: (shippingFee) => set({ shippingFee }),
  setNote: (note) => set({ note }),

  // ----- Selectors -----
  // Lưu ý: các selector dưới đây phải tự tính từ `items`, không được lấy
  // hàm khác từ get() (vì get() trả về function, phép toán sẽ ra NaN).
  subtotal: () => get().items.reduce((sum, i) => sum + i.total, 0),

  discountAmount: () => {
    const { items, discount, discountType } = get();
    const sum = items.reduce((s, i) => s + i.total, 0);
    let amount = discountType === 'percent' ? Math.round((sum * Number(discount || 0)) / 100) : Number(discount || 0);
    if (amount > sum) amount = sum;
    if (amount < 0) amount = 0;
    return amount;
  },

  total: () => {
    const { items, discount, discountType, shippingFee } = get();
    const sum = items.reduce((s, i) => s + i.total, 0);
    let amount = discountType === 'percent' ? Math.round((sum * Number(discount || 0)) / 100) : Number(discount || 0);
    if (amount > sum) amount = sum;
    if (amount < 0) amount = 0;
    return Math.max(0, sum - amount + Number(shippingFee || 0));
  },

  itemCount: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
}));

export default useCartStore;
