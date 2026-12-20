import { useEffect, useState } from 'react';
import { api } from '../api.js';
import PostCard from './PostCard.jsx';

export default function Feed() {
  const [posts, setPosts] = useState([]);
  const [sort, setSort] = useState('new');
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  const load = () =>
    api.posts(sort)
      .then((data) => setPosts(data.posts))
      .catch((err) => setError(err.message));

  useEffect(() => { load(); }, [sort]);

  const submit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      await api.createPost(text);
      setText('');
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <form className="card" onSubmit={submit}>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={1000}
          placeholder="Share something... use #hashtags"
        />
        <button>Post</button>
      </form>

      <div className="tabs">
        <button className={sort === 'new' ? 'active' : ''} onClick={() => setSort('new')}>Latest</button>
        <button className={sort === 'popular' ? 'active' : ''} onClick={() => setSort('popular')}>Top liked</button>
      </div>

      {error && <p className="error">{error}</p>}
      {posts.map((post) => (
        <PostCard key={post._id} post={post} onChange={load} />
      ))}
      {posts.length === 0 && !error && <p className="muted">No posts yet.</p>}
    </div>
  );
}
