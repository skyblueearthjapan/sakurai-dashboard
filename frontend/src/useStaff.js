import { useEffect, useState, useRef, useCallback } from 'react';
import { api, openEventStream } from './api.js';

export function useStaff() {
  const [staff, setStaff] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const pendingRef = useRef(new Map());

  const refresh = useCallback(async () => {
    const list = await api.listStaff();
    setStaff(list);
    setLoaded(true);
  }, []);

  // サーバから届いたメンバーに、まだ送信していないローカル編集を上書きし直す。
  // これをしないと、入力中（250ms のデバウンス待ち）に自分や他人の操作で staff.updated が
  // 飛んできた瞬間、サーバ側の古い値で入力欄が巻き戻り、打鍵が失われる。
  const withPending = useCallback((m) => {
    const pending = pendingRef.current.get(m.id);
    return pending ? { ...m, ...pending.patch } : m;
  }, []);

  useEffect(() => {
    refresh().catch(console.error);

    const es = openEventStream({
      onUpdated: (m) => setStaff(prev => prev.map(s => s.id === m.id ? withPending(m) : s)),
      onCreated: (m) => setStaff(prev => prev.some(s => s.id === m.id) ? prev : [...prev, m]),
      onDeleted: ({ id }) => setStaff(prev => prev.filter(s => s.id !== id)),
      onReset:   (list) => setStaff(list),
      onResync:  () => refresh().catch(console.error),
    });
    return () => es.close();
  }, [refresh, withPending]);

  const updateStaff = useCallback((id, patch) => {
    setStaff(prev => prev.map(s => s.id === id ? { ...s, ...patch } : s));
    const existing = pendingRef.current.get(id);
    if (existing) clearTimeout(existing.timer);
    const merged = { ...(existing?.patch || {}), ...patch };
    const timer = setTimeout(() => {
      // pending の解除は「サーバが受理してから」。送信前に消すと、その隙間に届いた
      // staff.updated（他人の操作や予定追加でも飛ぶ）が入力中の値を巻き戻してしまう。
      const done = () => {
        if (pendingRef.current.get(id)?.patch === merged) pendingRef.current.delete(id);
      };
      api.patchStaff(id, merged).then(done).catch(err => {
        done();
        console.error('patch failed', err);
        refresh();
      });
    }, 250);
    pendingRef.current.set(id, { patch: merged, timer });
  }, [refresh]);

  const addStaff = useCallback(async ({ name, role }) => {
    const created = await api.createStaff({ name, role });
    setStaff(prev => prev.some(s => s.id === created.id) ? prev : [...prev, created]);
  }, []);

  const deleteStaff = useCallback(async (id) => {
    await api.deleteStaff(id);
    setStaff(prev => prev.filter(s => s.id !== id));
  }, []);

  // POST のレスポンスが返るより先に、サーバの staff.updated（同じ行を含む）が SSE で届くことがある。
  // その場合そのまま push すると同じ id が 2 件並ぶので、必ず id で重複を弾く。
  const appendById = (list, created) =>
    (list || []).some(x => x.id === created.id) ? (list || []) : [...(list || []), created];

  const addAttach = useCallback(async (id, file) => {
    const { id: _ignored, ...rest } = file;
    const created = await api.addAttachment(id, rest);
    setStaff(prev => prev.map(s => s.id === id
      ? { ...s, attachments: appendById(s.attachments, created) }
      : s));
  }, []);

  const removeAttach = useCallback(async (id, fid) => {
    await api.removeAttachment(id, fid);
    setStaff(prev => prev.map(s => s.id === id
      ? { ...s, attachments: (s.attachments || []).filter(a => a.id !== fid) }
      : s));
  }, []);

  // 予定は id をサーバが採番するため、レスポンスをそのまま追加する
  const addEvent = useCallback(async (id, ev) => {
    const created = await api.addEvent(id, ev);
    setStaff(prev => prev.map(s => s.id === id
      ? { ...s, events: appendById(s.events, created) }
      : s));
  }, []);

  const removeEvent = useCallback(async (id, eid) => {
    try {
      await api.removeEvent(id, eid);
    } catch (err) {
      // 二重クリックなどで既に消えている場合の 404 は「消えている」ので成功扱いにする。
      // ここでエラーにすると、削除は成功しているのに失敗ダイアログが出る。
      if (!String(err?.message || '').startsWith('404')) throw err;
    }
    setStaff(prev => prev.map(s => s.id === id
      ? { ...s, events: (s.events || []).filter(e => e.id !== eid) }
      : s));
  }, []);

  const resetAll = useCallback(async () => {
    await api.reset();
    await refresh();
  }, [refresh]);

  return {
    staff, loaded, refresh, updateStaff, addStaff, deleteStaff,
    addAttach, removeAttach, addEvent, removeEvent, resetAll,
  };
}
