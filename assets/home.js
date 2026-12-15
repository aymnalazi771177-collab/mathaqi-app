/* Mathaqi home: reference-matched composition with live navigation and cart controls. */
(() => {
  'use strict';

  const paths = {
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4M12 2V1"/>',
    search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 6 6"/>',
    left: '<path d="m15 4-8 8 8 8"/>',
    cloche: '<path d="M3 18h18M5 15a7 7 0 0 1 14 0H5ZM2 21h20"/><circle cx="12" cy="5" r="2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    star: '<path d="m12 2 3.1 6.3 7 .9-5.1 5 1.2 7L12 18l-6.2 3.2 1.2-7-5.1-5 7-.9Z"/>'
  };
  const svg = (name, className = '') => `<svg class="${className}" viewBox="0 0 24 24" fill="${name==='star'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
  const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const promotions = [
    {title:'أطباقنا الشهية', subtitle:'بمذاق حضرمي أصيل', image:'assets/hero.webp', index:0},
    {title:'مندي دجاج', subtitle:'من أطباق مذاقي المميزة', image:'assets/food1.webp', index:1},
    {title:'مشاوي مشكلة', subtitle:'تشكيلة من أشهى المشويات', image:'assets/food2.webp', index:2}
  ];
  let activeSlide = 0;
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function updateSlides(index) {
    activeSlide = Math.max(0,Math.min(promotions.length-1,index));
    document.querySelectorAll('.hm-dots button').forEach((button,i)=>button.setAttribute('aria-pressed',String(i===activeSlide)));
    document.querySelectorAll('.hm-slide').forEach((article,i)=>{
      article.setAttribute('aria-hidden',String(i!==activeSlide));
      article.inert = i!==activeSlide;
    });
  }

  function go(index) {
    const track = document.querySelector('.hm-slider');
    if (!track) return;
    const next = (index + promotions.length) % promotions.length;
    track.scrollTo({left:next*track.clientWidth,behavior:reducedMotion()?'instant':'smooth'});
  }

  function viewAll() {
    return `<button type="button" class="hm-view-all" data-home-menu="-1">عرض الكل ${svg('left')}</button>`;
  }

  function foodCard(index) {
    const [name,,priceValue] = items[index];
    return `<article class="hm-card"><img class="hm-food-image" src="${photo(index)}" alt="${esc(name)}" width="252" height="156"><h3 class="hm-food-name">${esc(name)}</h3><strong class="hm-food-price"><bdi>${money(priceValue)}</bdi></strong><button type="button" class="hm-add" data-home-add="${index}" aria-label="إضافة ${esc(name)} إلى السلة">${svg('plus')}<span>إضافة</span></button></article>`;
  }

  function render() {
    activeSlide = 0;
    document.getElementById('app').innerHTML = `<section class="home-page">
      <section class="hm-masthead" aria-label="مطعم مذاقي السياحي">
        <svg class="hm-ribbons" viewBox="0 0 941 375" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="hm-ribbon-gold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f5cc52"/><stop offset=".55" stop-color="#e9b620"/><stop offset="1" stop-color="#e6af00"/></linearGradient><linearGradient id="hm-ribbon-pale" x1="0" x2="1"><stop stop-color="#efc94f" stop-opacity=".7"/><stop offset="1" stop-color="#fff1ba" stop-opacity=".4"/></linearGradient></defs><path d="M0 201C47 282 120 303 227 375 152 316 59 327 0 298Z" fill="url(#hm-ribbon-pale)"/><path d="M0 222C54 292 127 297 220 366 140 320 57 320 0 302Z" fill="url(#hm-ribbon-gold)" opacity=".34"/><path d="M941 200C881 271 821 298 714 375 788 315 849 270 941 274Z" fill="url(#hm-ribbon-pale)"/><path d="M941 278C860 270 795 307 714 375 798 306 872 280 941 301Z" fill="url(#hm-ribbon-gold)"/></svg>
        <div class="hm-brand" role="img" aria-label="مطعم مذاقي السياحي — Mathaqi Tourist Restaurant"><span class="hm-brand-icon"><img src="assets/logo.png" alt="" width="787" height="787"></span><span class="hm-brand-wordmark"><img src="assets/logo.png" alt="" width="787" height="787"></span></div>
        <button type="button" class="hm-icon-button hm-notifications" data-home-notifications aria-label="الإشعارات">${svg('bell')}<span class="hm-notification-dot" aria-hidden="true"></span></button>
        <button type="button" class="hm-icon-button hm-search" data-home-search aria-label="البحث عن طبق">${svg('search')}</button>
      </section>
      <section class="hm-promo" aria-label="عروض مذاقي"><div class="hm-slider" id="slider" tabindex="0" aria-label="تصفح عروض مذاقي" aria-roledescription="عارض شرائح">${promotions.map((promo,i)=>`<article class="hm-slide" data-index="${i}" role="group" aria-roledescription="شريحة" aria-label="${i+1} من ${promotions.length}: ${esc(promo.title)}" aria-hidden="${i!==0}" ${i?'inert':''}><img class="hm-hero-image" src="${promo.image}" alt="" width="531" height="282"><div class="hm-hero-copy"><h2>${esc(promo.title)}</h2><p>${esc(promo.subtitle)}</p><button type="button" class="hm-order-button" data-home-add="${promo.index}">اطلب الآن</button></div></article>`).join('')}</div><button type="button" class="hm-next" data-home-next aria-label="العرض التالي">${svg('left')}</button></section>
      <div class="hm-dots" id="dots" aria-label="اختيار العرض">${promotions.map((promo,i)=>`<button type="button" data-home-slide="${i}" aria-label="عرض ${i+1}: ${esc(promo.title)}" aria-pressed="${i===0}"></button>`).join('')}</div>
      <section class="hm-section hm-categories-section"><div class="hm-section-heading"><h2>أقسام الطعام</h2>${viewAll()}</div><div class="hm-category-grid">${cats.map((name,i)=>`<button type="button" class="hm-category${i===0?' is-featured':''}" data-home-menu="${i}" aria-label="عرض قسم ${esc(name)}">${i===0?svg('cloche','hm-category-symbol'):`<img class="hm-category-image" src="assets/cat${i}.webp" alt="" width="113" height="81">`}<span>${esc(name)}</span></button>`).join('')}</div></section>
      <section class="hm-section hm-featured-section"><div class="hm-section-heading"><h2>${svg('star','hm-star')}الوجبات المميزة</h2>${viewAll()}</div><div class="hm-featured-grid">${[0,1,2].map(foodCard).join('')}</div></section>
    </section>`;
    const track = document.querySelector('.hm-slider');
    track.addEventListener('scroll',()=>updateSlides(Math.round(track.scrollLeft/track.clientWidth)),{passive:true});
    track.addEventListener('keydown',event=>{
      if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
        event.preventDefault();go(activeSlide+(event.key==='ArrowLeft'?1:-1));
      }
    });
    updateSlides(0);
  }

  document.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button || !button.closest('.home-page'))return;
    if(button.hasAttribute('data-home-menu')){MathaqiMenu.openCategory(Number(button.dataset.homeMenu));return;}
    if(button.hasAttribute('data-home-search')){
      MathaqiMenu.openCategory(-1);
      document.getElementById('mn-search-input')?.focus({preventScroll:true});
      return;
    }
    if(button.hasAttribute('data-home-notifications')){
      show('<h2>الإشعارات</h2><p>لا توجد إشعارات جديدة حاليًا.</p><button type="button" class="gold wide" onclick="closeSheet()">إغلاق</button>');
      return;
    }
    if(button.hasAttribute('data-home-add')){
      const index=Number(button.dataset.homeAdd);
      if(Number.isInteger(index)&&items[index])options(index);
      return;
    }
    if(button.hasAttribute('data-home-next')){go(activeSlide+1);return;}
    if(button.hasAttribute('data-home-slide'))go(Number(button.dataset.homeSlide));
  });

  // One timer for the app lifecycle; inactive pages never advance a carousel.
  setInterval(()=>{
    if(!document.querySelector('.hm-slider')||!window.MathaqiAccount||!MathaqiAccount.autoplay()||!document.getElementById('modal').hidden)return;
    if(document.activeElement?.closest('.hm-promo, .hm-dots'))return;
    go(activeSlide+1);
  },4500);

  window.MathaqiHome={render,go};
})();
