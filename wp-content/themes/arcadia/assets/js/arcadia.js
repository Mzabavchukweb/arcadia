/* Menu na telefonie i wyszukiwarka w nagłówku. */
(function () {
	var naglowek = document.querySelector('.naglowek');
	if (!naglowek) return;
	var menuPrzycisk = naglowek.querySelector('.naglowek__menu-przycisk');
	var szukajPrzycisk = naglowek.querySelector('.naglowek__szukaj-przycisk');
	var szukaj = document.getElementById('szukaj');

	function ustawMenu(otwarte) {
		if (otwarte) document.documentElement.style.setProperty('--menu-gora', Math.round(naglowek.getBoundingClientRect().bottom) + 'px');
		naglowek.classList.toggle('naglowek--otwarte', otwarte);
		menuPrzycisk.setAttribute('aria-expanded', otwarte ? 'true' : 'false');
		menuPrzycisk.textContent = otwarte ? 'Zamknij' : 'Menu';
		document.documentElement.style.overflow = otwarte ? 'hidden' : '';
	}
	if (menuPrzycisk) menuPrzycisk.addEventListener('click', function () {
		ustawMenu(!naglowek.classList.contains('naglowek--otwarte'));
	});

	/* Wyszukiwarka wysuwa się płynnie: hidden zdejmujemy przed animacją, zakładamy po jej końcu. */
	var szukajZegar;
	function ustawSzukaj(otwarte) {
		if (!szukaj) return;
		clearTimeout(szukajZegar);
		szukajPrzycisk.setAttribute('aria-expanded', otwarte ? 'true' : 'false');
		if (otwarte) {
			ustawMenu(false);
			szukaj.hidden = false;
			szukaj.offsetHeight;
			szukaj.classList.add('jest-otwarte');
			szukaj.querySelector('input[type="search"]').focus({ preventScroll: true });
			szukajZegar = setTimeout(function () { szukaj.classList.add('jest-gotowe'); }, 360);
		} else {
			szukaj.classList.remove('jest-gotowe', 'jest-otwarte');
			szukajZegar = setTimeout(function () { szukaj.hidden = true; }, 360);
		}
	}
	if (szukajPrzycisk && szukaj) szukajPrzycisk.addEventListener('click', function () {
		ustawSzukaj(!szukaj.classList.contains('jest-otwarte'));
	});

	document.addEventListener('keydown', function (e) {
		if (e.key !== 'Escape') return;
		if (naglowek.classList.contains('naglowek--otwarte')) { ustawMenu(false); menuPrzycisk.focus(); }
		if (szukaj && szukaj.classList.contains('jest-otwarte')) { ustawSzukaj(false); szukajPrzycisk.focus(); }
	});
})();

/* Pokaz banerów: przenikanie co 6 s, kropki, pauza po najechaniu i gdy karta jest w tle; bez ruchu przy prefers-reduced-motion. */
(function () {
	var pokaz = document.querySelector('.pokaz');
	if (!pokaz) return;
	var slajdy = pokaz.querySelectorAll('.pokaz__slajd');
	var kropki = pokaz.querySelectorAll('.pokaz__kropka');
	if (slajdy.length < 2) return;
	var teraz = 0, zegar = null;
	var bezRuchu = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	function pokazSlajd(n) {
		teraz = (n + slajdy.length) % slajdy.length;
		slajdy.forEach(function (s, i) { s.classList.toggle('jest-aktywny', i === teraz); });
		kropki.forEach(function (k, i) { k.classList.toggle('jest-aktywna', i === teraz); k.setAttribute('aria-current', i === teraz ? 'true' : 'false'); });
	}
	function start() { if (!bezRuchu && !zegar) zegar = setInterval(function () { pokazSlajd(teraz + 1); }, 6000); }
	function stop() { clearInterval(zegar); zegar = null; }
	kropki.forEach(function (k, i) { k.addEventListener('click', function () { stop(); pokazSlajd(i); start(); }); });
	pokaz.addEventListener('mouseenter', stop);
	pokaz.addEventListener('mouseleave', start);
	pokaz.addEventListener('focusin', stop);
	document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
	start();
})();

