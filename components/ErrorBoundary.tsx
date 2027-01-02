
import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCcw, Home } from 'lucide-react';
import { logError } from '../services/logService';
import { isBenignError } from '../services/telemetryService';
import { isChunkLoadError, isStaleBundleError, recoverFromStaleChunk } from '../utils/chunkRecovery.ts';
import { reportError } from '../services/errorReportService.ts';
import ReportProblemButton from './ReportProblemButton.tsx';
import { errorCodeFor, errorCategory } from '../utils/errorReport.ts';

interface Props {
  children: ReactNode;
}

interface State { hasError: boolean; error: Error | null; reportStatus?: string; recoveryFailed?: boolean; }

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Stale hashed chunk after a deploy: clear caches + reload once,
    // automatically. Teacher should never see a scary error for an update.
    if (isStaleBundleError(error)) {
      void reportError({ type: 'chunk_load', error }).then(r=>this.setState({reportStatus:r.ok?`Report sent · Code ${r.code}`:`Report could not be sent · Code ${r.code}`}));
      // Silent recovery first. Only if navigation has not happened after a
      // grace period (real loop) do we reveal manual controls.
      window.setTimeout(() => this.setState({ recoveryFailed: true }), 3500);
      void recoverFromStaleChunk(error);
      return;
    }
    console.error('Uncaught rendering error:', error, errorInfo);
    logError(error, 'react_error', { componentStack: errorInfo.componentStack });
    void reportError({ type: 'react_error', error }).then(r=>this.setState({reportStatus:r.ok?`Report sent · Code ${r.code}`:`Report could not be sent · Code ${r.code}`}));
  }

  private handleGlobalError = (event: ErrorEvent) => {
    const error = event.error || event.message;
    const msg = error instanceof Error ? error.message : String(error || '');
    if (isBenignError(msg, error)) return;

    console.error('Caught global error:', event.error);
    logError(error, 'error');
    void reportError({ type: 'error', error });
  };

  private handleUnhandledRejection = (event: PromiseRejectionEvent) => {
    const reason = event.reason;
    if (!reason) return; // Ignore empty rejections

    let message = "Unknown promise rejection";
    if (reason instanceof Error) {
      message = reason.message;
    } else if (typeof reason === 'string') {
      message = reason;
    } else if (reason !== null && typeof reason === 'object') {
      try {
        message = JSON.stringify(reason);
      } catch (e) {
        message = "Object rejection (could not stringify)";
      }
    }

    if (isBenignError(message, reason)) {
      return; // Ignore benign environment noise
    }

    console.warn('Caught unhandled promise rejection:', reason);
    try {
      logError(message, 'promise_rejection', { 
        rawReason: reason,
        location: window.location.href,
        userAgent: navigator.userAgent
      }).catch(() => {});
      void reportError({ type: 'promise_rejection', message });
    } catch (e) {}
  };

  public componentDidMount() {
    window.addEventListener('error', this.handleGlobalError);
    window.addEventListener('unhandledrejection', this.handleUnhandledRejection);
  }

  public componentWillUnmount() {
    window.removeEventListener('error', this.handleGlobalError);
    window.removeEventListener('unhandledrejection', this.handleUnhandledRejection);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    if (isStaleBundleError(this.state.error)) {
      void recoverFromStaleChunk(this.state.error, { force: true });
      return;
    }
    window.location.reload();
  };

  public render() {
    if (this.state.hasError && isStaleBundleError(this.state.error) && !this.state.recoveryFailed) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans" role="status" aria-live="polite">
          <div className="text-center">
            <div className="w-12 h-12 mx-auto mb-5 rounded-full border-4 border-slate-200 border-t-[#0D2B52] animate-spin" />
            <p className="text-slate-700 font-bold">Updating SmartPE…</p>
            <p className="text-slate-500 text-sm mt-1">One moment. Your data is safe.</p>
          </div>
        </div>
      );
    }
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans">
          <div className="max-w-md w-full bg-white rounded-[2.5rem] p-10 shadow-2xl border border-slate-100 text-center animate-in zoom-in-95 duration-500">
            <div className="w-20 h-20 bg-rose-50 rounded-[2rem] flex items-center justify-center text-rose-500 mx-auto mb-8 shadow-xl shadow-rose-500/10">
              <AlertTriangle size={40} />
            </div>
            
            <h1 className="text-3xl font-black text-slate-900 mb-4 tracking-tight uppercase">
              {isStaleBundleError(this.state.error) ? 'App updated' : 'Something went wrong'}
            </h1>
            <p className="text-slate-500 text-sm font-medium mb-8 leading-relaxed">
              {isStaleBundleError(this.state.error)
                ? 'A new version is available. The page is refreshing automatically. If it does not, tap Reload App. Your data is safe.'
                : 'The application encountered an unexpected error. This might be due to a temporary connection issue or a system glitch.'}
            </p>


            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={this.handleReset}
                className="flex items-center justify-center space-x-2 py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/20"
              >
                <RefreshCcw size={16} />
                <span>Reload App</span>
              </button>
              <button
                onClick={() => { window.location.assign('/'); }}
                className="flex items-center justify-center space-x-2 py-4 bg-white border-2 border-slate-100 text-slate-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-50 transition-all"
              >
                <Home size={16} />
                <span>Go Home</span>
              </button>
            </div>
            <p className="text-xs font-bold text-slate-500 mt-4">Error code: {errorCodeFor(this.state.error?.message||'error')} · Type: {errorCategory(this.state.error?.message||'')}{this.state.reportStatus ? ` · ${this.state.reportStatus}` : ' · Sending report…'}</p><div className="mt-4"><ReportProblemButton variant="error" /></div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;

export class SectionBoundary extends Component<{children:ReactNode;label?:string},{hasError:boolean;error:Error|null;reportStatus?:string;recoveryFailed?:boolean}> {
  state={hasError:false,error:null as Error|null,reportStatus:undefined as string|undefined,recoveryFailed:false};
  static getDerivedStateFromError(error:Error){return{hasError:true,error};}
  componentDidCatch(error:Error){ if(isStaleBundleError(error)){ window.setTimeout(()=>this.setState({recoveryFailed:true}),3500); void recoverFromStaleChunk(error); } void reportError({type:isStaleBundleError(error)?'chunk_load':'react_error',error}).then(r=>this.setState({reportStatus:r.ok?'Report sent':'Report could not be sent'})); }
  render(){ if(this.state.hasError && isStaleBundleError(this.state.error) && !this.state.recoveryFailed) return <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold text-slate-600" role="status">Updating SmartPE… One moment.</div>; if(this.state.hasError) return <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm font-bold text-amber-800">{this.props.label||'This section'} could not load. The rest of the report is below. Code: {errorCodeFor(this.state.error?.message||'section')} · Type: {errorCategory(this.state.error?.message||'')}{this.state.reportStatus?` · ${this.state.reportStatus}`:''}</div>; return this.props.children; }
}
