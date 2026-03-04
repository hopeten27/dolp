import React, { useContext, useEffect, useMemo, useState } from "react";
import { Drawer, Tag, Modal, Button, Space, Divider, Skeleton } from "antd";
import {
  RocketOutlined,
  CloseOutlined,
  StarOutlined,
  FireOutlined,
  FireFilled,
  QuestionOutlined,
  BulbOutlined,
  ToolOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import { fetchChangelog, getMajorSeen, setMajorSeen, getTourStatus } from "../../services/guidanceApi";
import { useGuidance } from "../../context/GuidanceContext";
import { TOUR_VERSION } from "../../context/GuidanceContext";
import { AuthContext } from "../../context/AuthContext";
import { GlobalWebSocketContext } from "../chat/GlobalWebSocketContext";
import "../../styles/guidance.css";
import { formatDate } from "../../services/formatdate";
import { useTheme } from "../../context/ThemeContext";

const typeToColor = {
  feature: "green",
  improvement: "blue",
  fix: "red",
};

const typeToIcon = {
  feature: <StarOutlined />,
  improvement: <BulbOutlined />,
  fix: <ToolOutlined />,
};

const Changelog = () => {
  const {
    changelogOpen,
    setChangelogOpen,
    markChangelogSeen,
    pauseTour,
    tourOpen,
    startTour,
  } = useGuidance();
  const { user } = useContext(AuthContext);
  const wsCtx = useContext(GlobalWebSocketContext);
  const socket = wsCtx?.socket;
  const [changes, setChanges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState({});
  const [seenMajorIds, setSeenMajorIds] = useState([]);
  // Filter changes by user role
  const filteredChanges = useMemo(() => {
    if (!user?.role) return changes;
    return changes.filter(
      (change) =>
        !change.visible_to_roles ||
        change.visible_to_roles.length === 0 ||
        change.visible_to_roles.includes(user.role)
    );
  }, [changes, user]);
  const major = useMemo(
    () => filteredChanges.find((c) => c.importance === "major"),
    [filteredChanges]
  );
  const MAJOR_MAX_LENGTH = 350;
  const [majorExpanded, setMajorExpanded] = useState(false);
  const [majorOpen, setMajorOpen] = useState(false);

  // If a Major Update is about to open, pause the tour to avoid overlap.
  useEffect(() => {
    if (majorOpen && tourOpen) {
      // Don't persist status; just hide the tour for now
      pauseTour();
      try {
        localStorage.setItem('irpts:tour:pendingAfterMajor', '1');
        localStorage.setItem('irpts:tour:block', '1');
      } catch { /* ignore */ }
    }
    // If major is closed (majorOpen false), remove the block flag
    if (!majorOpen) {
      try { localStorage.removeItem('irpts:tour:block'); } catch { /* ignore */ }
    }
  }, [majorOpen, tourOpen, pauseTour]);

  // After the Major modal closes, conditionally start the tour if it's eligible and was pending
  const maybeStartTourAfterMajor = React.useCallback(async () => {
    let pending = null;
    try {
      pending = localStorage.getItem('irpts:tour:pendingAfterMajor');
    } catch { /* ignore */ }
    if (!pending) return;
    try {
      localStorage.removeItem('irpts:tour:pendingAfterMajor');
    } catch { /* ignore */ }
    try {
      const data = await getTourStatus(TOUR_VERSION);
      const status = data?.status ?? null;
      if (!status) startTour();
    } catch {
      // If server check fails, optimistically start
      startTour();
    }
  }, [startTour]);

  // Fetch changelog and seen ids, and set up websocket listener
  useEffect(() => {
    let mounted = true;
    const fetchInitial = async () => {
      setLoading(true);
      try {
        const [changelogData, majorSeenData] = await Promise.all([
          fetchChangelog({ page_size: 50 }),
          getMajorSeen(),
        ]);
        const items = Array.isArray(changelogData?.results)
          ? changelogData.results
          : Array.isArray(changelogData)
          ? changelogData
          : [];
        if (mounted) setChanges(items);
        if (mounted) setSeenMajorIds(Array.isArray(majorSeenData?.seen_ids) ? majorSeenData.seen_ids : []);
      } catch {
        // ignore
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchInitial();
    if (socket) {
      const handler = (evt) => {
        try {
          const data = JSON.parse(evt.data);
          if (data.type === 'changelog_update') {
            const { entry, action } = data;
            if (action === 'deleted') {
              if (entry?.id) setChanges(prev => prev.filter(c => c.id !== entry.id));
              return;
            }
            if (entry?.id) {
              setChanges(prev => {
                const without = prev.filter(c => c.id !== entry.id);
                return [entry, ...without];
              });
            }
          }
        } catch { /* ignore parse */ }
      };
      socket.addEventListener('message', handler);
      return () => {
        mounted = false;
        socket.removeEventListener('message', handler);
      };
    }
    return () => { mounted = false; };
  }, [socket]);

  // Show modal if there's a new major update not seen by user
  useEffect(() => {
    if (major && major.id && !seenMajorIds.includes(major.id)) {
      setMajorOpen(true);
    }
  }, [major, seenMajorIds]);

  const { isDarkMode } = useTheme();

  const drawerHeaderBg = isDarkMode ? "#1e1f24" : "#ffffff";
  const drawerBodyBg = isDarkMode ? "#141518" : "#ffffff";
  const drawerBorder = isDarkMode ? "#2a2d31" : "#f0f0f0";

  return (
    <>
      <Drawer
        title={
          <Space size={8}>
            <span style={{ color:isDarkMode ? "#E7F2EF" : "#0F0E0E",fontWeight: 600, fontSize: "18px" }}>
              What's New
            </span>
          </Space>
        }
        placement="right"
        width={560}
        onClose={() => setChangelogOpen(false)}
        open={changelogOpen}
        destroyOnClose
        closable={false}
        extra={
          <Button
            type="text"
            icon={<CloseOutlined />}
            onClick={() => setChangelogOpen(false)}
            style={{ borderRadius: "50%", width: 32, height: 32 }}
          />
        }
        styles={{
          body: { padding: 0, background: drawerBodyBg },
          header: { padding: "16px 20px", background: drawerHeaderBg, borderBottom: `1px solid ${drawerBorder}` },
        }}
        className="changelog-drawer"
      >
        <div className="guidance-body px-6 flex flex-col" style={{height: '100%'}} data-theme={isDarkMode ? 'dark':'light'}>
          <div
            className="w-full py-4 mb-4 mt-4 flex items-start rounded-xl p-4 changelog-major-hero"
            style={{
              background: isDarkMode
                ? "linear-gradient(90deg,#1e293b,#334155)"
                : "linear-gradient(to right,#eff6ff,#eef2ff)",
              border: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`
            }}
          >
            <div className="flex gap-x-3 items-start">
              <div className="w-10 h-10 flex-none rounded-lg text-white flex items-center justify-center" style={{
                background: isDarkMode ? 'linear-gradient(135deg,#2563eb,#1d4ed8)' : 'linear-gradient(135deg,#3b82f6,#6366f1)'
              }}>
                <FireFilled className="text-lg" />
              </div>
              <div>
                <h3 className="font-medium m-0" style={{color: isDarkMode ? '#f1f5f9' : '#1f2937'}}>
                  Thanks for staying up to date with our latest improvements.
                </h3>
                <h4 className="text-sm mt-1" style={{color: isDarkMode ? '#cbd5e1' : '#4b5563'}}>
                  Here's a quick look at recent changes to enhance your
                  experience.
                </h4>
              </div>
            </div>
          </div>
          <div className="flex-1 overflow-auto pr-1 custom-scrollbar">
            <div className="mb-6">
              <Divider className="text-xs text-gray-400 font-normal">
                RECENT UPDATES
              </Divider>
            </div>

            {loading ? (
              <div className="space-y-6">
                {[1, 2, 3].map((item) => (
                  <div key={item} className="flex gap-4">
                    <Skeleton.Avatar active size="default" shape="circle" />
                    <div className="flex-1">
                      <Skeleton paragraph={{ rows: 2 }} active />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredChanges.length === 0 ? (
              <div className="text-center py-16 px-4">
                <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-gradient-to-br from-gray-100 to-gray-50 flex items-center justify-center border border-gray-200">
                  <QuestionOutlined style={{ fontSize: 28, color: '#9ca3af' }} />
                </div>
                <h3 className="text-lg font-medium text-gray-500 mb-2">No updates yet</h3>
                <p className="text-sm text-gray-500 max-w-sm mx-auto">
                  We haven't published any release notes visible to your role yet. New features, improvements, and fixes will appear here as soon as they're available.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {filteredChanges.map((change) => {
                const MAX_LENGTH = 160;
                const isLong =
                  change.details && change.details.length > MAX_LENGTH;
                const showFull = expanded[change.id];
                const displayText =
                  isLong && !showFull
                    ? change.details.slice(0, MAX_LENGTH) + "..."
                    : change.details;

                return (
                  <div key={change.id} className="flex gap-4 group">
                    <div className="flex flex-col items-center">
                      <div
                        className={`flex-shrink-0 w-10 h-10 rounded-full border-2 border-white shadow-sm inline-flex items-center justify-center text-white relative z-10 ${
                          change.importance === "major"
                            ? "bg-gradient-to-r from-orange-400 to-red-500"
                            : "bg-gradient-to-r from-blue-400 to-indigo-500"
                        }`}
                      >
                        {typeToIcon[change.type] || (
                          <svg
                            fill="none"
                            stroke="currentColor"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            className="w-5 h-5"
                            viewBox="0 0 24 24"
                          >
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                          </svg>
                        )}
                      </div>
                      <div className="h-8 w-0.5 bg-gray-200 mt-2"></div>
                    </div>
                    <div
                      className="flex-1 rounded-lg p-4 group-hover:shadow-sm transition-all duration-200 border guidance-change-card"
                      style={{
                        background: isDarkMode ? '#1e1f24' : '#ffffff',
                        borderColor: isDarkMode ? '#2a2d31' : '#f1f5f9'
                      }}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-medium m-0" style={{color: isDarkMode ? '#e2e8f0' : '#111827'}}>
                          {change.title}
                        </h3>
                        <Tag
                          color={typeToColor[change.type] || "default"}
                          icon={typeToIcon[change.type]}
                          className="flex items-center m-0 text-xs font-medium rounded-full border-0"
                        >
                          {change.type}
                        </Tag>
                      </div>
                      <p className="mb-3 leading-relaxed" style={{color: isDarkMode ? '#cbd5e1' : '#4b5563'}}>
                        {displayText}
                        {isLong && (
                          <Button
                            type="text"
                            size="small"
                            className="text-blue-500 p-0 ml-1 h-auto font-medium"
                            onClick={() =>
                              setExpanded((prev) => ({
                                ...prev,
                                [change.id]: !prev[change.id],
                              }))
                            }
                          >
                            {showFull ? "Show less" : "Read more"}
                          </Button>
                        )}
                      </p>
                      <div className="flex justify-between items-center text-xs text-gray-400">
                        <span>{formatDate(change.created_at)}</span>
                        {change.importance === "major" && (
                          <span className="flex items-center text-orange-500 font-medium">
                            <FireFilled className="mr-1" />
                            Major Update
                          </span>
                        )}
                      </div>
                      
                    </div>
                  </div>
                );
                })}
              </div>
            )}
          </div>

          <div className="mt-auto pt-4">
            <Divider style={{ margin: "12px 0 8px" }} />
            <div className="text-center py-2">
              <p className="text-xs text-gray-500 m-0">
                <RocketOutlined className="mr-1" />
                Click the rocket icon in the header anytime to revisit this changelog.
              </p>
            </div>
          </div>
        </div>
      </Drawer>
      <Modal
        title={
          <div className="flex items-center gap-2">
            <FireOutlined style={{ color: '#f97316', fontSize: '20px' }} />
            <span className="text-lg font-semibold">
              Major Update: {major?.title}
            </span>
          </div>
        }
        open={majorOpen}
        onCancel={async () => {
          setMajorOpen(false);
          if (major?.id && !seenMajorIds.includes(major.id)) {
            await setMajorSeen({ major_id: major.id });
            setSeenMajorIds((prev) => [...prev, major.id]);
            if (typeof markChangelogSeen === 'function') markChangelogSeen();
          }
          await maybeStartTourAfterMajor();
        }}
        footer={
          <div className="flex justify-between items-center w-full">
            <div
              className="text-xs"
              style={{ color: isDarkMode ? '#94a3b8' : '#6b7280' }}
            >
              Version: {major?.version || "1.0.0"}
            </div>
            <Space>
              <Button onClick={async () => {
                setMajorOpen(false);
                if (major?.id && !seenMajorIds.includes(major.id)) {
                  await setMajorSeen({ major_id: major.id });
                  setSeenMajorIds((prev) => [...prev, major.id]);
                  if (typeof markChangelogSeen === 'function') markChangelogSeen();
                }
                await maybeStartTourAfterMajor();
              }}>Cancel</Button>
            </Space>
          </div>
        }
        width={680}
        styles={{
          body: { padding: "20px 24px", background: isDarkMode ? '#1e1f24' : '#ffffff' },
          header: {
            borderBottom: `1px solid ${isDarkMode ? '#2a2d31' : '#f0f0f0'}`,
            background: isDarkMode ? '#1e1f24' : '#ffffff',
            padding: "20px 24px",
            marginBottom: 0,
            color: isDarkMode ? '#f1f5f9' : undefined
          },
          footer: {
            borderTop: `1px solid ${isDarkMode ? '#2a2d31' : '#f0f0f0'}`,
            background: isDarkMode ? '#1e1f24' : '#ffffff',
            padding: "16px 24px",
            color: isDarkMode ? '#cbd5e1' : undefined
          },
        }}
        className="update-modal"
      >
        <div className="p-4 rounded-lg mb-6 border" style={{
          background: isDarkMode ? 'linear-gradient(90deg,#312e2b,#3f2f25)' : 'linear-gradient(to right,#fff7ed,#fffbeb)',
          borderColor: isDarkMode ? '#614e3d' : '#fed7aa'
        }}>
          <div className="flex items-start gap-3">
            <WarningOutlined style={{ color: '#f97316', fontSize: '20px' }} />
            <div>
              <p className="font-medium m-0 mb-1" style={{color: isDarkMode ? '#fdba74' : '#c2410c'}}>
                Important Update Notice
              </p>
              <p className="m-0 text-sm" style={{color: isDarkMode ? '#fcd9b6' : '#ea580c'}}>
                This is a significant update that may affect your workflow. We
                recommend reviewing the details carefully before proceeding.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between mb-5" style={{color: isDarkMode ? '#e2e8f0' : undefined}}>
          <Tag
            color={typeToColor[major?.type] || "default"}
            icon={typeToIcon[major?.type]}
            className="flex items-center w-fit rounded-full px-3 py-1 font-medium"
          >
            {major?.type}
          </Tag>
          <div className="text-sm text-gray-500">
            Released: {formatDate(major?.created_at)}
          </div>
        </div>

        <div className="prose max-w-none border-t border-b border-gray-100 py-5 my-2">
          <h4 className="font-medium mb-3" style={{color: isDarkMode ? '#f1f5f9' : '#111827'}}>Update Details</h4>
          {major?.details && major?.details.length > MAJOR_MAX_LENGTH ? (
            <>
              <p className="leading-relaxed" style={{color: isDarkMode ? '#cbd5e1' : '#1f2937'}}>
                {majorExpanded
                  ? major.details
                  : major.details.slice(0, MAJOR_MAX_LENGTH) + "..."}
                <Button
                  type="link"
                  size="small"
                  style={{ color: "#6366f1", padding: 0, marginLeft: 8, fontWeight: 500, height: "auto" }}
                  onClick={() => setMajorExpanded((prev) => !prev)}
                >
                  {majorExpanded ? "Show less" : "Show more"}
                </Button>
              </p>
            </>
          ) : (
            <p className="leading-relaxed" style={{color: isDarkMode ? '#cbd5e1' : '#1f2937'}}>{major?.details}</p>
          )}
        </div>

        {major?.actions && (
          <div className="mt-6 p-4 rounded-lg" style={{background: isDarkMode ? '#25272b' : '#f9fafb'}}>
            <h4 className="font-medium mb-2" style={{color: isDarkMode ? '#f1f5f9' : '#111827'}}>
              Recommended Actions
            </h4>
            <p className="text-sm m-0" style={{color: isDarkMode ? '#cbd5e1' : '#374151'}}>{major.actions}</p>
          </div>
        )}
      </Modal>
    </>
  );
};

export default Changelog;
