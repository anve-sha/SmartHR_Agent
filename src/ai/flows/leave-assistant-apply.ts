'use server';

/**
 * @fileOverview Allows employees to apply for leave by specifying the leave type and date range.
 *
 * - applyForLeave - A function that handles the leave application process.
 * - ApplyForLeaveInput - The input type for the applyForLeave function.
 * - ApplyForLeaveOutput - The return type for the applyForLeave function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import {createLeaveRequest} from '@/ai/tools/hris-tool';

const ApplyForLeaveInputSchema = z.object({
  employeeId: z.string().describe('The ID of the employee applying for leave.'),
  message: z.string().describe('The message from the user requesting leave, including leave type and date range.'),
});
export type ApplyForLeaveInput = z.infer<typeof ApplyForLeaveInputSchema>;

const ApplyForLeaveOutputSchema = z.object({
  leaveRequestDetails: z.string().describe('Details of the leave request created.'),
});
export type ApplyForLeaveOutput = z.infer<typeof ApplyForLeaveOutputSchema>;

export async function applyForLeave(input: ApplyForLeaveInput): Promise<ApplyForLeaveOutput> {
  return applyForLeaveFlow(input);
}

const prompt = ai.definePrompt({
  name: 'applyForLeavePrompt',
  input: {schema: ApplyForLeaveInputSchema},
  output: {
    format: 'json',
    schema: z.object({
      leave_type: z.enum(['casual', 'sick', 'earned']),
      start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format.'),
      end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format.'),
    }),
  },
  prompt: `You are an assistant that extracts leave application details from text.

  User message: "{{message}}"

  Extract:
  - leave_type: "casual" or "sick" or "earned" (guess if not stated)
  - start_date: in YYYY-MM-DD
  - end_date: in YYYY-MM-DD

  Return output strictly as JSON with keys: leave_type, start_date, end_date.
`,
});


const applyForLeaveFlow = ai.defineFlow(
  {
    name: 'applyForLeaveFlow',
    inputSchema: ApplyForLeaveInputSchema,
    outputSchema: ApplyForLeaveOutputSchema,
    tools: [createLeaveRequest],
  },
  async input => {
    try {
      const {output} = await prompt(input);

      if (!output) {
        return {leaveRequestDetails: 'I couldn\'t extract the leave details. Please specify clearly.'};
      }

      const req = await createLeaveRequest(
        {
          employeeId: input.employeeId,
          start_date: output.start_date,
          end_date: output.end_date,
          leave_type: output.leave_type,
        }
      );
      return {
        leaveRequestDetails: `Leave request created:\n- Type: ${req.leave_type}\n- From: ${req.start_date} to ${req.end_date}\n- Status: ${req.status}`,
      };
    } catch (e: any) {
      console.error(e);
      return {leaveRequestDetails: `I couldn\'t process the leave request. ${e.message}`};
    }
  }
);
