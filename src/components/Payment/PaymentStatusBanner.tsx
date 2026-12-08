import * as React from "react";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  Smartphone,
  RefreshCw,
  ExternalLink,
} from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../utils/cn";

export type PaymentFlowStatus =
  | "idle"
  | "initiating"
  | "awaiting_prompt"
  | "verifying"
  | "completed"
  | "failed"
  | "expired"
  | "cancelled";

const bannerVariants = cva(
  "relative w-full rounded-xl border p-4 transition-all duration-200 flex flex-col gap-3",
  {
    variants: {
      status: {
        idle: "bg-gray-50 dark:bg-gray-900/60 border-gray-200 dark:border-gray-800 text-gray-800 dark:text-gray-200",
        initiating: "bg-primary-50 dark:bg-primary-950/40 border-primary-200 dark:border-primary-800 text-primary-900 dark:text-primary-200",
        awaiting_prompt: "bg-primary-50/70 dark:bg-primary-950/40 border-primary-300 dark:border-primary-700 text-primary-900 dark:text-primary-100",
        verifying: "bg-amber-50/80 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200",
        completed: "bg-success-50 dark:bg-success-950/40 border-success-300 dark:border-success-800 text-success-900 dark:text-success-200",
        failed: "bg-danger-50 dark:bg-danger-950/40 border-danger-300 dark:border-danger-800 text-danger-900 dark:text-danger-200",
        expired: "bg-warning-50 dark:bg-warning-950/40 border-warning-300 dark:border-warning-800 text-warning-900 dark:text-warning-200",
        cancelled: "bg-gray-100 dark:bg-gray-900/80 border-gray-300 dark:border-gray-700 text-gray-800 dark:text-gray-200",
      },
    },
    defaultVariants: {
      status: "idle",
    },
  }
);

export interface PaymentStatusBannerProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof bannerVariants> {
  status: PaymentFlowStatus;
  title?: string;
  message?: string;
  provider?: "mpesa" | "paystack" | "card" | "stripe" | "bank" | "wallet" | "generic";
  amount?: string | number;
  currency?: string;
  reference?: string;
  onRetry?: () => void;
  onCancel?: () => void;
  onManualCheck?: () => void;
  retryLabel?: string;
  cancelLabel?: string;
  checkStatusLabel?: string;
  checkoutUrl?: string;
  isRetrying?: boolean;
  isChecking?: boolean;
}

