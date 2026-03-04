import React, { useState, useCallback, useEffect, useMemo, useRef, useContext } from 'react';
import api, { fetchCsrfToken } from '../../api';
import { MessageOutlined, CloseOutlined, PaperClipOutlined, StarFilled, StarOutlined, SendOutlined, CopyOutlined, ReloadOutlined } from '@ant-design/icons';
import { AuthContext } from '../../context/AuthContext';
import '../../styles/FeedbackChatbot.css';


const BOT_AVATAR = "🤖";
const USER_AVATAR = "👤";

// Modern floating chatbot to collect website feedback
export default function FeedbackChatbot() {
  const { user, isAuthenticated } = useContext(AuthContext);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState({ type: 'welcome', data: {} });
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    category: 'GENERAL',
    rating: 0,
    message: '',
  });
  const [file, setFile] = useState(null);
  const [hasWelcomed, setHasWelcomed] = useState(false);
  const chatEndRef = useRef(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(scrollToBottom, [messages]);
  
  // Load saved chat state on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem('fcb_state_v1');
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (Array.isArray(saved.messages)) setMessages(saved.messages);
      if (saved.form) setForm(saved.form);
      if (saved.input) setInput(saved.input);
    } catch (err) {
      console.warn('Failed to load saved chatbot state', err);
    }
  }, []);

  // Ensure CSRF cookie is present before any submission (supports anonymous users)
  useEffect(() => {
    if (open) {
      fetchCsrfToken();
    }
  }, [open]);

  // Persist chat state (exclude transient typing messages; strip blob URLs)
  useEffect(() => {
    try {
      const safeMessages = messages
        .filter(m => !m.typing)
        .map(m => m.attachment ? { ...m, attachment: { name: m.attachment.name, type: m.attachment.type, size: m.attachment.size } } : m);
      const data = {
        messages: safeMessages,
        form,
        input: { type: input.type, data: input.data || {} },
      };
      localStorage.setItem('fcb_state_v1', JSON.stringify(data));
    } catch (err) {
      console.warn('Failed to persist chatbot state', err);
    }
  }, [messages, form, input]);

  const addMessage = useCallback((content, sender = 'bot', extra = {}) => {
    setMessages(prev => [
      ...prev,
      { id: Date.now() + Math.random(), content, sender, time: new Date().toISOString(), ...extra },
    ]);
  }, []);

  const showTypingThen = useCallback((next, delay = 650) => {
    const typingId = Date.now() + Math.random();
    setMessages(prev => [...prev, { id: typingId, content: 'typing', sender: 'bot', typing: true }]);
    setTimeout(() => {
      setMessages(prev => prev.filter(m => m.id !== typingId));
      if (typeof next === 'function') next();
    }, delay);
  }, []);

  const removeAttachmentMessages = useCallback((revokeUrls = true) => {
    setMessages(prev => {
      if (revokeUrls) {
        try {
          prev.forEach(m => {
            const url = m?.attachment?.url;
            if (url && typeof url === 'string' && url.startsWith('blob:')) {
              URL.revokeObjectURL(url);
            }
          });
  } catch { /* ignore revoke errors */ }
      }
      return prev.filter(m => !m.attachment);
    });
  }, []);

  useEffect(() => {
    if (input.type !== 'sending') return;

    const submit = async () => {
      setSending(true);
      try {
        const formData = new FormData();
        // Finalize name/email from user context if missing
        const storedUser = (() => { try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; } })();
        const fallbackName = [user?.first_name, user?.last_name].filter(Boolean).join(' ').trim() || user?.username || storedUser?.username || '';
        const fallbackEmail = user?.email || storedUser?.email || '';
        const finalPayload = {
          ...form,
          name: form.name || fallbackName,
          email: form.email || fallbackEmail,
        };
        Object.entries(finalPayload).forEach(([k, v]) => formData.append(k, v ?? ''));
        if (file) formData.append('attachment', file);
        
        await api.post('/feedback/', formData);
        
        addMessage("🎉 Thank you for your feedback! We appreciate you helping us improve.");
        setInput({ type: 'done' });
      } catch (e) {
        addMessage(`❌ Oops! ${e?.response?.data?.detail || 'Failed to send feedback. Please try again.'}`);
        setInput({ type: 'welcome' }); // Reset
      } finally {
        setSending(false);
      }
    };

    submit();
  }, [input.type, form, file, addMessage, user]);

  const handleSend = useCallback(async (type, value) => {
    // Add user message
    let userMessage = '';
    if (type === 'category') {
      userMessage = `Category: ${value}`;
      setForm(f => ({ ...f, category: value }));
    } else if (type === 'message') {
      userMessage = value;
      setForm(f => ({ ...f, message: value }));
    } else if (type === 'rating') {
      userMessage = `Rated ${value} stars`;
      setForm(f => ({ ...f, rating: value }));
  } else if (type === 'file') {
      if (value) {
        setFile(value);
        const previewUrl = URL.createObjectURL(value);
        // Replace any previous attachment messages with the latest
        setMessages(prev => {
          try {
            prev.forEach(m => {
              const url = m?.attachment?.url;
              if (url && typeof url === 'string' && url.startsWith('blob:')) {
                URL.revokeObjectURL(url);
              }
            });
          } catch { /* ignore revoke errors */ }
          const filtered = prev.filter(m => !m.attachment);
          return [
            ...filtered,
            { id: Date.now() + Math.random(), content: `Attached: ${value.name}`, sender: 'user', time: new Date().toISOString(), attachment: { type: 'image', url: previewUrl, name: value.name, size: value.size } },
          ];
        });
        userMessage = '';
      } else {
        // Clear selected image: remove any attachment messages immediately
        setFile(null);
        removeAttachmentMessages(true);
        userMessage = '';
      }
    }
    
    if (userMessage) addMessage(userMessage, 'user');

    // Bot response logic
    showTypingThen(() => {
      switch (type) {
        case 'start': {
          addMessage("What's this feedback about?");
          setInput({ type: 'category' });
          break;
        }
        case 'category': {
          const follow = value === 'BUG'
            ? 'Please include steps to reproduce and any error messages.'
            : value === 'FEATURE'
            ? 'Tell us what problem this feature solves for you.'
            : value === 'UX'
            ? 'What was confusing or hard to use?'
            : 'Please share your thoughts in detail.';
          addMessage(follow);
          setInput({ type: 'message' });
          break;
        }
        case 'message': {
          addMessage("Got it. How would you rate your overall experience?");
          setInput({ type: 'rating' });
          break;
        }
        case 'rating': {
          addMessage("Here's a quick summary. You can still attach a screenshot if needed.");
          setInput({ type: 'review' });
          break;
        }
        default:
          break;
      }
    });
  }, [addMessage, showTypingThen, removeAttachmentMessages]);
  
  useEffect(() => {
    if (open && !hasWelcomed && messages.length === 0) {
      addMessage("Hi there! I'm here to collect your feedback. It only takes a minute.");
      setHasWelcomed(true);
    }
  }, [open, hasWelcomed, messages.length, addMessage]);

  // Prefill name/email from current user when opening, without overriding user's edits
  useEffect(() => {
    if (!open) return;
    if (!isAuthenticated) return;
    setForm(prev => {
      const storedUser = (() => { try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; } })();
      const nameFromContext = [user?.first_name, user?.last_name].filter(Boolean).join(' ').trim() || user?.username || '';
      const emailFromContext = user?.email || storedUser?.email || prev.email || '';
      return {
        ...prev,
        name: prev.name || nameFromContext,
        email: prev.email || emailFromContext,
      };
    });
  }, [open, isAuthenticated, user]);

  const resetChat = () => {
    setOpen(false);
    setMessages([]);
    setForm({ name: '', email: '', category: 'GENERAL', rating: 0, message: '' });
    setFile(null);
    setInput({ type: 'welcome' });
    setHasWelcomed(false);
  };

  return (
    <>
      <div
        className="fcb-toggle"
        id="tour-feedback-chatbot-toggle"
        onClick={() => setOpen((o) => !o)}
        aria-label="Open feedback chatbot"
        role="button"
        title="Feedback"
      >
        <MessageOutlined className="fcb-toggle-icon" />
        <span className="fcb-toggle-badge">Feedback</span>
      </div>

      {open && (
        <div className="fcb-container">
          <div className="fcb-window fcb-anim-in">
            <div className="fcb-header">
              <div className="fcb-header-left">
                <div className="fcb-avatar">
                  <span>{BOT_AVATAR}</span>
                </div>
                <div className="fcb-title-wrap">
                  <span className="fcb-title">We're listening</span>
                  <span className="fcb-sub">Share your feedback</span>
                </div>
              </div>
              <button 
                className="fcb-close"
                onClick={resetChat}
                aria-label="Close"
              >
                <CloseOutlined />
              </button>
            </div>
            
            <div className="fcb-body" role="log" aria-live="polite">
              {messages.map((msg) => (
                <div 
                  key={msg.id} 
                  className={`fcb-message ${msg.sender === 'bot' ? 'fcb-bot' : 'fcb-user'}`}
                >
                  <div className="fcb-avatar" style={{ width: 32, height: 32, fontSize: 16 }}>
                    <span>{msg.sender === 'bot' ? BOT_AVATAR : USER_AVATAR}</span>
                  </div>
                  <div className="fcb-bubble">
                    {msg.typing ? (
                      <span className="fcb-typing"><i></i><i></i><i></i></span>
                    ) : (
                      <>
                        {(!msg.attachment || !/^Attached:/i.test(msg.content || '')) && msg.content ? <div>{msg.content}</div> : null}
                        {msg.attachment?.type === 'image' && msg.attachment?.url && (
                          <div className="fcb-file-preview fcb-inchat" style={{ marginTop: (!msg.attachment || !/^Attached:/i.test(msg.content || '')) && msg.content ? 8 : 0 }}>
                            <a className="fcb-file-thumb" href={msg.attachment.url} target="_blank" rel="noreferrer noopener" title="Open image">
                              <img
                                src={msg.attachment.url}
                                alt={msg.attachment.name || 'attachment'}
                              />
                            </a>
                          </div>
                        )}
                        {msg.time && (
                          <div className="fcb-time">
                            {formatTime(msg.time)}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            <div className="fcb-input-area" onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}>
              <InputRenderer
                type={input.type}
                form={form}
                onSend={handleSend}
                sending={sending}
                onSubmitFinal={() => setInput({ type: 'sending' })}
                onBackToMessage={() => setInput({ type: 'message' })}
                setGlobalFile={setFile}
                existingFile={file}
                onClearAttachment={() => removeAttachmentMessages(true)}
              />
              {input.type === 'done' && (
                <div className="flex gap-2 justify-between">
                  <button 
                    onClick={() => copySummaryToClipboard(form, file)} 
                    className="fcb-btn fcb-option-btn"
                  >
                    <CopyOutlined />
                    Copy receipt
                  </button>
                  <button 
                    onClick={resetChat}
                    className="fcb-btn fcb-primary-btn"
                  >
                    <ReloadOutlined />
                    Start new
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

const InputRenderer = ({ type, form, onSend, sending, onSubmitFinal, onBackToMessage, setGlobalFile, existingFile }) => {
  const [message, setMessage] = useState('');
  const [rating, setRating] = useState(0);
  const [attachError, setAttachError] = useState('');
  const charLimit = 1000;
  
  const helperText = useMemo(() => {
    switch (form?.category) {
      case 'BUG':
        return 'Tip: Include steps to reproduce, expected vs actual, and browser/device.';
      case 'FEATURE':
        return 'Tip: What problem would this feature solve for you?';
      case 'UX':
        return 'Tip: What felt confusing, slow, or unexpected?';
      default:
        return 'Tell us anything that helps us improve.';
    }
  }, [form?.category]);

  const handleMessageSubmit = (e) => {
    e.preventDefault();
    if (message.trim()) {
      onSend('message', message);
      setMessage('');
    }
  };

  const onPaste = (e) => {
    const item = Array.from(e.clipboardData.items || []).find(i => i.type.indexOf('image') >= 0);
    if (item) {
      const f = item.getAsFile();
      if (f) {
        if (!f.type.startsWith('image/')) { setAttachError('Only images are allowed.'); return; }
        if (f.size > 5 * 1024 * 1024) { setAttachError('Image must be under 5MB.'); return; }
        setAttachError('');
        setGlobalFile?.(f);
        onSend('file', f);
      }
    }
  };

  switch (type) {
    case 'welcome':
      return (
        <button 
          onClick={() => onSend('start')}
          className="fcb-btn fcb-primary-btn w-full"
          style={{ justifyContent: 'center' }}
        >
          Let's start <SendOutlined />
        </button>
      );
    
    case 'category': {
      const categories = [
        { key: 'GENERAL', label: 'General', icon: '💬' },
        { key: 'BUG', label: 'Bug', icon: '🐛' },
        { key: 'FEATURE', label: 'Feature', icon: '✨' },
        { key: 'UX', label: 'UX', icon: '🎨' },
        { key: 'OTHER', label: 'Other', icon: '❓' }

      ];
      
      return (
        <div className="fcb-category-options">
          {categories.map(cat => (
            <button 
              key={cat.key}
              onClick={() => onSend('category', cat.key)}
              className="fcb-btn fcb-option-btn"
            >
              <span style={{ fontSize: 18 }}>{cat.icon}</span>
              {cat.label}
            </button>
          ))}
        </div>
      );
    }

    case 'message':
      return (
        <form onSubmit={handleMessageSubmit} className="space-y-3" onPaste={onPaste} onDrop={(e) => { 
          e.preventDefault(); 
          const f = e.dataTransfer.files?.[0]; 
          if (!f) return; 
          if (!f.type.startsWith('image/')) { setAttachError('Only images are allowed.'); return; } 
          if (f.size > 5 * 1024 * 1024) { setAttachError('Image must be under 5MB.'); return; } 
          setAttachError(''); 
          setGlobalFile?.(f); 
          onSend('file', f); 
        }} onDragOver={(e) => e.preventDefault()}>
          <div className="relative">
            <textarea
              className="fcb-textarea"
              rows={3}
              placeholder={helperText}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={charLimit}
              onKeyDown={(e) => { 
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') handleMessageSubmit(e); 
                if (e.key === 'Enter' && !e.shiftKey) handleMessageSubmit(e); 
              }}
            />
            <div className="fcb-charcount" style={{ position: 'absolute', bottom: 8, right: 12 }}>
              {message.length}/{charLimit}
            </div>
          </div>
          
          <div className="fcb-input-wrapper">
            <label className="fcb-btn fcb-option-btn" style={{ cursor: 'pointer' }}>
              <PaperClipOutlined />
              Attach
              <input 
                id="fcb-msg-file" 
                type="file" 
                accept="image/*" 
                className="hidden" 
                onChange={(e) => { 
                  const f = e.target.files?.[0]; 
                  if (!f) return; 
                  if (!f.type.startsWith('image/')) { setAttachError('Only images are allowed.'); return; } 
                  if (f.size > 5 * 1024 * 1024) { setAttachError('Image must be under 5MB.'); return; } 
                  setAttachError(''); 
                  setGlobalFile?.(f); 
                  onSend('file', f); 
                }} 
              />
            </label>
            
            <button 
              type="submit" 
              disabled={!message.trim()}
              className="fcb-btn fcb-primary-btn"
            >
              Send <SendOutlined />
            </button>
          </div>
          
          {attachError && (
            <div className="text-sm text-red-500" role="alert">
              {attachError}
            </div>
          )}
          
          {existingFile && (
            <div>
              <div className="fcb-image-large-wrap">
                <img 
                  src={URL.createObjectURL(existingFile)} 
                  alt="Attachment preview" 
                  className="fcb-image-large"
                />
                <button type="button" className="fcb-image-remove" onClick={() => { setGlobalFile?.(null); /* clear chat preview too */ onSend('file', null); }} aria-label="Remove image">
                  <CloseOutlined style={{ fontSize: 14 }} />
                </button>
              </div>
              <div className="fcb-image-caption">
                <span className="fcb-file-name">{existingFile.name}</span>
                <span className="fcb-sub">{(existingFile.size / 1024).toFixed(1)} KB</span>
              </div>
            </div>
          )}
        </form>
      );

    case 'rating':
      return (
        <div className="flex flex-col items-center space-y-4">
          <div className="fcb-sub">How would you rate your experience?</div>
          <div className="fcb-stars">
            {[1, 2, 3, 4, 5].map(n => (
              <button
                key={n}
                className={`fcb-star ${n <= rating ? 'active' : ''}`}
                onMouseEnter={() => setRating(n)}
                onMouseLeave={() => setRating(rating)}
                onClick={() => onSend('rating', n)}
                aria-label={`Rate ${n} stars`}
              >
                {n <= rating ? (
                  <StarFilled className="fcb-star-icon" />
                ) : (
                  <StarOutlined className="fcb-star-icon" />
                )}
              </button>
            ))}
          </div>
        </div>
      );

    case 'review': {
      return (
        <div className="fcb-review">
          <div className="fcb-review-card fcb-review-scroll">
            <div className="fcb-review-row">
              <span>Category</span>
              <span className="capitalize">{form?.category.toLowerCase()}</span>
            </div>
            <div className="fcb-review-row">
              <span>Rating</span>
              <div className="fcb-stars">
                {[...Array(5)].map((_, i) => (
                  <span key={i} className={`fcb-star ${i < (form?.rating || 0) ? 'active' : ''}`}>
                    {i < (form?.rating || 0) ? <StarFilled className="fcb-star-icon" /> : <StarOutlined className="fcb-star-icon" />}
                  </span>
                ))}
              </div>
            </div>
              <div className="fcb-review-row" style={{ alignItems: 'flex-start' }}>
              <span>Message</span>
              <div className="fcb-review-msg text-sm">{form?.message}</div>
            </div>
            {existingFile && (
              <div className="fcb-review-row" style={{ alignItems: 'flex-start', gap: 12, flexDirection: 'column' }}>
                <span>Attachment</span>
                <a className="fcb-image-large-wrap review" href={URL.createObjectURL(existingFile)} target="_blank" rel="noreferrer noopener" title="Open image">
                  <img src={URL.createObjectURL(existingFile)} alt="Attachment preview" className="fcb-image-large" />
                </a>
                <div className="fcb-image-caption">
                  <span className="fcb-file-name">{existingFile.name}</span>
                  <span className="fcb-sub">{(existingFile.size / 1024).toFixed(1)} KB</span>
                </div>
              </div>
            )}
          </div>
          <div className="fcb-review-actions">
            <button 
              onClick={onBackToMessage}
              className="fcb-btn fcb-option-btn"
            >
              Back
            </button>
            <button 
              onClick={onSubmitFinal} 
              disabled={sending}
              className="fcb-btn fcb-primary-btn"
            >
              {sending ? 'Submitting...' : 'Submit'}
            </button>
          </div>
        </div>
      );
    }

    case 'sending':
      return (
        <div className="flex justify-center py-3">
          <div className="fcb-spinner"></div>
        </div>
      );
      
    case 'done':
      return null;

    default:
      return null;
  }
};

function formatTime(iso) {
  try {
    const d = iso ? new Date(iso) : new Date();
    return d.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true
    });
  } catch {
    return '';
  }
}

async function copySummaryToClipboard(form, file) {
  const lines = [
    'Feedback receipt',
    `Category: ${form.category}`,
    `Rating: ${form.rating}/5`,
    `Message: ${form.message}`,
    form.name ? `Name: ${form.name}` : null,
    form.email ? `Email: ${form.email}` : null,
  file ? `Attachment: ${file.name} (${(file.size/1024).toFixed(1)} KB)` : null,
  file ? '(Note: Image is attached in the submission; clipboard contains text summary only.)' : null,
  ].filter(Boolean).join('\n');
  try {
    await navigator.clipboard.writeText(lines);
  } catch (err) {
    console.warn('Clipboard copy failed', err);
  }
}