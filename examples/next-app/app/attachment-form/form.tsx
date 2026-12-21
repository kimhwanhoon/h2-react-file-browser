"use client";

import { useId, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  FileBrowser,
  type Entry,
  type FileBrowserHandle,
} from "h2-react-file-browser";

type FormFields = { attachments: string[] };

export function AttachmentForm({ files }: { files: Entry[] }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty },
  } = useForm<FormFields>({
    defaultValues: { attachments: [] },
    shouldFocusError: false,
  });
  const [draft, setDraft] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState<string[]>();
  const picker = useRef<FileBrowserHandle>(null);
  const errorId = useId();

  return (
    <form
      onSubmit={handleSubmit(
        ({ attachments }) => setSubmitted(attachments),
        () => picker.current?.focusSearch(),
      )}
      onReset={(event) => {
        event.preventDefault();
        reset();
        setDraft([]);
        setSubmitted(undefined);
      }}
    >
      <Controller
        name="attachments"
        control={control}
        rules={{
          validate: (ids) => ids.length > 0 || "Select at least one image.",
        }}
        render={({ field, fieldState }) => (
          <fieldset
            aria-describedby={fieldState.error ? errorId : undefined}
            aria-invalid={fieldState.invalid || undefined}
          >
            <legend>Attachments</legend>
            <FileBrowser
              ref={picker}
              mode="picker"
              files={files}
              selectedIds={draft}
              onSelectionChange={setDraft}
              onConfirm={(entries) => {
                field.onChange(entries.map((entry) => entry.id));
                field.onBlur();
              }}
              onCancel={() => setDraft(field.value)}
              accept={["image/*"]}
              multiple
              maxSelection={2}
              height={340}
              sidebar={false}
            />
            {fieldState.error && (
              <p id={errorId} role="alert">
                {fieldState.error.message}
              </p>
            )}
            <output aria-label="Confirmed attachments">
              {field.value.length
                ? field.value
                    .map(
                      (id) => files.find((file) => file.id === id)?.name ?? id,
                    )
                    .join(", ")
                : "No confirmed attachments"}
            </output>
          </fieldset>
        )}
      />
      <p role="status">{isDirty ? "Changes pending" : "No changes"}</p>
      <button type="submit">Save article</button>{" "}
      <button type="reset">Reset attachments</button>
      {submitted && <p role="status">Saved IDs: {submitted.join(", ")}</p>}
    </form>
  );
}
