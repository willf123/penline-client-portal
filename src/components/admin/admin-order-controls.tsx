"use client";

import * as React from "react";
import { FileUp, PenLine, RefreshCw, Send, UserCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/controls";
import { Avatar } from "@/components/ui/misc";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/overlay";
import { useAction } from "@/components/app/use-action";
import { adminUpdateOrderAction, deliverOrderAction } from "@/lib/actions/admin";
import { STATUSES } from "@/lib/catalog";
import type { OrderStatus, StaffMember } from "@/lib/types";

const NONE = "__none";

export function AdminOrderControls({
  orderId,
  orderTitle,
  status,
  writerId,
  editorId,
  staff,
}: {
  orderId: string;
  orderTitle: string;
  status: OrderStatus;
  writerId?: string;
  editorId?: string;
  staff: StaffMember[];
}) {
  const [s, setS] = React.useState<OrderStatus>(status);
  const [w, setW] = React.useState(writerId ?? NONE);
  const [e, setE] = React.useState(editorId ?? NONE);
  // Re-sync when the server state changes (after refresh()).
  const key = `${status}|${writerId}|${editorId}`;
  const [lastKey, setLastKey] = React.useState(key);
  if (key !== lastKey) {
    setLastKey(key);
    setS(status);
    setW(writerId ?? NONE);
    setE(editorId ?? NONE);
  }

  const writers = staff.filter((x) => x.role === "writer");
  const editors = staff.filter((x) => x.role !== "writer");
  const dirty = s !== status || w !== (writerId ?? NONE) || e !== (editorId ?? NONE);
  const save = useAction(adminUpdateOrderAction, { success: "Order updated" });

  return (
    <Card className="p-5">
      <h2 className="mb-4 text-lg font-semibold tracking-tight">Manage order</h2>
      <form
        className="flex flex-col gap-4"
        onSubmit={(ev) => {
          ev.preventDefault();
          save.execute({ orderId, status: s, writerId: w === NONE ? undefined : w, editorId: e === NONE ? undefined : e });
        }}
      >
        <Field label="Status" htmlFor="adm-status">
          <Select
            id="adm-status"
            icon={<RefreshCw />}
            value={s}
            onValueChange={(v) => setS(v as OrderStatus)}
            options={(Object.keys(STATUSES) as OrderStatus[]).map((k) => ({ value: k, label: STATUSES[k].label }))}
          />
        </Field>
        <Field label="Writer" htmlFor="adm-writer">
          <Select
            id="adm-writer"
            icon={<PenLine />}
            value={w}
            onValueChange={setW}
            options={[
              { value: NONE, label: "Unassigned" },
              ...writers.map((x) => ({ value: x.id, label: `${x.name} · ${x.activeOrders} active`, icon: <Avatar name={x.name} color={x.avatarColor} size={18} /> })),
            ]}
          />
        </Field>
        <Field label="Editor" htmlFor="adm-editor">
          <Select
            id="adm-editor"
            icon={<UserCheck />}
            value={e}
            onValueChange={setE}
            options={[
              { value: NONE, label: "Unassigned" },
              ...editors.map((x) => ({ value: x.id, label: x.name, icon: <Avatar name={x.name} color={x.avatarColor} size={18} /> })),
            ]}
          />
        </Field>
        <Button type="submit" variant="primary" disabled={!dirty || save.pending} className="self-start">
          {save.pending ? "Saving…" : "Save"}
        </Button>
      </form>
      {/* Outside the form above: React events bubble through portals, so a nested dialog form would also submit it. */}
      <div className="mt-4 border-t border-border pt-4">
        <DeliverDialog orderId={orderId} orderTitle={orderTitle} disabled={["cancelled", "draft", "completed"].includes(status)} />
      </div>
    </Card>
  );
}

function DeliverDialog({ orderId, orderTitle, disabled }: { orderId: string; orderTitle: string; disabled: boolean }) {
  const [open, setOpen] = React.useState(false);
  const [title, setTitle] = React.useState(orderTitle);
  const [body, setBody] = React.useState("");
  const [note, setNote] = React.useState("");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const deliver = useAction(deliverOrderAction, {
    success: "Delivered to client",
    successDescription: "They've been notified.",
    onSuccess: () => {
      setOpen(false);
      setBody("");
      setNote("");
    },
    onError: (r) => setErrors(r.fieldErrors ?? {}),
  });
  const words = body.split(/\s+/).filter(Boolean).length;

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 2_000_000) return setErrors({ body: "File is larger than 2 MB" });
    if (!/\.(md|markdown|txt)$/i.test(f.name)) return setErrors({ body: "Upload a .md or .txt file (Word upload arrives with Supabase Storage)" });
    setErrors({});
    setBody(await f.text());
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="dark" disabled={disabled} className="w-full">
          <Send /> Deliver to client
        </Button>
      </DialogTrigger>
      <DialogContent title="Deliver to client" description="The client is notified and can review, download or request a revision." className="max-w-2xl">
        <form
          className="flex flex-col gap-4"
          onSubmit={(ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            deliver.execute({ orderId, title, body, note });
          }}
        >
          <Field label="Title" htmlFor="dlv-title" error={errors.title}>
            <Input id="dlv-title" value={title} onChange={(ev) => setTitle(ev.target.value)} maxLength={200} />
          </Field>
          <Field
            label="Content (Markdown)"
            htmlFor="dlv-body"
            error={errors.body}
            hint={
              <span className="flex items-center justify-between">
                <span>{words.toLocaleString()} words</span>
                <label className="inline-flex cursor-pointer items-center gap-1 font-medium text-foreground hover:underline">
                  <FileUp className="size-3.5" /> Upload .md / .txt
                  <input type="file" accept=".md,.markdown,.txt,text/plain,text/markdown" className="sr-only" onChange={(ev) => onFile(ev.target.files?.[0])} />
                </label>
              </span>
            }
          >
            <Textarea id="dlv-body" rows={12} value={body} onChange={(ev) => setBody(ev.target.value)} placeholder={"# Title\n\nPaste the final content here…"} className="font-mono text-xs" aria-invalid={!!errors.body} />
          </Field>
          <Field label="Note to client" optional htmlFor="dlv-note">
            <Input id="dlv-note" value={note} onChange={(ev) => setNote(ev.target.value)} maxLength={1000} placeholder="e.g. Added two internal links as discussed." />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={deliver.pending || body.trim().length < 50}>
              {deliver.pending ? "Delivering…" : "Deliver"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
