import React, { useEffect, useState, useContext, useCallback, useRef } from "react";
import PropTypes from "prop-types";
import {
  message as antdMessage,
  Drawer,
  Button,
  notification
} from "antd";
import {
  MessageOutlined,
  UserAddOutlined,
  UsergroupAddOutlined,
} from "@ant-design/icons";
import ChatList from "./ChatList";
import UserChat from "./UserChat";
import RightSideChat from "./RightSideChat";
import { AuthContext } from "../../context/AuthContext";
import api from "../../api";
import { useTheme } from "../../context/ThemeContext";
import StartChatModal from './modals/StartChatModal';
import CreateGroupModal from './modals/CreateGroupModal';
import AddMembersModal from './modals/AddMembersModal';
import RenameGroupModal from './modals/RenameGroupModal';
import useChatWebSocket from "./useChatWebSocket";
import { useGlobalWebSocket } from "./GlobalWebSocketContext";

const WS_BASE = import.meta.env.VITE_APP_WS_URL;
const HEARTBEAT_INTERVAL = 30000; // 30 seconds
const HEARTBEAT_TIMEOUT = 60000; // 60 seconds

// Helper: merge fetched chats with current state, preserving newer last_message
function mergeChats(fetchedChats, currentChats) {
  const chatMap = new Map();
  currentChats.forEach(chat => {
    chatMap.set(String(chat.id), chat);
  });
  return fetchedChats.map(fetched => {
    const existing = chatMap.get(String(fetched.id));
    if (!existing) return fetched;
    // If both have last_message, keep the newer one (by edited_at, then sent_at)
    if (existing.last_message && fetched.last_message) {
      const existingTime =
        existing.last_message.edited_at || existing.last_message.sent_at;
      const fetchedTime =
        fetched.last_message.edited_at || fetched.last_message.sent_at;
      if (new Date(existingTime) > new Date(fetchedTime)) {
        return { ...fetched, last_message: existing.last_message };
      }
    }
    return fetched;
  });
}

