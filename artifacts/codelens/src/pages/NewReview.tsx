import { useState } from "react";
import { useLocation } from "wouter";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Code2, Upload, FileCode2, Sparkles, Loader2 } from "lucide-react";
import { 
  useCreateReview, 
  getListReviewsQueryKey, 
  getGetReviewStatsQueryKey,
  Language 
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { 
  Form, 
  FormControl, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

const formSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(100),
  language: z.nativeEnum(Language),
  code_snippet: z.string().min(10, "Code must be at least 10 characters"),
});

type FormValues = z.infer<typeof formSchema>;

export function NewReview() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [lineCount, setLineCount] = useState(1);
  
  const createReview = useCreateReview();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      language: "typescript",
      code_snippet: "",
    },
  });

  const onSubmit = (data: FormValues) => {
    createReview.mutate(
      { data },
      {
        onSuccess: (review) => {
          queryClient.invalidateQueries({ queryKey: getListReviewsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetReviewStatsQueryKey() });
          setLocation(`/review/${review.id}`);
        },
      }
    );
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase();
    
    const extMap: Record<string, Language> = {
      'js': 'javascript',
      'jsx': 'javascript',
      'ts': 'typescript',
      'tsx': 'typescript',
      'py': 'python',
      'java': 'java',
      'cs': 'csharp',
      'go': 'go',
      'rs': 'rust',
      'rb': 'ruby',
      'php': 'php',
      'swift': 'swift',
      'kt': 'kotlin',
    };

    if (ext && extMap[ext]) {
      form.setValue('language', extMap[ext]);
    } else {
      form.setValue('language', 'other');
    }

    if (!form.getValues('title')) {
      form.setValue('title', `Review: ${file.name}`);
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      form.setValue('code_snippet', content);
      setLineCount(content.split('\n').length);
    };
    reader.readAsText(file);
  };

  return (
    <div className="max-w-4xl mx-auto animate-in fade-in duration-500">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">New Analysis</h1>
        <p className="text-muted-foreground mt-1">Paste your code or upload a file for AI-powered review.</p>
      </div>

      <Card className="bg-card/40 backdrop-blur-sm border-border/50 shadow-xl">
        <CardHeader className="border-b border-border/40 pb-6">
          <CardTitle className="flex items-center gap-2 text-xl">
            <Code2 className="w-5 h-5 text-primary" />
            Code Details
          </CardTitle>
          <CardDescription>
            Provide context and the code snippet you want to analyze.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-foreground/80 font-medium">Review Title</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="e.g. Authentication Controller Logic" 
                          {...field} 
                          className="bg-background/50 border-border/50"
                          data-testid="input-title"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="language"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-foreground/80 font-medium">Language</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="bg-background/50 border-border/50" data-testid="select-language">
                            <SelectValue placeholder="Select language" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {Object.values(Language).map((lang) => (
                            <SelectItem key={lang} value={lang} className="capitalize">
                              {lang}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="code_snippet"
                render={({ field }) => (
                  <FormItem className="space-y-4">
                    <div className="flex items-center justify-between">
                      <FormLabel className="text-foreground/80 font-medium">Source Code</FormLabel>
                      
                      <div className="flex items-center gap-4">
                        <span className="text-xs text-muted-foreground font-mono bg-muted/30 px-2 py-1 rounded">
                          {lineCount} {lineCount === 1 ? 'line' : 'lines'}
                        </span>
                        
                        <div className="relative">
                          <input
                            type="file"
                            id="file-upload"
                            className="hidden"
                            onChange={handleFileUpload}
                            accept=".js,.ts,.jsx,.tsx,.py,.java,.cs,.go,.rs,.rb,.php,.swift,.kt,.txt,.md"
                            data-testid="input-file-upload"
                          />
                          <label
                            htmlFor="file-upload"
                            className="flex items-center gap-2 text-xs font-medium text-primary hover:text-primary/80 cursor-pointer transition-colors"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            Upload File
                          </label>
                        </div>
                      </div>
                    </div>
                    <FormControl>
                      <div className="relative group rounded-md border border-border/50 overflow-hidden focus-within:ring-1 focus-within:ring-primary focus-within:border-primary transition-all">
                        <div className="absolute top-3 left-3 flex flex-col items-center text-muted-foreground/30 font-mono text-sm leading-[1.625rem] select-none pointer-events-none z-10">
                          {Array.from({ length: Math.max(10, lineCount) }).map((_, i) => (
                            <span key={i}>{i + 1}</span>
                          ))}
                        </div>
                        <Textarea
                          placeholder="Paste your code here..."
                          className="min-h-[400px] pl-12 py-3 bg-background/30 font-mono text-sm leading-[1.625rem] border-0 focus-visible:ring-0 resize-y"
                          {...field}
                          onChange={(e) => {
                            field.onChange(e);
                            setLineCount(e.target.value.split('\n').length);
                          }}
                          data-testid="textarea-code"
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end pt-4">
                <Button 
                  type="submit" 
                  size="lg" 
                  disabled={createReview.isPending}
                  className="w-full sm:w-auto min-w-[200px] gap-2 font-medium"
                  data-testid="button-submit-review"
                >
                  {createReview.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Analyzing your code...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Analyze with AI
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
