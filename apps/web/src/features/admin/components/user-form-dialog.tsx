'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { FormAlert } from '@/components/form-alert';
import { FormTextField } from '@/components/form-text-field';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { AdminUser, Role } from '@/lib/api/types';
import { useCreateUser, useUpdateUser } from '../api';
import { createUserSchema, updateUserSchema, type CreateUserValues, type UpdateUserValues } from '../schemas';

const ROLE_OPTIONS = [
  { value: 'USER', label: 'User' },
  { value: 'ADMIN', label: 'Admin' },
] as const;

interface UserFormDialogProps {
  /** The user to edit; without it the dialog creates one. */
  user?: AdminUser;
  /** The signed-in admin: they can't take away their own admin role. */
  currentUserId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function UserFormDialog({ user, currentUserId, open, onOpenChange }: UserFormDialogProps) {
  const close = () => onOpenChange(false);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{user ? 'Edit user' : 'Add user'}</DialogTitle>
          <DialogDescription>
            {user ? user.email : 'They can sign in right away with this email and password.'}
          </DialogDescription>
        </DialogHeader>
        {open &&
          (user ? (
            <EditUserForm key={user.id} user={user} isSelf={user.id === currentUserId} onDone={close} />
          ) : (
            <CreateUserForm onDone={close} />
          ))}
      </DialogContent>
    </Dialog>
  );
}

function CreateUserForm({ onDone }: { onDone: () => void }) {
  const createUser = useCreateUser();
  const form = useForm<CreateUserValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: { name: '', email: '', password: '', role: 'USER' },
  });

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={form.handleSubmit((values) =>
        createUser.mutate(values, {
          onSuccess: (created) => {
            toast.success(`${created.name} can now sign in`);
            onDone();
          },
        }),
      )}
    >
      <FieldGroup>
        <FormTextField control={form.control} name="name" label="Name" autoFocus />
        <FormTextField control={form.control} name="email" label="Email" type="email" />
        <FormTextField
          control={form.control}
          name="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          description="At least 8 characters. Share it with them privately."
        />
        <Controller
          control={form.control}
          name="role"
          render={({ field }) => <RoleSelect value={field.value} onChange={field.onChange} />}
        />
        <FormAlert message={createUser.error?.message} />
      </FieldGroup>
      <FormFooter isPending={createUser.isPending} submitLabel="Add user" onCancel={onDone} />
    </form>
  );
}

function EditUserForm({ user, isSelf, onDone }: { user: AdminUser; isSelf: boolean; onDone: () => void }) {
  const updateUser = useUpdateUser(user.id);
  const form = useForm<UpdateUserValues>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: { name: user.name, email: user.email, role: user.role },
  });

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={form.handleSubmit((values) =>
        updateUser.mutate(values, {
          onSuccess: (updated) => {
            toast.success(`${updated.name} updated`);
            onDone();
          },
        }),
      )}
    >
      <FieldGroup>
        <FormTextField control={form.control} name="name" label="Name" autoFocus />
        <FormTextField control={form.control} name="email" label="Email" type="email" />
        <Controller
          control={form.control}
          name="role"
          render={({ field }) => (
            <RoleSelect
              value={field.value}
              onChange={field.onChange}
              isDisabled={isSelf}
              hint={isSelf ? 'You can’t remove your own admin role.' : undefined}
            />
          )}
        />
        <FormAlert message={updateUser.error?.message} />
      </FieldGroup>
      <FormFooter isPending={updateUser.isPending} submitLabel="Save changes" onCancel={onDone} />
    </form>
  );
}

function RoleSelect({
  value,
  onChange,
  isDisabled = false,
  hint,
}: {
  value: Role;
  onChange: (role: Role) => void;
  isDisabled?: boolean;
  hint?: string;
}) {
  return (
    <Field>
      <FieldLabel htmlFor="field-role">Role</FieldLabel>
      <Select
        items={ROLE_OPTIONS}
        value={value}
        onValueChange={(next) => next && onChange(next)}
        disabled={isDisabled}
      >
        <SelectTrigger id="field-role" className="h-9 w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {ROLE_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {hint && <FieldDescription>{hint}</FieldDescription>}
    </Field>
  );
}

function FormFooter({
  isPending,
  submitLabel,
  onCancel,
}: {
  isPending: boolean;
  submitLabel: string;
  onCancel: () => void;
}) {
  return (
    <DialogFooter>
      <Button type="button" variant="outline" onClick={onCancel}>
        Cancel
      </Button>
      <Button type="submit" disabled={isPending}>
        {isPending ? 'Saving…' : submitLabel}
      </Button>
    </DialogFooter>
  );
}