/* Dobierz zapach: zmiana nut albo budżetu podmienia wyniki bez przeładowania strony. */
(function () {
	var form = document.querySelector('[data-dobor]');
	var wyniki = document.querySelector('[data-dobor-wyniki]');
	if (!form || !wyniki || !window.fetch) return;
	var api = (document.querySelector('link[rel="https://api.w.org/"]') || {}).href || '/wp-json/';
	var licznik = 0;
	form.addEventListener('change', function () {
		var dane = new FormData(form);
		var nr = ++licznik;
		wyniki.classList.add('jest-ladowanie');
		fetch(api + 'arcadia/v1/dobor?rodzina=' + encodeURIComponent(dane.get('rodzina') || '') + '&budzet=' + encodeURIComponent(dane.get('budzet') || ''))
			.then(function (r) { return r.json(); })
			.then(function (j) { if (nr === licznik) wyniki.innerHTML = j.html || ''; })
			.catch(function () { form.submit(); })
			.finally(function () { if (nr === licznik) wyniki.classList.remove('jest-ladowanie'); });
	});
})();

/* Koszyk: pasek do darmowej dostawy, liczony z sumy produktów w koszyku (magazyn danych bloków WooCommerce). */
(function () {
	var el = document.querySelector('.do-darmowej');
	if (!el || !window.wp || !wp.data || !wp.data.select) return;
	var prog = parseFloat(el.dataset.prog), nazwa = el.dataset.nazwa || 'dostawy';
	var tekst = el.querySelector('.do-darmowej__tekst'), pasek = el.querySelector('.do-darmowej__pasek span');
	var zl = function (v) { return v.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' zł'; };
	var ostatnio = null;
	function odswiez() {
		var store = wp.data.select('wc/store/cart');
		if (!store || !store.getCartTotals) return;
		var t = store.getCartTotals();
		if (!t || t.total_items === undefined) return;
		var dzielnik = Math.pow(10, t.currency_minor_unit || 2);
		var suma = (parseInt(t.total_items, 10) + parseInt(t.total_items_tax, 10) - parseInt(t.total_discount || 0, 10) - parseInt(t.total_discount_tax || 0, 10)) / dzielnik;
		if (suma === ostatnio) return;
		ostatnio = suma;
		var brak = prog - suma;
		tekst.textContent = brak > 0 ? 'Do darmowej dostawy (' + nazwa + ') brakuje ' + zl(brak) + '.' : 'Masz darmową dostawę (' + nazwa + ').';
		pasek.style.width = Math.min(100, Math.max(0, suma / prog * 100)) + '%';
		el.classList.toggle('jest-gotowe', brak <= 0);
	}
	wp.data.subscribe(odswiez);
	odswiez();
})();

/* Warianty (np. pojemność): przyciski zamiast listy rozwijanej; lista zostaje ukryta i to ona steruje WooCommerce. */
(function () {
	document.querySelectorAll('.variations_form .variations select').forEach(function (sel) {
		var grupa = document.createElement('div');
		grupa.className = 'warianty';
		grupa.setAttribute('role', 'radiogroup');
		[].slice.call(sel.options).forEach(function (o) {
			if (!o.value) return;
			var b = document.createElement('button');
			b.type = 'button'; b.className = 'warianty__opcja'; b.textContent = o.textContent; b.dataset.wartosc = o.value;
			b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', o.selected ? 'true' : 'false');
			b.addEventListener('click', function () {
				sel.value = sel.value === o.value ? '' : o.value;
				sel.dispatchEvent(new Event('change', { bubbles: true }));
				if (window.jQuery) window.jQuery(sel).trigger('change');
			});
			grupa.appendChild(b);
		});
		sel.classList.add('ukryte');
		sel.parentNode.insertBefore(grupa, sel);
		var odswiez = function () { grupa.querySelectorAll('button').forEach(function (b) { var opt = [].slice.call(sel.options).find(function (o) { return o.value === b.dataset.wartosc; }); b.setAttribute('aria-checked', sel.value === b.dataset.wartosc ? 'true' : 'false'); b.disabled = !opt || opt.disabled; }); };
		sel.addEventListener('change', odswiez);
		if (window.jQuery) window.jQuery(sel.form).on('woocommerce_update_variation_values', odswiez);
		odswiez();
	});
})();

/* Rozwijane listy w menu (marki, zapachy, prezenty): klik albo klawiatura; na komputerze także najechanie (CSS). */
(function () {
	var przyciski = document.querySelectorAll('.ma-podmenu__przycisk');
	function zamknijWszystkie(oprocz) { przyciski.forEach(function (b) { if (b !== oprocz) { b.setAttribute('aria-expanded', 'false'); b.parentNode.classList.remove('jest-otwarte'); } }); }
	przyciski.forEach(function (b) {
		b.addEventListener('click', function (e) {
			e.stopPropagation();
			var otwarte = b.getAttribute('aria-expanded') === 'true';
			zamknijWszystkie(b);
			b.setAttribute('aria-expanded', otwarte ? 'false' : 'true');
			b.parentNode.classList.toggle('jest-otwarte', !otwarte);
		});
	});
	document.addEventListener('click', function (e) { if (!e.target.closest('.ma-podmenu')) zamknijWszystkie(); });
	document.addEventListener('keydown', function (e) { if (e.key === 'Escape') zamknijWszystkie(); });
})();

