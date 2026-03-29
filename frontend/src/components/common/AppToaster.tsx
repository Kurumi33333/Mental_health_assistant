import { Toaster } from 'sonner';
import { CheckCircle2, AlertCircle, Info, Loader2, XCircle } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';

export function AppToaster() {
  const { theme } = useTheme();

  return (
    <Toaster
      position="top-center"
      theme={theme}
      richColors={false}
      visibleToasts={3}
      gap={8}
      offset={20}
      mobileOffset={14}
      className="app-toaster"
      toastOptions={{
        duration: 3200,
        unstyled: true,
        classNames: {
          toast: 'app-toast',
          content: 'app-toast-content',
          title: 'app-toast-title',
          description: 'app-toast-description',
          icon: 'app-toast-icon',
          closeButton: 'app-toast-close',
          actionButton: 'app-toast-action',
          cancelButton: 'app-toast-cancel',
          success: 'app-toast-success',
          error: 'app-toast-error',
          info: 'app-toast-info',
          warning: 'app-toast-warning',
          loading: 'app-toast-loading',
          default: 'app-toast-default',
        },
      }}
      icons={{
        success: <CheckCircle2 className="h-3.5 w-3.5" />,
        error: <XCircle className="h-3.5 w-3.5" />,
        info: <Info className="h-3.5 w-3.5" />,
        warning: <AlertCircle className="h-3.5 w-3.5" />,
        loading: <Loader2 className="h-3.5 w-3.5 animate-spin" />,
      }}
    />
  );
}
