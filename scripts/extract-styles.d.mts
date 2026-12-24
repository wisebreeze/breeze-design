export interface ExtractStylesResult {
  sheets: number;
  rules: number;
  signatures: number;
  warnings: string[];
}

export function extractStyles(overrides?: Record<string, unknown>): Promise<ExtractStylesResult>;
