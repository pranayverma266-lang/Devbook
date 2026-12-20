import { useState } from 'react';
import { api } from '../api.js';

export default function PostCard({ post, onChange }) {
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  const toggleLike = async () => {
    try {
      await api.like(post._id);
      onChange(); // reload the feed so the count updates
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleComments = async () => {
    if (!showComments) {
      try {
        const data = await api.comments(post._id);
        setComments(data.comments);
      } catch (err) {
        setError(err.message);
        return;
      }
    }
    setShowComments(!showComments);
  };

  const sendComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    try {
      const data = await api.addComment(post._id, comment);
      setComments([...comments, data.comment]);
      setComment('');
      onChange();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <article className="card">
      <div className="author">
        <span className="avatar">{post.author.name.charAt(0)}</span>
        <div>
          <b>{post.author.name}</b>
          <div className="muted">{post.author.profile?.status}</div>
        </div>
      </div>

      <p>{post.text}</p>
      <div className="tags">
        {post.tags.map((tag) => <span key={tag}>#{tag}</span>)}
      </div>

      <div className="actions">
        <button onClick={toggleLike}>
          {post.likedByMe ? 'Unlike' : 'Like'} ({post.likesCount})
        </button>
        <button onClick={toggleComments}>
          Comments ({post.commentsCount})
        </button>
      </div>

      {error && <p className="error">{error}</p>}

      {showComments && (
        <div className="comments">
          {comments.map((c) => (
            <div className="comment" key={c._id}>
              <b>{c.user?.name}</b> {c.text}
            </div>
          ))}
          <form onSubmit={sendComment} className="comment-form">
            <input
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write a comment"
              maxLength={500}
            />
            <button>Send</button>
          </form>
        </div>
      )}
    </article>
  );
}
