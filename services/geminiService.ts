
import { GoogleGenAI, Type } from "@google/genai";
import type { EmployeeData } from '../types';

let ai: GoogleGenAI | null = null;

/**
 * Lazily initializes and returns the GoogleGenAI instance.
 * Throws an error if the API key is not configured.
 * @returns The initialized GoogleGenAI instance.
 */
function getAiInstance(): GoogleGenAI {
  // Prefer runtime config injected by env.js (window.RUNTIME_CONFIG),
  // fall back to process.env variables (for local dev),
  // and allow a dummy key during tests so unit tests can run without real credentials.
  let runtimeKey: string | undefined;
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w: any = typeof window !== 'undefined' ? (window as any) : undefined;
    runtimeKey = w?.RUNTIME_CONFIG?.GEMINI_API_KEY;
  } catch (_) {
    // ignored - not in browser runtime
  }
  const apiKey = runtimeKey || process.env.API_KEY || process.env.GEMINI_API_KEY || (process.env.NODE_ENV === 'test' ? 'DUMMY_TEST_KEY' : undefined);
  if (!apiKey) {
    throw new Error("Gemini API key is not configured. Please contact the administrator to set it up.");
  }
  if (!ai) {
    ai = new GoogleGenAI({ apiKey });
  }
  return ai;
}

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    'branch/group': { type: Type.STRING, description: "The employee's branch or group.", nullable: true },
    nomor_induk_karyawan: { type: Type.STRING, description: "The employee's unique identification number.", nullable: true },
    nama: { type: Type.STRING, description: "The employee's full name.", nullable: true },
    nik: { type: Type.STRING, description: "The National Identity Number (NIK), must be 16 digits.", nullable: true },
    nomor_rekening_bank: { type: Type.STRING, description: "The employee's bank account number.", nullable: true },
  },
  required: ['branch/group', 'nomor_induk_karyawan', 'nama', 'nik', 'nomor_rekening_bank'],
};

async function processRow(aiInstance: GoogleGenAI, rowText: string): Promise<EmployeeData> {
  const prompt = `From the following text, extract the employee information in JSON format. Text: "${rowText}". If any information is not found, use a null value. Ensure the NIK is exactly 16 digits.`;
  
  try {
    const response = await aiInstance.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
      },
    });
    // Support both older/newer SDKs:
    // - Some versions expose response.text() as a function
    // - Our tests/mock currently provide response.text as a string
    const rawText = typeof (response as any).text === 'function'
      ? (response as any).text()
      : (response as any).text;

    const jsonText = String(rawText).trim();
    if (!jsonText) {
        throw new Error("AI returned an empty response.");
    }
    
    // The response text is already a validated JSON string
    return JSON.parse(jsonText) as EmployeeData;

  } catch (error) {
    console.error(`Error processing row: "${rowText}"`, error);
    const errorMessage = error instanceof Error ? error.message : "An unknown AI error occurred.";
    throw new Error(`Failed to process row. AI Error: ${errorMessage}`);
  }
}

interface ProcessResult {
  successfulResults: EmployeeData[];
  failedResults: { originalRow: string; error: string }[];
}

export async function processCsvRows(
  rows: string[], 
  onProgress: (count: number) => void
): Promise<ProcessResult> {
  
  const aiInstance = getAiInstance();

  const promises = rows.map(row => 
    processRow(aiInstance, row)
      .then(result => ({ status: 'fulfilled' as const, value: result }))
      .catch(error => ({ status: 'rejected' as const, reason: error, originalRow: row }))
  );
  
  const successfulResults: EmployeeData[] = [];
  const failedResults: { originalRow: string; error: string }[] = [];
  let completedCount = 0;

  for (const promise of promises) {
    try {
        const result = await promise;
        if (result.status === 'fulfilled') {
            successfulResults.push(result.value);
        } else {
            const errorReason = result.reason;
            const errorMessage = errorReason instanceof Error ? errorReason.message : String(errorReason);
            failedResults.push({
                originalRow: result.originalRow,
                error: `Row: "${result.originalRow.substring(0, 50)}..." - ${errorMessage}`,
            });
        }
    } catch (error) {
        // This catch block might be redundant as the promise chain is handled, but it's a safeguard.
        failedResults.push({
            originalRow: 'unknown',
            error: error instanceof Error ? error.message : 'A critical error occurred during processing.'
        });
    }
    completedCount++;
    onProgress(completedCount);
  }

  return { successfulResults, failedResults };
}
