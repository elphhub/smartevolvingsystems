import { Badge } from "@/components/ui/badge";
import { Bot, Scan, Code, Shield, FileCode, Activity, Brain, Wrench, CheckCircle2, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

const pipelineSteps = [
  {
    id: 0,
    name: "Project Intake",
    icon: Bot,
    description: "Accepts GitHub URL or ZIP, clones and validates project",
    output: "PROJECT_READY event",
  },
  {
    id: 1,
    name: "Project Scanner",
    icon: Scan,
    description: "Detects languages, frameworks, and structure",
    output: "Project metadata JSON",
  },
  {
    id: 2,
    name: "Static Analysis",
    icon: Code,
    description: "Analyzes code patterns without execution",
    output: "static_analysis.json",
  },
  {
    id: 3,
    name: "Security Audit",
    icon: Shield,
    description: "Checks dependencies for vulnerabilities",
    output: "Security risk report",
  },
  {
    id: 4,
    name: "Instrumentation",
    icon: FileCode,
    description: "Injects safe telemetry scripts",
    output: "Instrumented codebase",
  },
  {
    id: 5,
    name: "Feedback Collector",
    icon: Activity,
    description: "Receives and stores runtime telemetry",
    output: "Raw telemetry data",
  },
  {
    id: 6,
    name: "Feedback Analyzer",
    icon: Brain,
    description: "Converts telemetry to actionable insights",
    output: "Prioritized issues",
  },
  {
    id: 7,
    name: "Improvement Planner",
    icon: Wrench,
    description: "Plans safe code modifications",
    output: "Improvement plan",
  },
  {
    id: 8,
    name: "Code Modifier",
    icon: Code,
    description: "Applies low-risk improvements with diffs",
    output: "Modified code + rollback",
  },
  {
    id: 9,
    name: "Review & Report",
    icon: CheckCircle2,
    description: "Verifies changes and generates report",
    output: "Final report",
  },
];

export function AgentPipelineSection() {
  return (
    <section className="py-24 relative overflow-hidden">
      <div className="absolute inset-0">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-full bg-gradient-to-b from-primary/50 via-secondary/30 to-transparent" />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center mb-16 animate-fade-in-up">
          <Badge variant="glass" className="mb-4">Pipeline</Badge>
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            The <span className="gradient-text">Agent Pipeline</span>
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            A sequential flow of specialized AI agents, each handling one aspect 
            of the analysis and improvement process.
          </p>
        </div>

        <div className="max-w-4xl mx-auto space-y-4">
          {pipelineSteps.map((step, index) => {
            const Icon = step.icon;
            const isEven = index % 2 === 0;
            
            return (
              <div 
                key={step.id}
                className={cn(
                  "flex items-center gap-4 animate-fade-in-up",
                  isEven ? "flex-row" : "flex-row-reverse"
                )}
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                {/* Content Card */}
                <div className={cn(
                  "flex-1 glass p-4 rounded-xl border border-border/50 hover:border-primary/50 transition-all duration-300 group",
                  isEven ? "text-left" : "text-right"
                )}>
                  <div className={cn(
                    "flex items-center gap-3 mb-2",
                    !isEven && "flex-row-reverse"
                  )}>
                    <Badge variant="info" className="font-mono">AI-{step.id}</Badge>
                    <h3 className="font-semibold text-foreground">{step.name}</h3>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">{step.description}</p>
                  <p className="text-xs font-mono text-primary/80">→ {step.output}</p>
                </div>

                {/* Center Icon */}
                <div className="flex-shrink-0 relative">
                  <div className="w-12 h-12 rounded-full glass-strong flex items-center justify-center border border-primary/30 group-hover:border-primary/50 transition-all duration-300">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  {index < pipelineSteps.length - 1 && (
                    <div className="absolute top-full left-1/2 -translate-x-1/2 h-4 flex items-center">
                      <ArrowRight className="h-3 w-3 text-primary/50 rotate-90" />
                    </div>
                  )}
                </div>

                {/* Spacer */}
                <div className="flex-1" />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
