// 先看整张词表定含义：即使某个分区暂时没有条目，也不能让同一个链接换含义。
export const tagGroups = (rows = [], sections = []) => {
  const groups = new Map();
  for (const { id: sid, facets } of sections) {
    for (const { id: fid, values } of facets ?? []) {
      for (const { id: value, label } of values ?? []) {
        const group = groups.get(value) ?? { value, label, choices: [], members: new Set() };
        if (group.label !== label) group.label = null;
        const matches = rows.filter((row) => {
          if (!row.section?.includes(sid)) return false;
          const v = row.facets?.[sid]?.[fid];
          return Array.isArray(v) ? v.includes(value) : v === value;
        });
        if (matches.length) group.choices.push({ sid, fid, label, count: matches.length });
        for (const row of matches) group.members.add(row);
        groups.set(value, group);
      }
    }
  }
  return [...groups.values()].filter((g) => g.members.size)
    .sort((a, b) => b.members.size - a.members.size || a.value.localeCompare(b.value))
    .map(({ value, label, choices, members }) => ({
      value, label, choices,
      // 歧义旧地址只列分区入口，不再拼一页混合结果；其它页保留时间序。
      rows: label ? rows.filter((row) => members.has(row)) : [],
    }));
};

export const facetHref = (base, group, sid, fid, value) =>
  group?.label ? `${base}t/${value}/` : `${base}${sid}/#${new URLSearchParams({ [fid]: value })}`;
