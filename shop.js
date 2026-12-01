const products = {
  vibes: { name: 'Vibes', price: 199, image: 'product.jpg' },
  opera: { name: 'Opera', price: 159, image: 'opera.jpg' }
};
const vibesColors = ['Black', 'Red', 'Yellow', 'White', 'Orange', 'Blue', 'Gray'];
const vibesStorage = ['16 GB', '32 GB'];
const variants = Object.fromEntries(
  vibesColors.flatMap(color => vibesStorage.map(storage => [
    ['vibes', color, storage].join('|'),
    { ...products.vibes, id: 'vibes', detail: color + ' / ' + storage }
  ]))
);
variants.opera = { ...products.opera, id: 'opera' };
// Cart entries created before configuration was available had no selected storage.
variants.vibes = { ...products.vibes, id: 'vibes', detail: 'Configuration not selected' };
const storageKey = 'hopera-cart-v1';
const maxQuantity = 99;
const money = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD'
}).format;
const status = document.querySelector('[data-cart-status]');

function loadCart() {
  const saved = JSON.parse(localStorage.getItem(storageKey) || '{}') || {};
  return Object.fromEntries(Object.keys(variants).flatMap(id => {
    const quantity = saved[id];
    return Number.isInteger(quantity) && quantity > 0
      ? [[id, Math.min(quantity, maxQuantity)]]
      : [];
  }));
}

function renderCart(cart) {
  const count = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  document.querySelectorAll('[data-cart-count]').forEach(node => {
    node.textContent = count;
  });

  const list = document.querySelector('[data-cart-list]');
  if (!list) return;
  const template = document.querySelector('#cart-row');
  let subtotal = 0;
  list.replaceChildren();

  for (const [id, quantity] of Object.entries(cart)) {
    const product = variants[id];
    const row = template.content.cloneNode(true);
    row.querySelector('img').src = product.image;
    const link = row.querySelector('h2 a');
    link.href = product.id + '.html';
    link.textContent = product.name;
    row.querySelector('[data-variant]').textContent = product.detail || '';
    row.querySelector('[data-unit-price]').textContent = money(product.price);
    const input = row.querySelector('input');
    input.value = quantity;
    input.setAttribute('aria-label', product.name + ' quantity');
    input.addEventListener('change', () => {
      const next = input.valueAsNumber;
      if (!Number.isInteger(next) || next < 1 || next > maxQuantity) {
        input.value = quantity;
        status.textContent = 'Enter a quantity from 1 to ' + maxQuantity + '.';
        return;
      }
      updateCart(id, () => next, product.name + ' quantity updated.', 'input');
    });
    const remove = row.querySelector('button');
    remove.setAttribute('aria-label', 'Remove ' + product.name);
    remove.addEventListener('click', () => updateCart(id, () => 0, product.name + ' removed.', 'button'));
    const lineTotal = quantity * product.price;
    row.querySelector('[data-line-total]').textContent = money(lineTotal);
    subtotal += lineTotal;
    row.firstElementChild.dataset.product = id;
    list.append(row);
  }

  document.querySelector('[data-empty-cart]').hidden = count > 0;
  document.querySelector('[data-cart-summary]').hidden = count === 0;
  document.querySelector('[data-subtotal]').textContent = money(subtotal);
}

function updateCart(id, getQuantity, message, focusSelector) {
  try {
    const cart = loadCart();
    const quantity = getQuantity(cart[id] || 0);
    if (quantity > maxQuantity) {
      status.textContent = 'Limit of ' + maxQuantity + ' per product.';
      return;
    }
    if (quantity) cart[id] = quantity;
    else delete cart[id];
    localStorage.setItem(storageKey, JSON.stringify(cart));
    renderCart(cart);
    status.textContent = message;
    if (focusSelector) {
      const row = [...document.querySelectorAll('[data-product]')]
        .find(entry => entry.dataset.product === id);
      const target = row?.querySelector(focusSelector)
        || document.querySelector('[data-cart-list] button')
        || document.querySelector('[data-continue]');
      target?.focus();
    }
  } catch {
    status.textContent = 'This browser could not save your shopping cart.';
  }
}

document.querySelectorAll('[data-product-form]').forEach(form => {
  const selectedColor = form.querySelector('[data-selected-color]');
  if (selectedColor) {
    const showColor = () => {
      selectedColor.textContent = form.elements.color.value;
    };
    form.addEventListener('change', showColor);
    window.addEventListener('pageshow', showColor);
    showColor();
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const productId = form.dataset.productForm;
    const quantity = Number(data.get('quantity'));
    const id = productId === 'vibes'
      ? [productId, data.get('color'), data.get('storage')].join('|')
      : productId;
    if (!Object.hasOwn(variants, id) || !Number.isInteger(quantity)
        || quantity < 1 || quantity > maxQuantity) return;
    updateCart(id, current => current + quantity,
      quantity + ' × ' + variants[id].name + ' added to your cart.');
  });
});

function refreshCart() {
  try {
    renderCart(loadCart());
  } catch {
    renderCart({});
    if (status) status.textContent = 'This browser could not open your saved cart.';
  }
}

window.addEventListener('pageshow', refreshCart);
window.addEventListener('storage', event => {
  if (event.key === storageKey || event.key === null) refreshCart();
});
refreshCart();
