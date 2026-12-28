'use strict';
{
/* Regras do cálculo. São os mesmos valores da versão original. */
const K = 4.5159;        // fator da fórmula
const CABECA = 1.6;      // m
const LIMITE = 40;       // kgf, a partir daqui é FSI
/* Segundo critério, só gera alerta. Não muda a classificação da fórmula. */
const LIMITE_J = 40;     // joules
const G = 9.80665;

const OBJETOS = [['Parafuso M20', .3], ['Capacete', .4], ['Trena', .5], ['Chave combinada', 1], ['Marreta', 2], ['Lixadeira', 4.5], ['Braçadeira de andaime', 1.2], ['Tubo de andaime 3 m', 12], ['Talha manual', 25]]
  .sort((a, b) => a[1] - b[1]);

const $ = id => document.getElementById(id);
const demo = document.documentElement.classList.contains('demo');
const calmo = matchMedia('(prefers-reduced-motion:reduce)');
const n = (v, c = 2) => v.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
const nn = v => v.toLocaleString('pt-BR', { maximumFractionDigits: 2, useGrouping: false });
/* Chaves próprias: outros apps no mesmo endereço do GitHub dividem este armazenamento. */
const guarda = {
  le(k, p) { try { return JSON.parse(localStorage.getItem('fsi:' + k)) ?? p } catch { return p } },
  poe(k, v) { try { localStorage.setItem('fsi:' + k, JSON.stringify(v)); return true } catch { return false } }
};

/* Aceita 2,5 e 2.5. Vazio vale 0. Devolve null se não for um número válido. */
function numero(t) {
  t = t.trim().replace(/\s/g, '');
  if (!t) return 0;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  return /^(\d+\.?\d*|\.\d+)$/.test(t) && +t <= 1e6 ? +t : null;
}

function calcular(m, h) {
  const ef = Math.max(0, h - CABECA), f = K * m * Math.sqrt(ef), j = m * G * ef;
  let e = 'ok';
  if (!(m > 0 && h > 0)) e = 'vazio';
  else if (f >= LIMITE) e = 'fsi';
  else if (h <= CABECA || j >= LIMITE_J) e = 'alerta';
  return { m, h, ef, f, j, e, v: Math.sqrt(2 * G * ef), t: Math.sqrt(2 * ef / G), hLim: m > 0 ? CABECA + (LIMITE / (K * m)) ** 2 : Infinity, mLim: ef > 0 ? LIMITE / (K * Math.sqrt(ef)) : Infinity };
}
/* 39,996 não pode aparecer como 40,00 e "NÃO FSI". */
const forca = f => n(f < LIMITE ? Math.min(f, 39.99) : f);
const ROTULO = { vazio: 'Informe massa e altura', fsi: 'Acidente fatal ou incapacitante', alerta: 'NÃO FSI pela fórmula, mas exige atenção', ok: 'NÃO FSI' };

/* ---------- Cena ---------- */
const svg = $('svg'), alca = $('alca');
let L = 0, A = 0, topo = 6, arrastando = false, caindo = 0, atual = calcular(0, 0), antes = '';
const CHAO = 20, HOMEM = 50, MARGEM = 26;
const escala = h => [6, 12, 25, 50, 100, 200, 500, 1000].find(t => h * 1.12 <= t) || h * 1.2;
/* O trabalhador tem tamanho fixo; acima da cabeça a escala é linear. */
const y = h => h <= CABECA ? A - CHAO - h / CABECA * HOMEM : A - CHAO - HOMEM - (h - CABECA) / (topo - CABECA) * (A - CHAO - HOMEM - MARGEM);
const altDe = py => { const b = A - CHAO - HOMEM; return py > b ? Math.max(0, (A - CHAO - py) / HOMEM * CABECA) : Math.min(topo, CABECA + (b - py) / (b - MARGEM) * (topo - CABECA)) };
const cx = () => Math.round(L * .4);
const raio = m => m > 0 ? Math.max(9, Math.min(26, 11 * Math.cbrt(m))) : 11;

function desenhar(py) {
  if (!L) return;
  const { m, h, hLim, e } = atual, x = cx(), r = raio(m), yh = y(h), oy = (py ?? yh - r);
  let s = '';
  if (m > 0) {
    const yl = hLim <= topo ? y(hLim) : 0;
    s += `<rect width="${L}" height="${yl}" fill="var(--vermelho)"/>`;
    s += yl > 0 ? `<line x2="${L}" y1="${yl}" y2="${yl}" stroke="#fff" stroke-width="2" stroke-dasharray="8 6"/><text x="${L - 14}" y="${yl + 18}" text-anchor="end" font-weight="600">FSI acima de ${n(hLim, 1)} m</text>`
      : `<text x="${L - 14}" y="18" text-anchor="end" font-weight="600">FSI só acima de ${n(hLim, 0)} m</text>`;
  }
  const passo = topo <= 6 ? 1 : topo <= 12 ? 2 : topo <= 25 ? 5 : topo <= 50 ? 10 : topo <= 100 ? 20 : topo / 5;
  for (let i = passo; i <= topo; i += passo) if (i > CABECA + (topo - CABECA) * .07) s += `<path d="M0 ${y(i)}h10" stroke="#fff" stroke-width="2"/><text x="15" y="${y(i) + 5}">${nn(i)} m</text>`;
  s += `<path d="M0 ${y(CABECA)}h10" stroke="#fff" stroke-width="2"/><text x="15" y="${y(CABECA) + 5}">1,6 m</text>`;
  /* torre e plataforma */
  const a = x + 34, b = x + 66, base = A - CHAO;
  if (h > 0) {
    let br = '';
    for (let q = base, k = 0; q > yh + 6 && k < 40; q -= 32, k++) { const p = Math.max(yh, q - 32); br += k % 2 ? `M${b} ${q}L${a} ${p}` : `M${a} ${q}L${b} ${p}` }
    s += `<path d="${br}" stroke="#ffffff70" stroke-width="2" fill="none"/><path d="M${a} ${base}V${yh}M${b} ${base}V${yh}" stroke="#fff" stroke-width="4"/><path d="M${x + (py == null ? -20 : 20)} ${yh + 3}H${b + 8}" stroke="var(--ambar)" stroke-width="6"/>`;
    s += `<path d="M${x} ${oy + r + 8}V${y(CABECA) - 4}" stroke="#ffffff80" stroke-width="2" stroke-dasharray="2 6"/>`;
  }
  s += `<rect y="${base}" width="${L}" height="${CHAO}" fill="var(--fundo)"/>`;
  /* trabalhador: pés no chão, topo do capacete em 1,6 m */
  s += `<g transform="translate(${x} ${base})"><path d="M-6 -20L-7 -1M6 -20L7 -1" stroke="#062b35" stroke-width="7" stroke-linecap="round"/><path d="M-11 -31L-14 -18M11 -31L14 -18" stroke="#e8a83a" stroke-width="5" stroke-linecap="round"/><rect x="-10" y="-35" width="20" height="19" rx="4" fill="#f07a13"/><path d="M-5 -35V-16M5 -35V-16M-10 -23H10" stroke="#f4f7c8" stroke-width="3"/><circle cy="-41" r="6.5" fill="#c98a5c"/><path d="M-10 -42H10M-8 -43A8 7.5 0 0 1 8 -43Z" fill="#fff" stroke="#fff" stroke-width="2"/></g>`;
  /* porca sextavada */
  const hx = q => Array.from({ length: 6 }, (_, i) => `${x + q * Math.cos(i * Math.PI / 3)},${oy + q * .9 * Math.sin(i * Math.PI / 3)}`).join(' ');
  s += `<g opacity="${m > 0 ? 1 : .5}"><polygon points="${hx(r)}" fill="#dfe6e6" stroke="#0b2d36" stroke-width="2"/><circle cx="${x}" cy="${oy}" r="${r * .46}" fill="#0b2d36"/></g>`;
  if (m > 0 && py == null) s += `<text x="${x - r - 10}" y="${oy + 5}" text-anchor="end" font-weight="600" font-size="17" stroke="#0b2d36" stroke-width="4" paint-order="stroke" stroke-linejoin="round">${nn(m)} kg</text>`;
  if (py == null) s += `<path d="M${x - 5} ${oy - r - 5}l5 -5l5 5" stroke="#fff" stroke-width="2.5" fill="none"/>`;
  s += '<circle id="onda" fill="none" stroke="#fff" stroke-width="4" opacity="0"/>';
  svg.innerHTML = `<g fill="#fff" font-size="14" font-family="Barlow,sans-serif">${s}</g>`;
  if (py == null) alca.style.transform = `translate(${x}px,${oy}px)`;
}

function soltar() {
  if (caindo || atual.ef <= 0) return;
  const r = raio(atual.m), de = y(atual.h) - r, ate = y(CABECA) - r, ms = Math.max(250, Math.min(2500, atual.t * 1000));
  if (calmo.matches) return aviso(`Queda de ${n(atual.t, 1)} s até a cabeça, a ${n(atual.v * 3.6, 0)} km/h`);
  $('soltar').disabled = true;
  const t0 = performance.now();
  const q = t => {
    const p = Math.min(1, Math.max(0, (t - t0) / ms));
    desenhar(de + (ate - de) * p * p);
    if (p < 1) return caindo = requestAnimationFrame(q);
    navigator.vibrate?.(atual.e === 'fsi' ? [120, 60, 200] : 60);
    const o = $('onda'); o.setAttribute('cx', cx()); o.setAttribute('cy', ate + r);
    o.animate([{ r: '4px', opacity: 1 }, { r: atual.e === 'fsi' ? '90px' : '40px', opacity: 0 }], { duration: 550, easing: 'ease-out' });
    setTimeout(() => { caindo = 0; $('soltar').disabled = atual.ef <= 0; desenhar() }, 650);
  };
  caindo = requestAnimationFrame(q);
}
function parar() { if (caindo) { cancelAnimationFrame(caindo); caindo = 0 } }

/* ---------- Atualização ---------- */
let anuncioT, salvaT;
function atualizar() {
  const m = numero($('massa').value), h = numero($('altura').value), ruim = m === null || h === null;
  $('massa').classList.toggle('ruim', m === null); $('altura').classList.toggle('ruim', h === null);
  $('erro').hidden = !ruim; if (ruim) $('erro').textContent = 'Use só números positivos, como 2,5.';
  parar();
  const c = atual = calcular(m || 0, h || 0);
  if (ruim) c.e = 'vazio';
  $('forca').textContent = c.e === 'vazio' ? '0,00' : forca(c.f);
  $('status').textContent = ROTULO[c.e];
  $('veredito').dataset.e = c.e;
  $('barra').style.transform = `scaleX(${c.e === 'vazio' ? 0 : Math.min(1, c.f / (2 * LIMITE))})`;
  const av = textoAlerta(c);
  $('aviso').hidden = !av; $('aviso').textContent = av;
  $('detalhes').hidden = c.e === 'vazio';
  $('soltar').disabled = c.ef <= 0 || c.e === 'vazio';
  /* abaixo de 1,6 m a fórmula não mede: melhor n/d do que um zero que parece seguro */
  $('vel').textContent = c.ef ? n(c.v * 3.6, 0) + ' km/h' : 'n/d'; $('ene').textContent = c.ef ? n(c.j, 0) + ' J' : 'n/d'; $('tem').textContent = c.ef ? n(c.t, 1) + ' s' : 'n/d';
  /* arredonda para baixo: o limite informado nunca pode ser otimista */
  const chao = v => n(Math.floor(v * 100) / 100);
  $('limites').textContent = `Com ${nn(c.m)} kg, vira FSI a partir de ${chao(c.hLim)} m.` + (c.ef > 0 ? ` A ${nn(c.h)} m, a partir de ${chao(c.mLim)} kg.` : '');
  for (const b of $('chips').children) b.setAttribute('aria-pressed', +b.dataset.m === c.m);
  if (!arrastando) topo = escala(c.h);
  alca.setAttribute('aria-valuemax', topo); alca.setAttribute('aria-valuenow', c.h); alca.setAttribute('aria-valuetext', nn(c.h) + ' metros');
  if (antes && antes !== 'fsi' && c.e === 'fsi') navigator.vibrate?.(80);
  antes = c.e;
  desenhar();
  clearTimeout(anuncioT); anuncioT = setTimeout(() => $('anuncio').textContent = c.e === 'vazio' ? '' : `${forca(c.f)} quilogramas-força. ${ROTULO[c.e]}`, 700);
  clearTimeout(salvaT); salvaT = setTimeout(() => guarda.poe('rascunho', [$('massa').value, $('altura').value]), 300);
}
const por = (id, v) => { $(id).value = v ? nn(v) : ''; atualizar() };

/* junta várias teclas ou movimentos num só desenho por quadro */
let quadro = 0;
const logo = () => { quadro ||= requestAnimationFrame(() => { quadro = 0; atualizar() }) };
$('massa').oninput = $('altura').oninput = logo;
for (const id of ['massa', 'altura']) $(id).onfocus = e => e.target.select();

for (const b of document.querySelectorAll('[data-alvo]')) {
  let t;
  const da = () => {
    const id = b.dataset.alvo, v = numero($(id).value) || 0, d = +b.dataset.d;
    const ref = d < 0 ? v - 1e-9 : v, p = id === 'altura' ? .5 : ref < 1 ? .1 : ref < 10 ? .5 : ref < 50 ? 1 : 5;
    por(id, Math.max(0, Math.round((v + d * p) * 100) / 100));
  };
  const para = () => clearTimeout(t);
  b.onclick = e => { if (!b.segurou) da(); b.segurou = false };
  b.onpointerdown = () => { b.segurou = false; t = setTimeout(function r() { b.segurou = true; da(); t = setTimeout(r, 90) }, 420) };
  b.onpointerup = para; b.onpointerleave = b.onpointercancel = () => { para(); b.segurou = false };
  b.oncontextmenu = e => e.preventDefault();
}

for (const [nome, m] of OBJETOS) {
  const b = document.createElement('button');
  b.textContent = `${nome}, ${nn(m)} kg`; b.dataset.m = m;
  b.onclick = () => { $('nome').value = nome; por('massa', m) };
  $('chips').append(b);
}

let desvio = 0;
alca.onpointerdown = e => { if (caindo) return; arrastando = true; alca.setPointerCapture(e.pointerId); desvio = e.clientY - svg.getBoundingClientRect().top - y(atual.h) };
alca.onpointermove = e => {
  if (!arrastando) return;
  const h = altDe(e.clientY - svg.getBoundingClientRect().top - desvio), p = topo <= 12 ? .1 : topo <= 50 ? .5 : 1;
  $('altura').value = nn(Math.round(h / p) * p) || '0'; logo();
};
alca.onpointerup = alca.onpointercancel = () => { if (arrastando) { arrastando = false; atualizar() } };
alca.onkeydown = e => {
  const d = { ArrowUp: .5, ArrowRight: .5, ArrowDown: -.5, ArrowLeft: -.5, PageUp: 5, PageDown: -5 }[e.key];
  if (d) { e.preventDefault(); por('altura', Math.max(0, atual.h + d)) }
};
$('soltar').onclick = soltar;

/* ---------- Histórico ---------- */
let lista = guarda.le('historico', []);
if (!Array.isArray(lista)) lista = [];
function aviso(t, rotulo, acao, fica) {
  if ($('poster').open) return void ($('posterNota').textContent = t);
  const c = $('toast'), b = c.lastElementChild;
  c.firstElementChild.textContent = t; b.hidden = !rotulo; b.textContent = rotulo || '';
  b.onclick = () => { c.classList.remove('on'); acao?.() };
  c.classList.add('on'); clearTimeout(c.t); if (!fica) c.t = setTimeout(() => c.classList.remove('on'), rotulo ? 6000 : 3500);
}
const quando = d => new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
function gravar() { const ok = guarda.poe('historico', lista); listar(); return ok }
function listar() {
  $('lista').replaceChildren(...lista.map(r => {
    const c = calcular(r.m, r.h), li = document.createElement('li'); li.dataset.e = c.e;
    li.innerHTML = '<button class="abre"><span class="f"></span><span><b></b><small></small></span></button><button class="poster">Enviar pôster</button><button class="apaga">Excluir</button>';
    li.querySelector('.f').textContent = forca(c.f);
    li.querySelector('b').textContent = r.nome || 'Objeto sem nome';
    li.querySelector('small').textContent = [`${nn(r.m)} kg a ${nn(r.h)} m`, r.local, quando(r.d)].filter(Boolean).join(', ');
    li.querySelector('.abre').onclick = () => { $('nome').value = r.nome; $('local').value = r.local; $('massa').value = nn(r.m); por('altura', r.h); scrollTo({ top: 0, behavior: calmo.matches ? 'auto' : 'smooth' }) };
    li.querySelector('.poster').onclick = () => abrirPoster(r);
    li.querySelector('.apaga').onclick = () => { const i = lista.indexOf(r); lista.splice(i, 1); gravar(); aviso('Avaliação excluída', 'Desfazer', () => { lista.splice(i, 0, r); gravar() }) };
    return li;
  }));
  $('vazia').hidden = lista.length > 0; $('csv').hidden = !lista.length;
}
$('salvar').onsubmit = e => {
  e.preventDefault(); document.activeElement?.blur();
  lista.unshift({ d: Date.now(), nome: $('nome').value.trim(), local: $('local').value.trim(), m: atual.m, h: atual.h });
  const novo = lista[0];
  if (gravar()) aviso('Avaliação salva', 'Enviar pôster', () => abrirPoster(novo)); else aviso('Sem espaço para guardar neste aparelho. Exporte a planilha antes de sair.');
};
$('enviar').onclick = async () => {
  const c = atual, t = ['Avaliação de queda de objeto', $('nome').value.trim() && 'Objeto: ' + $('nome').value.trim(), $('local').value.trim() && 'Local: ' + $('local').value.trim(),
    `Massa: ${nn(c.m)} kg`, `Altura: ${nn(c.h)} m`, `Força de impacto: ${forca(c.f)} kgf (limite ${LIMITE})`, c.ef > 0 && `Energia: ${n(c.j, 0)} J`, 'Classificação: ' + ROTULO[c.e], !$('aviso').hidden && $('aviso').textContent, quando(Date.now())].filter(Boolean).join('\n');
  if (!demo && navigator.share) { try { return await navigator.share({ text: t }) } catch (x) { if (x.name === 'AbortError') return } }
  try { await navigator.clipboard.writeText(t); aviso('Resumo copiado. Cole no WhatsApp ou e-mail.') } catch { aviso('Não foi possível copiar neste navegador.') }
};
$('csv').onclick = () => {
  /* o apóstrofo impede o Excel de executar um nome que comece com = + - @ */
  const q = v => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"' };
  const ls = [['Data', 'Objeto', 'Local', 'Massa (kg)', 'Altura (m)', 'Força (kgf)', 'Energia (J)', 'Classificação']];
  for (const r of lista) { const c = calcular(r.m, r.h); ls.push([quando(r.d), r.nome, r.local, nn(r.m), nn(r.h), forca(c.f).replace(/\./g, ''), n(c.j, 1).replace(/\./g, ''), ROTULO[c.e]]) }
  baixar('avaliacoes-fsi.csv', new Blob(['\ufeff' + ls.map(l => l.map(q).join(';')).join('\r\n')], { type: 'text/csv' }));
};
let salvador = null;
if (demo) window.claude?.use?.('downloads').then(d => { salvador = d }).catch(() => {});
async function baixar(filename, data) {
  if (demo) {
    if (!salvador) { aviso('O download não está disponível nesta tela.'); return false }
    try { await salvador.save({ filename, data }); return true } catch { aviso('O arquivo não foi salvo.'); return false }
  }
  const a = document.createElement('a'), u = URL.createObjectURL(data);
  a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  return true;
}

/* ---------- Pôster gerencial (imagem 1080 x 1440) ---------- */
const PW = 1080, PH = 1440, MG = 64;
const COR = { fsi: ['#c3211b', '#fff'], alerta: ['#f5b81f', '#241a00'], ok: ['#1b7348', '#fff'] };
const RECOMENDA = {
  fsi: 'Não liberar a atividade sem barreira contra queda. Amarrar ferramentas e materiais, instalar rodapé ou tela e isolar a área abaixo.',
  alerta: 'Tratar como potencial grave até a análise de risco ser concluída. Amarrar ferramentas e isolar a área abaixo.',
  ok: 'Manter o objeto amarrado e a área abaixo sinalizada. Refazer a análise se o peso ou a altura mudar.'
};
function textoAlerta(c) {
  return c.e !== 'alerta' ? '' : c.h <= CABECA
    ? 'Até 1,6 m a fórmula sempre dá zero, para qualquer peso. Avalie o risco para pés, pernas e para quem estiver agachado.'
    : `A energia da queda é de ${n(c.j, 0)} J, acima da referência de ${LIMITE_J} J. Trate como potencial grave e faça a análise de risco.`;
}
function pintarPoster(r, rec, resp) {
  const c = calcular(r.m, r.h), cv = document.createElement('canvas'), x = cv.getContext('2d');
  cv.width = PW; cv.height = PH;
  const fonte = (t, placa, peso = 600) => { x.font = placa ? `700 ${t}px Placa, sans-serif` : `${peso} ${t}px Barlow, sans-serif` };
  const cabe = (t, w) => { if (x.measureText(t).width <= w) return t; while (t && x.measureText(t + '…').width > w) t = t.slice(0, -1); return t.trimEnd() + '…' };
  const linhas = (t, w, max) => {
    const ls = []; let l = '';
    for (const p of t.split(/\s+/)) { const q = l ? l + ' ' + p : p; if (l && x.measureText(q).width > w) { ls.push(l); l = p } else l = q }
    if (l) ls.push(l);
    if (ls.length > max) ls.splice(max - 1, Infinity, ls.slice(max - 1).join(' '));
    return ls.map(k => cabe(k, w));
  };
  const caixa = (cor, a, b, w, h) => { x.fillStyle = cor; x.fillRect(a, b, w, h) };
  const risco = (cor, w, ps, tr = []) => { x.strokeStyle = cor; x.lineWidth = w; x.setLineDash(tr); x.beginPath(); ps.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); x.setLineDash([]) };
  caixa('#fff', 0, 0, PW, PH);

  /* cabeçalho */
  caixa('#0c5465', 0, 0, PW, 650); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
  fonte(32); x.fillText('Análise de queda de objeto', MG, 78);
  x.textAlign = 'right'; x.fillText(new Date(r.d).toLocaleDateString('pt-BR'), PW - MG, 78); x.textAlign = 'left';
  let tn = 76; fonte(tn, 1); while (tn > 46 && x.measureText(r.nome).width > PW - 2 * MG) fonte(tn -= 2, 1);
  x.fillText(cabe(r.nome || 'Objeto sem nome', PW - 2 * MG), MG, 162);
  fonte(34, 0, 400); x.fillText(cabe([`${nn(r.m)} kg a ${nn(r.h)} m de altura`, r.local].filter(Boolean).join(', '), PW - 2 * MG), MG, 212);

  /* cena: mesma leitura da tela, com a zona vermelha acima do limite */
  const S0 = 246, CH = 622, HM = 84, tp = escala(r.h), Y = h => h <= CABECA ? CH - h / CABECA * HM : CH - HM - (h - CABECA) / (tp - CABECA) * (CH - HM - S0 - 66);
  const yl = c.hLim <= tp ? Y(c.hLim) : S0;
  caixa('#c3211b', 0, S0, PW, yl - S0); caixa('#0a4452', 0, CH, PW, 28);
  if (yl > S0) risco('#fff', 4, [[0, yl], [PW, yl]], [16, 12]);
  const yh = Y(r.h), ox = 430, q = Math.max(16, Math.min(38, 17 * Math.cbrt(r.m)));
  for (let b = CH, k = 0; b > yh + 4; b -= 56, k++) { const t = Math.max(yh, b - 56); risco('#ffffff80', 3, k % 2 ? [[560, b], [500, t]] : [[500, b], [560, t]]) }
  risco('#fff', 7, [[500, CH], [500, yh]]); risco('#fff', 7, [[560, CH], [560, yh]]);
  risco('#f5b81f', 11, [[ox - 40, yh + 5], [580, yh + 5]]);
  if (yh < CH - HM - 20) risco('#ffffff90', 3, [[ox, yh + 18], [ox, CH - HM - 8]], [3, 10]);
  x.fillStyle = '#dfe6e6'; x.strokeStyle = '#0b2d36'; x.lineWidth = 4; x.beginPath();
  for (let i = 0; i < 6; i++) x.lineTo(ox + q * Math.cos(i * Math.PI / 3), yh - q * .9 + q * .9 * Math.sin(i * Math.PI / 3));
  x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#0b2d36'; x.beginPath(); x.arc(ox, yh - q * .9, q * .45, 0, 7); x.fill();
  /* trabalhador */
  x.save(); x.translate(ox, CH); x.scale(1.7, 1.7); x.lineCap = 'round';
  risco('#062b35', 7, [[-6, -20], [-7, -1]]); risco('#062b35', 7, [[6, -20], [7, -1]]);
  risco('#e8a83a', 5, [[-11, -31], [-14, -18]]); risco('#e8a83a', 5, [[11, -31], [14, -18]]);
  caixa('#f07a13', -10, -35, 20, 19); caixa('#f4f7c8', -6.5, -35, 3, 19); caixa('#f4f7c8', 3.5, -35, 3, 19); caixa('#f4f7c8', -10, -24.5, 20, 3);
  x.fillStyle = '#c98a5c'; x.beginPath(); x.arc(0, -41, 6.5, 0, 7); x.fill();
  x.fillStyle = '#fff'; x.beginPath(); x.ellipse(0, -43, 9, 8, 0, Math.PI, 0); x.fill(); caixa('#fff', -11, -43.5, 22, 3);
  x.restore();
  const rot = (t, a, b, al) => { fonte(34, 0); x.textAlign = al; x.lineWidth = 8; x.lineJoin = 'round'; x.strokeStyle = '#0b2d36'; x.strokeText(t, a, b); x.fillStyle = '#fff'; x.fillText(t, a, b); x.textAlign = 'left' };
  rot(`${nn(r.h)} m`, ox - 62, Math.min(yh + 16, CH - HM - 30), 'right'); rot('1,6 m', ox - 62, CH - HM + 14, 'right');
  rot(yl > S0 ? `FSI acima de ${n(c.hLim, 1)} m` : `FSI só acima de ${n(c.hLim, 0)} m`, PW - MG, yl > S0 ? yl + 44 : S0 + 48, 'right');

  /* veredito */
  const [cf, ct] = COR[c.e]; caixa(cf, 0, 650, PW, 230); x.fillStyle = ct;
  let tf = 132; fonte(tf, 1); while (x.measureText(forca(c.f)).width > 470) fonte(tf -= 6, 1);
  x.fillText(forca(c.f), MG, 792); const wf = x.measureText(forca(c.f)).width; fonte(44, 1); x.fillText('kgf', MG + wf + 14, 792);
  fonte(30); x.fillText(`limite ${LIMITE} kgf`, MG, 842);
  const vx = Math.max(520, MG + wf + 120); fonte(50, 1);
  const vs = linhas(ROTULO[c.e], PW - MG - vx, 3); vs.forEach((l, i) => x.fillText(l, vx, 782 - (vs.length - 1) * 28 + i * 56));

  /* números */
  x.fillStyle = '#0e2a32';
  [['Energia da queda', c.ef ? n(c.j, 0) + ' J' : 'n/d'], ['Velocidade no impacto', c.ef ? n(c.v * 3.6, 0) + ' km/h' : 'n/d'], ['Tempo de queda', c.ef ? n(c.t, 1) + ' s' : 'n/d']].forEach(([a, b], i) => {
    const px = MG + i * 326; fonte(28, 0, 400); x.fillStyle = '#48626a'; x.fillText(a, px, 936); fonte(56, 1); x.fillStyle = '#0e2a32'; x.fillText(b, px, 996);
  });
  let yy = 1056; const al = textoAlerta(c);
  if (al) { fonte(31); for (const l of linhas(al, PW - 2 * MG, 3)) { x.fillText(l, MG, yy); yy += 40 } yy += 20 }
  else { const chao = v => n(Math.floor(v * 100) / 100); fonte(31); for (const l of linhas(`Com ${nn(c.m)} kg, vira FSI a partir de ${chao(c.hLim)} m. A ${nn(c.h)} m, a partir de ${chao(c.mLim)} kg.`, PW - 2 * MG, 2)) { x.fillText(l, MG, yy); yy += 40 } yy += 20 }
  if (rec) {
    fonte(40, 1); x.fillText('Recomendação', MG, yy + 12); yy += 60;
    let t = 33; fonte(t, 0, 400); let ls = linhas(rec, PW - 2 * MG, 9);
    while (t > 25 && yy + ls.length * t * 1.32 > 1370) { fonte(--t, 0, 400); ls = linhas(rec, PW - 2 * MG, 9) }
    for (const l of ls) { x.fillText(l, MG, yy); yy += t * 1.32 }
  }
  fonte(25, 0, 400); x.fillStyle = '#48626a';
  x.fillText(cabe((resp ? `Análise de ${resp}. ` : '') + 'Apoio à análise de risco: F = 4,5159 × m × √(h − 1,6)', PW - 2 * MG), MG, 1408);
  return cv;
}

