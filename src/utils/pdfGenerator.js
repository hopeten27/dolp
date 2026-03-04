import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import insaLogo from '../assets/insa-logo.png';
import reportCover from '../assets/report_cover.png';

export const generateReportPDF = async (reportData, reportType = 'final') => {
  try {
    const pdf = new jsPDF('p', 'mm', 'a4');

    // Add cover page
    await addCoverPage(pdf, reportData, reportType);

    // Add new page for table of contents
    pdf.addPage();
    await addPageHeader(pdf, 2, 0, reportData);
    addTableOfContents(pdf, reportType, reportData);

    // Add new page for content
    pdf.addPage();
    await addPageHeader(pdf, 3, 0, reportData);

    let yPosition = 60;

    // Add sections
    const sections = getSections(reportType, reportData);
    let sectionNumber = 1;

    for (const section of sections) {
      const content = reportType === 'attempt-initial'
        ? reportData.sections?.[section.key]
        : reportData[section.key];
      if (content && content.trim()) {
        // Check if we need a new page
        if (yPosition > 240) {
          pdf.addPage();
          await addPageHeader(pdf, pdf.internal.getNumberOfPages(), 0, reportData);
          yPosition = 60;
        }

        // Section title with number
        pdf.setFontSize(12);
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(44, 62, 80);
        pdf.text(`${sectionNumber}. ${section.title.toUpperCase()}`, 20, yPosition);
        sectionNumber++;
        yPosition += 8;

        // Section content with formatting (images are handled within the content)
        yPosition = await addFormattedContent(pdf, content, yPosition);
        yPosition += 10;
      }
    }

    // Update headers with correct total pages
    const totalPages = pdf.internal.getNumberOfPages();
    for (let i = 2; i <= totalPages; i++) {
      pdf.setPage(i);
      await addPageHeader(pdf, i, totalPages, reportData);
      addPageFooter(pdf);
    }

    // Download PDF
    const incidentId = reportData.incident?.incident_id || `INC-${String(reportData.incident?.id || 0).padStart(6, '0')}`;
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const filename = `${reportType.charAt(0).toUpperCase() + reportType.slice(1)}_Report_${incidentId}_${dateStr}.pdf`;
    pdf.save(filename);

  } catch (error) {
    console.error('Error generating PDF:', error);
    throw new Error('Failed to generate PDF');
  }
};

const loadImage = (src) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      resolve(canvas.toDataURL('image/jpeg', 0.9));
    };
    img.onerror = reject;
    img.src = src;
  });
};

const addCoverPage = async (pdf, reportData, reportType) => {
  // INSA Logo (top center)
  try {
    const insaLogoData = await loadImage(insaLogo);
    pdf.addImage(insaLogoData, 'PNG', 85, 25, 40, 30, undefined, 'MEDIUM');
  } catch (error) {
    pdf.setFontSize(8);
    pdf.setTextColor(128, 128, 128);
    pdf.text('[INSA LOGO]', 105, 40, { align: 'center' });
  }

  // Organization header
  pdf.setFontSize(16);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(0, 0, 0);
  pdf.text('Information Network Security Administration', 105, 70, { align: 'center' });

  pdf.setFontSize(14);
  pdf.text('(INSA)', 105, 85, { align: 'center' });

  // Report type (always displayed)
  pdf.setFontSize(18);
  pdf.setFont('helvetica', 'bold');
  const reportTypeText = reportType === 'final'
    ? 'FINAL INCIDENT REPORT'
    : reportType === 'attempt-initial'
      ? 'ATTEMPT INITIAL REPORT'
      : 'INITIAL INCIDENT REPORT';
  pdf.text(reportTypeText, 105, 105, { align: 'center' });

  // Custom title (if available)
  let titleY = 120;
  if (reportData.title && reportData.title.trim()) {
    const customTitle = stripHtml(reportData.title).trim();
    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'normal');

    // Wrap custom title text if too long
    const titleLines = pdf.splitTextToSize(customTitle, 160);

    titleLines.forEach((line, index) => {
      pdf.text(line, 105, titleY + (index * 8), { align: 'center' });
    });

    titleY += (titleLines.length * 8) + 10;
  }

  // Adjust logo position based on title height
  const logoY = titleY + 10;

  // Organization Logo (center) - positioned based on title height
  try {
    const reportCoverData = await loadImage(reportCover);
    pdf.addImage(reportCoverData, 'PNG', 60, logoY, 90, 70, undefined, 'MEDIUM');
  } catch (error) {
    pdf.setFontSize(8);
    pdf.setTextColor(128, 128, 128);
    pdf.text('[ORGANIZATION LOGO]', 105, logoY + 35, { align: 'center' });
  }

  // Date and location (bottom right)
  pdf.setFontSize(10);
  pdf.setTextColor(0, 0, 0);
  const now = new Date();
  const dateStr = now.toLocaleString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Africa/Addis_Ababa'
  }) + ' EAT, ' + now.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  pdf.text(`DATE: ${dateStr}`, 190, 260, { align: 'right' });
  pdf.text('Addis Ababa, Ethiopia', 190, 270, { align: 'right' });
};

