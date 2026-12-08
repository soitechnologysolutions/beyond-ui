import * as React from "react";
import { Copy, Check, Smartphone, ShieldCheck, RefreshCw } from "lucide-react";
import { cn } from "../../utils/cn";
import { PaymentStatusBanner, type PaymentFlowStatus } from "./PaymentStatusBanner";
import { PaymentCountdownTimer } from "./PaymentCountdownTimer";

export interface PaymentProcessingCardProps
  extends React.HTMLAttributes<HTMLDivElement> {
  provider: "mpesa" | "paystack" | "card" | "stripe" | "bank" | "wallet" | "generic";
  status: PaymentFlowStatus;
  amount?: number | string;
  currency?: string;
  accountOrPhone?: string;
  reference?: string;
  checkoutUrl?: string;
  timerDuration?: number;
  timerRemaining?: number;
  onExpire?: () => void;
  onRetry?: () => void;
  onCancel?: () => void;
  onManualCheck?: () => void;
  checkStatusLabel?: string;
  retryLabel?: string;
  statusTitle?: string;
  statusMessage?: string;
  isRetrying?: boolean;
  isChecking?: boolean;
  children?: React.ReactNode;
}

export const PaymentProcessingCard: React.FC<PaymentProcessingCardProps> = ({
  provider,
  status,
  amount,
  currency = "KES",
  accountOrPhone,
  reference,
  checkoutUrl,
  timerDuration = 60,
  timerRemaining,
  onExpire,
  onRetry,
  onCancel,
  onManualCheck,
  checkStatusLabel,
  retryLabel,
  statusTitle,
  statusMessage,
  isRetrying = false,
  isChecking = false,
  className,
  children,
  ...props
}) => {
  const [copied, setCopied] = React.useState(false);

  const handleCopyReference = () => {
    if (!reference) return;
    navigator.clipboard?.writeText(reference);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const providerLabel =
    provider === "mpesa"
      ? "M-Pesa STK Push"
      : provider === "paystack"
      ? "Paystack Secure Gateway"
      : provider === "card"
      ? "Credit / Debit Card"
      : provider === "stripe"
      ? "Stripe"
      : "Secure Checkout";

  const showTimer =
    (status === "awaiting_prompt" || status === "verifying") &&
    timerDuration > 0;

  return (
    <div
      className={cn(
        "w-full rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-6 shadow-sm flex flex-col gap-4 text-gray-900 dark:text-gray-100",
        className
      )}
      {...props}
    >
      {/* Header with provider info and amount */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100 dark:border-gray-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary-100 dark:bg-primary-950/60 border border-primary-200 dark:border-primary-800 flex items-center justify-center text-primary-600 dark:text-primary-400">
            {provider === "mpesa" ? (
              <Smartphone className="w-4 h-4" />
            ) : (
              <ShieldCheck className="w-4 h-4" />
            )}
          </div>
          <div>
            <h3 className="text-sm font-semibold">{providerLabel}</h3>
            {accountOrPhone && (
              <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                {accountOrPhone}
              </p>
            )}
          </div>
        </div>

        {amount !== undefined && (
          <div className="text-right">
            <span className="text-xs text-gray-500 dark:text-gray-400 block font-sans">
              Total Amount
            </span>
            <span className="text-base sm:text-lg font-bold font-mono text-gray-950 dark:text-gray-50">
              {currency}{" "}
              {typeof amount === "number" ? amount.toLocaleString() : amount}
            </span>
          </div>
        )}
      </div>

      {/* Countdown timer when prompt is active */}
      {showTimer && (
        <div className="flex items-center justify-between p-2.5 rounded-lg bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700/60">
          <span className="text-xs text-gray-600 dark:text-gray-400 flex items-center gap-1.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            Authorization active
          </span>
          <PaymentCountdownTimer
            duration={timerDuration}
            remaining={timerRemaining}
            onExpire={onExpire}
            variant="badge"
            label="Expires"
          />
        </div>
      )}

      {/* Status banner */}
      <PaymentStatusBanner
        status={status}
        provider={provider}
        title={statusTitle}
        message={statusMessage}
        amount={amount}
        currency={currency}
        reference={reference}
        checkoutUrl={checkoutUrl}
        onRetry={onRetry}
        onCancel={onCancel}
        onManualCheck={onManualCheck}
        checkStatusLabel={checkStatusLabel}
        retryLabel={retryLabel}
        isRetrying={isRetrying}
        isChecking={isChecking}
      />

      {/* Provider-specific step hints for mobile users */}
      {provider === "mpesa" && status === "awaiting_prompt" && (
        <div className="rounded-xl bg-gray-50 dark:bg-gray-800/40 p-3 sm:p-4 border border-gray-200 dark:border-gray-800">
          <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-2">
            M-Pesa Authorization Steps
          </h4>
          <ol className="space-y-1.5 text-xs text-gray-600 dark:text-gray-400 list-decimal list-inside leading-relaxed">
            <li>Check your phone screen for the prompt from Safaricom.</li>
            <li>Enter your secret 4-digit M-Pesa PIN.</li>
            <li>Press OK to authorize payment of {currency} {amount}.</li>
            <li>Stay on this page while we verify your transaction automatically.</li>
          </ol>
        </div>
      )}

      {/* Reference & copy block */}
      {reference && (
        <div className="flex items-center justify-between text-xs p-2 rounded-lg bg-gray-100 dark:bg-gray-800/60 text-gray-600 dark:text-gray-400 font-mono">
          <span className="truncate mr-2">Ref: {reference}</span>
          <button
            type="button"
            onClick={handleCopyReference}
            className="inline-flex items-center gap-1 text-[11px] font-sans font-medium text-primary-600 dark:text-primary-400 hover:underline shrink-0"
            title="Copy transaction reference"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-success-600" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      )}

      {children}
    </div>
  );
};
