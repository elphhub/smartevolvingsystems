import { useState, useEffect } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  Bot, Scan, Code, Shield, FileCode, Activity, Brain, Wrench, CheckCircle2,
  FolderTree, Clock, AlertTriangle, ArrowRight, FileText
} from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import api from "@/lib/api";

const agents = [
  { id: 0, name: "Project Intake", icon: Bot, status: "completed" },
  { id: 1, name: "Project Scanner", icon: Scan, status: "completed" },
  { id: 2, name: "Static Analysis", icon: Code, status: "completed" },
  { id: 3, name: "Security Audit", icon: Shield, status: "running" },
  { id: 4, name: "Instrumentation", icon: FileCode, status: "pending" },
  { id: 5, name: "Feedback Collector", icon: Activity, status: "pending" },
  { id: 6, name: "Feedback Analyzer", icon: Brain, status: "pending" },
  { id: 7, name: "Improvement Planner", icon: Wrench, status: "pending" },
  { id: 8, name: "Code Modifier", icon: Code, status: "pending" },
  { id: 9, name: "Review & Report", icon: CheckCircle2, status: "pending" },
];

// NOTE: no mock insights — real insights come from backend `GET /projects/:id/feedback`

export default function Dashboard() {
  const [progress, setProgress] = useState(0);
  const [currentAgent, setCurrentAgent] = useState<number | null>(null);
  const [project, setProject] = useState<any>(null);
  const [insights, setInsights] = useState<any[]>([]);

  useEffect(() => {
    let mounted = true;
    api.listProjects().then((list:any[]) => {
      if (!mounted) return;
      const p = list?.[0];
      if (p) {
        setProject(p);
        const projectId = p._id || p.id;
        // fetch feedback for project
        api.getFeedback(projectId).then((fb:any[]) => setInsights(fb || []));
        // fetch real progress from backend
        fetch(`${import.meta.env.VITE_API_BASE || ''}/projects/${projectId}/progress`)
          .then((r) => r.json())
          .then((data) => { if (mounted) setProgress(data.percent || 0); })
          .catch(() => {});
        // initialize agents UI from project.agentsStatus if available
        if (p.agentsStatus) {
          const updated = agents.map((a) => ({ ...a, status: (p.agentsStatus[String(a.id)] || a.status) }));
          setAgentsUI(updated);
        }
      }
    }).catch(() => {});
    return () => { mounted = false; };
  }, []);

  // SSE for live updates
  useEffect(() => {
    if (!project) return;
    const id = project._id || project.id;
    const url = `${import.meta.env.VITE_API_BASE || ''}/projects/${id}/stream`;
    const es = new EventSource(url);
    es.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data);
        if (data.type === 'agent') {
          const agentIndex = Number(data.agent);
          setCurrentAgent(agentIndex);
          setAgentsUI((prev) => prev.map((a) => a.id === agentIndex ? { ...a, status: data.status || 'completed' } : a));
        }
        if (data.type === 'report') {
          // force refresh project data and insights
          api.listProjects().then((list:any[]) => { const p = list?.[0]; if (p) setProject(p); });
          api.getFeedback(id).then((fb:any[]) => setInsights(fb || []));
        }
      } catch (e) {
        // ignore parse errors
      }
    };
    es.onerror = () => { es.close(); };
    return () => { es.close(); };
  }, [project]);

  // keep a ref to agents array so SSE callbacks can update it
  const [agentsUI, setAgentsUI] = useState(agents);
  const agentsRef = { current: agentsUI } as any;

  // Periodically fetch real progress from backend
  useEffect(() => {
    if (!project) return;
    const projectId = project._id || project.id;
    const timer = setInterval(() => {
      fetch(`${import.meta.env.VITE_API_BASE || ''}/projects/${projectId}/progress`)
        .then((r) => r.json())
        .then((data) => setProgress(data.percent || 0))
        .catch(() => {});
    }, 1500);
    return () => clearInterval(timer);
  }, [project]);

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "completed": return "success";
      case "running": return "processing";
      case "pending": return "outline";
      default: return "outline";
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
              <div className="flex items-center gap-2 mb-2">
                <Badge variant={project?.status?.startsWith('analy') ? 'info' : 'glass'}>{project?.status || 'idle'}</Badge>
                <Badge variant="glass">{project?.sourceType || 'unknown'}</Badge>
              </div>
              <h1 className="text-2xl md:text-3xl font-bold text-foreground">
                {project?.name || 'No project selected'}
              </h1>
              <p className="text-muted-foreground text-sm font-mono mt-1">
                {project?.repoUrl || ''}
              </p>
            </div>
            <div className="flex gap-3">
              <Button variant="glass" asChild>
                <Link to="/insights">
                  <FileText className="h-4 w-4" />
                  View Insights
                </Link>
              </Button>
              <Button variant="hero" asChild>
                <Link to="/report">
                  View Report
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>

          {/* Progress Bar */}
          <Card variant="glass" className="mb-8 animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-foreground">Analysis Progress</span>
                <span className="text-sm text-primary font-mono">{progress}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </CardContent>
          </Card>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Agent Pipeline */}
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-xl font-semibold text-foreground">Agent Pipeline</h2>
              
              <div className="grid gap-3">
                {agentsUI.map((agent, index) => {
                  const Icon = agent.icon;
                  const isActive = agent.status === "running";
                  const isCompleted = agent.status === "completed";
                  
                  return (
                    <Card 
                      key={agent.id}
                      variant={isActive ? "glow" : "glass"}
                      className={cn(
                        "animate-fade-in-up transition-all duration-300",
                        isActive && "border-primary"
                      )}
                      style={{ animationDelay: `${index * 0.05}s` }}
                    >
                      <CardContent className="py-4">
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            "w-10 h-10 rounded-lg flex items-center justify-center",
                            isCompleted && "bg-glow-success/20",
                            isActive && "bg-primary/20 animate-pulse",
                            agent.status === "pending" && "bg-muted"
                          )}>
                            <Icon className={cn(
                              "h-5 w-5",
                              isCompleted && "text-glow-success",
                              isActive && "text-primary",
                              agent.status === "pending" && "text-muted-foreground"
                            )} />
                          </div>
                          
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs text-muted-foreground">
                                AI-{agent.id}
                              </span>
                              <span className="font-medium text-foreground">
                                {agent.name}
                              </span>
                            </div>
                          </div>

                          <Badge variant={getStatusVariant(agent.status)}>
                            {agent.status === "running" ? "Processing..." : agent.status}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Project Info */}
              <Card variant="glass" className="animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FolderTree className="h-5 w-5 text-primary" />
                    Project Info
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {project?.metadata ? (
                    <>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Languages</span>
                        <div className="flex gap-1">
                          {(project.metadata.languages || []).map((lang: string) => (
                            <Badge key={lang} variant="glass" className="text-xs">{lang}</Badge>
                          ))}
                        </div>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Frameworks</span>
                        <div className="flex gap-1">
                          {(project.metadata.frameworks || []).map((fw: string) => (
                            <Badge key={fw} variant="glass" className="text-xs">{fw}</Badge>
                          ))}
                        </div>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Files</span>
                        <span className="font-mono text-foreground">{project.metadata.files || 0}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Lines of Code</span>
                        <span className="font-mono text-foreground">{(project.metadata.lines || 0).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Has Tests</span>
                        <Badge variant={project.metadata.hasTests ? "success" : "warning"}>
                          {project.metadata.hasTests ? "Yes" : "No"}
                        </Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Complexity</span>
                        <Badge variant="info">{project.metadata.complexity || 'N/A'}</Badge>
                      </div>
                    </>
                  ) : (
                    <div className="text-sm text-muted-foreground">No metadata available for this project yet.</div>
                  )}
                </CardContent>
              </Card>

              {/* Quick Insights */}
              <Card variant="glass" className="animate-fade-in-up" style={{ animationDelay: "0.3s" }}>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-glow-warning" />
                    Early Insights
                  </CardTitle>
                  <CardDescription>From completed agents</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {insights && insights.length ? (
                    insights.map((insight: any, i: number) => (
                      <div key={i} className="p-3 rounded-lg bg-muted/50 border border-border/50">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-foreground">{insight.issue || insight.title || 'Insight'}</span>
                          <Badge variant={insight.priority === 'High' ? 'destructive' : insight.priority === 'Medium' ? 'warning' : 'info'} className="text-xs">{insight.priority || 'Info'}</Badge>
                        </div>
                        {insight.file && <p className="text-xs font-mono text-muted-foreground mb-1">{insight.file}</p>}
                        {insight.suggestion && <p className="text-xs text-muted-foreground">{insight.suggestion}</p>}
                      </div>
                    ))
                  ) : (
                    <div className="text-sm text-muted-foreground">No insights yet for this project.</div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
