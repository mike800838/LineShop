'use strict';

const storageKey = 'fragrance-shop.cart.v1';
const maxQuantity = 99;
const productById = new Map(products.map(product => [product.id, product]));
const categories = ['全部商品', ...new Set(products.map(product => product.category))];
const money = amount => 'NT$' + amount.toLocaleString('zh-TW');
const filters = document.querySelector('#filters');
const catalog = document.querySelector('#products');
const cartItems = document.querySelector('#cart-items');
const note = document.querySelector('#note');
const submit = document.querySelector('#submit-order');
const status = document.querySelector('#checkout-status');
const toast = document.querySelector('#toast');
const deliveryHint = document.querySelector('#delivery-hint');
const liffId = shopConfig.liffId.trim();
const currentChat = shopConfig.deliveryMode === 'currentChat';

let activeCategory = categories[0];
let busy = false;
let toastTimer;
let liffReady;
let storageAvailable = true;
let draft = readDraft();

function readDraft() {
  let raw;
  try {
    raw = localStorage.getItem(storageKey);
  } catch {
    storageAvailable = false;
  }
  let stored;
  try {
    stored = JSON.parse(raw || 'null');
  } catch {
    stored = null;
  }
  const items = Array.isArray(stored?.items) ? stored.items : [];
  const merged = new Map();
  for (const item of items) {
    const product = productById.get(item?.id);
    if (!product?.options.includes(item.option) || !Number.isInteger(item.quantity) || item.quantity < 1) continue;
    const itemKey = product.id + ':' + item.option;
    const quantity = Math.min(maxQuantity, (merged.get(itemKey)?.quantity ?? 0) + item.quantity);
    merged.set(itemKey, { id: product.id, option: item.option, quantity });
  }
  return {
    items: [...merged.values()],
    note: typeof stored?.note === 'string' ? stored.note.slice(0, 300) : ''
  };
}

function saveDraft() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(draft));
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }
  renderHint();
}

function renderHint() {
  const hint = !liffId
    ? '目前為預覽，設定 LIFF ID 後即可透過 LINE 送出。'
    : currentChat
      ? '請從店家的 LINE 聊天室開啟購物頁，訂單會傳到該聊天室。'
      : '送出時，請在 LINE 只勾選店家的聊天室。';
  deliveryHint.textContent = storageAvailable ? hint : hint + ' 瀏覽器目前無法儲存購物車，離開頁面前請先送出。';
}

function setStatus(message = '', kind = '') {
  status.dataset.kind = kind;
  status.textContent = message;
}

function notify(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toastTimer = setTimeout(() => { toast.textContent = ''; }, 2400);
}

function totals() {
  return draft.items.reduce((total, item) => {
    total.count += item.quantity;
    total.price += productById.get(item.id).price * item.quantity;
    return total;
  }, { count: 0, price: 0 });
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderCatalog() {
  for (const category of categories) {
    const button = element('button', 'filter', category);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(category === activeCategory));
    button.addEventListener('click', () => {
      activeCategory = category;
      for (const filter of filters.children) {
        filter.setAttribute('aria-pressed', String(filter === button));
      }
      for (const card of catalog.children) {
        card.hidden = category !== categories[0] && card.dataset.category !== category;
      }
    });
    filters.append(button);
  }

  for (const product of products) {
    const card = element('article', 'product');
    card.dataset.category = product.category;
    const label = element('label', '', '款式');
    const select = element('select');
    select.setAttribute('aria-label', product.category + ' ' + product.name + '款式');
    if (product.options.length > 1) {
      const placeholder = new Option('請選擇款式', '', true, true);
      placeholder.disabled = true;
      select.add(placeholder);
    }
    for (const option of product.options) select.add(new Option(option, option));
    label.append(select);
    const add = element('button', 'button add', '＋ 加入購物車');
    add.type = 'button';
    add.addEventListener('click', () => {
      if (busy) return;
      if (!select.value) {
        notify('請先選擇款式。');
        select.focus();
        return;
      }
      const item = draft.items.find(row => row.id === product.id && row.option === select.value);
      if (item?.quantity === maxQuantity) {
        notify('這個款式最多可加入 ' + maxQuantity + ' 件。');
        return;
      }
      if (item) item.quantity++;
      else draft.items.push({ id: product.id, option: select.value, quantity: 1 });
      saveDraft();
      setStatus();
      renderCart();
      notify('已加入 ' + product.name + '・' + select.value);
    });
    card.append(
      element('span', 'product-category', product.category),
      element('h3', '', product.name),
      element('div', 'product-price', money(product.price)),
      label,
      add
    );
    catalog.append(card);
  }
}

