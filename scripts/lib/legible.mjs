// Two rules that are easy to break by accident, checked on what is really on screen.

/** Every visible text on the page now: its colour, size, place, and whether red is used where nothing can be pressed. */
export const readPage = () => {
  const out = [], red = new Set(), REDS = ["rgb(229, 55, 42)", "rgb(196, 40, 28)"];
  const canPress = "a, button, input, label, summary, select, [role=button], .scale-marble";
  const seen = (el) => { const s = getComputedStyle(el); return s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity) > 0.05; };
  for (const el of document.querySelectorAll("body *")) {
    if (el.closest("svg, canvas, script, style, .stage, .poster") && !el.matches("svg *")) continue;
    if (!seen(el)) continue;
    const s = getComputedStyle(el);
    if (!el.closest(canPress) && !el.querySelector?.("[data-none]")) for (const k of ["color", "backgroundColor", "borderTopColor", "borderBottomColor", "fill", "stroke"]) {
      const used = k.startsWith("border") ? parseFloat(s[k.replace("Color", "Width")]) > 0 && s[k.replace("Color", "Style")] !== "none" : k === "fill" || k === "stroke" ? el.matches("svg *") : k === "color" ? [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) : true;
      if (used && REDS.includes(s[k])) red.add(`${el.tagName.toLowerCase()}.${String(el.className?.baseVal ?? el.className).split(" ")[0]} (${k})`);
    }
    for (const n of el.childNodes) {
      if (n.nodeType !== 3 || !n.data.trim()) continue;
      const r = document.createRange();
      r.selectNodeContents(n);
      for (const b of r.getClientRects()) {
        if (b.width < 4 || b.height < 6 || b.bottom < 4 || b.top > innerHeight - 4 || b.right < 4 || b.left > innerWidth - 4) continue;
        // Something solid on top of it, such as another panel, hides it.
        const top = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, b.left + b.width / 2)), Math.min(innerHeight - 1, Math.max(0, b.top + b.height / 2)));
        if (top && top !== el && !el.contains(top) && !top.contains(el) && getComputedStyle(top).backgroundColor !== "rgba(0, 0, 0, 0)") continue;
        out.push({ text: n.data.trim().slice(0, 50), color: s.color, size: parseFloat(s.fontSize), weight: Number(s.fontWeight), x: b.left, y: b.top, w: b.width, h: b.height });
      }
    }
  }
  return { texts: out, red: [...red] };
};

/** Compares each text's colour with the pixels behind it. Returns the ones that fail WCAG AA. */
export const weigh = async ({ png, texts }) => {
  const img = new Image();
  img.src = "data:image/png;base64," + png;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = img.width; c.height = img.height;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.drawImage(img, 0, 0);
  const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const bad = [];
  for (const t of texts) {
    const X = Math.max(0, Math.floor(t.x)), Y = Math.max(0, Math.floor(t.y)), W = Math.min(c.width - X, Math.ceil(t.w)), H = Math.min(c.height - Y, Math.ceil(t.h));
    if (W < 2 || H < 2) continue;
    const m = t.color.match(/[\d.]+/g).map(Number);
    if (m[3] !== undefined && m[3] < 0.05) continue;
    const l = lum(m[0], m[1], m[2]), d = x.getImageData(X, Y, W, H).data, all = [];
    for (let i = 0; i < d.length; i += 4 * 3) { const b = lum(d[i], d[i + 1], d[i + 2]); all.push((Math.max(l, b) + 0.05) / (Math.min(l, b) + 0.05)); }
    all.sort((a, b) => a - b);
    // The worst twentieth of the pixels: single stars don't count, a whole band of sky does.
    const worst = all[Math.floor(all.length * 0.05)], large = t.size >= 24 || (t.size >= 18.66 && t.weight >= 700), need = large ? 3 : 4.5;
    if (worst < need - 0.05) bad.push({ text: t.text, contrast: Math.round(worst * 100) / 100, need, size: t.size });
  }
  return bad;
};
