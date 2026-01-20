import { useEffect, useState } from 'react';
import './LoginPage.css';
import { handleGoogleLogin, loginUser, registerUser } from '../services/auth.api';

const slides = [
  {
    title: 'Upload Your Documents',
    image: '/slides/uploadchat.png',
    desc: 'Drag and drop PDF, DOCX, TXT, or PPT files. Our AI will process and index them automatically.'
  },
  {
    title: 'Organize Knowledge Base',
    image: '/slides/knowledgebase.png',
    desc: 'All your documents in one place. Create folders, add tags, and manage your files easily.'
  },
  {
    title: 'Chat with Documents',
    image: '/slides/chatcite.png',
    desc: 'Ask questions in natural language. Get accurate answers with source citations.'
  },
  {
    title: 'Web Search Integration',
    image: '/slides/websearch.png',
    desc: 'Combine document knowledge with real-time web search for comprehensive answers.'
  },
  {
    title: 'Image Understanding',
    image: '/slides/imageprocess.png',
    desc: 'Upload images and get AI-powered analysis. Perfect for diagrams, charts, and visual content.'
  }
];

function LoginPage({ onLoginSuccess }) {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    if (window.google) {
      window.google.accounts.id.initialize({
        client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
        callback: handleCredentialResponse
      });
      window.google.accounts.id.renderButton(
        document.getElementById('g-btn'),
        { theme: 'filled_black', size: 'large', shape: 'rectangular', text: 'continue_with', width: 280 }
      );
    }
  }, []);

  const handleCredentialResponse = async (response) => {
    setLoading(true);
    setError('');
    try {
      const result = await handleGoogleLogin(response.credential);
      if (result?.accessToken) onLoginSuccess(result);
    } catch (err) {
      setError('Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      let result;
      if (isSignUp) {
        result = await registerUser(null, email, password);
      } else {
        result = await loginUser(email, password);
      }
      
      if (result?.accessToken) {
        onLoginSuccess(result);
      }
    } catch (err) {
      setError(typeof err === 'string' ? err : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const prevSlide = () => setActiveSlide(prev => prev > 0 ? prev - 1 : slides.length - 1);
  const nextSlide = () => setActiveSlide(prev => prev < slides.length - 1 ? prev + 1 : 0);

  const current = slides[activeSlide];

  return (
    <div className="lp">
      {/* Slideshow Section */}
      <div className="lp-left">
        <div className="lp-slideshow">
          <h2 className="lp-slide-title">{current.title}</h2>
          
          <div className="lp-slide-img-wrap">
            <img src={current.image} alt={current.title} className="lp-slide-img" />
          </div>
          
          <p className="lp-slide-desc">{current.desc}</p>
          
          {/* Navigation */}
          <div className="lp-nav">
            <button className="lp-nav-btn" onClick={prevSlide} aria-label="Previous slide">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M12 15L7 10L12 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            
            <div className="lp-dots">
              {slides.map((_, i) => (
                <button
                  key={i}
                  className={`lp-dot ${i === activeSlide ? 'active' : ''}`}
                  onClick={() => setActiveSlide(i)}
                  aria-label={`Go to slide ${i + 1}`}
                />
              ))}
            </div>
            
            <button className="lp-nav-btn" onClick={nextSlide} aria-label="Next slide">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M8 5L13 10L8 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Login Section */}
      <div className="lp-right">
        <div className="lp-login">
          
          <h1 className="lp-heading">RAG Demo</h1>
          <p className="lp-subtitle"></p>
          
          {error && <p className="lp-error">{error}</p>}
          
          <form className="lp-form" onSubmit={handleEmailSubmit}>
            <input
              type="email"
              className="lp-input"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
            />
            <input
              type="password"
              className="lp-input"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={loading}
            />
            <button type="submit" className="lp-submit" disabled={loading}>
              {loading ? 'Please wait...' : (isSignUp ? 'Sign Up' : 'Login')}
            </button>
          </form>
          
          <button 
            className="lp-toggle-mode" 
            onClick={() => { setIsSignUp(!isSignUp); setError(''); }}
            disabled={loading}
          >
            {isSignUp ? 'Already have an account? Login' : "Don't have an account? Sign Up"}
          </button>
          
          <div className="lp-divider">
            <span>or</span>
          </div>
          
          <div id="g-btn" className="lp-gbtn"></div>
          
          {loading && <p className="lp-loading">Processing...</p>}
          
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
