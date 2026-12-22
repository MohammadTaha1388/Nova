// NOVA render - SVG export. Turns a NovaDocument into a standalone SVG string.
// Zero dependencies. Handles transforms, opacity, blend modes, shapes, text,
// and groups (children resolved recursively by id).
import type { NovaDocument, NovaProject, Layer, Transform } from '../project/types.ts';

const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const num = (n: number): string => {
  const v = Number.isFinite(n) ? n : 0;
  return String(Math.round(v * 1000) / 1000);
};

function transformStr(t: Transform): string {
  const parts: string[] = [];
  if (t.x !== 0 || t.y !== 0) parts.push(`translate(${num(t.x)} ${num(t.y)})`);
  if (t.rotation !== 0) parts.push(`rotate(${num(t.rotation)})`);
  const sx = t.scaleX * (t.flipH ? -1 : 1);
  const sy = t.scaleY * (t.flipV ? -1 : 1);
  if (sx !== 1 || sy !== 1) parts.push(`scale(${num(sx)} ${num(sy)})`);
  return parts.join(' ');
}

function resolve(doc: NovaDocument, id: string): Layer | undefined {
  return doc.layers.find((l) => l.id === id);
}

function shapeMarkup(shape: Layer['shape']): string {
  if (!shape) return '';
  const fill = shape.fill || 'none';
  const stroke = shape.stroke || 'none';
  const sw = shape.strokeWidth || 0;
  switch (shape.type) {
    case 'rect':
      return `<rect width="${num(shape.width)}" height="${num(shape.height)}" fill="${esc(fill)}" stroke="${esc(stroke)}" stroke-width="${num(sw)}"/>`;
    case 'ellipse':
      return `<ellipse cx="${num(shape.width / 2)}" cy="${num(shape.height / 2)}" rx="${num(shape.width / 2)}" ry="${num(shape.height / 2)}" fill="${esc(fill)}" stroke="${esc(stroke)}" stroke-width="${num(sw)}"/>`;
    case 'line':
      return `<line x1="0" y1="0" x2="${num(shape.width)}" y2="${num(shape.height)}" stroke="${esc(stroke)}" stroke-width="${num(sw)}"/>`;
    case 'polygon': {
      const pts = (shape.points ?? []).map(num).join(',');
      return `<polygon points="${pts}" fill="${esc(fill)}" stroke="${esc(stroke)}" stroke-width="${num(sw)}"/>`;
    }
    default:
      return '';
  }
}

function textMarkup(text: Layer['text']): string {
  if (!text) return '';
  const anchor = text.align === 'center' ? 'middle' : text.align === 'right' ? 'end' : 'start';
  return `<text font-family="${esc(text.fontFamily ?? 'sans-serif')}" font-size="${num(text.fontSize ?? 16)}" font-weight="${num(text.weight ?? 400)}" fill="${esc(text.color ?? '#000')}" text-anchor="${anchor}">${esc(text.content ?? '')}</text>`;
}

function layerMarkup(doc: NovaDocument, layer: Layer): string {
  const attrs: string[] = [];
  const t = transformStr(layer.transform);
  if (t) attrs.push(`transform="${t}"`);
  const opacity = layer.adjustments.opacity;
  if (opacity != null && opacity !== 1) attrs.push(`opacity="${num(opacity)}"`);
  if (layer.blend && layer.blend !== 'normal') attrs.push(`style="mix-blend-mode:${layer.blend}"`);
  const body = contentMarkup(doc, layer);
  return `<g${attrs.length ? ' ' + attrs.join(' ') : ''}>${body}</g>`;
}

function contentMarkup(doc: NovaDocument, layer: Layer): string {
  switch (layer.kind) {
    case 'shape':
      return shapeMarkup(layer.shape);
    case 'text':
      return textMarkup(layer.text);
    case 'group': {
      const kids = (layer.children ?? [])
        .map((id) => resolve(doc, id))
        .filter((l): l is Layer => !!l)
        .map((l) => layerMarkup(doc, l));
      return kids.join('');
    }
    case 'image':
      // Raster assets are referenced out-of-band; emit a placeholder rect.
      return layer.assetRef
        ? `<image data-asset="${esc(layer.assetRef)}" width="100" height="100"/>`
        : `<rect width="100" height="100" fill="none" stroke="#999" stroke-width="1"/>`;
    default:
      return '';
  }
}

export interface SvgOptions {
  /** Include XML declaration. Default true. */
  standalone?: boolean;
  /** Embed width/height attributes. Default true. */
  sized?: boolean;
}

// Render a full document (or the document inside a project) to SVG.
export function renderSvg(input: NovaDocument | NovaProject, opts: SvgOptions = {}): string {
  const standalone = opts.standalone !== false;
  const sized = opts.sized !== false;
  const doc: NovaDocument = 'document' in input ? input.document : input;
  const w = sized ? ` width="${num(doc.width)}" height="${num(doc.height)}"` : '';
  const bg = doc.background || 'transparent';
  const body = [
    bg !== 'transparent' ? `<rect width="100%" height="100%" fill="${esc(bg)}"/>` : '',
    ...doc.layers.filter((l) => l.visible).map((l) => layerMarkup(doc, l)),
  ].join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg"${w} viewBox="0 0 ${num(doc.width)} ${num(doc.height)}">${body}</svg>`;
  return standalone ? `<?xml version="1.0" encoding="UTF-8"?>
${svg}` : svg;
}
