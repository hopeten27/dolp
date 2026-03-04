
import { useEffect, useRef, useState, useCallback } from "react";
import { notification } from "antd";
// import api from "../../api";

const HEARTBEAT_INTERVAL = 30000; // 30 seconds
const HEARTBEAT_TIMEOUT = 60000; // 60 seconds
const WS_BASE = import.meta.env.VITE_APP_WS_URL;

export default function useChatWebSocket({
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
}) {
  // Ref to always have latest selectedChat in WebSocket handler
  const selectedChatRef = useRef(selectedChat);
  useEffect(() => {
    selectedChatRef.current = selectedChat;
  }, [selectedChat]);

  // Global WebSocket for status updates and global chat events
  useEffect(() => {
    if (!user?.id) return;
    let socket;
    let heartbeatInterval;
    let heartbeatTimeout;
    // Use cookie-based authentication; backend will read token from cookie
    const socketUrl = `${WS_BASE.replace("http", "ws")}/ws/global/`;
    const connectWebSocket = () => {
      socket = new WebSocket(socketUrl);
      socket.onopen = () => {
        socket.send(
          JSON.stringify({
            type: "user.status",
            user_id: user.id,
            is_online: true,
          })
        );
        heartbeatInterval = setInterval(() => {
          try {
            socket.send(JSON.stringify({ type: "ping" }));
            heartbeatTimeout = setTimeout(() => {
              setConnectionStatus("disconnected");
              setUserStatus((prev) => ({ ...prev, [user.id]: false }));
              try { socket.close(); } catch {/* ignore error */}
            }, HEARTBEAT_TIMEOUT);
          } catch {''}
        }, HEARTBEAT_INTERVAL);
      };
      socket.onmessage = async (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === "pong") {
            if (heartbeatTimeout) clearTimeout(heartbeatTimeout);
          }
          if (data.type === "user.status") {
            setUserStatus((prev) => ({
              ...prev,
              [data.user_id]: data.is_online,
            }));
            setChats((prevChats) =>
              prevChats.map((chat) => ({
                ...chat,
                members: chat.members.map((member) => ({
                  ...member,
                  user: {
                    ...member.user,
                    is_online:
                      member.user.id === data.user_id
                        ? data.is_online
                        : member.user.is_online,
                  },
                })),
              }))
            );
          } else if (data.type === "chat_update") {
            setChats((prevChats) => {
              const idx = prevChats.findIndex((c) => String(c.id) === String(data.chat.id));
              if (idx !== -1) {
                const updated = [...prevChats];
                updated[idx] = data.chat;
                return updated;
              } else {
                return [data.chat, ...prevChats];
              }
            });
          } else if (data.type === "chat_created") {
            setChats((prev) => {
              const exists = prev.some((c) => String(c.id) === String(data.chat.id));
              if (exists) return prev;
              showNotification(
                "chat_created",
                data.chat.id,
                notification.success,
                {
                  message: "New Chat",
                  description: data.chat.name || "You have a new chat",
                }
              );
              return [data.chat, ...prev];
            });
          } else if (data.type === "edit_name") {
            const updated = await fetchChatById(data.chat_id);
            if (updated) {
              setChats((prev) => {
                const exists = prev.some((c) => String(c.id) === String(updated.id));
                if (exists) {
                  return prev.map((chat) => (String(chat.id) === String(updated.id) ? updated : chat));
                } else {
                  return [updated, ...prev];
                }
              });
            }
            // Deduplicated notification for group rename (only in global handler)
            showNotification(
              "edit_name",
              data.chat_id,
              notification.info,
              {
                message: "Group Renamed",
                description: `Group name changed to "${data.new_name}"`,
              }
            );
          } else if (data.type === "delete_group") {
            setChats((prev) => prev.filter((c) => String(c.id) !== String(data.chat_id)));
            if (selectedChatRef.current && String(selectedChatRef.current.id) === String(data.chat_id)) {
              setSelectedChat(null);
              setMessages([]);
              // Deduplicated notification for group delete (only in global handler)
              showNotification(
                "delete_group",
                data.chat_id,
                notification.warning,
                {
                  message: "Group Deleted",
                  description: "This group has been deleted",
                }
              );
            }
          } else if (data.type === "member_added" || data.type === "member_removed" || data.type === "member_left") {
            const updated = await fetchChatById(data.chat_id);
            if (updated) {
              setChats((prev) => {
                const exists = prev.some((c) => c.id === updated.id);
                if (exists) {
                  return prev.map((chat) => (chat.id === updated.id ? updated : chat));
                } else {
                  return [updated, ...prev];
                }
              });
            }
            // Deduplicated notifications for member events (only in global handler)
            if (data.type === "member_added") {
              if (
                selectedChatRef.current &&
                String(selectedChatRef.current.id) === String(data.chat_id)
              ) {
                showNotification(
                  "member_added",
                  data.chat_id,
                  notification.info,
                  {
                    message: "Member Added",
                    description: `${data.username} was added to the group`,
                  },
                  data.user_id
                );
              }
              if (String(data.user_id) === String(user.id)) {
                showNotification(
                  "member_added_self",
                  data.chat_id,
                  notification.success,
                  {
                    message: "Added to Group",
                    description: "You were added to a new group!",
                  },
                  data.user_id
                );
              }
            } else if (data.type === "member_removed") {
              // Handle member removal - this can be triggered for both the removed user and remaining members
              if (data.is_self_removed) {
                // This notification is for the user who was removed
                setSelectedChat(null);
                setMessages([]);
                
                // Remove the chat from the chat list for the removed user
                setChats((prevChats) => {
                  return prevChats.filter((chat) => String(chat.id) !== String(data.chat_id));
                });
                
                showNotification(
                  "member_removed_self",
                  data.chat_id,
                  notification.warning,
                  {
                    message: "Removed from Group",
                    description: `You were removed from "${data.chat_name}" by ${data.removed_by_username}`,
                  },
                  data.user_id
                );
              } else {
                // This notification is for remaining members
                // Refresh the chat data to reflect the member removal
                const updated = await fetchChatById(data.chat_id);
                if (updated) {
                  setChats((prev) => {
                    const exists = prev.some((c) => c.id === updated.id);
                    if (exists) {
                      return prev.map((chat) => (chat.id === updated.id ? updated : chat));
                    } else {
                      return [updated, ...prev];
                    }
                  });
                  
                  // Update selected chat if it's the current one
                  if (selectedChatRef.current && String(selectedChatRef.current.id) === String(data.chat_id)) {
                    setSelectedChat(updated);
                  }
                }
                
                if (
                  selectedChatRef.current &&
                  String(selectedChatRef.current.id) === String(data.chat_id)
                ) {
                  showNotification(
                    "member_removed",
                    data.chat_id,
                    notification.info,
                    {
                      message: "Member Removed",
                      description: `${data.removed_by_username} removed ${data.removed_username} from the group`,
                    },
                    data.user_id
                  );
                }
              }
            } else if (data.type === "member_left") {
              // Handle member leaving - this can be triggered for both the leaving user and remaining members
              if (data.is_self_left) {
                // This notification is for the user who left
                setSelectedChat(null);
                setMessages([]);
                
                // Remove the chat from the chat list for the leaving user
                setChats((prevChats) => {
                  return prevChats.filter((chat) => String(chat.id) !== String(data.chat_id));
                });
                
                showNotification(
                  "member_left_self",
                  data.chat_id,
                  notification.info,
                  {
                    message: "Left Group",
                    description: `You left "${data.chat_name}"`,
                  },
                  data.user_id
                );
              } else {
                // This notification is for remaining members
                // Refresh the chat data to reflect the member leaving
                const updated = await fetchChatById(data.chat_id);
                if (updated) {
                  setChats((prev) => {
                    const exists = prev.some((c) => c.id === updated.id);
                    if (exists) {
                      return prev.map((chat) => (chat.id === updated.id ? updated : chat));
                    } else {
                      return [updated, ...prev];
                    }
                  });
                  
                  // Update selected chat if it's the current one
                  if (selectedChatRef.current && String(selectedChatRef.current.id) === String(data.chat_id)) {
                    setSelectedChat(updated);
                  }
                }
                
                if (
                  selectedChatRef.current &&
                  String(selectedChatRef.current.id) === String(data.chat_id)
                ) {
                  showNotification(
                    "member_left",
                    data.chat_id,
                    notification.info,
                    {
                      message: "Member Left",
                      description: `${data.username} left the group`,
                    },
                    data.user_id
                  );
                }
              }
            }
          } else if (data.type === "promote_admin") {
            // Handle admin promotion
            const updated = await fetchChatById(data.chat_id);
            if (updated) {
              setChats((prev) => {
                const exists = prev.some((c) => c.id === updated.id);
                if (exists) {
                  return prev.map((chat) => (chat.id === updated.id ? updated : chat));
                } else {
                  return [updated, ...prev];
                }
              });
              
              // Update selected chat if it's the current one
              if (selectedChatRef.current && String(selectedChatRef.current.id) === String(data.chat_id)) {
                setSelectedChat(updated);
              }
            }
            
            // Show notification for admin promotion
            if (String(data.user_id) === String(user.id)) {
              showNotification(
                "admin_promoted_self",
                data.chat_id,
                notification.success,
                {
                  message: "Admin Promoted",
                  description: "You have been promoted to admin!",
                }
              );
            } else {
              showNotification(
                "admin_promoted",
                data.chat_id,
                notification.info,
                {
                  message: "Admin Promoted",
                  description: "A member has been promoted to admin",
                }
              );
            }
          } else if (data.type === "demote_admin") {
            // Handle admin demotion
            const updated = await fetchChatById(data.chat_id);
            if (updated) {
              setChats((prev) => {
                const exists = prev.some((c) => c.id === updated.id);
                if (exists) {
                  return prev.map((chat) => (chat.id === updated.id ? updated : chat));
                } else {
                  return [updated, ...prev];
                }
              });
              
              // Update selected chat if it's the current one
              if (selectedChatRef.current && String(selectedChatRef.current.id) === String(data.chat_id)) {
                setSelectedChat(updated);
              }
            }
            
            // Show notification for admin demotion
            if (String(data.user_id) === String(user.id)) {
              showNotification(
                "admin_demoted_self",
                data.chat_id,
                notification.info,
                {
                  message: "Admin Demoted",
                  description: "You have been demoted from admin",
                }
              );
            } else {
              showNotification(
                "admin_demoted",
                data.chat_id,
                notification.info,
                {
                  message: "Admin Demoted",
                  description: "An admin has been demoted to member",
                }
              );
            }
          } else if (data.type === "transfer_ownership") {
            // Handle ownership transfer
            const updated = await fetchChatById(data.chat_id);
            if (updated) {
              setChats((prev) => {
                const exists = prev.some((c) => c.id === updated.id);
                if (exists) {
                  return prev.map((chat) => (chat.id === updated.id ? updated : chat));
                } else {
                  return [updated, ...prev];
                }
              });
              
              // Update selected chat if it's the current one
              if (selectedChatRef.current && String(selectedChatRef.current.id) === String(data.chat_id)) {
                setSelectedChat(updated);
              }
            }
            
            // Show notification for ownership transfer
            if (String(data.new_owner_id) === String(user.id)) {
              showNotification(
                "ownership_transferred_to_self",
                data.chat_id,
                notification.success,
                {
                  message: "Ownership Transferred",
                  description: "You are now the owner of this group!",
                }
              );
            } else if (String(data.old_owner_id) === String(user.id)) {
              showNotification(
                "ownership_transferred_from_self",
                data.chat_id,
                notification.info,
                {
                  message: "Ownership Transferred",
                  description: `You transferred ownership to ${data.new_owner?.user?.first_name || data.new_owner?.user?.username || "another member"}`,
                }
              );
            } else {
              showNotification(
                "ownership_transferred",
                data.chat_id,
                notification.info,
                {
                  message: "Ownership Transferred",
                  description: `${data.old_owner?.user?.first_name || data.old_owner?.user?.username || "Previous owner"} transferred ownership to ${data.new_owner?.user?.first_name || data.new_owner?.user?.username || "new owner"}`,
                }
              );
            }
          } else if (data.type === "chat_clear_messages") {
            // Handle clear messages event
            const chatId = data.chat_id;
            const clearedForBoth = data.cleared_for_both;
            const clearedBy = data.cleared_by;
            
            // Update chat list to reflect cleared messages
            setChats((prevChats) => {
              return prevChats.map((chat) => {
                if (String(chat.id) === String(chatId)) {
                  // If cleared for both, remove last_message
                  if (clearedForBoth) {
                    return {
                      ...chat,
                      last_message: null,
                      unread_count: 0
                    };
                  } else {
                    // If cleared for individual, only update if it's the current user
                    if (String(clearedBy) === String(user.id)) {
                      return {
                        ...chat,
                        last_message: null,
                        unread_count: 0
                      };
                    }
                  }
                }
                return chat;
              });
            });
            
            // If this is the currently selected chat, clear messages
            if (selectedChatRef.current && String(selectedChatRef.current.id) === String(chatId)) {
              if (clearedForBoth || String(clearedBy) === String(user.id)) {
                setMessages([]);
              }
            }
            
            // Show notification for clear action
            if (clearedForBoth) {
              showNotification(
                "chat_clear_both",
                chatId,
                notification.info,
                {
                  message: "Chat Cleared",
                  description: "All messages have been cleared for everyone",
                }
              );
            } else if (String(clearedBy) === String(user.id)) {
              showNotification(
                "chat_clear_self",
                chatId,
                notification.info,
                {
                  message: "Chat Cleared",
                  description: "You cleared all messages in this chat",
                }
              );
            }
          } else if (data.type === "unread_count") {
            if (String(data.user_id) === String(user.id)) {
              setChats((prevChats) =>
                prevChats.map((chat) =>
                  String(chat.id) === String(data.chat_id)
                    ? { ...chat, unread_count: data.unread_count }
                    : chat
                )
              );
            }
          } else if (data.type === "message") {
            setChats((prevChats) =>
              prevChats.map((chat) =>
                String(chat.id) === String(data.message.chat)
                  ? { ...chat, last_message: data.message }
                  : chat
              )
            );
          } else if (data.type === "edit_message") {
            setChats((prevChats) =>
              prevChats.map((chat) => {
                if (
                  String(chat.id) === String(data.chat_id) &&
                  chat.last_message &&
                  String(chat.last_message.id) === String(data.message_id)
                ) {
                  return {
                    ...chat,
                    last_message: {
                      ...chat.last_message,
                      content: data.content,
                      is_edited: true,
                      edited_at: data.edited_at,
                    },
                  };
                }
                return chat;
              })
            );
          } else if (data.type === "delete_message") {
            setChats((prevChats) =>
              prevChats.map((chat) => {
                if (
                  chat.last_message &&
                  String(chat.last_message.id) === String(data.message_id)
                ) {
                  fetchChatById(chat.id).then((updated) => {
                    if (updated) {
                      setChats((prev) =>
                        prev.map((c) => (c.id === updated.id ? updated : c))
                      );
                    }
                  });
                  return {
                    ...chat,
                    last_message: null,
                  };
                }
                return chat;
              })
            );
          }
        } catch {/* ignore error */}
      };
    };
    connectWebSocket();
    return () => {
      if (socket?.readyState === WebSocket.OPEN) {
        socket.send(
          JSON.stringify({
            type: "user.status",
            user_id: user.id,
            is_online: false,
          })
        );
        socket.close();
      }
      if (heartbeatInterval) clearInterval(heartbeatInterval);
      if (heartbeatTimeout) clearTimeout(heartbeatTimeout);
    };
  }, [user?.id]);

  // Per-chat WebSocket connection
  const [ws, setWs] = useState(null);
  const handleWebSocketMessage = useCallback(
    async (data) => {
      if (data.type === "user.status") {
        if (data.user_id === user.id) {
          console.log("[PER-CHAT WS] user.status for current user:", data);
        }
        // Only update userStatus for users other than the current user
        if (data.user_id !== user.id) {
          setUserStatus((prev) => ({ ...prev, [data.user_id]: data.is_online }));
        }
      }
      if (data.type === "message") {
        setMessages((prev) => {
          const messageExists = prev.some((msg) => msg.id === data.message.id);
          if (!messageExists) {
            updateLastMessage(data.message.chat, data.message);
            return deduplicateMessages([...prev, data.message]);
          }
          return prev;
        });
      } else if (data.type === "reaction_update") {
        setMessages((prev) =>
          prev.map((msg) =>
            String(msg.id) === String(data.message_id)
              ? { ...msg, reactions: data.reactions }
              : msg
          )
        );
      } else if (data.type === "typing") {
        // Handle typing events
        if (setTypingUsers && data.user_id !== user.id) {
          setTypingUsers((prev) => ({
            ...prev,
            [data.user_id]: data.is_typing,
          }));
          
          // Clear typing status after a timeout if user stops typing
          if (data.is_typing) {
            setTimeout(() => {
              setTypingUsers((prev) => ({
                ...prev,
                [data.user_id]: false,
              }));
            }, 5000); // Clear after 5 seconds
          }
        }
      } else if (
        data.type === "member_added" ||
        data.type === "member_removed" ||
        data.type === "member_left"
      ) {
        const updated = await fetchChatById(data.chat_id);
        if (updated) {
          setChats((prev) => {
            const exists = prev.some((c) => c.id === updated.id);
            if (exists) {
              return prev.map((chat) => (chat.id === updated.id ? updated : chat));
            } else {
              return [updated, ...prev];
            }
          });
          updateLastMessage(updated.id, updated.last_message);
          setUnreadCount(updated.id, updated.unread_count);
          if (
            selectedChatRef.current &&
            String(selectedChatRef.current.id) === String(data.chat_id)
          ) {
            setSelectedChat(updated);
          }
        }
      } else if (data.type === "edit_name") {
        const updated = await fetchChatById(data.chat_id);
        if (
          selectedChatRef.current &&
          String(selectedChatRef.current.id) === String(data.chat_id)
        ) {
          setSelectedChat(updated);
        }
        if (updated) {
          setChats((prev) => {
            const exists = prev.some((c) => String(c.id) === String(updated.id));
            const newChats = exists
              ? prev.map((chat) => (String(chat.id) === String(updated.id) ? updated : chat))
              : [updated, ...prev];
            return newChats;
          });
        }
        return;
      } else if (data.type === "delete_group") {
        setChats((prev) => prev.filter((c) => String(c.id) !== String(data.chat_id)));
        if (selectedChatRef.current && String(selectedChatRef.current.id) === String(data.chat_id)) {
          setSelectedChat(null);
          setMessages([]);
        }
        return;
      } else if (data.type === "edit_message") {
        setMessages((prev) => {
          const updatedMsgs = prev.map((msg) =>
            String(msg.id) === String(data.message_id)
              ? { ...msg, content: data.content, is_edited: true, edited_at: data.edited_at }
              : msg
          );
          return updatedMsgs;
        });
      } else if (data.type === "delete_message") {
        setMessages((prev) => {
          const filtered = prev.filter((msg) => String(msg.id) !== String(data.message_id));
          return filtered;
        });
      } else if (data.type === "mark_seen" || data.type === "seen") {
        setMessages((prev) =>
          prev.map((msg) =>
            String(msg.id) === String(data.message_id)
              ? {
                  ...msg,
                  seen_by: [
                    ...(msg.seen_by || []).filter(s => String(s.user.id) !== String(data.user_id)),
                    {
                      user: data.user || { id: data.user_id, username: "Unknown" },
                      seen_at: data.seen_at,
                    },
                  ],
                }
              : msg
          )
        );
      } else if (data.type === "unread_count") {
        // Update the unread count for the current chat
        // Only update if this unread count is for the current user
        if (String(data.user_id) === String(user.id)) {
          setUnreadCount(selectedChatRef.current.id, data.unread_count);
          // Also update the global chat list
          setChats((prevChats) =>
            prevChats.map((chat) =>
              String(chat.id) === String(data.chat_id)
                ? { ...chat, unread_count: data.unread_count }
                : chat
            )
          );
        }
      } else if (data.type === "promote_admin" || data.type === "demote_admin" || data.type === "transfer_ownership") {
        // Handle admin management events in chat-specific WebSocket (without notifications)
        // Notifications are handled in the global WebSocket to avoid duplicates
        const updated = await fetchChatById(data.chat_id);
        if (updated) {
          setChats((prev) => {
            const exists = prev.some((c) => c.id === updated.id);
            if (exists) {
              return prev.map((chat) => (chat.id === updated.id ? updated : chat));
            } else {
              return [updated, ...prev];
            }
          });
          
          // Update selected chat if it's the current one
          if (selectedChatRef.current && String(selectedChatRef.current.id) === String(data.chat_id)) {
            setSelectedChat(updated);
          }
        }
      } else if (data.type === "chat_clear_messages") {
        // Handle clear messages event in chat-specific WebSocket
        const chatId = data.chat_id;
        const clearedForBoth = data.cleared_for_both;
        const clearedBy = data.cleared_by;
        
        // Clear messages for the current chat if it matches
        if (selectedChatRef.current && String(selectedChatRef.current.id) === String(chatId)) {
          if (clearedForBoth || String(clearedBy) === String(user.id)) {
            setMessages([]);
          }
        }
        
        // Update chat list to reflect cleared messages
        setChats((prevChats) => {
          return prevChats.map((chat) => {
            if (String(chat.id) === String(chatId)) {
              // If cleared for both, remove last_message
              if (clearedForBoth) {
                return {
                  ...chat,
                  last_message: null,
                  unread_count: 0
                };
              } else {
                // If cleared for individual, only update if it's the current user
                if (String(clearedBy) === String(user.id)) {
                  return {
                    ...chat,
                    last_message: null,
                    unread_count: 0
                  };
                }
              }
            }
            return chat;
          });
        });
      } else if (data.type === "error") {
        console.error("WebSocket error:", data.message);
      }
    },
    [setUserStatus, setMessages, updateLastMessage, deduplicateMessages, setChats, setSelectedChat, setUnreadCount, fetchChatById, showNotification, user.id, setTypingUsers]
  );

  useEffect(() => {
    if (!user?.id || !selectedChat?.id) return;
    let socket;
    let heartbeatInterval;
    let heartbeatTimeout;
    // Use cookie-based authentication; backend will read token from cookie
    const socketUrl = `${WS_BASE.replace("http", "ws")}/ws/chats/${selectedChat.id}/`;
    setConnectionStatus("connecting");
    socket = new WebSocket(socketUrl);
    socket.onopen = () => {
      setConnectionStatus("connected");
      setWs(socket);
      heartbeatInterval = setInterval(() => {
        try {
          socket.send(JSON.stringify({ type: "ping" }));
          heartbeatTimeout = setTimeout(() => {
            setConnectionStatus("disconnected");
            // Do NOT setUserStatus for the current user here; only the global socket manages online status
            try { socket.close(); } catch {/* ignore error */}
          }, HEARTBEAT_TIMEOUT);
        } catch {}
      }, HEARTBEAT_INTERVAL);
    };
    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "pong") {
          if (heartbeatTimeout) clearTimeout(heartbeatTimeout);
        }
        handleWebSocketMessage(data);
      } catch {/* ignore error */}
    };
    socket.onclose = () => {
      setConnectionStatus("disconnected");
      setWs(null);
      // Do NOT setUserStatus for the current user here; only the global socket manages online status
      if (heartbeatInterval) clearInterval(heartbeatInterval);
      if (heartbeatTimeout) clearTimeout(heartbeatTimeout);
    };
    socket.onerror = () => {
      setConnectionStatus("error");
      // Do NOT setUserStatus for the current user here; only the global socket manages online status
      if (heartbeatInterval) clearInterval(heartbeatInterval);
      if (heartbeatTimeout) clearTimeout(heartbeatTimeout);
    };
    return () => {
      if (socket?.readyState === WebSocket.OPEN) {
        socket.close();
      }
      if (heartbeatInterval) clearInterval(heartbeatInterval);
      if (heartbeatTimeout) clearTimeout(heartbeatTimeout);
    };
  }, [user?.id, selectedChat?.id]);

  return { ws };
}
