// Fix: Explicitly import `expect` to resolve type conflicts with jest-dom matchers.
import { jest, expect } from '@jest/globals';
import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
// Fix: Import jest-dom to extend Jest's expect with DOM matchers.
import '@testing-library/jest-dom';
import App from './App';
import { processCsvRows } from './services/geminiService';
import { convertToCSV, downloadCSV } from './utils/csvHelper';
import type { EmployeeData } from './types';

// Mock the service and helper modules
jest.mock('./services/geminiService');
jest.mock('./utils/csvHelper');

// Fix: Cast mocked functions to a more specific type to resolve TS errors.
const mockProcessCsvRows = processCsvRows as jest.MockedFunction<typeof processCsvRows>;
const mockConvertToCSV = convertToCSV as jest.MockedFunction<typeof convertToCSV>;
const mockDownloadCSV = downloadCSV as jest.MockedFunction<typeof downloadCSV>;

const mockSuccessData: EmployeeData[] = [
  { 'branch/group': 'Main', nomor_induk_karyawan: '123', nama: 'John Doe', nik: '1111222233334444', nomor_rekening_bank: '9876' },
  { 'branch/group': 'West', nomor_induk_karyawan: '124', nama: 'Jane Smith', nik: '5555666677778888', nomor_rekening_bank: '5432' },
];

