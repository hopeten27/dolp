import React, { useState, useEffect } from 'react';
import { Modal, Rate, Button, message, Space } from 'antd';
import { SmileOutlined, MehOutlined, FrownOutlined } from '@ant-design/icons';
import api from '../../api';
import { useTheme } from "../../context/ThemeContext";

const PERIOD_DAYS = 90; // ~3 months
const PERIOD_MS = PERIOD_DAYS * 24 * 60 * 60 * 1000; // Always use production duration
// Dev testing helper (disabled):
// const PERIOD_MS = 2 * 60 * 1000; // 2 minutes
const STORAGE_KEY = 'satisfactionFeedbackWindow';
const SHOW_PROBABILITY = 0.65; // 65% chance to show once per window

function readState() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch { return {}; }
}

function writeState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

const SatisfactionModal = () => {
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { isDarkMode } = useTheme();
  const [hoverValue, setHoverValue] = useState(0);

  // Theme-aware colors for better dark mode support
  const bgColor = isDarkMode ? '#141414' : '#ffffff';
  const headerBg = bgColor;
  const contentBg = bgColor;
  const textPrimary = isDarkMode ? '#e5e7eb' /* gray-200 */ : '#1f2937' /* gray-800 */;
  const textSecondary = isDarkMode ? '#9ca3af' /* gray-400 */ : '#6b7280' /* gray-500 */;
  // Switch accent from indigo to blue family
  const titleAccent = isDarkMode ? '#93c5fd' /* blue-300 */ : '#1d4ed8' /* blue-700 */;
  const borderColor = isDarkMode ? '#30363d' /* neutral-700 */ : '#e5e7eb' /* gray-200 */;
  const inputBg = isDarkMode ? '#0f0f0f' : '#ffffff';
  const maskColor = isDarkMode ? 'rgba(0,0,0,0.75)' : 'rgba(0,0,0,0.45)';
  // Colors for Rate icons
  const grayUnselected = isDarkMode ? '#6b7280' /* gray-500 */ : '#9ca3af' /* gray-400 */;
  const getSemanticColor = (val) => (val >= 4 ? '#52c41a' : val === 3 ? '#faad14' : '#f5222d');

  useEffect(() => {
    const now = Date.now();
    const windowId = Math.floor(now / PERIOD_MS);
    let state = readState();

    if (state.windowId !== windowId) {
      // New window -> reset local decision state
      state = { windowId, decided: false, shown: false, completed: false };
      writeState(state);
    }

    // Ask backend if we can show in this window for this user
    (async () => {
      try {
        const { data } = await api.get('/satisfaction/can_show_prompt/', { params: { period_ms: PERIOD_MS } });
        if (!data?.can_show) {
          // Backend says this user already saw it in this window; lock locally
          state.completed = true;
          writeState(state);
          return;
        }

        // We can show for this user in this window; decide randomly per page view
        if (!state.decided) {
          state.decided = true;
          if (Math.random() < SHOW_PROBABILITY) {
            // Open and immediately mark on backend as shown to enforce once per user/window
            try {
              await api.post('/satisfaction/mark_prompt_shown/', { window_id: windowId });
              state.shown = true;
              writeState(state);
              setIsModalVisible(true);
            } catch {
              // If marking fails, do not open to avoid multiple prompts; try again later
              // Optionally log error
            }
          } else {
            // Not shown on this page; keep completed=false so other pages in this window may show it
            writeState(state);
          }
        } else if (state.shown && !state.completed) {
          // If previously shown but not completed and user reloads, keep it open
          setIsModalVisible(true);
        }
      } catch {
        // If backend check fails or user is not authenticated, do NOT show the modal.
        // This preserves the "once per user per window" contract which requires server verification.
        return;
      }
    })();
  }, []);

  const finalizeWindow = () => {
    const state = readState();
    if (state && !state.completed) {
      state.completed = true;
      writeState(state);
    }
  };

  const handleOk = async () => {
    if (rating === 0) {
      message.warning('Please select a rating before submitting');
      return;
    }
    setIsSubmitting(true);
    try {
      await api.post('/satisfaction/feedback/', { rating, comment });
      message.success('Thank you for your feedback!');
      finalizeWindow();
      setIsModalVisible(false);
      setRating(0);
      setComment('');
    } catch (err) {
      console.error(err);
      message.error('Unable to submit feedback right now.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    setIsModalVisible(false);
    finalizeWindow(); // Dismiss counts as completion for this window
  };

  const customIcons = {
    1: <FrownOutlined style={{ fontSize: '80px' }} />,
    2: <FrownOutlined style={{ fontSize: '80px' }} />,
    3: <MehOutlined style={{ fontSize: '80px' }} />,
    4: <SmileOutlined style={{ fontSize: '80px' }} />,
    5: <SmileOutlined style={{ fontSize: '80px' }} />,
  };

  return (
    <div className="">

      <Modal
        title={
          <div className="text-center">
            <div className="text-2xl font-bold mb-2" style={{ color: titleAccent }}>How was your experience?</div>
            <div className="text-base font-normal" style={{ color: textSecondary }}>Your feedback helps us improve</div>
          </div>
        }
        open={isModalVisible}
        onCancel={handleCancel}
        footer={null}
        centered
        width={500}
        className="rounded-xl overflow-hidden"
        styles={{
          body: { padding: '0', backgroundColor: contentBg },
          content: { borderRadius: '16px', overflow: 'hidden', backgroundColor: contentBg, border: `1px solid ${borderColor}` },
          header: { backgroundColor: headerBg, borderBottom: `1px solid ${borderColor}` },
          footer: { backgroundColor: contentBg, borderTop: `1px solid ${borderColor}` }
        }}
        maskStyle={{ backgroundColor: maskColor }}
      >
        <div className="p-6" style={{ backgroundColor: bgColor }}>
          <div className="text-center mb-6">
            <div className="flex justify-center mb-4">
              <Rate
                character={({ index = 0 }) => {
                  const activeValue = hoverValue || rating;
                  const isFilled = index + 1 <= activeValue && activeValue > 0;
                  const color = activeValue === 0 ? grayUnselected : (isFilled ? getSemanticColor(activeValue) : grayUnselected);
                  const icon = customIcons[index + 1];
                  // Clone icon to inject color without affecting fontSize
                  return React.cloneElement(icon, {
                    style: { ...(icon.props?.style || {}), color },
                  });
                }}
                value={rating}
                onChange={setRating}
                onHoverChange={(val) => setHoverValue(val || 0)}
                className="text-3xl"
              />
            </div>
            
            <div className="text-lg font-medium mb-1" style={{ color: textPrimary }}>
              {rating === 0 ? 'Select your rating' : 
               rating <= 2 ? 'We apologize for the inconvenience' :
               rating === 3 ? 'Thanks for your feedback' : 'We are glad you liked it!'}
            </div>
            
            <div className="text-sm" style={{ color: textSecondary }}>
              {rating === 0 ? 'How satisfied are you with our service?' : 
               `You rated us ${rating} out of 5`}
            </div>
          </div>

          <div className="mb-6</div>">
            <label htmlFor="comment" className="block text-sm font-medium mb-2" style={{ color: textPrimary }}>
              Optional feedback
            </label>
            <textarea
              id="comment"
              rows={3}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors placeholder-gray-400"
              placeholder="What did you like or how can we improve?"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              style={{
                backgroundColor: inputBg,
                borderColor,
                color: textPrimary,
              }}
            />
          </div>

          <Space className="flex justify-between">
            <Button 
              size="large" 
              onClick={handleCancel}
              className="px-6 rounded-lg"
              style={{
                backgroundColor: inputBg,
                borderColor,
                color: textPrimary,
              }}
            >
              Maybe later
            </Button>
            <Button 
              type="primary" 
              size="large" 
              onClick={handleOk}
              loading={isSubmitting}
              className="px-6 rounded-lg shadow-md bg-blue-600 hover:bg-blue-700"
              style={{
                backgroundColor: '#2563eb' /* blue-600 */,
                borderColor: '#1d4ed8' /* blue-700 */,
              }}
              disabled={rating === 0}
            >
              Submit Feedback
            </Button>
          </Space>
        </div>
        
        <div className="py-3 px-6 text-center border-t" style={{ backgroundColor: bgColor, borderColor }}>
          <p className="text-xs" style={{ color: textSecondary }}>
           Your feedback is helpful and will be used to improve the system.
          </p>
        </div>
      </Modal>
    </div>
  );
};

export default SatisfactionModal;