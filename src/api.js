// All calls go through /api (proxied to the Express server).
// credentials: 'include' sends the HTTP-only login cookie with every request.
async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data;
}

export const api = {
  me: () => request('/auth/me'),
  login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password } }),
  register: (name, email, password) => request('/auth/register', { method: 'POST', body: { name, email, password } }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  posts: (sort = 'new') => request(`/posts?sort=${sort}`),
  createPost: (text) => request('/posts', { method: 'POST', body: { text } }),
  like: (postId) => request(`/posts/${postId}/like`, { method: 'POST' }),
  comments: (postId) => request(`/posts/${postId}/comments`),
  addComment: (postId, text) => request(`/posts/${postId}/comments`, { method: 'POST', body: { text } }),
};