/* Megamenu marek: najechanie albo fokus na marce pokazuje w kaflach jej najczęściej kupowane perfumy
 * (szablony z functions.php, arcadia_mega_marki). Po zamknięciu menu wracają kafle kampanii. */
(function () {
	document.querySelectorAll('.podmenu--mega').forEach(function (panel) {
		var kafle = panel.querySelector('.mega__kafle');
		if (!kafle || !panel.querySelector('template[data-mega-marka]')) return;
		var domyslne = document.createDocumentFragment(), wskazany = null, zegar = null;
		[].forEach.call(kafle.children, function (k) { domyslne.appendChild(k.cloneNode(true)); });
		function pokaz(link) {
			if (link === wskazany) return;
			var szablon = link && panel.querySelector('template[data-mega-marka="' + link.dataset.marka + '"]');
			if (wskazany) wskazany.classList.remove('jest-wskazana');
			wskazany = link;
			if (link) link.classList.add('jest-wskazana');
			kafle.replaceChildren(szablon ? szablon.content.cloneNode(true) : domyslne.cloneNode(true));
		}
		panel.querySelectorAll('a[data-marka]').forEach(function (a) {
			a.addEventListener('mouseenter', function () { clearTimeout(zegar); zegar = setTimeout(function () { pokaz(a); }, 70); });
			a.addEventListener('mouseleave', function () { clearTimeout(zegar); });
			a.addEventListener('focus', function () { pokaz(a); });
		});
		new MutationObserver(function () { if (!panel.parentNode.classList.contains('jest-otwarte')) { clearTimeout(zegar); pokaz(null); } })
			.observe(panel.parentNode, { attributes: true, attributeFilter: ['class'] });
	});
})();

/* Wyszukiwarka z podpowiedziami: produkty, marki i nuty po wpisaniu 2 liter; strzałki i Enter działają z klawiatury. */
(function () {
	var form = document.querySelector('[data-szukajka]');
	if (!form || !window.fetch) return;
	var pole = form.querySelector('input[type="search"]'), lista = form.querySelector('.szukajka__podpowiedzi');
	var api = (document.querySelector('link[rel="https://api.w.org/"]') || {}).href || '/wp-json/';
	var zegar = null, nr = 0, aktywny = -1;
	var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
	function pokaz(d, q) {
		var h = '';
		if (d.marki.length || d.nuty.length) {
			h += '<div class="szukajka__grupa"><p class="szukajka__etykieta">Marki i nuty</p>';
			d.marki.concat(d.nuty).forEach(function (m) { h += '<a class="szukajka__wynik szukajka__wynik--tekst" role="option" href="' + esc(m.link) + '">' + esc(m.nazwa) + '</a>'; });
			h += '</div>';
		}
		if (d.produkty.length) {
			h += '<div class="szukajka__grupa"><p class="szukajka__etykieta">Produkty</p>';
			d.produkty.forEach(function (p) { h += '<a class="szukajka__wynik" role="option" href="' + esc(p.link) + '">' + (p.zdjecie ? '<img src="' + esc(p.zdjecie) + '" alt="" width="48" height="48" loading="lazy">' : '<span class="szukajka__brak-zdjecia"></span>') + '<span class="szukajka__opis"><span class="szukajka__marka">' + esc(p.marka) + '</span><span class="szukajka__nazwa">' + esc(p.nazwa) + '</span></span><span class="szukajka__cena">' + esc(p.cena) + '</span></a>'; });
			h += '</div>';
		}
		h += h ? '<a class="szukajka__wszystkie" href="' + esc(form.action + '?s=' + encodeURIComponent(q) + '&post_type=product') + '">Wszystkie wyniki dla „' + esc(q) + '”</a>' : '<p class="szukajka__pusto">Nie znaleźliśmy „' + esc(q) + '”. Sprawdź pisownię albo wpisz markę.</p>';
		lista.innerHTML = h; lista.hidden = false; aktywny = -1; pole.setAttribute('aria-expanded', 'true');
	}
	function schowaj() { lista.hidden = true; pole.setAttribute('aria-expanded', 'false'); }
	pole.addEventListener('input', function () {
		clearTimeout(zegar);
		var q = pole.value.trim();
		if (q.length < 2) { schowaj(); return; }
		zegar = setTimeout(function () {
			var moj = ++nr;
			fetch(api + 'arcadia/v1/szukaj?q=' + encodeURIComponent(q)).then(function (r) { return r.json(); }).then(function (d) { if (moj === nr) pokaz(d, q); }).catch(function () {});
		}, 180);
	});
	pole.addEventListener('keydown', function (e) {
		var opcje = lista.hidden ? [] : [].slice.call(lista.querySelectorAll('a'));
		if (!opcje.length) return;
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			aktywny = (aktywny + (e.key === 'ArrowDown' ? 1 : -1) + opcje.length) % opcje.length;
			opcje.forEach(function (o, i) { o.classList.toggle('jest-aktywny', i === aktywny); });
			opcje[aktywny].scrollIntoView({ block: 'nearest' });
		} else if (e.key === 'Enter' && aktywny >= 0) { e.preventDefault(); window.location = opcje[aktywny].href; }
		else if (e.key === 'Escape') schowaj();
	});
	document.addEventListener('click', function (e) { if (!form.contains(e.target)) schowaj(); });
})();

