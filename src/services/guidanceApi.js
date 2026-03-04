export async function fetchLatestChangeId() {
  const res = await api.get('/guidance/changelog/latest_id/');
  return res.data?.latest_id ?? 0;
}
import api from '../api';

export async function fetchHelpArticles(params = {}) {
  const res = await api.get('/guidance/help-articles/', { params });
  return res.data;
}

export async function fetchHelpByTag(tags = [], options = {}) {
  const params = new URLSearchParams();
  tags.forEach(t => params.append('tag', t));
  if (options.search) params.set('search', options.search);
  if (options.page_size) params.set('page_size', String(options.page_size));
  const res = await api.get(`/guidance/help-articles/by_tag/?${params.toString()}`);
  return res.data;
}

export async function fetchHelpTags() {
  const res = await api.get('/guidance/help-articles/tags/');
  return Array.isArray(res.data) ? res.data : [];
}

export async function fetchChangelog(params = {}) {
  const res = await api.get('/guidance/changelog/', { params });
  return res.data;
}


export async function getMajorSeen() {
  // Returns { seen_ids: [...] }
  const res = await api.get('/guidance/major-seen/');
  return res.data;
}

export async function setMajorSeen(data) {
  // Accepts { major_id: ... }
  const res = await api.post('/guidance/major-seen/', data);
  return res.data;
}

// Product tour status per user (server-side persistence)
export async function getTourStatus(version) {
  const params = version ? { params: { version } } : undefined;
  const res = await api.get('/guidance/tour-status/', params);
  return res.data;
}

export async function setTourStatus({ version, status }) {
  const res = await api.post('/guidance/tour-status/', { version, status });
  return res.data;
}
