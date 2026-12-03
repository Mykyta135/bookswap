'use client';

import { CheckIcon, RepeatIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { isApiError } from '@/lib/api/errors';
import { useRequestExchange } from '../api';

interface ExchangeRequestButtonProps {
  bookId: string;
  ownerName: string;
}

export function ExchangeRequestButton({ bookId, ownerName }: ExchangeRequestButtonProps) {
  const request = useRequestExchange(bookId);
  // 409: asked before (maybe in another tab); for the user that's the same as "sent".
  const isSent = request.isSuccess || isApiError(request.error, 409);
  const otherError = request.error && !isSent ? request.error : null;

  if (isSent) {
    return (
      <Button size="lg" variant="secondary" disabled className="w-full sm:w-auto">
        <CheckIcon aria-hidden /> Request sent
      </Button>
    );
  }

  return (
    <div className="space-y-2">
      <Button
        size="lg"
        className="w-full sm:w-auto"
        disabled={request.isPending}
        onClick={() =>
          request.mutate(undefined, {
            onSuccess: () =>
              toast.success(`Request sent. ${ownerName} will get an email with your books and your address.`),
          })
        }
      >
        <RepeatIcon aria-hidden />
        {request.isPending ? 'Sending…' : 'Request exchange'}
      </Button>
      {otherError && (
        <p role="alert" className="text-sm text-destructive">
          {otherError.message}
        </p>
      )}
    </div>
  );
}
