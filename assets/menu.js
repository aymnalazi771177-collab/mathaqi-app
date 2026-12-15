/* Dedicated Mathaqi food menu. Product indices remain stable for saved baskets. */
(() => {
  'use strict';

  const browse = { category: -1, query: '', sort: 'menu' };
  const icons = {
    menu: '<path d="M4 18h16M5 15a7 7 0 0 1 14 0H5ZM12 5V3M3 21h18"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>'
  };
  const svg = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const normalized = value => String(value).normalize('NFKC').toLocaleLowerCase('ar').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/\s+/g,' ').trim();
  const dishCount = count => count === 1 ? 'طبق واحد' : count === 2 ? 'طبقان' : `${count} ${count >= 3 && count <= 10 ? 'أطباق' : 'طبقًا'}`;

  function matchingIndices() {
    const terms = normalized(browse.query).split(' ').filter(Boolean);
    const indices = items.map((_,index)=>index).filter(index=>{
      const item = items[index];
      if (browse.category !== -1 && item[1] !== browse.category) return false;
      const searchable = normalized(`${item[0]} ${cats[item[1]]}`);
      return terms.every(term=>searchable.includes(term));
    });
    if (browse.sort === 'price-asc') indices.sort((a,b)=>items[a][2]-items[b][2] || a-b);
    if (browse.sort === 'price-desc') indices.sort((a,b)=>items[b][2]-items[a][2] || a-b);
    return indices;
  }

  function categoryButtons() {
    return [{index:-1,label:'الكل'},...cats.map((label,index)=>({index,label}))].map(({index,label})=>{
      const selected = browse.category === index;
      const count = index === -1 ? items.length : items.filter(item=>item[1]===index).length;
      return `<button type="button" class="mn-category${selected?' is-selected':''}" data-menu-category="${index}" aria-pressed="${selected}" aria-controls="mn-results"><span class="mn-category-image">${index===-1?svg('grid'):`<img src="assets/cat${index}.webp" alt="" width="32" height="32">`}</span><span>${esc(label)}</span><small aria-label="${dishCount(count)}">${count}</small></button>`;
    }).join('');
  }

  function dishCard(index) {
    const [name, category, priceValue] = items[index];
    return `<article class="mn-dish" data-dish="${index}" aria-labelledby="mn-dish-${index}">
      <div class="mn-photo"><img src="${photo(index)}" alt="${esc(name)}" width="300" height="194" loading="lazy">${MathaqiAccount.favoriteButton(index)}</div>
      <div class="mn-dish-body"><p class="mn-dish-category">${esc(cats[category])}</p><h3 class="mn-dish-name" id="mn-dish-${index}">${esc(name)}</h3><div class="mn-dish-bottom"><strong class="mn-price"><bdi>${money(priceValue)}</bdi></strong><button type="button" class="mn-add" data-menu-add="${index}" aria-label="إضافة ${esc(name)} إلى السلة">${svg('plus')}<span>إضافة</span></button></div></div>
    </article>`;
  }

  function refreshResults() {
    const container = document.getElementById('mn-results');
    if (!container) return;
    const indices = matchingIndices();
    const query = browse.query.trim();
    document.getElementById('mn-results-title').textContent = query ? 'نتائج البحث' : browse.category === -1 ? 'جميع الأطباق' : cats[browse.category];
    document.getElementById('mn-count').textContent = indices.length ? dishCount(indices.length) : 'لا توجد نتائج';
    document.getElementById('mn-clear').hidden = !browse.query;
    container.innerHTML = indices.length ? `<div class="mn-grid">${indices.map(dishCard).join('')}</div>` : `<div class="mn-empty"><div>${svg('search')}</div><h2>لم نجد طبقًا بهذا الاختيار</h2><p>${query ? `لا توجد نتائج لـ «${esc(query)}»${browse.category!==-1?` في قسم ${esc(cats[browse.category])}`:''}.` : 'لا توجد أطباق في هذا القسم حاليًا.'}<br>جرّب كلمة أخرى أو تصفح قائمة الطعام كاملة.</p><button type="button" class="mn-reset" data-menu-reset>عرض جميع الأطباق</button></div>`;
    document.querySelectorAll('[data-menu-category]').forEach(button=>{
      const selected = Number(button.dataset.menuCategory) === browse.category;
      button.setAttribute('aria-pressed',String(selected));
      button.classList.toggle('is-selected',selected);
    });
  }

  function render() {
    const oldSearch = document.getElementById('mn-search-input');
    const focused = document.activeElement === oldSearch;
    const caret = focused ? oldSearch.selectionStart : null;
    const railPosition = document.querySelector('.mn-categories')?.scrollLeft || 0;
    document.getElementById('app').innerHTML = `<section class="menu-page">
      <div class="mn-top"><div><p class="mn-eyebrow">مذاقي، على ذوقك</p><h1 class="mn-title">قائمة الطعام</h1><p class="mn-subtitle">كل أطباقنا، في مكان واحد</p></div><div class="mn-mark" aria-hidden="true">${svg('menu')}</div></div>
      <div class="mn-tools"><div class="mn-search">${svg('search')}<input type="search" id="mn-search-input" aria-label="البحث في قائمة الطعام" placeholder="ابحث عن طبقك المفضل" autocomplete="off" enterkeyhint="search" maxlength="80" value="${esc(browse.query)}"><button type="button" id="mn-clear" class="mn-clear" aria-label="مسح البحث" ${browse.query?'':'hidden'}>${svg('close')}</button></div><div class="mn-categories" role="group" aria-label="أقسام قائمة الطعام">${categoryButtons()}</div></div>
      <div class="mn-results-head"><div><h2 id="mn-results-title">جميع الأطباق</h2><span class="mn-count" id="mn-count" role="status" aria-live="polite" aria-atomic="true"></span></div><label class="mn-sort"><span>الترتيب</span><select id="mn-sort" aria-label="ترتيب الأطباق"><option value="menu">ترتيب القائمة</option><option value="price-asc">الأقل سعرًا</option><option value="price-desc">الأعلى سعرًا</option></select></label></div>
      <div class="mn-results" id="mn-results"></div>
    </section>`;
    document.getElementById('mn-sort').value = browse.sort;
    document.querySelector('.mn-categories').scrollLeft = railPosition;
    refreshResults();
    if (focused) {
      const input = document.getElementById('mn-search-input');
      input.focus({preventScroll:true});
      if (caret !== null) input.setSelectionRange(caret,caret);
    }
  }

  function reset(refresh = true) {
    browse.category = -1;
    browse.query = '';
    browse.sort = 'menu';
    const input = document.getElementById('mn-search-input');
    const sort = document.getElementById('mn-sort');
    if (input) input.value = '';
    if (sort) sort.value = 'menu';
    if (refresh) refreshResults();
  }

  document.addEventListener('input',event=>{
    if (event.target.id !== 'mn-search-input') return;
    browse.query = event.target.value.slice(0,80);
    refreshResults();
  });
  document.addEventListener('change',event=>{
    if (event.target.id !== 'mn-sort') return;
    browse.sort = ['price-asc','price-desc'].includes(event.target.value) ? event.target.value : 'menu';
    refreshResults();
  });
  document.addEventListener('click',event=>{
    const category = event.target.closest('[data-menu-category]');
    if (category) {
      const index = Number(category.dataset.menuCategory);
      if (!Number.isInteger(index) || index < -1 || index >= cats.length) return;
      browse.category = index;
      refreshResults();
      category.scrollIntoView({block:'nearest',inline:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
      return;
    }
    const add = event.target.closest('[data-menu-add]');
    if (add) {
      const index = Number(add.dataset.menuAdd);
      if (Number.isInteger(index) && items[index]) options(index);
      return;
    }
    if (event.target.closest('#mn-clear')) {
      browse.query = '';
      const input = document.getElementById('mn-search-input');
      input.value = '';
      refreshResults();
      input.focus({preventScroll:true});
    }
    if (event.target.closest('[data-menu-reset]')) {
      reset();
      document.querySelector('[data-menu-category="-1"]')?.scrollIntoView({block:'nearest',inline:'center'});
      document.getElementById('mn-search-input').focus({preventScroll:true});
    }
  });

  function openCategory(index = -1) {
    if (!Number.isInteger(index) || index < -1 || index >= cats.length) return;
    reset(false);
    browse.category = index;
    MathaqiAccount.navigate('categories');
  }

  window.MathaqiMenu = {render, refreshResults, reset, openCategory};
})();
