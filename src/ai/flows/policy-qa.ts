'use server';
/**
 * @fileOverview Policy Question and Answer AI agent.
 *
 * - policyQA - A function that handles answering questions about company policies.
 * - PolicyQAInput - The input type for the policyQA function.
 * - PolicyQAOutput - The return type for the policyQA function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const PolicyQAInputSchema = z.object({
  question: z.string().describe('The question about company policies.'),
});
export type PolicyQAInput = z.infer<typeof PolicyQAInputSchema>;

const PolicyQAOutputSchema = z.object({
  answer: z.string().describe('The answer to the question about company policies.'),
  source: z.string().describe('The source policy document.'),
});
export type PolicyQAOutput = z.infer<typeof PolicyQAOutputSchema>;

export async function policyQA(input: PolicyQAInput): Promise<PolicyQAOutput> {
  return policyQAFlow(input);
}

const loadPolicies = async () => {
  try {
    const policiesResponse = await fetch(process.env.NEXT_PUBLIC_POLICIES_URL || 'data/policies.json');
    if (!policiesResponse.ok) {
      throw new Error(`Failed to fetch policies: ${policiesResponse.status}`);
    }
    return await policiesResponse.json();
  } catch (error) {
    console.error('Error loading policies:', error);
    return {};
  }
};

const searchPolicy = async (question: string): Promise<any> => {
  const POLICIES = await loadPolicies();
  const q = question.toLowerCase();
  let best_key = null;

  for (const key in POLICIES) {
    if (Object.prototype.hasOwnProperty.call(POLICIES, key)) {
      const value = POLICIES[key];
      const text = (value.title + ' ' + value.content).toLowerCase();
      if (q.split(' ').some(word => text.includes(word))) {
        best_key = key;
        break;
      }
    }
  }

  if (best_key) {
    return POLICIES[best_key];
  }
  return null;
};

const prompt = ai.definePrompt({
  name: 'policyPrompt',
  input: {schema: PolicyQAInputSchema},
  output: {schema: PolicyQAOutputSchema},
  prompt: `You are an HR assistant. An employee asked: "{{{question}}}".

Here is the relevant policy section:

Title: {{policySection.title}}
Content: {{policySection.content}}

Answer the employee\'s question clearly in 4-6 lines. At the end, say:
"Source: {{policySection.title}}".`,
});

const policyQAFlow = ai.defineFlow(
  {
    name: 'policyQAFlow',
    inputSchema: PolicyQAInputSchema,
    outputSchema: PolicyQAOutputSchema,
  },
  async input => {
    const policySection = await searchPolicy(input.question);

    if (!policySection) {
      return {
        answer: 'I couldn\'t find a relevant policy for that question. Please contact HR for clarification.',
        source: 'HR',
      };
    }

    const {output} = await prompt({
      ...input,
      policySection,
    });
    return output!;
  }
);
