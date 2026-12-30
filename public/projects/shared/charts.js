// Gráficos dos painéis de BI em SVG, sem dependências. Cada função recebe os dados já calculados,
// desenha na largura real do painel e devolve `hits`: as áreas que alimentam a dica, o teclado e a tabela.
window.BI = (() => {
  'use strict';
  const pen = document.createElement('canvas').getContext('2d');
  const width = (text, font = '12px Arial') => { pen.font = font; return pen.measureText(text).width; };
  const n = (value, digits = 0) => value.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const pct = (value, digits = 0) => `${n(value, digits)}%`;
  const money = (value) => {
    const size = Math.abs(value);
    const text = size >= 999500 ? `${n(size / 1e6, 2)} mi` : size >= 1000 ? `${n(size / 1000, size < 9950 ? 1 : 0)} mil` : n(size);
    return `${value < 0 && text !== '0' ? '−' : ''}R$ ${text}`;
  };
  const sum = (list, field) => list.reduce((total, row) => total + Number(row[field]), 0);
  const uniq = (list, field) => [...new Set(list.map((row) => row[field]))].sort();
  const COLOR = { a: 'var(--c1)', b: 'var(--c2)', c: 'var(--c3)', warn: 'var(--warn)', bad: 'var(--bad)', ink: 'var(--ink)' };
  const paint = (name) => COLOR[name ?? 'a'] ?? name;

  function s(tag, attrs = {}, ...kids) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (key === 'fill' || key === 'stroke') node.style[key] = value;
      else node.setAttribute(key, value);
    }
    node.append(...kids);
    return node;
  }
  const text = (x, y, content, cls = '', anchor = 'start') => s('text', { x, y, class: cls, 'text-anchor': anchor }, content);
  const line = (x1, y1, x2, y2, cls) => s('line', { x1, y1, x2, y2, class: cls });
  const rect = (x, y, w, h, fill, rx = 0) => s('rect', { x, y, width: Math.max(w, 0), height: Math.max(h, 0), fill, rx });

  // Barra com a ponta do dado arredondada e a base reta. dir: para onde ela cresce.
  function bar(x, y, w, h, fill, dir) {
    const r = Math.min(4, w / 2, h / 2);
    if (w <= 0 || h <= 0) return s('g');
    const d = {
      up: `M${x} ${y + h}V${y + r}q0 ${-r} ${r} ${-r}H${x + w - r}q${r} 0 ${r} ${r}V${y + h}z`,
      down: `M${x} ${y}V${y + h - r}q0 ${r} ${r} ${r}H${x + w - r}q${r} 0 ${r} ${-r}V${y}z`,
      right: `M${x} ${y}H${x + w - r}q${r} 0 ${r} ${r}V${y + h - r}q0 ${r} ${-r} ${r}H${x}z`,
      left: `M${x + w} ${y}H${x + r}q${-r} 0 ${-r} ${r}V${y + h - r}q0 ${r} ${r} ${r}H${x + w}z`
    }[dir];
    return s('path', { d, fill });
  }

  // Testa algumas quantidades de marcas e fica com a que desperdiça menos espaço.
  const ticks = (min, max, counts = [4, 5, 6]) => counts.map((count) => steps(min, max, count)).sort((a, b) => (a.at(-1) - a[0]) - (b.at(-1) - b[0]))[0];
  function steps(min, max, count) {
    const raw = (max - min || 1) / count;
    const power = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 5, 10].find((m) => m * power >= raw) * power;
    const out = [];
    for (let v = Math.floor(min / step) * step; v < max + step * (1 - 1e-9); v += step) out.push(Math.abs(v) < step / 1e6 ? 0 : v);
    return out;
  }

  // Eixo vertical compartilhado por colunas e linhas.
  function frame(spec, w, h, min, max) {
    const marks = ticks(min, max);
    const lo = marks[0];
    const hi = marks.at(-1);
    const f = spec.axis ?? spec.f;
    const left = Math.max(...marks.map((v) => width(f(v)))) + 10;
    const top = 16;
    const bottom = h - 34;
    const y = (v) => bottom - (v - lo) / (hi - lo) * (bottom - top);
    const g = s('g');
    for (const v of marks) g.append(line(left, y(v), w, y(v), v === 0 ? 'axis' : 'grid'), text(left - 8, y(v) + 4, f(v), '', 'end'));
    return { g, left, top, bottom, y, lo, hi, band: (w - left) / spec.cats.length };
  }
  function monthLabels(g, spec, fr) {
    const every = Math.ceil((Math.max(...spec.cats.map((cat) => width(cat.label))) + 6) / fr.band);
    spec.cats.forEach((cat, i) => {
      const x = fr.left + fr.band * (i + 0.5);
      if (i % every === 0) g.append(text(x, fr.bottom + 16, cat.label, '', 'middle'));
      if (cat.sub) g.append(text(x, fr.bottom + 31, cat.sub, 'strong', 'middle'));
    });
  }
  function refs(g, spec, fr, w) {
    // O rótulo fica do lado oposto ao da linha de dados no fim do gráfico.
    const end = spec.values?.findLast((v) => v !== null);
    for (const ref of spec.refs ?? []) {
      g.append(line(fr.left, fr.y(ref.value), w, fr.y(ref.value), 'ref'), text(w, fr.y(ref.value) + (end > ref.value ? 16 : -6), ref.label, 'halo strong', 'end'));
    }
  }

  // Colunas: mode 'stack' (padrão), 'mirror' (segunda série para baixo) ou 'diverge' (uma série com sinal).
  function columns(spec, w, h) {
    const { cats, series, mode = 'stack' } = spec;
    const totals = cats.map((_, i) => series.reduce((t, item) => t + item.values[i], 0));
    const flat = series.flatMap((item) => item.values);
    const extra = [...(spec.refs ?? []).map((r) => r.value), ...(spec.target?.values ?? [])];
    let min = 0;
    let max;
    if (mode === 'mirror') { max = Math.max(...series[0].values); min = -Math.max(...series[1].values); }
    else if (mode === 'diverge') { max = Math.max(...flat, 0); min = Math.min(...flat, 0); }
    else max = Math.max(...totals, ...extra);
    const fr = frame(spec, w, h, min, max || 1);
    const bw = Math.min(spec.wide ? 40 : 24, fr.band * 0.62);
    const hits = [];
    const zero = fr.y(0);
    cats.forEach((cat, i) => {
      const x = fr.left + fr.band * (i + 0.5) - bw / 2;
      if (mode === 'stack') {
        let base = 0;
        const last = series.findLastIndex((item) => item.values[i] > 0);
        series.forEach((item, k) => {
          if (!item.values[i]) return;
          const y1 = fr.y(base);
          base += item.values[i];
          const y2 = fr.y(base) + (k < last ? 2 : 0);
          fr.g.append(k === last ? bar(x, y2, bw, y1 - y2, paint(cat.color ?? item.color), 'up') : rect(x, y2, bw, y1 - y2, paint(cat.color ?? item.color)));
        });
      } else if (mode === 'mirror') {
        fr.g.append(bar(x, fr.y(series[0].values[i]), bw, zero - fr.y(series[0].values[i]) - 1, paint(series[0].color), 'up'),
          bar(x, zero + 1, bw, fr.y(-series[1].values[i]) - zero - 1, paint(series[1].color), 'down'));
      } else {
        const v = series[0].values[i];
        fr.g.append(v >= 0 ? bar(x, fr.y(v), bw, zero - fr.y(v), paint('a'), 'up') : bar(x, zero, bw, fr.y(v) - zero, paint('b'), 'down'));
      }
      if (spec.target) fr.g.append(rect(x - 4, fr.y(spec.target.values[i]) - 1.5, bw + 8, 3, paint('ink'), 1));
      if (spec.labels) fr.g.append(text(x + bw / 2, fr.y(mode === 'diverge' ? Math.max(series[0].values[i], 0) : totals[i]) - 6, spec.f(mode === 'diverge' ? series[0].values[i] : totals[i]), 'halo strong', 'middle'));
      hits.push({
        x: fr.left + fr.band * i, y: fr.top, w: fr.band, h: fr.bottom - fr.top, title: cat.title ?? cat.label,
        rows: [...series.map((item) => [item.name, spec.f(item.values[i]), mode === 'diverge' ? (item.values[i] < 0 ? 'b' : 'a') : cat.color ?? item.color]),
          ...(spec.over ? [[spec.over.name, spec.f(spec.over.values[i]), 'ink']] : []),
          ...(spec.target ? [[spec.target.name, spec.f(spec.target.values[i]), 'ink']] : []),
          ...(spec.extra?.(i) ?? [])]
      });
    });
    if (spec.over) {
      const at = spec.over.values.map((v, i) => [fr.left + fr.band * (i + 0.5), fr.y(v)]);
      fr.g.append(s('polyline', { points: at.join(' '), fill: 'none', stroke: 'var(--panel)', 'stroke-width': 5, 'stroke-linejoin': 'round' }),
        s('polyline', { points: at.join(' '), fill: 'none', stroke: paint('ink'), 'stroke-width': 2, 'stroke-linejoin': 'round' }));
      for (const [cx, cy] of at) fr.g.append(s('circle', { cx, cy, r: 3.5, fill: paint('ink'), stroke: 'var(--panel)', 'stroke-width': 1.5 }));
    }
    refs(fr.g, spec, fr, w);
    monthLabels(fr.g, spec, fr);
    return { node: fr.g, h, hits };
  }

  // Linha única com área, referência e pontos anotados.
  function lines(spec, w, h) {
    const { cats, values } = spec;
    const known = values.filter((v) => v !== null);
    const all = [...known, ...(spec.refs ?? []).map((r) => r.value)];
    const pad = (Math.max(...all) - Math.min(...all)) * 0.12 || 1;
    const min = spec.zero ? Math.min(0, ...all) : Math.min(...all) - pad;
    const fr = frame(spec, w, h, min, spec.zero ? Math.max(0, ...all) : Math.max(...all) + pad);
    const at = values.map((v, i) => v === null ? null : [fr.left + fr.band * (i + 0.5), fr.y(v)]);
    const base = spec.zero ? fr.y(0) : fr.bottom;
    let run = [];
    const flush = () => {
      if (run.length > 1) {
        fr.g.append(s('path', { d: `M${run[0][0]} ${base}L${run.map((p) => p.join(' ')).join('L')}L${run.at(-1)[0]} ${base}z`, fill: 'var(--c1)', 'fill-opacity': 0.13 }),
          s('polyline', { points: run.join(' '), fill: 'none', stroke: 'var(--c1)', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
      }
      run = [];
    };
    at.forEach((p) => p ? run.push(p) : flush());
    flush();
    refs(fr.g, spec, fr, w);
    const marks = spec.marks ?? [known.length ? values.indexOf(Math.max(...known)) : -1, known.length ? values.indexOf(Math.min(...known)) : -1];
    for (const i of new Set(marks)) {
      if (!at[i]) continue;
      const near = [values[i - 1], values[i + 1]].filter((v) => v !== null && v !== undefined);
      const low = near.length > 0 && values[i] < near.reduce((a, b) => a + b, 0) / near.length;
      const label = spec.f(values[i]);
      const x = Math.min(Math.max(at[i][0], fr.left + width(label) / 2), w - width(label, 'bold 12px Arial') / 2);
      fr.g.append(s('circle', { cx: at[i][0], cy: at[i][1], r: 4.5, fill: 'var(--c1)', stroke: 'var(--panel)', 'stroke-width': 2 }),
        text(x, at[i][1] + (low ? 20 : -11), label, 'halo strong', 'middle'));
    }
    monthLabels(fr.g, spec, fr);
    const hits = cats.map((cat, i) => ({
      x: fr.left + fr.band * i, y: fr.top, w: fr.band, h: fr.bottom - fr.top, cross: true, dot: at[i], title: cat.title ?? cat.label,
      rows: [[spec.name, values[i] === null ? 'sem dados' : spec.f(values[i]), 'a'], ...(spec.extra?.(i) ?? [])]
    }));
    return { node: fr.g, h, hits };
  }

  // Barras horizontais: uma série, empilhadas, 100%, com meta (traço) ou com sinal.
  function bars(spec, w) {
    const { rows, series = [{ name: spec.name, color: spec.color }] } = spec;
    const parts = (row) => row.parts ?? [row.value];
    const total = (row) => parts(row).reduce((a, b) => a + b, 0);
    const labelW = Math.min(Math.max(...rows.map((row) => width(row.label, '13px Arial'))) + 12, w * 0.4);
    const show = (row) => row.text ?? spec.f(total(row));
    const valueW = spec.share ? 0 : Math.max(...rows.map((row) => width(show(row), 'bold 12px Arial'))) + 10;
    const head = spec.refs?.length ? 22 : 2;
    const step = spec.fill ?? spec.step ?? 34;
    const h = head + rows.length * step;
    const g = s('g');
    const hits = [];
    const signed = rows.some((row) => total(row) < 0);
    const tone = (v) => (v < 0) !== Boolean(spec.flip) ? 'b' : 'a';
    const over = s('g');
    const top = spec.share ? 1 : Math.max(...rows.map((row) => Math.max(total(row), row.target ?? 0)), ...(spec.refs ?? []).map((r) => r.value), signed ? 0 : 1e-9);
    const low = signed ? Math.min(...rows.map(total)) : 0;
    const x0 = labelW + (signed ? valueW : 0);
    const scale = (w - x0 - (top > 0 ? valueW : 2)) / (top - low);
    const x = (v) => x0 + (v - low) * scale;
    const thick = Math.min(18, step * 0.54);
    if (signed) g.append(line(x(0), head, x(0), h, 'axis'));
    rows.forEach((row, i) => {
      const y = head + i * step + (step - thick) / 2;
      const all = total(row);
      const group = s('g', { class: row.dim ? 'dim' : '' }, text(0, y + thick / 2 + 4, fit(row.label, labelW - 8), 'name'));
      if (signed) group.append(all >= 0 ? bar(x(0), y, x(all) - x(0), thick, paint(tone(all)), 'right') : bar(x(all), y, x(0) - x(all), thick, paint(tone(all)), 'left'));
      else {
        let from = 0;
        const last = parts(row).findLastIndex((v) => v > 0);
        parts(row).forEach((value, k) => {
          if (!value) return;
          const v = spec.share ? value / all : value;
          const bx = x(from);
          const bwid = v * scale - (k < last ? 2 : 0);
          const fill = paint(row.color ?? series[k].color);
          group.append(k === last ? bar(bx, y, bwid, thick, fill, 'right') : rect(bx, y, bwid, thick, fill));
          if (spec.share && bwid > 40) {
            const label = text(bx + 7, y + thick / 2 + 4, pct(v * 100), 'strong');
            label.style.fill = series[k].color === 'bad' ? 'var(--bad-ink)' : 'var(--mark-ink)';
            group.append(label);
          }
          from += v;
        });
      }
      if (row.target !== undefined) group.append(rect(x(row.target) - 1.5, y - 4, 3, thick + 8, paint('ink'), 1));
      if (!spec.share) {
        const end = Math.max(all, row.target ?? all);
        over.append(s('g', { class: row.dim ? 'dim' : '' }, text(signed && all < 0 ? x(all) - 6 : x(end) + 8, y + thick / 2 + 4, show(row), 'strong halo', signed && all < 0 ? 'end' : 'start')));
      }
      g.append(group);
      hits.push({
        x: 0, y: head + i * step, w, h: step, title: row.label, filter: row.filter,
        rows: row.rows ?? [...series.map((item, k) => [item.name, spec.share ? `${spec.f(parts(row)[k])} (${pct(parts(row)[k] / all * 100)})` : spec.f(parts(row)[k]), signed ? tone(all) : row.color ?? item.color]),
          ...(row.target !== undefined ? [[spec.targetName, spec.f(row.target), 'ink']] : []), ...(row.extra ?? [])]
      });
    });
    for (const ref of spec.refs ?? []) {
      const rx = x(ref.value);
      const half = width(ref.label, 'bold 12px Arial') / 2;
      g.append(line(rx, head - 4, rx, h, 'ref'), text(Math.min(Math.max(rx, half), w - half), 11, ref.label, 'strong', 'middle'));
    }
    g.append(over);
    return { node: g, h, hits };
  }
  function fit(label, room) {
    let out = label;
    while (out.length > 3 && width(out, '13px Arial') > room) out = `${out.slice(0, -2).trimEnd()}…`;
    return out;
  }

  // Cascata horizontal: cada barra começa onde a anterior terminou.
  function waterfall(spec, w) {
    const { steps } = spec;
    const step = 29;
    const labelW = Math.min(Math.max(...steps.map((item) => width(item.label, '13px Arial'))) + 12, w * 0.36);
    const valueW = Math.max(...steps.map((item) => width(spec.f(item.value), 'bold 12px Arial'))) + 12;
    let level = 0;
    const spans = steps.map((item) => {
      const from = item.total ? 0 : level;
      const to = item.total ? item.value : level + item.value;
      level = to;
      return [from, to];
    });
    const lo = Math.min(0, ...spans.flat());
    const hi = Math.max(...spans.flat(), 1);
    // No celular os valores vão para uma coluna à direita, para sobrar espaço para as barras.
    const narrow = w < 520;
    const x0 = labelW + (lo < 0 && !narrow ? valueW : 0);
    const x = (v) => x0 + (v - lo) / (hi - lo) * (w - x0 - valueW);
    const g = s('g', {}, line(x(0), 0, x(0), steps.length * step, 'axis'));
    const hits = steps.map((item, i) => {
      const [from, to] = spans[i];
      const y = i * step + 6;
      const a = x(Math.min(from, to));
      const b = x(Math.max(from, to));
      const color = item.total ? 'ink' : item.value < 0 ? 'b' : 'a';
      if (i < steps.length - 1) g.append(line(x(to), y, x(to), y + step + 17, 'grid'));
      const group = s('g', { class: item.dim ? 'dim' : '' }, text(0, y + 13, fit(item.label, labelW - 8), item.total ? 'strong' : 'name'),
        bar(a, y, Math.max(b - a, 2), 17, paint(color), to < from ? 'left' : 'right'),
        narrow ? text(w, y + 13, spec.f(item.value), 'strong', 'end') : to < from && a - valueW > labelW ? text(a - 7, y + 13, spec.f(item.value), 'strong halo', 'end') : text(b + 7, y + 13, spec.f(item.value), 'strong halo'));
      g.append(group);
      return { x: 0, y: i * step, w, h: step, title: item.label, filter: item.filter, rows: [[item.total ? 'Total' : 'Valor', spec.f(item.value), color], ['Acumulado', spec.f(to)], ...(item.extra ?? [])] };
    });
    return { node: g, h: steps.length * step + 2, hits };
  }

  // Mapa de calor. Com valores negativos vira escala divergente.
  function heat(spec, w) {
    const labelW = Math.min(Math.max(...spec.rows.map((r) => width(r, '13px Arial'))) + 12, w * 0.32);
    const cw = (w - labelW) / spec.cols.length;
    const step = spec.step ?? 38;
    const top = spec.cols.some((c) => c.sub) ? 38 : 22;
    const known = spec.values.flat().filter((v) => v !== null);
    const signed = known.some((v) => v < 0);
    const hi = Math.max(...known.map(Math.abs), 1e-9);
    const lo = signed || spec.zero ? 0 : Math.min(...known) - (hi - Math.min(...known)) * 0.25;
    const g = s('g');
    const hits = [];
    const every = Math.ceil(30 / cw);
    spec.cols.forEach((col, c) => {
      const x = labelW + cw * (c + 0.5);
      if (c % every === 0) g.append(text(x, top - 8, col.label, '', 'middle'));
      if (col.sub) g.append(text(x, 11, col.sub, 'strong', 'middle'));
    });
    spec.rows.forEach((row, r) => {
      const y = top + r * step;
      g.append(text(0, y + step / 2 + 3, fit(row, labelW - 8), 'name'));
      spec.cols.forEach((col, c) => {
        const v = spec.values[r][c];
        const t = v === null ? 0 : Math.max(0.04, (Math.abs(v) - lo) / (hi - lo || 1));
        const cell = s('g', { class: `cell ${t > 0.75 ? 'hi' : t > 0.56 ? 'mid' : ''}` },
          rect(labelW + cw * c + 1, y + 1, cw - 2, step - 2, v === null ? 'var(--grid)' : `color-mix(in srgb, var(${v < 0 ? '--neg' : '--seq'}) ${Math.round(t * 100)}%, var(--panel))`, 4));
        const label = v === null ? '–' : (spec.cell ?? spec.f)(v);
        if (width(label) < cw - 3) cell.append(text(labelW + cw * (c + 0.5), y + step / 2 + 4, label, '', 'middle'));
        g.append(cell);
        hits.push({ x: labelW + cw * c, y, w: cw, h: step, title: `${row} · ${col.title ?? col.label}`, rows: [[spec.name, v === null ? 'sem dados' : spec.f(v)], ...(spec.extra?.(r, c) ?? [])] });
      });
    });
    return { node: g, h: top + spec.rows.length * step, hits };
  }

  function scatter(spec, w, h) {
    const xs = spec.points.map((p) => p.x);
    const ys = spec.points.map((p) => p.y);
    const fr = frame({ ...spec, cats: [1], f: spec.fy }, w, h, Math.min(...ys), Math.max(...ys));
    const marks = ticks(Math.min(...xs), Math.max(...xs), w < 500 ? [3, 4] : [5, 6]);
    const x = (v) => fr.left + 6 + (v - marks[0]) / (marks.at(-1) - marks[0]) * (w - fr.left - 24);
    for (const v of marks) fr.g.append(line(x(v), fr.top, x(v), fr.bottom, 'grid'), text(x(v), fr.bottom + 16, spec.fx(v), '', 'middle'));
    fr.g.append(text(w, fr.bottom + 32, `${spec.xName} →`, 'strong', 'end'), text(0, 8, `↑ ${spec.yName}`, 'strong halo'));
    const hits = spec.points.map((p) => {
      fr.g.append(s('circle', { cx: x(p.x), cy: fr.y(p.y), r: 4.5, fill: paint(p.color), stroke: 'var(--panel)', 'stroke-width': 1 }));
      return { x: x(p.x) - 12, y: fr.y(p.y) - 12, w: 24, h: 24, near: true, title: p.title, rows: [[spec.xName, spec.fx(p.x), p.color], [spec.yName, spec.fy(p.y), p.color], ...(p.rows ?? [])] };
    });
    for (const ref of spec.refs ?? []) fr.g.append(line(fr.left, fr.y(ref.value), w, fr.y(ref.value), 'ref'), text(w, fr.y(ref.value) - 6, ref.label, 'halo strong', 'end'));
    return { node: fr.g, h, hits };
  }

  // Distribuição por grupo: metade central (barra), faixa de 10% a 90% (traço) e mediana.
  function spread(spec, w) {
    const at = (sorted, q) => { const i = (sorted.length - 1) * q; const k = Math.floor(i); return sorted[k] + ((sorted[k + 1] ?? sorted[k]) - sorted[k]) * (i - k); };
    const rows = spec.rows.map((row) => { const v = [...row.values].sort((a, b) => a - b); return { ...row, q: [0.1, 0.25, 0.5, 0.75, 0.9].map((q) => at(v, q)), n: v.length }; });
    const labelW = Math.min(Math.max(...rows.map((r) => width(r.label, '13px Arial'))) + 14, w * 0.34);
    const marks = ticks(Math.min(...rows.map((r) => r.q[0])), Math.max(...rows.map((r) => r.q[4])), w < 420 ? [3] : [4, 5]);
    const x = (v) => labelW + (v - marks[0]) / (marks.at(-1) - marks[0]) * (w - labelW - 16);
    const step = 44;
    const h = rows.length * step + 24;
    const g = s('g');
    for (const v of marks) g.append(line(x(v), 0, x(v), h - 24, 'grid'), text(x(v), h - 6, spec.f(v), '', 'middle'));
    const hits = rows.map((row, i) => {
      const y = i * step + step / 2;
      const [p10, q1, med, q3, p90] = row.q;
      g.append(s('g', { class: row.dim ? 'dim' : '' }, text(0, y + 4, fit(row.label, labelW - 8), 'name'),
        s('line', { x1: x(p10), x2: x(p90), y1: y, y2: y, stroke: 'var(--axis)', 'stroke-width': 2, 'stroke-linecap': 'round' }),
        rect(x(q1), y - 8, x(q3) - x(q1), 16, 'var(--c1)', 4), rect(x(med) - 1.5, y - 12, 3, 24, 'var(--ink)', 1)));
      return { x: 0, y: i * step, w, h: step, title: row.label, filter: row.filter, rows: [['Mediana', spec.f(med), 'ink'], ['Metade central', `${spec.f(q1)} a ${spec.f(q3)}`, 'a'], ['10% a 90%', `${spec.f(p10)} a ${spec.f(p90)}`], ['Registros', n(row.n)]] };
    });
    return { node: g, h, hits };
  }

  function spark(values) {
    const known = values.filter((v) => v !== null);
    const svg = s('svg', { viewBox: '0 0 120 30', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    if (known.length < 2) return svg;
    const lo = Math.min(...known);
    const hi = Math.max(...known);
    const at = values.map((v, i) => v === null ? null : [i / (values.length - 1) * 120, 27 - (v - lo) / (hi - lo || 1) * 24]).filter(Boolean);
    svg.append(s('path', { d: `M${at[0][0]} 30L${at.map((p) => p.join(' ')).join('L')}L${at.at(-1)[0]} 30z`, fill: 'var(--c1)', 'fill-opacity': 0.13 }),
      s('polyline', { points: at.join(' '), fill: 'none', stroke: 'var(--c1)', 'stroke-width': 1.75, 'vector-effect': 'non-scaling-stroke', 'stroke-linejoin': 'round' }));
    return svg;
  }

  const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  // Meses 'AAAA-MM' como categorias; o ano aparece só na primeira coluna de cada ano.
  const months = (keys) => keys.map((key, i) => {
    const [year, month] = key.split('-');
    const label = MONTHS[Number(month) - 1];
    return { key, label, title: `${label}/${year}`, sub: i === 0 || keys[i - 1].slice(0, 4) !== year ? year : undefined };
  });

  return { n, pct, money, sum, uniq, months, spark, s, paint, flexible: new Set(['columns', 'lines', 'scatter']), draw: { columns, lines, bars, waterfall, heat, scatter, spread } };
})();