let posterR = null, posterF = null, posterU = '', posterN = 0, posterT;
async function refazer() {
  const vez = ++posterN, r = posterR; posterF = null; $('enviarPoster').disabled = $('baixarPoster').disabled = true;
  /* sem isto, o primeiro pôster poderia sair com a letra padrão do sistema */
  await Promise.all(['700 40px Placa', '400 40px Barlow', '600 40px Barlow'].map(f => document.fonts.load(f))).catch(() => {});
  const blob = await new Promise(ok => pintarPoster(r, $('rec').value.trim(), $('resp').value.trim()).toBlob(ok, 'image/png'));
  if (vez !== posterN) return;
  if (!blob) { $('posterNota').textContent = 'Não foi possível gerar a imagem neste aparelho.'; return }
  const base = (r.nome || 'objeto').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'objeto';
  posterF = new File([blob], `poster-fsi-${base}.png`, { type: 'image/png' });
  URL.revokeObjectURL(posterU); $('posterImg').src = posterU = URL.createObjectURL(blob);
  const c = calcular(r.m, r.h);
  $('posterImg').alt = `Pôster: ${r.nome || 'objeto sem nome'}, ${nn(r.m)} kg a ${nn(r.h)} m, ${forca(c.f)} kgf, ${ROTULO[c.e]}`;
  $('enviarPoster').disabled = $('baixarPoster').disabled = false;
}
function abrirPoster(r) {
  posterR = r; $('rec').value = r.rec ?? RECOMENDA[calcular(r.m, r.h).e]; $('resp').value = r.resp ?? guarda.le('resp', '');
  $('posterNota').textContent = ''; $('posterImg').removeAttribute('src'); $('toast').classList.remove('on');
  $('poster').showModal(); $('poster').scrollTop = 0; refazer();
}
$('rec').oninput = $('resp').oninput = () => {
  posterR.rec = $('rec').value; posterR.resp = $('resp').value;
  $('enviarPoster').disabled = $('baixarPoster').disabled = true; /* nunca envia a versão antiga do texto */
  clearTimeout(posterT); posterT = setTimeout(() => { guarda.poe('historico', lista); guarda.poe('resp', posterR.resp); refazer() }, 350);
};
$('fecharPoster').onclick = () => $('poster').close();
$('poster').onclose = () => { guarda.poe('historico', lista) };
$('baixarPoster').onclick = async () => { if (posterF && await baixar(posterF.name, posterF)) $('posterNota').textContent = 'Imagem salva. Agora é só anexar na conversa ou no e-mail.' };
$('enviarPoster').onclick = async () => {
  if (!posterF) return;
  if (navigator.canShare?.({ files: [posterF] })) {
    try { await navigator.share({ files: [posterF] }); return } catch (x) { if (x.name === 'AbortError') return }
  }
  if (await baixar(posterF.name, posterF)) $('posterNota').textContent = 'Este navegador não envia imagens direto. Ela foi baixada: anexe na conversa ou no e-mail.';
};

