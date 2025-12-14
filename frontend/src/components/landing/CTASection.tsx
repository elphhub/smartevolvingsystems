import { Button } from "@/components/ui/button";
import { ArrowRight, Github, Upload } from "lucide-react";
import { Link } from "react-router-dom";

export function CTASection() {
  return (
    <section className="py-24 relative">
      <div className="absolute inset-0 bg-gradient-to-t from-primary/5 to-transparent" />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-3xl mx-auto text-center glass-strong rounded-2xl p-12 border border-primary/20 glow-primary animate-fade-in-up">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Ready to <span className="gradient-text">Analyze</span> Your Project?
          </h2>
          <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
            Upload your GitHub repository or ZIP file and let our AI agents 
            provide insights and safe improvements.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button variant="hero" size="xl" asChild>
              <Link to="/upload">
                <Upload className="h-5 w-5" />
                Upload Project
              </Link>
            </Button>
            <Button variant="hero-outline" size="xl" asChild>
              <Link to="/upload">
                <Github className="h-5 w-5" />
                Connect GitHub
              </Link>
            </Button>
          </div>

          <p className="text-xs text-muted-foreground mt-6">
            No account required • Free analysis • No code leaves your control
          </p>
        </div>
      </div>
    </section>
  );
}
