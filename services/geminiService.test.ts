// Fix: Import jest to make jest.fn and jest.mock available as values.
import { jest } from '@jest/globals';
import { processCsvRows } from './geminiService';
import type { EmployeeData } from '../types';

// Mock the entire @google/genai library
const mockGenerateContent = jest.fn();
jest.mock('@google/genai', () => ({
  GoogleGenAI: jest.fn().mockImplementation(() => ({
    models: {
      generateContent: mockGenerateContent,
    },
  })),
  Type: {
    OBJECT: 'OBJECT',
    STRING: 'STRING',
  },
}));

describe('geminiService', () => {
  // Silence console.error noise from expected error branches
  let consoleErrorSpy: ReturnType<typeof jest.spyOn>;
  beforeAll(() => {
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterAll(() => {
    consoleErrorSpy.mockRestore();
  });

  beforeEach(() => {
    mockGenerateContent.mockClear();
    // Re-import the service to get the mocked AI instance if needed, though not strictly necessary here
  });

  describe('processCsvRows', () => {
    const mockEmployeeData: EmployeeData = {
      'branch/group': 'HQ',
      nomor_induk_karyawan: 'EMP001',
      nama: 'Test User',
      nik: '1234567890123456',
      nomor_rekening_bank: '987654321',
    };

    it('should process all rows successfully', async () => {
      const rows = ['row 1', 'row 2'];
      const onProgress = jest.fn();
      
      // Fix: Use mockImplementation for async mocks to avoid type inference issues.
      mockGenerateContent.mockImplementation(() => Promise.resolve({
        text: JSON.stringify(mockEmployeeData),
      }));

      const { successfulResults, failedResults } = await processCsvRows(rows, onProgress);

      expect(successfulResults).toHaveLength(2);
      expect(failedResults).toHaveLength(0);
      expect(successfulResults[0]).toEqual(mockEmployeeData);
      expect(mockGenerateContent).toHaveBeenCalledTimes(2);
      expect(onProgress).toHaveBeenCalledTimes(2);
      expect(onProgress).toHaveBeenCalledWith(1);
      expect(onProgress).toHaveBeenCalledWith(2);
    });

    it('should handle a mix of successful and failed rows', async () => {
      const rows = ['good row', 'bad row'];
      const onProgress = jest.fn();

      // Fix: Use mockImplementationOnce for async mocks to avoid type inference issues.
      // First call succeeds
      mockGenerateContent.mockImplementationOnce(() => Promise.resolve({
        text: JSON.stringify(mockEmployeeData),
      }));

      // Second call fails
      const error = new Error('AI failed');
      // Fix: Use mockImplementationOnce for async rejection mocks to avoid type inference issues.
      mockGenerateContent.mockImplementationOnce(() => Promise.reject(error));

      const { successfulResults, failedResults } = await processCsvRows(rows, onProgress);

      expect(successfulResults).toHaveLength(1);
      expect(failedResults).toHaveLength(1);
      expect(successfulResults[0]).toEqual(mockEmployeeData);
      expect(failedResults[0].originalRow).toBe('bad row');
      expect(failedResults[0].error).toContain('AI failed');
      expect(onProgress).toHaveBeenCalledTimes(2);
    });

    it('should handle rows that return empty responses from the AI', async () => {
        const rows = ['good row', 'empty response row'];
        const onProgress = jest.fn();

        // Fix: Use mockImplementationOnce for async mocks to avoid type inference issues.
        mockGenerateContent.mockImplementationOnce(() => Promise.resolve({ text: JSON.stringify(mockEmployeeData) }));
        mockGenerateContent.mockImplementationOnce(() => Promise.resolve({ text: '' })); // Empty response

        const { successfulResults, failedResults } = await processCsvRows(rows, onProgress);
        
        expect(successfulResults).toHaveLength(1);
        expect(failedResults).toHaveLength(1);
        expect(failedResults[0].error).toContain('AI returned an empty response');
    });

    it('should handle empty input gracefully', async () => {
        const rows: string[] = [];
        const onProgress = jest.fn();
        
        const result = await processCsvRows(rows, onProgress);
        
        expect(result.successfulResults).toEqual([]);
        expect(result.failedResults).toEqual([]);
        expect(onProgress).not.toHaveBeenCalled();
    });
  });
});