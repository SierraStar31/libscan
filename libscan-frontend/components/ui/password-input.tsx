"use client";

import { useState, type ComponentProps } from "react";
import { Input } from "./input";
import { Icon } from "./icons";

type PasswordInputProps = Omit<ComponentProps<"input">, "type">;

export function PasswordInput({ id, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Input
        id={id}
        type={visible ? "text" : "password"}
        className="pr-11"
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((value) => !value)}
        aria-pressed={visible}
        aria-label={visible ? "Sembunyikan password" : "Tampilkan password"}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-field text-muted hover:text-ink"
      >
        <Icon name={visible ? "eyeOff" : "eye"} className="size-5" />
      </button>
    </div>
  );
}
