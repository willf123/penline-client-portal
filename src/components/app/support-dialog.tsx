"use client";

import * as React from "react";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/overlay";
import { useAction } from "./use-action";
import { sendSupportMessageAction } from "@/lib/actions/client";

export function SupportDialog() {
  const [open, setOpen] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const send = useAction(sendSupportMessageAction, {
    success: "Message sent",
    successDescription: "We'll reply by email, usually within 2 hours.",
    onSuccess: () => {
      setErrors({});
      setOpen(false);
    },
    onError: (r) => setErrors(r.fieldErrors ?? {}),
    silentErrors: true,
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="primary">
          <MessageCircle /> Message support
        </Button>
      </DialogTrigger>
      <DialogContent title="Message support" description="Our team typically replies within 2 hours, Mon–Fri.">
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            send.execute({ subject: String(fd.get("subject") ?? ""), body: String(fd.get("body") ?? "") });
          }}
        >
          <Field label="Subject" htmlFor="sup-subject" error={errors.subject}>
            <Input id="sup-subject" name="subject" maxLength={140} aria-invalid={!!errors.subject} />
          </Field>
          <Field label="How can we help?" htmlFor="sup-body" error={errors.body}>
            <Textarea id="sup-body" name="body" rows={5} maxLength={4000} aria-invalid={!!errors.body} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={send.pending}>
              {send.pending ? "Sending…" : "Send"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