/* Filtry na listach: zmiana wartości od razu odświeża listę. */
(function () {
	var f = document.querySelector('[data-filtry]');
	if (!f) return;
	f.addEventListener('change', function () { f.submit(); });
})();

/* Kampanie marek: strzałki przewijają pas o jedną kampanię; wyłączone na początku i końcu. */
(function () {
	var tor = document.querySelector('[data-kampanie-tor]');
	if (!tor) return;
	var strzalki = document.querySelectorAll('[data-kampanie]');
	function krok() { var p = tor.querySelector('.kampanie__pozycja'); return p ? p.getBoundingClientRect().width + parseFloat(getComputedStyle(tor).columnGap || 0) : tor.clientWidth; }
	function stan() {
		var max = tor.scrollWidth - tor.clientWidth - 2;
		strzalki.forEach(function (s) { s.disabled = s.getAttribute('data-kampanie') === '-1' ? tor.scrollLeft <= 2 : tor.scrollLeft >= max; });
	}
	strzalki.forEach(function (s) { s.addEventListener('click', function () { tor.scrollBy({ left: krok() * parseInt(s.getAttribute('data-kampanie'), 10) }); }); });
	tor.addEventListener('scroll', function () { window.requestAnimationFrame(stan); }, { passive: true });
	window.addEventListener('resize', stan);
	stan();
})();

/* Pierwszy ekran: kampanie przenikają co 6 s; strzałki, podpis i licznik; pauza po najechaniu, przy fokusie i w tle; bez ruchu przy prefers-reduced-motion. */
(function () {
	var el = document.querySelector('[data-pierwszy]');
	if (!el) return;
	var slajdy = el.querySelectorAll('.pierwszy__slajd');
	var podpis = el.querySelector('[data-pierwszy-podpis]');
	var nr = el.querySelector('[data-pierwszy-nr]');
	if (slajdy.length < 2) return;
	var teraz = 0, zegar = null, bezRuchu = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	function pokaz(n) {
		teraz = (n + slajdy.length) % slajdy.length;
		slajdy.forEach(function (s, i) {
			var a = i === teraz;
			s.classList.toggle('jest-aktywny', a);
			s.setAttribute('aria-hidden', a ? 'false' : 'true');
			s.tabIndex = a ? 0 : -1;
			if (a) { var img = s.querySelector('img'); if (img) img.loading = 'eager'; }
		});
		var s = slajdy[teraz];
		if (podpis) { podpis.textContent = s.getAttribute('data-podpis'); podpis.href = s.href; }
		if (nr) nr.textContent = (teraz < 9 ? '0' : '') + (teraz + 1);
	}
	function start() { if (!bezRuchu && !zegar) zegar = setInterval(function () { pokaz(teraz + 1); }, 6000); }
	function stop() { clearInterval(zegar); zegar = null; }
	el.querySelectorAll('[data-pierwszy-krok]').forEach(function (b) { b.addEventListener('click', function () { stop(); pokaz(teraz + parseInt(b.getAttribute('data-pierwszy-krok'), 10)); start(); }); });
	el.addEventListener('mouseenter', stop); el.addEventListener('mouseleave', start); el.addEventListener('focusin', stop);
	document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
	/* przesunięcie palcem na telefonie */
	var x0 = null;
	el.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
	el.addEventListener('touchend', function (e) { if (x0 === null) return; var d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 40) { stop(); pokaz(teraz + (d < 0 ? 1 : -1)); start(); } x0 = null; }, { passive: true });
	start();
})();

