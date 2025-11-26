'use server';

/**
 * @fileOverview Leave balance checker flow.
 *
 * - checkLeaveBalance - A function that handles the leave balance check process.
 * - CheckLeaveBalanceInput - The input type for the checkLeaveBalance function.
 * - CheckLeaveBalanceOutput - The return type for the checkLeaveBalance function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const CheckLeaveBalanceInputSchema = z.object({
  employeeId: z.string().describe('The employee ID.'),
  leaveType: z.string().describe('The type of leave to check (e.g., casual, sick).').default('casual'),
});
export type CheckLeaveBalanceInput = z.infer<typeof CheckLeaveBalanceInputSchema>;

const CheckLeaveBalanceOutputSchema = z.object({
  balance: z.number().describe('The remaining leave balance for the specified leave type.'),
  message: z.string().describe('A message indicating the leave balance.'),
});
export type CheckLeaveBalanceOutput = z.infer<typeof CheckLeaveBalanceOutputSchema>;

export async function checkLeaveBalance(input: CheckLeaveBalanceInput): Promise<CheckLeaveBalanceOutput> {
  return checkLeaveBalanceFlow(input);
}

const checkLeaveBalancePrompt = ai.definePrompt({
  name: 'checkLeaveBalancePrompt',
  input: {schema: CheckLeaveBalanceInputSchema},
  output: {schema: CheckLeaveBalanceOutputSchema},
  prompt: `You are an HR assistant.

  Determine the leave balance for employee ID {{{employeeId}}} for leave type {{{leaveType}}}.
  Return the balance and a message indicating the leave balance.
  If the leave record cannot be found return -1.

  Return the output as JSON in the following format:
  {
    "balance": <number>,
    "message": <string>,
  }`,
});

const checkLeaveBalanceFlow = ai.defineFlow(
  {
    name: 'checkLeaveBalanceFlow',
    inputSchema: CheckLeaveBalanceInputSchema,
    outputSchema: CheckLeaveBalanceOutputSchema,
  },
  async input => {
    const {output} = await checkLeaveBalancePrompt(input);
    if (!output) {
      throw new Error('No output from checkLeaveBalancePrompt');
    }
    return output;
  }
);
