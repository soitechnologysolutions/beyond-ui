import React, { useState } from 'react';
import { DesktopTourModalProps, DesktopTourStep } from './types';

const DEFAULT_TOUR_STEPS: DesktopTourStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to Desktop Workstation',
    subtitle: 'Desktop-Native Business Operating Environment',
    description: 'The desktop workspace transforms your web platform into a high-performance multi-window workstation. Experience true multitasking with dedicated, draggable, resizable application windows.',
    badge: 'Overview',
    icon: '💻',
  },
  {
    id: 'window-management',
    title: 'Window Management & Layouts',
    subtitle: 'Drag, Resize, Snap, Cascade & Tile',
    description: 'Effortlessly organize your workspace. Snap windows to split halves with Alt+Left/Right, tile all windows side-by-side, cascade them neatly, or minimize all to focus on the desktop with Alt+D.',
    badge: 'Alt + Space',
    icon: '🪟',
  },
  {
    id: 'spotlight',
    title: 'OmniSearch Command Palette',
    subtitle: 'Keyboard-First Navigation & Instant Dispatch',
    description: 'Press Ctrl+K or Alt+Space at any time to summon the Spotlight Command Palette. Search across installed enterprise apps, active open windows, cloud VFS files, and executive commands.',
    badge: 'Ctrl + K',
    icon: '⚡',
  },
  {
    id: 'ai-copilot',
    title: 'AI Workstation Copilot',
    subtitle: 'Natural Language Workstation Automation',
    description: 'Need to cascade windows or launch POS and inventory? Press Ctrl+J to ask your AI Copilot. Natural language commands are parsed and executed directly on your workstation canvas.',
    badge: 'Ctrl + J',
    icon: '✨',
  },
  {
    id: 'hardware-spooler',
    title: 'Hardware & Thermal Receipt Spooling',
    subtitle: 'ESC/POS Silent Printing & Cash Drawer Kick',
    description: 'Built-in thermal receipt spooler manages receipt printing queues (58mm, 80mm, A4), auto-cutter signals, and physical RJ11 cash drawer pulses with real-time status badges on your system tray.',
    badge: 'Hardware',
    icon: '🖨️',
  },
  {
    id: 'adaptive-stage',
    title: 'Adaptive Stage Manager & Kiosk',
    subtitle: 'Tablet Touch Ergonomics & Kiosk Lockdown',
    description: 'On compact screens or tablets, switch to Adaptive Stage Mode for focused single-app staging with thumb groups. In retail, activate Kiosk Lockdown to restrict cashier terminals to approved apps.',
    badge: 'Enterprise',
    icon: '🛡️',
  },
];

export const DesktopTourModal: React.FC<DesktopTourModalProps> = ({
  isOpen,
  onClose,
  onComplete,
  steps = DEFAULT_TOUR_STEPS,
  className = '',
}) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [dontShowAgain, setDontShowAgain] = useState(false);

  if (!isOpen) return null;

  const currentStep = steps[currentStepIndex] || steps[0];
  const isFirstStep = currentStepIndex === 0;
  const isLastStep = currentStepIndex === steps.length - 1;

  const handleNext = () => {
    if (isLastStep) {
      onComplete?.(dontShowAgain);
      onClose();
    } else {
      setCurrentStepIndex((prev) => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (!isFirstStep) {
      setCurrentStepIndex((prev) => prev - 1);
    }
  };

  const handleSkip = () => {
    onComplete?.(dontShowAgain);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Desktop Onboarding Tour"
      className={`fixed inset-0 z-[10005] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md ${className}`}
    >
      <div className="relative w-full max-w-xl overflow-hidden rounded-2xl bg-slate-900/95 border border-slate-700/80 shadow-2xl text-slate-100 flex flex-col">
        {/* Header bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/40">
          <div className="flex items-center gap-2">
            <span className="flex h-3 w-3 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-xs font-semibold tracking-wider text-cyan-400 uppercase">
              Workstation Onboarding Tour
            </span>
          </div>
          <span className="text-xs text-slate-400">
            Step {currentStepIndex + 1} of {steps.length}
          </span>
        </div>

        {/* Content body */}
        <div className="p-8 space-y-6">
          <div className="flex items-start gap-5">
            <div className="flex-shrink-0 flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border border-cyan-500/30 text-3xl shadow-inner">
              {currentStep.icon}
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold tracking-tight text-white">
                  {currentStep.title}
                </h3>
                {currentStep.badge && (
                  <span className="px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase bg-cyan-950 text-cyan-300 border border-cyan-800/80 rounded-full">
                    {currentStep.badge}
                  </span>
                )}
              </div>
              <p className="text-sm font-medium text-cyan-400">
                {currentStep.subtitle}
              </p>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-slate-300 bg-slate-800/40 p-4 rounded-xl border border-slate-800">
            {currentStep.description}
          </p>

          {/* Progress dots */}
          <div className="flex items-center justify-center gap-2 pt-2">
            {steps.map((step, idx) => (
              <button
                key={step.id}
                type="button"
                onClick={() => setCurrentStepIndex(idx)}
                aria-label={`Go to step ${idx + 1}`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  idx === currentStepIndex
                    ? 'w-8 bg-cyan-400 shadow-sm shadow-cyan-400/50'
                    : 'w-2 bg-slate-700 hover:bg-slate-600'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Footer controls */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-800 bg-slate-950/60">
          <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="rounded border-slate-700 bg-slate-800 text-cyan-500 focus:ring-cyan-500"
            />
            Don't show this again
          </label>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSkip}
              className="px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-white transition-colors"
            >
              Skip Tour
            </button>
            {!isFirstStep && (
              <button
                type="button"
                onClick={handlePrevious}
                className="px-4 py-1.5 text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors"
              >
                Previous
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="px-5 py-1.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg shadow-md shadow-cyan-400/20 transition-all font-medium"
            >
              {isLastStep ? 'Get Started' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
