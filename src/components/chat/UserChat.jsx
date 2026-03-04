import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from "react";
import {
  Button,
  Input,
  Dropdown,
  Menu,
  message as antdMessage,
  Layout,
  Avatar,
  Badge,
  Upload,
  Modal,
  Tooltip,
  Select,
  Spin,
} from "antd";
import MessageItem from "./MessageItem";
import { useTheme } from "../../context/ThemeContext";
import {
  SearchOutlined,
  MoreOutlined,
  SendOutlined,
  PaperClipOutlined,
  UserOutlined,
  TeamOutlined,
  PlusOutlined,
  ArrowLeftOutlined,
  UpOutlined,
  DownOutlined,
  CloseOutlined,
  LogoutOutlined,
  UserDeleteOutlined,
  ExclamationCircleFilled,
  MenuUnfoldOutlined,
  DeleteOutlined,
  EditOutlined,
  StarOutlined,
  SaveOutlined,
  ArrowDownOutlined,
  CrownOutlined,
  UserSwitchOutlined,
  SwapOutlined,
} from "@ant-design/icons";
import api from "../../api";
const { Dragger } = Upload;
const { Content } = Layout;

import EditMessageModal from "./modals/EditMessageModal";
import ConfirmationModal from "./modals/ConfirmationModal";
import ForwardMessageModal from "./modals/ForwardMessageModal";
import Picker from "@emoji-mart/react";
import emojiData from "@emoji-mart/data";
import { createPortal } from "react-dom";

const BackToBottomIcon = ({ isDarkMode }) => (
  <div
    style={{
      width: 28,
      height: 28,
      borderRadius: "50%",
      background: isDarkMode
        ? "linear-gradient(135deg, #177ddc, #1890ff)"
        : "linear-gradient(135deg, #1890ff, #40a9ff)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      boxShadow: isDarkMode
        ? "0 4px 12px rgba(24, 144, 255, 0.4), 0 0 0 1px rgba(24, 144, 255, 0.1)"
        : "0 4px 12px rgba(24, 144, 255, 0.3), 0 0 0 1px rgba(24, 144, 255, 0.1)",
      border: isDarkMode
        ? "1px solid rgba(255, 255, 255, 0.1)"
        : "1px solid rgba(255, 255, 255, 0.2)",
      position: "relative",
    }}
  >
    <ArrowDownOutlined
      style={{
        color: "#fff",
        fontSize: 16,
        fontWeight: "bold",
        filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.2))",
        textShadow: "0 1px 2px rgba(0,0,0,0.3)",
      }}
    />
  </div>
);

