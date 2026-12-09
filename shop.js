const products = {
  vibes: { name: 'Vibes Swim', price: 199, image: 'vibes-swim.jpg' },
  opera: { name: 'Opera', price: 159, image: 'opera.jpg' }
};
const vibesFinishes = {
  Black: 'vibes-swim.jpg',
  'Rosé Pearl': 'vibes-swim-rose-pearl.jpg',
  'Coral Flash': 'vibes-swim-coral-flash.jpg',
  'Reef Blue': 'vibes-swim-reef-blue.jpg',
  'Citrus Lime': 'vibes-swim-citrus-lime.jpg',
  'Imperial Jade': 'vibes-swim-imperial-jade.jpg'
};
const runImages = {
  Black: { image: 'vibes-run.jpg' },
  'Solar Orange': { image: 'vibes-run-solar-orange-selected.png' },
  "Varsity Red": { image: "vibes-run-classic-colors.jpg", tile: 0 },
  "Hunter Green": { image: "vibes-run-classic-colors.jpg", tile: 1 },
  "Royal Blue": { image: "vibes-run-classic-colors.jpg", tile: 2 },
  "Varsity Gold": { image: "vibes-run-classic-colors.jpg", tile: 3 },
  "Midnight Navy": { image: "vibes-run-classic-colors.jpg", tile: 4 },
  "Warm Ivory": { image: "vibes-run-classic-colors.jpg", tile: 5 },
  "Neon Lime": { image: "vibes-run-neon-colors.jpg", tile: 0 },
  "Electric Pink": { image: "vibes-run-neon-colors.jpg", tile: 1 },
  "Electric Cyan": { image: "vibes-run-neon-colors.jpg", tile: 2 },
  "Neon Orange": { image: "vibes-run-neon-colors.jpg", tile: 3 },
  "Neon Lemon": { image: "vibes-run-neon-colors.jpg", tile: 4 },
  "Graphite Lime": { image: "vibes-run-neon-colors.jpg", tile: 5 }
};
const vibesStorage = ['8 GB', '16 GB', '32 GB'];
const variants = Object.fromEntries(
  Object.entries(vibesFinishes).flatMap(([color, image]) => vibesStorage.map(storage => [
    ['vibes', color, storage].join('|'),
    { ...products.vibes, image, id: 'vibes', detail: color + ' / ' + storage }
  ]))
);
for (const [color, finish] of Object.entries(runImages)) {
  variants['vibes-run|' + color] = {
    name: 'Vibes Run', price: 99, ...finish, id: 'vibes-run', detail: color
  };
}
const replacementFees = { 'vibes-run': 6.99, vibes: 9.99 };
for (const [id, variant] of Object.entries(variants)) {
  const fee = replacementFees[variant.id];
  variants[id + '|replacement-plan'] = {
    ...variant,
    price: (Math.round(variant.price * 100) + Math.round(fee * 100)) / 100,
    detail: variant.detail + ' · 1-Year Replacement Plan'
  };
}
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
    const previousId = id.replace('|Rosé Pearl|', '|Pearl White|');
    const quantity = saved[id] ?? saved[previousId];
    return Number.isInteger(quantity) && quantity > 0
      ? [[id, Math.min(quantity, maxQuantity)]]
      : [];
  }));
}

function showFinishImage(image, finish) {
  const frame = image.parentElement;
  const isTile = Number.isInteger(finish.tile);
  frame.classList.toggle('finish-image-tile', isTile);
  if (isTile) {
    frame.style.setProperty('--tile-x', (-(finish.tile % 3) * 100 / 3) + '%');
    frame.style.setProperty('--tile-y', (-Math.floor(finish.tile / 3) * 50) + '%');
  }
  image.src = finish.image;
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
    showFinishImage(row.querySelector('img'), product);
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
    const image = document.querySelector('[data-vibes-finish]');
    const caption = document.querySelector('[data-finish-caption]');
    const showColor = () => {
      const color = form.elements.color.value;
      selectedColor.textContent = color;
      image.src = vibesFinishes[color];
      image.alt = 'Vibes Swim bone conduction headphones in ' + color + ', concept rendering';
      caption.textContent = 'Vibes Swim in ' + color + ' · Concept rendering';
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
    const optionKey = [productId];
    if (data.has('color')) optionKey.push(data.get('color'));
    if (data.has('storage')) optionKey.push(data.get('storage'));
    if (data.has('protection')) optionKey.push(data.get('protection'));
    const id = optionKey.join('|');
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

const runFinishes = document.querySelector('[data-run-finishes]');
if (runFinishes) {
  const image = document.querySelector('[data-run-image]');
  const caption = document.querySelector('[data-run-caption]');
  const selected = runFinishes.querySelector('[data-run-selected]');
  function showRunFinish() {
    const option = runFinishes.querySelector('input:checked');
    showFinishImage(image, runImages[option.value]);
    image.alt = 'Vibes Run bone conduction headphones in ' + option.value + ', concept rendering';
    caption.textContent = 'Vibes Run in ' + option.value + ' · Concept rendering';
    selected.textContent = option.value;
  }
  runFinishes.addEventListener('change', showRunFinish);
  window.addEventListener('pageshow', showRunFinish);
  showRunFinish();
}

const productMenu = document.querySelector('.product-menu');
if (productMenu) {
  const productToggle = productMenu.querySelector('button');
  const dropdown = productMenu.querySelector('.product-dropdown');

  function setProductsOpen(open) {
    productToggle.setAttribute('aria-expanded', String(open));
    dropdown.hidden = !open;
  }

  productMenu.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') setProductsOpen(true);
  });
  productMenu.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse' && !dropdown.contains(document.activeElement)) {
      setProductsOpen(false);
    }
  });
  productToggle.addEventListener('click', () => setProductsOpen(dropdown.hidden));
  productMenu.addEventListener('focusout', event => {
    if (!productMenu.contains(event.relatedTarget) && !productMenu.matches(':hover')) {
      setProductsOpen(false);
    }
  });
  document.addEventListener('pointerdown', event => {
    if (!productMenu.contains(event.target)) setProductsOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || dropdown.hidden) return;
    if (productMenu.contains(document.activeElement)) productToggle.focus();
    setProductsOpen(false);
  });
}
