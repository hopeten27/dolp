import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import api from "../../api";

const WS_BASE = import.meta.env.VITE_APP_WS_URL;
const HEARTBEAT_INTERVAL = 30000;
const HEARTBEAT_TIMEOUT = 60000;

// Provide a default value for the context to prevent destructuring errors
export const GlobalWebSocketContext = createContext({
  userStatus: {},
  setUserStatus: () => {},
  connectionStatus: "disconnected",
  chats: [],
  setChats: () => {},
  totalUnreadCount: 0,
  socket: null,
});

export function useGlobalWebSocket() {
  return useContext(GlobalWebSocketContext);
}

export function GlobalWebSocketProvider({ user, children }) {
  const [userStatus, setUserStatus] = useState({});
  const [connectionStatus, setConnectionStatus] = useState("disconnected");
  const [chats, setChats] = useState([]);
  // Exposed websocket instance so other contexts (Guidance) can attach listeners
  const [socketInstance, setSocketInstance] = useState(null);

  // Ref to always have latest chats in WebSocket handler
  const chatsRef = useRef(chats);
  useEffect(() => { chatsRef.current = chats; }, [chats]);

  // Helper to deduplicate chats array
  const deduplicateChats = (chatsArray) => {
    const uniqueChats = [];
    const seenIds = new Set();
    
    // Iterate in reverse to keep the most recent version of each chat
    for (let i = chatsArray.length - 1; i >= 0; i--) {
      const chat = chatsArray[i];
      if (!seenIds.has(chat.id)) {
        seenIds.add(chat.id);
        uniqueChats.unshift(chat);
      }
    }
    
    return uniqueChats;
  };

  // Safe setter for chats that always deduplicates
  const safeSetChats = useCallback((updater) => {
    setChats((prev) => deduplicateChats(typeof updater === "function" ? updater(prev) : updater));
  }, []);

  // Global WebSocket for status updates and global chat events
  useEffect(() => {
    if (!user?.id) return;
    let socket;
    let heartbeatInterval;
    let heartbeatTimeout;
    const reconnectDelayMs = 5000;
    const isUnmountingRef = { current: false };
    let reconnectTimer = null;
    // Use cookie-based authentication; backend will read token from cookie
    const socketUrl = `${WS_BASE.replace("http", "ws")}/ws/global/`;

    const connectWebSocket = () => {
      if (isUnmountingRef.current) return;
      if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) return;
      socket = new WebSocket(socketUrl);
      setSocketInstance(socket);
      
      socket.onopen = () => {
        setConnectionStatus("connected");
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
              try { socket.close(); } catch { /* ignore error */ }
            }, HEARTBEAT_TIMEOUT);
          } catch (error) {
            console.error("Heartbeat error:", error);
          }
        }, HEARTBEAT_INTERVAL);
      };
      
      socket.onmessage = async (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.type === "pong") {
            if (heartbeatTimeout) clearTimeout(heartbeatTimeout);
            return;
          }
          
          if (data.type === "user.status") {
            setUserStatus((prev) => ({
              ...prev,
              [data.user_id]: data.is_online,
            }));
            safeSetChats((prevChats) => {
              const updatedChats = prevChats.map((chat) => ({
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
              }));
              return updatedChats;
            });
            return;
          }
          
          // Handle chat updates with deduplication
          safeSetChats((prevChats) => {
            let newChats = [...prevChats];
            let idx;
            switch (data.type) {
              case "chat_update":
                idx = newChats.findIndex((c) => String(c.id) === String(data.chat.id));
                if (idx !== -1) {
                  newChats[idx] = data.chat;
                } else {
                  newChats = [data.chat, ...newChats];
                }
                break;
              case "chat_created":
                if (!newChats.some((c) => String(c.id) === String(data.chat.id))) {
                  newChats = [data.chat, ...newChats];
                }
                break;
              case "edit_name":
                idx = newChats.findIndex((c) => String(c.id) === String(data.chat_id));
                if (idx !== -1) {
                  newChats[idx] = {
                    ...newChats[idx],
                    name: data.name,
                  };
                }
                break;
              case "delete_group":
                newChats = newChats.filter((c) => String(c.id) !== String(data.chat_id));
                break;
              case "message":
                idx = newChats.findIndex((c) => String(c.id) === String(data.message.chat));
                if (idx !== -1) {
                  newChats[idx] = {
                    ...newChats[idx],
                    last_message: data.message,
                  };
                }
                break;
              case "edit_message":
                newChats = newChats.map((chat) => {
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
                });
                break;
              case "delete_message":
                newChats = newChats.map((chat) => {
                  if (
                    chat.last_message &&
                    String(chat.last_message.id) === String(data.message_id)
                  ) {
                    return {
                      ...chat,
                      last_message: null,
                    };
                  }
                  return chat;
                });
                break;
              case "unread_count":
              case "global_unread_count":
                if (String(data.user_id) === String(user.id)) {
                  newChats = newChats.map((chat) =>
                    String(chat.id) === String(data.chat_id)
                      ? { ...chat, unread_count: data.unread_count }
                      : chat
                  );
                }
                break;
              default:
                break;
            }
            return newChats;
          });
          
        } catch (error) {
          console.error("WebSocket message error:", error);
        }
      };
      
      socket.onclose = (evt) => {
        setConnectionStatus("disconnected");
        if (heartbeatInterval) clearInterval(heartbeatInterval);
        if (heartbeatTimeout) clearTimeout(heartbeatTimeout);
        if (isUnmountingRef.current || evt?.code === 1000) return;
        reconnectTimer = setTimeout(() => {
          if (user?.id && !isUnmountingRef.current) connectWebSocket();
        }, reconnectDelayMs);
      };
      
      socket.onerror = (error) => {
        console.error("WebSocket error:", error);
        setConnectionStatus("error");
      };
    };
    
    connectWebSocket();
    
    return () => {
      isUnmountingRef.current = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (socket?.readyState === WebSocket.OPEN) {
        try {
          socket.send(JSON.stringify({
            type: "user.status",
            user_id: user.id,
            is_online: false,
          }));
        } catch { /* ignore */ }
        try { socket.close(1000, 'component unmount'); } catch { /* ignore */ }
      } else if (socket?.readyState === WebSocket.CONNECTING) {
        try { socket.close(1000, 'component unmount'); } catch { /* ignore */ }
      }
      if (heartbeatInterval) clearInterval(heartbeatInterval);
      if (heartbeatTimeout) clearTimeout(heartbeatTimeout);
      setSocketInstance(null);
    };
  }, [user?.id, safeSetChats]);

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
        safeSetChats(res.data);
      } catch (err) {
        console.error("Failed to fetch initial statuses:", err);
      }
    };
    
    fetchInitialStatuses();
  }, [user?.id, safeSetChats]);

  return (
    <GlobalWebSocketContext.Provider value={{
      userStatus,
      setUserStatus,
      connectionStatus,
      chats,
      setChats: safeSetChats, // expose deduped setter
      totalUnreadCount: chats
        .filter(chat => !chat.is_saved_messages)
        .reduce((sum, chat) => sum + (chat.unread_count || 0), 0),
      socket: socketInstance,
    }}>
      {children}
    </GlobalWebSocketContext.Provider>
  );
}