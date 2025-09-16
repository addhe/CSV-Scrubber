
import type { EmployeeData } from '../types';

export function convertToCSV(data: EmployeeData[]): string {
  if (data.length === 0) {
    return '';
  }

  const headers = Object.keys(data[0]);
  const headerString = headers.join(',');
  
  const rows = data.map(obj => {
    return headers.map(header => {
      // Type assertion to allow indexing with a string
      const key = header as keyof EmployeeData;
      let value = obj[key];
      
      // Handle null or undefined values
      if (value === null || value === undefined) {
        return '';
      }
      
      let strValue = String(value);
      
      // Escape quotes and handle values with commas
      if (strValue.includes('"') || strValue.includes(',')) {
        strValue = `"${strValue.replace(/"/g, '""')}"`;
      }
      
      return strValue;
    }).join(',');
  });

  return [headerString, ...rows].join('\n');
}

export function downloadCSV(csvString: string, filename: string): void {
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }
}
