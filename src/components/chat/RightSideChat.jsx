import React, { useEffect, useState } from "react";
import { Tabs, Input, Tag, Card, Avatar, ConfigProvider } from "antd";
import { useTheme } from "../../context/ThemeContext";
import {
  FileOutlined,
  LinkOutlined,
  FilePdfOutlined,
  FileExcelOutlined,
  FileWordOutlined,
  FileImageOutlined,
  FileZipOutlined,
  FileTextOutlined,
  ClockCircleOutlined,
  UserOutlined,
  AudioOutlined,
  StarFilled,
  StarOutlined,
  MailOutlined,
  TeamOutlined,
  BookOutlined,
} from "@ant-design/icons";

const { Search } = Input;
const { Meta } = Card;

const RightSideChat = ({
  userChatOpen,
  currentRoomId,
  selectedChat,
  currentUser,
  messages = [],
}) => {
  const { isDarkMode } = useTheme();
  const [activeTab, setActiveTab] = useState("files");
  const [searchQuery, setSearchQuery] = useState("");
  const [files, setFiles] = useState([]);
  const [links, setLinks] = useState([]);

  // Extract files and links from messages

  useEffect(() => {
    if (!messages || messages.length === 0) {
      setFiles([]);
      setLinks([]);
      return;
    }

    const extractedFiles = [];
    const extractedLinks = [];

    messages.forEach((message) => {
      // Process file attachments
      if (message.attachments && message.attachments.length > 0) {
        message.attachments.forEach((attachment) => {
          extractedFiles.push({
            id: attachment.id,
            name: attachment.file_name || `file-${attachment.id}`,
            file_type: attachment.file_type,
            size: formatFileSize(attachment.file_size),
            sharedBy: message.sender?.username || "Unknown",
            time: formatMessageTime(message.sent_at),
            file_url: attachment.file_url,
            starred: false,
            messageId: message.id,
            description: message.content,
          });
        });
      }

      // Process links in message content
      if (
        message.content &&
        (!message.attachments || message.attachments.length === 0)
      ) {
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        const urls = message.content.match(urlRegex) || [];

        urls.forEach((url) => {
          extractedLinks.push({
            id: `link-${message.id}-${url.hashCode()}`,
            name: getDomainFromUrl(url) || url,
            url: url,
            sharedBy: message.sender?.username || "Unknown",
            time: formatMessageTime(message.sent_at),
            description: message.content,
            starred: false,
            messageId: message.id,
          });
        });
      }
    });

    setFiles(extractedFiles);
    setLinks(extractedLinks);
  }, [messages]);

  // Add to your utility functions
  String.prototype.hashCode = function () {
    let hash = 0;
    for (let i = 0; i < this.length; i++) {
      const char = this.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    return hash;
  };

  const getDomainFromUrl = (url) => {
    try {
      const domain = new URL(url).hostname.replace("www.", "");
      return domain;
    } catch {
      return url;
    }
  };

  // Helper function to format message time
  const formatMessageTime = (timestamp) => {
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
  // Toggle star status for files
  const toggleFileStar = (id) => {
    setFiles(
      files.map((file) =>
        file.id === id ? { ...file, starred: !file.starred } : file
      )
    );
  };

  // Toggle star status for links
  const toggleLinkStar = (id) => {
    setLinks(
      links.map((link) =>
        link.id === id ? { ...link, starred: !link.starred } : link
      )
    );
  };

  // Filter files and links based on search query
  const filteredFiles = files.filter(
    (file) =>
      file.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      file.sharedBy.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredLinks = links.filter(
    (link) =>
      link.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      link.sharedBy.toLowerCase().includes(searchQuery.toLowerCase()) ||
      link.url.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (link.description &&
        link.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div
      className="  rounded-xl shadow-lg p-4 flex flex-col"
      style={{
        height: "calc(100vh - 40px)",
        maxHeight: "800px", // Optional max height
        backgroundColor: isDarkMode ? "#1f1f1f" : "#ffffff",
        border: isDarkMode ? "1px solid #333" : "1px solid #f0f0f0",
      }}
    >
      {/*Profile Card */}
      {!selectedChat.is_saved_messages && (
        <div className="mb-1">
          <div className="flex flex-col items-center mt-0">
            <div style={{ textAlign: "center", marginTop: 0, marginBottom: 3 }}>
              <Avatar
                size={120}
                src={
                  selectedChat.is_group
                    ? selectedChat.photo
                      ? processUrl(selectedChat.photo)
                      : null
                    : (() => {
                        const photo = selectedChat.members.find(
                          (m) => m.user.id !== currentUser.id
                        )?.user.photo;
                        return photo ? processUrl(photo) : null;
                      })()
                }
                icon={
                  selectedChat.is_group ? (
                    !selectedChat.photo && selectedChat.name ? (
                      <span
                        style={{
                          fontWeight: 700,
                          fontSize: 44,
                          color: "#fff",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          width: "100%",
                          height: "100%",
                          letterSpacing: 2,
                        }}
                      >
                        {selectedChat.name
                          .replace(/\s/g, "") // First remove all spaces
                          .slice(0, 3) // Then take first two characters
                          .toUpperCase()}
                      </span>
                    ) : (
                      <TeamOutlined />
                    )
                  ) : (
                    <UserOutlined />
                  )
                }
                style={{
                  boxShadow: "0 2px 8px rgba(0, 0, 0, 0.15)",
                  backgroundColor:
                    selectedChat.is_group && !selectedChat.photo
                      ? "#7269ef"
                      : isDarkMode
                      ? "#2a2a2a"
                      : "#f5f5f5",
                  color:
                    selectedChat.is_group && !selectedChat.photo
                      ? "#fff"
                      : undefined,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 700,
                  fontSize: 44,
                  letterSpacing: 2,
                }}
              />
            </div>
            <Meta
              title={
                <span
                  style={{
                    color: isDarkMode ? "#e1e1e1" : "#333",
                    marginTop: 2,
                  }}
                >
                  {selectedChat.is_group
                    ? selectedChat.name
                    : (() => {
                        const otherUser = selectedChat.members.find(
                          (m) => m.user.id !== currentUser.id
                        )?.user;
                        return `${otherUser?.first_name || ""} ${
                          otherUser?.last_name || ""
                        }`.trim();
                      })()}
                </span>
              }
              description={
                <span style={{ color: isDarkMode ? "#a1a1a1" : "#666" }}>
                  {selectedChat.is_group ? (
                    <div className="flex items-center gap-3">
                      {/* Members count with icon */}
                      <div className="flex items-center text-sm text-gray-600 dark:text-gray-300">
                        <svg
                          className="w-4 h-4 mr-1"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                          />
                        </svg>
                        {selectedChat.members.length} members
                      </div>

                      {/* Online count with pulse animation */}

                      {selectedChat.members.some((m) => m.user.is_online) && (
                        <div className="flex items-center text-sm text-green-400 dark:text-green-400">
                          <span className="relative flex h-2 w-2 mr-1.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                          </span>
                          {
                            selectedChat.members.filter((m) => m.user.is_online)
                              .length
                          }{" "}
                          online
                        </div>
                      )}
                    </div>
                  ) : (
                    (() => {
                      const username = selectedChat.members.find(
                        (m) => m.user.id !== currentUser.id
                      )?.user.username;
                      return username ? `@${username}` : "";
                    })()
                  )}
                </span>
              }
              style={{ textAlign: "center", marginTop: 1 }}
            />

            <div className="flex space-x-2 my-1">
              {!selectedChat.is_group &&
                (() => {
                  const otherUser = selectedChat.members.find(
                    (m) => m.user.id !== currentUser.id
                  )?.user;

                  return otherUser?.role ? (
                    <Tag color="blue" className="text-xs">
                      {otherUser.role}
                    </Tag>
                  ) : null;
                })()}
            </div>
            {!selectedChat.is_group && (
              <div className="text-center items-center">
                <p
                  className="flex items-center text-sm"
                  style={{ color: isDarkMode ? "#a1a1a1" : "#666" }}
                >
                  <MailOutlined className="mr-2" />
                  {!selectedChat.is_group &&
                    selectedChat.members.find(
                      (m) => m.user.id !== currentUser.id
                    )?.user.email}
                </p>
                {/* <p
                  className="flex items-center text-sm"
                  style={{ color: isDarkMode ? "#a1a1a1" : "#666" }}
                >
                  <PhoneOutlined className="mr-2" />
                  +251-912345678
                </p> */}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="w-full">
        <ConfigProvider prefixCls="my-right-tabs">
          <Tabs
            activeKey={activeTab}
            onChange={setActiveTab}
            className="custom-tabs w-full items-center"
            items={[
              {
                key: "files",
                label: (
                  <span
                    style={{
                      color:
                        activeTab === "files"
                          ? isDarkMode
                            ? "#fff"
                            : "#1890ff"
                          : isDarkMode
                          ? "rgba(255, 255, 255, 0.85)"
                          : "rgba(0, 0, 0, 0.85)",
                      fontWeight: 500,
                    }}
                  >
                    <BookOutlined /> Files{" "}
                    <Tag color="blue">{files.length}</Tag>
                  </span>
                ),
              },
              {
                key: "links",
                label: (
                  <span
                    style={{
                      color:
                        activeTab === "links"
                          ? isDarkMode
                            ? "#fff"
                            : "#1890ff"
                          : isDarkMode
                          ? "rgba(255, 255, 255, 0.85)"
                          : "rgba(0, 0, 0, 0.85)",
                      fontWeight: 500,
                    }}
                  >
                    <LinkOutlined /> Links{" "}
                    <Tag color="blue">{links.length}</Tag>
                  </span>
                ),
              },
            ]}
            style={{
              color: isDarkMode ? "#e1e1e1" : "#333",
              marginLeft: 5,
            }}
          />
        </ConfigProvider>
      </div>

      {/* Tab Content */}
      <div
        className="flex-1 overflow-y-auto custom-scrollbar mt-2 w-full"
        style={{ color: isDarkMode ? "#e1e1e1" : "#333" }}
      >
        {/* Search Bar */}
        <div className="mb-2 mx-3">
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
              value={searchQuery}
              allowClear
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search files or links..."
              style={{
                backgroundColor: isDarkMode ? "#2a2a2a" : "#ffffff",
                borderColor: isDarkMode ? "#333" : "#d9d9d9",
                color: isDarkMode ? "#e1e1e1" : "#333",
              }}
              className={isDarkMode ? "dark-search" : ""}
            />
          </ConfigProvider>
        </div>
        {activeTab === "files" ? (
          <FileTabContent
            files={filteredFiles}
            currentRoomId={currentRoomId}
            userChatOpen={userChatOpen}
            toggleStar={toggleFileStar}
            isDarkMode={isDarkMode}
          />
        ) : (
          <LinkTabContent
            links={filteredLinks}
            currentRoomId={currentRoomId}
            userChatOpen={userChatOpen}
            toggleStar={toggleLinkStar}
            isDarkMode={isDarkMode}
          />
        )}
      </div>
    </div>
  );
};

// Sub-component for Files tab content
const FileTabContent = ({
  files,
  currentRoomId,
  userChatOpen,
  toggleStar,
  isDarkMode,
}) => {
  return (
    <div className="w-full p-2">
      <div className="flex justify-between items-center mb-3 w-full">
        <h5
          className="text-sm font-medium"
          style={{ color: isDarkMode ? "#a1a1a1" : "#666" }}
        >
          RECENT FILES
        </h5>
        <span
          className="text-xs"
          style={{ color: isDarkMode ? "#a1a1a1" : "#666" }}
        >
          {files.length} items
        </span>
      </div>

      {files.length === 0 ? (
        <div
          className="text-center py-8 w-full"
          style={{ color: isDarkMode ? "#a1a1a1" : "#666" }}
        >
          <FileOutlined className="text-2xl mb-2" />
          <p>No files found</p>
        </div>
      ) : (
        <ul className="list-none space-y-2 w-full">
          {files.map((file) => (
            <FileListItem
              key={file.id}
              file={file}
              currentRoomId={currentRoomId}
              userChatOpen={userChatOpen}
              toggleStar={toggleStar}
              isDarkMode={isDarkMode}
            />
          ))}
        </ul>
      )}
    </div>
  );
};

// Sub-component for Links tab content
const LinkTabContent = ({ links, toggleStar, isDarkMode }) => {
  return (
    <div className="w-full p-2">
      <div className="flex justify-between items-center mb-3 w-full">
        <h5
          className="text-sm font-medium"
          style={{ color: isDarkMode ? "#a1a1a1" : "#666" }}
        >
          SHARED LINKS
        </h5>
        <span
          className="text-xs"
          style={{ color: isDarkMode ? "#a1a1a1" : "#666" }}
        >
          {links.length} items
        </span>
      </div>

      {links.length === 0 ? (
        <div
          className="text-center py-8 w-full"
          style={{ color: isDarkMode ? "#a1a1a1" : "#666" }}
        >
          <LinkOutlined className="text-2xl mb-2" />
          <p>No links found</p>
        </div>
      ) : (
        <ul className="list-none space-y-2 w-full">
          {links.map((link) => (
            <LinkListItem
              key={link.id}
              link={link}
              toggleStar={toggleStar}
              isDarkMode={isDarkMode}
            />
          ))}
        </ul>
      )}
    </div>
  );
};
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

const formatFileSize = (bytes) => {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
};

// Individual File List Item Component
const FileListItem = ({ file, isDarkMode, toggleStar }) => {
  const fileIconColor = getFileColor(file.file_type);
  // const isImage = file.file_type?.includes('image');
  const fileUrl = file.file_url.includes(":4444")
    ? file.file_url
    : file.file_url.replace(
        "https://172.20.104.218",
        "https://172.20.104.218:4444"
      );

  return (
    <div
      style={{
        maxWidth: "100%",
        borderRadius: "8px",
        overflow: "hidden",
        border: isDarkMode ? "1px solid #2d2d2d" : "1px solid #e5e5e5",
        boxShadow: "0 1px 0.5px rgba(0, 0, 0, 0.1)",
        backgroundColor: isDarkMode ? "#2d2d2d" : "#ffffff",
        marginBottom: "12px",
      }}
    >
      {/* File/Image Preview */}
      {/* {isImage ? ( */}
      {/* <div style={{ position: 'relative' }}>
          <img
            src={fileUrl}
            style={{ width: '100%', display: 'block' }}
            placeholder={
              <div style={{
                backgroundColor: isDarkMode ? '#2a2a2a' : '#f0f0f0',
                width: '100%',
                height: '200px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <FileImageOutlined style={{ fontSize: '32px', color: fileIconColor }} />
              </div>
            }
          />
        </div>
      ) : ( */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          padding: "12px",
          cursor: "pointer",
        }}
        onClick={() => window.open(fileUrl, "_blank")}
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
          {getFileIcon(file.file_type)}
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
            {file.name}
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
              {file.file_type?.split("/").shift() || "FILE"}
            </span>
            {file.size && <span>• {file.size}</span>}
          </div>
        </div>
      </div>
      {/* )} */}

      {/* Description/Caption */}
      {file.description && (
        <div
          style={{
            padding: "8px 12px",
            borderTop: isDarkMode ? "1px solid #333" : "1px solid #f0f0f0",
            color: isDarkMode ? "#e1e1e1" : "#111",
            fontSize: "14px",
            lineHeight: "20px",
            wordBreak: "break-word",
            whiteSpace: "pre-wrap",
          }}
        >
          {file.description}
        </div>
      )}

      {/* Footer with sender and time */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "6px 12px",
          borderTop: isDarkMode ? "1px solid #333" : "1px solid #f0f0f0",
          backgroundColor: isDarkMode ? "rgba(0,0,0,0.1)" : "rgba(0,0,0,0.02)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <span
            style={{
              fontSize: "12px",
              color: isDarkMode ? "#a1a1a1" : "#666",
              display: "flex",
              alignItems: "center",
            }}
          >
            <UserOutlined style={{ marginRight: "4px" }} />
            {file.sharedBy}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center" }}>
          <span
            style={{
              fontSize: "12px",
              color: isDarkMode ? "#a1a1a1" : "#666",
              marginRight: "8px",
            }}
          >
            {file.time}
          </span>
          <button
            onClick={(e) => {
              e.preventDefault();
              toggleStar(file.id);
            }}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: file.starred ? "#faad14" : isDarkMode ? "#666" : "#ccc",
              fontSize: "14px",
            }}
          >
            {file.starred ? <StarFilled /> : <StarOutlined />}
          </button>
        </div>
      </div>
    </div>
  );
};

// Individual Link List Item Component
const LinkListItem = ({ link, toggleStar, isDarkMode }) => {
  return (
    <li
      style={{
        backgroundColor: isDarkMode ? "#2a2a2a" : "transparent",
      }}
      className={`p-3 rounded-xl cursor-pointer transition-all duration-200 hover:border-blue-200 w-full`}
    >
      <a
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        className="w-full"
      >
        <div className="flex items-start w-full">
          <div className="mr-3 text-xl text-blue-500 flex-shrink-0">
            <LinkOutlined />
          </div>
          <div className="flex-1 min-w-0 w-full">
            <div className="flex justify-between items-start w-full">
              <h5
                className="text-sm font-medium truncate"
                style={{ color: isDarkMode ? "#e1e1e1" : "#1890ff" }}
              >
                {link.name}
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    toggleStar(link.id);
                  }}
                  className="ml-2 text-yellow-500 focus:outline-none"
                >
                  {link.starred ? <StarFilled /> : <StarOutlined />}
                </button>
              </h5>
            </div>
            <div
              className="text-xs truncate w-full"
              style={{ color: isDarkMode ? "#a1a1a1" : "#666" }}
            >
              {link.url}
            </div>

            <div
              className="flex items-center text-xs mt-2 w-full"
              style={{ color: isDarkMode ? "#a1a1a1" : "#666" }}
            >
              <span className="inline-flex items-center mr-3 truncate">
                <UserOutlined className="mr-1 flex-shrink-0" />
                <span className="truncate">{link.sharedBy}</span>
              </span>
              <span className="inline-flex items-center truncate">
                <ClockCircleOutlined className="mr-1 flex-shrink-0" />
                <span className="truncate">{link.time}</span>
              </span>
            </div>
          </div>
        </div>
      </a>
    </li>
  );
};

export default RightSideChat;
