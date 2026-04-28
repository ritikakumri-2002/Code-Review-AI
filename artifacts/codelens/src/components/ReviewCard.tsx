import { Link } from "wouter";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Circle, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { CodeReview } from "@workspace/api-client-react";

interface ReviewCardProps {
  review: CodeReview;
  index: number;
}

export function ReviewCard({ review, index }: ReviewCardProps) {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 className="w-3 h-3 text-green-500" />;
      case "failed":
        return <AlertCircle className="w-3 h-3 text-red-500" />;
      case "reviewing":
        return <Clock className="w-3 h-3 text-amber-500 animate-pulse" />;
      default:
        return <Circle className="w-3 h-3 text-blue-500" />;
    }
  };

  const getScoreColor = (score: number | null | undefined) => {
    if (!score) return "border-muted text-muted-foreground";
    if (score >= 80) return "border-green-500 text-green-500";
    if (score >= 50) return "border-amber-500 text-amber-500";
    return "border-red-500 text-red-500";
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
    >
      <Link href={`/review/${review.id}`}>
        <Card className="cursor-pointer transition-all hover:bg-muted/10 hover:border-primary/30 border-border/50 bg-card/40 backdrop-blur-sm group">
          <CardContent className="p-5 flex items-center gap-5">
            {/* Minimal score ring */}
            <div className={`relative flex items-center justify-center w-14 h-14 rounded-full border-2 ${getScoreColor(review.overall_score)} group-hover:scale-105 transition-transform duration-300`}>
              <span className="font-bold text-lg tracking-tight">
                {review.overall_score ?? "-"}
              </span>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <h3 className="font-semibold text-lg truncate pr-4 text-foreground group-hover:text-primary transition-colors">
                  {review.title}
                </h3>
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {format(new Date(review.created_date), "MMM d, yyyy")}
                </span>
              </div>
              
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="flex items-center gap-1.5 py-0.5 bg-background/50">
                  {getStatusIcon(review.status)}
                  <span className="capitalize">{review.status}</span>
                </Badge>
                
                <Badge variant="secondary" className="capitalize text-xs font-mono bg-secondary/50">
                  {review.language}
                </Badge>
                
                {review.issues && (
                  <span className="text-xs text-muted-foreground">
                    {review.issues.length} {review.issues.length === 1 ? 'issue' : 'issues'}
                  </span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </Link>
    </motion.div>
  );
}
