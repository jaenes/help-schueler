import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPRUECHE, waehleSpruch } from './motivation.ts';

const lage = { offen: 3, ueberfaellig: 0, heute: 0, ohnePrio: 0 };

test('Nie zweimal hintereinander derselbe Spruch', () => {
  let alt = waehleSpruch(lage);
  for (let i = 0; i < 50; i++) {
    const neu = waehleSpruch(lage);
    assert.notEqual(neu, alt);
    alt = neu;
  }
});

test('Situativ: Überfälliges und leeres Board', () => {
  assert.ok((SPRUECHE.ueberfaellig as readonly string[]).includes(waehleSpruch({ ...lage, ueberfaellig: 2 }, () => 0.1)));
  assert.ok((SPRUECHE.leer as readonly string[]).includes(waehleSpruch({ ...lage, offen: 0 }, () => 0.9)));
  assert.ok((SPRUECHE.allgemein as readonly string[]).includes(waehleSpruch({ ...lage, ueberfaellig: 2 }, () => 0.9)));
});
