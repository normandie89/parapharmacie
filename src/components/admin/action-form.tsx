"use client";

import { createContext, startTransition, useActionState, useContext, type ReactNode } from "react";
import { useFormStatus } from "react-dom";

export type ActionState = { error?: string; success?: string } | undefined;
// Pending state of the surrounding <ActionForm> (useFormStatus doesn't see manual submissions)
const PendingContext = createContext(false);

export type FormAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;

/** Form bound to a server action, showing its error / success message. */
export function ActionForm({
  action,
  children,
  className,
}: {
  action: FormAction;
  children: ReactNode;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form
      action={formAction}
      className={className}
      // Submit manually so React doesn't clear the fields when the action returns an error
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => formAction(formData));
      }}
    >
      {state?.error && (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </div>
      )}
      {state?.success && (
        <div role="status" className="mb-4 rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800">
          {state.success}
        </div>
      )}
      <PendingContext.Provider value={pending}>{children}</PendingContext.Provider>
    </form>
  );
}

export function SubmitButton({
  children = "Enregistrer",
  pendingText = "Enregistrement…",
  className = "btn-primary",
}: {
  children?: ReactNode;
  pendingText?: string;
  className?: string;
}) {
  const status = useFormStatus();
  const pending = useContext(PendingContext) || status.pending;
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? pendingText : children}
    </button>
  );
}

/** Small form with a confirmation dialog, e.g. for delete buttons. */
export function ConfirmButton({
  action,
  confirm,
  children,
  className = "btn-danger",
  hidden,
}: {
  action: (formData: FormData) => void | Promise<void>;
  confirm: string;
  children: ReactNode;
  className?: string;
  hidden?: Record<string, string>;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(confirm)) e.preventDefault();
      }}
    >
      {hidden &&
        Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <SubmitButton className={className} pendingText="…">
        {children}
      </SubmitButton>
    </form>
  );
}
