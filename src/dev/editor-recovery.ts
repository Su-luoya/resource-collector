// 快捷撤销和隔天恢复都用服务端的同一份本机快照；浏览器不保存资源正文。
import { $, type DeletionInfo, type Deps } from './editor-shared';
import { toast, type ToastHandle } from './toast';

export function setupRecovery({ send, flash, refresh, guardBatch }: Deps) {
  const button = $<HTMLButtonElement>('dev-restore');
  let latest: DeletionInfo | null = null;
  let quick: ToastHandle | undefined;
  let restoring = false;

  async function restore(id: string) {
    if (restoring || !guardBatch('恢复资源')) return;
    restoring = button.disabled = true;
    const wait = toast('正在恢复上次删除…', { tone: 'busy', timeout: 0 });
    const reply = await send('last-deletion', { id });
    wait.close();
    restoring = button.disabled = false;
    if (!reply.ok) {
      toast(reply.errors?.join('；') || reply.message || '恢复失败', { tone: 'bad' });
      await load(false);
      return;
    }
    show(null, false);
    flash(reply.message || '已恢复');
    refresh(reply);
  }

  function show(info: DeletionInfo | null, offer: boolean) {
    latest = info;
    button.hidden = !info;
    quick?.close();
    if (!info) return;
    button.textContent = '恢复上次删除（' + info.count + ' 条）';
    button.title = new Date(info.at).toLocaleString() + ' · 只补回仍然缺失的资源';
    const left = info.at + 12_000 - Date.now();
    if (offer && left > 0) quick = toast('已删除 ' + info.count + ' 条', {
      tone: 'ok', timeout: left, detail: '稍后也可从工具条恢复；已有地址不会被覆盖。',
      action: { label: '撤销', run: () => restore(info.id) },
    });
  }

  async function load(offer = true) {
    const previous = latest;
    const reply = await send('last-deletion');
    if (reply.ok && previous === latest) show(reply.deletion ?? null, offer);
  }
  button.addEventListener('click', () => { if (latest) void restore(latest.id); });
  void load();
  return (info: DeletionInfo) => show(info, true);
}
