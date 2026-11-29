// 卡片排序规则：构建期（SSR）与浏览器里的重排必须用同一份，否则搜索前后顺序会对不上。
//
// 约束同 link-data.mjs：不 import 任何 node 内建模块，`node --test` 与浏览器都能直接跑。

/** 同日期时按标题，保证两次渲染顺序稳定 */
const byTitle = (a, b) => String(a.title ?? '').localeCompare(String(b.title ?? ''), 'zh-Hans-CN');

/** 新的在前 */
export const compareNewest = (a, b) => {
  const added = String(a.added ?? '');
  const other = String(b.added ?? '');
  if (added !== other) return added < other ? 1 : -1;
  return byTitle(a, b);
};

/** 前缀已由 parseQuery 剥掉；没有自由词时（含纯前缀查询）维持原时间序。 */
export const searchOrder = (text) => {
  const terms = text.toLowerCase().match(/\S+/g) ?? [];
  if (!terms.length) return compareNewest;
  const phrase = terms.join(' ');
  const rank = (title) => {
    const name = title.trim().toLowerCase().replace(/\s+/g, ' ');
    if (name === phrase) return 0;
    if (terms.every((term) => name.includes(term))) return 1;
    return terms.some((term) => name.includes(term)) ? 2 : 3;
  };
  return (a, b) => rank(a.title) - rank(b.title) || compareNewest(a, b);
};

/** 不改原数组 */
export const sortLinks = (rows) => [...rows].sort(compareNewest);
