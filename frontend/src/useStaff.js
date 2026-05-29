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

  useEffect(() => {
    refresh().catch(console.error);

    const es = openEventStream({
      onUpdated: (m) => setStaff(prev => prev.map(s => s.id === m.id ? m : s)),
      onCreated: (m) => setStaff(prev => prev.some(s => s.id === m.id) ? prev : [...prev, m]),
      onDeleted: ({ id }) => setStaff(prev => prev.filter(s => s.id !== id)),
      onReset:   (list) => setStaff(list),
    });
    return () => es.close();
  }, [refresh]);

  const updateStaff = useCallback((id, patch) => {
    setStaff(prev => prev.map(s => s.id === id ? { ...s, ...patch } : s));
    const existing = pendingRef.current.get(id);
    if (existing) clearTimeout(existing.timer);
    const merged = { ...(existing?.patch || {}), ...patch };
    const timer = setTimeout(() => {
      pendingRef.current.delete(id);
      api.patchStaff(id, merged).catch(err => {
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

  const addAttach = useCallback(async (id, file) => {
    const { id: _ignored, ...rest } = file;
    const created = await api.addAttachment(id, rest);
    setStaff(prev => prev.map(s => s.id === id
      ? { ...s, attachments: [...(s.attachments || []), created] }
      : s));
  }, []);

  const removeAttach = useCallback(async (id, fid) => {
    await api.removeAttachment(id, fid);
    setStaff(prev => prev.map(s => s.id === id
      ? { ...s, attachments: (s.attachments || []).filter(a => a.id !== fid) }
      : s));
  }, []);

  const resetAll = useCallback(async () => {
    await api.reset();
    await refresh();
  }, [refresh]);

  return { staff, loaded, updateStaff, addStaff, deleteStaff, addAttach, removeAttach, resetAll };
}
