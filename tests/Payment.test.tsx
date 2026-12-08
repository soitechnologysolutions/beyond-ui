import React from 'react';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  PaymentCountdownTimer,
  PaymentStatusBanner,
  PaymentProcessingCard,
} from '../src/components/Payment';

describe('Payment Components', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('PaymentCountdownTimer', () => {
    test('renders with initial duration formatted as mm:ss', () => {
      render(<PaymentCountdownTimer duration={60} label="Prompt expires in" />);
      expect(screen.getByRole('timer')).toBeInTheDocument();
      expect(screen.getByText('01:00')).toBeInTheDocument();
    });

    test('counts down over time and calls onExpire when completed', () => {
      const onExpire = jest.fn();
      render(<PaymentCountdownTimer duration={3} onExpire={onExpire} />);

      expect(screen.getByText('00:03')).toBeInTheDocument();

      act(() => {
        jest.advanceTimersByTime(1000);
      });
      expect(screen.getByText('00:02')).toBeInTheDocument();

      act(() => {
        jest.advanceTimersByTime(2000);
      });
      expect(screen.getByText('00:00')).toBeInTheDocument();
      expect(onExpire).toHaveBeenCalledTimes(1);
    });

    test('renders circular variant correctly', () => {
      render(
        <PaymentCountdownTimer
          variant="circular"
          duration={45}
          size="lg"
          label="Remaining"
        />
      );
      expect(screen.getByRole('timer')).toBeInTheDocument();
      expect(screen.getByText('00:45')).toBeInTheDocument();
    });

    test('renders linear progress variant correctly', () => {
      render(
        <PaymentCountdownTimer
          variant="linear"
          duration={30}
          label="Time Left"
        />
      );
      expect(screen.getByRole('timer')).toBeInTheDocument();
      expect(screen.getByText('00:30')).toBeInTheDocument();
    });
  });

  describe('PaymentStatusBanner', () => {
    test('renders initiating state for mpesa', () => {
      render(<PaymentStatusBanner status="initiating" provider="mpesa" />);
      expect(
        screen.getByText('Requesting M-Pesa STK Push...')
      ).toBeInTheDocument();
    });

    test('renders awaiting_prompt state for mpesa with amount', () => {
      render(
        <PaymentStatusBanner
          status="awaiting_prompt"
          provider="mpesa"
          amount={1500}
          currency="KES"
        />
      );
      expect(screen.getByText('M-Pesa STK Push Sent')).toBeInTheDocument();
      expect(screen.getByText('KES 1,500')).toBeInTheDocument();
    });

    test('renders retry button on failed status and handles click', async () => {
      jest.useRealTimers();
      const user = userEvent.setup();
      const onRetry = jest.fn();

      render(
        <PaymentStatusBanner
          status="failed"
          onRetry={onRetry}
          retryLabel="Retry Payment"
        />
      );

      const retryBtn = screen.getByRole('button', { name: /retry payment/i });
      expect(retryBtn).toBeInTheDocument();

      await user.click(retryBtn);
      expect(onRetry).toHaveBeenCalledTimes(1);
    });

    test('renders manual check button on awaiting_prompt when onManualCheck provided', async () => {
      jest.useRealTimers();
      const user = userEvent.setup();
      const onManualCheck = jest.fn();

      render(
        <PaymentStatusBanner
          status="awaiting_prompt"
          onManualCheck={onManualCheck}
          checkStatusLabel="I Have Authorized"
        />
      );

      const checkBtn = screen.getByRole('button', { name: /i have authorized/i });
      expect(checkBtn).toBeInTheDocument();

      await user.click(checkBtn);
      expect(onManualCheck).toHaveBeenCalledTimes(1);
    });

    test('renders manual check button on failed status to verify previous attempt', async () => {
      jest.useRealTimers();
      const user = userEvent.setup();
      const onManualCheck = jest.fn();
      const onRetry = jest.fn();

      render(
        <PaymentStatusBanner
          status="failed"
          onManualCheck={onManualCheck}
          onRetry={onRetry}
          checkStatusLabel="Verify Previous Payment"
        />
      );

      const checkBtn = screen.getByRole('button', { name: /verify previous payment/i });
      expect(checkBtn).toBeInTheDocument();
      await user.click(checkBtn);
      expect(onManualCheck).toHaveBeenCalledTimes(1);
    });

    test('renders manual check button on expired status with default label', async () => {
      jest.useRealTimers();
      const user = userEvent.setup();
      const onManualCheck = jest.fn();

      render(
        <PaymentStatusBanner
          status="expired"
          onManualCheck={onManualCheck}
        />
      );

      const checkBtn = screen.getByRole('button', { name: /verify previous payment/i });
      expect(checkBtn).toBeInTheDocument();
      await user.click(checkBtn);
      expect(onManualCheck).toHaveBeenCalledTimes(1);
    });
  });

  describe('PaymentProcessingCard', () => {
    test('renders complete card with provider info, amount and steps', () => {
      render(
        <PaymentProcessingCard
          provider="mpesa"
          status="awaiting_prompt"
          amount={2500}
          currency="KES"
          accountOrPhone="254712345678"
          reference="REF-TEST-12345"
        />
      );

      expect(screen.getByText('M-Pesa STK Push')).toBeInTheDocument();
      expect(screen.getByText('254712345678')).toBeInTheDocument();
      expect(screen.getAllByText(/2,500/).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('M-Pesa Authorization Steps')).toBeInTheDocument();
      expect(screen.getAllByText(/REF-TEST-12345/).length).toBeGreaterThanOrEqual(1);
    });
  });
});
