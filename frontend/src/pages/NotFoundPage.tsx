import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Home, Mail, Phone } from 'lucide-react';
import { Button } from '../components/ui';

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = '404 Page Not Found - Automated Essay Scoring';
  }, []);

  return (
    <main className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4 py-12 bg-canvas">
      <div className="max-w-xl w-full text-center space-y-8 p-8 border border-base bg-surface rounded-xl shadow-sm">
        <div className="space-y-3">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-mono font-bold text-xl border border-zinc-200 dark:border-zinc-700">
            404
          </div>
          <h1 className="font-serif text-3xl md:text-4xl font-bold text-heading tracking-tight">
            Page Not Found
          </h1>
          <p className="text-sm md:text-base text-muted max-w-md mx-auto leading-relaxed">
            The page you requested could not be located on this server. It may have been moved, renamed, or is temporarily offline.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Button
            variant="primary"
            size="md"
            leftIcon={<Home className="w-4 h-4" />}
            onClick={() => navigate('/dashboard')}
            className="w-full sm:w-auto"
          >
            Back to Dashboard
          </Button>

          <Button
            variant="outline"
            size="md"
            leftIcon={<FileText className="w-4 h-4" />}
            onClick={() => navigate('/essays')}
            className="w-full sm:w-auto"
          >
            Essay Submissions
          </Button>
        </div>

        <div className="border-t border-faint pt-6 space-y-2 text-xs text-muted">
          <p className="font-medium text-heading">Need technical support or assistance?</p>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs">
            <a
              href="mailto:support@aes.local"
              className="inline-flex items-center gap-1.5 text-body hover:text-heading hover:underline transition-colors"
            >
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span>support@aes.local</span>
            </a>
            <span className="text-tertiary">|</span>
            <a
              href="tel:+18005550199"
              className="inline-flex items-center gap-1.5 text-body hover:text-heading hover:underline transition-colors"
            >
              <Phone className="w-3.5 h-3.5 shrink-0" />
              <span>+1 (800) 555-0199</span>
            </a>
          </div>
        </div>
      </div>
    </main>
  );
};

export default NotFoundPage;
