import { useEffect } from "react";
import { useRoute, Link } from "wouter";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { ChevronLeft, AlertCircle, Clock, CheckCircle2, Shield, Zap, BookOpen, Code, Settings2, FileCode2 } from "lucide-react";
import { useGetReview, getGetReviewQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScoreGauge } from "@/components/ScoreGauge";
import { MetricBar } from "@/components/MetricBar";
import { IssueItem } from "@/components/IssueItem";
import { CodeBlock } from "@/components/CodeBlock";

export function ReviewDetails() {
  const [, params] = useRoute("/review/:id");
  const id = params?.id ? parseInt(params.id, 10) : 0;
  const queryClient = useQueryClient();

  const { data: review, isLoading, isError, error } = useGetReview(id, {
    query: {
      enabled: !!id,
      queryKey: getGetReviewQueryKey(id),
      refetchInterval: (query) => {
        // Automatically refetch if still reviewing
        const state = query.state;
        const data = state?.data as any;
        return data?.status === "reviewing" ? 2000 : false;
      },
    },
  });

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center gap-4 mb-8">
          <Skeleton className="h-10 w-10 rounded-md" />
          <div className="space-y-2">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-[250px] rounded-xl" />
          <Skeleton className="h-[250px] rounded-xl lg:col-span-2" />
        </div>
        <Skeleton className="h-[400px] rounded-xl mt-8" />
      </div>
    );
  }

  if (isError || !review) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center h-[60vh]">
        <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
        <h2 className="text-xl font-semibold mb-2">Error loading review</h2>
        <p className="text-muted-foreground mb-6 max-w-md">
          {(error as any)?.message || "The review could not be found or an error occurred during analysis."}
        </p>
        <Link href="/">
          <Button variant="outline">Back to Dashboard</Button>
        </Link>
      </div>
    );
  }

  if (review.status === "reviewing") {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center h-[60vh] space-y-6">
        <div className="relative">
          <div className="w-24 h-24 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center">
            <FileCode2 className="w-8 h-8 text-primary animate-pulse" />
          </div>
        </div>
        <div>
          <h2 className="text-2xl font-bold tracking-tight mb-2">AI is analyzing your code</h2>
          <p className="text-muted-foreground max-w-md">
            This usually takes 10-30 seconds. The AI is checking for bugs, security vulnerabilities, performance issues, and style improvements.
          </p>
        </div>
      </div>
    );
  }

  if (review.status === "failed") {
    return (
      <div className="max-w-4xl mx-auto mt-8">
        <Card className="border-red-500/20 bg-red-500/5">
          <CardContent className="p-8 flex flex-col items-center text-center">
            <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-6">
              <AlertCircle className="w-8 h-8 text-red-500" />
            </div>
            <h2 className="text-2xl font-bold text-red-500 mb-2">Analysis Failed</h2>
            <p className="text-muted-foreground mb-8">
              {review.error_message || "An unexpected error occurred during the AI analysis process."}
            </p>
            <Link href="/">
              <Button variant="outline" className="border-red-500/20 hover:bg-red-500/10 hover:text-red-500">
                Back to Dashboard
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Calculate severity counts
  const severityCounts = {
    critical: 0, warning: 0, info: 0, suggestion: 0
  };
  
  if (review.issues) {
    review.issues.forEach(issue => {
      if (issue.severity in severityCounts) {
        severityCounts[issue.severity as keyof typeof severityCounts]++;
      }
    });
  }

  // Sort issues: critical -> warning -> info -> suggestion
  const severityWeight = { critical: 4, warning: 3, info: 2, suggestion: 1 };
  const sortedIssues = [...(review.issues || [])].sort((a, b) => 
    severityWeight[b.severity as keyof typeof severityWeight] - severityWeight[a.severity as keyof typeof severityWeight]
  );

  return (
    <div className="max-w-6xl mx-auto animate-in fade-in duration-500 pb-12">
      {/* Header */}
      <div className="mb-8">
        <Link href="/">
          <Button variant="ghost" size="sm" className="mb-4 -ml-2 text-muted-foreground hover:text-foreground">
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back to Dashboard
          </Button>
        </Link>
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">{review.title}</h1>
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="secondary" className="font-mono bg-secondary/50">
                {review.language}
              </Badge>
              <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {format(new Date(review.created_date), "MMM d, yyyy • h:mm a")}
              </span>
              <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20">
                <CheckCircle2 className="w-3 h-3 mr-1" />
                Analysis Complete
              </Badge>
            </div>
          </div>
        </div>
      </div>

      {/* Top Info Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Score Column */}
        <Card className="bg-card/40 backdrop-blur-sm border-border/50 flex flex-col items-center justify-center py-8">
          <ScoreGauge score={review.overall_score || 0} size={160} strokeWidth={10} />
          <div className="mt-4 text-center">
            <h3 className="font-semibold text-lg">Overall Quality</h3>
            <p className="text-sm text-muted-foreground mt-1">Based on 5 dimensions</p>
          </div>
        </Card>

        {/* Metrics Column */}
        <Card className="bg-card/40 backdrop-blur-sm border-border/50">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Dimensions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <MetricBar label="Readability" value={review.metrics?.readability || 0} delay={0.1} />
            <MetricBar label="Security" value={review.metrics?.security || 0} delay={0.2} />
            <MetricBar label="Performance" value={review.metrics?.performance || 0} delay={0.3} />
            <MetricBar label="Maintainability" value={review.metrics?.maintainability || 0} delay={0.4} />
            <MetricBar label="Best Practices" value={review.metrics?.best_practices || 0} delay={0.5} />
          </CardContent>
        </Card>

        {/* Summary Column */}
        <Card className="bg-card/40 backdrop-blur-sm border-border/50">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Executive Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-foreground/90 mb-6">
              {review.summary}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-red-500/10 border border-red-500/20 rounded-md p-3 flex flex-col">
                <span className="text-2xl font-bold text-red-500">{severityCounts.critical}</span>
                <span className="text-xs font-medium text-red-500 uppercase tracking-wider">Critical</span>
              </div>
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-md p-3 flex flex-col">
                <span className="text-2xl font-bold text-amber-500">{severityCounts.warning}</span>
                <span className="text-xs font-medium text-amber-500 uppercase tracking-wider">Warnings</span>
              </div>
              <div className="bg-blue-500/10 border border-blue-500/20 rounded-md p-3 flex flex-col">
                <span className="text-2xl font-bold text-blue-500">{severityCounts.info}</span>
                <span className="text-xs font-medium text-blue-500 uppercase tracking-wider">Info</span>
              </div>
              <div className="bg-green-500/10 border border-green-500/20 rounded-md p-3 flex flex-col">
                <span className="text-2xl font-bold text-green-500">{severityCounts.suggestion}</span>
                <span className="text-xs font-medium text-green-500 uppercase tracking-wider">Suggestions</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Issues Section */}
      <div className="mb-12">
        <h2 className="text-xl font-semibold tracking-tight mb-4 flex items-center gap-2">
          Identified Issues
          <Badge variant="secondary" className="ml-2 font-mono">{sortedIssues.length}</Badge>
        </h2>
        
        {sortedIssues.length > 0 ? (
          <div className="space-y-3">
            {sortedIssues.map((issue, idx) => (
              <IssueItem key={idx} issue={issue} index={idx} />
            ))}
          </div>
        ) : (
          <Card className="bg-card/20 border-dashed border-border/50 py-12 text-center">
            <div className="w-12 h-12 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-6 h-6 text-green-500" />
            </div>
            <h3 className="text-lg font-medium mb-1">Clean Code!</h3>
            <p className="text-muted-foreground">No significant issues were found in this snippet.</p>
          </Card>
        )}
      </div>

      {/* Code Display */}
      <div>
        <h2 className="text-xl font-semibold tracking-tight mb-4">Source Code</h2>
        <CodeBlock code={review.code_snippet} language={review.language} />
      </div>
    </div>
  );
}