/* Koszyk: wybór próbek gratis zapisuje się sam po każdej zmianie (bez przeładowania); bez JS działa przycisk „Zapisz próbki”. */
(function () {
	var f = document.querySelector('[data-probki]');
	if (!f || !window.fetch) return;
	f.classList.add('js-probki');
	var stan = f.querySelector('[data-probki-stan]');
	f.addEventListener('change', function () {
		var d = new FormData(f); d.append('arcadia_probki_tlo', '1');
		var wybrane = [].slice.call(f.querySelectorAll('select')).map(function (s) { return s.value; }).filter(Boolean);
		if (wybrane.length !== new Set(wybrane).size && stan) { stan.textContent = 'Ten zapach jest już wybrany. Wybierz inny.'; return; }
		fetch(f.action, { method: 'POST', body: d, credentials: 'same-origin' })
			.then(function (r) { return r.json(); })
			.then(function (j) { if (stan) stan.textContent = j && j.success ? 'Zapisano próbki: ' + j.data.ile + ' z ' + f.querySelectorAll('select').length + '.' : ''; })
			.catch(function () { f.submit(); });
	});
})();

/* Karta produktu: próbki gratis do flakonu (jak w Lalili). Miejsca 1–3 otwierają panel z listą zapachów
 * (podobne, bestsellery, wyszukiwanie po marce, nazwie i nucie); tryb „Losowe” chowa miejsca. */
