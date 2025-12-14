import { Bot, Scan, Shield, Code, Activity, Brain, FileCode, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const agents = [
  { id: 0, name: "Intake", icon: Bot, color: "text-primary", delay: 0 },
  { id: 1, name: "Scanner", icon: Scan, color: "text-glow-success", delay: 0.2 },
  { id: 2, name: "Static", icon: Code, color: "text-secondary", delay: 0.4 },
  { id: 3, name: "Security", icon: Shield, color: "text-glow-warning", delay: 0.6 },
  { id: 4, name: "Inject", icon: FileCode, color: "text-primary", delay: 0.8 },
  { id: 5, name: "Collect", icon: Activity, color: "text-glow-success", delay: 1 },
  { id: 6, name: "Analyze", icon: Brain, color: "text-secondary", delay: 1.2 },
  { id: 7, name: "Report", icon: CheckCircle, color: "text-primary", delay: 1.4 },
];

export function AgentFlowVisualization() {
  return (
    <div className="relative w-full aspect-square max-w-lg mx-auto">
      {/* Central Core */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
        <div className="relative">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center glow-primary-lg animate-pulse-slow">
            <Brain className="h-10 w-10 text-primary-foreground" />
          </div>
          <div className="absolute inset-0 rounded-full bg-primary/20 blur-2xl animate-pulse-slow" />
        </div>
      </div>

      {/* Orbital Rings */}
      <div className="absolute inset-8 rounded-full border border-border/30 animate-spin" style={{ animationDuration: "30s" }} />
      <div className="absolute inset-16 rounded-full border border-primary/20" />
      <div className="absolute inset-4 rounded-full border border-secondary/10" />

      {/* Agent Nodes */}
      {agents.map((agent, index) => {
        const angle = (index / agents.length) * 2 * Math.PI - Math.PI / 2;
        const radius = 42; // percentage from center
        const x = 50 + radius * Math.cos(angle);
        const y = 50 + radius * Math.sin(angle);
        const Icon = agent.icon;

        return (
          <div
            key={agent.id}
            className="absolute transform -translate-x-1/2 -translate-y-1/2 animate-fade-in"
            style={{
              left: `${x}%`,
              top: `${y}%`,
              animationDelay: `${agent.delay}s`,
            }}
          >
            <div className="relative group">
              {/* Glow effect */}
              <div className={cn(
                "absolute inset-0 rounded-xl blur-lg opacity-0 group-hover:opacity-50 transition-opacity duration-300",
                agent.color === "text-primary" && "bg-primary",
                agent.color === "text-secondary" && "bg-secondary",
                agent.color === "text-glow-success" && "bg-glow-success",
                agent.color === "text-glow-warning" && "bg-glow-warning",
              )} />
              
              {/* Node */}
              <div className="glass-strong p-3 rounded-xl border border-border/50 hover:border-primary/50 transition-all duration-300 hover:scale-110 cursor-pointer">
                <Icon className={cn("h-6 w-6", agent.color)} />
              </div>
              
              {/* Label */}
              <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-xs font-medium text-muted-foreground whitespace-nowrap">
                AI-{agent.id}
              </div>
            </div>
          </div>
        );
      })}

      {/* Connection Lines */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100">
        {agents.map((agent, index) => {
          const angle = (index / agents.length) * 2 * Math.PI - Math.PI / 2;
          const nextAngle = ((index + 1) / agents.length) * 2 * Math.PI - Math.PI / 2;
          const radius = 42;
          const x1 = 50 + radius * Math.cos(angle);
          const y1 = 50 + radius * Math.sin(angle);
          const x2 = 50 + radius * Math.cos(nextAngle);
          const y2 = 50 + radius * Math.sin(nextAngle);

          return (
            <line
              key={`line-${index}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="url(#lineGradient)"
              strokeWidth="0.3"
              strokeDasharray="2 2"
              className="animate-pulse-slow"
              style={{ animationDelay: `${index * 0.1}s` }}
            />
          );
        })}
        <defs>
          <linearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="hsl(186 100% 50% / 0.5)" />
            <stop offset="100%" stopColor="hsl(263 70% 50% / 0.5)" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
