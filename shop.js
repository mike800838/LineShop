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
const openFromOfficialMenu = '請在手機 LINE 開啟「慵懶兔兔心靈療癒所」官方帳號的聊天室，再從圖文選單進入購物頁。';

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
    : '請從「慵懶兔兔心靈療癒所」官方 LINE 的圖文選單開啟此頁，訂單會送到開啟本頁的聊天室。';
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

function orderFlexMessage() {
  const { count, price } = totals();
  const rows = draft.items.map(item => {
    const product = productById.get(item.id);
    return {
      type: 'box',
      layout: 'vertical',
      spacing: 'xs',
      contents: [
        { type: 'text', text: `【${product.category}】${product.name}／${item.option}`, weight: 'bold', size: 'sm', wrap: true },
        { type: 'text', text: `${money(product.price)}／件 × ${item.quantity}・小計 ${money(product.price * item.quantity)}`, size: 'xs', color: '#525C51', wrap: true }
      ]
    };
  });
  const summary = [
    { type: 'text', text: `共 ${count} 件・商品合計`, size: 'sm', color: '#344733', wrap: true },
    { type: 'text', text: money(price), size: 'xl', weight: 'bold', color: '#344733', wrap: true }
  ];
  const remark = draft.note.trim();
  if (remark) {
    summary.push(
      { type: 'separator', margin: 'md' },
      { type: 'text', text: '備註', size: 'sm', weight: 'bold', margin: 'md' },
      { type: 'text', text: remark, size: 'sm', color: '#525C51', wrap: true }
    );
  }
  return {
    type: 'flex',
    altText: `慵懶兔兔心靈療癒所｜訂購單・共 ${count} 件・商品合計 ${money(price)}`,
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#344733',
        spacing: 'xs',
        contents: [
          { type: 'text', text: '慵懶兔兔心靈療癒所', color: '#E7EDE3', size: 'sm', wrap: true },
          { type: 'text', text: '訂購單', color: '#FFFFFF', size: 'xl', weight: 'bold' }
        ]
      },
      body: { type: 'box', layout: 'vertical', spacing: 'md', contents: rows },
      footer: { type: 'box', layout: 'vertical', spacing: 'sm', backgroundColor: '#F1F4EB', contents: summary }
    }
  };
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

  const message = orderFlexMessage();
  // LINE 的 Flex bubble 上限為 30 KB，以 UTF-8 計算。
  if (new TextEncoder().encode(JSON.stringify(message.contents)).byteLength > 30000) {
    setStatus('訂單內容超過 LINE 卡片大小限制，請縮短備註或分成幾筆訂單。', 'error');
    return;
  }
  const sendingDraft = JSON.stringify(draft);
  lockCheckout(true);
  setStatus('正在透過 LINE 送出訂單…');
  try {
    const liff = await initializeLiff();
    if (!liff.isInClient() || liff.getContext()?.type !== 'utou') {
      setStatus('訂單尚未送出。' + openFromOfficialMenu, 'error');
      return;
    }
    await liff.sendMessages([message]);

    const latestDraft = storageAvailable ? readDraft() : draft;
    if (JSON.stringify(latestDraft) === sendingDraft || !storageAvailable) {
      draft = { items: [], note: '' };
      saveDraft();
    } else {
      draft = latestDraft;
    }
    note.value = draft.note;
    setStatus('訂單已送出，可返回 LINE 聊天室查看。');
  } catch (error) {
    if (String(error?.code) === '403') {
      setStatus('LINE 未授權傳送訊息，購物車仍保留。' + openFromOfficialMenu + ' 若仍無法送出，請聯絡店家。', 'error');
    } else {
      setStatus('LINE 訂單送出失敗，購物車仍保留。請確認連線後再試。', 'error');
    }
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