/* ---------- Enviar o aplicativo ---------- */
const ENDERECO = 'https://strongsamarm-hash.github.io/calculo-fsi/'; // se mudar, gere de novo o QR code do index.html
const CONVITE = `Cálculo FSI: calcula a força de impacto de objetos em queda. Funciona sem internet depois de instalado.

${ENDERECO}

Para instalar, com internet na primeira vez:
Android: abra o link no Chrome e toque em Instalar, no topo da tela.
iPhone: abra o link no Safari, toque em Compartilhar e em Adicionar à Tela de Início. Depois abra uma vez pelo ícone.`;
const notaConvite = t => { $('conviteNota').textContent = t };
async function copiarConvite() {
  try { await navigator.clipboard.writeText(CONVITE); notaConvite('Link e instruções copiados. Cole na conversa ou no e-mail.') }
  catch { notaConvite('Não foi possível copiar. O endereço é ' + ENDERECO) }
}
$('enviarApp').onclick = () => { notaConvite(''); $('toast').classList.remove('on'); $('convite').showModal() };
$('fecharConvite').onclick = () => $('convite').close();
$('copiarLink').onclick = copiarConvite;
$('enviarLink').onclick = async () => {
  if (navigator.share) { try { return await navigator.share({ title: 'Cálculo FSI', text: CONVITE }) } catch (x) { if (x.name === 'AbortError') return } }
  copiarConvite();
};