function cartButton(text, label, action, disabled = false) {
  const button = element('button', '', text);
  button.type = 'button';
  button.dataset.action = action;
  button.setAttribute('aria-label', label);
  button.disabled = disabled || busy;
  return button;
}

function renderCart() {
  const focused = cartItems.contains(document.activeElement) ? document.activeElement : null;
  const focusedRow = focused?.closest('.cart-row');
  const focusedAction = focused?.dataset.action;
  const { count, price } = totals();
  document.querySelector('#cart-count').textContent = count;
  document.querySelector('#cart-detail').textContent = '共 ' + count + ' 件';
  document.querySelector('#total').textContent = money(price);
  submit.disabled = busy || count === 0;
  note.disabled = busy;

  cartItems.replaceChildren();
  for (const [index, item] of draft.items.entries()) {
    const product = productById.get(item.id);
    const title = product.category + '・' + product.name + '／' + item.option;
    const row = element('div', 'cart-row');
    row.dataset.key = item.id + ':' + item.option;
    const step = element('div', 'step');
    const minus = cartButton('−', '減少 ' + title + ' 的數量', 'minus', item.quantity <= 1);
    const plus = cartButton('＋', '增加 ' + title + ' 的數量', 'plus', item.quantity >= maxQuantity);
    const remove = cartButton('移除', '移除 ' + title, 'remove');
    remove.className = 'remove';
    minus.addEventListener('click', () => changeQuantity(index, -1));
    plus.addEventListener('click', () => changeQuantity(index, 1));
    remove.addEventListener('click', () => changeQuantity(index, 0));
    step.append(minus, element('span', '', item.quantity), plus);

    const controls = element('div', 'cart-controls');
    controls.append(step, remove);
    row.append(
      element('strong', '', title),
      element('div', 'cart-meta', '小計 ' + money(product.price * item.quantity)),
      controls
    );
    cartItems.append(row);
    if (focusedRow?.dataset.key === row.dataset.key) {
      const match = [minus, plus, remove].find(button => button.dataset.action === focusedAction && !button.disabled);
      (match || [minus, plus, remove].find(button => !button.disabled))?.focus();
    }
  }
  if (count === 0) cartItems.append(element('p', 'empty', '購物車目前沒有商品。'));
  if (focused && !busy && !cartItems.contains(document.activeElement)) {
    (cartItems.querySelector('button:not(:disabled)') || document.querySelector('.cart-link')).focus();
  }
}

function changeQuantity(index, increment) {
  if (busy) return;
  const item = draft.items[index];
  if (!increment) draft.items.splice(index, 1);
  else item.quantity += increment;
  setStatus();
  saveDraft();
  renderCart();
}

function orderText() {
  const { count, price } = totals();
  const lines = draft.items.map((item, index) => {
    const product = productById.get(item.id);
    return (index + 1) + '. 【' + product.category + '】' + product.name + '／' + item.option +
      ' × ' + item.quantity + '（' + money(product.price) + '／件，小計 ' + money(product.price * item.quantity) + '）';
  });
  const message = ['【香氛選物｜訂購單】', '', ...lines, '', '共 ' + count + ' 件｜商品合計 ' + money(price)];
  if (draft.note.trim()) message.push('備註：' + draft.note.trim());
  return message.join('\n');
}