const addPageHeader = async (pdf, pageNum, totalPages, reportData) => {
  // Header table border
  pdf.setLineWidth(1);
  pdf.setDrawColor(0, 0, 0);
  pdf.rect(15, 10, 180, 25);

  // Column dividers
  pdf.line(45, 10, 45, 35); // First column divider
  pdf.line(165, 10, 165, 35); // Second column divider
  pdf.line(165, 22.5, 195, 22.5); // Third column row divider
  pdf.line(180, 22.5, 180, 35); // Third column column divider

  // Column 1: Logo
  try {
    const insaLogoData = await loadImage(insaLogo);
    pdf.addImage(insaLogoData, 'PNG', 20, 12, 20, 20, undefined, 'FAST');
  } catch (error) {
    pdf.setFontSize(6);
    pdf.text('LOGO', 30, 22.5, { align: 'center' });
  }

  // Column 2: Company Name and Title
  pdf.setFontSize(8);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Company Name:', 47, 15);
  pdf.setFontSize(7);
  pdf.setFont('helvetica', 'normal');
  // Skip Amharic text as jsPDF doesn't support it
  // pdf.text('የኢንፎርሜሽን መረብ ደህንነት አስተዳደር', 47, 18);
  pdf.text('INFORMATION NETWORK SECURITY ADMINISTRATION', 47, 21);

  pdf.setFontSize(8);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Title:', 47, 26);
  pdf.setFontSize(7);
  pdf.setFont('helvetica', 'normal');
  pdf.text('CYBER-ATTACK ANALYSIS REPORT FORM', 47, 30);

  // Column 3: Document info
  const incidentId = reportData?.incident?.id || 1;
  const docNo = `INSA/CAR/${String(incidentId).padStart(4, '0')}`;
  const issueNo = `${new Date().getFullYear()}-${String(incidentId).padStart(3, '0')}`;

  pdf.setFontSize(7);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Document No.:', 167, 15);
  pdf.setFont('helvetica', 'normal');
  pdf.text(docNo, 167, 18);

  pdf.setFont('helvetica', 'bold');
  pdf.text('Issue No.', 167, 27);
  pdf.text('Page No.:', 182, 27);
  pdf.setFont('helvetica', 'normal');
  pdf.text(issueNo, 167, 31);
  pdf.text(`Page ${pageNum} of ${totalPages || 4}`, 182, 31);
};

const addPageFooter = (pdf) => {
  // Empty footer
};

const addIncidentInfoTable = (pdf, reportData, yPos) => {
  // Table title
  pdf.setFontSize(12);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(44, 62, 80);
  pdf.text('INCIDENT INFORMATION', 20, yPos);
  yPos += 10;

  // Table data
  const incidentId = reportData.incident?.incident_id || `INC-${String(reportData.incident?.id || 0).padStart(6, '0')}`;
  const tableData = [
    ['Incident ID', incidentId],
    ['Alert Name', reportData.incident?.alert_name || 'N/A'],
    ['Status', reportData.incident?.status || 'N/A'],
    ['Severity', reportData.incident?.severity || 'N/A'],
    ['Source IP', reportData.incident?.source_ip || 'N/A'],
    ['Destination IP', reportData.incident?.destination_ip || 'N/A'],
    ['Attack Type', reportData.incident?.attack_type || 'N/A'],
    ['Created', reportData.incident?.created_at ? new Date(reportData.incident.created_at).toLocaleString() : 'N/A']
  ];

  // Draw table
  pdf.setFontSize(10);
  pdf.setTextColor(0, 0, 0);

  tableData.forEach((row, index) => {
    const rowY = yPos + (index * 8);

    // Background for label column
    pdf.setFillColor(236, 240, 241);
    pdf.rect(20, rowY - 3, 50, 8, 'F');

    // Table borders
    pdf.setLineWidth(0.5);
    pdf.setDrawColor(0, 0, 0);
    pdf.rect(20, rowY - 3, 50, 8);
    pdf.rect(70, rowY - 3, 110, 8);

    // Text
    pdf.setFont('helvetica', 'bold');
    pdf.text(row[0], 22, rowY + 2);
    pdf.setFont('helvetica', 'normal');
    pdf.text(row[1], 72, rowY + 2);
  });

  return yPos + (tableData.length * 8) + 5;
};

