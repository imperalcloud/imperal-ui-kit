import React__default from 'react';

interface FieldProps {
    label?: React__default.ReactNode;
    /** Optional id for the <label> element itself, so a non-labelable control
     *  (e.g. a contenteditable editor) can reference it via aria-labelledby. */
    labelId?: string;
    /** Optional externally-generated control id. Needed when the control's
     *  attributes are built before render (e.g. TipTap's useEditor), so the
     *  component must know descriptionId/errorId up front. Defaults to useId(). */
    controlId?: string;
    description?: React__default.ReactNode;
    error?: React__default.ReactNode;
    required?: boolean;
    children: (ids: {
        id: string;
        descriptionId?: string;
        errorId?: string;
    }) => React__default.ReactNode;
    className?: string;
}
declare function Field({ label, labelId, controlId, description, error, required, children, className }: FieldProps): React__default.JSX.Element;
declare function InlineError({ children, id }: {
    children: React__default.ReactNode;
    id?: string;
}): React__default.JSX.Element;
declare function Skeleton({ className, width, height, label }: {
    className?: string;
    width?: string;
    height?: string;
    label?: string;
}): React__default.JSX.Element;
declare function ActionProgress({ label, value }: {
    label?: string;
    value?: number;
}): React__default.JSX.Element;
type ToastTone = 'info' | 'success' | 'warning' | 'danger';
interface ToastContextValue {
    notify: (message: string, tone?: ToastTone) => string;
    dismiss: (id: string) => void;
}
declare function ToastProvider({ children, duration }: {
    children: React__default.ReactNode;
    duration?: number;
}): React__default.JSX.Element;
declare function useToast(): ToastContextValue;

export { ActionProgress as A, Field as F, InlineError as I, Skeleton as S, ToastProvider as T, type FieldProps as a, useToast as u };