const Chat = () => {
  const { user } = useContext(AuthContext);
  // Use global context for chats and userStatus
  const { userStatus, setUserStatus, chats, setChats } = useGlobalWebSocket();
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [connectionStatus, setConnectionStatus] = useState("disconnected");
  const [typingUsers, setTypingUsers] = useState({});
  const [availableUsersForChat, setAvailableUsersForChat] = useState([]);
  const [availableUsersForGroup, setAvailableUsersForGroup] = useState([]);

  const { isDarkMode } = useTheme();

  // Add these new state variables
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupMembers, setGroupMembers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [loadingChats, setLoadingChats] = useState(true);
  const [selectedMembersToAdd, setSelectedMembersToAdd] = useState([]);
  const [addMemberModalOpen, setAddMemberModalOpen] = useState(false);
  const [addingMembers, setAddingMembers] = useState(false);
  const [mobileDrawerVisible, setMobileDrawerVisible] = useState(false);
  const [largeDrawerVisible, setLargeDrawerVisible] = useState(false);
  const [xLargeDrawerVisible, setXLargeDrawerVisible] = useState(false);

  // userStatus is now from context

  // Ref to always have latest selectedChat in WebSocket handler
  const selectedChatRef = useRef(selectedChat);
  useEffect(() => {
    selectedChatRef.current = selectedChat;
  }, [selectedChat]);

  // Deduplicate notifications globally
  const lastNotificationRef = useRef({});
  const showNotification = useCallback((type, chatId, notifFn, notifArgs, userId = null) => {
    // For chat_created, only show once per chatId per session (in-memory deduplication)
    if (type === "chat_created") {
      if (!window._shownChatCreatedNotifs) window._shownChatCreatedNotifs = [];
      if (window._shownChatCreatedNotifs.includes(String(chatId))) return;
      window._shownChatCreatedNotifs.push(String(chatId));
    }
    // Add userId to key for member events to further deduplicate
    const key = userId ? `${type}_${chatId}_${userId}` : `${type}_${chatId}`;
    const now = Date.now();
    if (lastNotificationRef.current[key] && now - lastNotificationRef.current[key] < 5000) {
      return;
    }
    lastNotificationRef.current[key] = now;
    notifFn(notifArgs);
  }, []);

  // --- useChatWebSocket hook integration ---
  // Move helpers above the hook call
  const fetchChatById = useCallback(async (chatId) => {
    try {
      const res = await api.get(`/chats/${chatId}/`);
      return res.data;
    } catch {
      return null;
    }
  }, []);
  const updateChatById = (chatId, updater) => {
    setChats((prevChats) =>
      prevChats.map((chat) =>
        String(chat.id) === String(chatId) ? updater(chat) : chat
      )
    );
  };
  const updateLastMessage = (chatId, message) => {
    updateChatById(chatId, (chat) => ({
      ...chat,
      last_message: message,
    }));
  };
  const setUnreadCount = (chatId, count) => {
    updateChatById(chatId, (chat) => ({
      ...chat,
      unread_count: count,
    }));
  };
  const deduplicateMessages = (messages) => {
    const seen = new Set();
    return messages.filter(msg => {
      if (seen.has(msg.id)) {
        return false;
      }
      seen.add(msg.id);
      return true;
    });
  };
  const { ws } = useChatWebSocket({
    user,
    selectedChat,
    showNotification,
    fetchChatById,
    setChats,
    setSelectedChat,
    setMessages,
    setUserStatus,
    setConnectionStatus,
    updateLastMessage,
    setUnreadCount,
    deduplicateMessages,
    setTypingUsers,
  });

  // Fetch initial user statuses
  useEffect(() => {
    const fetchInitialStatuses = async () => {
      if (!user?.id) return;
      try {
        const res = await api.get("/chats/");
        const userStatuses = {};
        userStatuses[user.id] = true; // Set current user as online
        res.data.forEach((chat) => {
          chat.members.forEach((member) => {
            if (member.user.id !== user.id) {
              userStatuses[member.user.id] =
                typeof member.user.is_online === 'boolean'
                  ? member.user.is_online
                  : false;
            }
          });
        });
        setUserStatus(userStatuses);
      } catch (err) {
        console.error("Failed to fetch initial chat statuses:", err);
      }
    };
    if (user?.id) fetchInitialStatuses();
  }, [user?.id]);

  // Helper to fetch latest chat list
  const fetchChats = useCallback(async () => {
    setLoadingChats(true);
    try {
      const res = await api.get("/chats/");
      setChats(prev => mergeChats(res.data, prev));
    } catch (err) {
      console.error("Failed to load chats", err);
      antdMessage.error("Failed to load chats");
    } finally {
      setLoadingChats(false);
    }
  }, []);

  // Fetch chats on component mount
  useEffect(() => {
    const fetchChats = async () => {
      setLoadingChats(true);
      try {
        const res = await api.get("/chats/");
        setChats(prev => mergeChats(res.data, prev));
      } catch (err) {
        console.error("Failed to load chats", err);
        antdMessage.error("Failed to load chats");
      } finally {
        setLoadingChats(false);
      }
    };
    fetchChats();
  }, []);

  const API_URL = import.meta.env.VITE_APP_API_URL;

  // --- [PAGINATION STATE - PROFESSIONAL IMPLEMENTATION] ---
  const [messagePagination, setMessagePagination] = useState({
    next: null,
    previous: null,
    count: 0,
    loading: false,
    loadingMore: false,
    reachedEnd: false,
  });

  // Scroll position tracking for perfect restoration
  const isInitialLoad = useRef(true);

  // --- [FETCH MESSAGES: Professional implementation with correct ordering] ---
  const fetchMessages = useCallback(async (chatId, url = null, append = false) => {
    if (!chatId) return;
    setMessagePagination((prev) => ({ ...prev, loading: !append, loadingMore: append }));
    try {
      // --- FIX: Always use API_URL for requests ---
      let endpoint;
      if (url) {
        // If url is absolute, extract the path and query
        if (url.startsWith('http')) {
          const urlObj = new URL(url);
          endpoint = urlObj.pathname + urlObj.search;
        } else {
          endpoint = url;
        }
      } else {
        endpoint = `/chats/${chatId}/messages/?limit=20`;
      }
      // --- Fix double /api/api/ issue robustly and defensively ---
      if (
        import.meta.env.VITE_APP_API_URL?.endsWith('/api') &&
        endpoint.startsWith('/api')
      ) {
        endpoint = endpoint.replace(/^\/api/, ''); // Remove only the first /api
        if (!endpoint.startsWith('/')) endpoint = '/' + endpoint; // Ensure leading slash
      }
      // --- Always strip the first /api from the endpoint if present ---
      if (endpoint.startsWith('/api/')) {
        endpoint = endpoint.replace(/^\/api/, '');
        if (!endpoint.startsWith('/')) endpoint = '/' + endpoint;
      }
      console.log('API_URL:', import.meta.env.VITE_APP_API_URL, 'Endpoint:', endpoint);
      const res = await api.get(endpoint);
      const { results, next, previous, count } = res.data;
      if (!Array.isArray(results)) {
        antdMessage.error("Failed to load messages: Unexpected server response");
        setMessages([]);
        setMessagePagination((prev) => ({ ...prev, loading: false, loadingMore: false }));
        return;
      }
      // Backend returns newest-first, so reverse for display (oldest-first)
      const reversedResults = results.reverse();
      setMessages((prevMsgs) => {
        let combined;
        if (append) {
          // Prepend older messages (they come first in the reversed array)
          combined = [...reversedResults, ...prevMsgs];
        } else {
          combined = reversedResults;
        }
        return deduplicateMessages(combined);
      });
      setMessagePagination({
        next,
        previous,
        count,
        loading: false,
        loadingMore: false,
        reachedEnd: !next,
      });
    } catch (err) {
      setMessagePagination((prev) => ({ ...prev, loading: false, loadingMore: false }));
      antdMessage.error("Failed to load messages");
      setMessages([]);
      console.error("Failed to load messages", err);
    }
  }, []);

  // On chat change, load messages
  useEffect(() => {
    if (!selectedChat) return;
    setMessages([]);
    fetchMessages(selectedChat.id);
    isInitialLoad.current = true;
  }, [selectedChat, fetchMessages]);

  // --- [INFINITE SCROLL: Professional scroll restoration] ---
  const scrollRef = useRef(null);

  // Handler for loading more messages (older)
  const handleLoadMoreMessages = async () => {
    if (!selectedChat || messagePagination.loadingMore || messagePagination.reachedEnd) return;
    if (!messagePagination.next) return;
    await fetchMessages(selectedChat.id, messagePagination.next, true);
  };

  // --- [NEW MESSAGE AUTO-SCROLL: Handled in UserChat.jsx] ---

  // Pass loading and loadMore handler to UserChat
  // Fixed fetchUsers function to properly handle user status
  const fetchUsers = async (forGroup = false) => {
    setLoadingUsers(true);
    try {
      const [usersRes, chatsRes] = await Promise.all([
        api.get("/users/"),
        api.get("/chats/"),
      ]);
      // Get all users and merge with current userStatus
      const allUsers = usersRes.data.map((u) => ({
        ...u,
        is_online: userStatus[u.id] ?? u.is_online ?? false,
      }));
      const otherUsers = allUsers.filter((u) => u.id !== user.id);
      const existingChatUserIds = chatsRes.data
        .filter((chat) => !chat.is_group)
        .flatMap((chat) => chat.members.map((m) => m.user.id))
        .filter((id) => id !== user.id);
      if (forGroup) {
        setAvailableUsersForGroup(otherUsers);
      } else {
        setAvailableUsersForChat(
          otherUsers.filter((u) => !existingChatUserIds.includes(u.id))
        );
      }
    } catch (err) {
      console.error("Failed to load users:", err);
      antdMessage.error("Failed to load users");
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    if (!addMemberModalOpen || !selectedChat) return;
    const fetchUsersForAdding = async () => {
      setLoadingUsers(true);
      try {
        const res = await api.get("/users/");
        // Filter out current user and users already in the group, and add status
        const filteredUsers = res.data
          .filter(
            (u) =>
              u.id !== user.id &&
              !selectedChat.members.some((m) => m.user.id === u.id)
          )
          .map((u) => ({
            ...u,
            is_online: userStatus[u.id] ?? u.is_online ?? false,
          }));
        setUsers(filteredUsers);
      } catch {
        antdMessage.error("Failed to load users");
      } finally {
        setLoadingUsers(false);
      }
    };
    fetchUsersForAdding();
  }, [addMemberModalOpen, selectedChat, user.id, userStatus]);

  const handleStartChat = () => {
    fetchUsers(false);
    setUserModalOpen(true);
  };

  const handleStartGroupChat = () => {
    fetchUsers(true);
    setGroupModalOpen(true);
    setGroupName("");
    setGroupMembers([]);
  };

  const handleCreateChat = async () => {
    if (!selectedUser) {
      antdMessage.warning("Please select a user");
      return;
    }
    try {
      const res = await api.get(`/chats/direct/${selectedUser}/`);
      const newChat = res.data;
      setChats((prev) => {
        const existingIndex = prev.findIndex(
          (chat) =>
            chat.id === newChat.id ||
            (!chat.is_group &&
              chat.members.some((m) => m.user.id === selectedUser))
        );
        if (existingIndex >= 0) {
          const updated = [...prev];
          updated[existingIndex] = newChat;
          return updated;
        }
        return [newChat, ...prev];
      });
      setSelectedChat(newChat);
      setUserModalOpen(false);
      setSelectedUser(null);
      antdMessage.success("Chat created successfully");
    } catch (err) {
      console.error("Error creating chat:", err);
      antdMessage.error(err.response?.data?.error || "Failed to start chat");
    }
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim() || groupMembers.length === 0) {
      antdMessage.warning("Please enter a group name and select members");
      return;
    }
    try {
      const res = await api.post("/chats/", {
        name: groupName,
        is_group: true,
        member_ids: groupMembers,
      });
      const newGroup = res.data;
      setChats((prev) => [newGroup, ...prev]);
      setSelectedChat(newGroup);
      setGroupModalOpen(false);
      setGroupName("");
      setGroupMembers([]);
      antdMessage.success("Group chat created");
    } catch (err) {
      console.error("Error creating group:", err);
      antdMessage.error("Failed to create group chat");
    }
  };

  const handleAddMembers = async () => {
    if (!selectedChat?.is_group || selectedMembersToAdd.length === 0) return;
    setAddingMembers(true);
    try {
      for (const userId of selectedMembersToAdd) {
        await api.post(`/chats/${selectedChat.id}/add_member/`, {
          user_id: userId,
        });
      }
      // Optimistically update the UI before the refresh
      const newMembers = users.filter((u) =>
        selectedMembersToAdd.includes(u.id)
      );
      setSelectedChat((prev) => ({
        ...prev,
        members: [...prev.members, ...newMembers.map((u) => ({ user: u }))],
      }));
      // Refresh the chat details in the background
      const refreshChat = async () => {
        try {
          const res = await api.get(`/chats/${selectedChat.id}/`);
          setSelectedChat(res.data);
          setChats((prev) =>
            prev.map((chat) => (chat.id === selectedChat.id ? res.data : chat))
          );
        } catch (error) {
          console.error("Failed to refresh chat:", error);
        }
      };
      refreshChat();
      setAddMemberModalOpen(false);
      setSelectedMembersToAdd([]);
      antdMessage.success(
        `${selectedMembersToAdd.length} member${
          selectedMembersToAdd.length !== 1 ? "s" : ""
        } added successfully`
      );
    } catch (err) {
      console.error("Error adding members:", err);
      antdMessage.error(
        err.response?.data?.error ||
          `Failed to add ${
            selectedMembersToAdd.length > 1 ? "some members" : "member"
          }`
      );
      // Revert optimistic update if error occurs
      setSelectedChat((prev) => ({
        ...prev,
        members: prev.members.filter(
          (m) => !selectedMembersToAdd.includes(m.user.id)
        ),
      }));
    } finally {
      setAddingMembers(false);
    }
  };

  const handleOpenAddMembers = async () => {
    try {
      // Refresh chat data first to get latest members
      if (selectedChat) {
        const res = await api.get(`/chats/${selectedChat.id}/`);
        setSelectedChat(res.data);
      }
      setAddMemberModalOpen(true);
      setSelectedMembersToAdd([]);
    } catch {
      antdMessage.error("Failed to refresh chat data");
    }
  };

  const handleSendMessage = async (content, attachments = [], caption, replyToId = null) => {
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      antdMessage.error("Connection lost. Please refresh the page.");
      return;
    }
    try {
      let uploadedAttachments = [];
      if (attachments.length > 0) {
        const formData = new FormData();
        attachments.forEach((file) => {
          formData.append("files", file);
        });
        formData.append("chat", selectedChat.id);
        formData.append("content", caption || "");
        const response = await fetch(`${API_URL}/api/messages/`, {
          method: "POST",
          body: formData,
          credentials: "include",
        });
        if (!response.ok) throw new Error("Upload failed");
        uploadedAttachments = await response.json();
      }
      ws.send(
        JSON.stringify({
          type: "message",
          content,
          message_type: uploadedAttachments.length > 0 ? "file" : "text",
          attachments: uploadedAttachments,
          chat_id: selectedChat.id,
          reply_to: replyToId,
        })
      );
    } catch (error) {
      console.error("Error sending message:", error);
      antdMessage.error("Failed to send message with attachments");
    }
  };

  const handleTyping = (isTyping) => {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(
      JSON.stringify({
        type: "typing",
        is_typing: isTyping,
        chat_id: selectedChat.id,
      })
    );
  };

  // Remove a member from the chat
  const handleRemoveMember = async (userId) => {
    try {
      await api.post(`/chats/${selectedChat.id}/remove_member/`, { user_id: userId });
      antdMessage.success('User removed successfully');
      setSelectedChat(prev => ({
        ...prev,
        members: prev.members.filter(m => m.user.id !== userId)
      }));
    } catch (error) {
      console.error('Failed to remove member:', error);
      antdMessage.error(error.response?.data?.error || 'Failed to remove member');
    }
  };

  // Leave the chat
  const handleLeaveChat = async () => {
    try {
      await api.post(`/chats/${selectedChat.id}/leave/`);
      antdMessage.success('You have left the chat');
      setChats(prev => prev.filter(c => c.id !== selectedChat.id));
      setSelectedChat(null);
      setMessages([]);
    } catch (error) {
      console.error('Failed to leave chat:', error);
      antdMessage.error(error.response?.data?.error || 'Failed to leave chat');
    }
  };

  // Clear chat handler: soft or hard clear
  const handleClearChat = async (clearForBoth = false) => {
    try {
      await api.post(`/chats/${selectedChat.id}/clear_messages/`, { clear_for_both: clearForBoth });
      setMessages([]);
      
      // Send WebSocket notification for real-time updates
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
          type: "clear_messages",
          chat_id: selectedChat.id,
          cleared_by: user.id,
          cleared_for_both: clearForBoth
        }));
      }
      
      antdMessage.success(clearForBoth ? 'Chat cleared for both' : 'Chat cleared');
    } catch (err) {
      console.error('Failed to clear chat:', err);
      antdMessage.error('Failed to clear chat');
    }
  };

  // Remove chat from list handler
  const handleRemoveChat = async () => {
    try {
      await api.post(`/chats/${selectedChat.id}/remove_chat/`);
      setChats(prev => prev.filter(c => c.id !== selectedChat.id));
      setSelectedChat(null);
      setMessages([]);
      antdMessage.success('Chat removed from your list');
    } catch (err) {
      console.error('Failed to remove chat:', err);
      antdMessage.error('Failed to remove chat');
    }
  };

  // Edit group name handler
  const [renameModalVisible, setRenameModalVisible] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const handleOpenEditName = () => {
    setNewGroupName(selectedChat.name || '');
    setRenameModalVisible(true);
  };
  const handleConfirmEditName = async () => {
    try {
      const res = await api.post(`/chats/${selectedChat.id}/edit_name/`, { name: newGroupName });
      antdMessage.success('Group name updated');
      setChats(prev => prev.map(c => c.id === selectedChat.id ? { ...c, name: res.data.name } : c));
      setSelectedChat(res.data);
    } catch (err) {
      console.error('Failed to edit group name:', err);
      antdMessage.error(err.response?.data?.error || 'Failed to edit group name');
    }
    setRenameModalVisible(false);
  };

  // Delete group handler
  const handleDeleteGroup = async () => {
    if (!selectedChat) return;
    try {
      await api.post(`/chats/${selectedChat.id}/delete_group/`);
      antdMessage.success("Group deleted successfully");
      setSelectedChat(null);
      fetchChats();
    } catch (error) {
      console.error("Error deleting group:", error);
      
      // Handle specific error cases
      if (error.response?.status === 403) {
        antdMessage.error("You don't have permission to delete this group");
      } else if (error.response?.status === 400) {
        const errorMsg = error.response?.data?.error || "Invalid request";
        antdMessage.error(errorMsg);
      } else {
        antdMessage.error("Failed to delete group. Please try again.");
      }
    }
  };

  // Add promote and demote admin functions with enhanced error handling
  const [promotingMember, setPromotingMember] = useState(null);
  const [demotingMember, setDemotingMember] = useState(null);

  const handlePromoteAdmin = async (memberId) => {
    if (!selectedChat) return;
    
    setPromotingMember(memberId);
    try {
      const response = await api.post(`/chat-members/${memberId}/promote_admin/`);
      
      // Show success message with member name if available
      const member = selectedChat.members?.find(m => m.id === memberId);
      const memberName = member?.user?.first_name || member?.user?.username || "Member";
      antdMessage.success(`${memberName} promoted to admin successfully`);
      
      // Refresh the chat to get updated member data
      const updatedChat = await fetchChatById(selectedChat.id);
      if (updatedChat) {
        setSelectedChat(updatedChat);
      }
      
      // Also refresh the chat list to update any cached data
      fetchChats();
      
    } catch (error) {
      console.error("Error promoting member:", error);
      
      // Handle specific error cases
      if (error.response?.status === 403) {
        antdMessage.error("You don't have permission to promote members");
      } else if (error.response?.status === 400) {
        const errorMsg = error.response?.data?.error || "Invalid request";
        antdMessage.error(errorMsg);
      } else if (error.response?.status === 404) {
        antdMessage.error("Member not found");
      } else {
        antdMessage.error("Failed to promote member. Please try again.");
      }
    } finally {
      setPromotingMember(null);
    }
  };

  const handleDemoteAdmin = async (memberId) => {
    if (!selectedChat) return;
    
    setDemotingMember(memberId);
    try {
      const response = await api.post(`/chat-members/${memberId}/demote_admin/`);
      
      // Show success message with member name if available
      const member = selectedChat.members?.find(m => m.id === memberId);
      const memberName = member?.user?.first_name || member?.user?.username || "Admin";
      antdMessage.success(`${memberName} demoted to member successfully`);
      
      // Refresh the chat to get updated member data
      const updatedChat = await fetchChatById(selectedChat.id);
      if (updatedChat) {
        setSelectedChat(updatedChat);
      }
      
      // Also refresh the chat list to update any cached data
      fetchChats();
      
    } catch (error) {
      console.error("Error demoting admin:", error);
      
      // Handle specific error cases
      if (error.response?.status === 403) {
        antdMessage.error("You don't have permission to demote admins");
      } else if (error.response?.status === 400) {
        const errorMsg = error.response?.data?.error || "Invalid request";
        if (errorMsg.includes("last admin")) {
          antdMessage.error("Cannot demote the last admin. At least one admin or owner is required.");
        } else {
          antdMessage.error(errorMsg);
        }
      } else if (error.response?.status === 404) {
        antdMessage.error("Member not found");
      } else {
        antdMessage.error("Failed to demote admin. Please try again.");
      }
    } finally {
      setDemotingMember(null);
    }
  };

  const handleTransferOwnership = async (memberId) => {
    if (!selectedChat) return;
    
    try {
      const response = await api.post(`/chat-members/${memberId}/transfer_ownership/`);
      
      // Show success message with member name if available
      const member = selectedChat.members?.find(m => m.id === memberId);
      const memberName = member?.user?.first_name || member?.user?.username || "Member";
      antdMessage.success(`Ownership transferred to ${memberName} successfully`);
      
      // Refresh the chat to get updated member data
      const updatedChat = await fetchChatById(selectedChat.id);
      if (updatedChat) {
        setSelectedChat(updatedChat);
      }
      
      // Also refresh the chat list to update any cached data
      fetchChats();
      
    } catch (error) {
      console.error("Error transferring ownership:", error);
      
      // Handle specific error cases
      if (error.response?.status === 403) {
        antdMessage.error("You don't have permission to transfer ownership");
      } else if (error.response?.status === 400) {
        const errorMsg = error.response?.data?.error || "Invalid request";
        antdMessage.error(errorMsg);
      } else if (error.response?.status === 404) {
        antdMessage.error("Member not found");
      } else {
        antdMessage.error("Failed to transfer ownership. Please try again.");
      }
    }
  };

  // When a chat is opened, mark all unread messages as seen in a single WebSocket call
  useEffect(() => {
    if (!selectedChat || !ws || ws.readyState !== WebSocket.OPEN) return;
    const unreadMessageIds = messages
      .filter(
        (msg) =>
          msg.sender.id !== user.id &&
          !(msg.seen_by || []).some((seen) => String(seen.user.id) === String(user.id))
      )
      .map((msg) => msg.id);
    if (unreadMessageIds.length > 0) {
      ws.send(
        JSON.stringify({
          type: "mark_seen",
          message_ids: unreadMessageIds,
          chat_id: selectedChat.id,
        })
      );
      // Let the server handle the unread count update instead of manually setting it to 0
    }
  }, [selectedChat, ws, messages, user.id]);

  // --- [BACK-TO-BOTTOM BUTTON: Accurate show/hide logic] ---
  // (Handled in UserChat.jsx with professional scroll state management)
  // --- [AUTO-SCROLL ON NEW MESSAGE: Smart behavior] ---
  // (Handled in UserChat.jsx with professional scroll state management)

  return (
    <div className="min-h-screen">
      
        {/* Mobile and Medium Screens */}
        <div className="lg:hidden">
          {!selectedChat ? (
            <ChatList
              chats={chats}
              selectedChat={selectedChat}
              loadingChats={loadingChats}
              onSelectChat={setSelectedChat}
              currentUser={user}
              userStatus={userStatus}
              onStartChat={handleStartChat}
              onStartGroupChat={handleStartGroupChat}
              showStartButton
            />
          ) : (
            <div>
              <UserChat
                selectedChat={selectedChat}
                messages={messages}
                setMessages={setMessages}
                onSendMessage={handleSendMessage}
                onTyping={handleTyping}
                typingUsers={typingUsers}
                userStatus={userStatus}
                connectionStatus={connectionStatus}
                currentUser={user}
                onAddMembers={handleOpenAddMembers}
                onBack={() => {
                  setSelectedChat(null);
                  setMessages([]);
                }}
                onOpenDrawer={() => setMobileDrawerVisible(true)}
                showBackButton
                onRemoveMember={handleRemoveMember}
                onLeaveChat={handleLeaveChat}
                onClearChat={handleClearChat}
                onRemoveChat={handleRemoveChat}
                onEditName={handleOpenEditName}
                onDeleteGroup={handleDeleteGroup}
                  onPromoteAdmin={handlePromoteAdmin}
                  onDemoteAdmin={handleDemoteAdmin}
                  onTransferOwnership={handleTransferOwnership}
                  promotingMember={promotingMember}
                  demotingMember={demotingMember}
                loadingMessages={messagePagination.loading}
                loadingMoreMessages={messagePagination.loadingMore}
                onLoadMoreMessages={handleLoadMoreMessages}
                hasMoreMessages={!messagePagination.reachedEnd}
                scrollRef={scrollRef}
              />
              <Drawer
                placement="right"
                onClose={() => setMobileDrawerVisible(false)}
                open={mobileDrawerVisible}
                width={380}
                maskClosable={true}
                closable={false}
                style={{ backgroundColor: "#0000" }}
              >
                <RightSideChat
                  selectedChat={selectedChat}
                  currentUser={user}
                  messages={messages}
                />
              </Drawer>
            </div>
          )}
        </div>
        {/* Large Screens */}
        <div className="hidden lg:flex xl:hidden space-x-3">
          <div className="w-2/5">
            <ChatList
              chats={chats}
              selectedChat={selectedChat}
              loadingChats={loadingChats}
              onSelectChat={setSelectedChat}
              currentUser={user}
              userStatus={userStatus}
              onStartChat={handleStartChat}
              onStartGroupChat={handleStartGroupChat}
            />
          </div>
          <div className="w-3/5">
            {selectedChat ? (
              <div>
                <UserChat
                  selectedChat={selectedChat}
                  messages={messages}
                  setMessages={setMessages}
                  onSendMessage={handleSendMessage}
                  onTyping={handleTyping}
                  typingUsers={typingUsers}
                  userStatus={userStatus}
                  connectionStatus={connectionStatus}
                  currentUser={user}
                  onAddMembers={handleOpenAddMembers}
                  onOpenDrawer={() => setLargeDrawerVisible(true)}
                  onRemoveMember={handleRemoveMember}
                  onLeaveChat={handleLeaveChat}
                  onClearChat={handleClearChat}
                  onRemoveChat={handleRemoveChat}
                  onEditName={handleOpenEditName}
                  onDeleteGroup={handleDeleteGroup}
                  onPromoteAdmin={handlePromoteAdmin}
                  onDemoteAdmin={handleDemoteAdmin}
                  onTransferOwnership={handleTransferOwnership}
                  promotingMember={promotingMember}
                  demotingMember={demotingMember}
                  loadingMessages={messagePagination.loading}
                  loadingMoreMessages={messagePagination.loadingMore}
                  onLoadMoreMessages={handleLoadMoreMessages}
                  hasMoreMessages={!messagePagination.reachedEnd}
                  scrollRef={scrollRef}
                />
                <Drawer
                  placement="right"
                  onClose={() => setLargeDrawerVisible(false)}
                  open={largeDrawerVisible}
                  maskClosable={true}
                  closable={false}
                  width={400}
                  style={{ backgroundColor: "#0000" }}
                >
                  <RightSideChat
                    selectedChat={selectedChat}
                    currentUser={user}
                    messages={messages}
                  />
                </Drawer>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <MessageOutlined
                    className="text-4xl text-gray-400 mb-4"
                    style={{ color: isDarkMode ? "#e1e1e1" : "#666" }}
                  />
                  <h3
                    style={{
                      color: isDarkMode ? "#e1e1e1" : "#666",
                      marginBottom: 12,
                    }}
                  >
                    Select a chat to start messaging
                  </h3>
                  {chats.length === 0 && !loadingChats && (
                    <div className="flex gap-4 justify-center">
                      <Button
                        type="default"
                        icon={<UserAddOutlined />}
                        className="flex items-center"
                        onClick={handleStartChat}
                      >
                        New Chat
                      </Button>
                      <Button
                        type="default"
                        icon={<UsergroupAddOutlined />}
                        className="flex items-center"
                        onClick={handleStartGroupChat}
                      >
                        New Group
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
        {/* Extra Large Screens */}
        <div className="hidden xl:flex space-x-4">
          <div className="w-3/12">
            <ChatList
              chats={chats}
              selectedChat={selectedChat}
              loadingChats={loadingChats}
              onSelectChat={setSelectedChat}
              currentUser={user}
              userStatus={userStatus}
              onStartChat={handleStartChat}
              onStartGroupChat={handleStartGroupChat}
            />
          </div>
          <div className="w-9/12">
            {selectedChat ? (
              <div>
                <UserChat
                  selectedChat={selectedChat}
                  messages={messages}
                  setMessages={setMessages}
                  onSendMessage={handleSendMessage}
                  onTyping={handleTyping}
                  typingUsers={typingUsers}
                  userStatus={userStatus}
                  connectionStatus={connectionStatus}
                  currentUser={user}
                  onAddMembers={handleOpenAddMembers}
                  onOpenDrawer={() => setXLargeDrawerVisible(true)}
                  onRemoveMember={handleRemoveMember}
                  onLeaveChat={handleLeaveChat}
                  onClearChat={handleClearChat}
                  onRemoveChat={handleRemoveChat}
                  onEditName={handleOpenEditName}
                  onDeleteGroup={handleDeleteGroup}
                  onPromoteAdmin={handlePromoteAdmin}
                  onDemoteAdmin={handleDemoteAdmin}
                  onTransferOwnership={handleTransferOwnership}
                  promotingMember={promotingMember}
                  demotingMember={demotingMember}
                  loadingMessages={messagePagination.loading}
                  loadingMoreMessages={messagePagination.loadingMore}
                  onLoadMoreMessages={handleLoadMoreMessages}
                  hasMoreMessages={!messagePagination.reachedEnd}
                  scrollRef={scrollRef}
                />
                <Drawer
                  placement="right"
                  onClose={() => setXLargeDrawerVisible(false)}
                  open={xLargeDrawerVisible}
                  width={400}
                  maskClosable={true}
                  closable={false}
                  style={{ backgroundColor: "#0000" }}
                >
                  <RightSideChat
                    selectedChat={selectedChat}
                    currentUser={user}
                    messages={messages}
                  />
                </Drawer>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <MessageOutlined
                    className="text-4xl text-gray-400 mb-4"
                    style={{ color: isDarkMode ? "#e1e1e1" : "#666" }}
                  />
                  <h3
                    style={{
                      color: isDarkMode ? "#e1e1e1" : "#666",
                      marginBottom: 12,
                    }}
                  >
                    Select a chat to start messaging
                  </h3>
                  {chats.length === 0 && !loadingChats && (
                    <div className="flex gap-4 justify-center">
                      <Button
                        type="default"
                        icon={<UserAddOutlined />}
                        className="flex items-center"
                        onClick={handleStartChat}
                      >
                        New Chat
                      </Button>
                      <Button
                        type="default"
                        icon={<UsergroupAddOutlined />}
                        className="flex items-center"
                        onClick={handleStartGroupChat}
                      >
                        New Group
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      {/* </div> */}
      {/* Modal for starting a new chat */}
      <StartChatModal
        open={userModalOpen}
        users={availableUsersForChat}
        value={selectedUser}
        onChange={setSelectedUser}
        onOk={handleCreateChat}
        onCancel={() => {
          setUserModalOpen(false);
          setSelectedUser(null);
        }}
        loading={loadingUsers}
        isDarkMode={isDarkMode}
      />
      {/* Modal for creating a group chat */}
      <CreateGroupModal
        open={groupModalOpen}
        groupName={groupName}
        onGroupNameChange={e => setGroupName(e.target.value)}
        members={groupMembers}
        onMembersChange={setGroupMembers}
        users={availableUsersForGroup}
        onOk={handleCreateGroup}
        onCancel={() => {
          setGroupModalOpen(false);
          setGroupName("");
          setGroupMembers([]);
        }}
        loading={loadingUsers}
        isDarkMode={isDarkMode}
      />
      {/* Add Member Modal */}
      <AddMembersModal
        open={addMemberModalOpen}
        users={users}
        selectedMembers={selectedMembersToAdd}
        onChange={setSelectedMembersToAdd}
        onOk={handleAddMembers}
        onCancel={() => {
          setAddMemberModalOpen(false);
          setSelectedMembersToAdd([]);
        }}
        loading={loadingUsers}
        adding={addingMembers}
        groupName={selectedChat?.name}
        isDarkMode={isDarkMode}
      />
      {/* Rename Group Modal */}
      <RenameGroupModal
        open={renameModalVisible}
        value={newGroupName}
        onChange={e => setNewGroupName(e.target.value)}
        onOk={handleConfirmEditName}
        onCancel={() => setRenameModalVisible(false)}
        isDarkMode={isDarkMode}
      />
    </div>
  );
};

Chat.propTypes = {
  chats: PropTypes.array,
  groups: PropTypes.array,
  contacts: PropTypes.array,
  messages: PropTypes.array,
};

export default Chat;
