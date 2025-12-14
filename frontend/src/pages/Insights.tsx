import { Navbar } from "@/components/layout/Navbar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  AlertTriangle, AlertCircle, Info, ArrowRight, 
  FileCode, Zap, Shield, Code, Filter
} from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";
import api from "@/lib/api";

// No mock insights — rely on backend feedback

const filters = ["All", "High", "Medium", "Low"];
const typeFilters = ["All Types", "Static", "Security", "Runtime"];

export default function InsightsPage() {
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All Types");
  const [insights, setInsights] = useState<any[]>([]);

  useEffect(() => {
    // fetch latest project's feedback
    api.listProjects().then((list:any[]) => {
      const p = list?.[0];
      if (!p) return;
      api.getFeedback(p._id || p.id).then((fb:any[]) => setInsights(fb || []));
    }).catch(() => {});
  }, []);

  const filteredInsights = (insights.length ? insights : mockInsights).filter((insight) => {
    const matchesPriority = priorityFilter === "All" || insight.priority === priorityFilter;
    const matchesType = typeFilter === "All Types" || 
      insight.type?.toLowerCase() === typeFilter.toLowerCase();
    return matchesPriority && matchesType;
  });

  const getPriorityStyles = (priority: string) => {
    switch (priority) {
      case "High":
        return {
          variant: "destructive" as const,
          bg: "bg-destructive/10",
          border: "border-destructive/30",
          icon: "text-destructive",
        };
      case "Medium":
        return {
          variant: "warning" as const,
          bg: "bg-glow-warning/10",
          border: "border-glow-warning/30",
          icon: "text-glow-warning",
        };
      default:
        return {
          variant: "info" as const,
          bg: "bg-primary/10",
          border: "border-primary/30",
          icon: "text-primary",
        };
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8 animate-fade-in-up">
            <div>
              <Badge variant="glass" className="mb-2">Feedback & Insights</Badge>
              <h1 className="text-2xl md:text-3xl font-bold text-foreground">
                Analysis <span className="gradient-text">Insights</span>
              </h1>
                <p className="text-muted-foreground mt-1">
                {filteredInsights.length} issues found • {(filteredInsights.filter(i => i.priority === "High").length)} high priority
              </p>
            </div>
            <Button variant="hero" asChild>
              <Link to="/report">
                Generate Report
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-4 mb-8 animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Priority:</span>
              <div className="flex gap-1">
                {filters.map((filter) => (
                  <Button
                    key={filter}
                    variant={priorityFilter === filter ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setPriorityFilter(filter)}
                  >
                    {filter}
                  </Button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Type:</span>
              <div className="flex gap-1">
                {typeFilters.map((filter) => (
                  <Button
                    key={filter}
                    variant={typeFilter === filter ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setTypeFilter(filter)}
                  >
                    {filter}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {/* Insights Grid */}
          <div className="grid gap-4">
            {filteredInsights.map((insight, index) => {
              const Icon = insight.icon || FileCode;
              const styles = getPriorityStyles(insight.priority);
              
              return (
                <Card 
                  key={insight.id || index}
                  variant="glass"
                  className={cn(
                    "animate-fade-in-up hover:border-primary/50 transition-all duration-300",
                    styles.border
                  )}
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <CardContent className="py-5">
                    <div className="flex items-start gap-4">
                      {/* Icon */}
                      <div className={cn(
                        "w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0",
                        styles.bg
                      )}>
                        <Icon className={cn("h-5 w-5", styles.icon)} />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <Badge variant={styles.variant}>{insight.priority}</Badge>
                          <Badge variant="glass">{insight.category}</Badge>
                          <Badge variant="outline" className="text-xs font-mono">
                            {insight.type}
                          </Badge>
                        </div>
                        
                        <h3 className="font-semibold text-foreground mb-1">
                          {insight.issue}
                        </h3>
                        
                        <p className="text-sm font-mono text-muted-foreground mb-2">
                          <FileCode className="h-3 w-3 inline mr-1" />
                          {insight.file}
                          {insight.line > 0 && `:${insight.line}`}
                        </p>
                        
                        <p className="text-sm text-muted-foreground mb-2">
                          {insight.details}
                        </p>
                        
                        <div className="glass-strong rounded-lg p-3 mt-3">
                          <p className="text-sm">
                            <span className="text-primary font-medium">Suggestion: </span>
                            <span className="text-foreground">{insight.suggestion}</span>
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {filteredInsights.length === 0 && (
            <div className="text-center py-12 animate-fade-in">
              <Info className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">No insights match filters</h3>
              <p className="text-muted-foreground">Try adjusting your filter criteria</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
