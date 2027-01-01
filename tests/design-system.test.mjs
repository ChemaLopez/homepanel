import test from 'node:test'
import assert from 'node:assert/strict'
import {
  exampleDocument,
  panelEntries,
  panelModel,
  previewSelection,
  snapshot,
  source,
} from '@homepanel/schema'
import { repository } from '../apps/api/src/server/database/repository.ts'

test('La referencia distingue la recuperación local de una publicación confirmada en este panel', () => {
  const db = repository(':memory:', 'panel')
  try {
    const local = db.save(exampleDocument(), 'homepanel')
    const newer = db.save(exampleDocument(), 'homepanel')
    assert.equal(db.screen('homepanel', 0), null)
    assert.equal(db.screen('homepanel', local.revision).published, false)
    const failed = db.enqueue(newer.revision, 'publish')
    db.record(failed, { kind: 'failed', message: 'Interrumpido' })
    assert.equal(db.screen('homepanel', local.revision).revision, local.revision)
    const installed = db.enqueue(newer.revision, 'publish')
    db.record(installed, { kind: 'complete', message: 'Reconectado' })
    db.save(exampleDocument(), 'homepanel')
    assert.equal(db.screen('homepanel', local.revision).revision, newer.revision)
    assert.equal(db.screen('homepanel', 0).published, true)
    assert.equal(db.screen('other', local.revision), null)
  } finally {
    db.close()
  }
})

test('El catálogo y el editor conservan las capacidades, los vínculos y el orden del panel', () => {
  const doc = snapshot(exampleDocument())
  const lamp = doc.selection.devices.find((d) => d.domain === 'light')
  lamp.key = 'stable'
  lamp.controls = ['brightness', 'rgb_color', 'effect']
  lamp.effects = ['Uno', 'Dos']
  const model = panelModel(doc.selection, doc)
  const live = {
    ...lamp,
    area: 'Otra',
    name: 'Otro',
    controls: [],
    effects: [],
    state: 'on',
    brightness: 0,
  }
  const config = previewSelection(doc.selection, [live])
  assert.deepEqual(panelModel(config, doc).records, model.records)
  const entry = panelEntries({ ...doc, selection: config }).Dispositivos.find(
    (e) => e.tile.type === 'light-card',
  )
  assert.equal(source(entry.tile).entityId, lamp.id)
  assert.deepEqual(entry.card.controls[0], { ...lamp, state: 'on', brightness: 0 })
  assert.equal(lamp.state, undefined)
  const replaced = previewSelection(doc.selection, [{ ...live, key: 'other' }])
  assert.equal(replaced.devices.find((d) => d.id === lamp.id).state, 'unavailable')
  assert.equal(previewSelection(doc.selection).devices.find((d) => d.id === lamp.id).state, 'on')
})