const stripHtml = (html) => {
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || '';
};

const addFormattedContent = async (pdf, content, yPosition) => {
  // Check if content contains HTML tags
  const containsHtml = /<[^>]*>/g.test(content);

  if (containsHtml) {
    // Use html2canvas for rich text
    try {
      const container = document.createElement('div');
      container.style.position = 'absolute';
      container.style.left = '-9999px';
      container.style.width = '600px';
      container.style.backgroundColor = 'white';
      container.style.padding = '10px';
      container.style.fontFamily = 'Arial, sans-serif';
      container.style.fontSize = '14px';
      container.style.lineHeight = '1.4';
      container.innerHTML = content;
      document.body.appendChild(container);

      const canvas = await html2canvas(container, {
        scale: 1.5,
        useCORS: true,
        backgroundColor: '#ffffff'
      });

      document.body.removeChild(container);

      const imgData = canvas.toDataURL('image/jpeg', 0.9);
      const imgWidth = 170;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      if (yPosition + imgHeight > 270) {
        pdf.addPage();
        await addPageHeader(pdf, pdf.internal.getNumberOfPages());
        yPosition = 60;
      }

      pdf.addImage(imgData, 'JPEG', 20, yPosition, imgWidth, imgHeight);
      return yPosition + imgHeight + 5;

    } catch (error) {
      console.error('Error rendering rich text:', error);
      return addPlainText(pdf, stripHtml(content), yPosition);
    }
  } else {
    // Convert markdown to HTML then render
    const htmlContent = convertMarkdownToHtml(content);

    try {
      const container = document.createElement('div');
      container.style.position = 'absolute';
      container.style.left = '-9999px';
      container.style.width = '600px';
      container.style.backgroundColor = 'white';
      container.style.padding = '10px';
      container.style.fontFamily = 'Arial, sans-serif';
      container.style.fontSize = '14px';
      container.style.lineHeight = '1.4';
      container.innerHTML = htmlContent;
      document.body.appendChild(container);

      const canvas = await html2canvas(container, {
        scale: 1.5,
        useCORS: true,
        backgroundColor: '#ffffff'
      });

      document.body.removeChild(container);

      const imgData = canvas.toDataURL('image/jpeg', 0.9);
      const imgWidth = 170;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      if (yPosition + imgHeight > 270) {
        pdf.addPage();
        await addPageHeader(pdf, pdf.internal.getNumberOfPages());
        yPosition = 60;
      }

      pdf.addImage(imgData, 'JPEG', 20, yPosition, imgWidth, imgHeight);
      return yPosition + imgHeight + 5;

    } catch (error) {
      console.error('Error rendering markdown:', error);
      return addPlainText(pdf, content, yPosition);
    }
  }
};

