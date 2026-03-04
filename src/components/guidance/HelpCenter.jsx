import React, { useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  Drawer,
  Input,
  List,
  Tabs,
  Typography,
  Button,
  Empty,
  Space,
  Tag,
  Divider,
  Card,
  Avatar,
  Skeleton,
} from "antd";
import {
  SearchOutlined,
  PlayCircleOutlined,
  CloseOutlined,
  RocketOutlined,
  HistoryOutlined,
  FilterOutlined,
  QuestionCircleOutlined,
  VideoCameraOutlined,
  CompassOutlined,
} from "@ant-design/icons";
import {
  // fetchHelpArticles,
  fetchHelpByTag,
  fetchHelpTags,
} from "../../services/guidanceApi";
import {
  fetchHelpGuides,
  fetchHelpVideos,
} from "../../services/guidanceApiExtra";
import { useGuidance } from "../../context/GuidanceContext";
import { AuthContext } from "../../context/AuthContext";
import { GlobalWebSocketContext } from "../chat/GlobalWebSocketContext";
import "../../styles/guidance.css";
import { formatDate } from "../../services/formatdate";
import { useTheme } from "../../context/ThemeContext";

const { Title, Paragraph, Text } = Typography;

const HelpCenter = () => {
  const { helpOpen, setHelpOpen, startTour, openChangelog } = useGuidance();
  const { isAuthenticated, loading: authLoading, user } = useContext(AuthContext);
  const [q, setQ] = useState("");
  const [activeTags, setActiveTags] = useState(new Set());
  const [recents, setRecents] = useState([]);
  const searchRef = useRef(null);

  const RECENT_KEY = "irpts:help:recentSearches";
  const [allTags, setAllTags] = useState([]);

  // Show more/less state for videos
  const [expandedVideos, setExpandedVideos] = useState({});
  // Show more/less state for guides
  const [expandedGuides, setExpandedGuides] = useState({});

  const toggleVideoExpand = useCallback((id) => {
    setExpandedVideos((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const toggleGuideExpand = useCallback((id) => {
    setExpandedGuides((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  // Restore recent searches
  useEffect(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      if (raw) setRecents(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  // Filtered search results by query and tags
  const [guides, setGuides] = useState([]);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(false);
  const fetchIdRef = useRef(0);

  useEffect(() => {
    let mounted = true;
    const doFetch = async () => {
      // Avoid fetching until auth status resolved & user authenticated
      if (authLoading) return;
      if (!isAuthenticated) {
        setGuides([]);
        setVideos([]);
        return;
      }
      // Optionally only fetch when drawer open to reduce calls
      // If you prefer prefetching even when closed, remove the next block
      if (!helpOpen) return;
      const myFetchId = ++fetchIdRef.current;
      setLoading(true);
      try {
        if (activeTags.size > 0) {
          // By tag, fetch all, then split by kind
          const data = await fetchHelpByTag(
            Array.from(activeTags),
            q ? { search: q } : {}
          );
          const items = Array.isArray(data?.results)
            ? data.results
            : Array.isArray(data)
            ? data
            : [];
          if (mounted && fetchIdRef.current === myFetchId) {
            setGuides(items.filter((a) => a.kind === "text"));
            setVideos(items.filter((a) => a.kind === "video"));
          }
        } else {
          // Fetch guides and videos separately
          const [guidesData, videosData, tags] = await Promise.all([
            fetchHelpGuides(q ? { search: q } : {}),
            fetchHelpVideos(q ? { search: q } : {}),
            fetchHelpTags(),
          ]);
          const guidesItems = Array.isArray(guidesData?.results)
            ? guidesData.results
            : Array.isArray(guidesData)
            ? guidesData
            : [];
          const videosItems = Array.isArray(videosData?.results)
            ? videosData.results
            : Array.isArray(videosData)
            ? videosData
            : [];
          if (mounted && fetchIdRef.current === myFetchId) {
            setGuides(guidesItems);
            setVideos(videosItems);
            setAllTags(tags);
          }
        }
      } catch {
        if (mounted && fetchIdRef.current === myFetchId) {
          setGuides([]);
          setVideos([]);
        }
      } finally {
        if (mounted && fetchIdRef.current === myFetchId) {
          setLoading(false);
        }
      }
    };
    doFetch();
    return () => {
      mounted = false;
    };
  }, [q, activeTags, isAuthenticated, authLoading, helpOpen]);

  // Keyboard shortcuts: '/' focuses search, Esc closes drawer
  useEffect(() => {
    const onKey = (e) => {
      if (!helpOpen) return;
      const el = e.target;
      const tag = el?.tagName?.toLowerCase();
      const inField = tag === "input" || tag === "textarea";
      if (e.key === "/" && !inField) {
        e.preventDefault();
        searchRef.current?.focus?.();
      }
      if (e.key === "Escape") {
        setHelpOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [helpOpen, setHelpOpen]);

  const toggleTag = useCallback((tag) => {
    setActiveTags((prev) => {
      const next = new Set(prev);
      if (next.has(tag)) next.delete(tag);
      else next.add(tag);
      return next;
    });
  }, []);

  const clearFilters = useCallback(() => setActiveTags(new Set()), []);

  const saveRecent = useCallback((term) => {
    const t = (term || "").trim();
    if (!t) return;
    setRecents((prev) => {
      const arr = [t, ...prev.filter((v) => v !== t)].slice(0, 5);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(arr));
      } catch {
        /* no-op */
      }
      return arr;
    });
  }, []);

  const clearRecents = useCallback(() => {
    setRecents([]);
    try {
      localStorage.removeItem(RECENT_KEY);
    } catch {
      /* no-op */
    }
  }, []);

  const wsCtx = useContext(GlobalWebSocketContext);
  const socket = wsCtx?.socket;

  useEffect(() => {
    if (!socket || !socket.addEventListener) return;
    const handler = (evt) => {
      try {
        const data = JSON.parse(evt.data);
        if (data.type === 'help_article_update') {
          const { article, action } = data;
          const articleId = article?.id;
          // Role-based visibility: if article has visible_to_roles and user not permitted, remove/hide it
          if (article && Array.isArray(article.visible_to_roles) && article.visible_to_roles.length) {
            const role = user?.role;
            const allowed = role && article.visible_to_roles.includes(role);
            if (!allowed) {
              // Ensure it's removed if previously present
              if (articleId) {
                setGuides(prev => prev.filter(g => g.id !== articleId));
                setVideos(prev => prev.filter(v => v.id !== articleId));
              }
              return; // Do not process further
            }
          }
          if (action === 'deleted' && articleId) {
            // Remove from both lists (we may not have kind info in delete payload)
            setGuides(prev => prev.filter(g => g.id !== articleId));
            setVideos(prev => prev.filter(v => v.id !== articleId));
            return; // done
          }
          setGuides(prev => {
            if (!article) return prev;
            // Only handle text guides
            if (article.kind !== 'text') return prev;
            if (action === 'deleted') return prev.filter(g => g.id !== article.id);
            // upsert
            const without = prev.filter(g => g.id !== article.id);
            return [article, ...without].sort((a,b)=> new Date(b.created_at) - new Date(a.created_at));
          });
          setVideos(prev => {
            if (!article) return prev;
            if (article.kind !== 'video') return prev;
            if (action === 'deleted') return prev.filter(v => v.id !== article.id);
            const without = prev.filter(v => v.id !== article.id);
            return [article, ...without].sort((a,b)=> new Date(b.created_at) - new Date(a.created_at));
          });
          // Update tag list if new tags introduced
          if (article?.tags && Array.isArray(article.tags) && article.tags.length) {
            setAllTags(prev => Array.from(new Set([...prev, ...article.tags])).sort());
          }
        }
      } catch { /* ignore parse errors */ }
    };
    socket.addEventListener('message', handler);
    return () => socket.removeEventListener('message', handler);
  }, [socket, user?.role]);

  const { isDarkMode } = useTheme();

  const drawerHeaderBg = isDarkMode ? '#1e1f24' : '#ffffff';
  const drawerBodyBg = isDarkMode ? '#141518' : '#ffffff';
  const drawerBorder = isDarkMode ? '#2a2d31' : '#f0f0f0';
  const neutralText = isDarkMode ? '#cbd5e1' : '#4b5563';
  const subtleText = isDarkMode ? '#94a3b8' : '#6b7280';
  const cardBg = isDarkMode ? '#1e1f24' : '#ffffff';
  const sectionDivider = isDarkMode ? '#2a2d31' : '#f0f0f0';

  return (
    <Drawer
      title={
        <Space size={8}>
          <span style={{ color:isDarkMode ? "#E7F2EF" : "#0F0E0E",fontWeight: 600, fontSize: "18px" }}>Help Center</span>
        </Space>
      }
      placement="right"
      width={560}
      onClose={() => setHelpOpen(false)}
      open={helpOpen}
      destroyOnClose
      closable={false}
      extra={
        <Button
          type="text"
          icon={<CloseOutlined />}
          onClick={() => setHelpOpen(false)}
          style={{ borderRadius: "50%", width: 32, height: 32 }}
        />
      }
      styles={{
        body: { padding: 0, background: drawerBodyBg },
        header: { padding: "16px 20px", background: drawerHeaderBg, borderBottom: `1px solid ${drawerBorder}` },
      }}
      className="helpcenter-drawer"
    >
      <div className="guidance-body" data-theme={isDarkMode ? 'dark':'light'} style={{ padding: "0 20px 20px", color: neutralText }}>
        {/* Hero Section */}
        <Card
          className="guidance-hero rounded-xl p-4 mb-6"
          style={{
            background: isDarkMode ? '#0F0E0E' : "linear-gradient(135deg, #476EAE 0%, #687FE5 100%)",
            border: "none",
            color: "white",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              marginBottom: 12,
            }}
          >
            <Avatar
              size={44}
              icon={<QuestionCircleOutlined />}
              style={{
                backgroundColor: "rgba(255, 255, 255, 0.2)",
                marginRight: 12,
                flexShrink: 0,
              }}
            />
            <div>
              <Title level={4} style={{ color: "white", margin: 0 }}>
                How can we help?
              </Title>
              <Paragraph
                style={{ color: "rgba(255, 255, 255, 0.8)", margin: "4px 0 0" }}
              >
                Search articles, watch tutorials, or explore the product.
              </Paragraph>
            </div>
          </div>

          <div
            className="guidance-actions"
            style={{ display: "flex", gap: 12, marginBottom: 16 }}
          >
            <Input.Search
              placeholder="Search help articles..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              allowClear
              onSearch={(val) => saveRecent(val)}
              ref={searchRef}
              prefix={<SearchOutlined style={{ color: isDarkMode ? '#64748b' : "#bfbfbf" }} />}
              style={{ flex: 1 }}
              size="large"
            />
            <Button
              type="primary"
              onClick={() => {
                setHelpOpen(false);
                setTimeout(() => startTour(), 350);
              }}
              icon={<CompassOutlined />}
              size="large"
              style={{
                background: "rgba(255, 255, 255, 0.2)",
                border: "1px solid rgba(255, 255, 255, 0.3)",
                fontWeight: 500,
              }}
            >
              Tour
            </Button>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 8,
            }}
          >
            <Space size={[4, 4]} wrap>
              {allTags.map((tag) => (
                <Tag.CheckableTag
                  key={tag}
                  checked={activeTags.has(tag)}
                  onChange={() => toggleTag(tag)}
                  style={{
                    background: activeTags.has(tag)
                      ? "rgba(255, 255, 255, 0.9)"
                      : "rgba(255, 255, 255, 0.15)",
                    color: activeTags.has(tag) ? "#667eea" : "white",
                    border: "none",
                    borderRadius: 16,
                    padding: "4px 12px",
                    fontSize: 12,
                    fontWeight: 500,
                    transition: "all 0.2s",
                  }}
                >
                  {tag}
                </Tag.CheckableTag>
              ))}
            </Space>
            {activeTags.size > 0  && (
              <Button
                size="small"
                onClick={clearFilters}
                type="text"
                style={{ color: "rgba(255, 255, 255, 0.8)", padding: "0 8px" }}
              >
                Clear
              </Button>
            )}
          </div>

          {recents.length > 0 && (
            <div style={{ marginTop: 12, display: "flex", alignItems: "center" }}>
              <HistoryOutlined
                style={{
                  color: "rgba(255, 255, 255, 0.7)",
                  marginRight: 8,
                  fontSize: 12,
                }}
              />
              <Space size={4}>
                {recents.map((r) => (
                  <Button
                    key={r}
                    size="small"
                    onClick={() => setQ(r)}
                    style={{
                      background: "rgba(255, 255, 255, 0.1)",
                      color: "white",
                      border: "none",
                      borderRadius: 12,
                      fontSize: 11,
                      height: 24,
                      padding: "0 8px",
                    }}
                  >
                    {r}
                  </Button>
                ))}
                <Button
                  size="small"
                  type="text"
                  onClick={clearRecents}
                  style={{ color: "#fff", fontSize: 11, padding: "0 8px" }}
                >
                  Clear
                </Button>
              </Space>
            </div>
          )}
        </Card>

        {/* Content Tabs */}
        <Tabs
          defaultActiveKey="guides"
          items={[
            {
              key: "guides",
              label: (
                <span>
                  <SearchOutlined style={{ marginRight: 6 }} />
                  Guides
                </span>
              ),
              children: (
                <div>
                  <Title level={5} style={{ marginBottom: 16, color: isDarkMode ? '#e2e8f0' : undefined }}>
                    Guide Tutorials
                  </Title>
                  {loading ? (
                    <div style={{ padding: '4px 0 16px' }}>
                      {[1,2,3].map(i => (
                        <Skeleton
                          active
                          key={i}
                          title={{ width: '50%' }}
                          paragraph={{ rows: 3 }}
                          style={{ marginBottom: 20 }}
                        />
                      ))}
                    </div>
                  ) : guides.length ? (
                    <div className="mx-auto max-w-7xl px-1 lg:px-2">
                      <div className="mx-auto grid max-w-2xl grid-cols-1 gap-x-8 gap-y-2 lg:mx-0 lg:max-w-none lg:grid-cols-1">
                        {guides.map((guide) => {
                          const MAX_LENGTH = 180;
                          const isLong =
                            guide.body && guide.body.length > MAX_LENGTH;
                          const expanded = expandedGuides[guide.id];
                          const displayText =
                            isLong && !expanded
                              ? guide.body.slice(0, MAX_LENGTH) + "..."
                              : guide.body;
                          return (
                            <article
                              key={guide.id}
                              className="flex max-w-xl flex-col items-start justify-between"
                            >
                              <div className="flex items-center gap-x-1 text-xs" style={{color: subtleText}}>
                                <time
                                  dateTime={guide.created_at}
                                  className={isDarkMode ? '' : 'text-gray-400'}
                                >
                                  {formatDate(guide.created_at)}
                                </time>

                                {guide.tags.map((tag) => (
                                  <a
                                    href="#"
                                    className={"relative z-10 rounded-full px-1.5 py-1.5 font-medium hover:bg-gray-800"}
                                    style={{
                                      color: isDarkMode ? '#33A1E0' : '#154D71'
                                    }}
                                  >
                                    {tag}
                                  </a>
                                ))}
                              </div>
                              <div className="group relative grow">
                                <h3 className="mt-3 text-lg/6 font-semibold cursor-pointer group-hover:text-blue-500" style={{color: isDarkMode ? '#33A1E0' : '#154D71'}}>
                                  <span className="absolute inset-0" />
                                  {guide.title}
                                </h3>
                                <p className="mt-5 text-sm/6" style={{color: subtleText}}>
                                  {displayText}
                                  {isLong && (
                                    <Button
                                      type="link"
                                      size="small"
                                      style={{ paddingLeft: 4, fontSize: 12 }}
                                      onClick={() =>
                                        toggleGuideExpand(guide.id)
                                      }
                                    >
                                      {expanded ? "Show less" : "Show more"}
                                    </Button>
                                  )}
                                </p>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div style={{ textAlign: "center", padding: "40px 0" }}>
                      <Empty
                        description="No articles found"
                        imageStyle={{ height: 80 }}
                      />
                      <Text type="secondary">
                        Try removing filters or using a broader search.
                      </Text>
                    </div>
                  )}
                </div>
              ),
            },
            {
              key: "videos",
              label: (
                <span>
                  <VideoCameraOutlined style={{ marginRight: 6 }} />
                  Videos
                </span>
              ),
              children: (
                <div>
                  <Title level={5} style={{ marginBottom: 5, color: isDarkMode ? '#e2e8f0' : undefined }}>
                    Short Tutorials
                  </Title>

                  {loading ? (
                    <div style={{ padding: '4px 0 16px' }}>
                      {[1,2].map(i => (
                        <div key={i} style={{ marginBottom: 24 }}>
                          <Skeleton.Image style={{ width: '100%', height: 200, marginBottom: 12 }} active />
                          <Skeleton active title={{ width: '40%' }} paragraph={{ rows: 2 }} />
                        </div>
                      ))}
                    </div>
                  ) : videos.length ? (
                    <article className="overflow-hidden rounded-lg shadow-sm transition hover:shadow-lg">
                      {videos.map((video) => {
                        // Extract video ID using regex
                        const getVideoId = (url) => {
                          const match = url?.match(/[?&]v=([^&]+)/);
                          return match ? match[1] : null;
                        };

                        const videoId = getVideoId(video.url);
                        const embedUrl = videoId
                          ? `https://www.youtube.com/embed/${videoId}`
                          : null;

                        // Show more/less logic
                        const MAX_LENGTH = 180;
                        const isLong =
                          video.body && video.body.length > MAX_LENGTH;
                        const expanded = expandedVideos[video.id];
                        const displayText =
                          isLong && !expanded
                            ? video.body.slice(0, MAX_LENGTH) + "..."
                            : video.body;

                        return (
                          <div key={video.id} style={{ marginBottom: "8px" }}>
                            {embedUrl ? (
                              <iframe
                                className="w-full h-64 my-1 rounded-lg md:h-80"
                                src={embedUrl}
                                title={video.title || "YouTube video player"}
                                frameBorder="0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                allowFullScreen
                              ></iframe>
                            ) : (
                              <p style={{ color: "red" }}>Invalid video URL</p>
                            )}

                            <div className="p-4 sm:p-6" style={{background: cardBg}}>
                              <p className="block text-xs" style={{color: subtleText}}>
                                {formatDate(video.created_at)}
                              </p>

                              <h3 className="mt-0.5 text-lg" style={{color: isDarkMode ? '#f1f5f9' : '#111827'}}>
                                {video.title}
                              </h3>

                              <p className="mt-2 text-sm/relaxed" style={{color: neutralText}}>
                                {displayText}
                                {isLong && (
                                  <Button
                                    type="link"
                                    size="small"
                                    style={{ paddingLeft: 4, fontSize: 12 }}
                                    onClick={() => toggleVideoExpand(video.id)}
                                  >
                                    {expanded ? "Show less" : "Show more"}
                                  </Button>
                                )}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </article>
                  ) : (
                    <div style={{ textAlign: "center", padding: "40px 0" }}>
                      <Empty
                        description="No articles found"
                        imageStyle={{ height: 80 }}
                      />
                      <Text type="secondary">
                        Try removing filters or using a broader search.
                      </Text>
                    </div>
                  )}
                </div>
              ),
            },
            {
              key: "tour",
              label: (
                <span>
                  <CompassOutlined style={{ marginRight: 6 }} />
                  Tour
                </span>
              ),
              children: (
                <div style={{ padding: "16px 0" }}>
                  <Card
                    style={{
                      background:
                        "linear-gradient(135deg, #f6d365 0%, #fda085 100%)",
                      border: "none",
                      color: "white",
                      marginBottom: 20,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center" }}>
                      <RocketOutlined
                        style={{ fontSize: 32, marginRight: 16 }}
                      />
                      <div>
                        <Title level={5} style={{ color: "white", margin: 0 }}>
                          Interactive Product Tour
                        </Title>
                        <Paragraph
                          style={{
                            color: "rgba(255, 255, 255, 0.9)",
                            margin: 0,
                          }}
                        >
                          Explore key features with our guided walkthrough
                        </Paragraph>
                      </div>
                    </div>
                  </Card>
                  <Paragraph style={{ marginBottom: 20, color: neutralText }}>
                    Take a quick tour of key features. You can restart the tour
                    any time from the help center.
                  </Paragraph>
                  <Space>
                    <Button
                      type="primary"
                      onClick={() => {
                        setHelpOpen(false);
                        setTimeout(() => startTour(), 350);
                      }}
                      icon={<CompassOutlined />}
                      size="large"
                    >
                      Start Tour
                    </Button>
                    <Button onClick={() => setHelpOpen(false)}>Close</Button>
                  </Space>
                </div>
              ),
            },
          ]}
          style={{ marginTop: 8 }}
        />

        {/* Footer */}
        <div
          className="guidance-footer"
          style={{
            marginTop: 24,
            paddingTop: 16,
            borderTop: `1px solid ${sectionDivider}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text style={{ fontSize: 12, color: subtleText }}>
            Need more help? Contact our support team
          </Text>
          <Button
            type="link"
            size="small"
            onClick={() => {
              setHelpOpen(false);
              setTimeout(() => openChangelog(), 150);
            }}
            style={{ fontSize: 12, padding: 0 }}
          >
            See what's new
          </Button>
        </div>
      </div>
    </Drawer>
  );
};

export default HelpCenter;
