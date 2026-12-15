import * as React from 'react';
import { type FieldError } from 'react-hook-form';

import { Error } from './error';
import { Label } from './label';

type FieldWrapperProps = {
  label?: string;
  htmlFor?: string;
  className?: string;
  children: React.ReactNode;
  error?: FieldError | undefined;
};

export type FieldWrapperPassThroughProps = Omit<
  FieldWrapperProps,
  'className' | 'children'
>;

export const FieldWrapper = (props: FieldWrapperProps) => {
  const { label, htmlFor, error, children } = props;
  return (
    <div>
      {htmlFor ? (
        <>
          {label && <Label htmlFor={htmlFor}>{label}</Label>}
          <div className="mt-1">{children}</div>
        </>
      ) : (
        <Label>
          {label}
          <div className="mt-1">{children}</div>
        </Label>
      )}
      <Error errorMessage={error?.message} />
    </div>
  );
};