/* ---------- Tema, instalação e uso sem internet ---------- */
if (!demo) {
  const T = ['automático', 'claro', 'escuro']; let t = guarda.le('tema', 0);
  const poe = () => { const d = document.documentElement; t ? d.dataset.theme = t === 1 ? 'light' : 'dark' : delete d.dataset.theme; $('tema').textContent = 'Tema: ' + T[t] };
  $('tema').onclick = () => { t = (t + 1) % 3; guarda.poe('tema', t); poe() }; poe();
  let pedido; const solo = matchMedia('(display-mode:standalone)').matches || navigator.standalone;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedido = e; $('instalar').hidden = false });
  addEventListener('appinstalled', () => { $('instalar').hidden = true; aviso('Aplicativo instalado') });
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios && !solo) $('instalar').hidden = false;
  $('instalar').onclick = async () => { if (!pedido) return aviso('No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início.'); pedido.prompt(); await pedido.userChoice; pedido = null; $('instalar').hidden = true };
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    let trocar = false;
    const nova = w => aviso('Nova versão pronta', 'Atualizar', () => { trocar = true; w.postMessage('ativar') }, true);
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (trocar) location.reload() });
    addEventListener('load', async () => {
      try {
        const r = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
        if (r.waiting && navigator.serviceWorker.controller) nova(r.waiting);
        r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) nova(w) }) });
      } catch (x) { console.warn('Uso sem internet indisponível', x) }
    });
  }
}

const atalho = guarda.le('rascunho', null);
[$('massa').value, $('altura').value] = Array.isArray(atalho) ? atalho : ['5', '5'];
listar(); atualizar();
const obs = new ResizeObserver(() => { L = svg.clientWidth; A = svg.clientHeight; if (!caindo) desenhar() });
obs.observe(svg);
}
