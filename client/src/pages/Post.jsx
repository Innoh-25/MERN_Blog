// In client/src/pages/Post.jsx - Add edit functionality
import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import useApi from '../hooks/useApi';
import { postService } from '../services/api';

const Post = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const [comment, setComment] = useState('');
  
  const { data: post, loading, error, execute } = useApi(
    () => postService.getPost(id),
    null,
    true
  );

  // Check if current user is the author of the post
  const isAuthor = isAuthenticated && post && post.author && 
                  (post.author._id === user.id || user.role === 'admin');

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;

    try {
      await postService.addComment(post._id, { content: comment });
      setComment('');
      // Refresh post data to show new comment
      execute();
    } catch (err) {
      console.error('Failed to add comment:', err);
      alert('Failed to add comment: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleEditPost = () => {
    navigate(`/edit-post/${post._id}`);
  };

  const handleDeletePost = async () => {
    if (!window.confirm('Are you sure you want to delete this post? This action cannot be undone.')) {
      return;
    }

    try {
      await postService.deletePost(post._id);
      navigate('/');
    } catch (err) {
      console.error('Failed to delete post:', err);
      alert('Failed to delete post: ' + (err.response?.data?.error || err.message));
    }
  };

  if (loading) return <div className="loading">Loading post...</div>;
  if (error) return <div className="error">Error: {error.message}</div>;
  if (!post) return <div className="error">Post not found</div>;

  return (
    <div className="container">
      {/* Action Buttons for Author */}
      {isAuthor && (
        <div style={{ 
          display: 'flex', 
          gap: '1rem', 
          marginBottom: '2rem',
          padding: '1rem',
          backgroundColor: '#f8f9fa',
          borderRadius: '8px',
          border: '1px solid #dee2e6'
        }}>
          <button onClick={handleEditPost} className="btn btn-primary">
            ✏️ Edit Post
          </button>
          <button onClick={handleDeletePost} className="btn btn-danger">
            🗑️ Delete Post
          </button>
        </div>
      )}

      <Link to="/" className="btn btn-primary" style={{ marginBottom: '1rem' }}>
        ← Back to Posts
      </Link>
      
      <article className="post-card">
        <h1>{post.title}</h1>
        <div className="post-meta">
          <span>👤 By {post.author?.username}</span>
          <span>📅 {new Date(post.createdAt).toLocaleDateString()}</span>
          <span>🏷️ {post.category?.name}</span>
          <span>👁️ {post.viewCount} views</span>
        </div>
        
        {/* Featured Image */}
        {post.hasFeaturedImage && (
          <img 
            src={postService.getPostImageUrl(post._id)}
            alt={post.title}
            style={{
              width: 'autofit',
              maxHeight: 'autofit',
              objectFit: 'cover',
              borderRadius: '8px',
              margin: '1rem 0'
            }}
          />
        )}
        
        <div style={{ marginTop: '2rem', lineHeight: '1.8' }}>
          {post.content}
        </div>

        {/* Tags */}
        {post.tags && post.tags.length > 0 && (
          <div style={{ marginTop: '2rem' }}>
            <strong>Tags: </strong>
            {post.tags.map((tag, index) => (
              <span key={index} style={{
                backgroundColor: '#4361ee',
                color: 'white',
                padding: '0.25rem 0.5rem',
                borderRadius: '4px',
                fontSize: '0.8rem',
                margin: '0 0.25rem'
              }}>
                {tag}
              </span>
            ))}
          </div>
        )}
      </article>

      {/* Comments Section remains the same */}
      <section className="card" style={{ marginTop: '2rem' }}>
        <h3>Comments ({post.comments?.length || 0})</h3>
        
        {/* Add Comment Form */}
        {isAuthenticated && (
          <form onSubmit={handleAddComment} style={{ marginBottom: '2rem' }}>
            <div className="form-group">
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a comment..."
                className="form-control"
                rows="4"
                required
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Add Comment
            </button>
          </form>
        )}

        {/* Comments List */}
        {post.comments && post.comments.length > 0 ? (
          post.comments.map((comment, index) => (
            <div key={index} style={{ 
              padding: '1rem', 
              borderBottom: '1px solid #eee',
              marginBottom: '1rem'
            }}>
              <div style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>
                {comment.user?.username || 'Anonymous'}
              </div>
              <div>{comment.content}</div>
              <div style={{ fontSize: '0.8rem', color: '#666', marginTop: '0.5rem' }}>
                {new Date(comment.createdAt).toLocaleDateString()}
              </div>
            </div>
          ))
        ) : (
          <p>No comments yet. Be the first to comment!</p>
        )}
      </section>
    </div>
  );
};

export default Post;