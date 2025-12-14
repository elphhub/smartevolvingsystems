import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Scan, Shield, Zap, Code2, BarChart3, GitBranch } from "lucide-react";

const features = [
  {
    icon: Scan,
    title: "Static Analysis",
    description: "Deep code scanning detects complexity, duplications, and potential issues before runtime.",
  },
  {
    icon: Shield,
    title: "Security Audit",
    description: "Automated vulnerability detection in dependencies with risk assessment.",
  },
  {
    icon: Zap,
    title: "Runtime Telemetry",
    description: "Optional instrumentation captures real performance data and errors.",
  },
  {
    icon: Code2,
    title: "Safe Modifications",
    description: "AI-powered improvements with diffs and rollback capabilities.",
  },
  {
    icon: BarChart3,
    title: "Actionable Insights",
    description: "Clear priority-based recommendations with implementation guidance.",
  },
  {
    icon: GitBranch,
    title: "Multi-Agent Flow",
    description: "Specialized agents work in sequence for thorough analysis.",
  },
];

export function FeaturesSection() {
  return (
    <section className="py-24 relative">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-muted/5 to-transparent" />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center mb-16 animate-fade-in-up">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Powered by <span className="gradient-text">Intelligent Agents</span>
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Each agent specializes in a specific task, working together to provide 
            comprehensive analysis and safe improvements.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <Card 
                key={feature.title} 
                variant="interactive"
                className="animate-fade-in-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <CardHeader>
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle className="text-xl">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-muted-foreground">
                    {feature.description}
                  </CardDescription>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
