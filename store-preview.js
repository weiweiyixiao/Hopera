const demoProfileKey = 'hopera-preview-signed-in';
const demoOrderKey = 'hopera-preview-last-order';
const demoStatus = document.querySelector('[data-demo-status]');
const accountButton = document.querySelector('[data-demo-account]');
const checkoutButton = document.querySelector('[data-demo-checkout]');

function renderDemoAccount() {
  const signedIn = sessionStorage.getItem(demoProfileKey) === 'yes';
  const order = sessionStorage.getItem(demoOrderKey);
  accountButton.textContent = signedIn ? 'Sign Out of Demo Profile' : 'Continue as Demo Customer';
  const history = document.querySelector('[data-demo-orders]');
  history.hidden = !signedIn || !order;
  document.querySelector('[data-demo-order-summary]').textContent = signedIn ? order || '' : '';
  const empty = document.querySelector('[data-no-demo-orders]');
  empty.hidden = !history.hidden;
  empty.textContent = signedIn ? 'No demo orders yet.' : 'Sign in to the demo profile to view your demo order history.';
}

if (accountButton) {
  accountButton.addEventListener('click', () => {
    try {
      if (sessionStorage.getItem(demoProfileKey)) {
        sessionStorage.removeItem(demoProfileKey);
        demoStatus.textContent = 'Signed out of the demo profile.';
      } else {
        sessionStorage.setItem(demoProfileKey, 'yes');
        demoStatus.textContent = 'Signed in as Demo Customer.';
      }
      renderDemoAccount();
    } catch {
      demoStatus.textContent = 'This browser could not open the demo profile.';
    }
  });
  window.addEventListener('pageshow', () => {
    try {
      renderDemoAccount();
    } catch {
      demoStatus.textContent = 'This browser could not open the demo profile.';
    }
  });
}

if (checkoutButton) {
  const items = document.querySelector('[data-checkout-items]');
  const total = document.querySelector('[data-checkout-total]');
  const quickBuy = new URLSearchParams(window.location.search).get('buy') === 'vibes-run-black';
  if (quickBuy) {
    document.querySelector('[data-checkout-intro]').textContent =
      'Review your Vibes Run selection. This preview collects no payment or shipping details.';
    const back = document.querySelector('[data-checkout-back]');
    back.href = 'index.html#product';
    back.textContent = 'Back to Vibes Run';
  }
  function renderCheckout() {
    items.replaceChildren();
    checkoutButton.hidden = true;
    try {
      const entries = Object.entries(quickBuy ? {'vibes-run|Black': 1} : loadCart());
      let subtotal = 0;
      for (const [id, quantity] of entries) {
        const {name, detail, price} = variants[id];
        const item = document.createElement('li');
        item.textContent = [quantity + ' × ' + name, detail, money(price * quantity)].filter(Boolean).join(' · ');
        items.append(item);
        subtotal += price * quantity;
      }
      total.textContent = entries.length ? 'Subtotal ' + money(subtotal) + ' USD' : 'Your cart is empty.';
      checkoutButton.hidden = !entries.length;
      return entries.length ? [...items.children].map(item => item.textContent).concat(total.textContent).join(' | ') : '';
    } catch {
      total.textContent = 'This browser could not open your cart.';
      return '';
    }
  }

  checkoutButton.addEventListener('click', () => {
    const summary = renderCheckout();
    if (!summary) return;
    try {
      sessionStorage.setItem(demoOrderKey, summary);
      demoStatus.textContent = 'Demo order saved to this tab. No payment was taken. Your cart is available for further testing.';
      checkoutButton.disabled = true;
    } catch {
      demoStatus.textContent = 'This browser could not save your demo order.';
    }
  });
  window.addEventListener('pageshow', renderCheckout);
  renderCheckout();
}
