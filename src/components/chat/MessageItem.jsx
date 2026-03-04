import React, { useState, useRef } from 'react';
import { Avatar, Image, Dropdown, Tooltip } from "antd";
import { useTheme } from "../../context/ThemeContext"; 
import {
  UserOutlined,
  FileOutlined,
  FileImageOutlined,
  FilePdfOutlined,
  FileWordOutlined,
  FileExcelOutlined,
  FileZipOutlined,
  FileTextOutlined,
  VideoCameraOutlined,
  AudioOutlined,
  EditOutlined,
  DeleteOutlined,
  StarFilled,
  StarOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import { createPortal } from 'react-dom';
import Picker from '@emoji-mart/react';
import emojiData from '@emoji-mart/data';
import api from '../../api';

const getFileIcon = (fileType) => {
  if (!fileType) return <FileOutlined />;

  const type = fileType.split("/")[0];
  const extension = fileType.split("/").pop().toLowerCase();

  if (["pdf"].includes(extension)) return <FilePdfOutlined />;
  if (["doc", "docx"].includes(extension)) return <FileWordOutlined />;
  if (["xls", "xlsx"].includes(extension)) return <FileExcelOutlined />;
  if (["zip", "rar", "7z"].includes(extension)) return <FileZipOutlined />;
  if (["txt", "log"].includes(extension)) return <FileTextOutlined />;

  switch (type) {
    case "image":
      return <FileImageOutlined />;
    case "video":
      return <VideoCameraOutlined />;
    case "audio":
      return <AudioOutlined />;
    default:
      return <FileOutlined />;
  }
};

const getFileColor = (fileType) => {
  if (!fileType) return "#eee";

  const type = fileType.split("/")[0];
  const extension = fileType.split("/").pop().toLowerCase();

  if (["pdf"].includes(extension)) return "#F44336";
  if (["doc", "docx"].includes(extension)) return "#2196F3";
  if (["xls", "xlsx"].includes(extension)) return "#4CAF50";
  if (["zip", "rar", "7z"].includes(extension)) return "#FF9800";
  if (["txt", "log"].includes(extension)) return "#00BCD4";

  switch (type) {
    case "image":
      return "#9C27B0";
    case "video":
      return "#E91E63";
    case "audio":
      return "#FF5722";
    default:
      return "#25D366";
  }
};

const ReplyIcon = ({ style }) => {
  const { isDarkMode } = useTheme(); // Get theme state
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{
        cursor: "pointer",
        color: isDarkMode ? "#8ab4f8" : "#1677ff", // Dynamic color
        transition: "color 0.2s",
        ...style, // Merge custom styles
      }}
      aria-label="Reply"
    >
      <path
        d="M10 9V5L3 12L10 19V14.9C15 14.9 18.5 16.5 21 20C20 15 17 10 10 9Z"
        fill="currentColor"
      />
    </svg>
  );
};

const ForwardIcon = ({ style }) => {
  const { isDarkMode } = useTheme();
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{
        cursor: "pointer",
        color: isDarkMode ? "#8ab4f8" : "#1677ff", // Dynamic color
        transition: "color 0.2s",
        ...style,
      }}
      aria-label="Forward"
    >
      <path
        d="M13 9V5L20 12L13 19V14.9C8 14.9 4.5 16.5 2 20C3 15 6 10 13 9Z"
        fill="currentColor"
      />
    </svg>
  );
};


const formatLastMessageTime = (timestamp) => {
  const now = new Date();
  const messageTime = new Date(timestamp);
  const diffInHours = Math.floor((now - messageTime) / (1000 * 60 * 60));

  if (diffInHours < 24) {
    if (diffInHours < 1) {
      const diffInMinutes = Math.floor((now - messageTime) / (1000 * 60));
      return diffInMinutes <= 0 ? "Just now" : `${diffInMinutes}m ago`;
    }
    return `${diffInHours}h ago`;
  } else {
    return messageTime.toLocaleDateString([], {
      month: "short",
      day: "numeric",
    });
  }
};

