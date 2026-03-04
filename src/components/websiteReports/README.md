# Website Reports Dashboard

This component provides a comprehensive dashboard for viewing and managing incident reports from external website sources.

## Features

### Report Types
- **Personal Incident Reports**: Individual user reports about security incidents
- **Organizational Incident Reports**: Reports from organizations about security breaches
- **COP (Child Online Protection) Reports**: Reports related to child safety online

### Dashboard Capabilities
- **Multi-tab Interface**: Switch between different report types
- **Advanced Filtering**: Filter by status, impact level, date range, and search text
- **Statistics Overview**: Real-time statistics cards showing report counts
- **Detailed View**: Modal popup with comprehensive report details
- **Responsive Design**: Works on desktop, tablet, and mobile devices
- **Dark/Light Theme**: Supports both theme modes

### API Integration
The component integrates with external APIs to fetch incident reports:

- `fetchPersonalReports()` - Personal incident reports
- `fetchOrganizationalReports()` - Organizational incident reports  
- `fetchCOPReports()` - Child Online Protection reports

## Setup

### Environment Variables
Create a `.env` file in the frontend root with:
```
REACT_APP_WEBSITE_REPORTS_API_KEY=your-api-key-here
```

### API Configuration
Update the API base URL in `src/services/websiteReportsApi.js`:
```javascript
const API_BASE_URL = 'https://your-external-api-domain.com';
```

## Usage

### For Super Users Only
This feature is restricted to users with `SUPER_USER` role. The sidebar menu item "Website Reports" will only appear for authorized users.

### Navigation
Access via: `/website-reports`

### Data Structure

#### Personal Reports
- Reporter information (name, email, phone, address)
- Attack type and system functions affected
- Impact level and incident description
- Status tracking and timestamps

#### Organizational Reports  
- Organization details (name, type, job title)
- Reporter contact information
- Number of affected systems
- Attack type and impact assessment

#### COP Reports
- Incident type (cyberbullying, inappropriate content, grooming, etc.)
- Platform information (Facebook, TikTok, Instagram, etc.)
- Victim age range and relationship to reporter
- Suspect information and evidence URLs

## Components

### Main Components
- `WebsiteReports.jsx` - Main dashboard component
- `ReportDetailContent` - Modal content for detailed report view

### Services
- `websiteReportsApi.js` - API service layer with mock data fallback

### Styling
- `WebsiteReports.css` - Component-specific styles
- Responsive design with mobile-first approach
- Dark/light theme support

## Mock Data
The component includes comprehensive mock data for development and testing when the external API is not available.

## Future Enhancements
- Export functionality for reports
- Real-time updates via WebSocket
- Advanced analytics and reporting
- Bulk actions for report management
- Integration with internal incident management system