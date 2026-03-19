import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { apiRequest } from "@/lib/queryClient";
import {
  Briefcase,
  User,
  FileText,
  Sparkles,
  CheckCircle2,
  XCircle,
  ChevronRight,
  AlertCircle,
  TrendingUp,
  Moon,
  Sun,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface AnalysisResult {
  score: number;
  recommendation: "Strong Fit" | "Moderate Fit" | "Not Fit";
  strengths: string[];
  gaps: string[];
  summary: string;
}

function ScoreRing({ score }: { score: number }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const color =
    score >= 70
      ? "#22c55e"
      : score >= 45
      ? "#f59e0b"
      : "#ef4444";

  return (
    <div className="relative flex items-center justify-center w-36 h-36">
      <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 128 128">
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke="hsl(var(--muted))"
          strokeWidth="10"
        />
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{ transition: "stroke-dashoffset 1s ease" }}
        />
      </svg>
      <div className="flex flex-col items-center">
        <span className="text-3xl font-bold" style={{ color }} data-testid="text-score">
          {score}
        </span>
        <span className="text-xs text-muted-foreground font-medium">/ 100</span>
      </div>
    </div>
  );
}

function RecommendationBadge({ recommendation }: { recommendation: string }) {
  const config: Record<string, { bg: string; text: string; icon: React.ReactNode }> = {
    "Strong Fit": {
      bg: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
      text: "Strong Fit",
      icon: <CheckCircle2 className="w-4 h-4" />,
    },
    "Moderate Fit": {
      bg: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
      text: "Moderate Fit",
      icon: <AlertCircle className="w-4 h-4" />,
    },
    "Not Fit": {
      bg: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
      text: "Not Fit",
      icon: <XCircle className="w-4 h-4" />,
    },
  };

  const c = config[recommendation] ?? config["Moderate Fit"];

  return (
    <span
      data-testid="text-recommendation"
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold ${c.bg}`}
    >
      {c.icon}
      {c.text}
    </span>
  );
}

export default function Home() {
  const { toast } = useToast();
  const [darkMode, setDarkMode] = useState(false);
  const [form, setForm] = useState({ jd: "", name: "", resume: "" });
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const toggleDark = () => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  };

  const analyzeMutation = useMutation({
    mutationFn: async (data: { jd: string; name: string; resume: string }) => {
      const res = await apiRequest("POST", "/api/analyze", data);
      return res.json() as Promise<AnalysisResult>;
    },
    onSuccess: (data) => {
      setResult(data);
    },
    onError: () => {
      toast({
        title: "Analysis failed",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.jd.trim() || !form.name.trim() || !form.resume.trim()) {
      toast({
        title: "Missing fields",
        description: "Please fill in all three fields before analyzing.",
        variant: "destructive",
      });
      return;
    }
    analyzeMutation.mutate(form);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/90 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center flex-shrink-0">
              <TrendingUp className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-semibold text-base text-foreground tracking-tight">
              ResumeAI Screener
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs text-muted-foreground font-medium">
              Powered by Groq AI
            </span>
            <Button
              size="icon"
              variant="ghost"
              onClick={toggleDark}
              data-testid="button-toggle-dark"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8 text-center">
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2">
            AI Resume Screening
          </h1>
          <p className="text-muted-foreground text-base max-w-xl mx-auto">
            Paste a job description and resume to instantly evaluate candidate fit with
            detailed AI-powered insights.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                Screening Input
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="name" className="flex items-center gap-1.5 text-sm font-medium">
                    <User className="w-3.5 h-3.5 text-muted-foreground" />
                    Candidate Name
                  </Label>
                  <Input
                    id="name"
                    data-testid="input-candidate-name"
                    placeholder="e.g. Jane Doe"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="jd" className="flex items-center gap-1.5 text-sm font-medium">
                    <Briefcase className="w-3.5 h-3.5 text-muted-foreground" />
                    Job Description
                  </Label>
                  <Textarea
                    id="jd"
                    data-testid="input-job-description"
                    placeholder="Paste the full job description here..."
                    className="min-h-[160px] resize-y text-sm"
                    value={form.jd}
                    onChange={(e) => setForm((f) => ({ ...f, jd: e.target.value }))}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="resume" className="flex items-center gap-1.5 text-sm font-medium">
                    <FileText className="w-3.5 h-3.5 text-muted-foreground" />
                    Resume Text
                  </Label>
                  <Textarea
                    id="resume"
                    data-testid="input-resume"
                    placeholder="Paste the candidate's resume text here..."
                    className="min-h-[200px] resize-y text-sm"
                    value={form.resume}
                    onChange={(e) => setForm((f) => ({ ...f, resume: e.target.value }))}
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={analyzeMutation.isPending}
                  data-testid="button-analyze"
                >
                  {analyzeMutation.isPending ? (
                    <>
                      <span className="mr-2 h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin inline-block" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      Analyze Resume
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="flex flex-col gap-6">
            {!result && !analyzeMutation.isPending && (
              <Card className="shadow-sm flex-1 flex flex-col items-center justify-center min-h-[400px]">
                <div className="flex flex-col items-center gap-3 p-8 text-center">
                  <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                    <TrendingUp className="w-7 h-7 text-muted-foreground" />
                  </div>
                  <h3 className="font-semibold text-foreground">No analysis yet</h3>
                  <p className="text-sm text-muted-foreground max-w-xs">
                    Fill in the form and click Analyze Resume to see a detailed AI-powered
                    evaluation here.
                  </p>
                </div>
              </Card>
            )}

            {analyzeMutation.isPending && (
              <Card className="shadow-sm flex-1 flex flex-col items-center justify-center min-h-[400px]">
                <div className="flex flex-col items-center gap-4 p-8 text-center">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="h-7 w-7 border-3 border-primary border-t-transparent rounded-full animate-spin inline-block" style={{ borderWidth: 3 }} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-1">Analyzing resume...</h3>
                    <p className="text-sm text-muted-foreground">Groq AI is evaluating the candidate</p>
                  </div>
                </div>
              </Card>
            )}

            {result && !analyzeMutation.isPending && (
              <Card className="shadow-sm flex-1" data-testid="card-results">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-primary" />
                    Analysis Results
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-5">
                  <div className="flex items-center gap-6 p-4 rounded-md bg-muted/50">
                    <ScoreRing score={result.score} />
                    <div className="flex flex-col gap-2">
                      <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
                        Match Score
                      </p>
                      <RecommendationBadge recommendation={result.recommendation} />
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                        {result.summary}
                      </p>
                    </div>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center gap-1.5 mb-3">
                        <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400" />
                        <h4 className="text-sm font-semibold text-foreground">Strengths</h4>
                        <Badge variant="secondary" className="text-xs ml-auto">
                          {result.strengths.length}
                        </Badge>
                      </div>
                      <ul className="flex flex-col gap-2">
                        {result.strengths.map((s, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-foreground" data-testid={`text-strength-${i}`}>
                            <ChevronRight className="w-3.5 h-3.5 text-green-600 dark:text-green-400 mt-0.5 flex-shrink-0" />
                            <span className="leading-relaxed">{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5 mb-3">
                        <XCircle className="w-4 h-4 text-red-500 dark:text-red-400" />
                        <h4 className="text-sm font-semibold text-foreground">Gaps</h4>
                        <Badge variant="secondary" className="text-xs ml-auto">
                          {result.gaps.length}
                        </Badge>
                      </div>
                      <ul className="flex flex-col gap-2">
                        {result.gaps.map((g, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-foreground" data-testid={`text-gap-${i}`}>
                            <ChevronRight className="w-3.5 h-3.5 text-red-500 dark:text-red-400 mt-0.5 flex-shrink-0" />
                            <span className="leading-relaxed">{g}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <Separator />

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => setResult(null)}
                    data-testid="button-reset"
                  >
                    Clear Results
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>

      <footer className="border-t mt-12 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">
            ResumeAI Screener — Built with Groq AI
          </span>
          <span className="text-xs text-muted-foreground">
            Results are AI-generated and should complement, not replace, human judgment.
          </span>
        </div>
      </footer>
    </div>
  );
}
