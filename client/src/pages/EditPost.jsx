// client/src/pages/EditPost.jsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { postService, categoryService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ImageUpload from '../components/ImageUpload';

const EditPost = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    excerpt: '',
    category: '',
    tags: '',
    isPublished: true
  });
  const [featuredImage, setFeaturedImage] = useState(null);
  const [currentImage, setCurrentImage] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [postLoading, setPostLoading] = useState(true);
  const [error, setError] = useState('');

  // Fetch post data and categories
  useEffect(() => {
    const fetchData = async () => {
      try {
        setPostLoading(true);
        
        // Fetch post data
        const postResult = await postService.getPost(id);
        const post = postResult.data;
        
        // Check if user owns the post
        if (post.author._id !== user.id && user.role !== 'admin') {
          setError('You are not authorized to edit this post');
          setPostLoading(false);
          return;
        }

        // Set form data
        setFormData({
          title: post.title || '',
          content: post.content || '',
          excerpt: post.excerpt || '',
          category: post.category?._id || '',
          tags: post.tags?.join(', ') || '',
          isPublished: post.isPublished || false
        });

        // Set current image for preview if exists
        if (post.hasFeaturedImage) {
          setCurrentImage(postService.getPostImageUrl(post._id));
        }

        // Fetch categories
        const categoriesResult = await categoryService.getAllCategories();
        setCategories(categoriesResult.data || []);

      } catch (err) {
        console.error('Error fetching post data:', err);
        setError('Failed to load post data: ' + (err.response?.data?.error || err.message));
      } finally {
        setPostLoading(false);
      }
    };

    fetchData();
  }, [id, user]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleImageSelect = (file) => {
    setFeaturedImage(file);
  };

  const handleRemoveImage = () => {
    setFeaturedImage(null);
    setCurrentImage(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (!formData.category) {
      setError('Please select a category');
      setLoading(false);
      return;
    }

    try {
      const updateData = {
        title: formData.title,
        content: formData.content,
        excerpt: formData.excerpt,
        category: formData.category,
        tags: formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag),
        isPublished: formData.isPublished
      };

      // Add featured image if a new one was selected
      if (featuredImage) {
        updateData.featuredImage = featuredImage;
      } else if (!currentImage && !featuredImage) {
        // If no current image and no new image, remove the image
        updateData.removeFeaturedImage = 'true';
      }

      console.log('Updating post with data:', updateData);
      
      const result = await postService.updatePost(id, updateData);
      console.log('Post updated successfully:', result);
      
      // Redirect to the updated post
      navigate(`/posts/${result.data.slug}`);
    } catch (err) {
      console.error('Failed to update post:', err);
      setError('Failed to update post: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigate(-1); // Go back to previous page
  };

  if (postLoading) {
    return (
      <div className="loading">
        <h3>Loading post...</h3>
        <p>Please wait while we fetch the post data</p>
      </div>
    );
  }

  if (error && !loading) {
    return (
      <div className="error">
        <h3>Error</h3>
        <p>{error}</p>
        <button onClick={() => navigate('/')} className="btn btn-primary">
          Back to Home
        </button>
      </div>
    );
  }

  return (
    <div className="container">
      <h1>Edit Post</h1>
      
      <div style={{ 
        backgroundColor: '#e8f4f8', 
        padding: '1rem', 
        borderRadius: '8px', 
        marginBottom: '2rem',
        border: '1px solid #4fc3f7'
      }}>
        <strong>Note:</strong> You are editing an existing post. Changes will be saved immediately.
      </div>

      {error && (
        <div className="error" style={{ marginBottom: '1rem' }}>
          {error}
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="card">
        <div className="form-group">
          <label className="form-label">Title *</label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            className="form-control"
            required
            placeholder="Enter post title"
          />
        </div>

        {/* Image Upload Component */}
        <div className="form-group">
          <ImageUpload 
            onImageSelect={handleImageSelect}
            onRemoveImage={handleRemoveImage}
            currentImage={currentImage}
          />
          {currentImage && !featuredImage && (
            <div style={{ fontSize: '0.9rem', color: '#666', marginTop: '0.5rem' }}>
              ℹ️ Current image will be kept unless you upload a new one or remove it.
            </div>
          )}
        </div>

        <div className="form-group">
          <label className="form-label">Content *</label>
          <textarea
            name="content"
            value={formData.content}
            onChange={handleChange}
            className="form-control"
            rows="10"
            required
            placeholder="Write your post content here..."
          />
        </div>

        <div className="form-group">
          <label className="form-label">Excerpt (Optional)</label>
          <textarea
            name="excerpt"
            value={formData.excerpt}
            onChange={handleChange}
            className="form-control"
            rows="3"
            maxLength="200"
            placeholder="Brief description of your post (optional)"
          />
        </div>

        <div className="form-group">
          <label className="form-label">Category *</label>
          <select
            name="category"
            value={formData.category}
            onChange={handleChange}
            className="form-control"
            required
          >
            <option value="">Select a category *</option>
            {categories.map(category => (
              <option key={category._id} value={category._id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Tags (comma separated)</label>
          <input
            type="text"
            name="tags"
            value={formData.tags}
            onChange={handleChange}
            className="form-control"
            placeholder="react, javascript, web-development"
          />
        </div>

        <div className="form-group">
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <input
              type="checkbox"
              name="isPublished"
              checked={formData.isPublished}
              onChange={handleChange}
            />
            <strong>Published</strong>
          </label>
          <small style={{ color: '#666', marginLeft: '1.5rem' }}>
            Uncheck to save as draft (not visible on homepage)
          </small>
        </div>

        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <button 
            type="submit" 
            className="btn btn-primary"
            disabled={loading || !formData.category}
            style={{ fontSize: '1.1rem', padding: '0.75rem 2rem' }}
          >
            {loading ? '💾 Updating...' : '💾 Update Post'}
          </button>
          
          <button 
            type="button" 
            onClick={handleCancel}
            className="btn"
            disabled={loading}
          >
            ↩️ Cancel
          </button>

          <button 
            type="button" 
            onClick={() => navigate(`/posts/${id}`)}
            className="btn"
            disabled={loading}
          >
            👁️ View Post
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditPost;