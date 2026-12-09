import axios from 'axios';

export const http = axios.create({ baseURL: '/api' });

// Most endpoints answer { status: 'success', data }, a few return the raw object/list.
export const unwrap = (r) =>
  r.data && r.data.status === 'success' && 'data' in r.data ? r.data.data : r.data;

// Course cover images are served by FileController at /{fileName}
export const imgUrl = (name) => (name ? `/api/${name}` : null);

// Several backend endpoints bind plain form fields (no @RequestBody)
export const form = (obj) =>
  new URLSearchParams(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== ''));
