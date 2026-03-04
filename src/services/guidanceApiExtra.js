import api from '../api';

export async function fetchHelpGuides(params = {}) {
  return api.get('/guidance/help-articles/', { params: { ...params, kind: 'text' } }).then(res => res.data);
}

export async function fetchHelpVideos(params = {}) {
  return api.get('/guidance/help-articles/', { params: { ...params, kind: 'video' } }).then(res => res.data);
}
