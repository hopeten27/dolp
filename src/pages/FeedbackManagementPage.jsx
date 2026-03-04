import React, { useCallback, useMemo, useState } from "react";
import {
  Tabs,
  Table,
  Tag,
  Typography,
  Space,
  Button,
  Spin,
  Row,
  Col,
  Tooltip as AntdTooltip,
  Card,
  Statistic,
  Progress,
  Empty,
  Tooltip,
} from "antd";
import {
  MessageOutlined,
  StarOutlined,
  FileTextOutlined,
  TrophyOutlined,
  BugOutlined,
  BulbOutlined,
  SettingOutlined,
  EyeOutlined,
  CalendarOutlined,
} from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { useTheme } from "../context/ThemeContext";
import { useSidebar } from "../context/SidebarContext";
import api, { getMediaUrl } from "../api";
import Sidebar from "../components/layout/Sidebar";
import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";

import FeedbackFilters from "../components/feedback/FeedbackFilters";
import FeedbackCharts from "../components/feedback/FeedbackCharts";
import OverviewCard from "../components/dashboard/OverviewCard";
import CategoryBreakdown from "../components/feedback/CategoryBreakdown";
import RecentActivity from "../components/feedback/RecentActivity";
import QuickInsights from "../components/feedback/QuickInsights";
import FeedbackTable from "../components/feedback/FeedbackTable";
import AttachmentModal from "../components/feedback/AttachmentModal";
import { Box } from "@mui/material";

const { Title, Text } = Typography;
const { TabPane } = Tabs;

