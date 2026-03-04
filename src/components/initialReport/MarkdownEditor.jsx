import React, { useState, useEffect } from 'react';
import { Input, Button, Tooltip, Space, Divider } from 'antd';
import { 
  BoldOutlined, 
  ItalicOutlined,
  OrderedListOutlined,
  UnorderedListOutlined,
  LinkOutlined,
  PictureOutlined,
  CodeOutlined
} from '@ant-design/icons';


const { TextArea } = Input;

// Utility function to convert HTML to plain text
const stripHtmlTags = (html) => {
  if (!html) return '';
  // Create a temporary DOM element
  const tempElement = document.createElement('div');
  tempElement.innerHTML = html;
  // Return the text content
  return tempElement.textContent || tempElement.innerText || '';
};

const MarkdownEditor = ({ form, isDarkMode, fieldName, value, onChange, placeholder }) => {
  const [markdownValue, setMarkdownValue] = useState(value || '');

  useEffect(() => {
    setMarkdownValue(value || '');
  }, [value]);

  const handleChange = (e) => {
    const newValue = e.target.value;
    setMarkdownValue(newValue);
    if (onChange) {
      onChange(newValue);
    }
  };

  const insertMarkdown = (syntax) => {
    const textarea = document.querySelector(`textarea[data-field="${fieldName}"]`);
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = markdownValue.substring(start, end);
    let newText = '';

    switch (syntax) {
      case 'bold':
        newText = `**${selectedText || 'bold text'}**`;
        break;
      case 'italic':
        newText = `*${selectedText || 'italic text'}*`;
        break;
      case 'heading':
        newText = `## ${selectedText || 'Heading'}`;
        break;
      case 'link':
        newText = `[${selectedText || 'link text'}](url)`;
        break;
      case 'image':
        newText = `![${selectedText || 'alt text'}](image-url)`;
        break;
      case 'code':
        newText = `\`${selectedText || 'code'}\``;
        break;
      case 'ul':
        newText = `- ${selectedText || 'list item'}`;
        break;
      case 'ol':
        newText = `1. ${selectedText || 'list item'}`;
        break;
      default:
        return;
    }

    const newValue = markdownValue.substring(0, start) + newText + markdownValue.substring(end);
    setMarkdownValue(newValue);
    if (onChange) {
      onChange(newValue);
    }
  };

  return (
    <div className="markdown-editor">
      {/* Toolbar */}
      <div style={{ 
        marginBottom: '8px', 
        padding: '8px',
        backgroundColor: isDarkMode ? '#1a1a1a' : '#f5f5f5',
        borderRadius: '4px',
        border: `1px solid ${isDarkMode ? '#444' : '#d9d9d9'}`
      }}>
        <Space size="small">
          <Tooltip title="Bold">
            <Button size="small" icon={<BoldOutlined />} onClick={() => insertMarkdown('bold')} />
          </Tooltip>
          <Tooltip title="Italic">
            <Button size="small" icon={<ItalicOutlined />} onClick={() => insertMarkdown('italic')} />
          </Tooltip>
          <Tooltip title="Heading">
            <Button size="small" onClick={() => insertMarkdown('heading')}>H</Button>
          </Tooltip>
          <Divider type="vertical" style={{ margin: '0 4px' }} />
          <Tooltip title="Unordered List">
            <Button size="small" icon={<UnorderedListOutlined />} onClick={() => insertMarkdown('ul')} />
          </Tooltip>
          <Tooltip title="Ordered List">
            <Button size="small" icon={<OrderedListOutlined />} onClick={() => insertMarkdown('ol')} />
          </Tooltip>
          <Divider type="vertical" style={{ margin: '0 4px' }} />
          <Tooltip title="Link">
            <Button size="small" icon={<LinkOutlined />} onClick={() => insertMarkdown('link')} />
          </Tooltip>
          <Tooltip title="Image">
            <Button size="small" icon={<PictureOutlined />} onClick={() => insertMarkdown('image')} />
          </Tooltip>
          <Tooltip title="Code">
            <Button size="small" icon={<CodeOutlined />} onClick={() => insertMarkdown('code')} />
          </Tooltip>
        </Space>
      </div>

      {/* Editor Content */}
      <TextArea
        data-field={fieldName}
        value={markdownValue}
        onChange={handleChange}
        placeholder={placeholder}
        style={{
          backgroundColor: isDarkMode ? '#2a2a2a' : '#ffffff',
          color: isDarkMode ? '#d0d0d0' : '#000000',
          borderColor: isDarkMode ? '#444' : '#d9d9d9',
          minHeight: '300px',
          maxHeight: '500px',
          overflowY: 'auto'
        }}
      />
    </div>
  );
};

export default MarkdownEditor;