function initializeLiff() {
  if (!liffReady) {
    liffReady = (async () => {
      if (!window.liff) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://static.line-scdn.net/liff/edge/2/sdk.js';
          const timeout = setTimeout(() => {
            script.remove();
            reject(new Error('LIFF SDK 載入逾時'));
          }, 12000);
          script.onload = () => { clearTimeout(timeout); resolve(); };
          script.onerror = () => { clearTimeout(timeout); script.remove(); reject(new Error('LIFF SDK 載入失敗')); };
          document.head.append(script);
        });
      }
      await window.liff.init({ liffId });
      return window.liff;
    })().catch(error => {
      liffReady = undefined;
      throw error;
    });
  }
  return liffReady;
}

function lockCheckout(locked) {
  busy = locked;
  for (const control of catalog.querySelectorAll('button,select')) control.disabled = locked;
  renderCart();
}

document.querySelector('#checkout').addEventListener('submit', async event => {
  event.preventDefault();
  if (busy || !draft.items.length) return;
  if (!liffId) {
    setStatus('購物車已可試用。填入 LIFF ID 並部署後，即可用 LINE 送出。');
    return;
  }

  const text = orderText();
  if (text.length > 5000) {
    setStatus('訂單內容超過 LINE 訊息長度，請縮短備註或分成幾筆訂單。', 'error');
    return;
  }
  if (!currentChat && !storageAvailable) {
    setStatus('送出前需要暫存訂單。請允許瀏覽器儲存資料後再試。', 'error');
    return;
  }

  const sendingDraft = JSON.stringify(draft);
  const messages = [{ type: 'text', text }];
  lockCheckout(true);
  setStatus('正在開啟 LINE 送單流程…');
  try {
    const liff = await initializeLiff();
    if (currentChat) {
      const context = liff.getContext();
      if (!liff.isInClient() || context?.type !== 'utou') {
        setStatus('請從店家的一對一 LINE 聊天室內開啟 LIFF 連結，再送出訂單。', 'error');
        return;
      }
      if (!window.confirm('訂單將傳送到開啟此購物頁的一對一聊天室。請確認該聊天室是店家。')) {
        setStatus('已取消送出，購物車仍保留。');
        return;
      }
      await liff.sendMessages(messages);
    } else {
      if (!liff.isLoggedIn()) {
        setStatus('請先登入 LINE，返回後再按一次送出。');
        liff.login();
        return;
      }
      if (!liff.isApiAvailable('shareTargetPicker')) {
        setStatus('目前無法開啟 LINE 收件人選擇器。請從 LINE 開啟此頁，或請店家確認 LIFF 設定。', 'error');
        return;
      }
      const result = await liff.shareTargetPicker(messages, { isMultiple: true });
      if (result?.status !== 'success') {
        setStatus('訂單尚未送出，購物車仍保留。');
        return;
      }
    }

    const latestDraft = storageAvailable ? readDraft() : draft;
    if (JSON.stringify(latestDraft) === sendingDraft || !storageAvailable) {
      draft = { items: [], note: '' };
      saveDraft();
    } else {
      draft = latestDraft;
    }
    note.value = draft.note;
    setStatus('LINE 訂單訊息已送出。');
  } catch {
    setStatus('LINE 訂單送出失敗，購物車仍保留。請確認連線及 LINE 權限後再試。', 'error');
  } finally {
    lockCheckout(false);
  }
});

note.addEventListener('input', () => {
  draft.note = note.value;
  setStatus();
  saveDraft();
});
window.addEventListener('storage', event => {
  if (busy || (event.key !== storageKey && event.key !== null)) return;
  draft = readDraft();
  note.value = draft.note;
  renderHint();
  renderCart();
});

note.value = draft.note;
renderCatalog();
renderCart();
renderHint();
if (liffId) initializeLiff().catch(() => {});

