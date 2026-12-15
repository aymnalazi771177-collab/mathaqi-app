/* Mathaqi account: browser-local profile, addresses, favorites and order drafts. */
(() => {
  'use strict';

  const STORAGE_KEY = 'mathaqiAccount1';
  const ORDERS_KEY = 'mathaqiOrders12';
  const legacy = { checkout, show, closeSheet };
  const appElement = document.getElementById('app');
  const sheetElement = document.getElementById('sheet');
  const modalElement = document.getElementById('modal');
  const iconPaths = {
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
    edit: '<path d="m14 5 5 5M4 20l4-1L20 7a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    heart: '<path d="M20.8 4.6a5.4 5.4 0 0 0-7.6 0L12 5.8l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6L12 21l8.8-8.8a5.4 5.4 0 0 0 0-7.6Z"/>',
    orders: '<rect x="5" y="4" width="14" height="18" rx="3"/><path d="M9 3h6v4H9zM9 12h6M9 16h6"/>',
    settings: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="currentColor"/><circle cx="16" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="18" r="2" fill="currentColor"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2-3 4M12 17h.01"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    bag: '<path d="M5 7h14l2 14H3L5 7ZM8 7V5a4 4 0 0 1 8 0v2"/>',
    home: '<path d="m3 11 9-8 9 8v10h-6v-7H9v7H3Z"/>',
    truck: '<path d="M3 5h11v12H3zM14 9h4l3 4v4h-7"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
    play: '<circle cx="12" cy="12" r="10"/><path d="m10 8 6 4-6 4Z"/>',
    phone: '<path d="m6 3 3 4-2 3a16 16 0 0 0 7 7l3-2 4 3-1 3C10 23 1 14 3 4l3-1Z"/>',
    trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>'
  };
  const svg = (name, filled = false) => `<svg viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || iconPaths.user}</svg>`;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const text = (value, max = 200) => typeof value === 'string' ? value.trim().slice(0, max) : '';
  const cleanPhone = value => String(value || '').replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632)).replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 1776)).replace(/[\s()\-]/g, '');
  const validPhone = value => !value || /^\+?[0-9]{7,15}$/.test(value);
  const defaults = () => ({ version: 1, profile: { name: '', phone: '' }, addresses: [], defaultAddressId: null, favorites: [], preferences: { autoplay: !matchMedia('(prefers-reduced-motion: reduce)').matches, fulfilment: 'pickup' } });

  function readAccount() {
    const fresh = defaults();
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fresh;
      fresh.profile = { name: text(raw.profile?.name, 60), phone: text(raw.profile?.phone, 24) };
      fresh.addresses = (Array.isArray(raw.addresses) ? raw.addresses : []).filter(a => a && typeof a.id === 'string' && /^[a-zA-Z0-9-]{1,80}$/.test(a.id)).slice(0, 30).map(a => ({ id: a.id, label: text(a.label, 40) || 'عنواني', city: text(a.city, 60), area: text(a.area, 80), details: text(a.details, 300), landmark: text(a.landmark, 120) }));
      fresh.defaultAddressId = fresh.addresses.some(a => a.id === raw.defaultAddressId) ? raw.defaultAddressId : fresh.addresses[0]?.id || null;
      fresh.favorites = [...new Set((Array.isArray(raw.favorites) ? raw.favorites : []).filter(i => Number.isInteger(i) && i >= 0 && i < items.length))];
      fresh.preferences = { autoplay: typeof raw.preferences?.autoplay === 'boolean' ? raw.preferences.autoplay : fresh.preferences.autoplay, fulfilment: raw.preferences?.fulfilment === 'delivery' ? 'delivery' : 'pickup' };
    } catch (_) { /* Keep the page usable when storage is unavailable. */ }
    return fresh;
  }

  let state = readAccount();
  let currentRoute = '';
  let lastFocus = null;
  let toastTimer;
  const toast = document.createElement('div');
  toast.className = 'ac-toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.hidden = true;
  document.body.appendChild(toast);

  function notify(message) {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.hidden = false;
    toastTimer = setTimeout(() => { toast.hidden = true; }, 3300);
  }

  function persist(next) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      state = next;
      return true;
    } catch (_) {
      notify('تعذر الحفظ. تحقق من مساحة الجهاز أو إعدادات المتصفح.');
      return false;
    }
  }

  function validBasket(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter(([k, q]) => /^\d+:[01]$/.test(k) && Number(k.split(':')[0]) < items.length && Number.isInteger(q) && q > 0).map(([k,q])=>[k,Math.min(99,q)]));
  }
  basket = validBasket(basket);

  function readOrders() {
    try {
      const parsed = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : null;
    } catch (_) { return null; }
  }
  function orders() {
    return (readOrders() || []).map((record, index) => ({ record, index })).filter(({ record }) => record && typeof record === 'object' && Number.isFinite(Number(record.id)) && Number(record.id) > 0 && Number(record.id) < 8640000000000000).reverse();
  }
  const addressText = a => [a.city, a.area, a.details, a.landmark].filter(Boolean).join('، ');
  const action = (name, label, extra = '', className = 'ac-secondary') => `<button type="button" class="${className}" data-ac-action="${name}" ${extra}>${label}</button>`;

  function setNavigation(tabName) {
    document.querySelectorAll('.nav [data-tab]').forEach(button => {
      const selected = button.dataset.tab === tabName;
      button.classList.toggle('selected', selected);
      if (selected) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
  }

  function syncCart() {
    const quantity = Object.values(validBasket(basket)).reduce((a, b) => a + b, 0);
    const badge = document.getElementById('cartCount');
    if (badge) { badge.textContent = quantity > 99 ? '99+' : quantity; badge.hidden = !quantity; }
    const cartButton = document.querySelector('.nav .center');
    if (cartButton) cartButton.setAttribute('aria-label', quantity ? `السلة، ${quantity} عناصر` : 'السلة');
    bar.innerHTML = `<span>الإجمالي: ${money(total())}</span><span>عرض السلة</span>`;
    bar.hidden = !quantity || !['categories', 'account/favorites'].includes(currentRoute);
    appElement.classList.toggle('has-cart', currentRoute === 'categories' && quantity > 0);
    const checkoutTotal = document.getElementById('ac-checkout-total');
    if (checkoutTotal) checkoutTotal.textContent = money(total());
    const checkoutSave = document.getElementById('ac-checkout-save');
    if (checkoutSave) checkoutSave.disabled = !quantity;
  }

  save = function () {
    basket = validBasket(basket);
    try { localStorage.setItem('mathaqiBasket12', JSON.stringify(basket)); }
    catch (_) { notify('السلة متاحة الآن، لكن تعذر حفظها بعد إغلاق التطبيق.'); }
    syncCart();
  };

  show = function (html) {
    if (modalElement.hidden) lastFocus = document.activeElement;
    legacy.show(html);
    sheetElement.setAttribute('role', 'dialog');
    sheetElement.setAttribute('aria-modal', 'true');
    const heading = sheetElement.querySelector('h2');
    if (heading) { heading.id = 'mathaqi-dialog-title'; sheetElement.setAttribute('aria-labelledby', heading.id); }
    else sheetElement.removeAttribute('aria-labelledby');
    queueMicrotask(() => sheetElement.querySelector('input:not([type=hidden]), textarea, button, select')?.focus({ preventScroll: true }));
  };
  closeSheet = function () {
    legacy.closeSheet();
    if (lastFocus?.isConnected) lastFocus.focus({ preventScroll: true });
    lastFocus = null;
  };
  function dialog(title, content) {
    show(`<div class="ac-dialog"><div class="ac-dialog-head"><h2>${esc(title)}</h2>${action('close', svg('close'), 'aria-label="إغلاق"', 'ac-edit')}</div>${content}</div>`);
  }

  function toolbar(title, subtitle = '', back = 'account') {
    return `<div class="ac-toolbar">${action('navigate', 'رجوع', `data-route="${back}"`, 'ac-back')}<div><h1 class="ac-title">${title}</h1>${subtitle ? `<p class="ac-subtitle">${subtitle}</p>` : ''}</div></div>`;
  }
  function emptyState(icon, title, description, buttonLabel, route) {
    return `<div class="ac-empty"><div class="ac-empty-icon">${svg(icon)}</div><h2>${title}</h2><p>${description}</p>${action('navigate', buttonLabel, `data-route="${route}"`, 'ac-primary')}</div>`;
  }
  function menuRow(icon, title, description, route, tail = '') {
    return `<button type="button" class="ac-menu-row" data-ac-action="${route === 'profile' ? 'profile' : 'navigate'}" ${route !== 'profile' ? `data-route="${route}"` : ''}><span class="ac-menu-icon">${svg(icon)}</span><span class="ac-menu-copy"><strong>${title}</strong><small>${description}</small></span><span class="ac-menu-tail">${tail}</span></button>`;
  }

  function renderAccount() {
    const name = state.profile.name || 'ضيف مذاقي';
    const initials = state.profile.name.split(/\s+/).filter(Boolean).slice(0, 2).map(s => Array.from(s)[0]).join(' ');
    const counts = [orders().length, state.favorites.length, state.addresses.length];
    appElement.innerHTML = `<section class="account-page">
      <div class="ac-top"><div><p class="ac-eyebrow">أهلاً بك في مذاقي</p><h1 class="ac-title">حسابي</h1><p class="ac-subtitle">كل ما يخصّك، في مكان واحد</p></div><div class="ac-brand"><img src="assets/logo.png" alt="مطعم مذاقي السياحي"></div></div>
      <div class="ac-welcome"><div class="ac-profile-main"><div class="ac-avatar" aria-hidden="true">${initials ? esc(initials) : svg('user')}</div><div class="ac-identity"><h2>${esc(name)}</h2><p ${state.profile.phone ? 'dir="ltr"' : ''}>${esc(state.profile.phone || 'يسعدنا أن تكون على مائدتنا')}</p></div>${action('profile', svg('edit'), 'aria-label="تعديل بياناتي الشخصية"', 'ac-edit')}</div><div class="ac-profile-foot"><span class="ac-chip">${state.profile.name ? 'أهلاً بك دائماً' : 'ملفك، على ذوقك'}</span>${action('profile', state.profile.name ? 'تعديل الملف' : 'أكمل ملفك', '', 'ac-text-btn')}</div></div>
      <div class="ac-shortcuts">${[['orders','طلباتي','account/orders'],['heart','المفضلة','account/favorites'],['pin','عناويني','account/addresses']].map(([icon,label,route],i) => `<button type="button" class="ac-shortcut" data-ac-action="navigate" data-route="${route}">${svg(icon)}<span class="ac-count">${counts[i]}</span><span class="ac-label">${label}</span></button>`).join('')}</div>
      <h2 class="ac-group-title">حسابك وتفضيلاتك</h2><div class="ac-menu">
      ${menuRow('user','بياناتي الشخصية','اسمك ورقم هاتفك','profile','تعديل')}
      ${menuRow('pin','عناويني المحفوظة',state.addresses.length ? 'اختر عنوانك المفضل للتوصيل' : 'أضف عنوانك لتسهيل الطلب','account/addresses')}
      ${menuRow('settings','تفضيلات التطبيق','طريقة الاستلام وحركة العروض','account/preferences')}
      </div><h2 class="ac-group-title">نحن معك</h2><div class="ac-menu">${menuRow('help','المساعدة والأسئلة الشائعة','إجابات سريعة عن استخدام مذاقي','account/help')}</div>
      <div class="ac-inline-note">${svg('lock')}<span>بياناتك محفوظة على هذا الجهاز</span></div>
      <div class="ac-footer"><span>مذاقي… طعم يجمعنا</span><small>مطعم مذاقي السياحي</small></div>
    </section>`;
  }

  function editProfile() {
    dialog('بياناتي الشخصية', `<p class="ac-subtitle">تفاصيل بسيطة تجعل طلبك أسهل</p><form id="ac-profile-form" class="ac-form" novalidate><div class="ac-field"><label for="ac-name">الاسم الكامل</label><input id="ac-name" name="name" autocomplete="name" minlength="2" maxlength="60" required value="${esc(state.profile.name)}" placeholder="كيف تحب أن نناديك؟"></div><div class="ac-field"><label for="ac-phone">رقم الهاتف <span class="ac-helptext">(اختياري)</span></label><input id="ac-phone" name="phone" autocomplete="tel" inputmode="tel" type="tel" maxlength="24" dir="ltr" value="${esc(state.profile.phone)}" placeholder="مثال: 7xxxxxxxx"></div><p class="ac-helptext">نستخدم هذه البيانات لملء نموذج الطلب على جهازك.</p><p class="ac-error" id="ac-profile-error" role="alert" hidden></p><div class="ac-form-actions"><button class="ac-primary" type="submit">حفظ البيانات</button>${action('close','إلغاء')}</div></form>`);
  }
  function formError(form, message, focusName) {
    const error = form.querySelector('.ac-error');
    error.textContent = message;
    error.hidden = false;
    form.querySelector(`[name="${focusName}"]`)?.focus();
  }
  function saveProfile(form) {
    const name = text(form.elements.name.value, 60);
    const phone = cleanPhone(form.elements.phone.value);
    if (Array.from(name).length < 2) return formError(form, 'اكتب اسمًا من حرفين على الأقل.', 'name');
    if (!validPhone(phone)) return formError(form, 'اكتب رقم هاتف صحيحًا من 7 إلى 15 رقمًا.', 'phone');
    if (persist({ ...state, profile: { name, phone } })) {
      closeSheet();
      renderCurrent(false);
      notify('تم حفظ بياناتك');
    }
  }

  function renderAddresses() {
    appElement.innerHTML = `<section class="account-page">${toolbar('عناويني', 'عنوانك جاهز للطلب القادم')}
      ${state.addresses.length ? `<div class="ac-form-actions">${action('address-add', `${svg('plus')} إضافة عنوان جديد`, '', 'ac-primary')}</div>${state.addresses.map(a => `<article class="ac-address"><div class="ac-card-head"><h2>${svg(a.label === 'المنزل' ? 'home' : 'pin')} ${esc(a.label)}</h2>${a.id === state.defaultAddressId ? '<span class="ac-chip">العنوان الافتراضي</span>' : ''}</div><div class="ac-address-body"><strong>${esc([a.city,a.area].filter(Boolean).join('، '))}</strong><p>${esc(a.details)}</p>${a.landmark ? `<small>علامة مميزة: ${esc(a.landmark)}</small>` : ''}</div><div class="ac-card-actions">${a.id !== state.defaultAddressId ? action('address-default','جعله افتراضيًا',`data-id="${a.id}"`,'ac-text-btn') : `<span class="ac-note">${svg('check')} جاهز للتوصيل</span>`}${action('address-edit','تعديل',`data-id="${a.id}"`,'ac-text-btn')}${action('address-delete','حذف',`data-id="${a.id}"`,'ac-text-btn ac-danger')}</div></article>`).join('')}` : `<div class="ac-empty"><div class="ac-empty-icon">${svg('pin')}</div><h2>أين تحب أن يصلك مذاقي؟</h2><p>احفظ عنوان المنزل أو العمل ليكون جاهزًا عند الطلب.</p>${action('address-add', `${svg('plus')} إضافة عنوان`, '', 'ac-primary')}</div>`}
      <p class="ac-helptext">يظهر عنوانك الافتراضي تلقائيًا عند اختيار التوصيل.</p></section>`;
  }
  function editAddress(id = '') {
    const existing = state.addresses.find(a => a.id === id);
    if (!existing && state.addresses.length >= 30) return notify('يمكنك حفظ 30 عنوانًا. عدّل أحد عناوينك الحالية.');
    const a = existing || { label: 'المنزل', city: '', area: '', details: '', landmark: '' };
    dialog(existing ? 'تعديل العنوان' : 'إضافة عنوان', `<form id="ac-address-form" class="ac-form" data-id="${existing?.id || ''}" novalidate><div class="ac-address-kinds" role="group" aria-label="نوع العنوان">${['المنزل','العمل','عنوان آخر'].map(label => `<label><input type="radio" name="kind" value="${label}" ${a.label === label || label === 'عنوان آخر' && !['المنزل','العمل'].includes(a.label) ? 'checked' : ''}><span>${label}</span></label>`).join('')}</div><div class="ac-field"><label for="ac-address-label">اسم العنوان</label><input id="ac-address-label" name="label" maxlength="40" required value="${esc(a.label)}" placeholder="مثال: المنزل"></div><div class="ac-field-row"><div class="ac-field"><label for="ac-city">المدينة</label><input id="ac-city" name="city" maxlength="60" autocomplete="address-level2" required value="${esc(a.city)}" placeholder="اسم المدينة"></div><div class="ac-field"><label for="ac-area">الحي <span class="ac-helptext">(اختياري)</span></label><input id="ac-area" name="area" maxlength="80" autocomplete="address-level3" value="${esc(a.area)}" placeholder="اسم الحي"></div></div><div class="ac-field"><label for="ac-details">تفاصيل العنوان</label><textarea id="ac-details" name="details" maxlength="300" autocomplete="street-address" rows="3" required placeholder="الشارع، المبنى، الطابق…">${esc(a.details)}</textarea></div><div class="ac-field"><label for="ac-landmark">علامة مميزة <span class="ac-helptext">(اختياري)</span></label><input id="ac-landmark" name="landmark" maxlength="120" value="${esc(a.landmark)}" placeholder="بالقرب من…"></div><label class="ac-check"><input type="checkbox" name="isDefault" ${!state.addresses.length || existing?.id === state.defaultAddressId ? 'checked' : ''} ${!state.addresses.length || existing && state.addresses.length === 1 ? 'disabled' : ''}> استخدامه عنوانًا افتراضيًا</label>${!state.addresses.length || existing && state.addresses.length === 1 ? '<p class="ac-helptext">عندما يكون لديك عنوان واحد، نختاره افتراضيًا.</p>' : ''}<p class="ac-error" role="alert" hidden></p><div class="ac-form-actions"><button type="submit" class="ac-primary">حفظ العنوان</button>${action('close','إلغاء')}</div></form>`);
  }
  function saveAddress(form) {
    const entry = { id: form.dataset.id || `a-${Date.now()}-${Math.random().toString(36).slice(2,8)}`, label: text(form.elements.label.value,40), city: text(form.elements.city.value,60), area: text(form.elements.area.value,80), details: text(form.elements.details.value,300), landmark: text(form.elements.landmark.value,120) };
    for (const [key,min,message] of [['label',2,'اكتب اسمًا للعنوان.'],['city',2,'اكتب اسم المدينة.'],['details',5,'أضف تفاصيل أوضح للعنوان، من 5 أحرف على الأقل.']]) {
      if (entry[key].length < min) return formError(form,message,key);
    }
    const existing = state.addresses.some(a => a.id === entry.id);
    const addresses = existing ? state.addresses.map(a => a.id === entry.id ? entry : a) : [...state.addresses,entry];
    let defaultAddressId = state.defaultAddressId;
    if (form.elements.isDefault.checked || !defaultAddressId) defaultAddressId = entry.id;
    else if (defaultAddressId === entry.id) defaultAddressId = addresses.find(a => a.id !== entry.id)?.id || entry.id;
    if (persist({...state,addresses,defaultAddressId})) { closeSheet(); renderCurrent(false); notify('تم حفظ العنوان'); }
  }
  function confirmDeleteAddress(id) {
    const a = state.addresses.find(entry => entry.id === id);
    if (!a) return;
    dialog('حذف العنوان', `<p>هل تريد حذف عنوان «${esc(a.label)}» من عناوينك المحفوظة؟</p><div class="ac-form-actions">${action('address-delete-confirm','حذف العنوان',`data-id="${a.id}"`,'ac-secondary ac-danger')}${action('close','الاحتفاظ بالعنوان','','ac-primary')}</div>`);
  }

  function favoriteButton(index) {
    const selected = state.favorites.includes(index);
    return `<button type="button" class="favorite-button" data-favorite="${index}" aria-pressed="${selected}" aria-label="${selected ? 'إزالة' : 'إضافة'} ${esc(items[index][0])} ${selected ? 'من' : 'إلى'} المفضلة" onclick="MathaqiAccount.toggleFavorite(${index})">${svg('heart',selected)}</button>`;
  }
  function syncFavoriteButtons() {
    document.querySelectorAll('[data-favorite]').forEach(button => {
      const index = Number(button.dataset.favorite);
      if (!items[index]) return;
      const selected = state.favorites.includes(index);
      button.setAttribute('aria-pressed',String(selected));
      button.setAttribute('aria-label',`${selected ? 'إزالة' : 'إضافة'} ${items[index][0]} ${selected ? 'من' : 'إلى'} المفضلة`);
      button.innerHTML = svg('heart',selected);
    });
  }
  function toggleFavorite(index) {
    if (!Number.isInteger(index) || !items[index]) return;
    const selected = state.favorites.includes(index);
    const favorites = selected ? state.favorites.filter(i => i !== index) : [...state.favorites,index];
    if (!persist({...state,favorites})) return;
    if (currentRoute === 'account/favorites') renderCurrent(false);
    else syncFavoriteButtons();
    notify(selected ? 'تمت إزالة الطبق من المفضلة' : 'أُضيف الطبق إلى مفضلتك');
  }
  function renderFavorites() {
    appElement.innerHTML = `<section class="account-page ac-favorites">${toolbar('المفضلة','أطباق تحب أن تعود إليها')}${state.favorites.length ? cards(state.favorites) : emptyState('heart','مذاقك المفضل، أقرب إليك','اضغط على القلب بجانب أي طبق ليظهر هنا.','تصفح الأطباق','categories')}</section>`;
  }

  function orderTotal(record) {
    if (Number.isFinite(record.total) && record.total >= 0) return record.total;
    return Object.entries(validBasket(record.items)).reduce((sum,[key,q]) => sum + price(key)*q,0);
  }
  function dateLabel(id) {
    return new Intl.DateTimeFormat('ar',{day:'numeric',month:'long',year:'numeric'}).format(new Date(Number(id)));
  }
  function renderOrders() {
    const list = orders();
    appElement.innerHTML = `<section class="account-page">${toolbar('طلباتي','مسوداتك محفوظة للعودة إليها',currentRoute.startsWith('account/') ? 'account' : 'home')}${list.length ? `<p class="ac-inline-note">${svg('orders')}<span>هذه مسودات محفوظة، ولم تُرسل إلى المطعم.</span></p>${list.map(({record:o,index}) => {const entries=Object.entries(validBasket(o.items));return `<article class="ac-order"><div class="ac-card-head"><div><h2>طلب #${esc(String(o.id).slice(-6))}</h2><span class="ac-order-date">${dateLabel(o.id)}</span></div><span class="ac-chip">مسودة</span></div><div class="ac-order-images">${entries.slice(0,4).map(([key]) => `<img src="${photo(Number(key.split(':')[0]))}" alt="${esc(items[Number(key.split(':')[0])][0])}">`).join('')}<span>${entries.reduce((n,[,q]) => n+q,0)} عناصر</span></div><div class="ac-order-bottom"><strong>${money(orderTotal(o))}</strong>${action('order-detail','عرض التفاصيل',`data-index="${index}"`,'ac-text-btn')}</div></article>`;}).join('')}` : emptyState('orders','أول طلب يبدأ من هنا','تصفح الأطباق واحفظ مسودة طلبك، وستجدها في هذا المكان.','تصفح الأطباق','categories')}</section>`;
  }
  function orderDetails(index) {
    const o = readOrders()?.[index];
    if (!o || typeof o !== 'object') return;
    const details = o.details && typeof o.details === 'object' ? o.details : {};
    const entries = Object.entries(validBasket(o.items));
    dialog(`مسودة طلب #${String(o.id).slice(-6)}`, `<p class="ac-helptext">${dateLabel(o.id)} · لم يُرسل الطلب إلى المطعم</p>${entries.map(([key,q]) => {const [i,v]=key.split(':').map(Number);return `<div class="ac-order-detail-item"><img src="${photo(i)}" alt=""><div><strong>${esc(items[i][0])}</strong><p>${v ? 'وجبة عائلية' : 'مفرد'} · الكمية ${q}</p></div></div>`;}).join('')}<div class="ac-order-details"><dl>${[['الاسم',details.name],['رقم الهاتف',details.phone],['الاستلام',details.method],['العنوان أو الوقت',details.address],['الدفع',details.payment]].filter(([,value])=>typeof value==='string'&&value).map(([label,value])=>`<dt>${label}</dt><dd>${esc(text(value,500))}</dd>`).join('')}</dl></div>${details.notes ? `<p class="ac-order-note">ملاحظات: ${esc(text(details.notes,1000))}</p>` : ''}<div class="ac-order-bottom"><strong>الإجمالي</strong><strong>${money(orderTotal(o))}</strong></div>${entries.length ? action('order-add-to-cart','إضافة الأطباق إلى السلة',`data-index="${index}"`,'ac-primary wide') : ''}`);
  }

  function renderPreferences() {
    appElement.innerHTML = `<section class="account-page">${toolbar('تفضيلاتي','اجعل مذاقي مناسبًا لك')}<div class="ac-section-card"><div class="ac-setting"><span class="ac-menu-icon">${svg('play')}</span><span class="ac-menu-copy"><strong>حركة العروض</strong><small>التنقل التلقائي بين العروض في الرئيسية</small></span><button type="button" class="ac-switch" role="switch" aria-checked="${state.preferences.autoplay}" aria-label="حركة العروض" data-ac-action="autoplay"><span></span></button></div></div><div class="ac-section-card"><h2 class="ac-group-title">طريقة الاستلام المفضلة</h2><p class="ac-helptext">نختارها لك تلقائيًا عند فتح نموذج الطلب، ويمكنك تغييرها.</p><div class="ac-choice">${[['pickup','الاستلام من المطعم','bag'],['delivery','توصيل','truck']].map(([value,label,icon])=>`<label><input type="radio" name="ac-fulfilment" value="${value}" ${state.preferences.fulfilment===value?'checked':''}><span>${svg(icon)}${label}</span></label>`).join('')}</div></div><div class="ac-inline-note">${svg('check')}<span>تُحفظ اختياراتك تلقائيًا على هذا الجهاز.</span></div></section>`;
  }
  function renderHelp() {
    appElement.innerHTML = `<section class="account-page">${toolbar('كيف نساعدك؟','تفاصيل صغيرة، لتجربة أسهل')}<div class="ac-faq">${[
      ['كيف أحفظ بياناتي؟','من صفحة حسابي اختر «بياناتي الشخصية»، ثم أدخل اسمك ورقم هاتفك واضغط «حفظ البيانات». ستظهر في نموذج الطلب تلقائيًا.'],
      ['كيف أستخدم العناوين المحفوظة؟','أضف عنوانًا في «عناويني» واجعله افتراضيًا. عند اختيار التوصيل ستجده جاهزًا، ويمكنك اختيار عنوان آخر أو تعديله قبل حفظ الطلب.'],
      ['أين أجد الأطباق التي أحبها؟','اضغط علامة القلب على بطاقة الطبق. يمكنك الوصول إلى جميع الأطباق المحفوظة من «المفضلة» داخل حسابي.'],
      ['هل يصل طلبي إلى المطعم الآن؟','النسخة الحالية تحفظ مسودة الطلب على جهازك فقط. لا ترسل طلبًا للمطعم ولا تنفذ دفعًا. ستجد المسودات وتفاصيلها في «طلباتي».'],
      ['هل تنتقل بياناتي بين الجوال والمتصفح؟','حاليًا تُحفظ البيانات في الجهاز والمتصفح اللذين تستخدمهما، ولا توجد مزامنة بينهما. حذف بيانات المتصفح أو التطبيق يزيل البيانات المحفوظة فيه.']
    ].map(([question,answer])=>`<details><summary>${question}</summary><p>${answer}</p></details>`).join('')}</div><div class="ac-inline-note">${svg('lock')}<span>لا تحتاج إلى كلمة مرور لحفظ ملفك على هذا الجهاز.</span></div></section>`;
  }

  function renderCheckout() {
    legacy.checkout();
    appElement.classList.add('account-mode');
    const form = document.getElementById('order');
    form.classList.add('ac-form');
    form.querySelector('h2').id = 'ac-checkout-total';
    form.querySelector('button.gold').id = 'ac-checkout-save';
    form.elements.name.value = state.profile.name;
    form.elements.name.autocomplete = 'name';
    form.elements.phone.value = state.profile.phone;
    form.elements.phone.autocomplete = 'tel';
    form.elements.phone.inputMode = 'tel';
    form.elements.name.maxLength = 60;
    form.elements.phone.maxLength = 24;
    form.elements.notes.maxLength = 1000;
    form.elements.address.maxLength = 500;
    form.elements.payment.options[1].disabled = true;
    const preferredAddress = state.addresses.find(a=>a.id===state.defaultAddressId);
    const method = form.elements.method;
    method.value = state.preferences.fulfilment === 'delivery' ? 'توصيل' : 'الاستلام من المطعم';
    let deliveryAddress = preferredAddress ? addressText(preferredAddress) : '';
    let pickupTime = '';
    let previousMethod = null;
    let savedAddressSelect;
    if (state.addresses.length) {
      const wrapper = document.createElement('div');
      wrapper.id = 'ac-checkout-addresses';
      const label = document.createElement('label');
      label.htmlFor = 'ac-saved-address';
      label.textContent = 'اختر من عناوينك';
      savedAddressSelect = document.createElement('select');
      savedAddressSelect.id = 'ac-saved-address';
      for (const a of state.addresses) {
        const option = document.createElement('option');
        option.value = a.id;
        option.textContent = `${a.label} — ${a.city}`;
        savedAddressSelect.appendChild(option);
      }
      savedAddressSelect.value = state.defaultAddressId;
      savedAddressSelect.addEventListener('change',()=>{
        const address=state.addresses.find(a=>a.id===savedAddressSelect.value);
        if(address) {
          deliveryAddress = addressText(address);
          if (method.value === 'توصيل') form.elements.address.value = deliveryAddress;
        }
      });
      wrapper.append(label,savedAddressSelect);
      form.elements.address.before(wrapper);
    }
    function syncMethod() {
      const delivery = method.value === 'توصيل';
      if (previousMethod === 'توصيل') deliveryAddress = form.elements.address.value;
      else if (previousMethod !== null) pickupTime = form.elements.address.value;
      form.elements.address.required = delivery;
      const wrapper = document.getElementById('ac-checkout-addresses');
      if(wrapper) wrapper.hidden = !delivery;
      form.elements.address.value = delivery ? deliveryAddress : pickupTime;
      previousMethod = method.value;
      form.elements.address.placeholder = delivery ? 'العنوان بالتفصيل' : 'وقت الاستلام المفضل (اختياري)';
    }
    method.onchange = syncMethod;
    syncMethod();
    form.onsubmit = event => {
      event.preventDefault();
      const phone = cleanPhone(form.elements.phone.value);
      if (!phone || !validPhone(phone)) { form.elements.phone.setCustomValidity('اكتب رقم هاتف صحيحًا من 7 إلى 15 رقمًا.'); form.elements.phone.reportValidity(); return; }
      if (!total()) return notify('أضف طبقًا إلى السلة أولاً.');
      const raw = readOrders();
      if (!raw) return notify('تعذر قراءة المسودات المحفوظة. لم نحفظ طلبًا جديدًا.');
      const details = Object.fromEntries(new FormData(form));
      details.phone = phone;
      details.name = text(details.name,60);
      const record = { id: Date.now(), total: total(), items: {...basket}, details };
      try { localStorage.setItem(ORDERS_KEY,JSON.stringify([...raw,record])); }
      catch (_) { return notify('تعذر حفظ مسودة الطلب. حاول مرة أخرى.'); }
      basket = {};
      save();
      navigate('orders');
      notify('تم حفظ المسودة على جهازك');
    };
    form.elements.phone.addEventListener('input',()=>form.elements.phone.setCustomValidity(''));
  }

  const routes = new Set(['home','categories','account','account/addresses','account/favorites','account/orders','account/preferences','account/help','orders','checkout']);
  function routeFromHash() { const route=location.hash.slice(1); return routes.has(route)?route:'home'; }
  function navigate(route, replace = false) {
    if (!routes.has(route)) route = 'home';
    closeSheet();
    if (location.hash !== `#${route}`) window.history[replace ? 'replaceState' : 'pushState'](null,'',`#${route}`);
    currentRoute = route;
    renderCurrent(true);
  }
  function renderCurrent(resetScroll) {
    const isAccount = currentRoute.startsWith('account');
    appElement.classList.toggle('home-mode',currentRoute==='home');
    document.body.classList.toggle('home-screen',currentRoute==='home');
    appElement.classList.toggle('account-mode',isAccount || currentRoute==='orders' || currentRoute==='checkout');
    appElement.classList.toggle('menu-mode',currentRoute==='categories');
    setNavigation(isAccount?'account':currentRoute==='checkout'?'':currentRoute);
    if (currentRoute==='home') MathaqiHome.render();
    else if (currentRoute==='categories') MathaqiMenu.render();
    else if (currentRoute==='account') renderAccount();
    else if(currentRoute==='account/addresses') renderAddresses();
    else if(currentRoute==='account/favorites') renderFavorites();
    else if(currentRoute==='account/preferences') renderPreferences();
    else if(currentRoute==='account/help') renderHelp();
    else if(currentRoute==='orders'||currentRoute==='account/orders') renderOrders();
    else if(currentRoute==='checkout') renderCheckout();
    syncCart();
    if(resetScroll) window.scrollTo({top:0,behavior:'instant'});
    document.title = currentRoute === 'categories' ? 'قائمة الطعام | مذاقي' : currentRoute.startsWith('account') ? 'حسابي | مذاقي' : 'مذاقي';
  }
  home = () => navigate('home');
  allItems = () => { MathaqiMenu.reset(false); navigate('categories'); };
  historyPage = () => navigate(currentRoute.startsWith('account')?'account/orders':'orders');
  checkout = () => navigate('checkout');

  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-ac-action]');
    if(!button)return;
    const name=button.dataset.acAction;
    if(name==='close') closeSheet();
    else if(name==='navigate') navigate(button.dataset.route);
    else if(name==='profile') editProfile();
    else if(name==='address-add') editAddress();
    else if(name==='address-edit') editAddress(button.dataset.id);
    else if(name==='address-delete') confirmDeleteAddress(button.dataset.id);
    else if(name==='address-delete-confirm') {
      const addresses=state.addresses.filter(a=>a.id!==button.dataset.id);
      const defaultAddressId=state.defaultAddressId===button.dataset.id?addresses[0]?.id||null:state.defaultAddressId;
      if(persist({...state,addresses,defaultAddressId})){closeSheet();renderCurrent(false);notify('تم حذف العنوان');}
    } else if(name==='address-default') {
      if(state.addresses.some(a=>a.id===button.dataset.id)&&persist({...state,defaultAddressId:button.dataset.id})){renderCurrent(false);notify('تم تحديث عنوانك الافتراضي');}
    } else if(name==='autoplay') {
      if(persist({...state,preferences:{...state.preferences,autoplay:!state.preferences.autoplay}})){button.setAttribute('aria-checked',String(state.preferences.autoplay));notify('تم حفظ التفضيل');}
    } else if(name==='order-detail') orderDetails(Number(button.dataset.index));
    else if(name==='order-add-to-cart') {
      const o=readOrders()?.[Number(button.dataset.index)];
      if(o){for(const [k,q] of Object.entries(validBasket(o.items)))basket[k]=Math.min(99,(basket[k]||0)+q);save();closeSheet();cart();notify('أُضيفت الأطباق إلى السلة');}
    }
  });
  document.addEventListener('submit',event=>{
    if(event.target.id==='ac-profile-form'){event.preventDefault();saveProfile(event.target);}
    if(event.target.id==='ac-address-form'){event.preventDefault();saveAddress(event.target);}
  });
  document.addEventListener('change',event=>{
    if(event.target.name==='kind'&&event.target.form?.id==='ac-address-form') event.target.form.elements.label.value=event.target.value;
    if(event.target.name==='ac-fulfilment') {
      const fulfilment=event.target.value==='delivery'?'delivery':'pickup';
      if(persist({...state,preferences:{...state.preferences,fulfilment}}))notify('تم حفظ طريقة الاستلام');
      else renderPreferences();
    }
  });
  document.addEventListener('keydown',event=>{
    if(modalElement.hidden)return;
    if(event.key==='Escape'){event.preventDefault();closeSheet();return;}
    if(event.key!=='Tab')return;
    const focusable=Array.from(sheetElement.querySelectorAll('button,input,select,textarea,[href],[tabindex="0"]')).filter(el=>!el.disabled&&!el.hidden&&el.getClientRects().length);
    if(!focusable.length)return;
    const first=focusable[0],last=focusable[focusable.length-1];
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  });
  function restoreRoute(){const next=routeFromHash();if(next!==currentRoute){closeSheet();currentRoute=next;renderCurrent(true);}}
  window.addEventListener('popstate',restoreRoute);
  window.addEventListener('hashchange',restoreRoute);
  window.addEventListener('storage',event=>{
    if(event.key===STORAGE_KEY){state=readAccount();if(currentRoute==='categories')syncFavoriteButtons();else if(modalElement.hidden && currentRoute !== 'checkout')renderCurrent(false);}
    if(event.key===ORDERS_KEY&&modalElement.hidden&&['account','orders','account/orders'].includes(currentRoute))renderCurrent(false);
  });

  window.MathaqiAccount = { navigate, favoriteButton, toggleFavorite, autoplay:()=>state.preferences.autoplay&&currentRoute==='home'&&!document.hidden, syncCart };
  currentRoute=routeFromHash();
  renderCurrent(false);
})();
