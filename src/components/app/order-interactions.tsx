"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { formatDistanceToNowStrict } from "date-fns";
import { Check, Copy, Download, Eye, FileCode2, FileText, MoreHorizontal, RotateCcw, Send, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea, Field } from "@/components/ui/input";
import { Dialog, DialogClose, DialogContent, DialogTrigger, Menu, MenuContent, MenuItem, MenuTrigger, MenuSeparator } from "@/components/ui/overlay";
import { Avatar, Badge } from "@/components/ui/misc";
import { ConfirmDialog } from "./confirm-dialog";
import { useAction } from "./use-action";
import {
  addCommentAction,
  approveOrderAction,
  cancelOrderAction,
  duplicateOrderAction,
  requestRevisionAction,
  submitDraftAction,
} from "@/lib/actions/client";
import { staffCommentAction } from "@/lib/actions/admin";
import type { Comment, OrderStatus } from "@/lib/types";

/* ---------------- Review (approve / revision) ---------------- */

export function ReviewActions({ orderId, orderTitle }: { orderId: string; orderTitle: string }) {
  const [notes, setNotes] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const approve = useAction(approveOrderAction, { success: "Approved", successDescription: `“${orderTitle}” is complete. Thank you!` });
  const revise = useAction(requestRevisionAction, {
    success: "Revision requested",
    successDescription: "Your writer has been notified.",
    onSuccess: () => {
      setOpen(false);
      setNotes("");
    },
  });
  const tooShort = notes.trim().length < 10;

  return (
    <div className="flex flex-wrap gap-2">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button disabled={approve.pending}>
            <RotateCcw /> Request revision
          </Button>
        </DialogTrigger>
        <DialogContent title="Request a revision" description={`Tell the writer what to change in “${orderTitle}”. Revisions are free within 14 days.`}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!tooShort) revise.execute({ orderId, notes });
            }}
          >
            <Field label="What should change?" htmlFor="rev-notes" hint="Be specific: reference sections or paste quotes.">
              <Textarea
                id="rev-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. The intro is too long. Cut it to 2 sentences and lead with the stat…"
                rows={5}
                maxLength={4000}
              />
            </Field>
            <div className="mt-6 flex justify-end gap-2">
              <DialogClose asChild>
                <Button type="button">Cancel</Button>
              </DialogClose>
              <Button type="submit" variant="primary" disabled={tooShort || revise.pending}>
                {revise.pending ? "Sending…" : "Send request"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <Button variant="primary" disabled={approve.pending} onClick={() => approve.execute(orderId)}>
        <Check /> {approve.pending ? "Approving…" : "Approve"}
      </Button>
    </div>
  );
}

/* ---------------- Order menu (duplicate / submit / cancel) ---------------- */

