import * as React from "react";
import { Cloud, HardDrive, Image as ImageIcon, Server } from "lucide-react";
import { cn } from "../../utils/cn";

export type StorageProviderType = "local" | "s3" | "gcp" | "cloudinary" | string;

export interface StorageGatewayBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  provider?: StorageProviderType;
  showIcon?: boolean;
  size?: "sm" | "md" | "lg";
  label?: string;
}

export const formatStorageProviderLabel = (provider?: string): string => {
  const norm = (provider || "local").toLowerCase().trim();
  switch (norm) {
    case "gcp":
    case "google":
    case "gcs":
      return "Google Cloud Storage";
    case "s3":
    case "aws":
    case "aws-s3":
      return "AWS S3 Bucket";
    case "cloudinary":
      return "Cloudinary CDN";
    case "local":
    default:
      return "Local Storage Gateway";
  }
};

export const StorageGatewayBadge: React.FC<StorageGatewayBadgeProps> = ({
  provider = "local",
  showIcon = true,
  size = "sm",
  label,
  className,
  ...props
}) => {
  const norm = (provider || "local").toLowerCase().trim();

  const getIcon = () => {
    switch (norm) {
      case "gcp":
      case "google":
      case "gcs":
        return <Cloud className={cn("text-sky-500", size === "sm" ? "w-3 h-3" : "w-4 h-4")} />;
      case "s3":
      case "aws":
      case "aws-s3":
        return <Cloud className={cn("text-amber-500", size === "sm" ? "w-3 h-3" : "w-4 h-4")} />;
      case "cloudinary":
        return <ImageIcon className={cn("text-indigo-500", size === "sm" ? "w-3 h-3" : "w-4 h-4")} />;
      case "local":
      default:
        return <HardDrive className={cn("text-emerald-500", size === "sm" ? "w-3 h-3" : "w-4 h-4")} />;
    }
  };

  const getStyleClasses = () => {
    switch (norm) {
      case "gcp":
      case "google":
      case "gcs":
        return "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/80";
      case "s3":
      case "aws":
      case "aws-s3":
        return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/80";
      case "cloudinary":
        return "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/80";
      case "local":
      default:
        return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/80";
    }
  };

  const sizeClasses = {
    sm: "text-[11px] px-2 py-0.5 gap-1",
    md: "text-xs px-2.5 py-1 gap-1.5",
    lg: "text-sm px-3 py-1.5 gap-2",
  };

  const displayLabel = label || formatStorageProviderLabel(provider);

  return (
    <span
      className={cn(
        "inline-flex items-center font-medium rounded-full border transition-colors select-none",
        sizeClasses[size],
        getStyleClasses(),
        className
      )}
      title={`Stored via: ${displayLabel}`}
      {...props}
    >
      {showIcon && getIcon()}
      <span>{displayLabel}</span>
    </span>
  );
};