const renderFileWithCaption = (
  attachment,
  isDarkMode,
  caption,
  highlightText
) => {
  const fileIconColor = getFileColor(attachment.file_type);
  const isImage = attachment.file_type?.includes("image");

  return (
    <div
      style={{
        maxWidth: "300px",
        borderRadius: "7.5px",
        overflow: "hidden",
        border: isDarkMode ? "1px solid #2d2d2d" : "1px solid #e5e5e5",
        boxShadow: "0 1px 0.5px rgba(0, 0, 0, 0.1)",
        backgroundColor: isDarkMode ? "#2d2d2d" : "#ffffff",
      }}
    >
      {/* File/Image Preview */}
      {isImage ? (
        <Image
          src={processUrl(attachment.file_url)}
          style={{ width: "100%", display: "block" }}
          placeholder={
            <div
              style={{
                backgroundColor: isDarkMode ? "#2a2a2a" : "#f0f0f0",
                width: "100%",
                height: "200px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <FileImageOutlined
                style={{ fontSize: "32px", color: fileIconColor }}
              />
            </div>
          }
        />
      ) : (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            padding: "10px 12px",
            cursor: "pointer",
          }}
          // onClick={() => window.open(attachment.file_url, '_blank')}
          onClick={() =>
            window.open(
              attachment.file_url.replace(
                "https://172.20.104.218",
                "https://172.20.104.218:4444"
              ),
              "_blank"
            )
          }
        >
          <div
            style={{
              marginRight: "12px",
              fontSize: "20px",
              color: fileIconColor,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "36px",
              height: "36px",
              borderRadius: "18px",
              backgroundColor: isDarkMode
                ? "rgba(255,255,255,0.1)"
                : "rgba(37,211,102,0.1)",
            }}
          >
            {getFileIcon(attachment.file_type)}
          </div>
          <div style={{ flex: 1, overflow: "hidden" }}>
            <div
              style={{
                fontWeight: "500",
                color: isDarkMode ? "#e1e1e1" : "#333",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                marginBottom: "4px",
                fontSize: "14px",
              }}
            >
              {attachment.file_name || "Untitled File"}
            </div>
            <div
              style={{
                fontSize: "11px",
                color: isDarkMode ? "#aaa" : "#666",
                display: "flex",
                alignItems: "center",
              }}
            >
              <span
                style={{
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  marginRight: "6px",
                }}
              >
                {attachment.file_type?.split("/").shift() || "FILE"}
              </span>
              {attachment.file_size && (
                <span>• {formatFileSize(attachment.file_size)}</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Caption */}
      {caption && (
        <div
          style={{
            padding: "6px 12px 8px",
            borderTop: isDarkMode ? "1px solid #333" : "1px solid #f0f0f0",
            color: isDarkMode ? "#e1e1e1" : "#111",
            fontSize: "14.2px",
            lineHeight: "19px",
            wordBreak: "break-word",
            whiteSpace: "pre-wrap",
          }}
        >
          {highlightText(caption, "")}
        </div>
      )}
    </div>
  );
};
const renderMultipleFilesWithCaption = (
  attachments,
  isDarkMode,
  caption,
  highlightText
) => {
  return (
    <div
      style={{
        maxWidth: "300px",
        borderRadius: "7.5px",
        overflow: "hidden",
        border: isDarkMode ? "1px solid #2d2d2d" : "1px solid #e5e5e5",
        boxShadow: "0 1px 0.5px rgba(0, 0, 0, 0.1)",
        backgroundColor: isDarkMode ? "#2d2d2d" : "#ffffff",
      }}
    >
      {/* Files List */}
      <div style={{ maxHeight: "300px", overflowY: "auto" }}>

        {attachments.map((attachment, index) => {
          const isImage = attachment.file_type?.includes("image");
          const fileIconColor = getFileColor(attachment.file_type);
          return (
            <>
           {/* File/Image Preview */}
      {isImage ? (
        <Image
          src={processUrl(attachment.file_url)}
          style={{ width: "100%", display: "block" }}
          placeholder={
            <div
              style={{
                backgroundColor: isDarkMode ? "#2a2a2a" : "#f0f0f0",
                width: "100%",
                height: "200px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <FileImageOutlined
                style={{ fontSize: "32px", color: fileIconColor }}
              />
            </div>
          }
        />
      ):( <div
              key={index}
              style={{
                borderBottom:
                  index < attachments.length - 1
                    ? isDarkMode
                      ? "1px solid #333"
                      : "1px solid #f0f0f0"
                    : "none",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "10px 12px",
                  cursor: "pointer",
                }}
                onClick={() =>
                  window.open(
                    attachment.file_url.replace(
                      "https://172.20.104.218",
                      "https://172.20.104.218:4444"
                    ),
                    "_blank"
                  )
                }
              >
                <div
                  style={{
                    marginRight: "12px",
                    fontSize: "20px",
                    color: fileIconColor,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "36px",
                    height: "36px",
                    borderRadius: "18px",
                    backgroundColor: isDarkMode
                      ? "rgba(255,255,255,0.1)"
                      : "rgba(37,211,102,0.1)",
                  }}
                >
                  {getFileIcon(attachment.file_type)}
                </div>
                <div style={{ flex: 1, overflow: "hidden" }}>
                  <div
                    style={{
                      fontWeight: "500",
                      color: isDarkMode ? "#e1e1e1" : "#333",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      marginBottom: "4px",
                      fontSize: "14px",
                    }}
                  >
                    {attachment.file_name || "Untitled File"}
                  </div>
                  <div
                    style={{
                      fontSize: "11px",
                      color: isDarkMode ? "#aaa" : "#666",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <span
                      style={{
                        textTransform: "uppercase",
                        letterSpacing: "0.5px",
                        marginRight: "6px",
                      }}
                    >
                      {attachment.file_type?.split("/").shift() || "FILE"}
                    </span>
                    {attachment.file_size && (
                      <span>• {formatFileSize(attachment.file_size)}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>)}
            </>
          );
        })}
      </div>

      {/* Caption */}
      {caption && (
        <div
          style={{
            padding: "6px 12px 8px",
            borderTop: isDarkMode ? "1px solid #333" : "1px solid #f0f0f0",
            color: isDarkMode ? "#e1e1e1" : "#111",
            fontSize: "14.2px",
            lineHeight: "19px",
            wordBreak: "break-word",
            whiteSpace: "pre-wrap",
          }}
        >
          {highlightText(caption, "")}
        </div>
      )}
    </div>
  );
};
const formatFileSize = (bytes) => {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
};

const processUrl = (url) => {
  if (!url) return url;

  try {
    const urlObj = new URL(url);
    return urlObj.port
      ? url
      : url.replace("https://172.20.104.218", "https://172.20.104.218:4444");
  } catch {
    return url;
  }
};

const MessageItem = (props) => {
  // Find replied message if any
  const repliedMessage = props.message.reply_to
    ? props.messages.find((m) => m.id === props.message.reply_to)
    : null;

  const highlightText = (text, term) => {
    if (!term) return text;

    const regex = new RegExp(
      `(${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`,
      "gi"
    );
    const parts = text.split(regex);

    return parts.map((part, i) =>
      part.toLowerCase() === term.toLowerCase() ? (
        <mark
          key={i}
          style={{
            backgroundColor: props.isCurrentResult
              ? props.isDarkMode
                ? "#ffd666"
                : "#fff566"
              : props.isDarkMode
              ? "#3a3a3a"
              : "#f0f0f0",
            color: props.isDarkMode ? "#1f1f1f" : "inherit",
            padding: "0 2px",
            borderRadius: "2px",
          }}
        >
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [loadingReaction, setLoadingReaction] = useState(false);
  const [pickerPosition, setPickerPosition] = useState({ top: 0, left: 0 });
  const reactionBtnRef = useRef(null);

  // Use reactions from props.message.reactions (from backend)
  const reactions = props.message.reactions || [];
  const currentUserId = props.currentUser?.id;

  // Add or remove reaction
  const handleReaction = async (emoji) => {
    if (loadingReaction) return;
    setLoadingReaction(true);
    const userReacted = reactions.find(r => r.users.includes(currentUserId));
    try {
    // All API calls use cookies for authentication; no Authorization header or localStorage token
      if (userReacted) {
        if (userReacted.emoji === emoji) {
          await api.post(
            `/messages/${props.message.id}/remove_reaction/`,
            { emoji }
          );
        } else {
          await api.post(
            `/messages/${props.message.id}/add_reaction/`,
            { emoji }
          );
        }
      } else {
        await api.post(
          `/messages/${props.message.id}/add_reaction/`,
          { emoji }
        );
      }
      if (props.onReactionsChange) props.onReactionsChange();
    } catch {
      // Optionally show error
    }
    setLoadingReaction(false);
    setShowReactionPicker(false);
  };

  // Helper to show picker at correct position
  const openPickerAt = (event) => {
    let rect;
    if (event && event.target) {
      rect = event.target.getBoundingClientRect();
    } else if (reactionBtnRef.current) {
      rect = reactionBtnRef.current.getBoundingClientRect();
    }
    if (rect) {
      // Try to keep picker in viewport
      const pickerWidth = 340;
      const pickerHeight = 400;
      let left = rect.left;
      let top = rect.bottom + 8;
      if (left + pickerWidth > window.innerWidth) {
        left = window.innerWidth - pickerWidth - 12;
      }
      if (top + pickerHeight > window.innerHeight) {
        top = rect.top - pickerHeight - 8;
      }
      setPickerPosition({ top: Math.max(8, top), left: Math.max(8, left) });
    }
    setShowReactionPicker(true);
  };

  // Helper function to render reaction with user avatars
  const renderReaction = (r) => {
    const userReacted = r.users.includes(currentUserId);
    const userNames = (props.isGroup && props.selectedChat && props.selectedChat.members)
      ? r.users.map(uid => {
          if (uid === currentUserId) return 'You';
          const member = props.selectedChat.members.find(m => m.user.id === uid);
          return member ? (member.user.first_name || member.user.username) : 'User';
        }).join(', ')
      : (r.users.includes(currentUserId) ? 'You' : '');
    
    return (
      <Tooltip key={r.emoji} title={userNames} placement="top">
        <button
          onClick={() => handleReaction(r.emoji)}
          style={{
            display: 'flex',
            alignItems: 'center',
            border: userReacted ? '1.5px solid #229ed9' : '1.5px solid #e0e0e0',
            background: userReacted ? 'rgba(34,158,217,0.12)' : '#fff',
            color: userReacted ? '#229ed9' : '#222',
            borderRadius: 16,
            padding: '2px 10px 2px 8px',
            fontSize: 18,
            fontWeight: 500,
            cursor: 'pointer',
            boxShadow: userReacted ? '0 2px 8px #229ed920' : 'none',
            transition: 'all 0.18s cubic-bezier(.4,0,.2,1)',
            outline: 'none',
            marginRight: 0,
            marginLeft: 0,
            minWidth: 36,
            minHeight: 28,
            position: 'relative',
            animation: 'tg-reaction-fadein 0.25s',
          }}
          className={userReacted ? 'tg-reaction-btn reacted' : 'tg-reaction-btn'}
        >
          <span style={{ fontSize: 18, marginRight: r.count > 1 ? 4 : 0 }}>{r.emoji}</span>
          {r.count > 1 && <span style={{ fontSize: 13, fontWeight: 600 }}>{r.count}</span>}
          {/* User avatars next to reaction */}
          {r.user_details && r.user_details.length > 0 && (
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              marginLeft: 6,
              gap: 2
            }}>
              {r.user_details.slice(0, 3).map((user, index) => (
                <div
                  key={user.id}
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: '50%',
                    overflow: 'hidden',
                    border: '1px solid #fff',
                    marginLeft: index > 0 ? -4 : 0,
                    zIndex: 3 - index,
                    position: 'relative',
                    background: props.isDarkMode ? '#2a2a2a' : '#f0f0f0',
                  }}
                  title={user.first_name || user.username}
                >
                  {user.photo ? (
                    <img
                      src={processUrl(user.photo)}
                      alt={user.first_name || user.username}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                      }}
                    />
                  ) : (
                    <div style={{
                      width: '100%',
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 8,
                      color: '#888',
                      background: props.isDarkMode ? '#2a2a2a' : '#f0f0f0',
                    }}>
                      <UserOutlined />
                    </div>
                  )}
                </div>
              ))}
              {r.user_details.length > 3 && (
                <span style={{
                  fontSize: 10,
                  color: '#888',
                  marginLeft: 2,
                  fontWeight: 500,
                }}>
                  +{r.user_details.length - 3}
                </span>
              )}
            </div>
          )}
        </button>
      </Tooltip>
    );
  };

  // Attractive, professional reply block renderer
  const renderReplyBlock = () => {
    if (!(props.message.reply_to && repliedMessage)) return null;
    const isSent = props.message.sent;
    // Professional, visible color palette
    const barColor = isSent ? '#1976d2' : '#7c4dff';
    const nameColor = isSent ? '#1976d2' : '#7c4dff';
    const bgColor = isSent
      ? (props.isDarkMode ? '#26334d' : '#e3f2fd')
      : (props.isDarkMode ? '#2d2540' : '#ede7f6');
    const snippetColor = props.isDarkMode ? '#e1e1e1' : '#333';
    return (
      <div
        className={`modern-reply-block${isSent ? ' sent' : ' received'}`}
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          background: bgColor,
          borderLeft: `4px solid ${barColor}`,
          borderRadius: '8px',
          padding: '8px 14px 8px 12px',
          margin: '0 0 8px 0',
          minWidth: 0,
          maxWidth: '100%',
          cursor: 'pointer',
          fontSize: 13,
          position: 'relative',
          wordBreak: 'break-word',
          overflowWrap: 'break-word',
          boxShadow: props.isDarkMode
            ? '0 1px 4px rgba(25,118,210,0.13)'
            : '0 1px 4px rgba(25,118,210,0.07)',
          transition: 'background 0.2s, box-shadow 0.2s',
          gap: 8,
        }}
        onClick={() => {
          const originalMsg = document.getElementById(`message-${props.message.reply_to}`);
          if (originalMsg && props.scrollRef?.current) {
            const container = props.scrollRef.current;
            const containerMessages = container.querySelectorAll('[id^="message-"]');
            let foundMessage = null;
            for (const msg of containerMessages) {
              if (msg.id === `message-${props.message.reply_to}`) {
                foundMessage = msg;
                break;
              }
            }
            if (foundMessage) {
              const containerRect = container.getBoundingClientRect();
              const messageRect = foundMessage.getBoundingClientRect();
              const currentScroll = container.scrollTop;
              const messageTopRelativeToContainer = messageRect.top - containerRect.top + currentScroll;
              const targetScrollTop = messageTopRelativeToContainer - (containerRect.height / 2) + (messageRect.height / 2);
              container.scrollTo({
                top: Math.max(0, targetScrollTop),
                behavior: 'smooth'
              });
              setTimeout(() => {
                foundMessage.classList.add('reply-highlight-pulse');
                setTimeout(() => {
                  foundMessage.classList.remove('reply-highlight-pulse');
                  foundMessage.style.border = '';
                }, 2000);
              }, 500);
            }
          }
        }}
        title="Go to replied message"
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <span style={{
            fontWeight: 700,
            color: nameColor,
            fontSize: 13,
            letterSpacing: 0.2,
            marginBottom: 1,
            display: 'block',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}>
            {repliedMessage.sender.first_name ? repliedMessage.sender.first_name : repliedMessage.sender.username}
          </span>
          <span style={{
            fontSize: 12,
            fontStyle: 'italic',
            color: snippetColor,
            display: 'block',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            maxWidth: '100%',
          }}>
            {repliedMessage.content
              ? repliedMessage.content.length > 60
                ? `${repliedMessage.content.slice(0, 60)}…`
                : repliedMessage.content
              : repliedMessage.attachments?.length > 0
                ? <><FileOutlined style={{ marginRight: 4, fontSize: 13, color: barColor }} />Attachment</>
                : '[Message not available]'}
          </span>
        </div>
      </div>
    );
  };

  const menuItems = [
    {
      key: "reply",
      icon: <ReplyIcon  style={{ color: props.isDarkMode ? "#a0a0a0" : "#666" }} />,
      label: <span style={{ color: props.isDarkMode ? "#e1e1e1" : "#333", fontWeight: 500 }}>Reply</span>,
      onClick: () => props.onReply?.(),
    },
    // Save/Unsave
    props.isSaved
      ? {
          key: "unsave",
          icon: <StarFilled style={{ color: "#fadb14" }} />, // gold
          label: <span style={{ color: props.isDarkMode ? "#e1e1e1" : "#333", fontWeight: 500 }}>Unsave</span>,
          onClick: () => props.onSave?.(false),
        }
      : {
          key: "save",
          icon: <StarOutlined style={{ color: props.isDarkMode ? "#e1e1e1" : "#333" }} />, // outline
          label: <span style={{ color: props.isDarkMode ? "#e1e1e1" : "#333", fontWeight: 500 }}>Save</span>,
          onClick: () => props.onSave?.(true),
        },
    // Forward
    {
      key: "forward",
      icon: <ForwardIcon  style={{ color: props.isDarkMode ? "#40a9ff" : "#1890ff" }} />,
      label: <span style={{ color: props.isDarkMode ? "#e1e1e1" : "#333", fontWeight: 500 }}>Forward</span>,
      onClick: () => props.onForward?.(),
    },
    // Edit/Delete (if sent by current user)
    ...(props.message.sent
      ? [
          {
            key: "edit",
            icon: <EditOutlined style={{ color: props.isDarkMode ? "#a0a0a0" : "#666" }} />,
            label: <span style={{ color: props.isDarkMode ? "#e1e1e1" : "#333", fontWeight: 500 }}>Edit</span>,
            onClick: () => props.onEdit?.(props.message.id, props.message.text),
          },
          {
            key: "delete",
            icon: <DeleteOutlined style={{ color: "#ff4d4f" }} />, 
            label: <span style={{ color: "#ff4d4f", fontWeight: 500 }}>Delete</span>,
            onClick: () => props.onDelete?.(props.message.id),
          },
        ]
      : []),
    {
      key: "react",
      icon: <span role="img" aria-label="react" style={{ fontSize: 18 }}>😊</span>,
      label: <span style={{ color: props.isDarkMode ? "#e1e1e1" : "#333", fontWeight: 500 }}>React</span>,
      onClick: (e) => {
        e?.domEvent?.stopPropagation?.();
        openPickerAt(e?.domEvent);
      },
    },
  ];

  return (
    <>
      {/* Date header remains unchanged */}
      {props.showDateHeader && props.dateHeader && (
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            margin: "16px 0",
          }}
        >
          <div
            style={{
              backgroundColor: props.isDarkMode ? "#2a2a2a" : "#f0f0f0",
              color: props.isDarkMode ? "#e1e1e1" : "#666",
              padding: "4px 12px",
              borderRadius: 18,
              fontSize: 12,
              fontWeight: 500,
            }}
          >
            {props.dateHeader}
          </div>
        </div>
      )}
      <Dropdown
        overlayStyle={{
          borderRadius: 12,
          maxWidth: "calc(100vw - 32px)",
        }}
        menu={{
          items: menuItems,
          style: {
            backgroundColor: props.isDarkMode ? "#3a3a3a" : "#ffffff",
            border: props.isDarkMode ? "1px solid #444" : "1px solid #eee",
            boxShadow: props.isDarkMode
              ? "0 4px 12px rgba(0, 0, 0, 0.3)"
              : "0 4px 12px rgba(0, 0, 0, 0.1)",
            padding: "8px 0",
            borderRadius: 12,
            minWidth: 160,
            maxWidth: "calc(100vw - 32px)",
          },
        }}
        trigger={["contextMenu"]}
        placement={props.message.sent ? "bottomRight" : "bottomLeft"}
        getPopupContainer={(triggerNode) => triggerNode.parentNode}
      >
        <div
          id={`message-${props.message.id}`}
          className={`message-container ${
            props.isCurrentResult ? "current-result" : ""
          }`}
          style={{
            display: "flex",
            flexDirection: props.message.sent ? "row-reverse" : "row",
            marginBottom: "2px",
            padding: "4px 16px",
            position: "relative",
            cursor: 'context-menu',
            userSelect: 'text',
            transition: 'background 0.2s',
          }}
          onContextMenu={e => {
            e.currentTarget.classList.add('context-highlight');
            setTimeout(() => {
              e.currentTarget.classList.remove('context-highlight');
            }, 600);
          }}
        >
          {/* Saved indicator */}
          {props.isSaved && (
            <Tooltip title="Saved">
              <StarFilled style={{ color: '#fadb14', position: 'absolute', top: 2, right: props.message.sent ? 0 : undefined, left: props.message.sent ? undefined : 0, fontSize: 16, zIndex: 2 }} />
            </Tooltip>
          )}
          {!props.message.sent && (
            <Avatar
              size={32}
              // src={message.senderAvatar}
              src={processUrl(props.message.senderAvatar)}
              icon={<UserOutlined />}
              style={{
                marginRight: 8,
                marginTop: 4,
                backgroundColor: props.isDarkMode ? "#3a3a3a" : "#f0f0f0",
                color: props.isDarkMode ? "#e1e1e1" : "#666",
              }}
            />
          )}
          <div
            style={{
              maxWidth: "70%",
              display: "flex",
              flexDirection: "column",
              alignItems: props.message.sent ? "flex-end" : "flex-start",
            }}
          >
            {!props.message.sent && (
              <span
                style={{
                  fontSize: 12,
                  color: props.isDarkMode ? "#a1a1a1" : "#666",
                  marginBottom: 2,
                  marginLeft: 4,
                  fontWeight: 500,
                }}
              >
                {props.message.senderName}
              </span>
            )}

            {/* Combined file + caption or regular message */}
            {props.message.attachments?.length > 0 ? (
              <div
                style={{
                  position: "relative",
                  marginBottom: 4,
                  backgroundColor: props.isDarkMode
                    ? "#23272f"
                    : "#f7fafd",
                  color: props.isDarkMode
                    ? "#e1e1e1"
                    : "#111",
                  padding: "0px 0px 0px 0px",
                  borderRadius: props.message.sent
                    ? "7.5px 0 7.5px 7.5px"
                    : "0 7.5px 7.5px 7.5px",
                  boxShadow: props.isDarkMode
                    ? "0 1px 4px rgba(0,0,0,0.18)"
                    : "0 1px 4px rgba(0,0,0,0.07)",
                  border: props.isDarkMode
                    ? "1px solid #2d2d2d"
                    : "1px solid #e5e5e5",
                  fontSize: "14.2px",
                  lineHeight: "19px",
                  overflow: 'hidden',
                  transition: 'background 0.2s, box-shadow 0.2s',
                }}
              >
                {/* Forwarded label inside bubble, top */}
                {props.isForwarded && (
                  <div
                    style={{
                      fontSize: 12,
                      color: props.isDarkMode ? '#d1d5db' : '#595959',
                      fontStyle: 'italic',
                      margin: '8px 12px 2px 12px',
                      padding: 0,
                      fontWeight: 400,
                      letterSpacing: 0.1,
                    }}
                  >
                    Forwarded{props.originalSender && props.originalSender.username ? ` from ${props.originalSender.username}` : ''}
                  </div>
                )}
                {renderReplyBlock()}
                {props.message.attachments.length === 1
                  ? renderFileWithCaption(
                      props.message.attachments[0],
                      props.isDarkMode,
                      props.message.text,
                      (text) => highlightText(text, props.searchTerm)
                    )
                  : renderMultipleFilesWithCaption(
                      props.message.attachments,
                      props.isDarkMode,
                      props.message.text,
                      (text) => highlightText(text, props.searchTerm)
                    )}
                {/* Reaction bar inside bubble */}
                {(reactions.length > 0 || showReactionPicker) && (
                  <div
                    style={{
                      display: 'flex',
                      gap: 6,
                      marginTop: 6,
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      padding: '2px 6px',
                      borderRadius: 16,
                      background: props.isDarkMode ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
                      boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                      minHeight: 32,
                      width: 'fit-content',
                      maxWidth: '100%',
                      position: 'relative',
                      animation: 'tg-reaction-bar-fadein 0.3s',
                      marginBottom: 2,
                    }}
                    className="tg-reaction-bar"
                  >
                    {reactions.map(r => renderReaction(r))}
                    {/* Always visible emoji button */}
                    <button
                      ref={reactionBtnRef}
                      onClick={e => {
                        e.stopPropagation();
                        openPickerAt(e);
                      }}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        fontSize: 20,
                        cursor: 'pointer',
                        padding: '2px 6px',
                        borderRadius: 16,
                        transition: 'background 0.18s',
                        color: props.isDarkMode ? '#8ab4f8' : '#1677ff',
                        outline: 'none',
                        marginLeft: 2,
                        marginRight: 2,
                      }}
                      aria-label="Add Reaction"
                      tabIndex={0}
                    >
                      <span role="img" aria-label="add-reaction">😊</span>
                    </button>
                  </div>
                )}
              </div>
            ) : props.message.text ? (
              <div
                style={{
                  backgroundColor: props.message.sent
                    ? props.isDarkMode
                      ? "#177ddc"
                      : "#1890ff"
                    : props.isDarkMode
                    ? "#2a2a2a"
                    : "#f0f0f0",
                  color: props.message.sent
                    ? "#e1e1e1"
                    : props.isDarkMode
                    ? "#e1e1e1"
                    : "#111",
                  padding: "6px 12px 8px",
                  borderRadius: props.message.sent
                    ? "7.5px 0 7.5px 7.5px"
                    : "0 7.5px 7.5px 7.5px",
                  wordBreak: "break-word",
                  whiteSpace: "pre-wrap",
                  boxShadow: "0 1px 0.5px rgba(0, 0, 0, 0.1)",
                  fontSize: "14.2px",
                  lineHeight: "19px",
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                {/* Forwarded label inside bubble, top */}
                {props.isForwarded && (
                  <div
                    style={{
                      fontSize: 12,
                      color: props.isDarkMode ? '#d1d5db' : '#595959',
                      fontStyle: 'italic',
                      margin: '0 0 2px 0',
                      padding: 0,
                      fontWeight: 400,
                      letterSpacing: 0.1,
                    }}
                  >
                    Forwarded{props.originalSender && props.originalSender.username ? ` from ${props.originalSender.username}` : ''}
                  </div>
                )}
                {renderReplyBlock()}
                {highlightText(props.message.text, props.searchTerm)}
                {/* Reaction bar inside bubble */}
                {(reactions.length > 0 || showReactionPicker) && (
                  <div
                    style={{
                      display: 'flex',
                      gap: 6,
                      marginTop: 6,
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      padding: '2px 6px',
                      borderRadius: 16,
                      background: props.isDarkMode ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
                      boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                      minHeight: 32,
                      width: 'fit-content',
                      maxWidth: '100%',
                      position: 'relative',
                      animation: 'tg-reaction-bar-fadein 0.3s',
                      marginBottom: 2,
                    }}
                    className="tg-reaction-bar"
                  >
                    {reactions.map(r => renderReaction(r))}
                    {/* Always visible emoji button */}
                    <button
                      ref={reactionBtnRef}
                      onClick={e => {
                        e.stopPropagation();
                        openPickerAt(e);
                      }}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        fontSize: 20,
                        cursor: 'pointer',
                        padding: '2px 6px',
                        borderRadius: 16,
                        transition: 'background 0.18s',
                        color: props.isDarkMode ? '#8ab4f8' : '#1677ff',
                        outline: 'none',
                        marginLeft: 2,
                        marginRight: 2,
                      }}
                      aria-label="Add Reaction"
                      tabIndex={0}
                    >
                      <span role="img" aria-label="add-reaction"><PlusOutlined /></span>
                    </button>
                  </div>
                )}
              </div>
            ) : null}

            <div
              style={{
                display: "flex",
                alignItems: "center",
                marginTop: 2,
                marginLeft: props.message.sent ? 0 : 8,
                marginRight: props.message.sent ? 8 : 0,
                height: "15px",
              }}
            >
              <span
                style={{
                  fontSize: 11,
                  color: props.isDarkMode ? "#666" : "#999",
                  marginRight: 4,
                }}
              >
                {props.message.time}
              </span>

              {props.message.sent && (
                <>
                  {props.message.status === "read" ? (
                    // Double Check Mark (read)
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#4CAF50"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ verticalAlign: "middle" }}
                    >
                      <polyline points="20 6 9 17 4 12" />
                      <polyline points="20 12 14 18" />
                    </svg>
                  ) : (
                    // Single Check Mark (sent)
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke={props.isDarkMode ? "#888" : "#999"}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ verticalAlign: "middle" }}
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                  {/* Seen at for direct (one-to-one) messages */}
                  {!props.isGroup && props.message.seenBy && props.message.seenBy.length > 0 && (() => {
                    // Find the seenBy entry for the recipient (not the sender)
                    const recipientSeen = props.message.seenBy.find(s => s.user.id !== props.message.senderId);
                    if (recipientSeen && recipientSeen.seen_at) {
                      return (
                        <span
                          style={{
                            fontSize: 11,
                            color: props.isDarkMode ? '#52c41a' : '#1890ff',
                            marginLeft: 6,
                            fontWeight: 500,
                          }}
                        >
                          Seen {formatLastMessageTime(recipientSeen.seen_at)}
                        </span>
                      );
                    }
                    return null;
                  })()}
                </>
              )}

              {/* Seen by indicator for group chats */}
              {props.message.sent && props.isGroup && props.message.seenBy && props.message.seenBy.length > 0 && (
                <Tooltip
                  overlayStyle={{ maxWidth: 320, minWidth: 200 }}
                  title={
                    <div
                      style={{
                        maxHeight: 220,
                        overflowY: 'auto',
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 8,
                        padding: 4,
                        background: props.isDarkMode ? '#23272f' : '#f7fafd',
                        borderRadius: 10,
                      }}
                    >
                      {props.message.seenBy
                        .filter((s) => s.user.id !== props.message.senderId)
                        .map((s) => (
                          <div
                            key={s.user.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              background: props.isDarkMode ? '#2a2d34' : '#fff',
                              borderRadius: 8,
                              boxShadow: props.isDarkMode
                                ? '0 1px 4px rgba(0,0,0,0.25)'
                                : '0 1px 4px rgba(0,0,0,0.07)',
                              padding: '6px 10px',
                              minWidth: 0,
                              flex: '1 1 180px',
                              maxWidth: '100%',
                              marginBottom: 2,
                              transition: 'box-shadow 0.2s',
                            }}
                          >
                            {/* Avatar */}
                            {s.user.photo ? (
                              <img
                                src={s.user.photo}
                                alt={s.user.username}
                                style={{
                                  width: 28,
                                  height: 28,
                                  borderRadius: '50%',
                                  marginRight: 10,
                                  objectFit: 'cover',
                                  background: props.isDarkMode ? '#222' : '#eee',
                                }}
                              />
                            ) : (
                              <span
                                style={{
                                  width: 28,
                                  height: 28,
                                  borderRadius: '50%',
                                  marginRight: 10,
                                  background: props.isDarkMode ? '#222' : '#eee',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: 16,
                                  color: '#888',
                                }}
                              >
                                <UserOutlined />
                              </span>
                            )}
                            <div style={{ minWidth: 0, flex: 1 }}>
                              {/* Name and username */}
                              <div
                                style={{
                                  fontWeight: 500,
                                  fontSize: 14,
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  color: props.isDarkMode ? '#e1e1e1' : '#222',
                                }}
                                title={s.user.first_name && s.user.last_name ? `${s.user.first_name} ${s.user.last_name}` : s.user.username}
                              >
                                {s.user.first_name && s.user.last_name
                                  ? `${s.user.first_name} ${s.user.last_name}`
                                  : s.user.username}
                              </div>
                              {/* Username */}
                              {s.user.username && (
                                <div
                                  style={{
                                    color: '#888',
                                    fontSize: 12,
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                  }}
                                  title={s.user.username}
                                >
                                  @{s.user.username}
                                </div>
                              )}
                            </div>
                            {/* Role */}
                            {s.user.role && (
                              <span
                                style={{
                                  color: props.isDarkMode ? '#8ab4f8' : '#1a73e8',
                                  marginLeft: 8,
                                  fontSize: 12,
                                  fontWeight: 500,
                                  textTransform: 'capitalize',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {s.user.role}
                              </span>
                            )}
                            {/* Seen time */}
                            {s.seen_at && (
                              <span
                                style={{
                                  color: '#52c41a',
                                  marginLeft: 8,
                                  fontSize: 11,
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {formatLastMessageTime(s.seen_at)}
                              </span>
                            )}
                          </div>
                        ))}
                    </div>
                  }
                >
                  <span style={{ fontSize: 11, color: props.isDarkMode ? '#52c41a' : '#1890ff', marginLeft: 6, cursor: 'pointer', fontWeight: 500 }}>
                    Seen by {props.message.seenBy.filter((s) => s.user.id !== props.message.senderId).length}
                  </span>
                </Tooltip>
              )}

              {props.message.isEdited && (
                <span
                  style={{
                    fontSize: 11,
                    color: props.isDarkMode ? "#666" : "#999",
                    marginLeft: 4,
                    fontStyle: "italic",
                  }}
                >
                  edited
                </span>
              )}
            </div>
          </div>
        </div>
      </Dropdown>

      {/* Emoji Picker Portal */}
      {showReactionPicker && createPortal(
        <>
          {/* Backdrop */}
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100vw',
              height: '100vh',
              background: 'rgba(0,0,0,0.18)',
              zIndex: 9998,
            }}
            onClick={() => setShowReactionPicker(false)}
          />
          {/* Picker itself */}
          <div
            style={{
              position: 'fixed',
              top: pickerPosition.top,
              left: pickerPosition.left,
              zIndex: 9999,
              width: 340,
              minWidth: 320,
              maxWidth: 360,
              maxHeight: 420,
              boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
              borderRadius: 16,
              background: props.isDarkMode ? '#23272f' : '#fff',
              overflow: 'visible',
            }}
            onClick={e => e.stopPropagation()}
          >
            <Picker
              data={emojiData}
              onEmojiSelect={emoji => { handleReaction(emoji.native); setShowReactionPicker(false); }}
              theme={props.isDarkMode ? 'dark' : 'light'}
              style={{ width: '100%', minWidth: 320, maxWidth: 360 }}
            />
          </div>
        </>,
        document.body
      )}

      <style>{`
        .message-container.context-highlight {
          background: ${props.isDarkMode ? 'rgba(25,118,210,0.18)' : 'rgba(25,118,210,0.13)'} !important;
          transition: background 0.2s;
        }
        .reply-highlight-pulse {
          animation: reply-pulse-blue 2s ease-in-out;
          /* Removed box-shadow and border-radius for no border effect */
          z-index: 10;
          position: relative;
          background: #e3f2fd !important;
        }
        @keyframes reply-pulse-blue {
          0% { 
            background-color: #e3f2fd !important; 
            /* box-shadow removed */
          }
          25% { 
            background-color: #bbdefb !important; 
            /* box-shadow removed */
          }
          50% { 
            background-color: #bbdefb !important; 
            /* box-shadow removed */
          }
          75% { 
            background-color: #e3f2fd !important; 
            /* box-shadow removed */
          }
          100% { 
            background-color: inherit !important; 
            /* box-shadow removed */
          }
        }
        .modern-reply-block.sent:hover {
          background: ${props.isDarkMode ? '#31416a' : '#bbdefb'} !important;
          box-shadow: 0 2px 8px #1976d220 !important;
        }
        .modern-reply-block.received:hover {
          background: ${props.isDarkMode ? '#3a2d57' : '#d1c4e9'} !important;
          box-shadow: 0 2px 8px #7c4dff20 !important;
        }
      `}</style>
    </>
  );
};

export default MessageItem;
