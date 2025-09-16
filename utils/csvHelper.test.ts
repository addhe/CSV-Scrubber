// Fix: Import jest to make jest.fn available as a value.
import { jest } from '@jest/globals';
import { convertToCSV, downloadCSV } from './csvHelper';
import type { EmployeeData } from '../types';

describe('csvHelper', () => {
  describe('convertToCSV', () => {
    it('should return an empty string for empty data', () => {
      expect(convertToCSV([])).toBe('');
    });

    it('should convert an array of objects to a CSV string', () => {
      const data: EmployeeData[] = [
        { 'branch/group': 'A', nomor_induk_karyawan: '1', nama: 'John', nik: '111', nomor_rekening_bank: '123' },
        { 'branch/group': 'B', nomor_induk_karyawan: '2', nama: 'Jane', nik: '222', nomor_rekening_bank: '456' },
      ];
      const expectedCSV = 'branch/group,nomor_induk_karyawan,nama,nik,nomor_rekening_bank\n' +
                          'A,1,John,111,123\n' +
                          'B,2,Jane,222,456';
      expect(convertToCSV(data)).toBe(expectedCSV);
    });

    it('should handle null and undefined values as empty fields', () => {
      const data: EmployeeData[] = [
        { 'branch/group': 'A', nomor_induk_karyawan: null, nama: 'John', nik: undefined, nomor_rekening_bank: '123' },
      ];
      const expectedCSV = 'branch/group,nomor_induk_karyawan,nama,nik,nomor_rekening_bank\nA,,John,,123';
      expect(convertToCSV(data)).toBe(expectedCSV);
    });

    it('should wrap fields containing commas in double quotes', () => {
      const data: EmployeeData[] = [
        { 'branch/group': 'Branch, A', nomor_induk_karyawan: '1', nama: 'John Doe', nik: '111', nomor_rekening_bank: '123' },
      ];
      const expectedCSV = 'branch/group,nomor_induk_karyawan,nama,nik,nomor_rekening_bank\n"Branch, A",1,John Doe,111,123';
      expect(convertToCSV(data)).toBe(expectedCSV);
    });

    it('should escape double quotes within fields', () => {
      const data: EmployeeData[] = [
        { 'branch/group': 'Branch "A"', nomor_induk_karyawan: '1', nama: 'John Doe', nik: '111', nomor_rekening_bank: '123' },
      ];
      const expectedCSV = 'branch/group,nomor_induk_karyawan,nama,nik,nomor_rekening_bank\n"Branch ""A""",1,John Doe,111,123';
      expect(convertToCSV(data)).toBe(expectedCSV);
    });
  });

  describe('downloadCSV', () => {
    // Mocking DOM elements and functions
    const mockLink = {
      href: '',
      download: '',
      style: { visibility: '' } as CSSStyleDeclaration,
      click: jest.fn(),
      // Fix: Explicitly type mock function arguments to prevent 'unknown' type errors.
      setAttribute: jest.fn((key: string, value: string) => {
        if (key === 'href') mockLink.href = value;
        if (key === 'download') mockLink.download = value;
      }),
    };

    beforeAll(() => {
      global.URL.createObjectURL = jest.fn(() => 'mock-url');
      global.URL.revokeObjectURL = jest.fn();
      document.createElement = jest.fn(() => mockLink as unknown as HTMLAnchorElement);
      // Fix: Mock appendChild and removeChild to return the passed node, matching DOM API.
      // FIX: Explicitly type mock function arguments as 'any' to prevent 'unknown' type errors with generic Node types.
      document.body.appendChild = jest.fn((node: any) => node);
      document.body.removeChild = jest.fn((child: any) => child);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should create and click a link to download the file', () => {
      const csvString = 'a,b,c\n1,2,3';
      const filename = 'test.csv';

      downloadCSV(csvString, filename);

      expect(document.createElement).toHaveBeenCalledWith('a');
      expect(URL.createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
      expect(mockLink.setAttribute).toHaveBeenCalledWith('href', 'mock-url');
      expect(mockLink.setAttribute).toHaveBeenCalledWith('download', filename);
      expect(mockLink.style.visibility).toBe('hidden');
      expect(document.body.appendChild).toHaveBeenCalledWith(mockLink);
      expect(mockLink.click).toHaveBeenCalled();
      expect(document.body.removeChild).toHaveBeenCalledWith(mockLink);
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('mock-url');
    });
  });
});