'use client';

import {useState} from 'react';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form';
import {orchestratorRouteQuery} from '@/ai/flows/orchestrator-route-query';

const formSchema = z.object({
  message: z.string().min(1, 'Message is required'),
});

type Message = {
  text: string;
  isUser: boolean;
  agent?: string;
};

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      message: '',
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    const userMessage: Message = {text: values.message, isUser: true};
    setMessages(prev => [...prev, userMessage]);
    form.reset();

    try {
      const result = await orchestratorRouteQuery({
        userId: 'user-123', // Using a dummy user ID
        message: values.message,
      });
      const agentMessage: Message = {
        text: result.answer,
        isUser: false,
        agent: result.agent,
      };
      setMessages(prev => [...prev, agentMessage]);
    } catch (error) {
      console.error('Error submitting message:', error);
      const errorMessage: Message = {
        text: 'Sorry, I encountered an error.',
        isUser: false,
        agent: 'error',
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle>HR Agent</CardTitle>
          <CardDescription>
            Ask me about company policies or apply for leave.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4 h-96 overflow-y-auto pr-4">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${
                  message.isUser ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`p-3 rounded-lg max-w-md ${
                    message.isUser
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted'
                  }`}
                >
                  <p className="text-sm">{message.text}</p>
                  {!message.isUser && message.agent && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Agent: {message.agent}
                    </p>
                  )}
                </div>
              </div>
            ))}
             {isLoading && (
              <div className="flex justify-start">
                <div className="p-3 rounded-lg bg-muted max-w-md">
                   <p className="text-sm">Thinking...</p>
                </div>
              </div>
            )}
          </div>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="flex items-center space-x-2 mt-4"
            >
              <FormField
                control={form.control}
                name="message"
                render={({field}) => (
                  <FormItem className="flex-grow">
                    <FormControl>
                      <Input
                        placeholder="Type your message..."
                        {...field}
                        disabled={isLoading}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" disabled={isLoading}>
                Send
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}