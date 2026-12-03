'use client';

import { CheckIcon, RepeatIcon } from 'lucide-react';
import { toast } from 'sonner';
import { FormAlert } from '@/components/form-alert';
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

  // One live region across both states, so screen readers hear the switch to "Request sent".
  return (
    <div className="space-y-3" aria-live="polite">
      {isSent ? (
        <Button
          size="lg"
          variant="secondary"
          disabled
          className="w-full motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 sm:w-auto"
        >
          <CheckIcon aria-hidden /> Request sent
        </Button>
      ) : (
        <Button
          size="lg"
          className="w-full sm:w-auto"
          disabled={request.isPending}
          onClick={() =>
            request.mutate(undefined, {
              onSuccess: () =>
                toast.success(
                  `Request sent. ${ownerName} will get an email with your books and your address.`,
                ),
            })
          }
        >
          <RepeatIcon aria-hidden />
          {request.isPending ? 'Sending…' : 'Request exchange'}
        </Button>
      )}
      <FormAlert message={otherError?.message} />
    </div>
  );
}