(function () {
	var box = document.querySelector('[data-probki-gratis]');
	var panel = document.getElementById('probki-panel');
	if (!box || !panel) return;
	var form = box.closest('form');
	var tlo = document.querySelector('.probki-tlo');
	var ile = +box.getAttribute('data-ile'), wlasny = +box.getAttribute('data-produkt');
	var rodziny = (box.getAttribute('data-rodziny') || '').split(',').filter(Boolean);
	var wybor = new Array(ile).fill(null), aktywne = 0, lista = null, poId = {};
	var szukaj = document.getElementById('probki-szukaj'), wyniki = panel.querySelector('[data-probki-lista]');
	var api = (document.querySelector('link[rel="https://api.w.org/"]') || {}).href || '/wp-json/';
	function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
	function zwin(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l'); }
	function tryb() { var r = form.querySelector('input[name=arcadia_gratis_tryb]:checked'); return r ? r.value : 'wybor'; }
	function blad(t) { var e = box.querySelector('[data-probki-blad]'); e.textContent = t || ''; e.hidden = !t; }
	function rysujMiejsca() {
		box.querySelectorAll('[data-miejsce]').forEach(function (b, i) {
			var p = wybor[i] && poId[wybor[i]];
			b.classList.toggle('jest-wybrane', !!p);
			b.innerHTML = '<span class="miejsce__nr">' + (p && p.i ? '<img src="' + esc(p.i) + '" alt="">' : i + 1) + '</span><span class="miejsce__tekst">' + (p ? '<small>' + esc(p.m) + '</small>' + esc(p.n) : 'Wybierz próbkę') + '</span><span class="miejsce__akcja" aria-hidden="true">' + (p ? 'Zmień' : '+') + '</span>';
			b.setAttribute('aria-label', p ? 'Próbka ' + (i + 1) + ': ' + p.n + '. Zmień' : 'Wybierz próbkę ' + (i + 1));
			box.querySelector('[data-miejsce-pole="' + i + '"]').value = wybor[i] || '';
		});
		var los = tryb() === 'losowe';
		box.querySelector('[data-miejsca]').hidden = los;
		box.querySelector('[data-losowe]').hidden = !los;
		var info = box.querySelector('[data-wybor-info]'); if (info) info.hidden = los || wybor.every(Boolean);
		if (los || wybor.every(Boolean)) blad('');
	}
	function pozycja(p, dlaczego, zajete) {
		return '<li><button type="button" class="wybor-probki" data-wybierz="' + p.id + '"' + (zajete ? ' disabled' : '') + '><span class="wybor-probki__zdjecie">' + (p.i ? '<img src="' + esc(p.i) + '" alt="" loading="lazy">' : '') + '</span><span class="wybor-probki__tekst"><span class="wybor-probki__marka">' + esc(p.m) + '</span><span class="wybor-probki__nazwa">' + esc(p.n) + '</span>' + (dlaczego ? '<span class="wybor-probki__czemu">' + esc(dlaczego) + '</span>' : '') + '</span><span class="wybor-probki__akcja">' + (zajete ? 'Wybrana' : 'Wybierz') + '</span></button></li>';
	}
	function rysujListe() {
		if (!lista) { wyniki.innerHTML = '<p class="probki-panel__info">Wczytuję zapachy…</p>'; return; }
		var zajete = {}; wybor.forEach(function (id, i) { if (id && i !== aktywne) zajete[id] = 1; });
		panel.querySelector('[data-probki-tytul]').textContent = 'Próbka gratis ' + (aktywne + 1) + ' z ' + ile;
		var fraza = zwin(szukaj.value.trim());
		if (fraza.length < 2) {
			var podobne = lista.filter(function (p) { return p.id !== wlasny && p.r.some(function (r) { return rodziny.indexOf(r) > -1; }); })
				.map(function (p) { return { p: p, w: p.r.filter(function (r) { return rodziny.indexOf(r) > -1; }) }; })
				.sort(function (a, b) { return b.w.length - a.w.length || (a.p.b || 999) - (b.p.b || 999); }).slice(0, 8);
			var best = lista.filter(function (p) { return p.b && p.id !== wlasny; }).sort(function (a, b) { return a.b - b.b; }).slice(0, 8);
			wyniki.innerHTML = (podobne.length ? '<h3 class="probki-panel__naglowek">Podobne do ' + esc(box.getAttribute('data-nazwa')) + '</h3><ul class="probki-panel__pozycje">' + podobne.map(function (x) { return pozycja(x.p, 'wspólne nuty: ' + x.w.slice(0, 2).join(', ').replace(/-/g, ' '), zajete[x.p.id]); }).join('') + '</ul>' : '') +
				'<h3 class="probki-panel__naglowek">Bestsellery</h3><ul class="probki-panel__pozycje">' + best.map(function (p) { return pozycja(p, '', zajete[p.id]); }).join('') + '</ul>';
			return;
		}
		var slowa = fraza.split(/\s+/);
		var trafione = lista.filter(function (p) { if (p.id === wlasny) return false; var t = zwin(p.m + ' ' + p.n + ' ' + p.r.join(' ')); return slowa.every(function (s) { return t.indexOf(s) > -1; }); }).slice(0, 40);
		wyniki.innerHTML = trafione.length ? '<ul class="probki-panel__pozycje">' + trafione.map(function (p) { return pozycja(p, '', zajete[p.id]); }).join('') + '</ul>' : '<p class="probki-panel__info">Brak wyników. Wpisz markę, nazwę albo nuty, np. drzewne.</p>';
	}
	function otworz(i) {
		aktywne = i; szukaj.value = '';
		panel.classList.add('jest-otwarty'); panel.setAttribute('aria-hidden', 'false'); tlo.hidden = false; document.documentElement.classList.add('bez-przewijania');
		rysujListe();
		if (!lista) fetch(api + 'arcadia/v1/probki').then(function (r) { return r.json(); }).then(function (j) { lista = j; j.forEach(function (p) { poId[p.id] = p; }); rysujListe(); });
		setTimeout(function () { szukaj.focus({ preventScroll: true }); }, 250);
	}
	function zamknij(klawisz) { panel.classList.remove('jest-otwarty'); panel.setAttribute('aria-hidden', 'true'); tlo.hidden = true; document.documentElement.classList.remove('bez-przewijania'); var b = box.querySelector('[data-miejsce="' + aktywne + '"]'); if (b && klawisz === true) b.focus({ preventScroll: true }); else if (document.activeElement) document.activeElement.blur(); }
	box.addEventListener('click', function (e) { var b = e.target.closest('[data-miejsce]'); if (b) otworz(+b.getAttribute('data-miejsce')); });
	form.querySelectorAll('input[name=arcadia_gratis_tryb]').forEach(function (r) { r.addEventListener('change', rysujMiejsca); });
	szukaj.addEventListener('input', rysujListe);
	document.querySelectorAll('[data-probki-zamknij]').forEach(function (z) { z.addEventListener('click', function () { zamknij(false); }); });
	document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('jest-otwarty')) zamknij(true); });
	wyniki.addEventListener('click', function (e) {
		var b = e.target.closest('[data-wybierz]'); if (!b || b.disabled) return;
		wybor[aktywne] = +b.getAttribute('data-wybierz');
		var nast = wybor.indexOf(null);
		rysujMiejsca();
		if (nast > -1) { aktywne = nast; szukaj.value = ''; rysujListe(); wyniki.scrollTop = 0; } else zamknij(false);
	});
	/* wariant „Próbka …” to nie pełny flakon: pole znika */
	if (window.jQuery && form.classList.contains('variations_form')) {
		jQuery(form).on('found_variation', function (e, w) { var poj = String((w.attributes || {}).attribute_pa_pojemnosc || ''); box.hidden = /probka/.test(zwin(poj)); }).on('reset_data', function () { box.hidden = false; });
	}
	/* bez blokady dodania: przy niepełnym wyborze resztę próbek dobieramy losowo (zob. probki-gratis.php) */
	rysujMiejsca();
})();

