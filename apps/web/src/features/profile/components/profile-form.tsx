'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { FormAlert } from '@/components/form-alert';
import { FormTextField } from '@/components/form-text-field';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { UserAvatar } from '@/components/user-avatar';
import { ImageUploadButton } from '@/features/uploads/components/image-upload-button';
import type { User } from '@/lib/api/types';
import { useUpdateProfile } from '../api';
import { profileSchema, type ProfileValues } from '../schemas';

export function ProfileForm({ user }: { user: User }) {
  const updateProfile = useUpdateProfile();
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name, email: user.email, avatarUrl: user.avatarUrl ?? '' },
  });
  const [name, avatarUrl] = useWatch({ control: form.control, name: ['name', 'avatarUrl'] });
  const isAvatarUrlValid = profileSchema.shape.avatarUrl.safeParse(avatarUrl).success;

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={form.handleSubmit((values) =>
        updateProfile.mutate(values, {
          onSuccess: (saved) => {
            toast.success('Profile saved');
            form.reset({ name: saved.name, email: saved.email, avatarUrl: saved.avatarUrl ?? '' });
          },
        }),
      )}
    >
      <div className="flex items-center gap-4">
        <UserAvatar
          user={{ name: name || user.name, avatarUrl: isAvatarUrlValid && avatarUrl ? avatarUrl : null }}
          className="size-16 text-lg"
        />
        <div className="min-w-0">
          <p className="truncate font-medium">{name || user.name}</p>
          <p className="text-sm text-muted-foreground">{user.role === 'ADMIN' ? 'Admin' : 'Member'}</p>
        </div>
      </div>
      <FieldGroup>
        <FormTextField control={form.control} name="name" label="Name" autoComplete="name" />
        <FormTextField control={form.control} name="email" label="Email" type="email" autoComplete="email" />
        <FormTextField
          control={form.control}
          name="avatarUrl"
          label="Avatar link"
          type="url"
          autoComplete="url"
          inputMode="url"
          placeholder="https://"
          description="Optional: paste a link or upload a photo. Without one we show your initials."
        />
        <ImageUploadButton
          label="Upload a photo"
          onUploaded={(url) => form.setValue('avatarUrl', url, { shouldDirty: true, shouldValidate: true })}
        />
        <FormAlert message={updateProfile.error?.message} />
      </FieldGroup>
      <Button type="submit" className="w-fit" disabled={updateProfile.isPending || !form.formState.isDirty}>
        {updateProfile.isPending ? 'Saving…' : 'Save changes'}
      </Button>
    </form>
  );
}
