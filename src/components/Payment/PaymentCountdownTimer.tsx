import * as React from "react";
import { Clock } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../utils/cn";

const timerVariants = cva(
  "inline-flex items-center gap-2 font-mono text-sm font-medium transition-colors",
  {
    variants: {
      variant: {
        badge: "px-3 py-1 rounded-full border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/60 text-gray-700 dark:text-gray-300",
        circular: "relative flex flex-col items-center justify-center",
        linear: "w-full flex flex-col gap-1.5",
      },
      status: {
        normal: "text-primary-600 dark:text-primary-400",
        warning: "text-warning-600 dark:text-warning-400 animate-pulse",
        danger: "text-danger-600 dark:text-danger-400 animate-pulse",
      },
    },
    defaultVariants: {
      variant: "badge",
      status: "normal",
    },
  }
);

export interface PaymentCountdownTimerProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof timerVariants> {
  duration?: number; // total seconds (default 60)
  remaining?: number; // controlled remaining seconds (optional)
  onExpire?: () => void;
  onTick?: (secondsLeft: number) => void;
  isPaused?: boolean;
  label?: string;
  warningThreshold?: number; // seconds remaining when warning starts (default 20)
  dangerThreshold?: number; // seconds remaining when danger starts (default 10)
  size?: "sm" | "md" | "lg";
  showIcon?: boolean;
}

export const PaymentCountdownTimer: React.FC<PaymentCountdownTimerProps> = ({
  duration = 60,
  remaining: controlledRemaining,
  onExpire,
  onTick,
  isPaused = false,
  label = "Prompt expires in",
  warningThreshold = 20,
  dangerThreshold = 10,
  variant = "badge",
  size = "md",
  showIcon = true,
  className,
  ...props
}) => {
  const isControlled = controlledRemaining !== undefined;
  const [internalRemaining, setInternalRemaining] = React.useState<number>(duration);

  const secondsLeft = Math.max(
    0,
    isControlled ? controlledRemaining : internalRemaining
  );

  const hasExpiredRef = React.useRef(false);

  React.useEffect(() => {
    if (!isControlled) {
      setInternalRemaining(duration);
      hasExpiredRef.current = false;
    }
  }, [duration, isControlled]);

  React.useEffect(() => {
    if (isPaused || secondsLeft <= 0) {
      if (secondsLeft <= 0 && !hasExpiredRef.current) {
        hasExpiredRef.current = true;
        onExpire?.();
      }
      return;
    }

    if (isControlled) {
      // Controlled timer only triggers expire callback when it hits 0
      return;
    }

    const interval = setInterval(() => {
      setInternalRemaining((prev) => {
        const next = prev - 1;
        onTick?.(Math.max(0, next));
        if (next <= 0) {
          clearInterval(interval);
          if (!hasExpiredRef.current) {
            hasExpiredRef.current = true;
            onExpire?.();
          }
          return 0;
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isPaused, isControlled, secondsLeft, onExpire, onTick]);

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const formattedTime = `${String(minutes).padStart(2, "0")}:${String(
    seconds
  ).padStart(2, "0")}`;

  const status =
    secondsLeft <= dangerThreshold
      ? "danger"
      : secondsLeft <= warningThreshold
      ? "warning"
      : "normal";

  const progressPercent = Math.min(
    100,
    Math.max(0, (secondsLeft / Math.max(1, duration)) * 100)
  );

  // Circular geometry
  const radius = size === "sm" ? 22 : size === "lg" ? 44 : 32;
  const strokeWidth = size === "sm" ? 3 : size === "lg" ? 5 : 4;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (progressPercent / 100) * circumference;

  const colorClass =
    status === "danger"
      ? "text-danger-600 dark:text-danger-400 stroke-danger-500 dark:stroke-danger-400 bg-danger-500"
      : status === "warning"
      ? "text-warning-600 dark:text-warning-400 stroke-warning-500 dark:stroke-warning-400 bg-warning-500"
      : "text-primary-600 dark:text-primary-400 stroke-primary-600 dark:stroke-primary-400 bg-primary-600";

  if (variant === "circular") {
    const dimension = (radius + strokeWidth) * 2;
    return (
      <div
        role="timer"
        aria-label={`${label} ${formattedTime}`}
        aria-valuenow={secondsLeft}
        aria-valuemin={0}
        aria-valuemax={duration}
        className={cn(timerVariants({ variant, status }), className)}
        {...props}
      >
        <svg
          width={dimension}
          height={dimension}
          className="transform -rotate-90"
        >
          <circle
            cx={dimension / 2}
            cy={dimension / 2}
            r={radius}
            strokeWidth={strokeWidth}
            className="stroke-gray-200 dark:stroke-gray-800 fill-transparent"
          />
          <circle
            cx={dimension / 2}
            cy={dimension / 2}
            r={radius}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className={cn("fill-transparent transition-all duration-500 ease-linear", colorClass)}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span
            className={cn(
              "font-mono font-bold tracking-tight",
              size === "sm" ? "text-xs" : size === "lg" ? "text-lg" : "text-sm",
              colorClass.split(" ")[0]
            )}
          >
            {formattedTime}
          </span>
          {label && size === "lg" && (
            <span className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wider font-sans">
              {label}
            </span>
          )}
        </div>
      </div>
    );
  }

  if (variant === "linear") {
    return (
      <div
        role="timer"
        aria-label={`${label} ${formattedTime}`}
        aria-valuenow={secondsLeft}
        aria-valuemin={0}
        aria-valuemax={duration}
        className={cn(timerVariants({ variant, status }), className)}
        {...props}
      >
        <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
          <span className="flex items-center gap-1 font-sans">
            {showIcon && <Clock className="w-3.5 h-3.5 text-gray-500" />}
            {label}
          </span>
          <span className={cn("font-mono font-semibold", colorClass.split(" ")[0])}>
            {formattedTime}
          </span>
        </div>
        <div className="w-full bg-gray-200 dark:bg-gray-800 rounded-full h-1.5 overflow-hidden">
          <div
            className={cn(
              "h-1.5 rounded-full transition-all duration-500 ease-linear",
              colorClass.split(" ").slice(-1)[0]
            )}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    );
  }

  // Default: badge
  return (
    <div
      role="timer"
      aria-label={`${label} ${formattedTime}`}
      aria-valuenow={secondsLeft}
      aria-valuemin={0}
      aria-valuemax={duration}
      className={cn(timerVariants({ variant, status }), className)}
      {...props}
    >
      {showIcon && <Clock className="w-3.5 h-3.5 text-current opacity-80" />}
      {label && <span className="text-xs text-gray-600 dark:text-gray-400 font-sans">{label}:</span>}
      <span className={cn("font-bold", colorClass.split(" ")[0])}>{formattedTime}</span>
    </div>
  );
};
