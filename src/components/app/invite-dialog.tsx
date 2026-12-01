"use client";

import * as React from "react";
import { Mail, MoreHorizontal, UserCog, UserMinus, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Select } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogTrigger, Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from "@/components/ui/overlay";
import { ConfirmDialog } from "./confirm-dialog";
import { useAction } from "./use-action";
import { changeMemberRoleAction, inviteMemberAction, removeMemberAction } from "@/lib/actions/client";

const ROLES = [
  { value: "admin", label: "Admin" },
  { value: "member", label: "Member" },
  { value: "viewer", label: "Viewer" },
];

export function InviteDialog() {
  const [open, setOpen] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [role, setRole] = React.useState("member");
  const [error, setError] = React.useState<string>();
  const invite = useAction(inviteMemberAction, {
    success: "Invitation sent",
    successDescription: email,
    onSuccess: () => {
      setOpen(false);
      setEmail("");
      setError(undefined);
    },
    onError: (r) => setError(r.fieldErrors?.email ?? r.error),
    silentErrors: true,
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="primary">
          <UserPlus /> Invite member
        </Button>
      </DialogTrigger>
      <DialogContent title="Invite a teammate" description="They'll get an email with a link to join your workspace.">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            invite.execute({ email, role });
          }}
        >
          <div className="flex flex-col gap-4">
            <Field label="Email address" htmlFor="invite-email" error={error}>
              <Input id="invite-email" type="email" icon={<Mail />} placeholder="name@company.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error} autoFocus />
            </Field>
            <Field label="Role" htmlFor="invite-role">
              <Select id="invite-role" value={role} onValueChange={setRole} options={ROLES} />
            </Field>
          </div>
          <div className="mt-6 flex justify-end gap-2">
            <Button type="button" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={!email.trim() || invite.pending}>
              {invite.pending ? "Sending…" : "Send invite"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function MemberMenu({ id, name, role, invited }: { id: string; name: string; role: string; invited: boolean }) {
  const [confirm, setConfirm] = React.useState(false);
  const change = useAction(changeMemberRoleAction, { success: "Role updated" });
  const remove = useAction(removeMemberAction, { success: invited ? "Invitation revoked" : `${name} removed` });
  if (role === "owner") return <span className="block text-right text-xs text-subtle-foreground">Owner</span>;
  return (
    <>
      <Menu>
        <MenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`Manage ${name}`} disabled={change.pending || remove.pending}>
            <MoreHorizontal />
          </Button>
        </MenuTrigger>
        <MenuContent>
          <MenuLabel>Change role</MenuLabel>
          {ROLES.map((r) => (
            <MenuItem key={r.value} disabled={r.value === role} onSelect={() => change.execute(id, r.value)}>
              <UserCog /> {r.label}
              {r.value === role && <span className="ml-auto text-xs text-subtle-foreground">Current</span>}
            </MenuItem>
          ))}
          <MenuSeparator />
          <MenuItem destructive onSelect={() => setConfirm(true)}>
            <UserMinus /> {invited ? "Revoke invitation" : "Remove from team"}
          </MenuItem>
        </MenuContent>
      </Menu>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={invited ? "Revoke invitation?" : `Remove ${name}?`}
        description={invited ? "The invite link will stop working." : "They'll lose access to this workspace immediately."}
        confirmLabel={invited ? "Revoke" : "Remove"}
        destructive
        pending={remove.pending}
        onConfirm={() => remove.execute(id)}
      />
    </>
  );
}
