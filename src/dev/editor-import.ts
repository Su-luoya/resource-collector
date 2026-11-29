// 书签预览只拆分已就绪 / 待补分类。待补的走粘贴 URL 已有的逐条确认表单。
import { $, externalLink, type Deps, type Draft, type ImportDraft, type ImportReply } from './editor-shared';

export const setupImport = (
  { send, flash, refresh }: Deps,
  review: (pending: Draft[], ready: Draft[]) => void,
) => {
  const fileInput = $<HTMLInputElement>('dev-import-file');
  const source = $<HTMLDialogElement>('dev-batch-dialog');
  const urlStart = $<HTMLButtonElement>('dev-batch-start');
  const sourceMsg = $('dev-batch-msg');
  const dialog = $<HTMLDialogElement>('dev-import-dialog');
  const list = $('dev-import-list');
  const summary = $('dev-import-summary');
  const msg = $('dev-import-msg');
  const next = $<HTMLButtonElement>('dev-import-commit');
  const readyOnly = $<HTMLButtonElement>('dev-import-ready');
  const close = $<HTMLButtonElement>('dev-import-close');
  let ready: ImportDraft[] = [];
  let pending: ImportDraft[] = [];

  function preview(reply: ImportReply) {
    const drafts = reply.drafts ?? [];
    ready = drafts.filter((row) => row.ready);
    pending = drafts.filter((row) => !row.ready);
    const total = reply.total ?? drafts.length;
    summary.textContent = `文件里共 ${total} 条：${ready.length} 条已就绪，${pending.length} 条待补分类，${total - drafts.length} 条重复或无效。导入后标为待看，简介暂用占位文字。`;
    list.replaceChildren();
    for (const row of drafts.slice(0, 200)) {
      const line = document.createElement('p');
      line.textContent = `${row.ready ? '已就绪' : '待补分类'} · ${row.title}${row.folder ? '（' + row.folder + '）' : ''} `;
      line.append(externalLink('打开', row.url));
      list.append(line);
    }
    msg.textContent = drafts.length > 200 ? '预览只列前 200 条；确认时处理全部。' : '';
    next.textContent = pending.length ? `补分类（${pending.length} 条）` : ready.length ? `导入 ${ready.length} 条` : '没有新条目';
    next.disabled = !drafts.length;
    readyOnly.hidden = !(ready.length && pending.length);
    readyOnly.textContent = `只导入已就绪的 ${ready.length} 条`;
    source.close();
    dialog.showModal();
  }

  close.addEventListener('click', () => dialog.close());
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    if (file.size > 8_000_000) {
      sourceMsg.textContent = '书签文件太大（上限 8 MB）';
      return;
    }
    fileInput.disabled = urlStart.disabled = true;
    sourceMsg.textContent = '正在读取书签…';
    try {
      const reply = await send<ImportReply>('import-bookmarks', { html: await file.text() });
      if (!source.open) return;
      if (reply.ok) preview(reply);
      else sourceMsg.textContent = reply.message ?? '读不出这个书签文件';
    } catch {
      sourceMsg.textContent = '无法读取文件，请重新选择。';
    } finally {
      fileInput.disabled = urlStart.disabled = false;
    }
  });

  const saveReady = async () => {
    next.disabled = readyOnly.disabled = close.disabled = true;
    msg.textContent = '写入中…';
    const reply = await send('import-bookmarks', { commit: true, rows: ready });
    next.disabled = readyOnly.disabled = close.disabled = false;
    if (!reply.ok) {
      msg.textContent = reply.errors?.join('；') || reply.message || '导入失败';
      return;
    }
    flash(reply.message || `已导入 ${ready.length} 条`);
    dialog.close();
    refresh(reply);
  };
  dialog.addEventListener('cancel', (event) => { if (close.disabled) event.preventDefault(); });
  readyOnly.addEventListener('click', saveReady);
  next.addEventListener('click', () => {
    if (!pending.length) return void saveReady();
    dialog.close();
    review(pending.map((row) => ({ ...row, hint: row.folder ? `书签文件夹：${row.folder}` : '' })), ready);
  });
};
