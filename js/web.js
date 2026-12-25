// E-mail podle domény, na které web běží (petrfuk.cz, fukpetr.cz, jinak fukjemi.cz)
{
  const host = location.hostname.toLowerCase().replace(/^www\./, '');
  const doma = ['petrfuk.cz', 'fukpetr.cz'].some((d) => host === d || host.endsWith('.' + d));
  window.EMAIL = 'mail@' + (doma ? 'petrfuk.cz' : 'fukjemi.cz');
  document.querySelectorAll('a[href^="mailto:"]').forEach((a) => {
    a.href = 'mailto:' + EMAIL;
    if (a.textContent.includes('@')) a.textContent = EMAIL;
  });
}
{
  const $ = (i) => document.getElementById(i),
    n = (v) => (v < 100 ? v : Math.round(v)).toLocaleString('cs-CZ'),
    f = RACES.filter((r) => r.t !== 'DNF'),
    calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
    // telefon: méně vrstev, protože má na stránku mnohem míň paměti než počítač
    MALY = matchMedia('(max-width: 820px), (pointer: coarse)').matches,
    // obdélník, do kterého se vejde každé patro kopce, s okrajem na značenou trasu
    OBRYS = TERRAIN.map((p) => {
      const c = p
          .replace(/H([\d.]+)V([\d.]+)H([\d.]+)/g, 'L$1 0L$1 $2L$3 $2')
          .match(/-?[\d.]+/g)
          .map(Number),
        x = c.filter((_, i) => i % 2 === 0),
        y = c.filter((_, i) => i % 2),
        a = Math.floor(Math.min(...x)) - 6,
        b = Math.floor(Math.min(...y)) - 6;
      return [a, b, Math.ceil(Math.max(...x)) + 6 - a, Math.ceil(Math.max(...y)) + 6 - b];
    });
  const km = n(f.reduce((a, r) => a + r.km, 0)),
    up = n(f.reduce((a, r) => a + r.up, 0)),
    cas = (r) => (r.t === 'DNF' ? 'nedokončeno' : r.t),
    chips = (j) => `<ul class="chips">${j[4].map((c) => `<li>${c}</li>`).join('')}</ul>`;
  // kvádr: střed x, spodní hrana y, střed z, šířka, výška, hloubka, barva
  const b = (x, y, z, w, h, d, c, o = '', k = '', s = '') =>
    `<div class="b ${k}" style="--w:${w}px;--h:${h}px;--d:${d}px;--z:${z}px;--c:${c};--c2:color-mix(in srgb,${c},#1a1440 28%);--c3:color-mix(in srgb,${c},#fff 30%);left:${x - w / 2}px;top:${y - h}px;${s}"><i class="l"></i><i class="r"></i><i class="t"></i>${o || '<i class="f"></i>'}</div>`;
  // jedno políčko běžícího psa, q je fáze běhu 0 až 1
  const pes = (q) => `<div class="pesb" style="--f:${Math.round(q * 12) % 12}"></div>`;
  $('noc').onclick = () => {
    const v = $('noc').getAttribute('aria-pressed') !== 'true';
    $('noc').setAttribute('aria-pressed', v);
    $('noc').textContent = v ? 'Den' : 'Noc';
  };
  $('souc').innerHTML = `<span><b>${RACES.length}</b>závodů</span><span><b>${km}</b>km</span><span><b>${up}</b>m převýšení</span>`;
  // odjezdová tabule
  const Y = [...new Set(RACES.map((r) => r.y))],
    T = Y.map((y) => RACES.filter((r) => r.y === y)),
    MAX = Math.max(...T.map((a) => a.length));
  $('roky').innerHTML = Y.map((y) => `<button>${y}</button>`).join('');
  $('rows').innerHTML = Array.from(
    { length: MAX },
    () =>
      `<button class="row" disabled>${'<span class="fl"><i class="a"></i><i class="z"></i><i class="p"></i><i class="q"></i></span>'.repeat(5)}</button>`,
  ).join('');
  const R = [...$('rows').children];
  let beh = 0;
  const wait = (t) => new Promise((r) => setTimeout(r, t));
  const krok = async (e, t) => {
    const [a, z, p, q] = e.children,
      o = a.dataset.t || '';
    p.dataset.t = o;
    q.dataset.t = t;
    z.dataset.t = o;
    a.dataset.t = t;
    p.style.visibility = 'visible';
    await p.animate([{ transform: 'perspective(300px) rotateX(0)' }, { transform: 'perspective(300px) rotateX(-90deg)' }], {
      duration: 75,
      easing: 'ease-in',
    }).finished;
    p.style.visibility = 'hidden';
    q.style.visibility = 'visible';
    await q.animate([{ transform: 'perspective(300px) rotateX(90deg)' }, { transform: 'perspective(300px) rotateX(0)' }], {
      duration: 75,
      easing: 'ease-out',
    }).finished;
    z.dataset.t = t;
    q.style.visibility = 'hidden';
  };
  const klop = async (e, t, d, k, id) => {
    if (calm) {
      e.children[0].dataset.t = e.children[1].dataset.t = t;
      return;
    }
    await wait(d);
    for (let i = 0; i < 4; i++) {
      if (id !== beh) return;
      const r = RACES[(Math.random() * RACES.length) | 0];
      await krok(e, i === 3 ? t : [r.d, r.n, r.k + ' km', r.up ? n(r.up) + ' m' : '', r.t][k]);
    }
  };
  let cur = [];
  const listek = (i) => {
    const r = cur[i];
    if (!r) return;
    R.forEach((x, j) => x.setAttribute('aria-pressed', j === i));
    $('liste').innerHTML =
      `<div class="jiz"><h3>${r.n}</h3><b>${r.k} km</b><p>${r.d}, ${cas(r)}${r.up ? `, ${n(r.up)} m převýšení` : ''}${r.reel ? `, <a href="${r.reel}">reel ze závodu</a>` : ''}</p></div>`;
  };
  const rok = (i, j = 0) => {
    if (cur !== T[i]) {
      cur = T[i];
      beh++;
      [...$('roky').children].forEach((x, k) => x.setAttribute('aria-pressed', k === i));
      R.forEach((x, k) => {
        const r = cur[k];
        x.disabled = !r;
        x.setAttribute('aria-label', r ? `${r.n}, ${r.k} km` : 'prázdný řádek');
        [
          r ? r.d : '',
          r ? r.n : '',
          r ? r.k + ' km' : '',
          r && r.up ? n(r.up) + ' m' : '',
          r ? (r.t === 'DNF' ? 'nedok.' : r.t) : '',
        ].forEach((t, c) => klop(x.children[c], t, k * 55 + c * 40, c, beh));
      });
    }
    listek(j);
  };
  [...$('roky').children].forEach((x, i) => (x.onclick = () => rok(i)));
  R.forEach((x, i) => (x.onclick = () => listek(i)));
  rok(1);
  // rekord: model krajiny a noc
  {
    const H = 24,
      C = ['#4f8a4a', '#62a052', '#7db55c', '#9cc768', '#bdd377', '#dcd983', '#e6c46c', '#d9a257', '#c98549', '#f6f1e4'],
      D = ['#264b2a', '#33602f', '#477138', '#5e8240', '#7c8f49', '#97944f', '#a07f3d', '#935f2d', '#7f4a24', '#b9ab92'];
    // vrstva zabírá jen svůj obrys, ne celých 600 × 600, a stín od patra výš se kreslí rovnou do ní, šetří to paměť grafiky
    const vrstva = (i, z, o, k = '') => {
      const [x, y, w, h] = OBRYS[i];
      return `<svg class="${k}" viewBox="${x} ${y} ${w} ${h}" style="--z:${z};left:${x}px;top:${y}px;width:${w}px;height:${h}px">${o}</svg>`;
    };
    const STENY = MALY ? [2] : [1, 2, 3];
    let o = '<div class="shade"></div>';
    TERRAIN.forEach((p, i) => {
      for (const k of i ? STENY : [-2, 0, ...STENY]) o += vrstva(i, i * H - H + (k * H) / 4, `<path d="${p}" fill="${D[i]}"/>`);
      const stin = TERRAIN[i + 1] ? `<path d="${TERRAIN[i + 1]}" fill="#0b2417" opacity=".3" transform="translate(-7 9)"/>` : '';
      o += vrstva(
        i,
        i * H,
        `<path d="${p}" fill="${C[i]}" stroke="#ffffff66" stroke-width="1.2"/>${stin}${TRAIL[i] ? `<path d="${TRAIL[i]}" fill="none" stroke="#fff" stroke-width="10" stroke-linejoin="round"/><path d="${TRAIL[i]}" fill="none" stroke="#e02a1f" stroke-width="5" stroke-linejoin="round"/>` : ''}`,
        'vrch',
      );
    });
    ['112 km Donbas', '4 249 m Šerák', '80 km za 14:54'].forEach((t, i) => {
      const [x, y, l] = PINS[i];
      o += `<div class="pin" style="left:${x}px;top:${y}px;--z:${l * H}"><div><b>${t}</b></div></div>`;
    });
    TREES.forEach(([x, y, l, v]) => (o += `<div class="strom" style="left:${x}px;top:${y}px;--z:${l * H};--v:${v}"><i></i></div>`));

    $('model').innerHTML = o;
    const rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
    const spruce = (x, y, h) => {
      let l = '',
        r = '';
      for (let i = 1; i <= 5; i++) {
        const t = (h * i) / 5.4,
          w = h * 0.052 * i + h * 0.03;
        l = `L${x - w} ${y - h + t}L${x - w * 0.45} ${y - h + t - h * 0.02}` + l;
        r += `L${x + w * 0.45} ${y - h + t - h * 0.02}L${x + w} ${y - h + t}`;
      }
      let a = `M${x} ${y - h}`;
      for (let i = 1; i <= 5; i++) {
        const t = (h * i) / 5.4,
          w = h * 0.045 * i + h * 0.03;
        a += `L${x + w} ${y - h + t}L${x + w * 0.5} ${y - h + t - h * 0.015}`;
      }
      a += `L${x + h * 0.02} ${y + 4}H${x - h * 0.02}`;
      for (let i = 5; i > 0; i--) {
        const t = (h * i) / 5.4,
          w = h * 0.045 * i + h * 0.03;
        a += `L${x - w * 0.5} ${y - h + t - h * 0.015}L${x - w} ${y - h + t}`;
      }
      return a + 'Z';
    };

    const R2 = rnd(31),
      y = (x) => 205 - 26 * Math.sin(x / 260 + 1) - 14 * Math.sin(x / 97);
    let q = 'M0 400';
    for (let x = 0; x <= 1600; x += 10) q += `L${x} ${y(x).toFixed(1)}`;
    q += 'L1600 400Z';
    for (let i = 0; i < 46; i++) {
      const x = R2() * 1600;
      if (x < 520) continue;
      q += spruce(x, y(x) + 8, 70 + R2() * 120);
    }
    $('kop').setAttribute('viewBox', '0 0 1600 400');
    $('kop').setAttribute('preserveAspectRatio', 'xMinYMax slice');
    $('kop').innerHTML = `<path d="${q}" fill="#1a2f66"/>`;
    const Q = rnd(77);
    $('stars').innerHTML = Array.from(
      { length: 120 },
      (_, i) =>
        `<circle class="${i % 6 ? '' : 'b'}" style="animation-delay:-${(i % 17) / 4}s" cx="${Q() * 1600}" cy="${Q() * 560}" r="${0.7 + Q() * 1.6}" fill="#fffbe9" opacity="${0.3 + Q() * 0.7}"/>`,
    ).join('');
    const h = (p) => {
      const v = Math.min(1, p * 1.15),
        m = Math.round(v * 894);
      $('rkm').textContent = Math.round(v * 80) + ' km';
      $('rcas').textContent = ((m / 60) | 0) + ':' + String(m % 60).padStart(2, '0');
    };
    if (!calm) {
      h(0);
      $('rekord').addEventListener('progress', (e) => h(e.detail));
    }
  }
  let SMS;
  // 1000 mil: scroll jde z východu na západ, telefon ukazuje tehdejší SMS
  {
    const S = (SMS = [
        // druhá SMS téhož dne má půlku a nemá vlastní ceduli
        [
          1,
          '5. 7.',
          'Start',
          9,
          9,
          9,
          'Bylo nebyl.. Jeden clovek udelal prvni krok. Pak dalsich 40 tisic. Za 6 hodin 30 km. Cesta z vychodu na zapad teprve zacina.',
        ],
        [
          2,
          '6. 7.',
          'Zemplínská šírava',
          8,
          8,
          9,
          'Nozicky zazili celodenni asfalt. Zemplinska Sirava je fakt nadherna - videt uz ji znovu nepotrebuju. Diky za meloun a jdu z Lesne k Davidovu',
        ],
        [
          3,
          '7. 7.',
          'Hospoda',
          8,
          9,
          9,
          'Co jsem neusel v dalkovych metrech to jsem si nastoupal. Sedime v hospode a cekame na lepsi pocasi',
        ],
        [4, '8. 7.', 'Zítra zase', 9, 9, 9, 'zítra zase'],
        [5, '9. 7.', 'Slovinky', 9, 9, 9, 'Dnes krasnych 53km, protancil jsem na vrchol. Nocleh najdu ve Slovinkach.Psychika tak 15'],
        [6, '10. 7.', 'Jen 30 km', 5, 8, 9, 'Dneska jen 30 zustal jsem ve Spisske, rano pokracuju jako novy clovek.'],
        [7, '11. 7.', 'Ranní krize', 9, 8, 9, 'Ranni krize je pryc premyslim zda dam divadelni bivak v Liptovske Teplicke.'],
        [
          8,
          '12. 7.',
          'Pětina cesty',
          7,
          9,
          7,
          'Boty jsou v polovine zivotnosti. Mam za sebou 1/5 zavodu. Natekl mi kotnik.Vcera jsem poznal pohostinost domorodcu, jeste jednou diky!!!',
        ],
        [9, '13. 7.', 'Bylo dobře', 7, 8, 9, 'Dneska bylo dobre'],
        [10, '14. 7.', 'Krížna', 7, 9, 8, 'Krizna byla krasna, snad se uz jen trikrat vyspim a budu v Cechach.'],
        [11, '15. 7.', 'Dolina', 8, 8, 8, 'Uz vim co znamena dolina'],
        [
          12,
          '16. 7.',
          'Medvěd',
          8,
          9,
          7,
          'O 1h jsem nevidel medveda ve vsi jak zere tresne. Dnes bylo dnes. Muj oblibeny den. Zazil jsem krasny vecer na chate Baske. Zustavam v bivaku',
        ],
        [13, '17. 7.', 'CP1', 9, 5, 9, 'CP 1'],
        [13.5, '17. 7.', 'CP1', 8, 8, 9, 'Opustil jsem zonu medvedich zakazu. Celovka se tesi na svou prvni akci'],
        [
          14,
          '18. 7.',
          'České hospody',
          8,
          9,
          9,
          'Za posledni eura jsem doplnil zasobu sudocreme. Nemam stesti na vyber ceskych hospod, Slovenske byli zabavnejsi.',
        ],
        [
          15,
          '19. 7.',
          'Všemina',
          7,
          6,
          8,
          'Neslape mi to, u hospody vzdy zacne neskutecny parak a nebo zacne prset.Myslivci ve Vsemine delaji fakt super cervencovou noc!',
        ],
        [16, '20. 7.', 'Skoro půlka', 7, 7, 8, '80km do pulky se mi zda jako malo. Vim ze to bude jeste bolet'],
        [
          17,
          '21. 7.',
          'Před CP2',
          6,
          6,
          7,
          'Od vcerejsi SMS jsem ze vzdalenosti ukrojil jen 30km. Zitra chci byt v cp2.Ted je to tezke pac jdu misty, ktere trochu znam...',
        ],
        [18, '22. 7.', 'CP2', 8, 9, 7, 'CP2Jsem plny zazitku, krasny vychod slunce u pradedu z Dlouhych Strani.Tak pujdu dal'],
        [18.5, '22. 7.', 'CP2', 8, 9, 7, 'ráno budu pokračovat'],
        [19, '23. 7.', 'Samý déšť', 9, 9, 6, 'Dopoledne se mi slo az nezvykle slvele. Odpoledne dest, dest, dest.'],
        [20, '24. 7.', 'Mokrý spacák', 9, 9, 7, 'Jde se krasne, ikdyz rano jsem dlouho susil spacak.'],
        [21, '25. 7.', 'Špičák', 9, 9, 6, 'Jsem teprve pod spicakem, tak jdu dal.'],
        [
          22,
          '26. 7.',
          'Večerní chůze',
          9,
          9,
          9,
          'Vcera v Poloci nad Metuji hrali Tragedis a ja je nestihl o dve hodiny. Vecer se mi slape vzdy lepe nez pres den.',
        ],
        [23, '27. 7.', 'Krkonoše', 9, 9, 9, 'Pisu to na tajnaka, v kine se mobilu nepouzivaji. Hraji: zapad Slunce pri sestupu z Krkonos.'],
        [24, '28. 7.', 'CP3', 9, 9, 9, 'Jsem na CP3 musim uz udelat jen spoustu kroku do cile.'],
        [
          25,
          '29. 7.',
          'Hrádek',
          9,
          9,
          9,
          'Diky za povzbuzeni v Hradku. Mile mne bavi, kdyz oslavim vyreseni jednoho problemu, vznikne novy. Jdu dal.',
        ],
        [26, '30. 7.', 'Noční režim', 9, 9, 9, 'Otacim rezim. V noci jdu, ve dne spim.'],
        [
          27,
          '31. 7.',
          'U silnice',
          9,
          9,
          9,
          'Pri psani teto SMS zastavilo auto, zda jsem v pohode, nebo potrebuju pomoc. To vypadam uz tak blbe? :D',
        ],
        [27.5, '31. 7.', 'U silnice', 9, 9, 9, 'jen doplnim, ze to potesilo. Ze existuji ridici(lide) co maji starost.'],
        [
          28,
          '1. 8.',
          'Ponožky',
          9,
          7,
          5,
          'Je to prima. Planovat neumim ani hodinu dopredu.z ponozek se mi stavaji cisarovi ponozky. Tady je asi nejlepsi mit to fuk.',
        ],
        [
          29,
          '2. 8.',
          'Poslední dny',
          9,
          9,
          9,
          'Posledni dny na milich. Diky vsem, ktere jsem tu potkal!!! Diky i vam co fandite u displeje! :)',
        ],
        [
          30,
          '3. 8.',
          'Obdiv',
          9,
          9,
          9,
          'Obdivuji vsechny co vystartovali a obzvlaste ty co uz maji nejake DNF za sebou a zkusili to znovu. Nechapu vas jste husti.',
        ],
        [31, '4. 8.', 'Cíl', 9, 9, 9, 'Finish!'],
      ]),
      X = (d) => -(d - 1) * 240,
      CD = S.filter((s) => s[0] % 1 === 0);
    const hr = (x, z, w, h, c, s) => {
      let q = `M0 ${h}`;
      const N = 7;
      for (let i = 1; i < N; i++)
        q += `L${((w * i) / N).toFixed(0)} ${(h * (i % 2 ? 0.18 + 0.3 * Math.abs(Math.sin(s * 3 + i)) : 0.5 + 0.25 * Math.abs(Math.sin(s + i * 2)))).toFixed(0)}`;
      return `<div class="kopec" style="left:${x - w / 2}px;top:${-h}px;width:${w}px;height:${h}px;transform:translateZ(${z}px)"><svg viewBox="0 0 ${w} ${h}"><path d="${q}L${w} ${h}Z" fill="${c}" stroke="#fffbe9" stroke-width="5" stroke-linejoin="round"/></svg></div>`;
    };
    const sm = (x, z, h, c) =>
      `<div class="kopec" style="left:${x - h * 0.3}px;top:${-h}px;width:${h * 0.6}px;height:${h}px;transform:translateZ(${z}px)"><svg viewBox="0 0 60 100"><path d="M30 0L52 40H42L60 82H35V100H25V82H0L18 40H8Z" fill="${c}" stroke="#fffbe9" stroke-width="3" stroke-linejoin="round"/></svg></div>`;
    const vy = (d) => (d < 3 ? 90 : d < 13 ? 250 : d < 17 ? 150 : d < 20 ? 230 : d < 25 ? 210 : 120);
    $('svet').innerHTML =
      `<div class="zem">${b(0, 24, 0, 4400, 24, 560, '#7fb58c') + b(0, 1, 60, 4400, 2, 74, '#ead9a8')}</div>` +
      Array.from({ length: 29 }, (_, i) => {
        const d = i * 1.25 - 1.5;
        return (
          hr(X(d), -250, 430, vy(d) * 1.15, i % 2 ? '#0c7a62' : '#5fae7c', i) +
          (i % 2 ? hr(X(d + 0.6), -170, 330, vy(d) * 0.6, '#a8ecc6', i + 9) : '')
        );
      }).join('') +
      Array.from({ length: 64 }, (_, i) =>
        sm(-i * 122 + 320, -110 + ((i * 47) % 70), 58 + ((i * 31) % 62), ['#0c7a62', '#12594a', '#0c9a7b'][i % 3]),
      ).join('') +
      CD.map(
        (s) =>
          b(X(s[0]), 0, -20, 9, 140, 9, '#141414') +
          b(
            X(s[0]),
            -126,
            -12,
            Math.max(96, s[2].length * 12.5 + 30),
            46,
            10,
            '#ffc53d',
            `<div class="f"><b>${s[2]}</b></div>`,
            'cedule' + (s[0] === 31 ? ' cil' : ''),
          ),
      ).join('');
    const CE = [...document.querySelectorAll('.cedule')];
    // vykresluje se jen kus cesty kolem chodce, zbytek by zbytečně zabíral paměť telefonu
    const KUS = [...$('svet').children].filter((e) => !e.classList.contains('zem')).map((e) => [e, parseFloat(e.style.left), true]);
    const okoli = (p) => {
      const x = -p * 7200,
        m = innerWidth * (innerWidth < 821 ? 1.15 : 0.8) + 420;
      for (const k of KUS) {
        const v = Math.abs(k[1] - x) < m;
        if (v !== k[2]) k[0].style.display = (k[2] = v) ? '' : 'none';
      }
    };
    let v = -1;
    const den = (p) => {
      okoli(p);
      const d = 1 + p * 30;
      let i = 0;
      while (i < S.length - 1 && S[i + 1][0] <= d + 0.35) i++;
      if (i === v) return;
      v = i;
      const s = S[i];
      CE.forEach((c, k) => c.classList.toggle('on', CD[k][0] === Math.floor(s[0])));
      $('den').innerHTML = `Den ${Math.floor(s[0])}<small>${s[1]} 2026, ${s[2]}</small>`;
      $('mer').innerHTML = [
        ['Fyzička', s[3]],
        ['Psychika', s[4]],
        ['Vybavení', s[5]],
      ]
        .map(([a, q]) => `<div>${a}<i style="--v:${q}"></i>${q}</div>`)
        .join('');
      $('lcd').innerHTML = `<p><span>SMS ${s[1]}</span><span>#96</span></p><p class="txt">${s[6]}</p>`;
      $('lcd').classList.toggle('dl', s[6].length > 110);
    };
    $('mile').addEventListener('progress', (e) => den(e.detail));
    den(calm ? 1 : 0);
    if (calm) $('mile').style.setProperty('--p', 1);
  }
  // batoh: výška vrstvy odpovídá váze
  // obrázky na kartičkách vybavení, jeden tvar pro jeden druh věci (100 × 100)
  const IK = (() => {
    const T = '#141414',
      W = '#fffbe9',
      R = '#f2402b',
      Y = '#ffc53d',
      M = '#2b3fb8',
      G = '#0c7a62',
      L = '#a8ecc6',
      S = '#7fb8f2',
      B = '#b98a5a',
      s = (d, w = 6, c = T) =>
        `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`,
      p = (d, c) => `<path d="${d}" fill="${c}"/>`,
      r = (x, y, w, h, c, q = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${c}"/>`,
      o = (x, y, q, c) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${c}"/>`;
    const triko = (c) => p('M34 16L10 30 18 50 28 45V86H72V45L82 50 90 30 66 16Q50 32 34 16Z', c),
      pon = (c) =>
        p('M22 12H46V50L66 66Q76 76 64 84H44Q22 74 22 56Z', c) +
        r(22, 12, 24, 10, W, 2) +
        p('M54 20H76V54L92 68Q98 80 86 86H74Q80 72 68 62L54 52Z', c) +
        r(54, 20, 22, 10, W, 2),
      bat = (c, k) => r(26, 18, 48, 70, c, 14) + r(33, 52, 34, 28, k, 6) + s('M40 18Q50 4 60 18') + r(33, 26, 34, 16, k, 6),
      svit = (c) =>
        s('M12 46Q50 20 88 46', 9, c) + r(34, 36, 32, 32, T, 8) + o(50, 52, 11, Y) + s('M50 76V90M30 72L22 84M70 72L78 84', 5, Y),
      banka = (c) => r(28, 14, 44, 74, c, 9) + r(40, 6, 20, 8, T, 2) + p('M54 28L38 54H49L45 76 63 46H51Z', Y),
      kabel = s('M20 30Q50 0 60 40T40 70 80 74', 7) + r(10, 26, 18, 14, R) + r(76, 66, 16, 16, R),
      tuba = (c, k) => p('M30 12H70L64 74H36Z', c) + r(38, 74, 24, 14, k) + r(38, 28, 24, 26, W, 3);
    return {
      'Trekové hole': s('M30 92L38 12M70 92L62 12', 6) + s('M37 12V28M63 12V28', 11, R) + s('M24 82H38M62 82H76', 5),
      'Forclaz poncho': p('M50 10Q66 12 68 28L92 82H8L32 28Q34 12 50 10Z', G) + o(50, 27, 9, T) + s('M50 40V80', 4, L),
      Patizon:
        p('M34 14L12 30 8 82H26L30 48V88H70V48L74 82H92L88 30 66 14Q50 28 34 14Z', M) +
        s('M50 26V86', 4, W) +
        s('M34 56H66M34 70H66', 3, S),
      'Tričko 1': triko(R),
      'Tričko 2': triko(S),
      Kratasy: p('M22 20H78L86 74H56L50 44 44 74H14Z', M) + r(22, 20, 56, 9, T, 2),
      Mobilní: r(30, 8, 40, 84, T, 8) + r(35, 17, 30, 58, S, 2) + o(50, 83, 4, W),
      Kalhoty: p('M28 8H72L78 92H56L50 38 44 92H22Z', B) + r(28, 8, 44, 9, T, 2),
      Ortéza: p('M30 10H70L64 50 70 90H30L36 50Z', T) + o(50, 50, 12, L) + s('M32 26H68M32 74H68', 7, R),
      Ručník: r(18, 22, 64, 56, L, 5) + r(18, 58, 64, 8, W, 0) + s('M12 18H88', 7),
      Pásek: s('M20 50Q20 22 50 22T80 50 50 78 26 64', 10, B) + r(12, 42, 20, 22, Y),
      Husky: r(20, 56, 60, 24, G, 6) + r(24, 34, 52, 24, '#0c9a7b', 6) + s('M30 46H56M28 68H58', 4, W),
      Nákrčník: p('M22 26Q50 40 78 26V72Q50 90 22 72Z', R) + s('M24 42Q50 56 76 42M24 58Q50 72 76 58', 4, Y),
      'Ponožky 1': pon(R),
      'Ponožky 2': pon(M),
      'Ponožky 3': pon(G),
      Rukavice:
        p('M28 90V52L14 38Q18 28 28 34L34 40V14Q40 6 46 14V34 10Q53 3 59 10V34 14Q66 8 71 16V40Q84 30 84 44L72 66V90Z', T) +
        r(28, 76, 44, 12, R, 2),
      Spacák: p('M50 6Q78 8 76 40L66 90Q50 98 34 90L24 40Q22 8 50 6Z', M) + o(50, 28, 13, W) + s('M32 54H68M34 68H66M36 81H64', 4, S),
      Karimatka:
        r(34, 18, 58, 64, Y, 4) +
        s('M46 20V80M58 20V80M70 20V80M82 20V80', 3, B) +
        o(26, 50, 20, B) +
        s('M26 50m-10 0a10 10 0 1 1 10 10', 4, Y),
      'Warg Shirak': p('M50 16L94 82H6Z', G) + p('M50 16L66 82H40Z', L) + s('M50 8V16', 5),
      'Warg Bivy': p('M8 70Q10 42 34 42H84Q94 46 92 70 90 80 80 80H18Q8 80 8 70Z', R) + o(26, 60, 11, W) + s('M46 44V78M64 44V78', 4, Y),
      Batoh: bat(R, '#ff8c78'),
      Lana: s('M50 50m-30 0a30 22 0 1 0 60 0a30 22 0 1 0 -60 0M50 50m-20 0a20 13 0 1 0 40 0a20 13 0 1 0 -40 0M78 58L90 86', 7, Y),
      Salewa: bat(S, W),
      Organizéry: r(14, 34, 50, 46, M, 8) + r(38, 20, 48, 40, Y, 8) + s('M44 32H80', 4) + s('M20 68H56', 4, W),
      Nůž: p('M8 58L56 30Q66 26 66 38V50L20 62Z', '#cfd6dc') + r(56, 34, 38, 20, R, 8) + o(68, 44, 3, W) + o(82, 44, 3, W),
      Zapalovač: r(32, 46, 34, 46, R, 6) + r(34, 34, 30, 14, '#8d949a', 2) + p('M50 4Q64 20 50 32 36 22 50 4Z', Y),
      Sluneční: p('M8 40H92L86 64Q74 74 60 64L54 50H46L40 64Q26 74 14 64Z', T) + s('M22 48L30 60M66 48L74 60', 5, S),
      'Alza Power': banka(T),
      AlzaPower: banka(M),
      Čelovka: svit(R),
      Adaptér: r(26, 30, 48, 48, W, 8) + s('M40 30V12M60 30V12', 7) + o(50, 54, 9, R),
      USB: kabel,
      Nabíječka:
        r(16, 20, 68, 62, T, 8) +
        [0, 1, 2, 3].map((i) => r(22 + i * 15, 30, 11, 38, i % 2 ? Y : G, 3) + r(25 + i * 15, 26, 5, 5, W, 1)).join(''),
      'Forclaz Trek': svit(M),
      'Pouzdro na kabely': r(14, 28, 72, 48, G, 12) + s('M22 42H78', 4, Y) + s('M34 60Q44 50 52 60T70 60', 5, W),
      Bludička: o(50, 54, 20, R) + o(50, 54, 10, W) + s('M50 22V10M22 54H8M78 54H92M30 34L20 24M70 34L80 24', 6, Y),
      Sluchátka: s('M32 40V84Q50 98 68 84V40', 5) + o(32, 30, 14, W) + o(68, 30, 14, W) + o(32, 30, 6, T) + o(68, 30, 6, T),
      Diktafon: r(30, 8, 40, 84, '#5b636a', 8) + r(37, 16, 26, 20, L, 2) + o(50, 56, 10, R) + s('M40 76H60', 5, W),
      Lékárnička: r(12, 28, 76, 58, R, 8) + s('M38 28V16H62V28') + p('M42 38H58V48H70V64H58V76H42V64H30V48H42Z', W),
      Pepřový:
        r(34, 30, 32, 62, T, 6) +
        r(40, 14, 20, 16, R, 3) +
        s('M62 20H80M78 12L90 6M80 20H92M78 28L90 34', 4, Y) +
        o(50, 60, 12, B) +
        o(41, 50, 5, B) +
        o(59, 50, 5, B),
      Sudocrem: r(18, 34, 64, 50, '#8d949a', 8) + r(14, 20, 72, 18, W, 5) + r(18, 50, 64, 20, R, 0),
      Opalovací: tuba(Y, R) + o(50, 41, 8, Y),
      Izotermická: p('M12 22L84 12 90 78 18 90Z', Y) + s('M14 40L88 28M16 58L88 46M17 74L89 62M36 20L42 86M60 16L66 82', 3, W),
      'Pouzdro na sprej': r(32, 16, 36, 74, B, 8) + r(26, 40, 48, 12, T, 3) + o(50, 46, 4, Y),
      Rolnička: o(50, 54, 30, Y) + s('M20 54H80', 5) + o(50, 72, 6, T) + s('M50 24V10', 8),
      Píšťalka: p('M8 36H60Q88 36 88 60T60 84 36 62L34 54H8Z', R) + o(60, 60, 10, W) + s('M62 36V20', 6),
      'Garmin eTrex': r(28, 8, 44, 84, Y, 14) + r(34, 20, 32, 36, T, 4) + s('M38 48L46 36 54 44 62 28', 4, L) + o(50, 72, 7, T),
      Buzola:
        r(24, 8, 52, 34, '#cfe8f2', 5) + r(18, 42, 64, 50, T, 8) + o(50, 67, 20, W) + p('M50 50L56 67H44Z', R) + p('M50 84L56 67H44Z', M),
      'Garmin Enduro': r(36, 4, 28, 92, '#5b636a', 6) + o(50, 50, 28, T) + o(50, 50, 21, G) + s('M50 50V36M50 50L60 56', 5, W),
      Filtr: r(34, 28, 32, 44, S, 5) + r(40, 14, 20, 14, W, 3) + r(42, 72, 16, 16, W, 3) + s('M42 38V62M50 38V62M58 38V62', 4, W),
    };
  })();
  const ikona = (n) =>
    IK[
      Object.keys(IK)
        .filter((k) => n.startsWith(k) || n.includes(k))
        .sort((a, b) => b.length - a.length)[0]
    ] || '';
  // vybavení: 52 věcí jako balíček karet, vějíř se otáčí kolem vybrané karty
  const G = [
      [
        'Oblečení',
        [
          ['Trekové hole', 520],
          ['Forclaz poncho 500', 412],
          ['Patizon DeLight 100 HD', 400],
          ['Tričko 1', 228],
          ['Kratasy', 218],
          ['Tričko 2', 200],
          ['Mobilní telefon', 200],
          ['Kalhoty', 181],
          ['Ortéza na koleno', 142],
          ['Ručník', 84],
          ['Pásek', 82],
          ['Husky MEX M', 78],
          ['Husky MEX M', 78],
          ['Nákrčník', 76],
          ['Ponožky 1', 71],
          ['Ponožky 2', 71],
          ['Ponožky 3', 71],
          ['Rukavice Simond', 65],
        ],
      ],
      [
        'Spánek',
        [
          ['Spacák Sir Joseph Koteka III 500', 860],
          ['Karimatka Forclaz 700', 590],
          ['Warg Shirak', 527],
          ['Warg Bivy Bag', 315],
        ],
      ],
      [
        'Ostatní',
        [
          ['Batoh Osprey Talon 26', 1150],
          ['Lana', 183],
          ['Salewa Ultralight 15', 106],
          ['Organizéry', 78],
          ['Nůž', 72],
          ['Zapalovač', 30],
          ['Sluneční brýle', 27],
        ],
      ],
      [
        'Elektronika',
        [
          ['Alza Power 20 000 mAh', 439],
          ['AlzaPower Urban 20 000 mAh', 300],
          ['Čelovka Simond HL900', 182],
          ['Adaptér', 128],
          ['USB kabely', 95],
          ['Nabíječka AAA', 94],
          ['Forclaz Trek 500', 92],
          ['Pouzdro na kabely', 61],
          ['Bludička', 44],
          ['Sluchátka', 28],
          ['Diktafon', 25],
        ],
      ],
      [
        'Zdraví',
        [
          ['Lékárnička', 752],
          ['Pepřový sprej na medvědy', 292],
          ['Sudocrem', 138],
          ['Opalovací krém', 100],
          ['Izotermická fólie', 57],
          ['Pouzdro na sprej', 45],
          ['Rolnička', 33],
          ['Píšťalka', 29],
        ],
      ],
      [
        'Navigace',
        [
          ['Garmin eTrex SE', 143],
          ['Buzola se zrcátkem', 80],
          ['Garmin Enduro III', 63],
        ],
      ],
      ['Jídlo a voda', [['Filtr Sawyer Mini', 89]]],
    ],
    V = [
      ['#f2402b', '#141414'],
      ['#7fb8f2', '#141414'],
      ['#ffc53d', '#141414'],
      ['#0c9a7b', '#141414'],
      ['#fffbe9', '#141414'],
      ['#141414', '#fffbe9'],
      ['#a8ecc6', '#141414'],
    ],
    suma = (g) => g[1].reduce((a, x) => a + x[1], 0),
    kg = (v) => (v >= 1000 ? (v / 1000).toLocaleString('cs-CZ', { maximumFractionDigits: 1 }) + ' kg' : v + ' g');
  const VSE = G.flatMap((g, i) => [...g[1]].sort((a, c) => c[1] - a[1]).map((x) => ({ n: x[0], g: x[1], k: i }))),
    VAHA = VSE.reduce((a, x) => a + x.g, 0);
  const karta = (x) => {
    const c = V[x.k][0],
      j = VSE.indexOf(x);
    return `<div class="kar ${x.g === 1150 ? 'holo' : x.g >= 500 ? 'zlata' : ''}"><div class="inn"><h3>${x.n}</h3><svg class="ob2" viewBox="0 0 250 176" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M0 0H250V176H0Z" fill="${c}"/>${Array.from({ length: 12 }, (_, i) => `<path d="M125 92L${(125 + 240 * Math.cos((i * Math.PI) / 6)).toFixed(0)} ${(92 + 240 * Math.sin((i * Math.PI) / 6)).toFixed(0)} ${(125 + 240 * Math.cos((i * Math.PI) / 6 + 0.26)).toFixed(0)} ${(92 + 240 * Math.sin((i * Math.PI) / 6 + 0.26)).toFixed(0)}Z" fill="#fff" opacity=".2"/>`).join('')}<circle cx="125" cy="90" r="74" fill="#fffbe9"/><svg x="68" y="33" width="114" height="114" viewBox="0 0 100 100">${ikona(x.n)}</svg></svg><dl><div><dt>Váha</dt><i style="--v:${((x.g / 1150) * 100).toFixed(0)}%"></i><dd>${x.g} g</dd></div><div><dt>Z batohu</dt><i style="--v:${((x.g / VAHA) * 100).toFixed(1)}%"></i><dd>${((x.g / VAHA) * 100).toLocaleString('cs-CZ', { maximumFractionDigits: 1 })} %</dd></div></dl><div class="pat"><span>${G[x.k][0]}</span><span>${j + 1}/52</span></div></div></div>`;
  };
  {
    let kat = 0,
      sel = 0,
      K = [],
      x0 = null,
      s0 = 0,
      tah = false;
    const W = $('vejir');
    $('kat').innerHTML = G.map((g, i) => `<button style="--c:${V[i][0]};--n:${V[i][1]}">${g[0]}, ${kg(suma(g))}</button>`).join('');
    const BT = [...$('kat').children];
    const vyb = (i) => {
      sel = Math.max(0, Math.min(K.length - 1, i));
      K.forEach((e, k) => {
        const o = k - sel;
        e.style.setProperty('--o', o);
        e.style.zIndex = 50 - Math.abs(o);
        e.style.visibility = Math.abs(o) > 8 ? 'hidden' : '';
        e.classList.toggle('on', !o);
        e.tabIndex = o ? -1 : 0;
      });
    };
    const ber = (i, od = 0) => {
      kat = i;
      BT.forEach((q, k) => q.setAttribute('aria-pressed', k === i));
      const l = VSE.filter((x) => x.k === i);
      W.innerHTML = l
        .map((x, k) => `<button class="vk ${calm ? '' : 'roz'}" style="--i:${k}" aria-label="${x.n}, ${x.g} g">${karta(x)}</button>`)
        .join('');
      K = [...W.children];
      K.forEach((e, k) => {
        e.onclick = () => {
          if (!tah) vyb(k);
        };
        e.onanimationend = () => e.classList.remove('roz');
      });
      vyb(od < 0 ? l.length - 1 : od);
    };
    const krk = (s) => {
      if (sel + s < 0) ber((kat + 6) % 7, -1);
      else if (sel + s >= K.length) ber((kat + 1) % 7);
      else vyb(sel + s);
    };
    BT.forEach((q, i) => (q.onclick = () => ber(i, Math.min(3, G[i][1].length - 1))));
    $('kzp').onclick = () => krk(-1);
    $('kda').onclick = () => krk(1);
    W.addEventListener('pointerdown', (e) => {
      x0 = e.clientX;
      s0 = sel;
      tah = false;
    });
    addEventListener('pointermove', (e) => {
      if (x0 === null) return;
      const d = e.clientX - x0;
      if (Math.abs(d) > 8) {
        tah = true;
        vyb(s0 - Math.round(d / 70));
      }
    });
    ['pointerup', 'pointercancel'].forEach((t) => addEventListener(t, () => (x0 = null)));
    W.addEventListener('keydown', (e) => {
      const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (s) {
        e.preventDefault();
        krk(s);
        K[sel].focus({ preventScroll: true });
      }
    });
    ber(1, 1);
  }
  // práce a škola v rozkládací knize
  {
    const d = (x, y, w, h, s, st = 1) =>
      (st ? `<div class="stn" style="left:${x - w / 2}px;top:${y}px;width:${w}px;height:${h * 0.45}px"></div>` : '') +
      `<div class="dil" style="left:${x - w / 2}px;top:${y - h}px;width:${w}px;height:${h}px"><svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${s}</svg></div>`;
    const E = 'stroke="#fffbe9" stroke-width="5" stroke-linejoin="round"';
    const hora = (w, h, c, pts) => `<path d="M0 ${h}${pts.map(([x, y]) => `L${x * w} ${y * h}`).join('')}L${w} ${h}Z" fill="${c}" ${E}/>`;
    const strom = (h, c) =>
      `<path d="M${h * 0.3} 0L${h * 0.52} ${h * 0.4}H${h * 0.42}L${h * 0.6} ${h * 0.82}H${h * 0.35}V${h}H${h * 0.25}V${h * 0.82}H0L${h * 0.18} ${h * 0.4}H${h * 0.08}Z" fill="${c}" ${E}/>`;
    const T = (x, y, h, c) => d(x, y, h * 0.6, h, strom(h, c));
    const text = (x, y, w, h, t, s, c) =>
      d(
        x,
        y,
        w,
        h,
        `<text x="${w / 2}" y="${h - 4}" text-anchor="middle" font-family="Alfa Slab One" font-size="${s}" fill="${c}" stroke="#fffbe9" stroke-width="12" paint-order="stroke" stroke-linejoin="round">${t}</text>`,
        0,
      );
    const rack = (x, y, h, c) =>
      d(
        x,
        y,
        92,
        h,
        `<rect x="2" y="2" width="88" height="${h - 2}" rx="6" fill="${c}" ${E}/>` +
          Array.from(
            { length: Math.floor((h - 24) / 26) },
            (_, i) =>
              `<rect x="14" y="${16 + i * 26}" width="64" height="16" rx="3" fill="#fffbe9" opacity=".92"/><circle cx="24" cy="${24 + i * 26}" r="4" fill="#f2402b"/><circle cx="36" cy="${24 + i * 26}" r="4" fill="#0c9a7b"/>`,
          ).join(''),
      );
    const mrak = (x, y, w, c) =>
      d(
        x,
        y,
        w,
        w * 0.95,
        `<path d="M${w * 0.5} ${w * 0.95}V${w * 0.4}" stroke="#141414" stroke-width="4"/><path d="M${w * 0.2} ${w * 0.5}C-${w * 0.03} ${w * 0.5} 0 ${w * 0.24} ${w * 0.22} ${w * 0.25} ${w * 0.24} 0 ${w * 0.6} -${w * 0.04} ${w * 0.66} ${w * 0.19} ${w * 0.98} ${w * 0.12} ${w * 1.04} ${w * 0.5} ${w * 0.8} ${w * 0.5}Z" fill="${c}" ${E}/>`,
        0,
      );

    const okn = (x, y, w, h, t, s = '') =>
      d(
        x,
        y,
        w,
        h,
        `<rect x="3" y="3" width="${w - 6}" height="${h - 3}" rx="10" fill="#141414" ${E}/><circle cx="22" cy="22" r="6" fill="#f2402b"/><circle cx="40" cy="22" r="6" fill="#ffc53d"/><circle cx="58" cy="22" r="6" fill="#0c9a7b"/>${s}${t ? `<text x="${w / 2}" y="${h * 0.7}" text-anchor="middle" font-family="Alfa Slab One" font-size="${h * 0.36}" fill="#a8ecc6">${t}</text>` : ''}`,
      );
    const kormidlo = (x, y, w, c) =>
      d(
        x,
        y,
        w,
        w,
        `<g transform="translate(${w / 2} ${w / 2})"><circle r="${w * 0.45}" fill="${c}" ${E}/>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M0 0V-${w * 0.36}" transform="rotate(${i * 51.4})" stroke="#fffbe9" stroke-width="${w * 0.06}" stroke-linecap="round"/>`).join('')}<circle r="${w * 0.24}" fill="none" stroke="#fffbe9" stroke-width="${w * 0.05}"/><circle r="${w * 0.07}" fill="#fffbe9"/></g>`,
      );
    const dum = (x, y, w, h, c, s = '') =>
      d(x, y, w, h, `<path d="M4 ${h}V${h * 0.36}L${w / 2} 5 ${w - 4} ${h * 0.36}V${h}Z" fill="${c}" ${E}/>${s}`);
    const valec = (x, y, w, h, c) =>
      d(
        x,
        y,
        w,
        h,
        `<path d="M4 16V${h - 14}Q${w / 2} ${h + 10} ${w - 4} ${h - 14}V16Q${w / 2} -8 4 16Z" fill="${c}" ${E}/><path d="M4 ${h * 0.36}Q${w / 2} ${h * 0.36 + 22} ${w - 4} ${h * 0.36}M4 ${h * 0.64}Q${w / 2} ${h * 0.64 + 22} ${w - 4} ${h * 0.64}" fill="none" stroke="#fffbe9" stroke-width="5"/>`,
      );
    const S = [
      mrak(80, -170, 150, '#a8ecc6') +
        mrak(355, -160, 160, '#ffc53d') +
        okn(
          215,
          40,
          350,
          230,
          '',
          [0, 1, 2, 3, 4, 5]
            .map(
              (i) =>
                `<rect x="${26 + (i % 3) * 102}" y="${48 + ((i / 3) | 0) * 82}" width="92" height="70" rx="6" fill="${['#f2402b', '#2b3fb8', '#ffc53d', '#0c9a7b', '#fffbe9', '#f2402b'][i]}"/>`,
            )
            .join(''),
        ) +
        d(
          215,
          210,
          190,
          130,
          `${[0, 1, 2, 3, 4].map((i) => `<path d="M${40 + i * 28} 0V130" stroke="#ffc53d" stroke-width="9"/>`).join('')}<rect x="14" y="16" width="162" height="98" rx="8" fill="#0c7a62" ${E}/><text x="95" y="82" text-anchor="middle" font-family="Alfa Slab One" font-size="46" fill="#fffbe9">API</text>`,
        ),
      mrak(110, -180, 190, '#ffc53d') +
        mrak(330, -140, 160, '#a8ecc6') +
        rack(60, 30, 220, '#141414') +
        rack(165, 10, 250, '#2b3fb8') +
        rack(275, 10, 190, '#0c9a7b') +
        rack(380, 30, 240, '#141414') +
        kormidlo(220, 215, 180, '#2b3fb8'),
      d(
        220,
        -90,
        430,
        190,
        hora(430, 190, '#a8ecc6', [
          [0.12, 0.6],
          [0.3, 0.3],
          [0.5, 0.6],
          [0.72, 0.25],
          [0.9, 0.6],
        ]),
      ) +
        d(
          220,
          90,
          240,
          420,
          `${[0, 1, 2].map((i) => `<path d="M${28 - i * 0} ${70 + i * 34}Q120 ${10 + i * 34} 212 ${70 + i * 34}" fill="none" stroke="#f2402b" stroke-width="9" opacity="${1 - i * 0.25}"/>`).join('')}<path d="M112 20H128V120H112Z" fill="#f2402b"/><path d="M84 420V130H104V420ZM136 420V130H156V420Z" fill="#141414" ${E}/><path d="M112 110H128V420H112Z" fill="#2b3fb8" ${E}/><path d="M58 150H182V190H58ZM58 220H182V262H58ZM66 300H174V330H66Z" fill="#fffbe9" stroke="#141414" stroke-width="5"/>`,
        ) +
        T(50, 120, 130, '#0c9a7b') +
        T(385, 130, 150, '#0c9a7b') +
        rack(90, 215, 110, '#141414') +
        kormidlo(330, 215, 100, '#2b3fb8'),
      d(
        220,
        -110,
        440,
        170,
        `<path d="M4 170L40 20H400L436 170Z" fill="#2b3fb8" ${E}/>${Array.from({ length: 44 }, (_, i) => `<circle cx="${62 + (i % 11) * 32}" cy="${48 + ((i / 11) | 0) * 30}" r="9" fill="${['#ffc53d', '#fffbe9', '#f2402b', '#a8ecc6'][(i * 7 + ((i / 11) | 0)) % 4]}"/>`).join('')}`,
      ) +
        okn(220, 20, 270, 150, 'LIVE') +
        d(
          150,
          190,
          250,
          140,
          `<path d="M8 140V8H242V140" fill="none" stroke="#fffbe9" stroke-width="13"/><path d="M8 140V8H242V140" fill="none" stroke="#141414" stroke-width="7"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${32 + i * 24} 14V136" stroke="#1414" stroke-width="3"/>`).join('')}${[0, 1, 2, 3, 4].map((i) => `<path d="M14 ${32 + i * 24}H236" stroke="#1414" stroke-width="3"/>`).join('')}`,
        ) +
        d(
          350,
          215,
          100,
          100,
          `<circle cx="50" cy="50" r="45" fill="#fffbe9" stroke="#141414" stroke-width="6"/><path d="M50 32L67 45 60 65H40L33 45Z" fill="#141414"/><path d="M50 32V8M67 45L90 36M60 65L74 86M40 65L26 86M33 45L10 36" stroke="#141414" stroke-width="5"/>`,
        ),
      dum(110, -60, 190, 190, '#ffc53d', '<path d="M40 190V120H80V190Z" fill="#141414"/><path d="M110 110H150V146H110Z" fill="#7fb8f2"/>') +
        d(
          150,
          -190,
          90,
          120,
          `<path d="M45 120V40M20 60L45 40 70 60" stroke="#141414" stroke-width="7" fill="none"/><path d="M18 30Q45 -2 72 30M30 40Q45 22 60 40" fill="none" stroke="#f2402b" stroke-width="7"/>`,
          0,
        ) +
        d(
          320,
          20,
          210,
          230,
          [90, 150, 120, 200]
            .map(
              (h, i) =>
                `<path d="M${8 + i * 50} 230V${230 - h}H${48 + i * 50}V230Z" fill="${['#f2402b', '#2b3fb8', '#0c9a7b', '#ffc53d'][i]}" ${E}/>`,
            )
            .join(''),
        ) +
        d(
          200,
          205,
          270,
          180,
          `<rect x="24" y="3" width="222" height="142" rx="10" fill="#141414" ${E}/><path d="M50 104L90 66 126 86 166 44 214 60" fill="none" stroke="#a8ecc6" stroke-width="9"/><path d="M4 148H266L250 177H20Z" fill="#ded5be" ${E}/>`,
        ),
      rack(80, -20, 270, '#141414') +
        rack(190, -40, 230, '#f2402b') +
        rack(300, -20, 290, '#141414') +
        rack(395, 10, 200, '#0c9a7b') +
        okn(215, 200, 290, 160, '&gt;_'),
      d(
        220,
        -70,
        420,
        200,
        `<path d="M4 200V80L84 20V80L164 20V80L244 20V80L324 20V80L416 40V200Z" fill="#0c7a62" ${E}/>${[0, 1, 2, 3, 4].map((i) => `<path d="M${30 + i * 78} 112H${74 + i * 78}V150H${30 + i * 78}Z" fill="#ffc53d"/>`).join('')}`,
      ) +
        okn(110, 90, 190, 130, '', `<path d="M30 60H150M30 84H110" stroke="#a8ecc6" stroke-width="8"/>`) +
        okn(335, 90, 190, 130, '', `<path d="M36 96L76 60 110 84 156 50" fill="none" stroke="#ffc53d" stroke-width="8"/>`) +
        d(
          222,
          215,
          230,
          110,
          `<path d="M115 40V70M30 110V70H200V110" fill="none" stroke="#141414" stroke-width="7"/><rect x="75" y="4" width="80" height="42" rx="6" fill="#2b3fb8" ${E}/><rect x="4" y="74" width="60" height="33" rx="6" fill="#f2402b" ${E}/><rect x="166" y="74" width="60" height="33" rx="6" fill="#f2402b" ${E}/>`,
        ),
      d(
        215,
        -30,
        390,
        260,
        `<path d="M4 260V90H120V20H270V90H386V260Z" fill="#fffbe9" stroke="#141414" stroke-width="6"/><path d="M180 34H210V54H230V84H210V104H180V84H160V54H180Z" fill="#f2402b"/>${[0, 1, 2, 5, 6, 7].map((i) => `<path d="M${24 + i * 45} 120H${52 + i * 45}V150H${24 + i * 45}ZM${24 + i * 45} 176H${52 + i * 45}V206H${24 + i * 45}Z" fill="#7fb8f2"/>`).join('')}<path d="M170 260V190H220V260Z" fill="#141414"/>`,
      ) +
        valec(90, 190, 120, 150, '#2b3fb8') +
        valec(220, 210, 120, 120, '#0c9a7b') +
        valec(350, 190, 120, 150, '#ffc53d'),
      dum(
        130,
        -60,
        230,
        230,
        '#f2402b',
        '<path d="M40 120H86V160H40ZM144 120H190V160H144Z" fill="#ffc53d"/><path d="M94 230V170H136V230Z" fill="#141414"/>',
      ) +
        d(
          350,
          10,
          110,
          280,
          `<path d="M55 4Q96 60 88 170H22Q14 60 55 4Z" fill="#fffbe9" stroke="#141414" stroke-width="6"/><circle cx="55" cy="90" r="17" fill="#2b3fb8"/><path d="M22 130L4 200H26ZM88 130L106 200H84Z" fill="#f2402b"/><path d="M34 176Q55 280 76 176Z" fill="#ffc53d"/>`,
        ) +
        T(30, 40, 110, '#0c9a7b') +
        okn(190, 205, 280, 190, '&lt;/&gt;'),
      d(
        225,
        -120,
        430,
        210,
        hora(430, 210, '#a8ecc6', [
          [0.14, 0.5],
          [0.3, 0.1],
          [0.48, 0.55],
          [0.68, 0.2],
          [0.86, 0.6],
        ]),
      ) +
        d(
          215,
          -20,
          330,
          200,
          `<path d="M4 196V84H60V30L84 4 108 30V84H226V50L246 26 266 50V84H326V196Z" fill="#ffc53d" ${E}/><path d="M146 196V150Q166 122 186 150V196Z" fill="#141414"/><path d="M76 48H92V70H76ZM30 108H48V132H30ZM88 108H106V132H88ZM226 108H244V132H226ZM282 108H300V132H282Z" fill="#141414"/>`,
        ) +
        T(30, 60, 130, '#0c9a7b') +
        T(370, 40, 150, '#0c9a7b') +
        d(
          215,
          190,
          250,
          150,
          `<rect x="3" y="3" width="244" height="120" rx="10" fill="#141414" ${E}/><path d="M24 34H110M24 58H160M44 82H140" stroke="#a8ecc6" stroke-width="9"/><path d="M95 124H155V147H95Z" fill="#141414"/>`,
        ),
    ];

    const zkr = [
      'Cloud4com, platforma',
      'Cloud4com, cloud',
      'České Radiokomunikace',
      'Livesport',
      'OSVČ, Fukjemi.cz',
      'Consovenio',
      'Kuboušek',
      'Onkologický ústav',
      'Dům dětí',
      'Škola',
    ];
    const L = [
        ...JOBS.map((j) => `<h2>${j[0]}</h2><span class="v">${j[2]}</span><p class="ro">${j[1]}</p><p>${j[3]}</p>${chips(j)}`),
        `<h2>Škola</h2><ul class="sk">${EDU.map((e) => `<li><b>${e[0]}</b>${e[1]}<br><span>${e[2]}</span></li>`).join('')}</ul>`,
      ],
      N = L.length;
    // kniha je psaná od školy po dnešek a otevírá se na konci, do minulosti se tedy listuje zpátky, zleva doprava
    $('obsah').innerHTML =
      `<div class="des"></div><div class="str l">${L[N - 1]}</div><div class="str p" style="transform:translateZ(-1px)"></div>` +
      Array.from({ length: N - 1 }, (_, i) => N - 2 - i)
        .map((k) => `<div class="list" style="--k:${k}"><div class="str p"></div><div class="str l">${L[k]}</div></div>`)
        .join('') +
      S.map((s, k) => `<div class="vyjev" style="--k:${k}">${s}</div>`).join('');
    $('tit').innerHTML =
      JOBS.map(
        (j, k) =>
          `<div class="${j[5] ? 'det' : ''}" style="--k:${k}"><h3>${j[0]}</h3><p><b>${j[1]}</b>, ${j[2]}</p><p>${j[3]}</p>${chips(j)}</div>`,
      ).join('') + `<div style="--k:9">${EDU.map((e) => `<p><b>${e[0]}</b><br>${e[1]}, ${e[2]}</p>`).join('')}</div>`;
    $('edu').innerHTML =
      `<ul>${JOBS.map((j) => `<li><b>${j[0]}</b>, ${j[1]}, ${j[2]}. ${j[3]} ${(j[5] || []).map((b) => `<b>${b[0]}:</b> ${b[1]}`).join(' ')} ${j[4].join(', ')}</li>`).join('')}${EDU.map((e) => `<li><b>${e[0]}</b>, ${e[1]}, ${e[2]}</li>`).join('')}</ul>`;
    $('zal').innerHTML = zkr.map((t) => `<button>${t}</button>`).join('');
    // podrobný popis pozice v dialogu, tlačítko je vidět jen u pozic, které ho mají
    const DET = $('detail'),
      POP = $('popis');
    let kap = 0;
    POP.onclick = () => {
      const j = JOBS[kap];
      DET.querySelector('div').innerHTML =
        `<h2 id="dnad">${j[0]}</h2><p class="v">${j[2]}</p><p class="ro">${j[1]}</p><p>${j[3]}</p>` +
        `<ul class="body">${j[5].map((b) => `<li><b>${b[0]}:</b> ${b[1]}</li>`).join('')}</ul><h3>Nástroje a technologie</h3>${chips(j)}`;
      DET.showModal();
      DET.scrollTop = 0;
    };
    DET.onclick = (e) => {
      if (e.target === DET) DET.close();
    };
    const ZB = [...$('zal').children],
      P = $('prace'),
      VY = [...document.querySelectorAll('#obsah .vyjev')],
      LI = [...document.querySelectorAll('#obsah .list')].reverse();
    ZB.forEach(
      (z, i) =>
        (z.onclick = () => scrollTo({ top: P.offsetTop + (P.offsetHeight - innerHeight) * ((i / 9 + 0.03) / 1.06), behavior: 'instant' })),
    );
    const st = (p) => {
      const q0 = Math.max(0, Math.min(1, p * 1.06 - 0.03)) * 9,
        f = Math.round(q0),
        u = Math.max(-1, Math.min(1, (q0 - f) * 2)),
        q = f + ((Math.sign(u) * Math.max(0, Math.abs(u) - 0.42)) / 0.58) * 0.5;
      P.style.setProperty('--q', q.toFixed(4));
      const i = (kap = Math.round(q));
      POP.hidden = !JOBS[i]?.[5];
      ZB.forEach((z, k) => (k === i ? z.setAttribute('aria-current', 'true') : z.removeAttribute('aria-current')));
      VY.forEach((v, k) => (v.style.display = Math.abs(q - k) < 0.6 ? '' : 'none'));
      LI.forEach((l, k) => (l.style.visibility = k > q + 1.2 || k < q - 2.2 ? 'hidden' : ''));
    };
    P.addEventListener('progress', (e) => st(e.detail));
    st(0);
    if (calm) {
      $('edu').className = 'wrap';
      $('edu').style.padding = '30px 0';
    }
  }
  // doma: pokoj, ve kterém je všechno z cesty, a skutečný terminál na monitoru
  {
    const b = (x, y, z, w, h, d, c, o = '', l = '') =>
      `<div class="b" style="--w:${w}px;--h:${h}px;--d:${d}px;--z:${z}px;--c:${c};left:${x - w / 2}px;top:${y - h}px"><i class="f">${o}</i><i class="r"></i>${l ? '<i class="l"></i>' : ''}<i class="t"></i></div>`;
    const zem = (x, z, w, d, s, y = -1) =>
      `<div class="pl" style="left:${x - w / 2}px;top:${-d / 2}px;width:${w}px;height:${d}px;transform:translate3d(0,${y}px,${z}px) rotateX(90deg);${s}"></div>`;
    const I = '#141414',
      K = '#f2402b',
      L = '#a8ecc6',
      W = '#fbf8ff',
      D = '#e0a062',
      H = '#8a5a3c',
      sk = (v, o, k = '', a = ' aria-hidden="true"') => `<div class="sk ${k}" data-v="${v}"${a}>${o}</div>`;
    const nohy = (x, z, w, d, h, c, s = 12) =>
      [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]
        .map(([a, e]) => b(x + a * (w / 2 - 8), 0, z + e * (d / 2 - 8), s, h, s, c))
        .join('');
    const okno = `<svg viewBox="0 0 170 180" width="170" height="180"><path d="M0 0H170V180H0Z" fill="#fff"/><path d="M10 10H160V170H10Z" fill="#7fb8f2"/><circle cx="118" cy="50" r="19" fill="#fff3b0"/><path d="M10 130Q50 80 92 122T160 104V170H10Z" fill="#6fbf7d"/><path d="M10 150Q70 118 160 146V170H10Z" fill="#3f8f5e"/><path d="M80 10H90V170H80ZM10 86H160V95H10Z" fill="#fff"/></svg>`;
    const led = Array.from(
      { length: 7 },
      (_, i) =>
        `<span style="position:absolute;left:9px;right:9px;top:${12 + i * 31}px;height:22px;background:#1d0f3f;border-radius:3px"></span>` +
        [0, 1, 2]
          .map(
            (k) =>
              `<span class="led" style="left:${16 + k * 13}px;top:${19 + i * 31}px;--k:${[L, K, L][k]};--t:-${(i * k * 0.37 + i * 0.2).toFixed(2)}s"></span>`,
          )
          .join(''),
    ).join('');
    // obraz: 1000 mil pěšky, krajina se posouvá a střídají se SMS
    const pas = (c, h, s, k) => {
      let q = 'M0 170';
      for (let x = 0; x <= 1440; x += 60)
        q += `L${x} ${(170 - h * (0.55 + 0.45 * Math.sin((x / 720) * 2 * Math.PI * s + k) * Math.cos((x / 720) * 2 * Math.PI * (s + 2)))).toFixed(0)}`;
      return `<svg class="pas ${k ? 'b2' : ''}" viewBox="0 0 1440 170"><path d="${q}V170Z" fill="${c}" stroke="#fffbe9" stroke-width="4"/>${
        k
          ? Array.from({ length: 24 }, (_, i) => {
              const x = (i % 12) * 60 + (i > 11 ? 720 : 0) + 20,
                y = 150 - (((i % 12) * 37) % 22);
              return `<path d="M${x} ${y - 44}l11 22h-5l9 20h-30l9-20h-5z" fill="#0c7a62"/>`;
            }).join('') + '<path d="M0 148H1440V170H0Z" fill="#ead9a8"/>'
          : ''
      }</svg>`;
    };
    const obraz = `<div class="obz">${pas('#5fae7c', 118, 3, 0)}${pas('#7fb58c', 46, 2, 1)}<svg class="walk2" viewBox="0 0 200 130" aria-hidden="true" fill="none" stroke="#031112" stroke-linecap="round" stroke-linejoin="round"><circle cx="99" cy="68" r="0"/><g  style="transform-origin:93px 84px"><path d="M93 84 95 106 94 128 100 128" stroke-width="9"/></g><g class="z" style="transform-origin:93px 84px"><path d="M93 84 95 106 94 128 100 128" stroke-width="9"/></g><path d="M93 84 97 54" stroke-width="19"/><path d="M80 80 82 52" stroke-width="17"/><path d="M99 56 112 72 126 70" stroke-width="7"/><circle cx="103" cy="33" r="10" fill="#031112" stroke-width="2"/><path d="M94 28 113 28" stroke-width="5"/><circle cx="113" cy="29" r="3" fill="#f8ffd8" stroke="none"/></svg><h4>1000 mil pěšky</h4><div class="sms" id="osms"></div></div>`;
    // tabulka na zdi
    const tabulka = (y) =>
      `<b>Odjezdy ${y}</b>` +
      RACES.filter((r) => r.y === y)
        .slice(0, 9)
        .map((r) => `<div><span>${r.d}</span><span>${r.n}</span><span>${r.k} km</span><span>${r.t === 'DNF' ? 'nedok.' : r.t}</span></div>`)
        .join('');
    // rozházené kartičky
    const vz = [
        'Batoh',
        'Spacák',
        'Lékárnička',
        'Pepřový',
        'Rolnička',
        'Buzola',
        'Trekové',
        'Čelovka',
        'Diktafon',
        'Warg Shirak',
        'Ponožky 1',
        'Sudocrem',
      ],
      MI = [
        [-262, -300, -18],
        [-222, -246, 12],
        [-268, -196, 24],
        [-196, -182, -9],
        [-142, -176, 16],
        [-88, -184, -22],
        [-34, -174, 8],
        [22, -184, -14],
        [72, -178, 20],
        [116, -216, -10],
        [140, -300, 14],
        [70, -246, -26],
      ];
    const karty = vz
      .map((n, i) => {
        const [x, z, r] = MI[i];
        return `<button class="mk" tabindex="-1" style="left:${x - 100}px;top:-138px;--tr:translate3d(0,${-144 - i * 0.35}px,${z}px) rotateX(90deg) rotateZ(${r}deg) scale(.185);transform:var(--tr)">${karta(VSE.find((q) => q.n.startsWith(n)))}</button>`;
      })
      .join('');
    // kopec na podstavci
    const HC = ['#4f8a4a', '#62a052', '#7db55c', '#9cc768', '#bdd377', '#dcd983', '#e6c46c', '#d9a257', '#c98549', '#f6f1e4'],
      HD = ['#264b2a', '#33602f', '#477138', '#5e8240', '#7c8f49', '#97944f', '#a07f3d', '#935f2d', '#7f4a24', '#b9ab92'];
    const kopec = `<div style="position:absolute;left:-45px;top:-300px;width:600px;height:600px;transform-style:preserve-3d;transform:translate3d(0,-90px,-70px) rotateX(90deg) scale3d(.29,.29,.34)">${TERRAIN.map(
      (p, i) =>
        [...(MALY ? [] : [[i * 24 + 6, HD[i]]]), [i * 24 + 15, HD[i]], [i * 24 + 24, HC[i]]]
          .map(
            ([z, c]) =>
              `<svg viewBox="${OBRYS[i].join(' ')}" style="position:absolute;left:${OBRYS[i][0]}px;top:${OBRYS[i][1]}px;width:${OBRYS[i][2]}px;height:${OBRYS[i][3]}px;overflow:visible;transform:translateZ(${z}px)"><path d="${p}" fill="${c}"/>${c === HC[i] && TRAIL[i] ? `<path d="${TRAIL[i]}" fill="none" stroke="#fff" stroke-width="12"/><path d="${TRAIL[i]}" fill="none" stroke="#e02a1f" stroke-width="6"/>` : ''}</svg>`,
          )
          .join(''),
    ).join('')}</div>`;
    // otevřená kniha na stolku
    const vst = (x, z, w, h, s) =>
      `<div style="left:${x - w / 2}px;top:${-h}px;width:${w}px;height:${h}px;transform:translate3d(0,-47px,${z}px) rotateY(-6deg)"><svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="display:block;overflow:visible">${s}</svg></div>`;
    const kniha =
      nohy(270, 215, 140, 104, 34, I, 8) +
      b(270, -34, 215, 150, 8, 114, D) +
      b(270, -42, 215, 126, 3, 84, I) +
      zem(240, 215, 58, 78, 'background:repeating-linear-gradient(#fffbe9 0 8px,#cfc6ae 8px 10px)', -46) +
      zem(300, 215, 58, 78, 'background:#fffbe9', -46) +
      `<div class="mkn">${vst(290, 196, 56, 44, '<path d="M12 40C-4 40 0 20 14 22 14 4 38 2 42 16 58 12 60 40 46 40Z" fill="#ffc53d" stroke="#fffbe9" stroke-width="3"/>')}${vst(284, 212, 16, 46, '<rect width="16" height="46" rx="2" fill="#141414"/><path d="M3 8H13M3 16H13M3 24H13M3 32H13" stroke="#a8ecc6" stroke-width="3"/>')}${vst(304, 214, 16, 38, '<rect width="16" height="38" rx="2" fill="#f2402b"/><path d="M3 8H13M3 16H13M3 24H13" stroke="#fffbe9" stroke-width="3"/>')}${vst(294, 232, 34, 20, '<rect width="34" height="20" rx="2" fill="#2b3fb8"/><path d="M5 8H22M5 13H16" stroke="#fffbe9" stroke-width="3"/>')}</div>`;
    const MW = 250,
      MH = 150;
    $('pokoj').innerHTML = [
      b(0, 22, 0, 720, 22, 720, '#d9945a'),
      zem(0, 0, 720, 720, 'background:repeating-linear-gradient(90deg,#c98449 0 3px,#0000 3px 72px),#e8ab70'),
      b(0, 0, -370, 720, 490, 20, '#fff6da'),
      b(-370, 0, -10, 20, 490, 740, '#f7dfa6'),
      b(0, 0, -356, 700, 16, 8, W),
      zem(
        60,
        130,
        400,
        310,
        `border-radius:50%;background:radial-gradient(#f2402b 0 38%,${W} 38% 45%,${K} 45% 62%,${W} 62% 69%,#f2402b 69%)`,
      ),
      sk(
        'karty',
        zem(-60, -235, 480, 220, 'opacity:.2;background:#141414') +
          nohy(-60, -250, 460, 200, 128, W) +
          b(-60, -128, -250, 480, 14, 216, W) +
          b(-60, -142, -262, 120, 6, 38, '#ded5be') +
          b(-236, -142, -330, 30, 34, 30, L) +
          b(
            124,
            -142,
            -334,
            46,
            62,
            14,
            K,
            '<span style="position:absolute;inset:6px;background:#fbf8ff url(assets/img/petr.jpg) center/cover"></span>',
          ) +
          karty,
      ),
      sk(
        'monitor',
        b(-60, -142, -322, 70, 8, 44, I) +
          b(-60, -150, -328, 16, 30, 12, I) +
          b(
            -60,
            -172,
            -316,
            MW + 14,
            MH + 14,
            14,
            '#2b2a2a',
            `<div style="position:absolute;left:7px;top:7px;width:${MW}px;height:${MH}px;overflow:hidden;background:#0a1710" id="mon"><div id="mini"></div></div>`,
          ),
      ),
      sk(
        'uvod',
        b(-60, -62, -84, 96, 14, 90, K) + b(-60, -76, -44, 96, 90, 12, K) + b(-60, 0, -84, 14, 62, 14, I) + b(-60, 0, -84, 80, 8, 80, I),
        'zidle',
      ),
      sk(
        'tabule',
        b(18, -344, -352, 232, 132, 14, I) +
          `<div class="mt pl" id="mt" style="left:-93px;top:-471px;transform:translateZ(-344px) scale(.336)"></div>`,
      ),
      sk(
        'uvod',
        b(285, 0, -300, 110, 240, 110, I, led) +
          b(285, -240, -300, 60, 28, 50, L) +
          b(278, -268, -300, 8, 40, 8, '#3f8f5e') +
          b(294, -268, -296, 8, 56, 8, '#3f8f5e') +
          b(286, -300, -298, 34, 14, 30, '#6fbf7d'),
      ),
      `<div class="pl" style="left:165px;top:-450px;transform:translateZ(-358px)">${okno}</div>`,
      b(-225, -250, -335, 240, 10, 50, D),
      ...[
        [I, 54],
        [K, 44],
        [L, 58],
        [W, 48],
        ['#7fb8f2', 52],
        [I, 40],
        [K, 56],
      ].map(([c, h], i) => b(-322 + i * 19, -260, -335, 15, h, 36, c)),
      b(-150, -260, -335, 44, 36, 36, '#6fbf7d'),
      sk(
        'obraz',
        `<div class="pl" style="left:-180px;top:-365px;transform:translateX(-357px) rotateY(90deg);border:9px solid ${I};box-sizing:content-box;width:360px;height:230px"></div><div class="pl" style="left:9px;top:-356px;width:360px;height:230px;transform-origin:0 0;transform:translate3d(-365px,0,180px) rotateY(90deg) scale(.4)">${obraz}</div>`,
      ),
      sk(
        'batoh',
        b(-300, 0, 170, 80, 110, 70, K) +
          b(-300, -104, 170, 84, 26, 74, I) +
          b(-300, -130, 170, 100, 28, 30, L, '', 'l') +
          b(-252, -16, 170, 20, 52, 50, '#e2523c') +
          b(-300, 0, 265, 64, 18, 26, H) +
          b(-318, -18, 265, 28, 30, 26, H) +
          b(-300, 0, 305, 64, 18, 26, H) +
          b(-318, -18, 305, 28, 30, 26, H),
      ),
      sk(
        'kopec',
        b(
          255,
          0,
          -70,
          184,
          90,
          184,
          W,
          '<span style="position:absolute;left:0;right:0;top:30px;text-align:center;font:400 22px/1 \'Alfa Slab One\',serif;color:#cf2c19">80 km</span>',
        ) + kopec,
      ),
      sk('kniha', kniha),
      `<div id="misto" style="position:absolute;left:60px;top:-200px;width:1px;height:200px;transform:translateZ(130px)"></div>`,
    ].join('');
    // pohledy: střed, natočení, velikost věci, popis, cíl na cestě
    const M = {
      obraz: [-357, -241, 0, -90, -1, 384, 252, 'Obraz', '1000 mil', '#mile'],
      monitor: [-60, -254, -308, 0, -2, 264, 164, 'Monitor', '', ''],
      karty: [-60, -143, -232, -3, -62, 470, 180, 'Kartičky', 'Celý balíček', '#vybaveni'],
      tabule: [18, -410, -344, 0, -1, 238, 138, 'Tabule', 'Všechny závody', '#zavody'],
      kniha: [270, -62, 215, -14, -34, 176, 130, 'Kniha', 'Celá kniha', '#prace'],
      kopec: [255, -118, -70, -42, -32, 280, 220, 'Kopec', 'Na kopec', '#rekord'],
      pes: [60, -60, 130, -36, -22, 330, 250, 'Pes', '', ''],
    };
    const R = $('pokoj'),
      SC = $('scena');
    let vv = 'uvod',
      casy = 0;
    const rozmer = () => {
      const w = SC.clientWidth,
        h = SC.clientHeight,
        uz = w < 760,
        s = uz ? Math.min(w / 1010, (h - 250) / 900) : Math.min(w / 1180, h / 985);
      const vedle = !uz && w < 1180; // místo pro odkazy vlevo
      R.style.setProperty('--s', vedle ? s * 0.84 : s);
      R.style.setProperty('--px', uz ? '50%' : vedle ? '60%' : '57%');
      R.style.setProperty('--py', uz ? '53%' : '54%');
      const m = M[vv];
      ['--cx', '--cy', '--cz', '--ry', '--rx'].forEach((k, i) => (m ? R.style.setProperty(k, m[i]) : R.style.removeProperty(k)));
      const sir = (o, v) => Math.min((w * (uz ? 0.95 : 0.74)) / o, ((h - (uz ? 230 : 150)) * (uz ? 0.95 : 1)) / v);
      if (m) R.style.setProperty('--zo', sir(m[5], m[6]) / s);
      else R.style.removeProperty('--zo');
    };
    // terminál leží přesně na monitoru, ale mimo 3D, aby byl ostrý a dalo se do něj psát
    const nasad = (do_ = performance.now() + 2200) => {
      if (vv !== 'monitor') return;
      if (performance.now() < do_) requestAnimationFrame(() => nasad(do_));
      const t = $('term'),
        r = $('mon').getBoundingClientRect(),
        o = SC.getBoundingClientRect();
      t.style.left = r.left - o.left + 'px';
      t.style.top = r.top - o.top + 'px';
      t.style.width = r.width + 'px';
      t.style.height = r.height + 'px';
      if (!t.classList.contains('je')) {
        t.classList.add('je');
        $('vyp').scrollTop = 1e6;
      }
    };
    const sms = () => {
        const s = SMS[casy % SMS.length];
        $('osms').innerHTML = `<b>${s[1]} ${s[2]}</b>${s[6]}`;
      },
      tb = () => {
        $('mt').innerHTML = tabulka([2024, 2023, 2022, 2021][casy % 4]);
      };
    sms();
    tb();
    if (!calm)
      setInterval(() => {
        if (SC.classList.contains('mimo')) return;
        casy++;
        sms();
        if (casy % 2) tb();
      }, 4500);
    const ukaz = (v) => {
      vv = v === vv ? 'uvod' : v;
      R.dataset.v = vv;
      $('term').inert = vv !== 'monitor';
      $('term').classList.remove('je');
      document.querySelectorAll('.mk').forEach((k) => (k.style.transform = 'var(--tr)'));
      rozmer();
      panel();
      if (vv === 'monitor')
        setTimeout(
          () => {
            if (vv !== 'monitor') return;
            nasad();
            if (matchMedia('(hover:hover)').matches) $('cmd').focus({ preventScroll: true });
          },
          calm ? 0 : 1250,
        );
    };
    const panel = () => {
      const m = M[vv];
      $('pan').innerHTML =
        vv === 'uvod'
          ? Object.keys(M)
              .map((k) => `<button class="tl" data-k="${k}">${M[k][7]}</button>`)
              .join('')
          : (vv === 'monitor'
              ? ['kdo', 'zavody', '1000', 'prace', 'pomoc'].map((c) => `<button class="tl" data-c="${c}">${c}</button>`).join('')
              : '') +
            (m[9] ? `<a class="tl" href="${m[9]}">${m[8]}</a>` : '') +
            (vv === 'pes' ? '<button class="tl" data-p="1">Změnit pózu</button>' : '') +
            '<button class="tl sv" data-k="uvod">Zpět do pokoje</button>';
    };
    $('pan').onclick = (e) => {
      const q = e.target.closest('button');
      if (!q) return;
      if (q.dataset.k) {
        ukaz(q.dataset.k);
        $('pan').querySelector('.sv,button').focus({ preventScroll: true });
      } else if (q.dataset.c) napis(q.dataset.c);
      else hop();
    };
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && vv !== 'uvod') ukaz('uvod');
    });
    addEventListener('resize', () => {
      rozmer();
      if (vv === 'monitor') nasad();
    });
    R.querySelectorAll('.sk').forEach((x) =>
      x.addEventListener('click', (e) => {
        const k = e.target.closest('.mk'),
          v = x.dataset.v;
        if (vv === 'karty' && k) {
          const on = k.style.transform !== 'var(--tr)';
          R.querySelectorAll('.mk').forEach((q) => (q.style.transform = 'var(--tr)'));
          if (!on)
            k.style.transform = 'translate3d(' + (-60 - parseFloat(k.style.left) - 100) + 'px,-245px,-200px) rotateX(60deg) scale(.52)';
          return;
        }
        if (v === vv || v === 'uvod') return;
        ukaz(v === 'batoh' ? 'karty' : v);
      }),
    );
    const hop = () => document.querySelector('#kontakt .pes3').dispatchEvent(new CustomEvent('pes'));
    const log = $('log'),
      cmd = $('cmd'),
      esc = (s) => s.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'),
      out = (h) => log.insertAdjacentHTML('beforeend', `<p>${h}</p>`),
      dol = () => {
        $('vyp').scrollTop = 1e6;
        $('mini').innerHTML = log.innerHTML.replace(/<a [^>]*>|<\/a>/g, '') + '<p>petr:~$ </p>';
      };
    const C = {
      pomoc: () => 'Umím: <b>kdo, zavody, rekord, 1000, vybaveni, prace, skoly, kontakt, pes, noc, zpet, vycisti</b>',
      kdo: () => '<b>Petr Fuk</b>\nDogtrekkař a DevOpsák.\nOsobní rekord 80 km za 14:54.',
      zavody: () =>
        `<b>${RACES.length} závodů, ${km} km, ${up} m převýšení</b>\n` +
        RACES.slice(0, 5)
          .map((r) => `${r.k} km  ${esc(r.n)}`)
          .join('\n') +
        '\n<a href="#zavody">Celá tabule</a>',
      rekord: () => '<b>80 km za 14:54:00</b>\nValašská vlčica, 26.10.2024\n<a href="#rekord">Na kopec</a>',
      1000: () =>
        '<b>1000 mil pěšky, trasa Sever, #96</b>\nOd 5. 7. do 4. 8. 2026 s 10,4 kg na zádech.\nPoslední SMS: Finish!\n<a href="#mile">Celá cesta</a>',
      vybaveni: () => G.map((g) => `${g[0]}: ${kg(suma(g))}`).join('\n') + '\n<a href="#vybaveni">Balíček karet</a>',
      prace: () =>
        JOBS.slice(0, 4)
          .map((j) => `<b>${j[0]}</b>, ${j[1]}`)
          .join('\n') + '\n<a href="#prace">Celá kniha</a>',
      skoly: () => EDU.map((e) => `<b>${e[0]}</b>, ${e[2]}`).join('\n'),
      kontakt: () =>
        '<a href="mailto:' +
        EMAIL +
        '">' +
        EMAIL +
        '</a>\n<a href="https://github.com/FukjemiCZ">GitHub</a>  <a href="https://cz.linkedin.com/in/petrfuk">LinkedIn</a>  <a href="https://www.instagram.com/petr_fukjemi">Instagram</a>',
      pes: () => {
        setTimeout(() => {
          ukaz('pes');
          hop();
        }, 500);
        return 'Haf!';
      },
      zpet: () => {
        ukaz('uvod');
        return 'Zpět v pokoji.';
      },
      noc: () => {
        $('noc').click();
        return document.querySelector('#noc[aria-pressed=true]') ? 'Tma jako v pytli.' : 'Dobré ráno.';
      },
    };
    const run = (t) => {
      const k = t
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      if (k === 'vycisti') {
        log.innerHTML = '';
        return;
      }
      out('petr:~$ ' + esc(t));
      if (k) out(Object.hasOwn(C, k) ? C[k]() : `Příkaz ${esc(t)} neznám. Zkus <b>pomoc</b>.`);
      dol();
    };
    $('form').onsubmit = (e) => {
      e.preventDefault();
      run(cmd.value);
      cmd.value = '';
      dol();
    };
    $('vyp').addEventListener('click', (e) => {
      if (vv === 'monitor' && !e.target.closest('a') && !String(getSelection())) cmd.focus({ preventScroll: true });
    });
    let pise = 0;
    const napis = (t) => {
      clearTimeout(pise);
      if (calm) {
        run(t);
        return;
      }
      let i = 0;
      const s = () => {
        cmd.value = t.slice(0, ++i);
        pise = setTimeout(
          i < t.length
            ? s
            : () => {
                run(t);
                cmd.value = '';
              },
          i < t.length ? 75 : 240,
        );
      };
      cmd.value = '';
      s();
    };
    $('term').inert = true;
    rozmer();
    panel();
    run('kdo');
  }

  // kopec: největší velikost, při které se v žádném natočení nedotkne textů
  {
    const m = $('model'),
      O = m.parentElement.parentElement,
      st = m.style;
    let U;
    const zmer = () => {
      const k = m.querySelectorAll('.vrch>path:first-child'),
        L = [...k, ...m.querySelectorAll('.pin b')],
        o = O.getBoundingClientRect();
      U = L.map(() => [1e9, 1e9, -1e9, -1e9]);
      st.setProperty('--s', 1);
      st.setProperty('--kx', '0px');
      st.setProperty('--ky', '0px');
      for (const p of calm ? [0.6] : [0, 0.2, 0.4, 0.6, 0.8, 1])
        for (const x of calm ? [0.0] : [-1, 0, 1]) {
          st.setProperty('--p', p);
          st.setProperty('--mx', x);
          L.forEach((e, i) => {
            const r = e.getBoundingClientRect(),
              u = U[i];
            u[0] = Math.min(u[0], r.left - o.left);
            u[1] = Math.min(u[1], r.top - o.top);
            u[2] = Math.max(u[2], r.right - o.left);
            u[3] = Math.max(u[3], r.bottom - o.top);
            u.k = i < k.length;
          });
        }
      st.removeProperty('--p');
      st.removeProperty('--mx');
    };
    const vsad = () => {
      zmer();
      const o = O.getBoundingClientRect(),
        W = o.width,
        G = o.height - (innerWidth < 700 ? 120 : 128),
        R = document.createRange(),
        T = [...document.querySelectorAll('.rek h1,.rek p,.rek .velke')].map((e) => {
          R.selectNodeContents(e);
          const r = R.getBoundingClientRect();
          return [r.left - o.left - 22, r.top - o.top - 14, r.right - o.left + 22, r.bottom - o.top + 14];
        }),
        N = [W - (innerWidth < 700 ? 104 : 150), 0, W, 68];
      const dno = Math.max(...U.filter((u) => u.k).map((u) => u[3])),
        L = Math.min(...U.map((u) => u[0])),
        P = Math.max(...U.filter((u) => u.k).map((u) => u[2])),
        V = Math.max(...U.filter((u) => !u.k).map((u) => u[2])),
        H = Math.min(...U.map((u) => u[1]));
      for (let s = 0.95; s > 0.2; s -= 0.02) {
        const y = G - dno * s;
        if (y + H * s < 10) continue;
        for (let q = 0; q <= 16; q++) {
          const x = W * (0.5 + (q % 2 ? 1 : -1) * Math.ceil(q / 2) * 0.025 + (W > 900 ? 0.14 : 0));
          if (x + P * s > W * 1.03 || x + V * s > W - 8 || x + L * s < -W * 0.03) continue;
          if (
            U.every((u) => [...T, N].every((t) => x + u[0] * s > t[2] || x + u[2] * s < t[0] || y + u[1] * s > t[3] || y + u[3] * s < t[1]))
          ) {
            st.setProperty('--s', s);
            st.setProperty('--kx', x + 'px');
            st.setProperty('--ky', y + 'px');
            return;
          }
        }
      }
      st.setProperty('--s', 0.3);
      st.setProperty('--kx', '60%');
      st.setProperty('--ky', '62%');
    };
    let c;
    vsad();
    document.fonts.ready.then(vsad);
    addEventListener('resize', () => {
      clearTimeout(c);
      c = setTimeout(vsad, 120);
    });
  }

  // pes na trase: mezi zastávkami běží podle posunu stránky, políčko mění po 26 px
  $('bezec').innerHTML = pes(0);
  const F = $('bezec').firstChild,
    A = [...document.querySelectorAll('#trasa a')],
    SE = A.map((a) => $(a.hash.slice(1)));
  let sy = scrollY,
    fr = -1;
  const bez2 = () => {
    const y = scrollY,
      end = document.documentElement.scrollHeight - innerHeight,
      m = SE.map((s, i) => (i === SE.length - 1 ? end : Math.min(end, s.getBoundingClientRect().top + y)));
    m[0] = 0;
    let i = 0;
    while (i < SE.length - 2 && y >= m[i + 1] - 2) i++;
    const t = Math.min(1, (i + Math.max(0, Math.min(1, (y - m[i]) / Math.max(1, m[i + 1] - m[i])))) / (SE.length - 1));
    $('dr').style.setProperty('--t', t.toFixed(4));
    $('bezec').style.opacity = y < m[1] - innerHeight * 0.5 || y > end - innerHeight * 0.5 ? 0 : 1;
    if (y !== sy) $('bezec').style.setProperty('--smer', y < sy ? -1 : 1);
    sy = y;
    const k = calm ? 3 : Math.floor(y / 26) % 12;
    if (k !== fr) {
      fr = k;
      F.style.setProperty('--f', k);
    }
    const c = y > end - 4 || SE.at(-1).getBoundingClientRect().top < innerHeight / 2 ? SE.length - 1 : i;
    A.forEach((a, j) => (j === c ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  };
  addEventListener('scroll', bez2, { passive: true });
  addEventListener('resize', bez2);
  bez2();
  // živý pes doma drží místo na koberci, i když se pokoj natáčí nebo přibližuje
  {
    const p = document.querySelector('#kontakt .pes3'),
      sc = p.parentNode;
    let jede = 0;
    const drz = () => {
      if (!jede) return;
      const m = $('misto').getBoundingClientRect(),
        o = sc.getBoundingClientRect(),
        v = m.height * 2.02;
      p.style.width = v + 'px';
      p.style.transform = `translate(${m.left - o.left - v / 2}px,${m.bottom - o.top - v * 0.843}px)`;
      requestAnimationFrame(drz);
    };
    new IntersectionObserver(
      (l) => {
        const b = l.at(-1).isIntersecting;
        if (b && !jede) {
          jede = 1;
          drz();
        } else if (!b) jede = 0;
      },
      { rootMargin: '20%' },
    ).observe(sc);
  }
  // scény mimo obrazovku prohlížeč nevykresluje
  const io = new IntersectionObserver((l) => l.forEach((e) => e.target.classList.toggle('mimo', !e.isIntersecting)), {
    rootMargin: MALY ? '8%' : '35%',
  });
  document.querySelectorAll('.kraj,.stage,.vejir,.stul,#kontakt .scena').forEach((x) => {
    x.classList.add('mimo');
    io.observe(x);
  });
}
