// Jest mock for @google/genai to avoid ESM import issues in Jest environment
// Provides minimal API surface used by our code/tests.

export const Type = {
  OBJECT: 'OBJECT',
  STRING: 'STRING',
} as const;

export class GoogleGenAI {
  public models = {
    generateContent: async (_req: any) => {
      // Default mock response returns an empty JSON object string.
      // Individual tests that need different behavior should mock
      // processCsvRows or replace this via jest.mockImplementation.
      return { text: '{}' } as any;
    },
  };
  constructor(_opts: { apiKey: string }) {}
}