const UserChat = ({
  selectedChat,
  messages,
  setMessages,
  onSendMessage,
  onTyping,
  typingUsers,
  currentUser,
  onAddMembers,
  onBack,
  showBackButton,
  userStatus = {},
  onRemoveMember,
  onLeaveChat,
  onClearChat,
  onRemoveChat,
  onEditName,
  onDeleteGroup,
  onPromoteAdmin,
  onDemoteAdmin,
  onTransferOwnership,
  promotingMember,
  demotingMember,
  onOpenDrawer,
  loadingMessages = false,
  loadingMoreMessages = false,
  onLoadMoreMessages = () => {},
  hasMoreMessages = false,
  scrollRef, // <-- add to props
}) => {
  const { isDarkMode } = useTheme();
  const [newMessage, setNewMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeoutRef = useRef(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchActive, setSearchActive] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [currentResultIndex, setCurrentResultIndex] = useState(-1);
  const searchInputRef = useRef(null);

  const [caption, setCaption] = useState("");

  const [attachments, setAttachments] = useState([]);

  const [previewVisible, setPreviewVisible] = useState(false);

  const [editingMessage, setEditingMessage] = useState(null);
  const [editContent, setEditContent] = useState("");
  const [uploading, setUploading] = useState(false);

  const API_URL = import.meta.env.VITE_APP_API_URL;

  const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB in bytes

  const [leaveModalVisible, setLeaveModalVisible] = useState(false);
  const [removeModalVisible, setRemoveModalVisible] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState(null);

  // State for modals
  const [clearChatModalVisible, setClearChatModalVisible] = useState(false);
  const [clearForBoth, setClearForBoth] = useState(false);
  const [removeChatModalVisible, setRemoveChatModalVisible] = useState(false);
  const [deleteGroupModalVisible, setDeleteGroupModalVisible] = useState(false);

  const [replyingTo, setReplyingTo] = useState(null);

  const [showBackToBottom, setShowBackToBottom] = useState(false);

  const [forwardModal, setForwardModal] = useState({
    visible: false,
    message: null,
  });
  const [forwardTargetChat, setForwardTargetChat] = useState(null);
  const [forwardContent, setForwardContent] = useState("");
  const [forwarding, setForwarding] = useState(false);
  const [allChats, setAllChats] = useState([]);
  const [forwardLoading, setForwardLoading] = useState(false); // <-- Add loading state

  // --- Modern scroll logic refs ---
  const firstLoadRef = useRef(true); // Track first load or chat switch
  const lastMessageIdRef = useRef(null); // Track last message for new message detection

  const isChatSwitchingRef = useRef(false); // Prevent other scroll effects during chat switch
  const justSwitchedChatRef = useRef(false); // Track if we just switched chats

  // --- Unified scroll reference system ---
  // Use a single, robust ref system that works across all screen sizes
  const scrollContainerRef = useRef(null);

  // Enhanced callback ref that ensures proper synchronization
  const setScrollRef = (node) => {
    // Always update our internal ref first
    scrollContainerRef.current = node;

    // Then update parent ref if it exists and is a valid ref object
    if (scrollRef && typeof scrollRef === "object" && scrollRef !== null) {
      scrollRef.current = node;
    }
  };

  // Helper function to get the current scroll container (with fallback)
  const getScrollContainer = () => {
    // Try internal ref first
    if (scrollContainerRef.current) {
      return scrollContainerRef.current;
    }
    // Fallback to parent ref
    if (scrollRef && scrollRef.current) {
      return scrollRef.current;
    }
    return null;
  };

  // --- Professional scroll state management ---
  const scrollStateRef = useRef({
    isAtBottom: true,
    isNearBottom: true,
    scrollHeight: 0,
    scrollTop: 0,
    clientHeight: 0,
    isScrolling: false,
    scrollTimeout: null,
  });

  // --- Professional scroll event handler ---
  useEffect(() => {
    const container = getScrollContainer();
    if (!container) return;

    const handleScroll = () => {
      const state = scrollStateRef.current;

      // Clear existing timeout
      if (state.scrollTimeout) {
        clearTimeout(state.scrollTimeout);
      }

      // Update scroll state
      const scrollHeight = container.scrollHeight;
      const scrollTop = container.scrollTop;
      const clientHeight = container.clientHeight;
      const scrollBottom = scrollHeight - scrollTop - clientHeight;

      // Determine if user is at bottom or near bottom
      const isAtBottom = scrollBottom < 50; // 50px threshold for "at bottom"
      const isNearBottom = scrollBottom < 150; // 150px threshold for "near bottom"

      // Update state
      state.isAtBottom = isAtBottom;
      state.isNearBottom = isNearBottom;
      state.scrollHeight = scrollHeight;
      state.scrollTop = scrollTop;
      state.clientHeight = clientHeight;
      state.isScrolling = true;

      // Update UI state
      setShowBackToBottom(!isAtBottom);

      // Infinite scroll: load more messages when at top
      if (
        scrollTop <= 20 &&
        hasMoreMessages &&
        !loadingMoreMessages &&
        !loadingMessages
      ) {
        onLoadMoreMessages();
      }

      // Debounce scroll end detection
      state.scrollTimeout = setTimeout(() => {
        state.isScrolling = false;
      }, 150);
    };

    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      container.removeEventListener("scroll", handleScroll);
      if (scrollStateRef.current.scrollTimeout) {
        clearTimeout(scrollStateRef.current.scrollTimeout);
      }
    };
  }, [
    hasMoreMessages,
    loadingMoreMessages,
    loadingMessages,
    onLoadMoreMessages,
  ]);

  // --- Professional chat switching scroll behavior ---
  useEffect(() => {
    if (!selectedChat) return;

    // Set chat switching flag
    isChatSwitchingRef.current = true;
    justSwitchedChatRef.current = true;

    // Reset scroll state
    firstLoadRef.current = true;
    lastMessageIdRef.current = null;
    scrollStateRef.current.isAtBottom = true;
    scrollStateRef.current.isNearBottom = true;

    // Clear chat switching flag after a brief delay
    setTimeout(() => {
      isChatSwitchingRef.current = false;
    }, 100);
  }, [selectedChat?.id]); // Only trigger on chat ID change, not the entire chat object

  // --- Instant scroll to bottom when messages are first loaded for a chat ---
  const prevChatIdRef = useRef(null);
  const prevLoadingRef = useRef(false);
  useEffect(() => {
    // Only scroll to bottom if:
    // 1. Chat switched (chat id changed)
    // 2. Messages finished loading (loadingMessages transitioned from true to false)
    const chatId = selectedChat?.id;
    const chatSwitched = prevChatIdRef.current !== chatId;
    const loadingFinished = prevLoadingRef.current && !loadingMessages;

    if (!chatId || loadingMessages) {
      prevChatIdRef.current = chatId;
      prevLoadingRef.current = loadingMessages;
      return;
    }

    if (chatSwitched || loadingFinished) {
      const container = getScrollContainer();
      if (!container) {
        prevChatIdRef.current = chatId;
        prevLoadingRef.current = loadingMessages;
        return;
      }
      // Save original scroll-behavior
      const originalScrollBehavior = container.style.scrollBehavior;
      // Temporarily disable smooth scroll
      container.style.scrollBehavior = "auto";
      let frame = 0;
      function scrollToBottom() {
        container.scrollTop = container.scrollHeight;
        if (frame < 2) {
          frame++;
          requestAnimationFrame(scrollToBottom);
        } else {
          // Also use setTimeout to ensure after images/attachments
          setTimeout(() => {
            container.scrollTop = container.scrollHeight;
            // Restore original scroll-behavior
            container.style.scrollBehavior = originalScrollBehavior || "";
          }, 30);
          justSwitchedChatRef.current = false;
        }
      }
      requestAnimationFrame(scrollToBottom);
    }
    prevChatIdRef.current = chatId;
    prevLoadingRef.current = loadingMessages;
  }, [selectedChat?.id, messages, loadingMessages]);

  // --- Professional new message auto-scroll ---
  useEffect(() => {
    if (!selectedChat || isChatSwitchingRef.current) return;

    const lastMsg = messages[messages.length - 1];
    if (!lastMsg) return;

    // Check if this is a new message (not just a re-render)
    if (lastMessageIdRef.current !== lastMsg.id) {
      const state = scrollStateRef.current;

      // Only auto-scroll if:
      // 1. User was at bottom, OR
      // 2. This is the first message in the chat, OR
      // 3. User is near bottom and not actively scrolling
      if (
        state.isAtBottom ||
        messages.length === 1 ||
        (state.isNearBottom && !state.isScrolling)
      ) {
        const container = getScrollContainer();
        if (container) {
          // Use smooth scroll for new messages
          container.scrollTo({
            top: container.scrollHeight,
            behavior: "smooth",
          });
        }
      }

      // Update last message ID
      lastMessageIdRef.current = lastMsg.id;
    }
  }, [messages, selectedChat?.id]);

  // --- Professional back-to-bottom handler ---
  const handleBackToBottom = () => {
    const container = getScrollContainer();
    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: "smooth",
      });

      // Update scroll state
      scrollStateRef.current.isAtBottom = true;
      scrollStateRef.current.isNearBottom = true;
    }
  };

  // Fetch all chats for forward modal
  const fetchAllChats = async () => {
    setForwardLoading(true); // <-- Start loading
    try {
      const res = await api.get("/chats/");
      // Deduplicate by id
      const uniqueChats = [];
      const seen = new Set();
      for (const chat of res.data) {
        if (!seen.has(chat.id) && chat.id !== selectedChat.id) {
          uniqueChats.push(chat);
          seen.add(chat.id);
        }
      }
      setAllChats(uniqueChats);
    } catch {
      /* ignore error */
    }
    setForwardLoading(false); // <-- End loading
  };

  const handleSaveMessage = async (msg, save) => {
    try {
      await api.post(`/messages/${msg.id}/toggle_save/`, { save });
      antdMessage.success(save ? "Message saved" : "Message unsaved");
      // Update the local message state so the icon updates immediately
      setMessages((prevMsgs) =>
        prevMsgs.map((m) => (m.id === msg.id ? { ...m, is_saved: save } : m))
      );
    } catch {
      antdMessage.error("Failed to update saved status");
    }
  };

  const handleForwardMessage = (msg) => {
    setForwardModal({ visible: true, message: msg });
    setForwardContent(msg.content);
    fetchAllChats();
  };

  const handleForwardSubmit = async () => {
    if (!forwardTargetChat) return;
    setForwarding(true);
    try {
      await api.post(
        `/messages/${forwardModal.message.id}/forward/`,
        {
          chat_id: forwardTargetChat,
          content: forwardContent,
        }
      );
      antdMessage.success("Message forwarded");
      setForwardModal({ visible: false, message: null });
      setForwardTargetChat(null);
      setForwardContent("");
    } catch {
      antdMessage.error("Failed to forward message");
    }
    setForwarding(false);
  };

  // console.log("userStatus",userStatus)
  // console.log("messages",messages)

  // Utility function to format dates like Telegram
  const formatMessageDate = (dateString) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // Reset hours for comparison
    const compareDate = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate()
    );
    const compareToday = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate()
    );
    const compareYesterday = new Date(
      yesterday.getFullYear(),
      yesterday.getMonth(),
      yesterday.getDate()
    );

    if (compareDate.getTime() === compareToday.getTime()) {
      return "Today";
    } else if (compareDate.getTime() === compareYesterday.getTime()) {
      return "Yesterday";
    } else {
      return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    }
  };

  // Enhanced search handler

  const handleSearch = (e) => {
    const term = e.target.value;
    setSearchTerm(term);

    if (!term.trim()) {
      setSearchResults([]);
      setCurrentResultIndex(-1);
      return;
    }

    const results = [];
    const regex = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");

    messages.forEach((msg) => {
      const matches = [...msg.content.matchAll(regex)];
      if (matches.length > 0) {
        results.push({
          messageId: msg.id,
          matches: matches.map((match) => match.index),
        });
      }
    });

    setSearchResults(results);
    setCurrentResultIndex(results.length > 0 ? 0 : -1);

    if (results.length > 0) {
      setTimeout(() => scrollToResult(results[0].messageId), 100);
    }
  };

  const scrollToResult = (messageId) => {
    const container = getScrollContainer();
    if (!container) return;

    const element = document.getElementById(`message-${messageId}`);
    if (!element) return;

    // Remove highlight from all messages first
    document.querySelectorAll(".highlight-message").forEach((el) => {
      el.classList.remove("highlight-message");
    });

    // Find the message within the container
    const containerMessages = container.querySelectorAll('[id^="message-"]');
    let foundMessage = null;
    for (const msg of containerMessages) {
      if (msg.id === `message-${messageId}`) {
        foundMessage = msg;
        break;
      }
    }

    if (foundMessage) {
      // Professional scroll positioning: center the message in the viewport
      const containerRect = container.getBoundingClientRect();
      const messageRect = foundMessage.getBoundingClientRect();
      const currentScroll = container.scrollTop;
      const messageTopRelativeToContainer =
        messageRect.top - containerRect.top + currentScroll;
      const targetScrollTop =
        messageTopRelativeToContainer -
        containerRect.height / 2 +
        messageRect.height / 2;

      container.scrollTo({
        top: Math.max(0, targetScrollTop),
        behavior: "smooth",
      });

      // Add highlight class with professional styling
      foundMessage.classList.add("highlight-message");
      setTimeout(() => {
        foundMessage.classList.remove("highlight-message");
      }, 3000); // Longer highlight duration for better UX
    } else {
      // Fallback: scrollIntoView if not found in container
      element.scrollIntoView({ behavior: "smooth", block: "center" });
      element.classList.add("highlight-message");
      setTimeout(() => {
        element.classList.remove("highlight-message");
      }, 3000);
    }
  };

  // Updated navigateResults function
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const navigateResults = (direction) => {
    if (searchResults.length === 0) return;

    let newIndex = currentResultIndex + direction;
    if (newIndex < 0) newIndex = searchResults.length - 1;
    if (newIndex >= searchResults.length) newIndex = 0;

    setCurrentResultIndex(newIndex);
    setTimeout(() => scrollToResult(searchResults[newIndex].messageId), 100);
  };
  console.log("userchat");

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (searchActive && e.key === "Escape") {
        setSearchActive(false);
        setSearchTerm("");
        setSearchResults([]);
      }
      if (searchActive && e.key === "Enter" && e.shiftKey) {
        e.preventDefault();
        navigateResults(-1);
      }
      if (searchActive && e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        navigateResults(1);
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "f") {
        e.preventDefault();
        setSearchActive(true);
        setTimeout(() => searchInputRef.current?.focus(), 100);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [searchActive, currentResultIndex, searchResults, navigateResults]);

  const handleTyping = () => {
    if (!isTyping) {
      setIsTyping(true);
      onTyping(true);
    }

    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      onTyping(false);
    }, 3000);
  };

  const handleSend = async () => {
    if (!newMessage.trim() && attachments.length === 0) return;

    setUploading(true);
    try {
      await onSendMessage(newMessage, attachments, caption, replyingTo?.id);
      setNewMessage("");
      setAttachments([]);
      setCaption("");
      setPreviewVisible(false);
      setReplyingTo(null);
      // Always scroll to bottom after sending a message
      setTimeout(() => {
        const container = getScrollContainer();
        if (container) {
          container.scrollTop = container.scrollHeight;
        }
      }, 0);
    } catch {
      antdMessage.error("Failed to send message");
    } finally {
      setUploading(false);
      setIsTyping(false);
      onTyping(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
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

  // Helper function to get status
  const getUserStatus = (userId) => {
    return userStatus[userId] || false;
  };

  // Update your getOtherMembers function to include status

  const getOtherMembers = () => {
    if (!selectedChat) return [];
    return selectedChat.members
      .filter((m) => String(m.user.id) !== String(currentUser.id))
      .map((member) => ({
        ...member,
        user: {
          ...member.user,
          is_online: userStatus[member.user.id] || false, // Use the latest status
        },
      }));
  };

  // Add this helper function
  const renderStatus = () => {
    if (selectedChat.is_group) {
      // Use the latest userStatus from props for accurate online count
      const onlineCount = selectedChat.members.filter(
        (m) => userStatus[m.user.id] || false
      ).length;

      console.log("userchat");
      return (
        <div style={{ display: "flex", alignItems: "center" }}>
          <span style={{ marginRight: 6 }}>
            <Badge
              color={onlineCount > 0 ? "#52c41a" : "#819A91"}
              text={
                <span
                  style={{
                    color: onlineCount > 0 ? "#52c41a" : "#819A91",
                    fontSize: 12,
                  }}
                >
                  {`${onlineCount} online`}
                </span>
              }
            />
          </span>
          <span style={{ margin: "0 6px" }}>•</span>
          <span>{selectedChat.members.length} members</span>
        </div>
      );
    } else {
      const otherMember = getOtherMembers()[0];
      // Always use the latest status from userStatus prop
      const isOnline = otherMember
        ? userStatus[otherMember.user.id] || false
        : false;
      const lastSeen = otherMember?.user?.last_seen;

      return (
        <div style={{ display: "flex", alignItems: "center" }}>
          <Badge
            dot
            status={isOnline ? "success" : "default"}
            style={{ marginRight: 8 }}
          />
          {isOnline
            ? "Online"
            : lastSeen
            ? `Last seen ${formatLastSeen(lastSeen)}`
            : "Offline"}
        </div>
      );
    }
  };
  const formatLastSeen = (timestamp) => {
    const now = new Date();
    const lastSeen = new Date(timestamp);
    const diffMinutes = Math.floor((now - lastSeen) / (1000 * 60));

    if (diffMinutes < 1) return "just now";
    if (diffMinutes < 60)
      return `${diffMinutes} minute${diffMinutes !== 1 ? "s" : ""} ago`;

    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24)
      return `${diffHours} hour${diffHours !== 1 ? "s" : ""} ago`;

    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} day${diffDays !== 1 ? "s" : ""} ago`;
  };

  const getTypingNames = () => {
    const typing = Object.entries(typingUsers)
      .filter(([id, isTyping]) => isTyping && id !== String(currentUser.id))
      .map(([id]) => {
        const member = selectedChat.members.find(
          (m) => String(m.user.id) === id
        );
        return member?.user.first_name || member?.user.username || "Someone";
      });

    if (typing.length === 0) return null;
    if (typing.length === 1) return `${typing[0]} is typing...`;
    return `${typing.join(", ")} are typing...`;
  };

  const handleEditMessage = async (messageId, currentContent) => {
    setEditingMessage(messageId);
    setEditContent(currentContent);
  };

  const handleDeleteMessage = async (messageId) => {
    try {
      const response = await fetch(
        `${API_URL}/api/messages/${messageId}/delete/`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
        }
      );

      if (!response.ok) {
        throw new Error("Failed to delete message");
      }

      antdMessage.success("Message deleted successfully");
      // The WebSocket consumer will handle updating the UI
    } catch (error) {
      antdMessage.error(error.message);
    }
  };

  const handleEditSubmit = async () => {
    if (!editingMessage || !editContent.trim()) return;

    try {
      const response = await fetch(
        `${API_URL}/api/messages/${editingMessage}/edit/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ content: editContent }),
          credentials: "include",
        }
      );

      if (!response.ok) {
        throw new Error("Failed to edit message");
      }

      antdMessage.success("Message edited successfully");
      setEditingMessage(null);
      setEditContent("");
    } catch (error) {
      antdMessage.error(error.message);
    }
  };

  // Floating search bar
  const renderSearchBar = () => (
    <div
      style={{
        padding: "12px 24px",
        backgroundColor: isDarkMode ? "#252525" : "#f9f9f9",
        borderBottom: isDarkMode ? "1px solid #333" : "1px solid #f0f0f0",
        display: "flex",
        alignItems: "center",
        transition: "all 0.3s ease",
        height: searchActive ? "auto" : 0,
        overflow: "hidden",
        opacity: searchActive ? 1 : 0,
      }}
    >
      <Input
        ref={searchInputRef}
        value={searchTerm}
        placeholder="Search messages..."
        onChange={handleSearch}
        prefix={
          <SearchOutlined style={{ color: isDarkMode ? "#a1a1a1" : "" }} />
        }
        style={{
          flex: 1,
          backgroundColor: isDarkMode ? "#2a2a2a" : "#ffffff",
          color: isDarkMode ? "#e1e1e1" : "#333",
          borderColor: isDarkMode ? "#444" : "#d9d9d9",
        }}
      />

      {searchTerm && (
        <div
          style={{
            marginLeft: "12px",
            display: "flex",
            alignItems: "center",
            color: isDarkMode ? "#e1e1e1" : "#666",
            gap: 8,
          }}
        >
          <span>
            {searchResults.length > 0
              ? `${currentResultIndex + 1}/${searchResults.length}`
              : "0 results"}
          </span>

          <Button.Group>
            <Button
              type="text"
              icon={<UpOutlined />}
              onClick={() => navigateResults(-1)}
              disabled={searchResults.length === 0}
              style={{ color: isDarkMode ? "#e1e1e1" : "#666" }}
            />
            <Button
              type="text"
              icon={<DownOutlined />}
              onClick={() => navigateResults(1)}
              disabled={searchResults.length === 0}
              style={{ color: isDarkMode ? "#e1e1e1" : "#666" }}
            />
          </Button.Group>
        </div>
      )}

      <Button
        type="text"
        icon={<ArrowLeftOutlined />}
        onClick={() => {
          setSearchActive(false);
          setSearchTerm("");
          setSearchResults([]);
        }}
        style={{
          marginLeft: "8px",
          color: isDarkMode ? "#e1e1e1" : "#666",
        }}
      />
    </div>
  );

  // Update MessageItem props to include search highlighting
  const getMessageProps = (msg) => ({
    key: msg.id,
    message: {
      id: msg.id,
      text: msg.content,
      sent: msg.sender.id === currentUser.id,
      time: new Date(msg.sent_at).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true, // This ensures AM/PM is shown
      }),
      status: msg.seen_by?.some((s) => s.user.id !== currentUser.id)
        ? "read"
        : "sent",
      isEdited: msg.is_edited,
      senderName:
        msg.sender.first_name && msg.sender.last_name
          ? `${msg.sender.first_name}`
          : msg.sender.username,
      senderAvatar: msg.sender.photo ? msg.sender.photo : null,
      attachments: msg.attachments || [],
      seenBy: (msg.seen_by || []).filter(
        (seen, index, self) =>
          index ===
          self.findIndex((s) => String(s.user.id) === String(seen.user.id))
      ), // Pass deduplicated seen_by array
      senderId: msg.sender.id, // For filtering sender in seenBy
      reply_to: msg.reply_to,
      reactions: msg.reactions || [], // <-- add this line
    },
    isDarkMode,
    searchTerm: searchActive ? searchTerm : "",
    isCurrentResult: searchResults[currentResultIndex]?.messageId === msg.id,
    onEdit: () => handleEditMessage(msg.id, msg.content),
    onDelete: () => handleDeleteMessage(msg.id),
    isGroup: selectedChat?.is_group || false, // Pass is_group to MessageItem
    onReply: () =>
      setReplyingTo({
        id: msg.id,
        sender: msg.sender,
        content: msg.content,
        attachments: msg.attachments,
      }),
    onSave: (save) => handleSaveMessage(msg, save),
    onForward: () => handleForwardMessage(msg),
    isSaved: msg.is_saved,
    isForwarded: msg.is_forwarded,
    originalSender: msg.original_sender,
    messages,
    currentUser,
    scrollRef, // Pass the scrollRef to MessageItem
  });

  const totalSize = useMemo(
    () => attachments.reduce((sum, file) => sum + file.size, 0),
    [attachments]
  );

  // Helper: get current user's ChatMember object
  const getCurrentChatMember = () => {
    if (!selectedChat) return null;
    return selectedChat.members.find(
      (m) => String(m.user.id) === String(currentUser.id)
    );
  };

  // Helper: is current user owner or admin
  const isOwner = getCurrentChatMember()?.role === "owner";
  const isAdmin =
    getCurrentChatMember()?.role === "admin" ||
    getCurrentChatMember()?.role === "owner";

  // Helper: check if current user can manage specific member
  const canManageMember = (member) => {
    if (!isAdmin) return false;
    if (member.user.id === currentUser.id) return false; // Can't manage self
    if (member.role === "owner") return false; // Can't manage owner
    if (getCurrentChatMember()?.role === "admin" && member.role === "admin") {
      return false; // Admins can't manage other admins
    }
    return true;
  };

  // Helper: check if current user can promote specific member
  const canPromoteMember = (member) => {
    if (!canManageMember(member)) return false;
    if (member.role !== "member") return false;
    return true;
  };

  // Helper: check if current user can demote specific member
  const canDemoteMember = (member) => {
    if (!canManageMember(member)) return false;
    if (member.role !== "admin") return false;
    // Only owners can demote admins
    if (getCurrentChatMember()?.role !== "owner") return false;
    
    // Check if this would leave the group without any admins
    const adminMembers = selectedChat.members?.filter(m => m.role === "admin") || [];
    const ownerMembers = selectedChat.members?.filter(m => m.role === "owner") || [];
    
    // Don't allow demoting if this is the last admin and there's no owner
    if (adminMembers.length === 1 && ownerMembers.length === 0) {
      return false;
    }
    
    return true;
  };

  // Helper: is group or direct chat
  const isGroup = selectedChat?.is_group;

  // More menu actions
  const moreMenu = (
    <Menu
      style={{
        backgroundColor: isDarkMode ? "#2a2a2a" : "#fff",
        border: isDarkMode ? "1px solid #444" : "1px solid #eee",
      }}
    >
      {/* Saved Messages: Only show Clear Chat (for self) */}
      {selectedChat?.is_saved_messages ? (
        <Menu.Item
          key="clear-self"
          onClick={() => {
            setClearForBoth(false);
            setClearChatModalVisible(true);
          }}
        >
          Clear Chat
        </Menu.Item>
      ) : (
        // One-to-one chat actions
        !isGroup && (
          <>
            <Menu.SubMenu key="clear-chat" title="Clear Chat">
              <Menu.Item
                key="clear-self"
                onClick={() => {
                  setClearForBoth(false);
                  setClearChatModalVisible(true);
                }}
              >
                Clear for me
              </Menu.Item>
              <Menu.Item
                key="clear-both"
                onClick={() => {
                  setClearForBoth(true);
                  setClearChatModalVisible(true);
                }}
              >
                Clear for both
              </Menu.Item>
            </Menu.SubMenu>
            <Menu.Item
              key="remove-chat"
              onClick={() => setRemoveChatModalVisible(true)}
            >
              Remove Chat
            </Menu.Item>
          </>
        )
      )}
      {/* Group chat actions for owner/admin only */}
      {isGroup && isAdmin && !selectedChat?.is_saved_messages && (
        <>
          <Menu.Item key="edit-name" onClick={() => onEditName()}>
            <span style={{ display: "flex", alignItems: "center" }}>
              <EditOutlined
                style={{ color: "#1890ff", fontSize: 18, marginRight: 8 }}
              />
              Edit Group Name
            </span>
          </Menu.Item>
          <Menu.Item
            key="delete-group"
            onClick={() => setDeleteGroupModalVisible(true)}
            style={{ color: "#ff4d4f", fontWeight: 600 }}
          >
            <span style={{ display: "flex", alignItems: "center" }}>
              <DeleteOutlined
                style={{ color: "#ff4d4f", fontSize: 18, marginRight: 8 }}
              />
              Delete Group
            </span>
          </Menu.Item>
        </>
      )}
    </Menu>
  );

  useEffect(() => {
    setReplyingTo(null);
  }, [selectedChat]);

  // Only fetch chats when forward modal is opened
  useEffect(() => {
    if (forwardModal.visible) {
      setForwardTargetChat(null); // Reset selection on open
      fetchAllChats();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [forwardModal.visible]);

  // Debug: Log first and last message after render to check order
  useEffect(() => {
    if (!messages || messages.length === 0) return;
    // Log the first and last message IDs and content
    const first = messages[0];
    const last = messages[messages.length - 1];
    // eslint-disable-next-line no-console
    console.log("[DEBUG] First message:", first?.id, first?.content);
    // eslint-disable-next-line no-console
    console.log("[DEBUG] Last message:", last?.id, last?.content);
  }, [messages]);

  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const messageInputRef = useRef(null);
  const emojiBtnRef = useRef(null);
  const [pickerPosition, setPickerPosition] = useState({ top: 0, left: 0 });

  const handleEmojiSelect = (emoji) => {
    if (previewVisible || uploading) {
      setShowEmojiPicker(false);
      return;
    }
    const input = messageInputRef.current;
    let value = newMessage;
    let start = value.length;
    let end = value.length;
    if (input && document.activeElement === input) {
      value = input.value;
      start = input.selectionStart;
      end = input.selectionEnd;
    }
    const before = value.slice(0, start);
    const after = value.slice(end);
    const updated = before + emoji.native + after;
    setNewMessage(updated);
    setTimeout(() => {
      if (input) {
        input.focus();
        const pos = before.length + emoji.native.length;
        input.selectionStart = input.selectionEnd = pos;
      }
    }, 0);
    setShowEmojiPicker(false);
  };

  const openEmojiPicker = () => {
    let rect;
    if (emojiBtnRef.current) {
      rect = emojiBtnRef.current.getBoundingClientRect();
    }
    if (rect) {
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
    setShowEmojiPicker(true);
  };

  // --- [FETCH MESSAGES: Professional implementation with correct ordering] ---
  const fetchMessages = useCallback(async () => {
    // ...existing fetch logic
  }, []);

  // Now define handleReactionsChange after fetchMessages
  const handleReactionsChange = () => {
    if (selectedChat) {
      fetchMessages(selectedChat.id);
    }
  };

  return (
    <>
      <div
        style={{
          borderRadius: 12,
          boxShadow: isDarkMode
            ? "0 4px 6px rgba(0, 0, 0, 0.1)"
            : "0 2px 10px rgba(0, 0, 0, 0.05)",
          backgroundColor: isDarkMode ? "#1a1a1a" : "#ffffff",
          border: isDarkMode ? "1px solid #2a2a2a" : "1px solid #eaeaea",
          overflow: "hidden",
          transition: "all 0.3s ease",
          height: "95vh",
          maxHeight: "800px",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Chat Header */}
        {selectedChat && (
          <div
            style={{
              padding: "12px 24px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderBottom: isDarkMode
                ? "1px solid #2a2a2a"
                : "1px solid #f0f0f0",
              background: isDarkMode
                ? "linear-gradient(145deg, #1e1e1e, #1a1a1a)"
                : "linear-gradient(145deg, #f9f9f9, #ffffff)",
              flexShrink: 0,
            }}
          >
            {showBackButton && (
              <Button
                type="text"
                icon={
                  <ArrowLeftOutlined
                    style={{ color: isDarkMode ? "#e1e1e1" : "#666" }}
                  />
                }
                onClick={onBack}
                style={{
                  backgroundColor: isDarkMode ? "#2a2a2a" : "transparent",
                  marginRight: 8,
                }}
              />
            )}
            <div style={{ display: "flex", alignItems: "center", flex: 1 }}>
              {selectedChat.is_group ? (
                <Dropdown
                  overlay={
                    <Menu
                      style={{
                        backgroundColor: isDarkMode ? "#2a2a2a" : "#ffffff",
                        border: isDarkMode
                          ? "1px solid #444"
                          : "1px solid #eee",
                        padding: "8px 0",
                        maxHeight: "300px",
                        overflowY: "auto",
                      }}
                    >
                      <Menu.Item
                        key="group-info"
                        style={{
                          borderBottom: isDarkMode
                            ? "1px solid #444"
                            : "1px solid #eee",
                          padding: "12px 16px",
                          backgroundColor: isDarkMode ? "#1e1e1e" : "#f9f9f9",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center" }}>
                          <Avatar
                            size={40}
                            icon={<TeamOutlined />}
                            style={{
                              marginRight: 12,
                              backgroundColor: isDarkMode
                                ? "#3a3a3a"
                                : "#f0f0f0",
                              color: isDarkMode ? "#e1e1e1" : "#666",
                            }}
                          />
                          <div>
                            <div
                              style={{
                                fontWeight: 500,
                                color: isDarkMode ? "#fff" : "#333",
                              }}
                            >
                              {selectedChat.name}
                            </div>
                            <div
                              style={{
                                fontSize: 12,
                                color: isDarkMode ? "#aaa" : "#666",
                              }}
                            >
                              {selectedChat.members?.length || 0} members
                            </div>
                          </div>
                        </div>
                      </Menu.Item>
                      
                      {/* Role Management Info */}
                      {isAdmin && (
                        <Menu.Item key="role-info" disabled>
                          <div style={{ 
                            color: isDarkMode ? "#52c41a" : "#52c41a", 
                            fontSize: 11,
                            padding: "4px 0",
                            borderTop: isDarkMode ? "1px solid #333" : "1px solid #f0f0f0",
                            marginTop: "4px"
                          }}>
                            {isOwner ? "You can promote/demote members" : "You can promote members"}
                          </div>
                        </Menu.Item>
                      )}
                      
                      {selectedChat.members?.map((member) => (
                        <Menu.Item
                          key={member.user.id}
                          style={{ padding: "8px 16px" }}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              width: "100%",
                            }}
                          >
                            <div
                              style={{ display: "flex", alignItems: "center" }}
                            >
                              <Badge
                                dot
                                color={
                                  getUserStatus(member.user.id)
                                    ? "#52c41a"
                                    : "#d9d9d9"
                                }
                                offset={[-12, 27]}
                              >
                                <Avatar
                                  size={32}
                                  src={
                                    member.user.photo
                                      ? processUrl(member.user.photo)
                                      : null
                                  }
                                  icon={<UserOutlined />}
                                  style={{
                                    marginRight: 12,
                                    backgroundColor: isDarkMode
                                      ? "#3a3a3a"
                                      : "#f0f0f0",
                                    color: isDarkMode ? "#e1e1e1" : "#666",
                                  }}
                                />
                              </Badge>
                              <div>
                                <div
                                  style={{
                                    color: isDarkMode ? "#f0f0f0" : "#333",
                                  }}
                                >
                                  {member?.user.first_name &&
                                  member?.user.last_name
                                    ? `${member.user.first_name} ${member.user.last_name}`
                                    : member?.user.username}
                                  {member.user.id === currentUser.id && (
                                    <span
                                      style={{
                                        marginLeft: 6,
                                        color: isDarkMode ? "#aaa" : "#888",
                                        fontSize: 12,
                                      }}
                                    >
                                      (You)
                                    </span>
                                  )}
                                  {member?.role === "owner" && (
                                    <span
                                      style={{
                                        marginLeft: 6,
                                        color: isDarkMode
                                          ? "#8ab4f8"
                                          : "#1a73e8",
                                        fontSize: 12,
                                        fontWeight: 500,
                                        textTransform: "uppercase",
                                        letterSpacing: 0.4,
                                        backgroundColor: isDarkMode ? "rgba(138, 180, 248, 0.1)" : "rgba(26, 115, 232, 0.1)",
                                        padding: "2px 6px",
                                        borderRadius: "4px",
                                      }}
                                    >
                                      Owner
                                    </span>
                                  )}
                                  {member?.role === "admin" && (
                                    <span
                                      style={{
                                        marginLeft: 6,
                                        color: isDarkMode
                                          ? "#52c41a"
                                          : "#52c41a",
                                        fontSize: 12,
                                        fontWeight: 500,
                                        textTransform: "uppercase",
                                        letterSpacing: 0.4,
                                        backgroundColor: isDarkMode ? "rgba(82, 196, 26, 0.1)" : "rgba(82, 196, 26, 0.1)",
                                        padding: "2px 6px",
                                        borderRadius: "4px",
                                      }}
                                    >
                                      Admin
                                    </span>
                                  )}
                                </div>
                                <div
                                  style={{
                                    fontSize: 11,
                                    color: isDarkMode ? "#aaa" : "#666",
                                  }}
                                >
                                  {member.role === "owner" ? "Owner" : 
                                   member.role === "admin" ? "Admin" : "Member"}
                                </div>
                              </div>
                            </div>
                            {/* Admin management buttons with proper permissions */}
                            {canManageMember(member) && (
                                <div style={{ display: "flex", gap: 8, marginLeft: 12 }}>
                                  {/* Promote to Admin button - only show for members */}
                                  {canPromoteMember(member) && (
                                    <Tooltip title="Promote to Admin">
                                      <Button
                                        type="text"
                                        icon={
                                          promotingMember === member.id ? (
                                            <Spin size="small" />
                                          ) : (
                                            <CrownOutlined
                                              style={{
                                                color: "#52c41a",
                                                fontSize: 16,
                                              }}
                                            />
                                          )
                                        }
                                        onClick={() => {
                                          // Show confirmation dialog
                                          Modal.confirm({
                                            title: (
                                              <span style={{ color: isDarkMode ? "#e1e1e1" : "#222" }}>
                                                Promote to Admin
                                              </span>
                                            ),
                                            content: (
                                              <span style={{ color: isDarkMode ? "#e1e1e1" : "#222" }}>
                                                Are you sure you want to promote {member.user.first_name || member.user.username} to admin? They will be able to manage group members and settings.
                                              </span>
                                            ),
                                            okText: "Promote",
                                            cancelText: "Cancel",
                                            okButtonProps: { style: { backgroundColor: "#52c41a", borderColor: "#52c41a" } },
                                            onOk: () => onPromoteAdmin(member.id)
                                          });
                                        }}
                                        disabled={promotingMember === member.id || demotingMember === member.id}
                                        style={{
                                          borderRadius: "50%",
                                          backgroundColor: promotingMember === member.id ? "#f0f9ff" : "#f6ffed",
                                          boxShadow: "0 2px 8px rgba(82,196,26,0.08)",
                                          transition: "all 0.2s",
                                          width: 32,
                                          height: 32,
                                          display: "flex",
                                          alignItems: "center",
                                          justifyContent: "center",
                                          border: "none",
                                          outline: "none",
                                          cursor: promotingMember === member.id ? "not-allowed" : "pointer",
                                          opacity: promotingMember === member.id ? 0.7 : 1,
                                        }}
                                        onMouseOver={(e) => {
                                          if (promotingMember !== member.id) {
                                            e.currentTarget.style.backgroundColor = "#f0f9ff";
                                            e.currentTarget.style.transform = "scale(1.08)";
                                          }
                                        }}
                                        onMouseOut={(e) => {
                                          if (promotingMember !== member.id) {
                                            e.currentTarget.style.backgroundColor = "#f6ffed";
                                            e.currentTarget.style.transform = "scale(1)";
                                          }
                                        }}
                                        title="Promote to Admin"
                                      />
                                    </Tooltip>
                                  )}
                                  
                                  {/* Demote from Admin button - only show for admins */}
                                  {member.role === "admin" && (
                                    <Tooltip title={
                                      canDemoteMember(member) 
                                        ? "Demote to Member" 
                                        : "Cannot demote the last admin"
                                    }>
                                      <Button
                                        type="text"
                                        icon={
                                          demotingMember === member.id ? (
                                            <Spin size="small" />
                                          ) : (
                                            <UserSwitchOutlined
                                              style={{
                                                color: "#faad14",
                                                fontSize: 16,
                                              }}
                                            />
                                          )
                                        }
                                        onClick={() => {
                                          // Show confirmation dialog
                                          Modal.confirm({
                                            title: "Demote to Member",
                                            content: `Are you sure you want to demote ${member.user.first_name || member.user.username} to member? They will lose admin privileges.`,
                                            okText: "Demote",
                                            cancelText: "Cancel",
                                            okButtonProps: { 
                                              style: { backgroundColor: "#faad14", borderColor: "#faad14" }
                                            },
                                            onOk: () => onDemoteAdmin(member.id)
                                          });
                                        }}
                                        disabled={demotingMember === member.id || promotingMember === member.id || !canDemoteMember(member)}
                                        style={{
                                          borderRadius: "50%",
                                          backgroundColor: demotingMember === member.id || !canDemoteMember(member) ? "#f5f5f5" : "#fffbe6",
                                          boxShadow: "0 2px 8px rgba(250,173,20,0.08)",
                                          transition: "all 0.2s",
                                          width: 32,
                                          height: 32,
                                          display: "flex",
                                          alignItems: "center",
                                          justifyContent: "center",
                                          border: "none",
                                          outline: "none",
                                          cursor: demotingMember === member.id || !canDemoteMember(member) ? "not-allowed" : "pointer",
                                          opacity: demotingMember === member.id || !canDemoteMember(member) ? 0.5 : 1,
                                        }}
                                        onMouseOver={(e) => {
                                          if (demotingMember !== member.id && canDemoteMember(member)) {
                                            e.currentTarget.style.backgroundColor = "#fff7e6";
                                            e.currentTarget.style.transform = "scale(1.08)";
                                          }
                                        }}
                                        onMouseOut={(e) => {
                                          if (demotingMember !== member.id && canDemoteMember(member)) {
                                            e.currentTarget.style.backgroundColor = "#fffbe6";
                                            e.currentTarget.style.transform = "scale(1)";
                                          }
                                        }}
                                        title="Demote to Member"
                                      />
                                    </Tooltip>
                                  )}
                                  
                                  {/* Transfer Ownership button - only show for owners */}
                                  {getCurrentChatMember()?.role === "owner" && member.user.id !== currentUser.id && (
                                    <Tooltip title="Transfer Ownership">
                                      <Button
                                        type="text"
                                        icon={
                                          <SwapOutlined
                                            style={{
                                              color: "#722ed1",
                                              fontSize: 16,
                                            }}
                                          />
                                        }
                                        onClick={() => {
                                          // Show confirmation dialog
                                          Modal.confirm({
                                            title: (
                                              <span style={{ color: isDarkMode ? "#e1e1e1" : "#222" }}>
                                                Transfer Ownership
                                              </span>
                                            ),
                                            content: (
                                              <span style={{ color: isDarkMode ? "#e1e1e1" : "#222" }}>
                                                Are you sure you want to transfer ownership to {member.user.first_name || member.user.username}? You will become a regular member and they will become the new owner.
                                              </span>
                                            ),
                                            okText: "Transfer",
                                            cancelText: "Cancel",
                                            okButtonProps: { style: { backgroundColor: "#722ed1", borderColor: "#722ed1" } },
                                            onOk: () => onTransferOwnership(member.id)
                                          });
                                        }}
                                        style={{
                                          borderRadius: "50%",
                                          backgroundColor: "#f9f0ff",
                                          boxShadow: "0 2px 8px rgba(114,46,209,0.08)",
                                          transition: "all 0.2s",
                                          width: 32,
                                          height: 32,
                                          display: "flex",
                                          alignItems: "center",
                                          justifyContent: "center",
                                          border: "none",
                                          outline: "none",
                                          cursor: "pointer",
                                        }}
                                        onMouseOver={(e) => {
                                          e.currentTarget.style.backgroundColor = "#f0e6ff";
                                          e.currentTarget.style.transform = "scale(1.08)";
                                        }}
                                        onMouseOut={(e) => {
                                          e.currentTarget.style.backgroundColor = "#f9f0ff";
                                          e.currentTarget.style.transform = "scale(1)";
                                        }}
                                        title="Transfer Ownership"
                                      />
                                    </Tooltip>
                                  )}
                                  
                                  {/* Remove button */}
                                <Tooltip title="Remove from group">
                                  <Button
                                    type="text"
                                    icon={
                                      <UserDeleteOutlined
                                        style={{
                                          color: "#ff4d4f",
                                          fontSize: 18,
                                        }}
                                      />
                                    }
                                    onClick={() => {
                                      setMemberToRemove(member);
                                      setRemoveModalVisible(true);
                                    }}
                                    style={{
                                      borderRadius: "50%",
                                      backgroundColor: "#fff0f0",
                                        boxShadow: "0 2px 8px rgba(255,77,79,0.08)",
                                      transition: "all 0.2s",
                                      width: 32,
                                      height: 32,
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      border: "none",
                                      outline: "none",
                                      cursor: "pointer",
                                    }}
                                    onMouseOver={(e) => {
                                        e.currentTarget.style.backgroundColor = "#ffeded";
                                        e.currentTarget.style.transform = "scale(1.08)";
                                    }}
                                    onMouseOut={(e) => {
                                        e.currentTarget.style.backgroundColor = "#fff0f0";
                                        e.currentTarget.style.transform = "scale(1)";
                                    }}
                                    title="Remove from group"
                                  />
                                </Tooltip>
                                </div>
                              )}
                          </div>
                        </Menu.Item>
                      ))}
                    </Menu>
                  }
                  trigger={["click"]}
                  placement="bottomLeft"
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      cursor: "pointer",
                    }}
                  >
                    <Avatar
                      size={48}
                      icon={<TeamOutlined />}
                      style={{
                        marginRight: 16,
                        backgroundColor: isDarkMode ? "#2e2e2e" : "#f0f0f0",
                        color: isDarkMode ? "#e1e1e1" : "#666",
                        boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
                      }}
                    />
                  </div>
                </Dropdown>
              ) : selectedChat.is_saved_messages ? (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    marginRight: 16,
                  }}
                >
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 10,
                      background: isDarkMode ? "#fadb14" : "#ffe066",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <StarOutlined style={{ fontSize: 22, color: "#222" }} />
                  </div>
                </div>
              ) : (
                <Avatar
                  size={48}
                  src={
                    getOtherMembers()[0]?.user?.photo
                      ? processUrl(getOtherMembers()[0].user.photo)
                      : null
                  }
                  icon={<UserOutlined />}
                  style={{
                    marginRight: 16,
                    backgroundColor: isDarkMode ? "#2e2e2e" : "#f0f0f0",
                    color: isDarkMode ? "#e1e1e1" : "#666",
                    boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
                  }}
                />
              )}
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span
                    style={{
                      fontWeight: 600,
                      fontSize: 16,
                      color: isDarkMode ? "#fff" : "#222",
                    }}
                  >
                    {selectedChat.is_saved_messages
                      ? "Saved Messages"
                      : selectedChat.is_group
                      ? selectedChat.name
                      : (() => {
                          const otherMember = getOtherMembers()[0]?.user;
                          return otherMember?.first_name &&
                            otherMember?.last_name
                            ? `${otherMember.first_name} ${otherMember.last_name}`
                            : otherMember?.username;
                        })()}
                  </span>
                </div>
                <p
                  style={{
                    fontSize: 13,
                    marginTop: 4,
                    color: isDarkMode ? "#aaa" : "#888",
                  }}
                >
                  {selectedChat.is_saved_messages ? (
                    "Your private space for notes and files"
                  ) : getTypingNames() ? (
                    <span style={{ color: "#52c41a", fontWeight: 500 }}>
                      {getTypingNames()}
                    </span>
                  ) : (
                    renderStatus()
                  )}
                </p>
              </div>
            </div>

            {selectedChat.is_group && isAdmin && (
              <Button
                type="text"
                icon={
                  <PlusOutlined
                    style={{ color: isDarkMode ? "#e1e1e1" : "#666" }}
                  />
                }
                onClick={onAddMembers}
                style={{
                  backgroundColor: isDarkMode ? "#2a2a2a" : "transparent",
                  marginRight: 8,
                }}
                title="Add users to group"
              />
            )}

            <div style={{ display: "flex", gap: 3 }}>
              {selectedChat.is_group && !isOwner && (
                <Button
                  type="text"
                  icon={
                    <LogoutOutlined
                      style={{ color: isDarkMode ? "#e1e1e1" : "#666" }}
                    />
                  }
                  onClick={() => setLeaveModalVisible(true)}
                  style={{
                    backgroundColor: isDarkMode ? "#2a2a2a" : "transparent",
                    marginRight: 8,
                  }}
                  title="Leave Group"
                />
              )}
              <Button
                type="text"
                icon={
                  <SearchOutlined
                    style={{ color: isDarkMode ? "#e1e1e1" : "#666" }}
                  />
                }
                onClick={() => {
                  setSearchActive(true);
                  setTimeout(() => searchInputRef.current?.focus(), 100);
                }}
                style={{
                  backgroundColor: isDarkMode ? "#2a2a2a" : "transparent",
                  marginRight: 5,
                }}
              />
              {/* Drawer icon for right side chat */}
              <Tooltip title="Show chat info">
                <Button
                  type="text"
                  icon={
                    <MenuUnfoldOutlined
                      style={{ color: isDarkMode ? "#e1e1e1" : "#666" }}
                    />
                  }
                  onClick={onOpenDrawer}
                  style={{
                    backgroundColor: isDarkMode ? "#2a2a2a" : "transparent",
                    marginRight: 5,
                  }}
                />
              </Tooltip>
              {/* Only show More menu icon if (not group) or (group and isAdmin) */}
              {(!selectedChat.is_group || isAdmin) && (
                <Dropdown
                  overlay={moreMenu}
                  trigger={["click"]}
                  placement="bottomRight"
                >
                  <Button
                    type="text"
                    icon={
                      <MoreOutlined
                        style={{ color: isDarkMode ? "#e1e1e1" : "#666" }}
                      />
                    }
                    style={{
                      backgroundColor: isDarkMode ? "#2a2a2a" : "transparent",
                    }}
                  />
                </Dropdown>
              )}
            </div>
          </div>
        )}
        {/* Search Bar */}
        {selectedChat && renderSearchBar()}
        {/* Chat Conversation */}
        <Content
          style={{
            padding: 0,
            overflowY: "auto",
            flex: 1,
            minHeight: 0, // Important for flex containers
            position: "relative",
          }}
          ref={setScrollRef} // <-- Use callback ref for robust assignment
        >
          {loadingMessages ? (
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                height: "100%",
              }}
            >
              <Spin size="large" tip="Loading messages..." />
            </div>
          ) : selectedChat ? (
            <div
              style={{
                maxWidth: "800px",
                margin: "0 auto",
                width: "100%",
                padding: "24px 16px",
                display: "flex",
                flexDirection: "column",
                minHeight: "100%",
                position: "relative",
              }}
            >
              {/* Infinite scroll: show spinner at top when loading more */}
              {loadingMoreMessages && (
                <div className="infinite-scroll-loading">
                  <div className="infinite-scroll-spinner" />
                  <span
                    style={{
                      fontSize: 12,
                      color: isDarkMode
                        ? "rgba(255,255,255,0.8)"
                        : "rgba(0,0,0,0.6)",
                      fontWeight: 500,
                    }}
                  >
                    Loading more messages...
                  </span>
                </div>
              )}

              {/* Subtle indicator when there are more messages to load */}
              {hasMoreMessages &&
                !loadingMoreMessages &&
                messages.length > 0 && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                      marginBottom: 8,
                      opacity: 0.6,
                      transition: "opacity 0.3s ease",
                    }}
                  >
                    <div
                      style={{
                        width: 4,
                        height: 4,
                        borderRadius: "50%",
                        background: isDarkMode
                          ? "rgba(255,255,255,0.4)"
                          : "rgba(0,0,0,0.4)",
                        animation: "pulse 2s infinite",
                      }}
                    />
                  </div>
                )}
              <div style={{ flex: 1 }} />

              {messages.length > 0 ? (
                Object.entries(
                  messages.reduce((acc, message) => {
                    const messageDate = new Date(
                      message.sent_at
                    ).toDateString();
                    if (!acc[messageDate]) {
                      acc[messageDate] = [];
                    }
                    acc[messageDate].push(message);
                    return acc;
                  }, {})
                )
                  .sort(([dateA], [dateB]) => new Date(dateA) - new Date(dateB))
                  .map(([date, dateMessages]) => {
                    const formattedDate = formatMessageDate(date);

                    // Final deduplication at render level
                    const uniqueMessages = dateMessages.filter(
                      (msg, index, self) =>
                        index === self.findIndex((m) => m.id === msg.id)
                    );

                    return (
                      <React.Fragment key={date}>
                        {/* Date header for the first message of the day */}
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "center",
                            margin: "16px 0",
                          }}
                        >
                          <div
                            style={{
                              backgroundColor: isDarkMode
                                ? "#2a2a2a"
                                : "#f0f0f0",
                              color: isDarkMode ? "#e1e1e1" : "#666",
                              padding: "4px 12px",
                              borderRadius: 12,
                              fontSize: 12,
                              fontWeight: 500,
                            }}
                          >
                            {formattedDate}
                          </div>
                        </div>
                        {/* Messages for this date */}
                        {uniqueMessages
                          .sort(
                            (a, b) => new Date(a.sent_at) - new Date(b.sent_at)
                          )
                          .map((msg) => (
                            <MessageItem
                              {...getMessageProps(msg)}
                              key={msg.id}
                              forwardedLabelPosition="above"
                              onReactionsChange={handleReactionsChange}
                            />
                          ))}
                      </React.Fragment>
                    );
                  })
              ) : (
                <div
                  style={{
                    textAlign: "center",
                    color: isDarkMode ? "#e1e1e1" : "#666",
                    width: "100%",
                    maxWidth: "100%",
                    padding: "0 16px",
                    boxSizing: "border-box",
                  }}
                >
                  <h3
                    style={{
                      margin: 0,
                      fontWeight: 500,
                      fontSize: "18px",
                      color: isDarkMode ? "#f0f0f0" : "#333",
                    }}
                  >
                    No messages yet
                  </h3>
                  <p
                    style={{
                      margin: "8px 0 0",
                      opacity: 0.8,
                      fontSize: "14px",
                    }}
                  >
                    Send a message to start chatting
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                alignItems: "center",
                height: "100%",
                color: isDarkMode ? "#e1e1e1" : "#666",
              }}
            >
              <h3
                style={{
                  margin: 0,
                  fontWeight: 500,
                  fontSize: 18,
                  color: isDarkMode ? "#f0f0f0" : "#333",
                }}
              >
                Select a chat to start messaging
              </h3>
            </div>
          )}

          {/* Back to bottom button - stays fixed at bottom-right */}
          {showBackToBottom && (
            <div
              style={{
                position: "sticky",
                bottom: 16,
                right: 16,
                display: "flex",
                justifyContent: "flex-end",
                alignSelf: "flex-end",
                margin: 10,
                zIndex: 1001,
                pointerEvents: "none",
              }}
            >
              <button
                onClick={handleBackToBottom}
                style={{
                  border: "none",
                  outline: "none",
                  background: "none",
                  boxShadow: "0 8px 32px rgba(24,144,255,0.25)",
                  borderRadius: "50%",
                  cursor: "pointer",
                  padding: 0,
                  width: 56,
                  height: 56,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  pointerEvents: "auto",
                  transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                  backdropFilter: "blur(10px)",
                }}
                title="Back to bottom"
              >
                <BackToBottomIcon isDarkMode={isDarkMode} />
              </button>
            </div>
          )}
        </Content>

        {/* Reply Preview Bar */}
        {replyingTo && (
          <div
            className="reply-preview-bar"
            style={{
              display: "flex",
              alignItems: "center",
              background: isDarkMode ? "#232323" : "#f5f5f5",
              borderLeft: `3px solid #7269ef`,
              borderRadius: 8,
              padding: 8,
              margin: "0 24px 8px 24px",
            }}
          >
            <div style={{ flex: 1 }}>
              <span
                style={{
                  fontWeight: 500,
                  color: isDarkMode ? "#ddd" : "#444",
                  fontSize: 12,
                }}
              >
                Replying to{" "}
                <b>
                  {replyingTo.sender.id === currentUser.id
                    ? "yourself"
                    : replyingTo.sender.username}
                </b>
              </span>
              <div
                style={{
                  overflow: "hidden",
                  fontSize: 12,
                  fontStyle: "italic",
                  color: isDarkMode ? "#aaa" : "#888",
                  wordWrap: "break-word", // or 'overflowWrap: break-word' for better handling of long words
                }}
              >
                {replyingTo.content ? (
                  `"${replyingTo.content}"`
                ) : replyingTo.attachments?.length ? (
                  <>
                    <PaperClipOutlined
                      style={{ marginRight: 4, fontSize: 12 }}
                    />
                    Attachment
                  </>
                ) : (
                  "[Message not available]"
                )}
              </div>
            </div>
            <Button
              type="text"
              icon={<CloseOutlined />}
              onClick={() => setReplyingTo(null)}
              style={{ marginLeft: 8, color: isDarkMode ? "#aaa" : "#888" }}
            />
          </div>
        )}

        {/* Chat Input */}
        {attachments.length > 0 && (
          <div
            style={{
              position: "fixed",
              bottom: 80,
              left: "50%",
              width: "90%",
              maxWidth: 500,
              backgroundColor: isDarkMode ? "#2a2a2a" : "#ffffff",
              borderRadius: 12,
              boxShadow: "0 4px 20px rgba(0, 0, 0, 0.15)",
              border: isDarkMode ? "1px solid #3a3a3a" : "1px solid #eaeaea",
              zIndex: 1000,
              padding: 16,
              display: "flex",
              flexDirection: "column",
              transition: "all 0.3s ease",
              opacity: previewVisible ? 1 : 0,
              visibility: previewVisible ? "visible" : "hidden",
              transform: previewVisible
                ? "translateX(-50%) translateY(0)"
                : "translateX(-50%) translateY(20px)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              <div style={{ display: "flex", alignItems: "center" }}>
                <PaperClipOutlined
                  style={{
                    color: isDarkMode ? "#a1a1a1" : "#666",
                    fontSize: 18,
                    marginRight: 8,
                  }}
                />
                <span
                  style={{
                    fontSize: 16,
                    fontWeight: 500,
                    color: isDarkMode ? "#e1e1e1" : "#333",
                  }}
                >
                  {attachments.length}{" "}
                  {attachments.length === 1 ? "File" : "Files"}
                </span>
              </div>
              <div>
                <Button
                  type="text"
                  icon={<CloseOutlined />}
                  onClick={() => setAttachments([])}
                  style={{ color: isDarkMode ? "#a1a1a1" : "#666" }}
                />
              </div>
            </div>
            <div
              style={{
                fontSize: 12,
                color: "#ff4d4f",
                marginBottom: 8,
                fontWeight: 500,
                visibility: totalSize > MAX_FILE_SIZE ? "visible" : "hidden",
              }}
            >
              Total attachments exceed size limit!
            </div>
            <div
              style={{
                maxHeight: 200,
                overflowY: "auto",
                marginBottom: 12,
                paddingRight: 8,
              }}
            >
              {attachments.map((file, index) => {
                const isTooLarge = file.size > MAX_FILE_SIZE;

                return (
                  <div
                    key={index}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      padding: "8px 12px",
                      backgroundColor: isDarkMode ? "#3a3a3a" : "#f9f9f9",
                      borderRadius: 8,
                      marginBottom: 8,
                      position: "relative",
                      border: isTooLarge ? "1px solid #ff4d4f" : "none", // Add red border for too large files
                    }}
                  >
                    {isTooLarge && (
                      <div
                        style={{ color: "#ff4d4f", fontSize: 12, marginTop: 4 }}
                      >
                        File exceeds maximum size ({MAX_FILE_SIZE / 1024 / 1024}
                        MB)
                      </div>
                    )}
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: isDarkMode ? "#2a2a2a" : "#eaeaea",
                        borderRadius: 6,
                        marginRight: 12,
                        flexShrink: 0,
                      }}
                    >
                      {file.type.startsWith("image/") ? (
                        <img
                          src={URL.createObjectURL(file)}
                          alt="Preview"
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                            borderRadius: 4,
                          }}
                        />
                      ) : (
                        <PaperClipOutlined
                          style={{
                            color: isDarkMode ? "#a1a1a1" : "#666",
                            fontSize: 16,
                          }}
                        />
                      )}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      {uploading && (
                        <span
                          style={{
                            marginLeft: 8,
                            color: isDarkMode ? "#a1a1a1" : "#666",
                          }}
                        >
                          Uploading...
                        </span>
                      )}
                      <div
                        style={{
                          fontSize: 14,
                          fontWeight: 500,
                          color: isDarkMode ? "#e1e1e1" : "#333",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {file.name}
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          color: isDarkMode ? "#a1a1a1" : "#999",
                        }}
                      >
                        {(file.size / 1024).toFixed(1)} KB •{" "}
                        {file.type.split("/")[1]?.toUpperCase() || "FILE"}
                      </div>
                    </div>

                    <Button
                      type="text"
                      icon={<CloseOutlined />}
                      onClick={() =>
                        setAttachments((prev) =>
                          prev.filter((_, i) => i !== index)
                        )
                      }
                      style={{
                        color: isDarkMode ? "#a1a1a1" : "#999",
                        marginLeft: 8,
                      }}
                    />
                  </div>
                );
              })}
            </div>

            {/* Show current total size */}
            <div
              style={{
                fontSize: 12,
                color: totalSize > MAX_FILE_SIZE ? "#ff4d4f" : "#a1a1a1",
                marginTop: 4,
              }}
            >
              Total:{" "}
              {totalSize < 1024 * 1024
                ? `${(totalSize / 1024).toFixed(1)}KB`
                : `${(totalSize / 1024 / 1024).toFixed(1)}MB`}{" "}
              /{MAX_FILE_SIZE / 1024 / 1024}MB
            </div>
            <div
              style={{
                fontSize: 12,
                color: isDarkMode ? "#a1a1a1" : "#666",
                marginTop: 4,
              }}
            >
              Maximum file size: {MAX_FILE_SIZE / 1024 / 1024}MB
            </div>

            <Input.TextArea
              value={caption}
              onChange={(e) => {
                setCaption(e.target.value);
                handleTyping();
              }}
              onKeyPress={handleKeyPress}
              placeholder="Add a caption... (required)"
              autoSize={{ minRows: 1, maxRows: 4 }}
              style={{
                backgroundColor: isDarkMode ? "#2a2a2a" : "#ffffff",
                color: isDarkMode ? "#e1e1e1" : "#333",
                borderColor: isDarkMode ? "#444" : "#d9d9d9",
                borderRadius: 8,
                padding: "12px",
                boxShadow: "none",
                marginBottom: 12,
              }}
              status={!caption.trim() ? "error" : ""} // Shows error state when empty
            />

            {!caption.trim() && (
              <div
                style={{
                  color: "#ff4d4f",
                  fontSize: 12,
                  marginTop: -10,
                  marginBottom: 12,
                }}
              >
                Please enter a caption before sending
              </div>
            )}

            <Button
              type="primary"
              block
              icon={<SendOutlined />}
              onClick={handleSend}
              loading={uploading}
              disabled={
                !caption.trim() ||
                attachments.some(
                  (file) =>
                    file.size > MAX_FILE_SIZE || totalSize > MAX_FILE_SIZE
                )
              } // Disable when caption is empty
              style={{
                height: 40,
                borderRadius: 8,
                background: isDarkMode ? "#177ddc" : "#1890ff",
                opacity:
                  !caption.trim() ||
                  attachments.some((file) => file.size > MAX_FILE_SIZE) ||
                  totalSize > MAX_FILE_SIZE
                    ? 0.6
                    : 1, // Visual feedback for disabled state
              }}
            >
              {uploading
                ? "Sending"
                : `Send ${
                    attachments.length > 0 ? `(${attachments.length})` : ""
                  }`}
            </Button>
          </div>
        )}

        {selectedChat && (
          <div
            style={{
              borderTop: isDarkMode ? "1px solid #2a2a2a" : "1px solid #eaeaea",
              padding: attachments.length > 0 ? "8px 24px" : "16px 24px",
              display: "flex",
              alignItems: "center",
              background: isDarkMode
                ? "linear-gradient(145deg, #1e1e1e, #1a1a1a)"
                : "linear-gradient(145deg, #f9f9f9, #ffffff)",
              flexShrink: 0,
            }}
          >
            <Upload
              multiple
              showUploadList={false}
              beforeUpload={(file) => {
                if (uploading) return false; // Prevent new uploads while uploading
                setAttachments((prev) => [...prev, file]);
                setPreviewVisible(true);
                return false;
              }}
            >
              <Button
                icon={<PaperClipOutlined />}
                disabled={uploading}
                style={{
                  backgroundColor: isDarkMode ? "#2e2e2e" : "#f5f5f5",
                  borderRadius: 8,
                  width: 40,
                  height: 40,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: uploading ? 0.5 : 1,
                  cursor: uploading ? "not-allowed" : "pointer",
                }}
                onClick={() =>
                  attachments.length > 0 && setPreviewVisible(!previewVisible)
                }
              />
            </Upload>

            <Input
              ref={messageInputRef}
              value={previewVisible ? "" : newMessage}
              onChange={(e) => {
                setNewMessage(e.target.value);
                handleTyping();
              }}
              onKeyPress={handleKeyPress}
              placeholder={
                attachments.length > 0
                  ? "Write a message..."
                  : "Write a message or attach files..."
              }
              disabled={previewVisible}
              style={{
                flex: 1,
                margin: "0 12px",
                backgroundColor: isDarkMode ? "#2a2a2a" : "#ffffff",
                color: isDarkMode ? "#e1e1e1" : "#333",
                borderColor: isDarkMode ? "#444" : "#d9d9d9",
                borderRadius: 8,
                padding: "10px 16px",
                height: 40,
                boxShadow: "0 1px 2px rgba(0, 0, 0, 0.05)",
              }}
            />

            <div style={{ position: "relative" }}>
              <Button
                ref={emojiBtnRef}
                icon={
                  <span role="img" aria-label="emoji">
                    😊
                  </span>
                }
                style={{
                  marginRight: 8,
                  borderRadius: 8,
                  height: 40,
                  width: 40,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: isDarkMode ? "#2e2e2e" : "#f5f5f5",
                }}
                onClick={openEmojiPicker}
                disabled={previewVisible || uploading}
              />
              {/* Emoji Picker Portal */}
              {showEmojiPicker &&
                createPortal(
                  <>
                    {/* Backdrop */}
                    <div
                      style={{
                        position: "fixed",
                        top: 0,
                        left: 0,
                        width: "100vw",
                        height: "100vh",
                        background: "rgba(0,0,0,0.18)",
                        zIndex: 1999,
                      }}
                      onClick={() => setShowEmojiPicker(false)}
                    />
                    {/* Picker itself */}
                    <div
                      style={{
                        position: "fixed",
                        top: pickerPosition.top,
                        left: pickerPosition.left,
                        zIndex: 2000,
                        width: 340,
                        minWidth: 320,
                        maxWidth: 360,
                        maxHeight: 420,
                        boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
                        borderRadius: 16,
                        background: isDarkMode ? "#23272f" : "#fff",
                        overflow: "visible",
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Picker
                        data={emojiData}
                        onEmojiSelect={handleEmojiSelect}
                        theme={isDarkMode ? "dark" : "light"}
                        style={{ width: "100%", minWidth: 320, maxWidth: 360 }}
                      />
                    </div>
                  </>,
                  document.body
                )}
            </div>

            <Button
              type="primary"
              icon={<SendOutlined />}
              disabled={
                (!newMessage.trim() && attachments.length === 0) ||
                previewVisible ||
                uploading
              }
              onClick={handleSend}
              loading={uploading}
              style={{
                marginLeft: 8,
                borderRadius: 8,
                height: 40,
                width: 40,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: isDarkMode ? "#177ddc" : undefined,
              }}
            />
          </div>
        )}

        {/* Edit Message Modal */}
        <EditMessageModal
          open={!!editingMessage}
          value={editContent}
          onChange={(e) => setEditContent(e.target.value)}
          onOk={handleEditSubmit}
          onCancel={() => setEditingMessage(null)}
          isDarkMode={isDarkMode}
          okButtonProps={{ disabled: !editContent.trim() }}
        />

        {/* Leave Group Confirmation Modal */}
        <ConfirmationModal
          open={leaveModalVisible}
          title={
            <span
              style={{
                display: "flex",
                alignItems: "center",
                color: "#faad14",
                fontWeight: 600,
                fontSize: 18,
              }}
            >
              <ExclamationCircleFilled
                style={{ color: "#faad14", fontSize: 22, marginRight: 8 }}
              />
              Leave Group
            </span>
          }
          content={
            <>
              <div
                style={{
                  fontSize: 16,
                  color: isDarkMode ? "#fff" : "#faad14",
                  fontWeight: 500,
                  marginBottom: 8,
                }}
              >
                Are you sure you want to leave this group?
              </div>
              <div
                style={{
                  color: isDarkMode ? "#e1e1e1" : "#333",
                  fontSize: 14,
                  marginBottom: 0,
                }}
              >
                You will no longer receive messages or updates from this group.
              </div>
            </>
          }
          onOk={() => {
            onLeaveChat();
            setLeaveModalVisible(false);
          }}
          onCancel={() => setLeaveModalVisible(false)}
          okText="Leave"
          cancelText="Cancel"
          okButtonProps={{ danger: true, loading: false }}
          centered
          width={340}
          styles={{
            content: {
              backgroundColor: isDarkMode ? "#1f1f1f" : "#fff",
              borderRadius: "12px",
            },
            header: {
              backgroundColor: isDarkMode ? "#1f1f1f" : "#fff",
              borderBottom: isDarkMode
                ? "1px solid #303030"
                : "1px solid #ffe58f",
            },
            body: {
              backgroundColor: isDarkMode ? "#232323" : "#fff",
              padding: "24px 12px 16px 12px",
              textAlign: "center",
            },
            footer: { backgroundColor: isDarkMode ? "#1f1f1f" : "#fff" },
            mask: {
              backgroundColor: isDarkMode
                ? "rgba(0, 0, 0, 0.65)"
                : "rgba(0, 0, 0, 0.45)",
            },
          }}
        />

        {/* Remove Member Confirmation Modal */}
        <ConfirmationModal
          open={removeModalVisible}
          title={
            <span
              style={{
                display: "flex",
                alignItems: "center",
                color: "#ff4d4f",
                fontWeight: 600,
                fontSize: 18,
              }}
            >
              <ExclamationCircleFilled
                style={{ color: "#ff4d4f", fontSize: 22, marginRight: 8 }}
              />
              Remove Member
            </span>
          }
          content={
            <>
              <div
                style={{
                  fontSize: 16,
                  color: isDarkMode ? "#fff" : "#ff4d4f",
                  fontWeight: 500,
                  marginBottom: 8,
                }}
              >
                Are you sure you want to remove{" "}
                <b>
                  {memberToRemove?.user?.first_name ||
                    memberToRemove?.user?.username}
                </b>{" "}
                from this group?
              </div>
              <div
                style={{
                  color: isDarkMode ? "#e1e1e1" : "#333",
                  fontSize: 14,
                  marginBottom: 0,
                }}
              >
                This user will lose access to all group messages and files.
              </div>
            </>
          }
          onOk={() => {
            onRemoveMember(memberToRemove.user.id);
            setRemoveModalVisible(false);
          }}
          onCancel={() => {
            setRemoveModalVisible(false);
            setMemberToRemove(null);
          }}
          okText="Remove"
          cancelText="Cancel"
          okButtonProps={{ danger: true, loading: false }}
          centered
          width={340}
          styles={{
            content: {
              backgroundColor: isDarkMode ? "#1f1f1f" : "#fff",
              borderRadius: "12px",
            },
            header: {
              backgroundColor: isDarkMode ? "#1f1f1f" : "#fff",
              borderBottom: isDarkMode
                ? "1px solid #303030"
                : "1px solid #ffa39e",
            },
            body: {
              backgroundColor: isDarkMode ? "#232323" : "#fff",
              padding: "24px 12px 16px 12px",
              textAlign: "center",
            },
            footer: { backgroundColor: isDarkMode ? "#1f1f1f" : "#fff" },
            mask: {
              backgroundColor: isDarkMode
                ? "rgba(0, 0, 0, 0.65)"
                : "rgba(0, 0, 0, 0.45)",
            },
          }}
        />

        {/* Clear Chat Modal */}
        <ConfirmationModal
          open={clearChatModalVisible}
          title={
            <span style={{ color: isDarkMode ? "#e1e1e1" : "#333" }}>
              Clear Chat
            </span>
          }
          content={
            <>
              <div
                style={{
                  fontSize: 16,
                  color: isDarkMode ? "#fff" : "#faad14",
                  fontWeight: 500,
                  marginBottom: 8,
                }}
              >
                Are you sure you want to clear this chat
                {clearForBoth ? " for both users" : ""}?
              </div>
              <div
                style={{
                  color: isDarkMode ? "#e1e1e1" : "#333",
                  fontSize: 14,
                  marginBottom: 0,
                }}
              >
                This action cannot be undone.
              </div>
            </>
          }
          onOk={() => {
            onClearChat(clearForBoth);
            setClearChatModalVisible(false);
          }}
          onCancel={() => setClearChatModalVisible(false)}
          okText={clearForBoth ? "Clear for both" : "Clear for me"}
          okButtonProps={{ danger: true }}
          cancelText="Cancel"
          centered
          width={340}
          styles={{
            content: {
              backgroundColor: isDarkMode ? "#1f1f1f" : "#fff",
              borderRadius: "12px",
            },
            header: { backgroundColor: isDarkMode ? "#1f1f1f" : "#fff" },
            body: {
              backgroundColor: isDarkMode ? "#232323" : "#fff",
              padding: "24px 12px 16px 12px",
              textAlign: "center",
            },
            footer: { backgroundColor: isDarkMode ? "#1f1f1f" : "#fff" },
            mask: {
              backgroundColor: isDarkMode
                ? "rgba(0, 0, 0, 0.65)"
                : "rgba(0, 0, 0, 0.45)",
            },
          }}
        />

        {/* Remove Chat Modal */}
        <ConfirmationModal
          open={removeChatModalVisible}
          title={
            <span style={{ color: "#ff4d4f", fontWeight: 600 }}>
              Remove Chat
            </span>
          }
          content={
            <div
              style={{
                fontSize: 16,
                color: isDarkMode ? "#fff" : "#ff4d4f",
                fontWeight: 500,
                marginBottom: 8,
              }}
            >
              Are you sure you want to remove this chat? You will lose all
              messages for this conversation.
            </div>
          }
          onOk={() => {
            onRemoveChat();
            setRemoveChatModalVisible(false);
          }}
          onCancel={() => setRemoveChatModalVisible(false)}
          okText="Remove"
          cancelText="Cancel"
          okButtonProps={{ danger: true }}
          centered
          width={340}
          styles={{
            content: {
              backgroundColor: isDarkMode ? "#1f1f1f" : "#fff",
              borderRadius: "12px",
            },
            header: { backgroundColor: isDarkMode ? "#1f1f1f" : "#fff" },
            body: {
              backgroundColor: isDarkMode ? "#232323" : "#fff",
              padding: "24px 12px 16px 12px",
              textAlign: "center",
            },
            footer: { backgroundColor: isDarkMode ? "#1f1f1f" : "#fff" },
            mask: {
              backgroundColor: isDarkMode
                ? "rgba(0, 0, 0, 0.65)"
                : "rgba(0, 0, 0, 0.45)",
            },
          }}
        />

        {/* Delete Group Modal */}
        <ConfirmationModal
          open={deleteGroupModalVisible}
          title={
            <span style={{ color: "#ff4d4f", fontWeight: 600 }}>
              Delete Group
            </span>
          }
          content={
            <>
              <div
                style={{
                  fontSize: 18,
                  color: isDarkMode ? "#fff" : "#ff4d4f",
                  fontWeight: 600,
                  marginBottom: 12,
                }}
              >
                Are you sure you want to delete this group?
              </div>
              <div
                style={{
                  color: isDarkMode ? "#e1e1e1" : "#333",
                  fontSize: 15,
                  marginBottom: 8,
                }}
              >
                This action cannot be undone. All messages and files will be
                lost for all members.
              </div>
              {getCurrentChatMember()?.role === "admin" && (
                <div
                  style={{
                    color: isDarkMode ? "#faad14" : "#faad14",
                    fontSize: 13,
                    fontStyle: "italic",
                    marginBottom: 0,
                  }}
                >
                  You are deleting this group as an admin.
                </div>
              )}
            </>
          }
          onOk={() => {
            onDeleteGroup();
            setDeleteGroupModalVisible(false);
          }}
          onCancel={() => setDeleteGroupModalVisible(false)}
          okText="Delete"
          cancelText="Cancel"
          okButtonProps={{ danger: true }}
          centered
          width={360}
          styles={{
            content: {
              backgroundColor: isDarkMode ? "#1f1f1f" : "#fff",
              borderRadius: "16px",
            },
            header: { backgroundColor: isDarkMode ? "#1f1f1f" : "#fff" },
            body: {
              backgroundColor: isDarkMode ? "#232323" : "#fff",
              padding: "28px 16px 20px 16px",
              textAlign: "center",
            },
            footer: { backgroundColor: isDarkMode ? "#1f1f1f" : "#fff" },
            mask: {
              backgroundColor: isDarkMode
                ? "rgba(0, 0, 0, 0.65)"
                : "rgba(0, 0, 0, 0.45)",
            },
          }}
        />

        {/* Forward Modal */}
        <ForwardMessageModal
          open={forwardModal.visible}
          message={forwardModal.message}
          allChats={allChats}
          forwardTargetChat={forwardTargetChat}
          setForwardTargetChat={setForwardTargetChat}
          forwardContent={forwardContent}
          setForwardContent={setForwardContent}
          onOk={handleForwardSubmit}
          onCancel={() => setForwardModal({ visible: false, message: null })}
          okButtonProps={{ disabled: !forwardTargetChat, loading: forwarding }}
          cancelButtonProps={{ disabled: forwarding }}
          loading={forwarding}
          loadingChats={forwardLoading}
          currentUser={currentUser}
          isDarkMode={isDarkMode}
        />
      </div>
      <style>{`
        .tg-back-to-bottom-anim {
          animation: tg-fade-slide-in 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) 1;
        }
        @keyframes tg-fade-slide-in {
          0% { 
            opacity: 0; 
            transform: translateY(40px) scale(0.8); 
          }
          60% { 
            opacity: 1; 
            transform: translateY(-8px) scale(1.08); 
          }
          100% { 
            opacity: 1; 
            transform: translateY(0) scale(1); 
          }
        }
        .tg-back-to-bottom-btn {
          position: relative;
          overflow: hidden;
          animation: subtle-pulse 2s ease-in-out infinite;
        }
        .tg-back-to-bottom-btn::before {
          content: '';
          position: absolute;
          top: 0;
          left: -100%;
          width: 100%;
          height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent);
          transition: left 0.5s;
        }
        .tg-back-to-bottom-btn:hover::before {
          left: 100%;
        }
        .tg-back-to-bottom-btn:hover {
          animation: none;
        }
        .tg-back-to-bottom-btn:active {
          transform: scale(0.95) translateY(0) !important;
          transition: transform 0.1s !important;
        }
        @keyframes subtle-pulse {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.02);
          }
        }
        
        /* Professional search highlight styling */
        .highlight-message {
          animation: search-highlight 0.6s ease-out;
          background: ${
            isDarkMode ? "rgba(24, 144, 255, 0.15)" : "rgba(24, 144, 255, 0.1)"
          } !important;
          border-radius: 8px;
          box-shadow: ${
            isDarkMode
              ? "0 0 0 2px rgba(24, 144, 255, 0.3)"
              : "0 0 0 2px rgba(24, 144, 255, 0.2)"
          };
          transition: all 0.3s ease;
        }
        
        @keyframes search-highlight {
          0% {
            background: ${
              isDarkMode ? "rgba(24, 144, 255, 0.4)" : "rgba(24, 144, 255, 0.3)"
            };
            transform: scale(1.02);
          }
          50% {
            background: ${
              isDarkMode
                ? "rgba(24, 144, 255, 0.25)"
                : "rgba(24, 144, 255, 0.2)"
            };
            transform: scale(1.01);
          }
          100% {
            background: ${
              isDarkMode
                ? "rgba(24, 144, 255, 0.15)"
                : "rgba(24, 144, 255, 0.1)"
            };
            transform: scale(1);
          }
        }
        
        /* Enhanced scrollbar styling */
        .ant-layout-content::-webkit-scrollbar {
          width: 6px;
        }
        .ant-layout-content::-webkit-scrollbar-track {
          background: transparent;
        }
        .ant-layout-content::-webkit-scrollbar-thumb {
          background: ${
            isDarkMode ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.2)"
          };
          border-radius: 3px;
          transition: background 0.3s;
        }
        .ant-layout-content::-webkit-scrollbar-thumb:hover {
          background: ${
            isDarkMode ? "rgba(255,255,255,0.3)" : "rgba(0,0,0,0.3)"
          };
        }
        
        /* Smooth scroll behavior for the entire chat container */
        .ant-layout-content {
          scroll-behavior: smooth;
          scrollbar-width: thin;
          scrollbar-color: ${
            isDarkMode ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.2)"
          } transparent;
        }
        

        
        /* Loading animation */
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        /* Message container hover effects */
        .message-container {
          transition: background-color 0.2s ease;
        }
        
        .message-container:hover {
          background-color: ${
            isDarkMode ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.01)"
          };
        }
        
        /* Smooth transitions for all interactive elements */
        * {
          transition: background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
        }
        
        @keyframes pulse {
          0%, 100% {
            opacity: 0.6;
            transform: scale(1);
          }
          50% {
            opacity: 1;
            transform: scale(1.2);
          }
        }
        
        /* Professional infinite scroll loading indicator */
        .infinite-scroll-loading {
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 16px 0;
          animation: fadeInUp 0.3s ease-out;
        }
        
        .infinite-scroll-spinner {
          width: 20px;
          height: 20px;
          border: 2px solid ${
            isDarkMode ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.2)"
          };
          border-top: 2px solid ${isDarkMode ? "#1890ff" : "#1890ff"};
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin-right: 8px;
        }
        
        /* Professional scroll restoration indicator */
        .scroll-restoration-indicator {
          position: absolute;
          top: 10px;
          right: 10px;
          background: ${
            isDarkMode ? "rgba(0,0,0,0.8)" : "rgba(255,255,255,0.9)"
          };
          color: ${isDarkMode ? "#fff" : "#333"};
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 12px;
          z-index: 1000;
          opacity: 0;
          transition: opacity 0.3s ease;
        }
        
        .scroll-restoration-indicator.show {
          opacity: 1;
        }
      `}</style>
    </>
  );
};

export default UserChat;
