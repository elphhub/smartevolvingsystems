import { Navbar } from "@/components/layout/Navbar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  FileText, Download, CheckCircle2, AlertTriangle, AlertCircle,
  Code, Shield, Zap, TrendingUp, ArrowRight, ExternalLink
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";
import api from "@/lib/api";

// report data is loaded from backend report endpoint; no local mock defaults
let reportData: any = { overallScore: 0, categories: [], improvements: [], summary: { high:0, medium:0, low:0, resolved:0 } };

export default function ReportPage() {
  const [project, setProject] = useState<any | null>(null);
  const [report, setReport] = useState<any>(reportData);

  useEffect(() => {
    let mounted = true;
    api.listProjects().then((list:any[]) => {
      const p = list?.[0];
      if (p && mounted) {
        setProject(p);
        api.getProject(p._id || p.id).then((full:any) => {
          // try to fetch report
          api.request?.('/projects/' + (p._id||p.id) + '/report')?.catch(()=>null);
        }).catch(()=>{});
      }
    }).catch(() => {});

    // try to fetch the report for the first project
    api.listProjects().then((list:any[]) => {
      const p = list?.[0];
      if (!p) return;
      api.getProject(p._id || p.id).then((full:any) => {
        if (mounted && full && full.report) setReport(full.report);
      }).catch(()=>{});
    }).catch(()=>{});

    return () => { mounted = false; };
  }, []);

  if (project) {
    reportData = { ...reportData, projectName: project.name, analyzedAt: project.createdAt };
  }
  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-glow-success";
    if (score >= 60) return "text-glow-warning";
    return "text-destructive";
  };

  const getScoreGradient = (score: number) => {
    if (score >= 80) return "from-glow-success to-glow-success/50";
    if (score >= 60) return "from-glow-warning to-glow-warning/50";
    return "from-destructive to-destructive/50";
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4 max-w-5xl">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8 animate-fade-in-up">
            <div>
              <Badge variant="success" className="mb-2">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                Analysis Complete
              </Badge>
              <h1 className="text-2xl md:text-3xl font-bold text-foreground">
                Final <span className="gradient-text">Report</span>
              </h1>
              <p className="text-muted-foreground mt-1">
                {reportData.projectName} • Analyzed {new Date(reportData.analyzedAt).toLocaleDateString()}
              </p>
            </div>
            <Button variant="hero">
              <Download className="h-4 w-4" />
              Export PDF
            </Button>
          </div>

          {/* Overall Score */}
          <Card variant="glow" className="mb-8 animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
            <CardContent className="py-8">
              <div className="flex flex-col md:flex-row items-center gap-8">
                {/* Score Circle */}
                <div className="relative">
                  <div className={cn(
                    "w-32 h-32 rounded-full flex items-center justify-center",
                    "bg-gradient-to-br",
                    getScoreGradient(reportData.overallScore),
                    "p-1"
                  )}>
                    <div className="w-full h-full rounded-full bg-background flex items-center justify-center">
                      <div className="text-center">
                        <span className={cn("text-4xl font-bold", getScoreColor(report.overallScore || reportData.overallScore))}>
                          {report.overallScore || reportData.overallScore}
                        </span>
                        <p className="text-xs text-muted-foreground">/ 100</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Summary Stats */}
                <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 glass rounded-xl">
                    <div className="text-2xl font-bold text-destructive">{reportData.summary.high}</div>
                    <div className="text-sm text-muted-foreground">High Priority</div>
                  </div>
                  <div className="text-center p-4 glass rounded-xl">
                    <div className="text-2xl font-bold text-glow-warning">{reportData.summary.medium}</div>
                    <div className="text-sm text-muted-foreground">Medium</div>
                  </div>
                  <div className="text-center p-4 glass rounded-xl">
                    <div className="text-2xl font-bold text-primary">{reportData.summary.low}</div>
                    <div className="text-sm text-muted-foreground">Low</div>
                  </div>
                  <div className="text-center p-4 glass rounded-xl">
                    <div className="text-2xl font-bold text-glow-success">{reportData.summary.resolved}</div>
                    <div className="text-sm text-muted-foreground">Auto-Fixed</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Category Scores */}
          <Card variant="glass" className="mb-8 animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
            <CardHeader>
              <CardTitle>Category Breakdown</CardTitle>
              <CardDescription>Scores across different analysis dimensions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                  {(report.categories || reportData.categories).map((category: any) => {
                const Icon = category.icon || Code;
                return (
                  <div key={category.name} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Icon className={cn("h-5 w-5", category.color)} />
                        <span className="font-medium text-foreground">{category.name}</span>
                      </div>
                      <span className={cn("font-mono font-bold", getScoreColor(category.score))}>
                        {category.score}%
                      </span>
                    </div>
                    <Progress value={category.score} className="h-2" />
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Improvements */}
          <Card variant="glass" className="mb-8 animate-fade-in-up" style={{ animationDelay: "0.3s" }}>
            <CardHeader>
              <CardTitle>Improvements</CardTitle>
              <CardDescription>Applied and recommended changes</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {reportData.improvements.map((improvement, index) => (
                <div 
                  key={index}
                  className={cn(
                    "p-4 rounded-xl border",
                    improvement.type === "applied"
                      ? "bg-glow-success/10 border-glow-success/30"
                      : "bg-muted/50 border-border/50"
                  )}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        {improvement.type === "applied" ? (
                          <CheckCircle2 className="h-4 w-4 text-glow-success" />
                        ) : (
                          <ArrowRight className="h-4 w-4 text-muted-foreground" />
                        )}
                        <Badge variant={improvement.type === "applied" ? "success" : "outline"}>
                          {improvement.type === "applied" ? "Applied" : "Recommended"}
                        </Badge>
                        <Badge variant={improvement.risk === "low" ? "info" : "warning"}>
                          {improvement.risk} risk
                        </Badge>
                      </div>
                      <h4 className="font-medium text-foreground">{improvement.title}</h4>
                      <p className="text-sm font-mono text-muted-foreground mt-1">{improvement.file}</p>
                    </div>
                    {improvement.type === "applied" && (
                      <Button variant="ghost" size="sm">
                        <ExternalLink className="h-4 w-4" />
                        View Diff
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Key Findings */}
          <Card variant="glass" className="animate-fade-in-up" style={{ animationDelay: "0.4s" }}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                Key Findings
              </CardTitle>
            </CardHeader>
            <CardContent className="prose prose-invert max-w-none">
              <div className="space-y-4 text-foreground">
                <div className="glass p-4 rounded-xl">
                  <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-glow-success" />
                    Strengths
                  </h4>
                  <ul className="text-sm text-muted-foreground space-y-1 ml-6 list-disc">
                    <li>Good test coverage for core modules</li>
                    <li>Consistent code formatting with Prettier</li>
                    <li>No critical security vulnerabilities in production dependencies</li>
                  </ul>
                </div>

                <div className="glass p-4 rounded-xl">
                  <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-glow-warning" />
                    Areas for Improvement
                  </h4>
                  <ul className="text-sm text-muted-foreground space-y-1 ml-6 list-disc">
                    <li>Several large functions exceed recommended complexity thresholds</li>
                    <li>Missing error boundaries could cause full-page crashes</li>
                    <li>API endpoints show inconsistent response times under load</li>
                  </ul>
                </div>

                <div className="glass p-4 rounded-xl">
                  <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-destructive" />
                    Critical Actions Required
                  </h4>
                  <ul className="text-sm text-muted-foreground space-y-1 ml-6 list-disc">
                    <li>Add try-catch blocks to async API calls in userService.js</li>
                    <li>Address null reference errors in useAuth hook</li>
                    <li>Update lodash to patch known prototype pollution vulnerability</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