describe('App Component', () => {
  beforeEach(() => {
    // Reset mocks before each test
    mockProcessCsvRows.mockClear();
    mockConvertToCSV.mockClear();
    mockDownloadCSV.mockClear();
    // Restore any spied functions
    jest.restoreAllMocks();
  });

  test('renders initial state correctly', () => {
    render(<App />);
    expect(screen.getByText('AI Employee CSV Cleaner')).toBeInTheDocument();
    expect(screen.getByText(/Click to upload/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Process File/ })).toBeDisabled();
  });

  test('enables process button when a valid CSV file is selected', async () => {
    render(<App />);
    const file = new File(['header1,header2\nrow1,row2'], 'test.csv', { type: 'text/csv' });
    const input = screen.getByLabelText(/Click to upload/);

    await userEvent.upload(input, file);

    expect(screen.getByText('Selected: test.csv')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Process File/ })).toBeEnabled();
  });

  test('shows an error message for invalid file type', async () => {
    render(<App />);
    const file = new File(['content'], 'test.png', { type: 'image/png' });
    const input = screen.getByLabelText(/Click to upload/);

    await userEvent.upload(input, file);

    expect(await screen.findByText('Invalid file type. Please upload a .csv file.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Process File/ })).toBeDisabled();
  });

  test('processes a file, shows loading state, and displays results', async () => {
    mockProcessCsvRows.mockResolvedValue({
      successfulResults: mockSuccessData,
      failedResults: [],
    });

    render(<App />);
    const file = new File(['...'], 'employees.csv', { type: 'text/csv' });
    const input = screen.getByLabelText(/Click to upload/);
    await userEvent.upload(input, file);

    const processButton = screen.getByRole('button', { name: /Process File/ });
    fireEvent.click(processButton);

    // Check for loading state
    expect(await screen.findByText(/Processing... please wait./)).toBeInTheDocument();
    
    // Check for results after loading
    await waitFor(() => {
        expect(screen.getByText('Processing Complete')).toBeInTheDocument();
    });
    
    expect(screen.getByText(/Successfully processed 2 rows/)).toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument(); // Check for data in table
    expect(screen.getByRole('button', { name: /Download CSV/ })).toBeInTheDocument();
  });

  test('displays progress bar and count during processing', async () => {
    // A mock that updates progress over time
    mockProcessCsvRows.mockImplementation(async (rows, onProgress) => {
      if (onProgress) {
        for (let i = 1; i <= rows.length; i++) {
          onProgress(i);
          // short delay to allow for re-render and assertion
          await new Promise(r => setTimeout(r, 10));
        }
      }
      return { successfulResults: mockSuccessData, failedResults: [] };
    });

    render(<App />);
    const file = new File(['user1,data1\nuser2,data2'], 'employees.csv', { type: 'text/csv' });
    const input = screen.getByLabelText(/Click to upload/);
    await userEvent.upload(input, file);

    fireEvent.click(screen.getByRole('button', { name: /Process File/ }));

    // Wait for the progress bar to appear.
    const progressbar = await screen.findByRole('progressbar', {name: "Processing progress"});
    expect(progressbar).toBeInTheDocument();
    expect(progressbar).toHaveAttribute('aria-valuemax', '2'); // From file content

    // Check intermediate state
    await waitFor(() => {
      expect(screen.getByText('1 / 2 rows processed.')).toBeInTheDocument();
      expect(progressbar).toHaveAttribute('aria-valuenow', '1');
      expect(progressbar).toHaveStyle('width: 50%');
    });

    // Check final state
    await waitFor(() => {
      expect(screen.getByText('2 / 2 rows processed.')).toBeInTheDocument();
      expect(progressbar).toHaveAttribute('aria-valuenow', '2');
      expect(progressbar).toHaveStyle('width: 100%');
    });
    
    // Check that it moves to the final screen
    await waitFor(() => {
      expect(screen.getByText('Processing Complete')).toBeInTheDocument();
    });
  });

  test('displays errors when processing fails for some rows', async () => {
    mockProcessCsvRows.mockResolvedValue({
      successfulResults: [mockSuccessData[0]],
      failedResults: [{ originalRow: 'bad row', error: 'AI Error: Something went wrong' }],
    });

    render(<App />);
    const file = new File(['...'], 'mixed_data.csv', { type: 'text/csv' });
    const input = screen.getByLabelText(/Click to upload/);
    await userEvent.upload(input, file);

    fireEvent.click(screen.getByRole('button', { name: /Process File/ }));

    await waitFor(() => {
        expect(screen.getByText('Processing Complete')).toBeInTheDocument();
    });

    expect(screen.getByText(/Successfully processed 1 rows. Found 1 errors./)).toBeInTheDocument();
    expect(screen.getByText('Processing Errors')).toBeInTheDocument();
    expect(screen.getByText(/AI Error: Something went wrong/)).toBeInTheDocument();
  });
  
  test('handles download button click', async () => {
    mockProcessCsvRows.mockResolvedValue({ successfulResults: mockSuccessData, failedResults: [] });
    mockConvertToCSV.mockReturnValue('csv,string');

    render(<App />);
    const file = new File(['...'], 'employees.csv', { type: 'text/csv' });
    const input = screen.getByLabelText(/Click to upload/);
    await userEvent.upload(input, file);

    fireEvent.click(screen.getByRole('button', { name: /Process File/ }));

    const downloadButton = await screen.findByRole('button', { name: /Download CSV/ });
    fireEvent.click(downloadButton);

    expect(mockConvertToCSV).toHaveBeenCalledWith(mockSuccessData);
    expect(mockDownloadCSV).toHaveBeenCalledWith('csv,string', 'cleaned_employee_data.csv');
  });

  test('resets the state when "Process Another" is clicked', async () => {
    mockProcessCsvRows.mockResolvedValue({ successfulResults: mockSuccessData, failedResults: [] });

    render(<App />);
    const file = new File(['...'], 'employees.csv', { type: 'text/csv' });
    const input = screen.getByLabelText(/Click to upload/);
    await userEvent.upload(input, file);

    fireEvent.click(screen.getByRole('button', { name: /Process File/ }));

    const resetButton = await screen.findByRole('button', { name: /Process Another/ });
    fireEvent.click(resetButton);

    // Should be back to the initial screen
    expect(screen.getByText(/Click to upload/)).toBeInTheDocument();
    expect(screen.queryByText('Processing Complete')).not.toBeInTheDocument();
  });

  test('handles FileReader error when processing a file', async () => {
    // Mock FileReader to simulate a read error
    const mockFileReader = {
      readAsText: jest.fn(),
      onload: null as ((e: any) => void) | null,
      onerror: null as ((e: any) => void) | null,
    };
    
    // Spy on the global FileReader and return our mock instance
    jest.spyOn(window, 'FileReader').mockImplementation(() => mockFileReader as any);

    render(<App />);

    // Simulate file selection
    const file = new File(['col1,col2', 'val1,val2'], 'test.csv', { type: 'text/csv' });
    const input = screen.getByLabelText(/Click to upload/);
    await userEvent.upload(input, file);

    // Click the process button
    const processButton = screen.getByRole('button', { name: /Process File/ });
    fireEvent.click(processButton);

    // Ensure readAsText was called and the onerror handler was attached
    await waitFor(() => {
      expect(mockFileReader.readAsText).toHaveBeenCalledWith(file);
      expect(mockFileReader.onerror).not.toBeNull();
    });

    // Trigger the onerror handler inside act() because it causes a state update
    act(() => {
      if (mockFileReader.onerror) {
        mockFileReader.onerror(new ProgressEvent('error'));
      }
    });

    // Assert the error message is shown
    expect(await screen.findByText('Failed to read file.')).toBeInTheDocument();

    // Assert the loading spinner is gone
    expect(screen.queryByText(/Processing... please wait./)).not.toBeInTheDocument();
    
    // Assert the process button is re-enabled (or in a non-loading state)
    expect(screen.getByRole('button', { name: /Process File/ })).toBeEnabled();
  });
});