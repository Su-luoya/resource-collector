import assert from 'node:assert/strict';
import test from 'node:test';
import { facetHref, tagGroups } from '../src/lib/tags.mjs';

const sections = [
  {
    id: 'ml',
    facets: [
      { id: 'kind', values: [{ id: 'doc', label: '教程' }, { id: 'pkg', label: '方法包' }] },
      { id: 'lang', values: [{ id: 'python', label: 'Python' }] },
    ],
  },
  { id: 'lit', facets: [{ id: 'kind', values: [{ id: 'doc', label: '文献与教程' }] }] },
  {
    id: 'scholar',
    facets: [
      { id: 'field', values: [{ id: 'asset', label: '资产定价' }] },
      { id: 'topic', values: [{ id: 'asset', label: '资产定价' }] },
    ],
  },
];

const rows = [
  { url: 'https://a.b', section: ['ml', 'lit'], facets: { ml: { kind: ['doc'], lang: ['python'] }, lit: { kind: 'doc' } } },
  { url: 'https://c.d', section: ['ml'], facets: { ml: { kind: 'pkg', lang: ['python'] } } },
  { url: 'https://e.f', section: ['scholar'], facets: { scholar: { field: ['asset'], topic: ['asset'] } } },
];

test('同代号不同名各回分区，旧取值页给出选择而不是混合列表', () => {
  const doc = tagGroups(rows, sections).find((group) => group.value === 'doc');
  assert.equal(doc.label, null);
  assert.deepEqual(doc.rows, []);
  assert.deepEqual(doc.choices.map(({ sid, fid, label }) => [label, facetHref('/base/', doc, sid, fid, 'doc')]), [
    ['教程', '/base/ml/#kind=doc'], ['文献与教程', '/base/lit/#kind=doc'],
  ]);
  const onlyMl = { ...rows[0], section: ['ml'] };
  assert.equal(tagGroups([onlyMl], sections).find((g) => g.value === 'doc').label, null);
});

test('同代号同名可跨分区，保留原条目顺序', () => {
  const shared = [...sections, { id: 'metrics', facets: [{ id: 'lang', values: [{ id: 'python', label: 'Python' }] }] }];
  const extra = { url: 'https://g.h', section: ['metrics'], facets: { metrics: { lang: ['python'] } } };
  const py = tagGroups([extra, ...rows], shared).find((group) => group.value === 'python');
  assert.deepEqual(py.rows, [extra, ...rows.slice(0, 2)]);
  assert.equal(facetHref('/base/', py, 'ml', 'lang', 'python'), '/base/t/python/');
});

test('同一条资源在两条轴上标了同一个值，只算一次', () => {
  const asset = tagGroups(rows, sections).find((group) => group.value === 'asset');
  assert.equal(asset.rows.length, 1);
});

test('按条目数从多到少分组', () => {
  assert.deepEqual(tagGroups(rows, sections).map((group) => group.value), ['python', 'asset', 'doc', 'pkg']);
});
