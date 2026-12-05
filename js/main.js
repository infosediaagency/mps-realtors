(() => {
  const data = JSON.parse(document.getElementById('site-data').textContent);
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icons = () => window.lucide && lucide.createIcons();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Images ----------
     "github"    = your exact GitHub files (?raw=true returns the image itself)
     "optimized" = smaller WebP copies of the same photos in assets/img        */
  const widths = { hero:[800,1400,2200], about:[600,1000,1600], logo:[600], property:[480,800,1200], profile:[160] };
  const sizes = { hero:'100vw', about:'(max-width:640px) 100vw, 42vw', property:'(max-width:640px) 88vw, 400px' };
  function setImage(img, key) {
    const raw = data.images[key] + '?raw=true';
    const kind = key.split('-')[0];
    img.onerror = () => { img.onerror = null; img.removeAttribute('srcset'); img.src = raw; };
    if (data.imageSource === 'optimized') {
      const w = widths[kind];
      if (sizes[kind]) img.sizes = sizes[kind];
      img.srcset = w.map(n => `assets/img/${key}-${n}.webp ${n}w`).join(', ');
      if (!sizes[kind]) img.removeAttribute('srcset');
      img.src = `assets/img/${key}-${w[Math.min(1, w.length - 1)]}.webp`;
    } else img.src = raw;
  }
  const hydrate = root => $$('img[data-img]', root).forEach(i => setImage(i, i.dataset.img));

  /* ---------- Money ---------- */
  const money = p => {
    const n = p.price;
    const s = n >= 1e7 ? `₹${+(n / 1e7).toFixed(2)} Cr` : `₹${n.toLocaleString('en-IN')}`;
    return p.status === 'Rent' ? `${s}/month` : s;
  };

  /* ---------- Property cards ---------- */
  const cards = $('#cards'), status = $('#resultStatus'), form = $('#searchForm');
  const card = (p, i) => `<article class="card">
    <div class="card-photo"><img data-img="${esc(p.image)}" alt="${esc(p.title)} in ${esc(p.location)}" loading="lazy" width="1200" height="896"><span class="badge">For ${esc(p.status)}</span></div>
    <div class="card-body"><h3>${esc(p.title)}</h3>
      <p class="where"><i data-lucide="map-pin"></i>${esc(p.location)}${p.sample ? ' · Sample listing' : ''}</p>
      <p class="specs"><span><i data-lucide="bed-double"></i>${p.beds} Beds</span><span><i data-lucide="bath"></i>${p.baths} Baths</span><span><i data-lucide="ruler"></i>${esc(p.area)}</span></p>
      <div class="buy"><span class="price">${money(p)}</span><button class="btn btn-sm" data-property="${i}">View Property</button></div>
    </div></article>`;

  function show(list, message = '') {
    cards.innerHTML = list.map(p => card(p, data.properties.indexOf(p))).join('');
    cards.hidden = !list.length;
    status.innerHTML = message ? `${esc(message)}<button type="button" id="reset">Show all</button>` : '';
    hydrate(cards); icons(); cards.scrollLeft = 0; requestAnimationFrame(arrows);
  }
  const count = n => n ? `${n} ${n === 1 ? 'property matches' : 'properties match'}.` : 'No properties match this search yet.';

  [['#fLocation', 'location'], ['#fType', 'type']].forEach(([id, key]) => {
    const extra = key === 'type' ? ['Villa', 'Apartment', 'House', 'Commercial'] : [];
    new Set([...extra, ...data.properties.map(p => p[key])]).forEach(v => $(id).add(new Option(v, v)));
  });
  data.priceRanges.forEach((r, i) => $('#fPrice').add(new Option(r.label, i)));

  form.addEventListener('submit', e => {
    e.preventDefault();
    const loc = $('#fLocation').value, type = $('#fType').value, range = data.priceRanges[$('#fPrice').value];
    const list = data.properties.filter(p => (!loc || p.location === loc) && (!type || p.type === type) &&
      (!range || (p.status === range.status && p.price >= range.min && p.price <= range.max)));
    show(list, count(list.length));
    $('#properties').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  });

  /* ---------- Carousel ---------- */
  const prev = $('#prev'), next = $('#next');
  function arrows() {
    prev.disabled = cards.scrollLeft < 5;
    next.disabled = cards.scrollLeft + cards.clientWidth > cards.scrollWidth - 5;
  }
  const step = dir => cards.scrollBy({ left: dir * ((cards.firstElementChild?.offsetWidth || 300) + 20) });
  prev.onclick = () => step(-1); next.onclick = () => step(1);
  cards.addEventListener('scroll', arrows, { passive: true });
  addEventListener('resize', arrows);

  /* ---------- Reviews and posts ---------- */
  $('#reviews').innerHTML = data.reviews.map(r => `<figure class="review"><i data-lucide="quote"></i>
    <blockquote>${esc(r.text)}</blockquote>
    <figcaption><img data-img="${esc(r.image)}" alt="" width="48" height="48" loading="lazy">
      <div><strong>${esc(r.name)}</strong><br>${esc(r.location)}<br><span class="stars" role="img" aria-label="${r.rating} out of 5 stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>${r.sample ? ' <span class="tag">Sample</span>' : ''}</div>
    </figcaption></figure>`).join('');
  $('#posts').innerHTML = data.posts.map((p, i) => `<button class="post" data-post="${i}"><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p><span>Read note <i data-lucide="arrow-right"></i></span></button>`).join('');
  $('#listingNote').hidden = !data.properties.some(p => p.sample);
  $('#reviewNote').textContent = data.reviews.some(r => r.sample) ? 'Sample reviews, to be replaced with genuine client feedback.' : 'In our clients’ own words.';

  /* ---------- Contact and social ---------- */
  const c = data.contact;
  $('#cPhone').textContent = c.phone || '[Add phone number]';
  $('#cEmail').textContent = c.email || '[Add email address]';
  $('#cAddress').textContent = c.address || '[Add office address]';
  $('#social').innerHTML = Object.entries(data.social).map(([name, url]) => url
    ? `<a href="${esc(url)}" target="_blank" rel="noopener" aria-label="${name}"><i data-lucide="${name}"></i></a>`
    : `<button type="button" data-social="${name}" aria-label="${name}"><i data-lucide="${name}"></i></button>`).join('');
  $('#year').textContent = new Date().getFullYear();

  /* ---------- Modal ---------- */
  const modal = $('#modal'), body = $('#modalBody');
  function open(html) {
    body.innerHTML = html; hydrate(body); icons();
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
  }
  $('#closeModal').onclick = () => modal.close();
  modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });
  modal.addEventListener('close', () => { body.innerHTML = ''; });

  const enquiry = subject => `<form class="enquiry" data-subject="${esc(subject)}">
    <label class="sr" for="eName">Name</label><input id="eName" name="name" placeholder="Your name" required autocomplete="name">
    <label class="sr" for="eContact">Phone or email</label><input id="eContact" name="contact" placeholder="Phone or email" required>
    <label class="sr" for="eMsg">Message</label><textarea id="eMsg" name="message" rows="3" placeholder="Your message" required></textarea>
    <button class="btn" type="submit">Send enquiry</button><p class="form-msg" role="status"></p></form>`;

  const pages = {
    about: () => `<h2>About MP's Realtors</h2><p>MP's Realtors is a real estate consultancy. Tell us what you are looking for and we will help you work through the options.</p>${enquiry('General enquiry')}`,
    enquiry: () => `<h2>Share Your Experience</h2>${enquiry('Client feedback')}`,
    privacy: () => `<h2>Privacy Policy</h2><p>[Add your privacy policy here. Say what details you collect through the enquiry and newsletter forms, why, how long you keep them and how people can ask for deletion.]</p>`,
    terms: () => `<h2>Terms and Conditions</h2><p>[Add your terms and conditions here, including how listing details and prices should be relied on.]</p>`
  };

  let slide = 0;
  const tour = ['hero', 'property-1', 'about', 'property-2', 'property-3'];
  const tourView = () => `<h2>Property Tour</h2><img class="shot" data-img="${tour[slide]}" alt="Tour photo ${slide + 1}">
    <div class="tour-nav"><button class="btn btn-sm" data-slide="-1">Previous</button><span>${slide + 1} of ${tour.length}</span><button class="btn btn-sm" data-slide="1">Next</button></div>`;
  $('#tourBtn').onclick = () => {
    if (data.tourVideo) return window.open(data.tourVideo, '_blank', 'noopener');
    slide = 0; open(tourView());
  };

  document.addEventListener('click', e => {
    const t = e.target.closest('button, a');
    if (!t) return;
    const d = t.dataset;
    if (d.property !== undefined) {
      const p = data.properties[d.property];
      open(`<img class="shot" data-img="${esc(p.image)}" alt="${esc(p.title)}"><h2>${esc(p.title)}</h2>
        <p class="where">${esc(p.location)} · For ${esc(p.status)}${p.sample ? ' · Sample listing' : ''}</p>
        <p>${esc(p.about)}</p><p class="specs"><span>${p.beds} Beds</span><span>${p.baths} Baths</span><span>${esc(p.area)}</span></p>
        <p class="price">${money(p)}</p>${enquiry(p.title)}`);
    }
    if (d.modal) open(pages[d.modal]());
    if (d.post !== undefined) { const p = data.posts[d.post]; open(`<h2>${esc(p.title)}</h2><p>${esc(p.body)}</p>`); }
    if (d.slide) { slide = (slide + +d.slide + tour.length) % tour.length; open(tourView()); $(`[data-slide="${d.slide}"]`, body).focus(); }
    if (d.social) $('#newsMsg').textContent = `Our ${d.social} page link has not been added yet.`;
    if (d.group) {
      const list = data.properties.filter(p => p.group === d.group || p.type === d.group);
      $('#fLocation').value = ''; $('#fPrice').value = ''; $('#fType').value = '';
      show(list, `${t.textContent}: ${count(list.length)}`);
    }
    if (t.id === 'reset') { form.reset(); show(data.properties); }
  });

  /* ---------- Forms ----------
     Add a form service URL in "endpoints" to receive submissions. */
  async function send(url, formEl, msg, done) {
    if (!url) { msg.textContent = 'Not sent: online submissions are not set up yet.'; return; }
    const button = $('button', formEl); button.disabled = true; msg.textContent = 'Sending…';
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(formEl)), subject: formEl.dataset.subject || 'Newsletter' }) });
      if (!res.ok) throw new Error(res.status);
      formEl.reset(); msg.textContent = done;
    } catch { msg.textContent = 'Could not send. Please try again.'; }
    button.disabled = false;
  }
  document.addEventListener('submit', e => {
    const f = e.target;
    if (f.id === 'newsForm') { e.preventDefault(); send(data.endpoints.newsletter, f, $('#newsMsg'), 'Thank you for subscribing.'); }
    if (f.classList.contains('enquiry')) { e.preventDefault(); send(data.endpoints.enquiry, f, $('.form-msg', f), 'Thank you. Your enquiry has been sent.'); }
  });

  /* ---------- Header, menu, active link, reveal ---------- */
  const header = $('#header'), menu = $('#menu'), menuBtn = $('#menuBtn');
  const setMenu = v => { menu.classList.toggle('open', v); menuBtn.setAttribute('aria-expanded', v); };
  menuBtn.onclick = () => setMenu(!menu.classList.contains('open'));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  const links = $$('.menu > a:not(.btn)');
  const spy = () => {
    header.classList.toggle('small', scrollY > 60);
    let id = 'home';
    ['about', 'properties', 'testimonials', 'blog'].forEach(s => { if ($('#' + s).getBoundingClientRect().top < innerHeight * .4) id = s; });
    links.forEach(a => a.classList.toggle('active', a.hash === '#' + id));
  };
  addEventListener('scroll', spy, { passive: true });

  if ('IntersectionObserver' in window) {
    document.documentElement.classList.add('js');
    const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { threshold: .05 });
    $$('.reveal').forEach(el => io.observe(el));
  }

  hydrate(document); show(data.properties); spy(); icons();
})();