export function OrderMenu({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const router = useRouter();
  const [confirm, setConfirm] = React.useState(false);
  const dup = useAction(duplicateOrderAction, { success: "Order duplicated as a draft", onSuccess: (d) => router.push(`/orders/${d.id}`) });
  const submit = useAction(submitDraftAction, { success: "Order submitted", successDescription: "We'll assign a writer shortly." });
  const cancel = useAction(cancelOrderAction, { success: "Order cancelled" });
  const cancellable = ["draft", "submitted", "on_hold"].includes(status);

  return (
    <>
      {status === "draft" && (
        <Button variant="primary" disabled={submit.pending} onClick={() => submit.execute(orderId)}>
          <Send /> Submit order
        </Button>
      )}
      <Button variant="ghost" size="icon" aria-label="Duplicate order" disabled={dup.pending} onClick={() => dup.execute(orderId)}>
        <Copy />
      </Button>
      <Menu>
        <MenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="More actions">
            <MoreHorizontal />
          </Button>
        </MenuTrigger>
        <MenuContent>
          <MenuItem onSelect={() => dup.execute(orderId)}>
            <Copy /> Duplicate order
          </MenuItem>
          <MenuItem onSelect={() => router.push("/help")}>
            <Undo2 /> Contact support
          </MenuItem>
          {cancellable && (
            <>
              <MenuSeparator />
              <MenuItem destructive onSelect={() => setConfirm(true)}>
                <Trash2 /> Cancel order
              </MenuItem>
            </>
          )}
        </MenuContent>
      </Menu>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Cancel this order?"
        description="It hasn't started yet, so you won't be charged. This can't be undone."
        confirmLabel="Cancel order"
        destructive
        pending={cancel.pending}
        onConfirm={() => cancel.execute(orderId)}
      />
    </>
  );
}

/* ---------------- Deliverable actions ---------------- */

export function DeliverableActions({ id, title, body, admin }: { id: string; title: string; body: string; admin?: boolean }) {
  const base = `/api/deliverables/${id}${admin ? "?scope=admin&" : "?"}`;
  return (
    <div className="flex items-center gap-1">
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label="Preview">
            <Eye />
          </Button>
        </DialogTrigger>
        <DialogContent title={title} className="max-w-3xl">
          <iframe title={`Preview of ${title}`} src={`${base}format=html&inline=1`} sandbox="" className="h-[65vh] w-full rounded-lg border border-border bg-white" />
        </DialogContent>
      </Dialog>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Copy text"
        onClick={async () => {
          await navigator.clipboard.writeText(body);
          toast.success("Copied to clipboard");
        }}
      >
        <Copy />
      </Button>
      <Menu>
        <MenuTrigger asChild>
          <Button size="sm">
            <Download /> Download
          </Button>
        </MenuTrigger>
        <MenuContent>
          <MenuItem asChild>
            <a href={`${base}format=md`} download>
              <FileCode2 /> Markdown (.md)
            </a>
          </MenuItem>
          <MenuItem asChild>
            <a href={`${base}format=html`} download>
              <FileText /> Web page (.html)
            </a>
          </MenuItem>
          <MenuItem asChild>
            <a href={`${base}format=txt`} download>
              <FileText /> Plain text (.txt)
            </a>
          </MenuItem>
        </MenuContent>
      </Menu>
    </div>
  );
}

/* ---------------- Comments (optimistic) ---------------- */

export function CommentThread({
  orderId,
  comments,
  me,
  as = "client",
}: {
  orderId: string;
  comments: Comment[];
  me: { id: string; name: string; email: string; avatarColor: string };
  as?: "client" | "staff";
}) {
  const [optimistic, addOptimistic] = React.useOptimistic(comments, (state, c: Comment) => [...state, c]);
  const [body, setBody] = React.useState("");
  const [pending, startTransition] = React.useTransition();

  const submit = (e: React.FormEvent | React.KeyboardEvent) => {
    e.preventDefault();
    const text = body.trim();
    if (!text) return;
    setBody("");
    startTransition(async () => {
      addOptimistic({ id: `tmp_${Date.now()}`, orderId, author: me, isStaff: as === "staff", body: text, at: new Date().toISOString() });
      const res = await (as === "staff" ? staffCommentAction : addCommentAction)({ orderId, body: text });
      if (!res.ok) {
        toast.error(res.error);
        setBody(text);
      }
    });
  };

  return (
    <div>
      <ul className="flex flex-col gap-5 px-5 pb-2 pt-4" aria-live="polite">
        {optimistic.length === 0 && <li className="py-6 text-center text-[13px] text-muted-foreground">No messages yet. Questions for the team? Ask here.</li>}
        {optimistic.map((c) => (
          <li key={c.id} className={c.id.startsWith("tmp_") ? "flex gap-3 opacity-60" : "flex gap-3"}>
            <Avatar name={c.author.name} color={c.author.avatarColor} size={30} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[13px] font-semibold">{c.author.name}</span>
                {c.isStaff && <Badge tone="neutral">Team</Badge>}
                <span className="text-[11px] text-subtle-foreground" suppressHydrationWarning>
                  {c.id.startsWith("tmp_") ? "Sending…" : formatDistanceToNowStrict(new Date(c.at), { addSuffix: true })}
                </span>
              </div>
              <p className="mt-1 whitespace-pre-line break-words text-[13px] leading-relaxed text-foreground/85">{c.body}</p>
            </div>
          </li>
        ))}
      </ul>
      <form onSubmit={submit} className="m-5 mt-3 rounded-lg border border-input bg-card shadow-card focus-within:border-foreground/40 focus-within:ring-[3px] focus-within:ring-foreground/[0.06]">
        <label htmlFor={`comment-${orderId}`} className="sr-only">
          Write a message
        </label>
        <textarea
          id={`comment-${orderId}`}
          value={body}
          maxLength={4000}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit(e);
          }}
          rows={3}
          placeholder={as === "staff" ? "Reply to the client…" : "Write a message to your writer…"}
          className="block w-full resize-none rounded-t-lg bg-transparent px-3.5 py-3 text-[13px] outline-none placeholder:text-subtle-foreground"
        />
        <div className="flex items-center justify-between px-3 pb-2">
          <span className="text-[11px] text-subtle-foreground">Ctrl + Enter to send</span>
          <Button type="submit" variant="dark" size="sm" disabled={!body.trim() || pending}>
            <Send /> Send
          </Button>
        </div>
      </form>
    </div>
  );
}
