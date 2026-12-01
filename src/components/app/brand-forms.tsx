"use client";

import * as React from "react";
import { MoreHorizontal, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Dialog, DialogContent, Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/ui/overlay";
import { ConfirmDialog } from "./confirm-dialog";
import { useAction } from "./use-action";
import { deleteBrandProfileAction, saveBrandProfileAction, setDefaultBrandProfileAction } from "@/lib/actions/client";
import { TONES } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import type { BrandProfile } from "@/lib/types";

const lines = (s: string) =>
  s
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);

export function BrandProfileDialog({
  profile,
  open,
  onOpenChange,
}: {
  profile?: BrandProfile;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [tone, setTone] = React.useState<string[]>(profile?.tone ?? ["Professional"]);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const save = useAction(saveBrandProfileAction, {
    success: profile ? "Profile updated" : "Profile created",
    onSuccess: () => {
      setErrors({});
      onOpenChange(false);
    },
    onError: (r) => setErrors(r.fieldErrors ?? {}),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={profile ? `Edit “${profile.name}”` : "New brand voice profile"} description="Writers follow this on every order that uses it." className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const s = (k: string) => String(fd.get(k) ?? "");
            save.execute({
              id: profile?.id,
              name: s("name"),
              voice: s("voice"),
              tone,
              audience: s("audience"),
              dos: lines(s("dos")),
              donts: lines(s("donts")),
              references: lines(s("references")),
            });
          }}
        >
          <Field label="Profile name" htmlFor="bp-name" error={errors.name}>
            <Input id="bp-name" name="name" defaultValue={profile?.name} placeholder="e.g. Wavespace — Blog" maxLength={80} aria-invalid={!!errors.name} />
          </Field>
          <Field label="Voice" htmlFor="bp-voice" error={errors.voice} hint="How should we sound? One or two sentences.">
            <Textarea id="bp-voice" name="voice" rows={3} defaultValue={profile?.voice} maxLength={1000} aria-invalid={!!errors.voice} />
          </Field>
          <fieldset>
            <legend className="mb-2 text-xs font-medium text-foreground/80">Tone</legend>
            <div className="flex flex-wrap gap-1.5">
              {TONES.map((t) => {
                const on = tone.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setTone((x) => (on ? x.filter((y) => y !== t) : [...x, t].slice(0, 6)))}
                    className={cn(
                      "h-7 rounded-md border px-2.5 text-xs font-medium transition",
                      on ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-border-strong",
                    )}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
            {errors.tone && <p className="mt-2 text-xs text-danger">{errors.tone}</p>}
          </fieldset>
          <Field label="Audience" htmlFor="bp-audience" optional>
            <Input id="bp-audience" name="audience" defaultValue={profile?.audience} maxLength={300} />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Do (one per line)" htmlFor="bp-dos" optional error={errors.dos}>
              <Textarea id="bp-dos" name="dos" rows={4} defaultValue={profile?.dos.join("\n")} />
            </Field>
            <Field label="Don’t (one per line)" htmlFor="bp-donts" optional error={errors.donts}>
              <Textarea id="bp-donts" name="donts" rows={4} defaultValue={profile?.donts.join("\n")} />
            </Field>
          </div>
          <Field label="Reference links (one per line)" htmlFor="bp-refs" optional error={errors.references}>
            <Textarea id="bp-refs" name="references" rows={2} defaultValue={profile?.references.join("\n")} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={save.pending}>
              {save.pending ? "Saving…" : "Save profile"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function NewBrandProfileButton() {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        <Plus /> New profile
      </Button>
      {open && <BrandProfileDialog open={open} onOpenChange={setOpen} />}
    </>
  );
}

export function BrandProfileActions({ profile }: { profile: BrandProfile }) {
  const [edit, setEdit] = React.useState(false);
  const [confirm, setConfirm] = React.useState(false);
  const makeDefault = useAction(setDefaultBrandProfileAction, { success: "Default profile updated" });
  const del = useAction(deleteBrandProfileAction, { success: "Profile deleted" });
  return (
    <div className="flex items-center gap-2">
      <Button size="sm" onClick={() => setEdit(true)}>
        <Pencil /> Edit
      </Button>
      <Menu>
        <MenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`More actions for ${profile.name}`}>
            <MoreHorizontal />
          </Button>
        </MenuTrigger>
        <MenuContent>
          <MenuItem disabled={profile.isDefault} onSelect={() => makeDefault.execute(profile.id)}>
            <Star /> Set as default
          </MenuItem>
          <MenuSeparator />
          <MenuItem destructive onSelect={() => setConfirm(true)}>
            <Trash2 /> Delete profile
          </MenuItem>
        </MenuContent>
      </Menu>
      {edit && <BrandProfileDialog profile={profile} open={edit} onOpenChange={setEdit} />}
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`Delete “${profile.name}”?`}
        description="Orders that used it keep their briefs, but won't reference this profile anymore."
        confirmLabel="Delete"
        destructive
        pending={del.pending}
        onConfirm={() => del.execute(profile.id)}
      />
    </div>
  );
}