/* Okienko „Dodano do koszyka” (zdarzenie WooCommerce added_to_cart) z paskiem do darmowej dostawy z fragmentu; znika samo po 8 s.
 * Na karcie produktu formularz idzie w tle (wc-ajax add_to_cart); przy błędzie przeładowanie, żeby WooCommerce pokazał komunikat. */
(function () {
	var okno = document.querySelector('[data-dodano]');
	if (!okno || !window.jQuery) return;
	var zegar = null;
	function zamknij() { okno.hidden = true; clearTimeout(zegar); }
	jQuery(document.body).on('added_to_cart', function (e, fr, hash, przycisk) {
		var b = przycisk && przycisk[0];
		Object.keys(fr || {}).forEach(function (sel) { document.querySelectorAll(sel).forEach(function (el) { el.outerHTML = fr[sel]; }); });
		okno.querySelector('[data-dodano-nazwa]').textContent = b ? (b.getAttribute('data-nazwa') || '') : '';
		okno.hidden = false; clearTimeout(zegar); zegar = setTimeout(zamknij, 8000);
		if (b && b.classList.contains('add_to_cart_button')) b.textContent = 'W koszyku';
	});
	okno.querySelectorAll('[data-dodano-zamknij]').forEach(function (z) { z.addEventListener('click', zamknij); });
	okno.addEventListener('mouseenter', function () { clearTimeout(zegar); });

	var form = document.querySelector('.single-product form.cart'), adres = window.wc_add_to_cart_params && wc_add_to_cart_params.wc_ajax_url;
	if (!form || !adres || !window.fetch || !window.FormData) return;
	form.addEventListener('submit', function (e) {
		var przycisk = form.querySelector('.single_add_to_cart_button'), wariant = form.querySelector('input[name="variation_id"]');
		var id = wariant ? wariant.value : przycisk && przycisk.value;
		if (!przycisk || przycisk.classList.contains('disabled') || !id || id === '0') return;
		e.preventDefault();
		var dane = new FormData(form);
		dane.delete('add-to-cart'); dane.set('product_id', id);
		var tytul = document.querySelector('.product_title'), poj = form.querySelector('.variations select');
		przycisk.setAttribute('data-nazwa', (tytul ? tytul.textContent.trim() : '') + (poj && poj.value ? ', ' + poj.options[poj.selectedIndex].text : ''));
		przycisk.classList.add('loading'); przycisk.disabled = true;
		fetch(adres.toString().replace('%%endpoint%%', 'add_to_cart'), { method: 'POST', body: dane, credentials: 'same-origin' })
			.then(function (r) { return r.json(); })
			.then(function (w) {
				if (w && w.error && w.product_url) { window.location = w.product_url; return; }
				if (!w || !w.fragments) throw new Error('brak fragmentów');
				jQuery(document.body).trigger('added_to_cart', [w.fragments, w.cart_hash, jQuery(przycisk)]);
			})
			.catch(function () {
				/* zwykłe wysłanie: przycisk prostego produktu niesie add-to-cart, którego form.submit() nie wysyła */
				if (!form.querySelector('input[name="add-to-cart"]')) { var u = document.createElement('input'); u.type = 'hidden'; u.name = 'add-to-cart'; u.value = id; form.appendChild(u); }
				HTMLFormElement.prototype.submit.call(form);
			})
			.finally(function () { przycisk.classList.remove('loading'); przycisk.disabled = false; });
	});
})();

/* Koszyk czeka: kto wraca po przerwie (ponad 30 min od ostatniej odsłony) i ma coś w koszyku, widzi w rogu przypomnienie
 * z produktami. Koszyk gościa trzyma 30 dni wtyczka arcadia-sklep; treść z API koszyka WooCommerce, więc strona z pamięci
 * podręcznej serwera nie pokaże cudzego koszyka. Raz na wizytę, po 2 s; znika samo po 15 s, chyba że ktoś na nim jest. */
