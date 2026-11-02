"use client";

import { useEffect, useState } from "react";
import { Loader2, Send } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { ticketService } from "@/lib/api/tickets";

interface MessageUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  userName: string;
  title?: string;
  description?: string;
  subject: string;
  defaultMessage?: string;
  skipLabel?: string;
  onSent?: (ticketId: string) => void;
  onBeforeSend?: (message: string) => Promise<void>;
  onSkip?: () => void | Promise<void>;
}

export default function MessageUserDialog({
  open,
  onOpenChange,
  userId,
  userName,
  title = "Send a message",
  description,
  subject,
  defaultMessage = "",
  skipLabel = "Cancel",
  onSent,
  onBeforeSend,
  onSkip,
}: MessageUserDialogProps) {
  const { toast } = useToast();
  const [message, setMessage] = useState(defaultMessage);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (open) setMessage(defaultMessage);
  }, [open, defaultMessage]);

  const handleSend = async () => {
    const text = message.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      await onBeforeSend?.(text);
      const ticket = await ticketService.createTicket({
        subject,
        description: text,
        userId,
      });
      toast({
        title: "Message sent",
        description: `${userName} will be notified and can reply in the thread.`,
      });
      onOpenChange(false);
      onSent?.(ticket.id);
    } catch {
      toast({
        title: "Could not send message",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {description ??
              `Message ${userName}. They will get a notification and can reply; the conversation lives in Tickets.`}
          </DialogDescription>
        </DialogHeader>
        <Textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={6}
          placeholder="Write your message..."
          aria-label="Message"
        />
        <DialogFooter>
          <Button
            variant="outline"
            onClick={async () => {
              if (onSkip) {
                setSending(true);
                try {
                  await onSkip();
                } finally {
                  setSending(false);
                }
              }
              onOpenChange(false);
            }}
            disabled={sending}
          >
            {skipLabel}
          </Button>
          <Button onClick={handleSend} disabled={sending || !message.trim()}>
            {sending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Send className="mr-2 h-4 w-4" />
            )}
            Send message
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