const processHtmlContent = async (pdf, html, yPosition) => {
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${html}</div>`, 'text/html');
  const elements = doc.body.firstChild.childNodes;

  for (const element of elements) {
    if (yPosition > 270) {
      pdf.addPage();
      await addPageHeader(pdf, pdf.internal.getNumberOfPages());
      yPosition = 60;
    }
    yPosition = await processHtmlElement(pdf, element, yPosition);
  }

  return yPosition;
};

const processHtmlElement = async (pdf, element, yPosition) => {
  if (element.nodeType === Node.TEXT_NODE) {
    const text = element.textContent.trim();
    if (text) {
      return addPlainText(pdf, text, yPosition);
    }
    return yPosition;
  }

  const tagName = element.tagName?.toLowerCase();
  let text = element.textContent.trim();

  if (!text) return yPosition;

  switch (tagName) {
    case 'h1':
    case 'h2':
    case 'h3':
      pdf.setFontSize(tagName === 'h1' ? 14 : tagName === 'h2' ? 12 : 11);
      pdf.setFont('helvetica', 'bold');
      break;
    case 'strong':
    case 'b':
      pdf.setFont('helvetica', 'bold');
      break;
    case 'em':
    case 'i':
      pdf.setFont('helvetica', 'italic');
      break;
    case 'p':
    case 'div':
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      break;
    case 'li':
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      text = '• ' + text;
      break;
    default:
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
  }

  const lines = pdf.splitTextToSize(text, 170);
  for (const line of lines) {
    if (yPosition > 270) {
      pdf.addPage();
      await addPageHeader(pdf, pdf.internal.getNumberOfPages());
      yPosition = 60;
    }
    pdf.text(line, 20, yPosition);
    yPosition += 5;
  }

  // Reset to normal after special formatting
  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'normal');

  return yPosition + 3;
};

const processMarkdownContent = async (pdf, markdown, yPosition) => {
  const lines = markdown.split('\n');

  for (const line of lines) {
    if (yPosition > 270) {
      pdf.addPage();
      await addPageHeader(pdf, pdf.internal.getNumberOfPages());
      yPosition = 60;
    }
    yPosition = await processMarkdownLine(pdf, line, yPosition);
  }

  return yPosition;
};

const processMarkdownLine = async (pdf, line, yPosition) => {
  const trimmed = line.trim();
  if (!trimmed) return yPosition + 3;

  // Headers
  if (trimmed.startsWith('###')) {
    pdf.setFontSize(11);
    pdf.setFont('helvetica', 'bold');
    pdf.text(trimmed.replace(/^###\s*/, ''), 20, yPosition);
    yPosition += 6;
  } else if (trimmed.startsWith('##')) {
    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'bold');
    pdf.text(trimmed.replace(/^##\s*/, ''), 20, yPosition);
    yPosition += 6;
  } else if (trimmed.startsWith('#')) {
    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'bold');
    pdf.text(trimmed.replace(/^#\s*/, ''), 20, yPosition);
    yPosition += 6;
  }
  // Lists
  else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'normal');
    pdf.text('• ' + trimmed.substring(2), 25, yPosition);
    yPosition += 5;
  }
  // Bold text
  else if (trimmed.includes('**')) {
    const text = trimmed.replace(/\*\*(.*?)\*\*/g, '$1');
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    const lines = pdf.splitTextToSize(text, 170);
    for (const textLine of lines) {
      pdf.text(textLine, 20, yPosition);
      yPosition += 5;
    }
  }
  // Regular text
  else {
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'normal');
    const lines = pdf.splitTextToSize(trimmed, 170);
    for (const textLine of lines) {
      pdf.text(textLine, 20, yPosition);
      yPosition += 5;
    }
  }

  // Reset to normal
  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'normal');

  return yPosition;
};

const convertMarkdownToHtml = (markdown) => {
  let html = markdown;

  // Convert tables
  html = html.replace(/(\|.*\|\n)(\|[-\s\|]*\|\n)((\|.*\|\n?)*)/g, (match, header, separator, body) => {
    const headerCells = header.split('|').filter(cell => cell.trim()).map(cell => `<th>${cell.trim()}</th>`).join('');
    const bodyRows = body.split('\n').filter(row => row.includes('|')).map(row => {
      const cells = row.split('|').filter(cell => cell.trim()).map(cell => `<td>${cell.trim()}</td>`).join('');
      return `<tr>${cells}</tr>`;
    }).join('');
    return `<table border="1" style="border-collapse: collapse; width: 100%; margin: 10px 0;"><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table>`;
  });

  // Convert other markdown elements
  return html
    .replace(/^### (.*$)/gim, '<h3>$1</h3>')
    .replace(/^## (.*$)/gim, '<h2>$1</h2>')
    .replace(/^# (.*$)/gim, '<h1>$1</h1>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code style="background-color: #f0f0f0; padding: 2px 4px; border-radius: 3px;">$1</code>')
    .replace(/---(.*?)---/g, '<u>$1</u>')
    .replace(/^---$/gm, '<hr style="border: 1px solid #ccc; margin: 10px 0;">')
    .replace(/^\* (.*$)/gim, '<li>$1</li>')
    .replace(/^- (.*$)/gim, '<li>$1</li>')
    .replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>')
    .replace(/\n/g, '<br>');
};

const addPlainText = (pdf, text, yPosition) => {
  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(0, 0, 0);

  const lines = pdf.splitTextToSize(text, 170);
  for (const line of lines) {
    pdf.text(line, 20, yPosition);
    yPosition += 5;
  }

  return yPosition + 3;
};

const extractImages = (html) => {
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  const images = tmp.querySelectorAll('img');
  return Array.from(images).map(img => ({
    src: img.src,
    alt: img.alt || 'Image'
  }));
};

const addImageToPdf = async (pdf, src, yPosition, maxWidth = 170) => {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        // Calculate dimensions
        const aspectRatio = img.width / img.height;
        let width = Math.min(maxWidth, img.width * 0.264583); // px to mm
        let height = width / aspectRatio;

        // Limit height to prevent overflow
        if (height > 100) {
          height = 100;
          width = height * aspectRatio;
        }

        // Set canvas size
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);

        // Add to PDF
        const imgData = canvas.toDataURL('image/jpeg', 0.85);
        pdf.addImage(imgData, 'JPEG', 20, yPosition, width, height);
        resolve(yPosition + height + 5);
      } catch (error) {
        console.error('Error adding image:', error);
        resolve(yPosition);
      }
    };
    img.onerror = () => resolve(yPosition);
    img.src = src;
  });
};

const addTableOfContents = (pdf, reportType, reportData) => {
  let yPosition = 70;

  // Title
  pdf.setFontSize(16);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(0, 0, 0);
  pdf.text('TABLE OF CONTENTS', 105, yPosition, { align: 'center' });
  yPosition += 20;

  // TOC entries - only show sections with content
  const allSections = getSections(reportType, reportData);
  const tocEntries = [];
  let pageNum = 4;
  let sectionNumber = 1;

  allSections.forEach((section, index) => {
    const content = reportType === 'attempt-initial'
      ? reportData.sections?.[section.key]
      : reportData[section.key];
    if (content && content.trim()) {
      tocEntries.push([`${sectionNumber}.`, section.title, pageNum.toString()]);
      sectionNumber++;
      pageNum++;
    }
  });

  pdf.setFontSize(11);
  pdf.setFont('helvetica', 'normal');

  tocEntries.forEach(([number, title, page]) => {
    pdf.text(number, 25, yPosition);
    pdf.text(title, 40, yPosition);

    // Add dots between title and page number
    const titleWidth = pdf.getTextWidth(title);
    const dotsStart = 35 + titleWidth + 5;
    const dotsEnd = 175;
    const dotWidth = pdf.getTextWidth('.');
    const numDots = Math.floor((dotsEnd - dotsStart) / dotWidth);
    const dots = '.'.repeat(numDots);

    pdf.text(dots, dotsStart, yPosition);
    pdf.text(page, 180, yPosition, { align: 'right' });
    yPosition += 8;
  });
};

const getSections = (reportType, reportData = {}) => {
  if (reportType === 'attempt-initial') {
    // For attempt reports, use dynamic sections from reportData
    if (reportData.sections) {
      return Object.keys(reportData.sections).map(key => ({
        key,
        title: key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
      }));
    }
    return [];
  }

  return reportType === 'final' ? [
    { key: 'executive_summary', title: 'Executive Summary' },
    { key: 'introduction', title: 'Introduction' },
    { key: 'activities_done', title: 'Activities Done' },
    { key: 'findings', title: 'Findings' },
    { key: 'impact', title: 'Impact' },
    { key: 'analysis', title: 'Analysis' },
    { key: 'conclusion', title: 'Conclusion' },
    { key: 'recommendations', title: 'Recommendations' },
    { key: 'iocs', title: 'Indicators of Compromise (IOCs)' },
    { key: 'references', title: 'References' }
  ] : [
    { key: 'incident_overview', title: 'Incident Overview' },
    { key: 'system_info', title: 'System Information' },
    { key: 'nature_of_attack', title: 'Nature of Attack' },
    { key: 'initial_assessment', title: 'Initial Assessment' },
    { key: 'action_plan', title: 'Action Plan' },
    { key: 'initial_mitigation', title: 'Initial Mitigation' },
    { key: 'duration', title: 'Duration' },
    { key: 'impact', title: 'Impact' },
    { key: 'actions_taken', title: 'Actions Taken' }
  ];
};