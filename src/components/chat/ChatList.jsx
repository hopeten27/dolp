import { useState } from "react";
import {
  Tabs,
  Input,
  Dropdown,
  Button,
  Menu,
  Badge,
  Avatar,
  Spin,
  Tag,
  ConfigProvider,
  Skeleton, // <-- Add Skeleton import
} from "antd";
import {
  UserOutlined,
  TeamOutlined,
  PlusOutlined,
  MessageOutlined,
  MoonOutlined,
  SunOutlined,
  UserAddOutlined,
  UsergroupAddOutlined,
  StarOutlined
} from "@ant-design/icons";
import { useTheme } from "../../context/ThemeContext";

const { Search } = Input;

const ChatList = ({
  chats = [],
  selectedChat = {}, // Add default empty object
  onSelectChat,
  currentUser = {},
  onStartChat,
  onStartGroupChat,
  loadingChats,
  showStartButton,
  userStatus = {},
}) => {
  const [activeTab, setActiveTab] = useState("chat");
  const [searchQuery, setSearchQuery] = useState("");
  const { isDarkMode, setIsDarkMode } = useTheme();

  const getOtherMember = (chat) => {
    if (!chat?.members) return null;

    const member = chat.members.find(
      (member) => String(member?.user?.id) !== String(currentUser?.id)
    )?.user;

    if (!member) return null;

    return {
      ...member,
      is_online: userStatus[member.id] || false,
    };
  };

  // Process chats directly from props to ensure real-time updates
  const processedChats = chats.reduce((acc, chat) => {
    if (!chat?.id) return acc;

    const existing = acc.find((c) => c.id === chat.id);
    if (!existing) {
      const otherMember = !chat.is_group
        ? chat.members.find(
            (member) => String(member?.user?.id) !== String(currentUser?.id)
          )?.user || null
        : null;

      acc.push({
        ...chat,
        name: chat.name || "Unnamed Chat",
        is_group: chat.is_group || false,
        members: chat.members || [],
        last_message: chat.last_message || null,
        unread_count: chat.unread_count || 0,
        otherMember: otherMember
          ? {
              ...otherMember,
              is_online: userStatus[otherMember.id] || false,
            }
          : null,
      });
    }
    return acc;
  }, []);

  console.log("chatlist");

  // Sort chats by last_message.sent_at descending (most recent first)
  const sortedChats = [...processedChats].sort((a, b) => {
    const aTime = a.last_message?.sent_at ? new Date(a.last_message.sent_at).getTime() : 0;
    const bTime = b.last_message?.sent_at ? new Date(b.last_message.sent_at).getTime() : 0;
    return bTime - aTime;
  });

  const filteredChats = sortedChats.filter((chat) => {
    if (!searchQuery) return true;

    const query = searchQuery.toLowerCase();
    const chatName = chat.name?.toLowerCase() || "";

    // Search in chat name
    if (chatName.includes(query)) return true;

    // Search in member details (for direct chats)
    if (!chat.is_group) {
      return chat.members.some((member) => {
        if (member.user.id === currentUser.id) return false;

        const username = member.user.username?.toLowerCase() || "";
        const firstName = member.user.first_name?.toLowerCase() || "";
        const lastName = member.user.last_name?.toLowerCase() || "";

        // Check username, first name, last name, or full name
        return (
          username.includes(query) ||
          firstName.includes(query) ||
          lastName.includes(query) ||
          `${firstName} ${lastName}`.trim().includes(query)
        );
      });
    }

    return false;
  });

  const directChats = filteredChats.filter((chat) => !chat.is_group);
  const groupChats = filteredChats.filter((chat) => chat.is_group);

  const handleChatSelect = (chat) => {
    if (typeof onSelectChat === "function") {
      onSelectChat(chat);
    }
  };

  // Toggle light/dark mode
  const handleThemeToggle = () => {
    setIsDarkMode(!isDarkMode);
  };
  const trimText = (text = "", length) => {
    return text.length > length ? `${text.substring(0, length)}...` : text;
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

  // Find the Saved Messages chat
  const savedMessagesChat = processedChats.find(chat => chat.is_saved_messages);
  const otherDirectChats = directChats.filter(chat => !chat.is_saved_messages);

  // Helper: Render skeleton chat item
  const renderChatSkeleton = () => (
    <li
      style={{
        backgroundColor: isDarkMode ? "#23272f" : "#f5f6fa",
        border: isDarkMode ? "1px solid #333" : "1px solid #e0e0e0",
        borderRadius: "12px",
        padding: "12px",
        marginBottom: 8,
        display: "flex",
        alignItems: "center",
        gap: 12,
      }}
    >
      <Skeleton.Avatar active size={48} shape="circle" style={{ marginRight: 12 }} />
      <div style={{ flex: 1 }}>
        <Skeleton.Input active size="small" style={{ width: "60%", marginBottom: 8 }} />
        <Skeleton.Input active size="small" style={{ width: "40%" }} />
      </div>
    </li>
  );

  return (
    <div
      className="w-full rounded-lg shadow-md p-4 flex flex-col"
      style={{
        backgroundColor: isDarkMode ? "#1f1f1f" : "#ffffff",
        border: isDarkMode ? "1px solid #333" : "1px solid #f0f0f0",
        color: isDarkMode ? "#e1e1e1" : "#333",
        height: "95vh",
        maxHeight: "800px", // Optional max height
      }}
    >
      {/* User Profile Section */}
      <div className="flex items-center justify-between pb-4">
        <div className="flex items-center">
          <Avatar
            size={50}
            src={
              currentUser?.photo &&
              `https://172.20.104.218:4444${currentUser.photo}`
            }
            className="w-12 h-12 rounded-full mr-3"
            icon={<UserOutlined />}
          />
          <div>
            <span
              style={{
                color: isDarkMode ? "#e1e1e1" : "#333",
                fontWeight: 500,
              }}
              className="ml-4"
            >
              {currentUser?.first_name && currentUser?.last_name
                ? `${currentUser.first_name} ${currentUser.last_name}`
                : currentUser?.username}
            </span>

            <div
              className={`flex items-center text-sm ${
                userStatus[currentUser.id]
                  ? "text-green-400 dark:text-green-400"
                  : "text-gray-400 dark:text-gray-500"
              }`}
            >
              <span className="relative flex h-2 w-2 mr-1.5">
                {userStatus[currentUser.id] ? (
                  <>
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                  </>
                ) : (
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-gray-500"></span>
                )}
              </span>
              {userStatus[currentUser.id] ? "online" : "offline"}
            </div>
          </div>
        </div>
        <div className="flex items-center">
          <Dropdown
            overlay={
              <Menu
                style={{
                  backgroundColor: isDarkMode ? "#1f1f1f" : "#ffffff",
                  border: isDarkMode ? "1px solid #333" : "1px solid #f0f0f0",
                }}
              >
                <Menu.Item
                  key="new-chat"
                  icon={<MessageOutlined />}
                  onClick={onStartChat}
                  style={{
                    color: isDarkMode ? "#e1e1e1" : "#333",
                    backgroundColor: isDarkMode ? "#1f1f1f" : "#ffffff",
                  }}
                >
                  New Chat
                </Menu.Item>
                <Menu.Item
                  key="new-group"
                  icon={<TeamOutlined />}
                  onClick={onStartGroupChat}
                  style={{
                    color: isDarkMode ? "#e1e1e1" : "#333",
                    backgroundColor: isDarkMode ? "#1f1f1f" : "#ffffff",
                  }}
                >
                  New Group
                </Menu.Item>
              </Menu>
            }
            trigger={["click"]}
            placement="topCenter"
          >
            <Button
              type="text"
              icon={
                <PlusOutlined
                  style={{ color: isDarkMode ? "#e1e1e1" : "#666" }}
                />
              }
              style={{
                backgroundColor: isDarkMode ? "#2a2a2a" : "transparent",
                marginRight: 8,
              }}
            />
          </Dropdown>
          <div className="header-icon" onClick={handleThemeToggle}>
            {isDarkMode ? (
              <SunOutlined style={{ fontSize: "20px", color: "#d0d0d0" }} />
            ) : (
              <MoonOutlined style={{ fontSize: "20px", color: "#1a237e" }} />
            )}
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="my-2">
        <ConfigProvider
          theme={{
            components: {
              Input: {
                colorTextPlaceholder: isDarkMode ? "#a0a0a0" : "#888888",
              },
            },
          }}
        >
          <Input
            allowClear
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search User..."
            style={{
              backgroundColor: isDarkMode ? "#2a2a2a" : "#ffffff",
              borderColor: isDarkMode ? "#333" : "#d9d9d9",
              color: isDarkMode ? "#e1e1e1" : "#333",
            }}
          />
        </ConfigProvider>
      </div>

      {/* Tabs */}
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          {
            key: "chat",
            label: (
              <span
                style={{
                  color:
                    activeTab === "chat"
                      ? isDarkMode
                        ? "#fff"
                        : "#1890ff"
                      : isDarkMode
                      ? "rgba(255, 255, 255, 0.85)"
                      : "rgba(0, 0, 0, 0.85)",
                  fontWeight: 500,
                }}
              >
                <UserOutlined /> Chat
              </span>
            ),
          },
          {
            key: "groups",
            label: (
              <span
                style={{
                  color:
                    activeTab === "groups"
                      ? isDarkMode
                        ? "#fff"
                        : "#1890ff"
                      : isDarkMode
                      ? "rgba(255, 255, 255, 0.85)"
                      : "rgba(0, 0, 0, 0.85)",
                  fontWeight: 500,
                }}
              >
                <TeamOutlined /> Groups
              </span>
            ),
          },
        ]}
        style={{
          color: isDarkMode ? "#e1e1e1" : "#333",
          marginLeft: 5,
        }}
      />

      {/* Tab Content */}
      <div
        className="flex-1 overflow-y-auto"
        style={{
          height: "calc(100% - 180px)",
        }}
      >
        {activeTab === "chat" ? (
          <div>
            {/* Enhanced Saved Messages Section */}
            {savedMessagesChat && (
              <div className="mb-4 mr-3">
                <div
                  style={{
                    background: isDarkMode
                      ? "#23272f"
                      : "#f5f6fa",
                    border: isDarkMode
                      ? "1px solid #333"
                      : "1px solid #e0e0e0",
                    borderRadius: "12px",
                    padding: "12px",
                    cursor: "pointer",
                    transition: "background 0.2s, box-shadow 0.2s",
                    boxShadow: isDarkMode
                      ? "0 2px 8px rgba(0,0,0,0.10)"
                      : "0 2px 8px rgba(0,0,0,0.04)",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                  className={
                    selectedChat?.id === savedMessagesChat.id
                      ? "ring-2 ring-blue-400"
                      : ""
                  }
                  onClick={() => handleChatSelect(savedMessagesChat)}
                  onMouseEnter={e => {
                    e.currentTarget.style.background = isDarkMode ? '#262b36' : '#f0f2f5';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background = isDarkMode ? '#23272f' : '#f5f6fa';
                  }}
                >
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 10,
                      background: isDarkMode ? '#fadb14' : '#ffe066',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 10,
                    }}
                  >
                    <StarOutlined style={{ fontSize: 22, color: '#222' }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 16, color: isDarkMode ? '#fff' : '#222' }}>
                      Saved Messages
                    </div>
                    <div style={{ color: isDarkMode ? '#aaa' : '#888', fontSize: 13, marginTop: 2 }}>
                      Your private space for notes and files
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {/* Regular direct chats */}
            <div>
              <h5
                style={{
                  color: isDarkMode ? "#e1e1e1" : "#333",
                  fontWeight: 600,
                  fontSize: "13px",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  marginBottom: "12px",
                  marginLeft: "4px",
                  opacity: 0.8,
                }}
              >
                Recent Chats {otherDirectChats?.length > 0 && (
                  <Tag
                    style={{
                      marginLeft: 8,
                      backgroundColor: isDarkMode ? "#3a3a3a" : "#f0f0f0",
                      border: "none",
                      borderRadius: "8px",
                      fontSize: "11px",
                      fontWeight: 600,
                    }}
                  >
                    {otherDirectChats.length}
                  </Tag>
                )}
              </h5>
              {loadingChats ? (
                <ul className="list-none space-y-2 mr-3">
                  {[...Array(4)].map((_, idx) => (
                    <div key={idx}>{renderChatSkeleton()}</div>
                  ))}
                </ul>
              ) : (
                <>
                  {otherDirectChats.length > 0 ? (
                    <ul className="list-none space-y-2 mr-3">
                      {otherDirectChats.map((chat) => {
                        const otherMember =
                          chat.otherMember || getOtherMember(chat);
                        const isOnline = otherMember?.is_online || false;
                        const lastMessageTime = chat.last_message?.sent_at;
                        const isActive = selectedChat?.id === chat.id;

                        return (
                          <li
                            key={chat.id}
                            style={{
                              backgroundColor: isActive
                                ? isDarkMode
                                  ? "rgba(42, 42, 42, 0.7)"
                                  : "rgba(240, 240, 240, 0.7)"
                                : "transparent",
                              border: isDarkMode
                                ? "1px solid #333"
                                : "1px solid #e0e0e0",
                              borderRadius: "12px",
                              padding: "12px",
                              cursor: "pointer",
                              transition: "all 0.2s ease",
                              boxShadow: isDarkMode
                                ? "0 2px 8px rgba(0, 0, 0, 0.1)"
                                : "0 2px 8px rgba(0, 0, 0, 0.05)",
                            }}
                            className={`hover:bg-opacity-70 ${
                              isActive ? "ring-2 ring-blue-400" : ""
                            }`}
                            onClick={() => handleChatSelect(chat)}
                          >
                            <div className="flex items-center gap-3">
                              {/* Avatar with Online Status */}
                              <div className="relative">
                                <Badge
                                  dot
                                  color={isOnline ? "#4ade80" : "#9ca3af"}
                                  size="small"
                                  offset={[-4, 42]}
                                >
                                  <Avatar
                                    size={48}
                                    src={
                                      otherMember?.photo
                                        ? `https://172.20.104.218:4444${otherMember.photo}`
                                        : null
                                    }
                                    icon={<UserOutlined />}
                                  />
                                </Badge>
                              </div>

                              {/* Chat Info */}
                              <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-center">
                                  <span
                                    style={{
                                      color: isDarkMode ? "#f3f4f6" : "#111827",
                                      fontWeight: 600,
                                    }}
                                    className="truncate"
                                  >
                                    {otherMember?.first_name &&
                                    otherMember?.last_name
                                      ? `${otherMember.first_name} ${otherMember.last_name}`
                                      : otherMember?.username || "Unknown User"}
                                  </span>
                                  {lastMessageTime && (
                                    <span
                                      style={{
                                        color: isDarkMode ? "#9ca3af" : "#6b7280",
                                        fontSize: "12px",
                                        whiteSpace: "nowrap",
                                      }}
                                    >
                                      {formatLastMessageTime(lastMessageTime)}
                                    </span>
                                  )}
                                </div>

                                <div className="flex justify-between items-center mt-1">
                                  <p
                                    style={{
                                      color: isDarkMode ? "#9ca3af" : "#6b7280",
                                      fontSize: "14px",
                                    }}
                                    className="truncate"
                                  >
                                    {trimText(chat.last_message?.content, 16) ||
                                      "No messages yet"}
                                  </p>
                                  {chat.unread_count > 0 && (
                                    <span
                                      className="flex items-center justify-center h-5 w-5 rounded-full bg-blue-500 text-white text-xs font-medium"
                                      style={{ minWidth: "20px" }}
                                    >
                                      {chat.unread_count}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    !loadingChats && (
                      <div className="flex flex-col items-center justify-center h-full p-4">
                        <p style={{ color: isDarkMode ? "#e1e1e1" : "#666" }}>
                          No recent chats found.
                        </p>

                        {showStartButton && (
                          <div className="text-center w-full max-w-sm">
                            <Button
                              type="default"
                              icon={<UserAddOutlined />}
                              size="medium"
                              onClick={onStartChat}
                            >
                              Start New Chat
                            </Button>
                          </div>
                        )}
                      </div>
                    )
                  )}
                </>
              )}
            </div>
          </div>
        ) : (
          <div>
            <h5
              style={{
                color: isDarkMode ? "#e1e1e1" : "#333",
                fontWeight: 600,
                fontSize: "13px",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
                marginBottom: "12px",
                marginLeft: "4px",
                opacity: 0.8,
              }}
            >
              Groups{" "}
              {groupChats?.length > 0 && (
                <Tag
                  style={{
                    marginLeft: 8,
                    backgroundColor: isDarkMode ? "#3a3a3a" : "#f0f0f0",
                    border: "none",
                    borderRadius: "8px",
                    fontSize: "11px",
                    fontWeight: 600,
                  }}
                >
                  {groupChats.length}
                </Tag>
              )}
            </h5>
            {loadingChats ? (
              <ul className="list-none space-y-2 mr-3">
                {[...Array(4)].map((_, idx) => (
                  <div key={idx}>{renderChatSkeleton()}</div>
                ))}
              </ul>
            ) : (
              <>
                {groupChats.length > 0 ? (
                  <ul className="list-none space-y-2 mr-3">
                    {groupChats.map((chat) => (
                      <li
                        key={chat.id}
                        style={{
                          backgroundColor:
                            selectedChat?.id === chat.id
                              ? isDarkMode
                                ? "rgba(42, 42, 42, 0.8)"
                                : "rgba(240, 240, 240, 0.8)"
                              : "transparent",
                          border: isDarkMode
                            ? "1px solid rgba(51, 51, 51, 0.3)"
                            : "1px solid rgba(0, 0, 0, 0.05)",
                          borderRadius: "12px",
                          padding: "12px 16px",
                          cursor: "pointer",
                          transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                          boxShadow: isDarkMode
                            ? "0 2px 6px rgba(0, 0, 0, 0.1)"
                            : "0 2px 8px rgba(0, 0, 0, 0.05)",
                          overflow: "hidden",
                        }}
                        className={`hover:scale-[1.01] hover:shadow-md ${
                          selectedChat?.id === chat.id
                            ? "transform scale-[1.01]"
                            : ""
                        }`}
                        onClick={() => handleChatSelect(chat)}
                      >
                        <div className="flex items-center gap-4">
                          <Avatar
                            size={44}
                            icon={<TeamOutlined />}
                            style={{
                              backgroundColor: isDarkMode ? "#3a3a3a" : "#e6e6e6",
                              color: isDarkMode ? "#d0d0d0" : "#5a5a5a",
                              flexShrink: 0,
                            }}
                          />
                          <div className="flex-1 min-w-0 overflow-hidden">
                            <div className="flex justify-between items-center gap-2">
                              <h4
                                style={{
                                  color: isDarkMode ? "#f0f0f0" : "#222",
                                  fontWeight: 600,
                                  fontSize: "15px",
                                  letterSpacing: "0.2px",
                                }}
                                className="truncate"
                              >
                                {chat.name}
                              </h4>
                              {chat.last_message && (
                                <span
                                  style={{
                                    color: isDarkMode ? "#b0b0b0" : "#777",
                                    fontSize: "12px",
                                    fontWeight: 400,
                                    whiteSpace: "nowrap",
                                    flexShrink: 0,
                                  }}
                                >
                                  {new Date(
                                    chat.last_message.sent_at
                                  ).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                              )}
                            </div>
                            <div className="flex justify-between items-center mt-1 gap-2">
                              <p
                                style={{
                                  color: isDarkMode ? "#b0b0b0" : "#666",
                                  fontSize: "13px",
                                  fontWeight: 400,
                                }}
                                className="truncate"
                              >
                                {trimText(chat.last_message?.content, 16) ||
                                  "No messages yet"}
                              </p>
                              {chat.unread_count > 0 && (
                                <Badge
                                  style={{
                                    backgroundColor: "#0088cc",
                                    boxShadow: `0 0 0 2px ${
                                      isDarkMode ? "#1e1e1e" : "#fff"
                                    }`,
                                    fontWeight: 500,
                                  }}
                                  count={chat.unread_count}
                                />
                              )}
                            </div>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  !loadingChats && (
                    <div className="flex flex-col items-center justify-center h-full p-4">
                      <p style={{ color: isDarkMode ? "#e1e1e1" : "#666" }}>
                        No Groups found.
                      </p>

                      {showStartButton && (
                        <div className="text-center w-full max-w-sm">
                          <Button
                            type="default"
                            icon={<UsergroupAddOutlined />}
                            size="medium"
                            onClick={onStartGroupChat}
                          >
                            Create New Group
                          </Button>
                        </div>
                      )}
                    </div>
                  )
                )}
              </>
            )}
          </div>
        )}
      </div>
      
      {/* Enhanced CSS for saved messages */}
      <style>{`
        @keyframes saved-messages-glow {
          0%, 100% {
            box-shadow: 0 4px 20px rgba(250, 219, 20, 0.3);
          }
          50% {
            box-shadow: 0 6px 25px rgba(250, 219, 20, 0.4);
          }
        }
        
        .saved-messages-card {
          animation: saved-messages-glow 3s ease-in-out infinite;
        }
        
        .saved-messages-card:hover {
          animation: none;
        }
        
        @keyframes icon-pulse {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.05);
          }
        }
        
        .saved-messages-icon {
          animation: icon-pulse 2s ease-in-out infinite;
        }
        
        .saved-messages-card:hover .saved-messages-icon {
          animation: none;
        }
      `}</style>
    </div>
  );
};

export default ChatList;
