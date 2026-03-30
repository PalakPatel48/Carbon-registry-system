import { Link } from "wouter";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[80vh] w-full flex items-center justify-center">
      <div className="text-center bg-card p-12 rounded-3xl border shadow-xl max-w-md">
        <AlertCircle className="w-16 h-16 text-rose-500 mx-auto mb-6" />
        <h1 className="text-3xl font-display font-bold text-foreground mb-4">404 - Not Found</h1>
        <p className="text-muted-foreground mb-8">
          The registry page you are looking for does not exist or has been moved.
        </p>
        <Link 
          href="/" 
          className="inline-block bg-primary text-white px-8 py-3 rounded-xl font-semibold shadow-lg shadow-primary/20 hover:shadow-xl hover:-translate-y-0.5 transition-all"
        >
          Return to Dashboard
        </Link>
      </div>
    </div>
  );
}
