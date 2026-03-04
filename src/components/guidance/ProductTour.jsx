import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Tour } from "antd";
import { useGuidance } from "../../context/GuidanceContext";
import { AuthContext } from "../../context/AuthContext";
import { useLocation, useNavigate } from "react-router-dom";
import "../../styles/guidance.css";

const ProductTour = () => {
  const { tourOpen, endTour } = useGuidance();
  const { user } = React.useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();

  // Defer DOM existence checks until the tour is actually open to avoid racing
  // with layout rendering, which could produce an empty steps array.
  const [domReady, setDomReady] = useState(false);
  const [activeSteps, setActiveSteps] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const currentStepIdRef = useRef(null);
  const pendingNextStepIdRef = useRef(null);
  const pendingGoToGroupRef = useRef(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!tourOpen) {
      setDomReady(false);
      // Reset internal tracking so next open starts fresh
      initializedRef.current = false;
      currentStepIdRef.current = null;
      pendingNextStepIdRef.current = null;
      pendingGoToGroupRef.current = null;
      setActiveSteps([]);
      setCurrentIdx(0);
      return;
    }
    // Give the current route/layout a moment to mount before resolving targets
    // Slightly longer delay to ensure submenu/side panel DOM is mounted
    const id = setTimeout(() => setDomReady(true), 650);
    return () => {
      clearTimeout(id);
      setDomReady(false);
    };
  }, [tourOpen, location.pathname]);

  // Define all potential steps; targets are resolved later
  const allSteps = useMemo(() => {
    const byId = (id) => document.getElementById(id) || null;
    const role = user?.role || "ANON";
    const addIf = (cond, step) => (cond ? step : null);
    // Ordered sequence: Header -> Sidebar item -> Page tour (repeat)
    const header = [
      {
        id: "header-search",
        title: "Global search",
        description:
          "Find incidents instantly from anywhere using the header search.",
        target: () => byId("tour-header-search"),
        placement: "bottom",
      },
      {
        id: "header-notifications",
        title: "Notifications",
        description:
          "Open your notifications to see updates and mark them as read.",
        target: () => byId("tour-header-bell"),
        placement: "bottom",
        navigateTo: "/notifications",
        goToGroup: "notifications",
      },
      {
        id: "header-theme",
        title: "Theme switch",
        description: "Toggle between light and dark themes.",
        target: () => byId("tour-header-theme"),
        placement: "bottom",
      },
      {
        id: "header-help",
        title: "Help Center",
        description: "Access FAQs, guides, and support.",
        target: () => byId("tour-header-help"),
        placement: "bottom",
      },
      {
        id: "header-changelog",
        title: "What's New",
        description: "See the latest changes and updates to the system.",
        target: () => byId("tour-header-changelog"),
        placement: "left",
      },
      {
        id: "header-profile",
        title: "Your profile",
        description: "Open your profile and settings from here.",
        target: () => byId("tour-header-profile"),
        placement: "left",
        navigateTo: "/profilepage",
        goToGroup: "profile",
      },
    ];

    const sidebarIntro = [
      {
        id: "sidebar-nav",
        title: "Sidebar navigation",
        description:
          "Navigate across Dashboard, Incident Panel, Case List, Chat, Analytics, and Users (based on role).",
        target: () => byId("tour-sidebar-menu"),
        placement: "right",
      },
    ];

    const dashboardNav = [
      {
      id: "sidebar-dashboard",
      title: "Dashboard",
      description: "Home view with KPIs and charts.",
      target: () => byId("tour-sidebar-dashboard"),
      placement: "right",
      navigateTo: "/",
      goToGroup: "dashboard",
      },
      // Dashboard page specifics
      {
      id: "dashboard-filters",
      title: "Dashboard filters",
      description: "Filter analytics by date range or year.",
      target: () => byId("tour-dashboard-filters"),
      placement: "bottom",
      group: "dashboard",
      },
      {
      id: "dashboard-overview",
      title: "Overview cards",
      description: "Key metrics of your incidents at a glance.",
      target: () => byId("tour-dashboard-overview"),
      placement: "bottom",
      group: "dashboard",
      },
      {
      id: "dashboard-overview-total",
      title: "Total Cases",
      description: "Total number of cases in the system.",
      target: () => byId("tour-dashboard-overview-total"),
      placement: "top",
      group: "dashboard",
      },
      {
      id: "dashboard-overview-pending",
      title: "Pending / Under Review",
      description: "Cases awaiting action or review.",
      target: () => byId("tour-dashboard-overview-pending"),
      placement: "top",
      group: "dashboard",
      },
      {
      id: "dashboard-overview-inprogress",
      title: "In Progress",
      description: "Cases currently being worked on.",
      target: () => byId("tour-dashboard-overview-inprogress"),
      placement: "top",
      group: "dashboard",
      },
      {
      id: "dashboard-overview-closed",
      title: "Closed",
      description: "Cases that have been resolved and closed.",
      target: () => byId("tour-dashboard-overview-closed"),
      placement: "top",
      group: "dashboard",
      },
      addIf(
      ["HIGHER_MANAGER", "SUPER_USER"].includes(role),
      {
        id: "dashboard-mttr",
        title: "Mean Time to Resolution",
        description: "Shows the average time taken to resolve incidents.",
        target: () => byId("dashboard-mean-time-to-resolution"),
        placement: "bottom",
        group: "dashboard",
      }
      ),
      addIf(
      ["HIGHER_MANAGER", "SUPER_USER"].includes(role),
      {
        id: "dashboard-top-assets",
        title: "Top Affected Assets",
        description: "Displays assets most frequently impacted by incidents.",
        target: () => byId("dashboard-top-affected-asset"),
        placement: "bottom",
        group: "dashboard",
      }
      ),
      addIf(
      ["HIGHER_MANAGER", "SUPER_USER"].includes(role),
      {
        id: "dashboard-attempt-rate",
        title: "Attempt Rate",
        description: "Shows the rate of attempted incidents over time.",
        target: () => byId("dashboard-attempt-rate"),
        placement: "bottom",
        group: "dashboard",
      }
      ),
      {
      id: "dashboard-charts",
      title: "Charts",
      description: "Visual breakdown by status, severity, and type.",
      target: () => byId("tour-dashboard-charts"),
      placement: "top",
      group: "dashboard",
      },
      {
      id: "dashboard-charts-status",
      title: "Incident Trends chart",
      description: "See the distribution of cases by their current status.",
      target: () => byId("tour-dashboard-charts-status"),
      placement: "top",
      group: "dashboard",
      },
      {
      id: "dashboard-charts-severity",
      title: "Severity Distribution chart",
      description: "See the distribution of cases by their severity level.",
      target: () => byId("tour-dashboard-charts-severity"),
      placement: "top",
      group: "dashboard",
      },
      {
      id: "dashboard-charts-type",
      title: "Attack Types chart",
      description: "See the distribution of cases by their incident type.",
      target: () => byId("tour-dashboard-charts-type"),
      placement: "top",
      group: "dashboard",
      },
      {
      id: "attack-origin-map",
      title: "Attack Origin Map",
      description: "See which countries most attacks originate from.",
      target: () => byId("tour-attack-origin-map"),
      placement: "top",
      group: "dashboard",
      },
      {
      id: "attack-origin-canvas",
      title: "Interactive world map",
      description:
        "Hover to view country-level counts. Top countries are highlighted.",
      target: () => byId("tour-attack-origin-map-canvas"),
      placement: "top",
      group: "dashboard",
      },
      {
      id: "attack-origin-top-list",
      title: "Top attack origins",
      description:
        "Quick summary of the top origin countries with percentages.",
      target: () => byId("tour-top-attack-origins"),
      placement: "left",
      group: "dashboard",
      },
    ];

    const incidentNav = addIf(
      role !== "HIGHER_MANAGER",
      [
        {
          id: "sidebar-incident-panel",
          title: "Incident Panel",
          description: "Work queues with role-based tabs.",
          target: () => byId("tour-sidebar-incident-panel"),
          placement: "right",
          navigateTo: "/incident-panel",
          goToGroup: "incident",
        },
        // Incident page specifics
        addIf(role !== "HIGHER_MANAGER", {
          id: "incident-search",
          title: "Incident search",
          description: "Search within the incident panel list.",
          target: () => byId("tour-incident-search"),
          placement: "left",
          group: "incident",
        }),
        addIf(["SOC_ANALYST", "IR_ADMIN"].includes(role), {
          id: "incident-create",
          title: "Create case",
          description: "Open the form to create a new case.",
          target: () => byId("tour-incident-create"),
          placement: "bottom",
          group: "incident",
        }),
          addIf(["SOC_ANALYST"].includes(role), {
          id: "incident-create-defacement",
          title: "Create Defacement case",
          description: "Quickly create a Defacement case using this button.",
          target: () => byId("tour-incident-create-defacement"),
          placement: "bottom",
          group: "incident",
        }),
        addIf(!["HIGHER_MANAGER", "SUPER_USER"].includes(role),{
          id: "incident-tabs",
          title: "Role tabs",
          description:
            "Switch between role-based queues like New, Rejected, Returned, etc.",
          target: () => byId("tour-incident-tabs"),
          placement: "bottom",
          group: "incident",
        }),
        addIf(role !== "HIGHER_MANAGER", {
          id: "incident-table",
          title: "Incident table",
          description: "Main working list. Click a row to view details or act.",
          target: () => byId("tour-incident-table"),
          placement: "top",
          group: "incident",
        }),
      ].filter(Boolean)
    );

    const caseListNav = [
      {
        id: "sidebar-case-list",
        title: "Case List",
        description: "Browse cases by status with counts.",
        target: () => byId("tour-sidebar-case-list"),
        placement: "right",
        navigateTo: "/incident-list",
        goToGroup: "case-list",
      },
      // Case List page specifics
      {
        id: "case-search",
        title: "Search cases",
        description: "Quickly find cases by typing keywords.",
        target: () => byId("tour-case-search"),
        placement: "bottom",
        group: "case-list",
      },
       addIf(role !== "HIGHER_MANAGER", 
              {
        id: "case-orderby",
        title: "Order by",
        description: "Sort cases by creation or update date.",
        target: () => byId("tour-case-orderby"),
        placement: "bottom",
        group: "case-list",
      },),
      
   addIf(role !== "HIGHER_MANAGER", 
            {
        id: "case-orderdirection",
        title: "Order direction",
        description: "Toggle ascending or descending order.",
        target: () => byId("tour-case-orderdirection"),
        placement: "bottom",
        group: "case-list",
      },),
   
      {
        id: "case-filters-toggle",
        title: "Open filters",
        description:
          "Toggle filters for advanced narrowing by date, severity, type, and more.",
        target: () => byId("tour-case-filters-toggle"),
        placement: "left",
        group: "case-list",
      },

      {
        id: "case-filters",
        title: "Advanced filters",
        description: "Use filters to narrow down the case list.",
        target: () => byId("tour-case-filters"),
        placement: "bottom",
        group: "case-list",
      },
      addIf(
        ["SUPER_USER", "SOC_ADMIN", "IR_ADMIN", "HIGHER_MANAGER"].includes(
          role
        ),
        {
          id: "case-export",
          title: "Export",
          description: "Export incident list data.",
          target: () => byId("tour-case-export"),
          placement: "left",
          group: "case-list",
        }
      ),
      {
        id: "case-table",
        title: "Case table",
        description: "This table updates in real time based on your filters.",
        target: () => byId("tour-case-table"),
        placement: "top",
        group: "case-list",
      },
      // Case List submenu items (role-specific)
      {
        id: "case-all",
        title: "All Cases",
        description: "All cases across statuses.",
        target: () => byId("tour-case-item-all"),
        placement: "right",
        // navigateTo: "/incident-list/all",
        goToGroup: "case-list",
      },
      addIf(["SOC_ANALYST", "SOC_ADMIN"].includes(role), {
        id: "case-in-progress",
        title: "In Progress",
        description: "Active cases being worked on.",
        target: () => byId("tour-case-item-in-progress"),
        placement: "right",
        // navigateTo: "/incident-list/in-progress",
        goToGroup: "case-list",
      }),
      addIf(
        ["SOC_ANALYST", "SOC_ADMIN", "IR_ADMIN", "IR_ANALYST"].includes(role),
        {
          id: "case-completed",
          title: "Completed",
          description: "Finished cases.",
          target: () => byId("tour-case-item-completed"),
          placement: "right",
          // navigateTo: "/incident-list/completed",
          goToGroup: "case-list",
        }
      ),
      addIf(
        ["SOC_ANALYST", "SOC_ADMIN", "IR_ADMIN", "IR_ANALYST"].includes(role),
        {
          id: "case-attempt",
          title: "Attempt",
          description: "List attempted intrusions.",
          target: () => byId("tour-case-item-attempt"),
          placement: "right",
          // navigateTo: "/incident-list/attempt",
          goToGroup: "case-list",
        }
      ),
      addIf(
        ["SOC_ANALYST", "SOC_ADMIN", "IR_ADMIN", "IR_ANALYST"].includes(role),
        {
          id: "case-rejected",
          title: "Rejected",
          description: "Cases rejected at review.",
          target: () => byId("tour-case-item-rejected"),
          placement: "right",
          // navigateTo: "/incident-list/rejected",
          goToGroup: "case-list",
        }
      ),
      addIf(["IR_ADMIN", "IR_ANALYST"].includes(role), {
        id: "case-report-submitted",
        title: "Report Submitted",
        description: "Awaiting finalization or closure.",
        target: () => byId("tour-case-item-report-submitted"),
        placement: "right",
        // navigateTo: "/incident-list/report-submitted",
        goToGroup: "case-list",
      }),
      addIf(["IR_ADMIN"].includes(role), {
        id: "case-assigned",
        title: "Assigned",
        description: "Cases assigned to analysts.",
        target: () => byId("tour-case-item-assigned"),
        placement: "right",
        // navigateTo: "/incident-list/assigned",
        goToGroup: "case-list",
      }),
      addIf(["SOC_ANALYST"].includes(role), {
        id: "case-under-review",
        title: "Under Review",
        description: "Waiting for SOC Admin review.",
        target: () => byId("tour-case-item-under-review"),
        placement: "right",
        // navigateTo: "/incident-list/under-review",
        goToGroup: "case-list",
      }),
    ].filter(Boolean);

    const archiveNav = [
      {
        id: "sidebar-archive",
        title: "Archive",
        description: "Access archived incidents.",
        target: () => byId("tour-sidebar-archive"),
        placement: "right",
        navigateTo: "/archive",
        goToGroup: "archive",
      },
      {
        id: "archive-search",
        title: "Search archived incidents",
        description: "Find an archived incident by name or ID.",
        target: () => byId("tour-archive-search"),
        placement: "bottom",
        group: "archive",
      },
      {
        id: "archive-orderby",
        title: "Order by",
        description: "Sort archived incidents by creation or update date.",
        target: () => byId("tour-archive-orderby"),
        placement: "bottom",
        group: "archive",
      },
      {
        id: "archive-orderdirection",
        title: "Order direction",
        description: "Toggle ascending or descending order.",
        target: () => byId("tour-archive-orderdirection"),
        placement: "bottom",
        group: "archive",
      },
      {
        id: "archive-filters-toggle",
        title: "Open filters",
        description: "Reveal filters to narrow archived incidents.",
        target: () => byId("tour-archive-filters-toggle"),
        placement: "left",
        group: "archive",
      },

      {
        id: "archive-filters",
        title: "Archive filters",
        description:
          "Filter archived incidents by date, severity, status, creator, and more.",
        target: () => byId("tour-archive-filters"),
        placement: "bottom",
        group: "archive",
      },
      addIf(
        ["SUPER_USER", "SOC_ADMIN", "IR_ADMIN", "HIGHER_MANAGER"].includes(
          role
        ),
        {
          id: "archive-export",
          title: "Export",
          description: "Export archived incidents.",
          target: () => byId("tour-archive-export"),
          placement: "left",
          group: "archive",
        }
      ),
      {
        id: "archive-table",
        title: "Archive table",
        description: "All archived incidents appear here.",
        target: () => byId("tour-archive-table"),
        placement: "top",
        group: "archive",
      },
    ].filter(Boolean);

    const chatNav = [
      {
        id: "sidebar-chat",
        title: "Chat",
        description: "Team communication with unread badges.",
        target: () => byId("tour-sidebar-chat"),
        placement: "right",
        navigateTo: "/chat-page",
        goToGroup: "chat",
      },
      {
        id: "chat-page",
        title: "Chat page",
        description: "Collaborate and discuss incident details with your team.",
        target: () => byId("tour-chat"),
        placement: "top",
        group: "chat",
      },
    ];

    const analyticsNav = addIf(
      ["HIGHER_MANAGER", "SOC_ADMIN", "IR_ADMIN"].includes(role),
      [
        {
          id: "sidebar-analytics",
          title: "Analytics & Report",
          description: "Advanced analytics and export options.",
          target: () => byId("tour-sidebar-analytics"),
          placement: "right",
          navigateTo: "/analytics",
          goToGroup: "analytics",
        },
        {
          id: "analytics-filters",
          title: "Analytics filters",
          description: "Adjust filters for analytics and exports.",
          target: () => byId("tour-analytics-filters"),
          placement: "bottom",
          group: "analytics",
        },
        {
          id: "analytics-tabs",
          title: "Analytics tabs",
          description: "Overview, Trends, Performance, and Workload analytics.",
          target: () => byId("tour-analytics-tabs"),
          placement: "top",
          group: "analytics",
        },
      ]
    );

    const usersNav = addIf(["SOC_ADMIN", "IR_ADMIN"].includes(role), [
      {
        id: "sidebar-users",
        title: "Users",
        description: "Manage users and roles.",
        target: () => byId("tour-sidebar-users"),
        placement: "right",
        navigateTo: "/users",
        goToGroup: "users",
      },
      {
        id: "users-table",
        title: "User management",
        description:
          "Admins can manage users here: create, deactivate, and more.",
        target: () => byId("tour-users-table"),
        placement: "bottom",
        group: "users",
      },
      {
        id: "users-create",
        title: "Create user",
        description: "Open the dialog to add a new user (admin roles only).",
        target: () => byId("tour-users-create"),
        placement: "left",
        group: "users",
      },
    ]);

    // Feedback Management (SUPER_USER only)
    const feedbackNav = addIf(["SUPER_USER"].includes(role), [
      {
        id: "sidebar-feedback-management",
        title: "Feedback Management",
        description: "Analyze and manage user feedback from website and in-app surveys.",
        target: () => byId("tour-sidebar-feedback-management"),
        placement: "right",
        navigateTo: "/feedback-management",
        goToGroup: "feedback",
      },
      {
        id: "feedback-title",
        title: "Feedback overview",
        description: "This page aggregates feedback and user satisfaction to give you actionable insights.",
        target: () => byId("tour-feedback-header"),
        placement: "bottom",
        group: "feedback",
      },
      {
        id: "feedback-filters",
        title: "Filters",
        description: "Filter feedback by time period, category, and rating to refine insights.",
        target: () => byId("tour-feedback-filters"),
        placement: "bottom",
        group: "feedback",
      },
      {
        id: "feedback-tabs",
        title: "Tabs",
        description: "Use these tabs to switch between Dashboard overview, Feedback, and Satisfaction responses.",
        target: () => byId("tour-feedback-tab-label-dashboard") || byId("tour-feedback-tabs"),
        placement: "bottom",
        group: "feedback",
      },
      {
        id: "feedback-overview-cards",
        title: "Key metrics",
        description: "Quick KPIs: totals and averages across feedback and satisfaction.",
        target: () => byId("tour-feedback-dashboard") || byId("tour-feedback-overview-total-website"),
        placement: "top",
        group: "feedback",
      },
      {
        id: "feedback-overview-total-website",
        title: "Total Feedback",
        description: "Total number of feedback entries.",
        target: () => byId("tour-feedback-overview-total-website"),
        placement: "top",
        group: "feedback",
      },
      {
        id: "feedback-overview-satisfaction-responses",
        title: "Satisfaction Responses",
        description: "Total number of in-app satisfaction responses.",
        target: () => byId("tour-feedback-overview-satisfaction-responses"),
        placement: "top",
        group: "feedback",
      },
      {
        id: "feedback-overview-avg-website-rating",
        title: "Avg Feedback Rating",
        description: "Average rating from feedback (out of 5).",
        target: () => byId("tour-feedback-overview-avg-website-rating"),
        placement: "top",
        group: "feedback",
      },
      {
        id: "feedback-overview-avg-satisfaction-rating",
        title: "Avg Satisfaction Rating",
        description: "Average rating from satisfaction surveys (out of 5).",
        target: () => byId("tour-feedback-overview-avg-satisfaction-rating"),
        placement: "top",
        group: "feedback",
      },
      {
        id: "feedback-charts",
        title: "Charts",
        description: "Category and rating breakdowns visually summarize your feedback.",
        target: () => byId("tour-feedback-charts"),
        placement: "top",
        group: "feedback",
      },
      {
        id: "feedback-category-breakdown",
        title: "Category breakdown",
        description: "See which feedback categories occur most often.",
        target: () => byId("tour-feedback-category-breakdown"),
        placement: "left",
        group: "feedback",
      },
      {
        id: "feedback-recent-activity",
        title: "Recent activity",
        description: "Latest feedback items appear here for quick triage.",
        target: () => byId("tour-feedback-recent-activity"),
        placement: "left",
        group: "feedback",
      },
      {
        id: "feedback-website-ratings",
        title: "Feedback ratings",
        description: "Distribution of ratings submitted from feedback.",
        target: () => byId("tour-feedback-website-ratings"),
        placement: "top",
        group: "feedback",
      },
      {
        id: "feedback-insights",
        title: "Quick Insights",
        description: "Key trends like recent activity and top categories.",
        target: () => byId("tour-feedback-insights"),
        placement: "left",
        group: "feedback",
      },
      // Switch to Website tab and point to the table
      {
        id: "feedback-tab-website",
        title: "Feedback tab",
        description: "Click this tab to view raw Feedback records.",
        target: () => byId("tour-feedback-tab-label-website") || byId("tour-feedback-tabs"),
        placement: "bottom",
        group: "feedback",
      },
      {
        id: "feedback-website-table",
        title: "Feedback table",
        description: "Browse, expand, and export feedback entries.",
        target: () => byId("tour-feedback-website-table"),
        placement: "top",
        group: "feedback",
      },
      // Switch to Satisfaction tab and point to the table
      {
        id: "feedback-tab-satisfaction",
        title: "Satisfaction tab",
        description: "Click this tab to view user satisfaction responses.",
        target: () => byId("tour-feedback-tab-label-satisfaction") || byId("tour-feedback-tabs"),
        placement: "bottom",
        group: "feedback",
      },
      {
        id: "feedback-satisfaction-table",
        title: "Satisfaction table",
        description: "Detailed satisfaction ratings with comments and dates.",
        target: () => byId("tour-feedback-satisfaction-table"),
        placement: "bottom",
        group: "feedback",
      },
    ]);

    // Notifications page (navigates via header bell)
    const notificationsNav = [
      {
        id: "notification-card-total",
        title: "Total count",
        description: "See the total number of notifications.",
        target: () => byId("tour-notification-card-total"),
        placement: "bottom",
        group: "notifications",
      },
      {
        id: "notification-card-unread",
        title: "Unread count",
        description: "See how many notifications are unread.",
        target: () => byId("tour-notification-card-unread"),
        placement: "bottom",
        group: "notifications",
      },
      {
        id: "notification-tabs",
        title: "All vs Unread",
        description: "Switch between all and only unread notifications.",
        target: () => byId("tour-notification-tabs"),
        placement: "bottom",
        group: "notifications",
      },
      {
        id: "notification-groupby",
        title: "Grouping",
        description: "Group notifications by date, user, or priority.",
        target: () => byId("tour-notification-groupby"),
        placement: "left",
        group: "notifications",
      },
      {
        id: "notification-list",
        title: "Notification feed",
        description: "Click to mark as read or open related incidents.",
        target: () => byId("tour-notification-list"),
        placement: "top",
        group: "notifications",
      },
      {
        id: "notification-pagination",
        title: "Pagination",
        description: "Navigate between pages of notifications.",
        target: () => byId("tour-notification-pagination"),
        placement: "top",
        group: "notifications",
      },
    ];

    // Profile page (navigates via header avatar)
    const profileNav = [
      {
        id: "profile-avatar",
        title: "Avatar & photo",
        description: "Update your profile photo here.",
        target: () => byId("tour-profile-avatar-section"),
        placement: "bottom",
        group: "profile",
      },
      {
        id: "profile-general",
        title: "General info",
        description: "View your basic account and role details.",
        target: () => byId("tour-profile-general-btn"),
        placement: "right",
        group: "profile",
      },
      {
        id: "profile-edit",
        title: "Edit profile",
        description: "Update personal information like name and contact.",
        target: () => byId("tour-profile-edit-btn"),
        placement: "right",
        group: "profile",
      },
      {
        id: "profile-password",
        title: "Change password",
        description: "Rotate your password regularly for better security.",
        target: () => byId("tour-profile-password-btn"),
        placement: "right",
        group: "profile",
      },
      {
        id: "profile-content",
        title: "Details panel",
        description: "The main content shows the selected section.",
        target: () => byId("tour-profile-content"),
        placement: "left",
        group: "profile",
      },
    ];

    // Feedback and logout at the bottom of sidebar
    const footerBits = [
      {
        id: "feedback-toggle",
        title: "Share feedback",
        description:
          "Open the feedback assistant to report a bug or request a feature.",
        target: () => byId("tour-feedback-chatbot-toggle"),
        placement: "left",
      },
      {
        id: "sidebar-logout",
        title: "Logout",
        description: "Sign out from the system safely.",
        target: () => byId("tour-sidebar-logout"),
        placement: "right",
      },
    ];

    const [
      headerSearch,
      headerNotifications,
      headerTheme,
      headerHelp,
      headerChangelog,
      headerProfile,
    ] = header;

    const stepsAll = [
      headerSearch,
      headerNotifications,
      ...notificationsNav,
      headerTheme,
      headerHelp,
      headerChangelog,
      headerProfile,
      ...profileNav,
      ...sidebarIntro,
      ...dashboardNav,
      ...(incidentNav || []),
      ...caseListNav,
      ...archiveNav,
      ...chatNav,
      ...(analyticsNav || []),
      ...(usersNav || []),
      ...(feedbackNav || []),
      ...footerBits,
    ].filter(Boolean);

    return stepsAll;
  }, [user?.role]);

  // Map groups to their navigate targets using the sidebar items
  const groupToPath = useMemo(() => {
    const map = {};
    for (const s of allSteps) {
      if (s.goToGroup && s.navigateTo) {
        if (!(s.goToGroup in map)) {
          map[s.goToGroup] = s.navigateTo; // keep the first path defined for a group
        }
      }
    }
    return map;
  }, [allSteps]);

  // pathToGroup no longer needed since we always start from first step on open

  // Lock in the concrete steps once when the tour opens and the DOM is ready
  useEffect(() => {
    if (!tourOpen || !domReady) {
      // Hide tour until we have stable steps
      setActiveSteps([]);
      // Reset current index until DOM is ready
      setCurrentIdx(0);
      return;
    }
    const concrete = allSteps || [];
    setActiveSteps(concrete);
    // Try to keep the current step by id when steps change
    const desiredId = pendingNextStepIdRef.current || currentStepIdRef.current;
    const desiredGroup = pendingGoToGroupRef.current;
    if (desiredId) {
      const nextIndex = concrete.findIndex((s) => s.id === desiredId);
      if (nextIndex >= 0) {
        setCurrentIdx(nextIndex);
        pendingNextStepIdRef.current = null;
        pendingGoToGroupRef.current = null;
        return;
      }
    }
    if (desiredGroup) {
      const idx = concrete.findIndex((s) => s.group === desiredGroup);
      if (idx >= 0) {
        setCurrentIdx(idx);
        pendingGoToGroupRef.current = null;
        return;
      }
    }
    // Only on initial open, start from the very first step
    if (!initializedRef.current) {
      setCurrentIdx(0);
      initializedRef.current = true;
    }
    // Do not update again while the tour is open to avoid shaking
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tourOpen, domReady]);

  // Prefer-reduced-motion aware scroll behavior
  const scrollOptions = useMemo(() => {
    let prefersReduced = false;
    try {
      prefersReduced =
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      /* noop */
    }
    return {
      behavior: prefersReduced ? "auto" : "smooth",
      block: "nearest",
      inline: "center",
    };
  }, []);

  // Accessibility: focus the current target when step changes
  useEffect(() => {
    if (!tourOpen || !domReady) return;
    const step = activeSteps[currentIdx];
    if (!step || typeof step.target !== "function") return;
    const el = step.target();
    if (!el || typeof el.focus !== "function") return;
    requestAnimationFrame(() => {
      try {
        // Ensure focusable temporarily
        if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
        el.focus({ preventScroll: true });
      } catch {
        /* ignore */
      }
    });
  }, [tourOpen, domReady, activeSteps, currentIdx]);

  const handleChange = useCallback(
    (nextIdx) => {
      const prevIdx = currentIdx;
      const prevStep = activeSteps[prevIdx];
      const nextStep = activeSteps[nextIdx];
      // Record current step id
      if (prevStep?.id) currentStepIdRef.current = prevStep.id;

      // If moving forward and the previous step indicates navigation, do it before showing the next step
      if (
        nextIdx > prevIdx &&
        prevStep?.navigateTo &&
        location.pathname !== prevStep.navigateTo
      ) {
        const targetNextId = nextStep?.id ?? null;
        pendingNextStepIdRef.current = targetNextId;
        if (prevStep.goToGroup)
          pendingGoToGroupRef.current = prevStep.goToGroup;
        if (targetNextId) {
          currentStepIdRef.current = targetNextId;
        }
        // Trigger route change; domReady will flip and re-calc steps
        navigate(prevStep.navigateTo);
        return; // Wait for domReady effect to set index by id
      }

      // If moving backward to a step that belongs to a different page, try to navigate there first
      if (nextIdx < prevIdx && nextStep) {
        const targetGroup = nextStep.group;
        if (
          targetGroup &&
          groupToPath[targetGroup] &&
          location.pathname !== groupToPath[targetGroup]
        ) {
          pendingGoToGroupRef.current = targetGroup;
          navigate(groupToPath[targetGroup]);
          return;
        }
        if (nextStep.navigateTo && location.pathname !== nextStep.navigateTo) {
          navigate(nextStep.navigateTo);
          return;
        }

        // Backward prep for dynamic containers that might be collapsed
        if (nextStep.id === "case-filters") {
          const container = document.getElementById("tour-case-filters");
          if (!container) {
            document.getElementById("tour-case-filters-toggle")?.click();
            pendingNextStepIdRef.current = "case-filters";
            setDomReady(false);
            setTimeout(() => setDomReady(true), 150);
            return;
          }
        }
        if (nextStep.id === "archive-filters") {
          const container = document.getElementById("tour-archive-filters");
          if (!container) {
            document.getElementById("tour-archive-filters-toggle")?.click();
            pendingNextStepIdRef.current = "archive-filters";
            setDomReady(false);
            setTimeout(() => setDomReady(true), 150);
            return;
          }
        }

        // Backward: ensure correct Feedback tab for the target step
        if (nextStep.group === "feedback") {
          const ensureTabForStep = (id) => {
            // Map steps to tabs
            const isDashboard = [
              "feedback-tabs",
              "feedback-charts",
              "feedback-category-breakdown",
              "feedback-recent-activity",
              "feedback-website-ratings",
              "feedback-insights",
              "feedback-title",
              "feedback-filters",
              "feedback-overview-cards",
              "feedback-overview-total-website",
              "feedback-overview-satisfaction-responses",
              "feedback-overview-avg-website-rating",
              "feedback-overview-avg-satisfaction-rating",
            ].includes(id);
            const isWebsite = [
              "feedback-tab-website",
              "feedback-website-table",
            ].includes(id);
            const isSatisfaction = [
              "feedback-tab-satisfaction",
              "feedback-satisfaction-table",
            ].includes(id);

            if (isDashboard) {
              document.getElementById("tour-feedback-tab-label-dashboard")?.click();
            } else if (isWebsite) {
              document.getElementById("tour-feedback-tab-label-website")?.click();
            } else if (isSatisfaction) {
              document.getElementById("tour-feedback-tab-label-satisfaction")?.click();
            } else {
              return false; // no tab action
            }
            pendingNextStepIdRef.current = id;
            setDomReady(false);
            setTimeout(() => setDomReady(true), 150);
            return true;
          };

          if (ensureTabForStep(nextStep.id)) return;
        }
      }

      // UI preparation for dynamic elements (open panels)
      if (prevStep?.id === "case-filters-toggle") {
        const btn = document.getElementById("tour-case-filters-toggle");
        btn?.click();
        pendingNextStepIdRef.current = "case-filters";
        // Force steps recomputation so the filter container target exists
        setDomReady(false);
        setTimeout(() => setDomReady(true), 150);
        return;
      }
      if (prevStep?.id === "archive-filters-toggle") {
        const btn = document.getElementById("tour-archive-filters-toggle");
        btn?.click();
        pendingNextStepIdRef.current = "archive-filters";
        setDomReady(false);
        setTimeout(() => setDomReady(true), 150);
        return;
      }

      // Profile section activations so the content panel shows the exact section
      if (nextIdx > prevIdx && prevStep?.id === "profile-general") {
        document.getElementById("tour-profile-general-btn")?.click();
      }
      if (nextIdx > prevIdx && prevStep?.id === "profile-edit") {
        document.getElementById("tour-profile-edit-btn")?.click();
      }
      if (nextIdx > prevIdx && prevStep?.id === "profile-password") {
        document.getElementById("tour-profile-password-btn")?.click();
      }

      // Forward: Feedback tab switching to ensure correct content is visible
      if (nextIdx > prevIdx && prevStep?.id === "feedback-tabs") {
        // After tabs overview, ensure dashboard tab active by clicking its label if needed
        document.getElementById("tour-feedback-tab-label-dashboard")?.click();
      }
      if (nextIdx > prevIdx && prevStep?.id === "feedback-website-ratings") {
        // Only switch to Website tab if the NEXT step is website related
        if (nextStep?.id === "feedback-tab-website" || nextStep?.id === "feedback-website-table") {
          document.getElementById("tour-feedback-tab-label-website")?.click();
          if (nextStep?.id === "feedback-website-table") {
            pendingNextStepIdRef.current = "feedback-website-table";
            setDomReady(false);
            setTimeout(() => setDomReady(true), 150);
            return;
          }
        }
      }
      if (nextIdx > prevIdx && prevStep?.id === "feedback-website-table") {
        // Only switch to Satisfaction tab if the NEXT step is the satisfaction table
        if (nextStep?.id === "feedback-satisfaction-table") {
          document.getElementById("tour-feedback-tab-label-satisfaction")?.click();
          pendingNextStepIdRef.current = "feedback-satisfaction-table";
          setDomReady(false);
          setTimeout(() => setDomReady(true), 150);
          return;
        }
      }

      // General guard: if the next step is within feedback group, ensure tab before moving
      if (nextStep?.group === "feedback") {
        const ensureTabForStep = (id) => {
          const isDashboard = [
            "feedback-tabs",
            "feedback-charts",
            "feedback-category-breakdown",
            "feedback-recent-activity",
            "feedback-website-ratings",
            "feedback-insights",
            "feedback-title",
            "feedback-filters",
            "feedback-overview-cards",
            "feedback-overview-total-website",
            "feedback-overview-satisfaction-responses",
            "feedback-overview-avg-website-rating",
            "feedback-overview-avg-satisfaction-rating",
          ].includes(id);
          const isWebsite = [
            "feedback-tab-website",
            "feedback-website-table",
          ].includes(id);
          const isSatisfaction = [
            "feedback-tab-satisfaction",
            "feedback-satisfaction-table",
          ].includes(id);

          if (isDashboard) {
            document.getElementById("tour-feedback-tab-label-dashboard")?.click();
          } else if (isWebsite) {
            document.getElementById("tour-feedback-tab-label-website")?.click();
          } else if (isSatisfaction) {
            document.getElementById("tour-feedback-tab-label-satisfaction")?.click();
          } else {
            return false;
          }
          pendingNextStepIdRef.current = id;
          setDomReady(false);
          setTimeout(() => setDomReady(true), 150);
          return true;
        };

        if (ensureTabForStep(nextStep.id)) return;
      }

      // Otherwise simply move
      setCurrentIdx(nextIdx);
      if (nextStep?.id) currentStepIdRef.current = nextStep.id;
    },
    [currentIdx, activeSteps, location.pathname, groupToPath, navigate]
  );

  return (
    <Tour
      open={tourOpen}
      onClose={() => endTour('skipped')}
      onFinish={() => endTour('completed')}
      steps={domReady ? activeSteps : []}
      current={currentIdx}
      onChange={handleChange}
      mask={{ style: { borderRadius: 8, transition: "none" } }}
      gap={8}
      arrow
      zIndex={3000}
      rootClassName="guidance-tour"
      scrollIntoViewOptions={scrollOptions}
      indicatorsRender={(current, total) => (
        <div className="tour-number-indicator">
          {current + 1} / {total}
        </div>
      )}
    />
  );
};

export default ProductTour;