(function () {
	var PRZERWA = 30 * 60 * 1000, teraz = Date.now(), poprzednio = 0, zegar = null, zamkniete = false;
	/* odsłona liczy się na każdej stronie, także w koszyku i kasie (tam okienka nie ma) */
	try { poprzednio = Number(localStorage.getItem('arcadia_ostatnia_odslona')) || 0; localStorage.setItem('arcadia_ostatnia_odslona', String(teraz)); } catch (e) { return; }
	var okno = document.querySelector('[data-koszyk-czeka]');
	if (!okno || !window.fetch || !poprzednio || teraz - poprzednio < PRZERWA) return;
	var api = (document.querySelector('link[rel="https://api.w.org/"]') || {}).href || '/wp-json/';
	var tekst = function (html) { return new DOMParser().parseFromString(html, 'text/html').documentElement.textContent; };
	var produkty = function (n) { return n === 1 ? 'produkt' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'produkty' : 'produktów'); };
	function kwota(minor, t) {
		var x = (Number(minor) / Math.pow(10, t.currency_minor_unit)).toFixed(t.currency_minor_unit).split('.');
		x[0] = x[0].replace(/\B(?=(\d{3})+(?!\d))/g, t.currency_thousand_separator);
		return t.currency_prefix + x.join(t.currency_decimal_separator) + t.currency_suffix;
	}
	function zamknij() { zamkniete = true; okno.hidden = true; clearTimeout(zegar); }
	fetch(api + 'wc/store/v1/cart', { credentials: 'same-origin' })
		.then(function (r) { return r.ok ? r.json() : null; })
		.then(function (k) {
			if (!k || !k.items || !k.items.length) return;
			var lista = okno.querySelector('[data-koszyk-czeka-lista]');
			k.items.slice(0, 3).forEach(function (p) {
				var li = document.createElement('li'), zdj = p.images && p.images[0];
				if (zdj) { var img = document.createElement('img'); img.src = zdj.thumbnail; img.alt = ''; img.width = 56; img.height = 56; li.appendChild(img); }
				var nazwa = document.createElement('span'); nazwa.textContent = tekst(p.name) + (p.quantity > 1 ? ' × ' + p.quantity : ''); li.appendChild(nazwa);
				lista.appendChild(li);
			});
			var reszta = k.items.length - 3, t = k.totals;
			okno.querySelector('[data-koszyk-czeka-suma]').textContent = (reszta > 0 ? 'I jeszcze ' + reszta + ' ' + produkty(reszta) + '. ' : '')
				+ 'Wartość: ' + kwota(Number(t.total_items) + Number(t.total_items_tax) - Number(t.total_discount) - Number(t.total_discount_tax), t);
			setTimeout(function () {
				var baner = document.getElementById('zgody'); /* baner cookies ma pierwszeństwo: przypomnienie czeka, aż klient go zamknie */
				if (!baner || baner.hidden) { pokaz(); return; }
				new MutationObserver(function (m, obs) { if (baner.hidden) { obs.disconnect(); setTimeout(pokaz, 600); } }).observe(baner, { attributes: true, attributeFilter: ['hidden'] });
			}, 2000);
		})
		.catch(function () {});
	function pokaz() { if (zamkniete) return; okno.hidden = false; zegar = setTimeout(zamknij, 15000); }
	okno.querySelectorAll('[data-koszyk-czeka-zamknij]').forEach(function (z) { z.addEventListener('click', zamknij); });
	okno.addEventListener('mouseenter', function () { clearTimeout(zegar); });
	okno.addEventListener('focusin', function () { clearTimeout(zegar); });
	if (window.jQuery) jQuery(document.body).on('added_to_cart', zamknij);
})();

/* Pasek u góry: krzyżyk chowa go do końca wizyty */
(function () {
	var p = document.querySelector('[data-pasek]');
	if (!p) return;
	try { if (sessionStorage.getItem('arcadia_pasek') === '0') p.hidden = true; } catch (e) {}
	var z = p.querySelector('[data-pasek-zamknij]');
	if (z) z.addEventListener('click', function () { p.hidden = true; try { sessionStorage.setItem('arcadia_pasek', '0'); } catch (e) {} });
})();

/* Pasek „Do koszyka” na telefonie: widoczny, gdy główny przycisk jest poza ekranem; przy wariantach bez wyboru przewija do formularza */
(function () {
	var pasek = document.querySelector('[data-pasek-kup]'), glowny = document.querySelector('form.cart .single_add_to_cart_button');
	if (!pasek || !glowny || !('IntersectionObserver' in window)) return;
	var form = glowny.closest('form');
	new IntersectionObserver(function (w) {
		var widac = w[0].isIntersecting;
		pasek.hidden = widac; document.documentElement.classList.toggle('jest-pasek-kup', !widac);
	}).observe(glowny);
	pasek.querySelector('[data-pasek-kup-przycisk]').addEventListener('click', function () {
		if (form.classList.contains('variations_form') && (glowny.classList.contains('disabled') || glowny.classList.contains('wc-variation-selection-needed'))) {
			form.scrollIntoView({ behavior: 'smooth', block: 'center' }); return;
		}
		glowny.click();
	});
})();
