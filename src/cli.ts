// NOVA Studio CLI - build documents & export SVG from the command line.
import { readFileSync } from 'node:fs';
import { createDocument, newLayer } from './document/ops.ts';
import { renderSvg } from './render/svg.ts';
import { serialize } from './project/serialize.ts';
import { deserialize } from './project/load.ts';

function help(): void {
  console.log(`NOVA Studio CLI

Usage:
  nova demo [--width W] [--height H]   Generate a sample .nova project
  nova svg <file.nova>                 Render a .nova file to SVG (stdout)
  nova demo-svg                        Generate a sample SVG to stdout
`);
}

function demoDocument(w = 400, h = 300): ReturnType<typeof createDocument> {
  const doc = createDocument('demo', w, h);
  doc.background = '#1e1e2e';

  const bg = newLayer('shape', 'bg');
  bg.shape = { type: 'rect', fill: '#313244', stroke: 'none', strokeWidth: 0, width: w, height: h };

  const circle = newLayer('shape', 'sun');
  circle.shape = { type: 'ellipse', fill: '#f9e2af', stroke: 'none', strokeWidth: 0, width: 60, height: 60 };
  circle.transform = { ...circle.transform, x: 40, y: 40 };

  const bar = newLayer('shape', 'bar');
  bar.shape = { type: 'rect', fill: '#89b4fa', stroke: 'none', strokeWidth: 0, width: 120, height: 30 };
  bar.transform = { ...bar.transform, x: 140, y: 120 };

  const label = newLayer('text', 'label');
  label.text = { content: 'NOVA', fontFamily: 'sans-serif', fontSize: 28, weight: 700, align: 'left', color: '#cdd6f4' };
  label.transform = { ...label.transform, x: 140, y: 200 };

  doc.layers.push(bg, circle, bar, label);
  return doc;
}

function main(argv: string[]): void {
  const cmd = argv.shift();
  switch (cmd) {
    case 'demo': {
      let w = 400;
      let h = 300;
      const wi = argv.indexOf('--width');
      const hi = argv.indexOf('--height');
      if (wi >= 0) w = Number(argv[wi + 1]) || w;
      if (hi >= 0) h = Number(argv[hi + 1]) || h;
      const doc = demoDocument(w, h);
      const proj = {
        schemaVersion: 2,
        appVersion: '0.2.0',
        document: doc,
        assets: {},
        metadata: { createdAt: new Date().toISOString(), modifiedAt: new Date().toISOString() },
      };
      process.stdout.write(serialize(proj));
      break;
    }
    case 'demo-svg':
      process.stdout.write(renderSvg(demoDocument()));
      break;
    case 'svg': {
      const file = argv[0];
      if (!file) { console.error('nova svg: missing input file'); process.exit(1); }
      const raw = readFileSync(file, 'utf8');
      const proj = deserialize(raw);
      process.stdout.write(renderSvg(proj));
      break;
    }
    default:
      help();
  }
}

main(process.argv.slice(2));
