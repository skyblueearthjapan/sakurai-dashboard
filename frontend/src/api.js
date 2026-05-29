const BASE = '/api';

async function jsonOrThrow(res) {
  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error(`${res.status} ${res.statusText}: ${t}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  listStaff: () => fetch(`${BASE}/staff`).then(jsonOrThrow),

  createStaff: (payload) => fetch(`${BASE}/staff`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).then(jsonOrThrow),

  patchStaff: (id, patch) => fetch(`${BASE}/staff/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  }).then(jsonOrThrow),

  deleteStaff: (id) => fetch(`${BASE}/staff/${id}`, { method: 'DELETE' }).then(jsonOrThrow),

  addAttachment: (id, payload) => fetch(`${BASE}/staff/${id}/attachments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).then(jsonOrThrow),

  removeAttachment: (staffId, attachId) =>
    fetch(`${BASE}/staff/${staffId}/attachments/${attachId}`, { method: 'DELETE' }).then(jsonOrThrow),

  reset: () => fetch(`${BASE}/reset`, { method: 'POST' }).then(jsonOrThrow),

  listAccessEmails: () => fetch(`${BASE}/access-emails`).then(jsonOrThrow),

  addAccessEmail: (email) => fetch(`${BASE}/access-emails`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  }).then(jsonOrThrow),

  removeAccessEmail: (email) => fetch(`${BASE}/access-emails/${encodeURIComponent(email)}`, {
    method: 'DELETE',
  }).then(jsonOrThrow),
};

export function openEventStream({ onUpdated, onCreated, onDeleted, onReset }) {
  const es = new EventSource(`${BASE}/events`);
  es.addEventListener('staff.updated', (e) => onUpdated?.(JSON.parse(e.data)));
  es.addEventListener('staff.created', (e) => onCreated?.(JSON.parse(e.data)));
  es.addEventListener('staff.deleted', (e) => onDeleted?.(JSON.parse(e.data)));
  es.addEventListener('staff.reset',   (e) => onReset?.(JSON.parse(e.data)));
  return es;
}
