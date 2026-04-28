import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, AlertTriangle, Info, AlertCircle, Lightbulb } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import type { Issue } from "@workspace/api-client-react";

interface IssueItemProps {
  issue: Issue;
  index: number;
}

export function IssueItem({ issue, index }: IssueItemProps) {
  const [isOpen, setIsOpen] = useState(false);

  const severityConfig = {
    critical: { icon: AlertTriangle, color: "text-red-500", bg: "bg-red-500/10", border: "border-red-500/20" },
    warning: { icon: AlertCircle, color: "text-amber-500", bg: "bg-amber-500/10", border: "border-amber-500/20" },
    info: { icon: Info, color: "text-blue-500", bg: "bg-blue-500/10", border: "border-blue-500/20" },
    suggestion: { icon: Lightbulb, color: "text-green-500", bg: "bg-green-500/10", border: "border-green-500/20" },
  };

  const config = severityConfig[issue.severity];
  const Icon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className={`border rounded-lg overflow-hidden transition-colors ${isOpen ? 'border-primary/30 bg-primary/5' : 'border-border/40 bg-card/40 hover:border-border/80'}`}
    >
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 py-3 flex items-start sm:items-center gap-3 text-left focus:outline-none focus:ring-2 focus:ring-primary/20"
      >
        <div className={`mt-0.5 sm:mt-0 p-1.5 rounded-full ${config.bg} ${config.color}`}>
          <Icon className="w-4 h-4" />
        </div>
        
        <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h4 className="font-medium text-sm truncate pr-2 text-foreground">
            {issue.title}
          </h4>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-mono text-muted-foreground bg-muted/30 px-2 py-0.5 rounded">
              Line {issue.line_number}
            </span>
            <Badge variant="outline" className={`text-[10px] uppercase tracking-wider font-semibold border ${config.border} ${config.color} bg-background/50`}>
              {issue.severity}
            </Badge>
            <Badge variant="secondary" className="text-[10px] uppercase tracking-wider font-semibold bg-secondary/50">
              {issue.category.replace('_', ' ')}
            </Badge>
          </div>
        </div>

        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform duration-300 shrink-0 mt-1 sm:mt-0 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 pt-1 border-t border-border/20 mx-4">
              <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
                {issue.description}
              </p>
              <div className="bg-background rounded-md border border-border/40 p-3">
                <div className="flex items-center gap-2 mb-2">
                  <Lightbulb className="w-3.5 h-3.5 text-green-500" />
                  <span className="text-xs font-semibold text-foreground uppercase tracking-wider">Suggestion</span>
                </div>
                <p className="text-sm font-mono text-muted-foreground">
                  {issue.suggestion}
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
