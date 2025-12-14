import { useState, useRef } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Github, Upload, FolderArchive, ArrowRight, CheckCircle2, Info } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import api from "@/lib/api";

type UploadMethod = "github" | "zip";

export default function UploadPage() {
  const [method, setMethod] = useState<UploadMethod>("github");
  const [githubUrl, setGithubUrl] = useState("");
  const [enableTelemetry, setEnableTelemetry] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [retryAttempts, setRetryAttempts] = useState(0);
  const [isAutoRetrying, setIsAutoRetrying] = useState(false);
  const MAX_UPLOAD_SIZE = 50 * 1024 * 1024; // 50MB
  const MAX_RETRIES = 3;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (method === "github" && !githubUrl) {
      toast({
        title: "GitHub URL required",
        description: "Please enter a valid GitHub repository URL.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      let project;
      if (method === 'github') {
        project = await api.cloneProject(githubUrl);
      } else {
        const file = selectedFile;
        if (!file) {
          toast({ title: 'File required', description: 'Please select a ZIP file', variant: 'destructive' });
          setIsLoading(false);
          return;
        }
        // client-side validation
        if (!file.name.toLowerCase().endsWith('.zip') && !['application/zip','application/x-zip-compressed'].includes(file.type)) {
          toast({ title: 'Invalid file type', description: 'Please select a .zip file', variant: 'destructive' });
          setIsLoading(false);
          return;
        }
        if (file.size > MAX_UPLOAD_SIZE) {
          toast({ title: 'File too large', description: `Max size is ${Math.round(MAX_UPLOAD_SIZE/1024/1024)}MB`, variant: 'destructive' });
          setIsLoading(false);
          return;
        }

        // upload with retry/backoff
        let uploaded = false;
        setUploadError(null);
        setRetryAttempts(0);
        for (let attempt = 0; attempt <= MAX_RETRIES && !uploaded; attempt++) {
          try {
            if (attempt > 0) {
              setIsAutoRetrying(true);
              setRetryAttempts(attempt);
              // exponential backoff
              await new Promise(r => setTimeout(r, Math.pow(2, attempt) * 500));
            }
            project = await api.uploadZip(file);
            uploaded = true;
            setIsAutoRetrying(false);
          } catch (err: any) {
            setUploadError(err?.message || String(err));
            // if last attempt, rethrow to surface to user
            if (attempt === MAX_RETRIES) {
              toast({ title: 'Upload failed', description: uploadError || String(err), variant: 'destructive' });
              setIsLoading(false);
              setIsAutoRetrying(false);
              return;
            }
          }
        }
      }

      // Optionally enable telemetry - send a small patch via runAnalysis to queue
      await api.runAnalysis(project._id || project.id || project._doc?._id);

      toast({ title: 'Project submitted!', description: 'Analysis pipeline started. Redirecting to dashboard...' });
      navigate('/dashboard');
    } catch (err: any) {
      toast({ title: 'Submission failed', description: err?.message || String(err), variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4 max-w-4xl">
          {/* Header */}
          <div className="text-center mb-12 animate-fade-in-up">
            <Badge variant="glass" className="mb-4">Upload</Badge>
            <h1 className="text-3xl md:text-4xl font-bold mb-4">
              Add Your <span className="gradient-text">Project</span>
            </h1>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Upload via GitHub URL or ZIP file. Our AI agents will analyze 
              your codebase and provide actionable insights.
            </p>
          </div>

          {/* Method Selection */}
          <div className="grid md:grid-cols-2 gap-4 mb-8">
            <button
              type="button"
              onClick={() => setMethod("github")}
              className={cn(
                "p-6 rounded-xl border transition-all duration-300 text-left",
                method === "github"
                  ? "glass-strong border-primary glow-primary"
                  : "glass border-border/50 hover:border-primary/50"
              )}
            >
              <div className="flex items-center gap-4">
                <div className={cn(
                  "w-12 h-12 rounded-lg flex items-center justify-center",
                  method === "github" ? "bg-primary/20" : "bg-muted"
                )}>
                  <Github className={cn(
                    "h-6 w-6",
                    method === "github" ? "text-primary" : "text-muted-foreground"
                  )} />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">GitHub Repository</h3>
                  <p className="text-sm text-muted-foreground">Paste a public repo URL</p>
                </div>
                {method === "github" && (
                  <CheckCircle2 className="h-5 w-5 text-primary ml-auto" />
                )}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMethod("zip")}
              className={cn(
                "p-6 rounded-xl border transition-all duration-300 text-left",
                method === "zip"
                  ? "glass-strong border-primary glow-primary"
                  : "glass border-border/50 hover:border-primary/50"
              )}
            >
              <div className="flex items-center gap-4">
                <div className={cn(
                  "w-12 h-12 rounded-lg flex items-center justify-center",
                  method === "zip" ? "bg-primary/20" : "bg-muted"
                )}>
                  <FolderArchive className={cn(
                    "h-6 w-6",
                    method === "zip" ? "text-primary" : "text-muted-foreground"
                  )} />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">ZIP Upload</h3>
                  <p className="text-sm text-muted-foreground">Upload a ZIP file</p>
                </div>
                {method === "zip" && (
                  <CheckCircle2 className="h-5 w-5 text-primary ml-auto" />
                )}
              </div>
            </button>
          </div>

          {/* Upload Form */}
          <Card variant="glass" className="animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
            <CardHeader>
              <CardTitle>Project Details</CardTitle>
              <CardDescription>
                {method === "github" 
                  ? "Enter your GitHub repository URL"
                  : "Upload your project as a ZIP file"
                }
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {method === "github" ? (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">
                      Repository URL
                    </label>
                    <Input
                      variant="glass"
                      placeholder="https://github.com/username/repository"
                      value={githubUrl}
                      onChange={(e) => setGithubUrl(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Must be a public repository
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-foreground">
                        Project File
                      </label>
                      <div onClick={() => fileInputRef.current?.click()} className="glass border-dashed border-2 border-border/50 rounded-xl p-8 text-center hover:border-primary/50 transition-colors cursor-pointer">
                        <Upload className="h-10 w-10 text-muted-foreground mx-auto mb-4" />
                        <p className="text-foreground font-medium mb-1">
                          Drop your ZIP file here
                        </p>
                        <p className="text-sm text-muted-foreground">
                          or click to browse
                        </p>
                        <input ref={(el) => { if (el) fileInputRef.current = el; }} type="file" accept=".zip" className="mt-4 w-full" onChange={(ev) => setSelectedFile(ev.target.files?.[0]||null)} />
                      </div>
                    </div>
                    {method === 'zip' && (
                      <div className="text-sm text-muted-foreground">
                        <div className="mt-2">{selectedFile ? (
                          <div className="flex items-center justify-between gap-2">
                            <div className="font-mono">{selectedFile.name} ({Math.round(selectedFile.size/1024)} KB)</div>
                            <Button variant="ghost" size="sm" onClick={() => { setSelectedFile(null); setUploadError(null); }}>Change</Button>
                          </div>
                        ) : (
                          <div className="text-xs">No file selected</div>
                        )}</div>
                        {uploadError && <div className="text-xs text-destructive mt-2">Error: {uploadError}</div>}
                        {isAutoRetrying && <div className="text-xs text-muted-foreground mt-1">Retrying upload... attempt {retryAttempts}/{MAX_RETRIES}</div>}
                      </div>
                    )}
                  </>
                )}

                {/* Telemetry Toggle */}
                <div className="glass rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Info className="h-5 w-5 text-primary" />
                      <div>
                        <p className="font-medium text-foreground">
                          Enable Runtime Feedback
                        </p>
                        <p className="text-sm text-muted-foreground">
                          Inject safe telemetry to collect runtime insights
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={enableTelemetry}
                      onCheckedChange={setEnableTelemetry}
                    />
                  </div>
                </div>

                {/* Warning Box */}
                <div className="bg-glow-warning/10 border border-glow-warning/30 rounded-xl p-4">
                  <h4 className="font-medium text-glow-warning mb-2">
                    Safe Analysis Promise
                  </h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• No destructive code changes</li>
                    <li>• Optional telemetry injection only</li>
                    <li>• No personal data collection</li>
                    <li>• Full diff and rollback for any modifications</li>
                  </ul>
                </div>

                <Button 
                  type="submit" 
                  variant="hero" 
                  size="lg" 
                  className="w-full"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <div className="h-5 w-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      Start Analysis
                      <ArrowRight className="h-5 w-5" />
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
