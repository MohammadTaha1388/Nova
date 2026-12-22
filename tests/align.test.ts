import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDocument, newLayer } from '../src/document/ops.ts';
import { makeAlignLayers } from '../src/document/align.ts';
test('align layers to common left edge and undo',()=>{const d=createDocument('d',300,200),a=newLayer('shape','a'),b=newLayer('shape','b');a.shape={type:'rect',fill:'#f00',stroke:'none',strokeWidth:0,width:40,height:20};b.shape={type:'rect',fill:'#0f0',stroke:'none',strokeWidth:0,width:20,height:20};a.transform.x=5;b.transform.x=90;d.layers.push(a,b);const c=makeAlignLayers(d,[a.id,b.id],'left');c.execute();assert.equal(a.transform.x,5);assert.equal(b.transform.x,5);c.undo();assert.equal(b.transform.x,90)});
