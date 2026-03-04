import React, { useState } from 'react';
import { Button, message } from 'antd';
import { FilePdfOutlined } from '@ant-design/icons';
import { generateReportPDF } from '../../utils/pdfGenerator';

const PDFDownloadButton = ({ 
  reportData, 
  reportType = 'final', 
  buttonText = 'Download PDF',
  size = 'default',
  type = 'default',
  disabled = false 
}) => {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownload = async () => {
    if (!reportData) {
      message.error('No report data available');
      return;
    }

    try {
      setIsGenerating(true);
      await generateReportPDF(reportData, reportType);
      message.success('PDF generated successfully!');
    } catch (error) {
      console.error('Error generating PDF:', error);
      message.error('Failed to generate PDF');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Button
      type={type}
      size={size}
      icon={<FilePdfOutlined />}
      onClick={handleDownload}
      loading={isGenerating}
      disabled={disabled || !reportData}
    >
      {buttonText}
    </Button>
  );
};

export default PDFDownloadButton;