import React from 'react';

interface CitationChipProps {
  label: string;
  onClick?: () => void;
}

function getFileIcon(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase();
  const icons: Record<string, string> = {
    docx: '📄',
    doc: '📄',
    pdf: '📕',
    xlsx: '📊',
    xls: '📊',
    pptx: '📊',
    md: '📝',
    figma: '🎨',
  };
  return icons[ext || ''] || '📎';
}

export default function CitationChip({ label, onClick }: CitationChipProps) {
  return (
    <button className="citation-chip" onClick={onClick}>
      <span>{getFileIcon(label)}</span>
      <span>{label}</span>
    </button>
  );
}
