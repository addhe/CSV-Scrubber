
import React, { useState, useCallback } from 'react';
import { processCsvRows } from './services/geminiService';
import type { EmployeeData } from './types';
import { convertToCSV, downloadCSV } from './utils/csvHelper';

// --- Helper Components defined outside the main App component ---

const UploadIcon: React.FC = () => (
  <svg className="w-10 h-10 mb-4 text-gray-500 dark:text-gray-400" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 20 16">
    <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 13h3a3 3 0 0 0 0-6h-.025A5.56 5.56 0 0 0 16 6.5 5.5 5.5 0 0 0 5.207 5.021C5.137 5.017 5.071 5 5 5a4 4 0 0 0 0 8h2.167M10 15V6m0 0L8 8m2-2 2 2" />
  </svg>
);

const Spinner: React.FC = () => (
  <div role="status" className="flex items-center justify-center space-x-2">
    <svg className="w-8 h-8 text-gray-200 animate-spin dark:text-gray-600 fill-blue-600" viewBox="0 0 100 101" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z" fill="currentColor" />
      <path d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0492C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z" fill="currentFill" />
    </svg>
    <span className="sr-only">Loading...</span>
  </div>
);


export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [processedData, setProcessedData] = useState<EmployeeData[] | null>(null);
  const [processingErrors, setProcessingErrors] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [processedCount, setProcessedCount] = useState<number>(0);
  const [totalCount, setTotalCount] = useState<number>(0);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      // Rely on extension only to be robust across browsers and test environments
      if (!selectedFile.name.toLowerCase().endsWith('.csv')) {
        setErrorMessage('Invalid file type. Please upload a .csv file.');
        setFile(null);
        return;
      }
      setFile(selectedFile);
      setErrorMessage(null);
      setProcessedData(null);
      setProcessingErrors([]);
    }
  };

  const handleProcessFile = useCallback(async () => {
    if (!file) {
      setErrorMessage('Please select a file first.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setProcessedData(null);
    setProcessingErrors([]);
    setProcessedCount(0);

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const text = e.target?.result as string;
        const rows = text.split('\n').filter(row => row.trim() !== '');
        setTotalCount(rows.length);

        const { successfulResults, failedResults } = await processCsvRows(rows, (count) => {
          setProcessedCount(count);
        });
        
        setProcessedData(successfulResults);
        setProcessingErrors(failedResults.map(f => f.error));
      } catch (error) {
        const message = error instanceof Error ? error.message : "An unknown error occurred during processing.";
        setErrorMessage(message);
      } finally {
        setIsLoading(false);
      }
    };
    reader.onerror = () => {
        setErrorMessage("Failed to read file.");
        setIsLoading(false);
    }
    reader.readAsText(file);
  }, [file]);

  const handleDownload = () => {
    if (processedData) {
      const csvString = convertToCSV(processedData);
      downloadCSV(csvString, 'cleaned_employee_data.csv');
    }
  };

  const resetState = () => {
    setFile(null);
    setProcessedData(null);
    setProcessingErrors([]);
    setIsLoading(false);
    setErrorMessage(null);
    setProcessedCount(0);
    setTotalCount(0);
  };

  return (
    <div className="min-h-screen text-gray-800 dark:text-gray-200 flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 font-sans">
      <div className="w-full max-w-4xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 dark:text-white">AI Employee CSV Cleaner</h1>
          <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">Upload, Clean, and Standardize Employee Data with Gemini</p>
        </header>

        <main className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-6 sm:p-8 transition-all duration-300">
          {errorMessage && (
            <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-6 rounded-md" role="alert">
              <p className="font-bold">Error</p>
              <p>{errorMessage}</p>
            </div>
          )}

          {!processedData && !isLoading && (
            <div className="flex flex-col items-center justify-center w-full">
              <label htmlFor="dropzone-file" className="flex flex-col items-center justify-center w-full h-64 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 dark:hover:bg-bray-800 dark:bg-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:hover:border-gray-500 dark:hover:bg-gray-600">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <UploadIcon />
                  <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">
                    <span className="font-semibold">Click to upload</span> or drag and drop
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">CSV files only</p>
                  {file && <p className="mt-4 text-sm font-medium text-green-600 dark:text-green-400">Selected: {file.name}</p>}
                </div>
                <input id="dropzone-file" type="file" className="hidden" onChange={handleFileChange} />
              </label>
              <button
                onClick={handleProcessFile}
                disabled={!file || isLoading}
                className="mt-6 px-8 py-3 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-75 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors duration-300"
              >
                Process File
              </button>
            </div>
          )}
          
          {isLoading && (
            <div className="flex flex-col items-center justify-center h-64">
              <Spinner />
              <p className="mt-4 text-lg font-medium text-gray-600 dark:text-gray-300">Processing... please wait.</p>
              <p className="text-gray-500 dark:text-gray-400">This may take a few moments.</p>
              {totalCount > 0 && (
                <div className="w-full max-w-md mt-4">
                  <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
                    <div 
                      className="bg-blue-600 h-2.5 rounded-full transition-all duration-300 ease-in-out" 
                      style={{ width: `${(processedCount / totalCount) * 100}%` }}
                      role="progressbar"
                      aria-valuenow={processedCount}
                      aria-valuemin={0}
                      aria-valuemax={totalCount}
                      aria-label="Processing progress"
                    ></div>
                  </div>
                  <p className="mt-2 text-sm text-center text-gray-500 dark:text-gray-400">{processedCount} / {totalCount} rows processed.</p>
                </div>
              )}
            </div>
          )}

          {processedData && (
            <div>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Processing Complete</h2>
                <div className="space-x-2">
                    <button onClick={handleDownload} className="px-5 py-2 bg-green-600 text-white font-semibold rounded-lg shadow-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-75 transition-colors duration-300">
                      Download CSV
                    </button>
                    <button onClick={resetState} className="px-5 py-2 bg-gray-500 text-white font-semibold rounded-lg shadow-md hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-opacity-75 transition-colors duration-300">
                      Process Another
                    </button>
                </div>
              </div>
              
              <div className="bg-blue-100 border-l-4 border-blue-500 text-blue-800 p-4 rounded-md mb-4">
                <p>Successfully processed {processedData.length} rows. Found {processingErrors.length} errors.</p>
              </div>

              <h3 className="text-xl font-semibold mb-2 text-gray-800 dark:text-gray-100">Preview (First 10 Rows)</h3>
              <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-700">
                    <tr>
                      {Object.keys(processedData[0] || {}).map((header) => (
                        <th key={header} scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          {header.replace(/_/g, ' ')}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {processedData.slice(0, 10).map((row, index) => (
                      <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-600/50">
                        {Object.values(row).map((value, i) => (
                          <td key={i} className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">
                            {value === null ? <span className="text-gray-400 dark:text-gray-500">N/A</span> : String(value)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              
              {processingErrors.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-xl font-semibold mb-2 text-red-600 dark:text-red-400">Processing Errors</h3>
                  <div className="h-40 overflow-y-auto bg-gray-100 dark:bg-gray-900 rounded-md p-3 border border-gray-300 dark:border-gray-600">
                    <ul className="list-disc list-inside space-y-1">
                    {processingErrors.slice(0,20).map((error, index) => (
                      <li key={index} className="text-sm text-red-700 dark:text-red-400 font-mono">{error}</li>
                    ))}
                    </ul>
                    {processingErrors.length > 20 && <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">... and {processingErrors.length - 20} more errors.</p>}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