export const PaymentStatusBanner: React.FC<PaymentStatusBannerProps> = ({
  status,
  title,
  message,
  provider = "generic",
  amount,
  currency = "KES",
  reference,
  onRetry,
  onCancel,
  onManualCheck,
  retryLabel = "Try Again",
  cancelLabel = "Cancel",
  checkStatusLabel,
  checkoutUrl,
  isRetrying = false,
  isChecking = false,
  className,
  ...props
}) => {
  const defaultCheckStatusLabel =
    status === "failed" || status === "expired"
      ? "Verify Previous Payment"
      : "I Have Completed Payment";
  const resolvedCheckStatusLabel = checkStatusLabel || defaultCheckStatusLabel;
  const getDefaultTitle = (): string => {
    switch (status) {
      case "initiating":
        return provider === "mpesa"
          ? "Requesting M-Pesa STK Push..."
          : "Connecting to payment gateway...";
      case "awaiting_prompt":
        return provider === "mpesa"
          ? "M-Pesa STK Push Sent"
          : "Awaiting Payment Authorization";
      case "verifying":
        return "Verifying payment...";
      case "completed":
        return "Payment Successful!";
      case "failed":
        return "Payment Unsuccessful";
      case "expired":
        return "Payment Request Timed Out";
      case "cancelled":
        return "Payment Cancelled";
      case "idle":
      default:
        return "Payment Ready";
    }
  };

  const getDefaultMessage = (): string => {
    switch (status) {
      case "initiating":
        return provider === "mpesa"
          ? "Sending a payment prompt directly to your phone. Please keep your phone unlocked."
          : "Redirecting you to the secure checkout page...";
      case "awaiting_prompt":
        return provider === "mpesa"
          ? "Please check your phone screen, enter your M-Pesa PIN, and press OK to authorize."
          : "Please complete authorization in your payment provider window.";
      case "verifying":
        return "Confirming transaction receipt with the payment network. This usually takes just a few seconds.";
      case "completed":
        return "Your transaction has been confirmed and your order is being finalized.";
      case "failed":
        return "The transaction could not be completed or was declined. You have not been charged twice.";
      case "expired":
        return "No confirmation was received within the allowable time window. Please resend or try again.";
      case "cancelled":
        return "The payment session was cancelled. No money was deducted.";
      case "idle":
      default:
        return "Click to begin checkout.";
    }
  };

  const resolvedTitle = title || getDefaultTitle();
  const resolvedMessage = message || getDefaultMessage();

  const renderIcon = () => {
    switch (status) {
      case "initiating":
        return <Loader2 className="w-5 h-5 animate-spin text-primary-600 dark:text-primary-400 shrink-0" />;
      case "awaiting_prompt":
        return (
          <div className="relative shrink-0">
            <Smartphone className="w-5 h-5 text-primary-600 dark:text-primary-400" />
            <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary-500"></span>
            </span>
          </div>
        );
      case "verifying":
        return <Loader2 className="w-5 h-5 animate-spin text-amber-600 dark:text-amber-400 shrink-0" />;
      case "completed":
        return <CheckCircle2 className="w-5 h-5 text-success-600 dark:text-success-400 shrink-0" />;
      case "failed":
        return <XCircle className="w-5 h-5 text-danger-600 dark:text-danger-400 shrink-0" />;
      case "expired":
        return <AlertTriangle className="w-5 h-5 text-warning-600 dark:text-warning-400 shrink-0" />;
      case "cancelled":
        return <AlertTriangle className="w-5 h-5 text-gray-500 shrink-0" />;
      case "idle":
      default:
        return null;
    }
  };

  const hasActions =
    (status === "failed" || status === "expired" || status === "cancelled") &&
    (Boolean(onRetry) || Boolean(onCancel));

  const canManualCheck =
    (status === "awaiting_prompt" || status === "verifying" || status === "failed" || status === "expired") &&
    Boolean(onManualCheck);

  return (
    <div
      role="region"
      aria-live="polite"
      className={cn(bannerVariants({ status }), className)}
      {...props}
    >
      <div className="flex items-start gap-3">
        {renderIcon()}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold tracking-tight">
              {resolvedTitle}
            </h4>
            {amount !== undefined && (
              <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-white/70 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700">
                {currency} {typeof amount === "number" ? amount.toLocaleString() : amount}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm mt-1 leading-relaxed opacity-90">
            {resolvedMessage}
          </p>

          {reference && (
            <p className="text-[11px] font-mono text-gray-500 dark:text-gray-400 mt-1.5 break-all">
              Ref: <span className="font-semibold">{reference}</span>
            </p>
          )}

          {checkoutUrl && status === "awaiting_prompt" && (
            <div className="mt-2.5">
              <a
                href={checkoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-600 dark:text-primary-400 hover:underline"
              >
                <span>Open payment page in a new window</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </div>
      </div>

      {(hasActions || canManualCheck) && (
        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-black/5 dark:border-white/5">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 transition-colors"
            >
              {cancelLabel}
            </button>
          )}

          {canManualCheck && (
            <button
              type="button"
              onClick={onManualCheck}
              disabled={isChecking}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg text-white transition-colors disabled:opacity-50",
                status === "failed" || status === "expired"
                  ? "bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 shadow-xs"
                  : "bg-primary-600 hover:bg-primary-700"
              )}
            >
              {isChecking ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              {resolvedCheckStatusLabel}
            </button>
          )}

          {hasActions && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              disabled={isRetrying}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-danger-600 hover:bg-danger-700 text-white transition-colors disabled:opacity-50"
            >
              {isRetrying ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              {retryLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