const FeedbackManagementPage = () => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [attachmentModal, setAttachmentModal] = useState({
    visible: false,
    url: null,
    name: null,
  });
  const [filterType, setFilterType] = useState("all");
  const [selectedYear, setSelectedYear] = useState(null);
  const [dateRange, setDateRange] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [recentCount, setRecentCount] = useState(5);
  const { isDarkMode } = useTheme();
  const { collapsed } = useSidebar();

  const { data: feedbackData, isLoading } = useQuery({
    queryKey: ["feedback-management"],
    queryFn: async () => {
      const response = await api.get("/feedback-management/");
      return response.data;
    },
  });

  const handleViewAttachment = (attachment, name) => {
    const fullUrl = getMediaUrl(attachment);
    setAttachmentModal({
      visible: true,
      url: fullUrl,
      name: name || "Attachment",
    });
  };

  const getCategoryColor = (category) => {
    const colors = {
      GENERAL: "blue",
      BUG: "red",
      FEATURE: "green",
      UX: "orange",
      OTHER: "purple",
    };
    return colors[category] || "default";
  };

  const getRatingColor = (rating) => {
    if (rating >= 4) return "green";
    if (rating >= 3) return "orange";
    return "red";
  };

  // Derived filters helpers
  const isFiltered = useMemo(() => {
    return (
      filterType !== "all" ||
      (categoryFilter && categoryFilter !== "all") ||
      (ratingFilter && ratingFilter !== "all")
    );
  }, [filterType, categoryFilter, ratingFilter]);

  const inDateFilter = useCallback(
    (dateStr) => {
      if (!dateStr) return false;
      const d = new Date(dateStr);
      if (filterType === "year" && selectedYear) {
        return d.getFullYear() === Number(selectedYear);
      }
      if (filterType === "range" && dateRange && dateRange[0] && dateRange[1]) {
        const start = new Date(dateRange[0].format("YYYY-MM-DD"));
        const end = new Date(dateRange[1].format("YYYY-MM-DD"));
        // include end day
        end.setHours(23, 59, 59, 999);
        return d >= start && d <= end;
      }
      return true; // 'all'
    },
    [filterType, selectedYear, dateRange]
  );

  const websiteColumns = [
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
      render: (text) => {
        const value = text || "Anonymous";
        return (
          <AntdTooltip title={value}>
            <span
              style={{
                maxWidth: 160,
                display: "inline-block",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {value}
            </span>
          </AntdTooltip>
        );
      },
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
      render: (text) => {
        const value = text || "N/A";
        return (
          <AntdTooltip title={value}>
            <span
              style={{
                maxWidth: 220,
                display: "inline-block",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {value}
            </span>
          </AntdTooltip>
        );
      },
    },
    {
      title: "Category",
      dataIndex: "category",
      key: "category",
      render: (category) => (
        <Tag color={getCategoryColor(category)}>{category}</Tag>
      ),
    },
    {
      title: "Rating",
      dataIndex: "rating",
      key: "rating",
      render: (rating) =>
        rating ? (
          <Tag color={getRatingColor(rating)}>{rating}/5 ⭐</Tag>
        ) : (
          "N/A"
        ),
    },
    {
      title: "Message",
      dataIndex: "message",
      key: "message",
      render: (text) => {
        const value = text || "";
        return (
          <AntdTooltip title={value}>
            <div
              style={{
                maxWidth: 320,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {value}
            </div>
          </AntdTooltip>
        );
      },
    },
    {
      title: "Attachment",
      dataIndex: "attachment",
      key: "attachment",
      render: (attachment, record) =>
        attachment ? (
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => handleViewAttachment(attachment, record.name)}
            style={{ padding: 0 }}
          >
            View
          </Button>
        ) : (
          "None"
        ),
    },
    {
      title: "Date",
      dataIndex: "created_at",
      key: "created_at",
      render: (date) => new Date(date).toLocaleDateString(),
    },
  ];

  const satisfactionColumns = [
    {
      title: "User",
      dataIndex: "user",
      key: "user",
      render: (text) => {
        const value = text || "N/A";
        return (
          <AntdTooltip title={value}>
            <span
              style={{
                maxWidth: 180,
                display: "inline-block",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {value}
            </span>
          </AntdTooltip>
        );
      },
    },
    {
      title: "Rating",
      dataIndex: "rating",
      key: "rating",
      render: (rating) => (
        <Tag color={getRatingColor(rating)}>{rating}/5 ⭐</Tag>
      ),
    },
    {
      title: "Comment",
      dataIndex: "comment",
      key: "comment",
      render: (text) => {
        const value = text || "No comment";
        return (
          <AntdTooltip title={value}>
            <div
              style={{
                maxWidth: 340,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {value}
            </div>
          </AntdTooltip>
        );
      },
    },
    {
      title: "Date",
      dataIndex: "created_at",
      key: "created_at",
      render: (date) => new Date(date).toLocaleDateString(),
    },
  ];

  const categoryColors = useMemo(
    () => ({
      GENERAL: "#3498db",
      BUG: "#e74c3c",
      FEATURE: "#2ecc71",
      UX: "#f39c12",
      OTHER: "#9b59b6",
    }),
    []
  );

  const ratingColors = useMemo(
    () => ({
      1: "#e74c3c",
      2: "#e67e22",
      3: "#f39c12",
      4: "#27ae60",
      5: "#2ecc71",
    }),
    []
  );

  // Compute filtered datasets
  const websiteFeedback = useMemo(
    () => feedbackData?.website_feedback || [],
    [feedbackData]
  );
  const satisfactionFeedback = useMemo(
    () => feedbackData?.satisfaction_feedback || [],
    [feedbackData]
  );

  const filteredWebsite = useMemo(() => {
    return websiteFeedback.filter((w) => {
      const matchesDate = inDateFilter(w.created_at);
      const matchesCategory =
        categoryFilter === "all" ||
        (w.category || "").toString() === categoryFilter;
      return matchesDate && matchesCategory;
    });
  }, [websiteFeedback, inDateFilter, categoryFilter]);

  const filteredSatisfaction = useMemo(() => {
    return satisfactionFeedback.filter((s) => {
      const matchesDate = inDateFilter(s.created_at);
      const matchesRating =
        ratingFilter === "all" || Number(s.rating) === Number(ratingFilter);
      return matchesDate && matchesRating;
    });
  }, [satisfactionFeedback, inDateFilter, ratingFilter]);

  // Dynamic filter options
  const categoryOptions = useMemo(() => {
    const set = new Set(
      (websiteFeedback || []).map((f) => f.category).filter(Boolean)
    );
    return Array.from(set);
  }, [websiteFeedback]);

  // Recompute metrics based on filtered data when filters apply
  const aggregates = useMemo(() => {
    const wf = isFiltered ? filteredWebsite : websiteFeedback;
    const sf = isFiltered ? filteredSatisfaction : satisfactionFeedback;
    const avg = sf.length
      ? sf.reduce((sum, s) => sum + (Number(s.rating) || 0), 0) / sf.length
      : 0;
    const now = new Date();
    const thirtyAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const recentW = wf.filter(
      (x) => new Date(x.created_at) >= thirtyAgo
    ).length;
    const recentS = sf.filter(
      (x) => new Date(x.created_at) >= thirtyAgo
    ).length;

    // Category and rating distributions
    const catMap = new Map();
    wf.forEach((f) => {
      const key = f.category || "GENERAL";
      catMap.set(key, (catMap.get(key) || 0) + 1);
    });
    const ratMap = new Map();
    sf.forEach((f) => {
      const key = Number(f.rating) || 0;
      ratMap.set(key, (ratMap.get(key) || 0) + 1);
    });

    const categoryData = Array.from(catMap.entries()).map(
      ([category, count]) => ({
        name: category,
        value: count,
        color: categoryColors[category] || "#95a5a6",
      })
    );
    const ratingData = Array.from(ratMap.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([rating, count]) => ({
        name: `${rating} Star${rating > 1 ? "s" : ""}`,
        value: count,
        rating,
        color: ratingColors[rating] || "#95a5a6",
      }));

    return {
      websiteCount: wf.length,
      satisfactionCount: sf.length,
      averageRating: avg,
      recentTotal: recentW + recentS,
      categoryData,
      ratingData,
    };
  }, [
    isFiltered,
    filteredWebsite,
    filteredSatisfaction,
    websiteFeedback,
    satisfactionFeedback,
    categoryColors,
    ratingColors,
  ]);

  const categoryData = aggregates.categoryData || [];
  const ratingData = aggregates.ratingData || [];

  const getCategoryIcon = (category) => {
    const icons = {
      GENERAL: <MessageOutlined />,
      BUG: <BugOutlined />,
      FEATURE: <BulbOutlined />,
      UX: <SettingOutlined />,
      OTHER: <FileTextOutlined />,
    };
    return icons[category] || <MessageOutlined />;
  };

  const getRecentFeedback = () => {
    const baseWebsite = isFiltered
      ? filteredWebsite
      : feedbackData?.website_feedback || [];
    const baseSatisfaction = isFiltered
      ? filteredSatisfaction
      : feedbackData?.satisfaction_feedback || [];
    const recent = [
      ...baseWebsite.map((x) => ({ ...x, _kind: "website" })),
      ...baseSatisfaction.map((x) => ({ ...x, _kind: "satisfaction" })),
    ]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, recentCount);
    return recent;
  };

  const themeColors = {
    primary: isDarkMode ? "#1890ff" : "#1890ff",
    secondary: isDarkMode ? "#52c41a" : "#52c41a",
    background: isDarkMode ? "#141414" : "#f8f9fc",
    cardBg: isDarkMode ? "#1a1a1a" : "#ffffff",
    text: isDarkMode ? "#ffffff" : "#1F2937",
    textSecondary: isDarkMode ? "#a0a0a0" : "#666",
    accent: isDarkMode ? "#722ed1" : "#722ed1",
    success: "#52c41a",
    warning: "#faad14",
    error: "#f5222d",
  };

  // Relative time helper for Recent Activity
  const timeAgo = useCallback((dateStr) => {
    const d = new Date(dateStr);
    const diff = Math.max(0, Date.now() - d.getTime());
    const sec = Math.floor(diff / 1000);
    if (sec < 60) return "just now";
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    const day = Math.floor(hr / 24);
    if (day < 7) return `${day}d ago`;
    const wk = Math.floor(day / 7);
    return `${wk}w ago`;
  }, []);

  // Time-series and insights
  const baseWebsite = isFiltered ? filteredWebsite : websiteFeedback;
  const baseSatisfaction = isFiltered
    ? filteredSatisfaction
    : satisfactionFeedback;
  const now = useMemo(() => new Date(), []);

  const periodStats = useMemo(() => {
    const inRange = (dt, start, end) => dt >= start && dt < end;
    const end = now;
    const lastStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - 30
    );
    const prevStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - 60
    );
    const lastWebsite = baseWebsite.filter((x) =>
      inRange(new Date(x.created_at), lastStart, end)
    );
    const lastSatisfaction = baseSatisfaction.filter((x) =>
      inRange(new Date(x.created_at), lastStart, end)
    );
    const prevWebsite = baseWebsite.filter((x) =>
      inRange(new Date(x.created_at), prevStart, lastStart)
    );
    const prevSatisfaction = baseSatisfaction.filter((x) =>
      inRange(new Date(x.created_at), prevStart, lastStart)
    );

    const lastTotal = lastWebsite.length + lastSatisfaction.length;
    const prevTotal = prevWebsite.length + prevSatisfaction.length;
    const lastAvg = lastSatisfaction.length
      ? lastSatisfaction.reduce((s, r) => s + (Number(r.rating) || 0), 0) /
      lastSatisfaction.length
      : 0;
    const prevAvg = prevSatisfaction.length
      ? prevSatisfaction.reduce((s, r) => s + (Number(r.rating) || 0), 0) /
      prevSatisfaction.length
      : 0;
    const deltaRecentPct = prevTotal
      ? ((lastTotal - prevTotal) / prevTotal) * 100
      : lastTotal
        ? 100
        : 0;
    const deltaAvg = lastAvg - prevAvg;

    const withAttachment = baseWebsite.filter((w) => !!w.attachment).length;
    const attachmentRate = baseWebsite.length
      ? withAttachment / baseWebsite.length
      : 0;

    // Top category and high ratings share
    const catCount = new Map();
    baseWebsite.forEach((w) => {
      const c = w.category || "GENERAL";
      catCount.set(c, (catCount.get(c) || 0) + 1);
    });
    let topCategory = null,
      topCount = 0;
    catCount.forEach((v, k) => {
      if (v > topCount) {
        topCount = v;
        topCategory = k;
      }
    });
    const topCategoryShare = baseWebsite.length
      ? topCount / baseWebsite.length
      : 0;

    const highRatings = baseSatisfaction.filter(
      (s) => Number(s.rating) >= 4
    ).length;
    const highRatingsShare = baseSatisfaction.length
      ? highRatings / baseSatisfaction.length
      : 0;

    const websiteWithRatings = baseWebsite.filter(
      (w) => w.rating && Number(w.rating) > 0
    );
    const highWebsiteRatings = websiteWithRatings.filter(
      (w) => Number(w.rating) >= 4
    ).length;
    const highWebsiteRatingsShare = websiteWithRatings.length
      ? highWebsiteRatings / websiteWithRatings.length
      : 0;

    return {
      lastTotal,
      prevTotal,
      deltaRecentPct,
      lastAvg,
      prevAvg,
      deltaAvg,
      attachmentRate,
      topCategory,
      topCategoryShare,
      highRatingsShare,
      recentActivity: isFiltered
        ? lastTotal
        : (feedbackData?.stats?.recent_website_feedback || 0) +
        (feedbackData?.stats?.recent_satisfaction_feedback || 0),
      highWebsiteRatingsShare,
    };
  }, [
    baseWebsite,
    baseSatisfaction,
    now,
    isFiltered,
    feedbackData?.stats?.recent_website_feedback,
    feedbackData?.stats?.recent_satisfaction_feedback,
  ]);

  // (Top Keywords removed as requested)

  // Export helpers
  const toCSV = (rows) => {
    if (!rows || !rows.length) return "";
    const headers = Object.keys(rows[0]);
    const esc = (v) => {
      const s = (v ?? "").toString().replace(/"/g, '""');
      return `"${s}"`;
    };
    const lines = [headers.join(",")];
    rows.forEach((r) => {
      lines.push(headers.map((h) => esc(r[h])).join(","));
    });
    return lines.join("\n");
  };

  const downloadCSV = (rows, filename) => {
    const csv = toCSV(rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <Box
      sx={{
        display: "flex",
        color: isDarkMode ? "#ffffff" : "#000000",
        width: "100vw",
        height: "100vh",
        overflow: "hidden",
        backgroundColor: isDarkMode ? "#141414" : "#f8f9fc",
      }}
    >
      <Sidebar />
      <Box
        sx={{
          flexGrow: 1,
          display: "flex",
          flexDirection: "column",
          height: "100vh",
          overflow: "auto",
          padding: "16px",
          paddingTop: "88px",
          marginLeft: collapsed ? "80px" : "280px",
          transition: "margin-left 0.3s",
          backgroundColor: isDarkMode ? "#141414" : "#f8f9fc",
        }}
      >
        <Header />
        <div
          className="feedback-management-page"
          style={{
            background: themeColors.background,
            minHeight: "100vh",
            fontFamily:
              "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
            transition: "all 0.3s ease",
          }}
        >
          <div
            style={{
              padding: "32px 24px",
              maxWidth: "1400px",
              margin: "0 auto",
            }}
          >
            <Spin spinning={isLoading}>
              <Space direction="vertical" size={32} style={{ width: "100%" }}>
                {/* Enhanced Header Section */}
                <Card
                  style={{
                    border: `1px solid ${isDarkMode ? "#303030" : "#e8e8e8"}`,
                    borderRadius: 16,
                    marginBottom: 5,
                  }}
                  bodyStyle={{ padding: "32px" }}
                  id="tour-feedback-header"
                >
                  <Row align="middle" justify="space-between">
                    <Col>
                      <Title
                        level={1}
                        style={{
                          margin: 0,
                          color: themeColors.text,
                          fontSize: 32,
                          fontWeight: 700,
                          letterSpacing: "-0.5px",
                          lineHeight: 1.2,
                        }}
                      >
                        <MessageOutlined
                          style={{
                            marginRight: 16,
                            color: themeColors.primary,
                            fontSize: 28,
                          }}
                        />
                        <span id="tour-feedback-title">
                          Feedback Management
                        </span>
                      </Title>
                      <Text
                        style={{
                          fontSize: 16,
                          color: themeColors.textSecondary,
                          display: "block",
                          marginTop: 12,
                          lineHeight: 1.5,
                          maxWidth: "600px",
                        }}
                      >
                        Comprehensive overview of user feedback and satisfaction
                        metrics with advanced analytics
                      </Text>
                    </Col>
                    <Col>
                      <div style={{ textAlign: "right" }}>
                        <Tooltip
                          title="Overall customer satisfaction rate based on ratings from both satisfaction surveys and website feedback. Higher rates indicate better customer experience."
                          id="tour-feedback-satisfaction-stat"
                        >
                          <>
                            <style>{`
                              .custom-statistic .ant-statistic-title {
                                color: ${isDarkMode ? '#ffffff' : '#333'} !important;
                              }
                            `}</style>
                            <div className="custom-statistic">
                              <Statistic
                                title="Customer Satisfaction Rate"
                                value={(() => {
                                  if (!feedbackData) return 0;

                                  const satisfactionRatings = feedbackData.satisfaction_feedback || [];
                                  const websiteRatings = (feedbackData.website_feedback || []).filter(w => w.rating);

                                  const allRatings = [
                                    ...satisfactionRatings.map(s => Number(s.rating) || 0),
                                    ...websiteRatings.map(w => Number(w.rating) || 0),
                                  ];

                                  if (allRatings.length === 0) return 0;

                                  const avgRating = allRatings.reduce((sum, rating) => sum + rating, 0) / allRatings.length;
                                  return ((avgRating / 5) * 100).toFixed(1);
                                })()}
                                suffix="%"
                                valueStyle={{
                                  color: themeColors.success,
                                  fontSize: 24,
                                }}
                              />
                            </div>
                          </>
                        </Tooltip>
                        <Progress
                          percent={(() => {
                            if (!feedbackData) return 0;

                            const satisfactionRatings =
                              feedbackData.satisfaction_feedback || [];
                            const websiteRatings = (
                              feedbackData.website_feedback || []
                            ).filter((w) => w.rating);

                            const allRatings = [
                              ...satisfactionRatings.map(
                                (s) => Number(s.rating) || 0
                              ),
                              ...websiteRatings.map(
                                (w) => Number(w.rating) || 0
                              ),
                            ];

                            if (allRatings.length === 0) return 0;

                            const avgRating =
                              allRatings.reduce(
                                (sum, rating) => sum + rating,
                                0
                              ) / allRatings.length;
                            return (avgRating / 5) * 100;
                          })()}
                          showInfo={false}
                          strokeColor={themeColors.success}
                          size="small"
                          style={{ marginTop: 8, width: 120 }}
                        />
                        <div
                          style={{
                            marginTop: 16,
                            display: "flex",
                            gap: 16,
                            fontSize: 13,
                            fontWeight: 500,
                          }}
                          id="tour-feedback-satisfaction-breakdown"
                        >
                          <div
                            style={{
                              backgroundColor: isDarkMode
                                ? "#1f1f1f"
                                : "#f0f8ff",
                              padding: "6px 12px",
                              borderRadius: 8,
                              border: `1px solid ${isDarkMode ? "#333" : "#d1e7dd"
                                }`,
                              color: themeColors.primary,
                            }}
                          >
                            Satisfaction:{" "}
                            {(() => {
                              if (!feedbackData?.satisfaction_feedback?.length)
                                return "0%";
                              const ratings = feedbackData.satisfaction_feedback
                                .filter((s) => s.rating)
                                .map((s) => Number(s.rating));
                              if (!ratings.length) return "0%";
                              const avg =
                                ratings.reduce((sum, r) => sum + r, 0) /
                                ratings.length;
                              return ((avg / 5) * 100).toFixed(1) + "%";
                            })()}
                          </div>
                          <div
                            style={{
                              backgroundColor: isDarkMode
                                ? "#1f1f1f"
                                : "#fff8f0",
                              padding: "6px 12px",
                              borderRadius: 8,
                              border: `1px solid ${isDarkMode ? "#333" : "#ffd6cc"
                                }`,
                              color: themeColors.warning,
                            }}
                          >
                            Feedback:{" "}
                            {(() => {
                              const websiteRatings = (
                                feedbackData?.website_feedback || []
                              ).filter((w) => w.rating && Number(w.rating) > 0);
                              if (!websiteRatings.length) return "0%";
                              const ratings = websiteRatings.map((w) =>
                                Number(w.rating)
                              );
                              const avg =
                                ratings.reduce((sum, r) => sum + r, 0) /
                                ratings.length;
                              return ((avg / 5) * 100).toFixed(1) + "%";
                            })()}
                          </div>
                        </div>
                      </div>
                    </Col>
                  </Row>
                </Card>

                <FeedbackFilters
                  filterType={filterType}
                  setFilterType={setFilterType}
                  selectedYear={selectedYear}
                  setSelectedYear={setSelectedYear}
                  dateRange={dateRange}
                  setDateRange={setDateRange}
                  categoryFilter={categoryFilter}
                  setCategoryFilter={setCategoryFilter}
                  ratingFilter={ratingFilter}
                  setRatingFilter={setRatingFilter}
                  categoryOptions={categoryOptions}
                  isFiltered={isFiltered}
                  themeColors={themeColors}
                  isDarkMode={isDarkMode}
                />

                <Tabs
                  activeKey={activeTab}
                  onChange={setActiveTab}
                  size="large"
                  tabBarStyle={{
                    borderRadius: "12px 12px 0 0",
                    padding: "0 24px",
                    margin: 0,
                    border: `1px solid ${isDarkMode ? "#303030" : "#e8e8e8"}`,
                    borderBottom: "none",
                  }}
                  style={{
                    borderRadius: 12,
                    border: `1px solid ${isDarkMode ? "#303030" : "#e8e8e8"}`,
                    overflow: "hidden",
                    "--ant-tabs-tab-active-bg": "transparent",
                  }}
                  className="custom-tabs"
                  id="tour-feedback-tabs"
                >
                  <TabPane
                    tab={
                      <span
                        id="tour-feedback-tab-label-dashboard"
                        style={{ fontSize: 16, fontWeight: 500 }}
                      >
                        Dashboard
                      </span>
                    }
                    key="dashboard"
                  >
                    <div
                      style={{
                        padding: "24px",
                      }}
                      id="tour-feedback-dashboard"
                    >
                      <Row gutter={[24, 24]} style={{ marginBottom: 32 }}>
                        <Col xs={24} sm={12} lg={6}>
                          <div id="tour-feedback-overview-total-website">
                            <OverviewCard
                              title="Total Feedback"
                              value={
                                isFiltered
                                  ? aggregates.websiteCount
                                  : feedbackData?.stats
                                    ?.total_website_feedback || 0
                              }
                              icon={<FileTextOutlined />}
                              iconColor={themeColors.primary}
                              isDarkMode={isDarkMode}
                            />
                          </div>
                        </Col>
                        <Col xs={24} sm={12} lg={6}>
                          <div id="tour-feedback-overview-satisfaction-responses">
                            <OverviewCard
                              title="Satisfaction Responses"
                              value={
                                isFiltered
                                  ? aggregates.satisfactionCount
                                  : feedbackData?.stats
                                    ?.total_satisfaction_feedback || 0
                              }
                              icon={<StarOutlined />}
                              iconColor={themeColors.warning}
                              isDarkMode={isDarkMode}
                            />
                          </div>
                        </Col>
                        <Col xs={24} sm={12} lg={6}>
                          <div id="tour-feedback-overview-avg-website-rating">
                            <OverviewCard
                              title="Avg Feedback Rating"
                              value={(() => {
                                const wf = isFiltered
                                  ? filteredWebsite
                                  : websiteFeedback;
                                const ratings = wf.filter(
                                  (w) => w.rating && Number(w.rating) > 0
                                );
                                if (!ratings.length) return "0.0";
                                const avg =
                                  ratings.reduce(
                                    (sum, w) => sum + Number(w.rating),
                                    0
                                  ) / ratings.length;
                                return avg.toFixed(1);
                              })()}
                              tagText="/5"
                              icon={<StarOutlined />}
                              iconColor={themeColors.warning}
                              isDarkMode={isDarkMode}
                            />
                          </div>
                        </Col>
                        <Col xs={24} sm={12} lg={6}>
                          <div id="tour-feedback-overview-avg-satisfaction-rating">
                            <OverviewCard
                              title="Avg Satisfaction Rating"
                              value={(() => {
                                const sf = isFiltered
                                  ? filteredSatisfaction
                                  : satisfactionFeedback;
                                if (!sf.length) return "0.0";
                                const avg =
                                  sf.reduce(
                                    (sum, s) => sum + (Number(s.rating) || 0),
                                    0
                                  ) / sf.length;
                                return avg.toFixed(1);
                              })()}
                              tagText="/5"
                              icon={<TrophyOutlined />}
                              iconColor={themeColors.success}
                              isDarkMode={isDarkMode}
                            />
                          </div>
                        </Col>
                      </Row>

                      <div id="tour-feedback-charts">
                        <FeedbackCharts
                          categoryData={categoryData}
                          ratingData={ratingData}
                          themeColors={themeColors}
                          isDarkMode={isDarkMode}
                        />
                      </div>

                      <Row gutter={[32, 32]}>
                        <Col xs={24} lg={12}>
                          <div id="tour-feedback-category-breakdown">
                            <CategoryBreakdown
                              categoryData={categoryData}
                              getCategoryIcon={getCategoryIcon}
                              themeColors={themeColors}
                              isDarkMode={isDarkMode}
                            />
                          </div>
                        </Col>
                        <Col xs={24} lg={12}>
                          <div id="tour-feedback-recent-activity">
                            <RecentActivity
                              getRecentFeedback={getRecentFeedback}
                              recentCount={recentCount}
                              setRecentCount={setRecentCount}
                              getCategoryColor={getCategoryColor}
                              getRatingColor={getRatingColor}
                              handleViewAttachment={handleViewAttachment}
                              timeAgo={timeAgo}
                              themeColors={themeColors}
                              isDarkMode={isDarkMode}
                            />
                          </div>
                        </Col>
                      </Row>

                      <Row gutter={[32, 32]} style={{ marginTop: 24 }}>
                        <Col xs={24} lg={12}>
                          <Card
                            title={
                              <span
                                style={{
                                  color: themeColors.text,
                                  fontWeight: 600,
                                }}
                              >
                                Feedback Ratings
                              </span>
                            }
                            style={{
                              border: `1px solid ${isDarkMode ? "#303030" : "#e8e8e8"
                                }`,
                              borderRadius: 12,
                            }}
                            bodyStyle={{ padding: "20px" }}
                            id="tour-feedback-website-ratings"
                          >
                            {(() => {
                              const websiteRatings = (
                                isFiltered ? filteredWebsite : websiteFeedback
                              ).filter((w) => w.rating && Number(w.rating) > 0);
                              if (!websiteRatings.length) {
                                return (
                                  <Empty
                                    description="No feedback ratings available"
                                    style={{ margin: "20px 0" }}
                                  />
                                );
                              }
                              const ratingCounts = [1, 2, 3, 4, 5].map(
                                (rating) => ({
                                  rating,
                                  count: websiteRatings.filter(
                                    (w) => Number(w.rating) === rating
                                  ).length,
                                })
                              );
                              return (
                                <Space
                                  direction="vertical"
                                  size={12}
                                  style={{ width: "100%" }}
                                >
                                  {ratingCounts
                                    .reverse()
                                    .map(({ rating, count }) => (
                                      <div
                                        key={rating}
                                        style={{
                                          display: "flex",
                                          alignItems: "center",
                                          gap: 12,
                                        }}
                                      >
                                        <span
                                          style={{
                                            minWidth: 60,
                                            color: themeColors.text,
                                          }}
                                        >
                                          {rating} ⭐
                                        </span>
                                        <Progress
                                          percent={
                                            websiteRatings.length
                                              ? (count /
                                                websiteRatings.length) *
                                              100
                                              : 0
                                          }
                                          strokeColor={ratingColors[rating]}
                                          showInfo={false}
                                          style={{ flex: 1 }}
                                        />
                                        <span
                                          style={{
                                            minWidth: 30,
                                            color: themeColors.textSecondary,
                                            fontSize: 12,
                                          }}
                                        >
                                          {count}
                                        </span>
                                      </div>
                                    ))}
                                </Space>
                              );
                            })()}
                          </Card>
                        </Col>
                        <Col xs={24} lg={12}>
                          <div id="tour-feedback-insights">
                            <QuickInsights
                              periodStats={periodStats}
                              getCategoryIcon={getCategoryIcon}
                              themeColors={themeColors}
                              isDarkMode={isDarkMode}
                            />
                          </div>
                        </Col>
                      </Row>
                    </div>
                  </TabPane>

                  <TabPane
                    tab={
                      <span
                        id="tour-feedback-tab-label-website"
                        style={{ fontSize: 16, fontWeight: 500 }}
                      >
                        Feedback
                        <Tag
                          color={themeColors.primary}
                          style={{ marginLeft: 8, borderRadius: 12 }}
                        >
                          {isFiltered
                            ? filteredWebsite.length
                            : feedbackData?.website_feedback?.length || 0}
                        </Tag>
                      </span>
                    }
                    key="website"
                  >
                    <div
                      style={{
                        padding: "24px",
                      }}
                      id="tour-feedback-website-tab"
                    >
                      {(isFiltered
                        ? filteredWebsite
                        : feedbackData?.website_feedback || []
                      ).length === 0 ? (
                        <Empty
                          description="No feedback available"
                          style={{ margin: "64px 0" }}
                        />
                      ) : (
                        <div id="tour-feedback-website-table">
                          <FeedbackTable
                            title="Feedback"
                            columns={websiteColumns}
                            dataSource={
                              isFiltered
                                ? filteredWebsite
                                : feedbackData?.website_feedback || []
                            }
                            onExport={(filename) => {
                              const rows = filteredWebsite.map(
                                ({
                                  id,
                                  name,
                                  email,
                                  category,
                                  rating,
                                  message,
                                  created_at,
                                }) => ({
                                  id,
                                  name,
                                  email,
                                  category,
                                  rating,
                                  message,
                                  created_at,
                                })
                              );
                              downloadCSV(rows, filename);
                            }}
                            exportFilename={`feedback${isFiltered ? "_filtered" : ""
                              }.csv`}
                            expandableRowRender={(record) => (
                              <div style={{ paddingRight: 24 }}>
                                <Text
                                  style={{
                                    color: themeColors.textSecondary,
                                    fontSize: 12,
                                  }}
                                >
                                  Full message
                                </Text>
                                <div
                                  style={{
                                    marginTop: 4,
                                    color: themeColors.text,
                                  }}
                                >
                                  {record.message || "No message"}
                                </div>
                                <div style={{ marginTop: 8 }}>
                                  {record.attachment ? (
                                    <Button
                                      type="link"
                                      icon={<EyeOutlined />}
                                      onClick={() =>
                                        handleViewAttachment(
                                          record.attachment,
                                          record.name
                                        )
                                      }
                                      style={{ padding: 0 }}
                                    >
                                      View attachment
                                    </Button>
                                  ) : (
                                    <Text type="secondary">No attachment</Text>
                                  )}
                                </div>
                              </div>
                            )}
                            themeColors={themeColors}
                            isDarkMode={isDarkMode}
                          />
                        </div>
                      )}
                    </div>
                  </TabPane>

                  <TabPane
                    tab={
                      <span
                        id="tour-feedback-tab-label-satisfaction"
                        style={{ fontSize: 16, fontWeight: 500 }}
                      >
                        Satisfaction
                        <Tag
                          color={themeColors.warning}
                          style={{ marginLeft: 8, borderRadius: 12 }}
                        >
                          {isFiltered
                            ? filteredSatisfaction.length
                            : feedbackData?.satisfaction_feedback?.length || 0}
                        </Tag>
                      </span>
                    }
                    key="satisfaction"
                  >
                    <div
                      style={{
                        padding: "24px",
                      }}
                      id="tour-feedback-satisfaction-tab"
                    >
                      {(isFiltered
                        ? filteredSatisfaction
                        : feedbackData?.satisfaction_feedback || []
                      ).length === 0 ? (
                        <Empty
                          description="No satisfaction available"
                          style={{ margin: "64px 0" }}
                        />
                      ) : (
                        <div id="tour-feedback-satisfaction-table">
                          <FeedbackTable
                            title="Satisfaction"
                            columns={satisfactionColumns}
                            dataSource={
                              isFiltered
                                ? filteredSatisfaction
                                : feedbackData?.satisfaction_feedback || []
                            }
                            onExport={(filename) => {
                              const rows = filteredSatisfaction.map(
                                ({
                                  id,
                                  user,
                                  rating,
                                  comment,
                                  created_at,
                                }) => ({
                                  id,
                                  user,
                                  rating,
                                  comment,
                                  created_at,
                                })
                              );
                              downloadCSV(rows, filename);
                            }}
                            exportFilename={`satisfaction${isFiltered ? "_filtered" : ""
                              }.csv`}
                            expandableRowRender={(record) => (
                              <div style={{ paddingRight: 24 }}>
                                <Text
                                  style={{
                                    color: themeColors.textSecondary,
                                    fontSize: 12,
                                  }}
                                >
                                  Comment
                                </Text>
                                <div
                                  style={{
                                    marginTop: 4,
                                    color: themeColors.text,
                                  }}
                                >
                                  {record.comment || "No comment"}
                                </div>
                              </div>
                            )}
                            themeColors={themeColors}
                            isDarkMode={isDarkMode}
                          />
                        </div>
                      )}
                    </div>
                  </TabPane>
                </Tabs>

                <AttachmentModal
                  visible={attachmentModal.visible}
                  url={attachmentModal.url}
                  name={attachmentModal.name}
                  onClose={() =>
                    setAttachmentModal({
                      visible: false,
                      url: null,
                      name: null,
                    })
                  }
                  themeColors={themeColors}
                />
              </Space>
            </Spin>
          </div>
        </div>
        <Footer />
      </Box>
    </Box>
  );
};

export default FeedbackManagementPage;
