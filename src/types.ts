/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface LegalAnalysis {
  caseSummary: string;
  legalIssues: string[];
  applicableLaw: string[];
  analysis: string[];
  conclusion: string;
  confidenceLevel: 'High' | 'Medium' | 'Low';
  disclaimer: string;
  possibleOutcomes?: {
    scenario: string;
    description: string;
  }[];
  suggestedEvidence?: string[];
}

export interface CaseRecord {
  id: string;
  title: string;
  timestamp: number;
  input: string;
  analysis: LegalAnalysis;
}
