import * as React from "react";
import {
  QrCode as QrIcon,
  Download,
  ExternalLink,
  Copy,
  Check,
  RefreshCw,
  Sparkles,
  Link as LinkIcon,
  Activity,
} from "lucide-react";
import { cn } from "../../utils/cn";
import { StorageGatewayBadge, type StorageProviderType } from "./StorageGatewayBadge";

export interface QrCodeDisplayProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "id" | "onCopy"> {
  id?: string | number;
  title?: string;
  description?: string;
  shortCode?: string;
  targetUrl: string;
  redirectUrl?: string;
  imageUrl?: string;
  dataUrl?: string;
  type?: "dynamic" | "static";
  status?: "active" | "paused" | "archived" | string;
  scansCount?: number;
  storageProvider?: StorageProviderType;
  storageKey?: string;
  size?: "sm" | "md" | "lg" | number;
  showStorageBadge?: boolean;
  showActions?: boolean;
  isRegenerating?: boolean;
  onDownload?: (format: "png" | "svg") => void;
  onRegenerate?: () => void;
  onCopy?: (text: string, type: "target" | "redirect") => void;
}

export const QrCodeDisplay: React.FC<QrCodeDisplayProps> = ({
  id,
  title,
  description,
  shortCode,
  targetUrl,
  redirectUrl,
  imageUrl,
  dataUrl,
  type = "dynamic",
  status = "active",
  scansCount = 0,
  storageProvider = "local",
  storageKey,
  size = "md",
  showStorageBadge = true,
  showActions = true,
  isRegenerating = false,
  onDownload,
  onRegenerate,
  onCopy,
  className,
  ...props
}) => {
  const [copiedTarget, setCopiedTarget] = React.useState(false);
  const [copiedRedirect, setCopiedRedirect] = React.useState(false);
  const [imgError, setImgError] = React.useState(false);

  const effectiveImageSrc = React.useMemo(() => {
    if (!imgError && imageUrl) return imageUrl;
    if (dataUrl) return dataUrl;
    return imageUrl || "";
  }, [imageUrl, dataUrl, imgError]);

  const previewDimensionClass = React.useMemo(() => {
    if (typeof size === "number") return "";
    switch (size) {
      case "sm":
        return "w-32 h-32";
      case "lg":
        return "w-64 h-64";
      case "md":
      default:
        return "w-48 h-48";
    }
  }, [size]);

  const customStyle = React.useMemo(() => {
    if (typeof size === "number") {
      return { width: `${size}px`, height: `${size}px` };
    }
    return undefined;
  }, [size]);

  const handleCopyTarget = () => {
    if (!targetUrl) return;
    navigator.clipboard?.writeText(targetUrl);
    setCopiedTarget(true);
    onCopy?.(targetUrl, "target");
    setTimeout(() => setCopiedTarget(false), 2000);
  };

  const handleCopyRedirect = () => {
    const url = redirectUrl || (shortCode ? `/q/${shortCode}` : targetUrl);
    if (!url) return;
    navigator.clipboard?.writeText(url);
    setCopiedRedirect(true);
    onCopy?.(url, "redirect");
    setTimeout(() => setCopiedRedirect(false), 2000);
  };

  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card text-card-foreground shadow-sm p-4 sm:p-5 transition-all duration-200",
        className
      )}
      {...props}
    >
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          {title && (
            <h3 className="text-base sm:text-lg font-semibold tracking-tight text-foreground flex items-center gap-2">
              <QrIcon className="w-5 h-5 text-primary shrink-0" />
              <span>{title}</span>
            </h3>
          )}
          {description && (
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 line-clamp-1">
              {description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 self-start sm:self-auto">
          {/* QR Type Badge */}
          <span
            className={cn(
              "text-[11px] font-semibold px-2 py-0.5 rounded-full border uppercase tracking-wider",
              type === "dynamic"
                ? "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800"
                : "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800"
            )}
          >
            {type}
          </span>

          {/* Status Badge */}
          <span
            className={cn(
              "text-[11px] font-medium px-2 py-0.5 rounded-full border",
              status === "active"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800"
            )}
          >
            {status}
          </span>

          {/* Storage Gateway Badge */}
          {showStorageBadge && <StorageGatewayBadge provider={storageProvider} size="sm" />}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex flex-col md:flex-row items-center gap-5">
        {/* QR Code Canvas / Image Display */}
        <div className="relative group shrink-0">
          <div
            style={customStyle}
            className={cn(
              "relative flex items-center justify-center p-3 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden",
              previewDimensionClass
            )}
          >
            {effectiveImageSrc ? (
              <img
                src={effectiveImageSrc}
                alt={title || "Generated QR Code"}
                className="w-full h-full object-contain"
                onError={() => setImgError(true)}
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-slate-400 gap-1 text-center p-2">
                <QrIcon className="w-10 h-10 stroke-1 animate-pulse" />
                <span className="text-[11px]">QR Loading...</span>
              </div>
            )}

            {isRegenerating && (
              <div className="absolute inset-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xs flex flex-col items-center justify-center gap-2">
                <RefreshCw className="w-6 h-6 text-primary animate-spin" />
                <span className="text-xs font-medium text-foreground">Regenerating...</span>
              </div>
            )}
          </div>

          {/* Scans Count Pill */}
          {type === "dynamic" && (
            <div className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-[11px] font-semibold px-2.5 py-0.5 rounded-full shadow flex items-center gap-1 whitespace-nowrap">
              <Activity className="w-3 h-3 text-emerald-400 dark:text-emerald-600" />
              <span>{scansCount} scans</span>
            </div>
          )}
        </div>

        {/* Destination & Meta Details */}
        <div className="flex-1 w-full space-y-3 min-w-0">
          {/* Target Destination Box */}
          <div className="p-3 rounded-lg border border-border bg-muted/40 text-xs space-y-1">
            <div className="flex items-center justify-between text-muted-foreground font-medium">
              <span className="flex items-center gap-1">
                <ExternalLink className="w-3.5 h-3.5 text-primary" />
                Scan Destination (Final Target):
              </span>
              <button
                type="button"
                onClick={handleCopyTarget}
                className="text-[11px] text-primary hover:underline flex items-center gap-1 font-medium cursor-pointer"
              >
                {copiedTarget ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" /> Copy Target
                  </>
                )}
              </button>
            </div>
            <p className="font-mono text-foreground break-all select-all font-medium">
              {targetUrl}
            </p>
          </div>

          {/* Dynamic Tracking Redirect Box (if dynamic) */}
          {type === "dynamic" && (redirectUrl || shortCode) && (
            <div className="p-3 rounded-lg border border-border bg-muted/20 text-xs space-y-1">
              <div className="flex items-center justify-between text-muted-foreground font-medium">
                <span className="flex items-center gap-1">
                  <LinkIcon className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                  Dynamic Tracking URL:
                </span>
                <button
                  type="button"
                  onClick={handleCopyRedirect}
                  className="text-[11px] text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1 font-medium cursor-pointer"
                >
                  {copiedRedirect ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" /> Copy Link
                    </>
                  )}
                </button>
              </div>
              <p className="font-mono text-muted-foreground break-all select-all">
                {redirectUrl || `/q/${shortCode}`}
              </p>
            </div>
          )}

          {/* Storage Details */}
          {storageKey && (
            <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
              <span className="truncate">Storage Key: <code className="font-mono">{storageKey}</code></span>
            </div>
          )}

          {/* Action Buttons */}
          {showActions && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {onDownload && (
                <>
                  <button
                    type="button"
                    onClick={() => onDownload("png")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download PNG
                  </button>
                  <button
                    type="button"
                    onClick={() => onDownload("svg")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-border bg-background hover:bg-muted text-foreground transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download SVG
                  </button>
                </>
              )}

              {onRegenerate && (
                <button
                  type="button"
                  disabled={isRegenerating}
                  onClick={onRegenerate}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-border bg-background hover:bg-muted text-foreground transition-colors disabled:opacity-50 cursor-pointer"
                  title="Regenerate cloud storage asset"
                >
                  <RefreshCw className={cn("w-3.5 h-3.5", isRegenerating && "animate-spin")} />
                  Refresh Asset
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
