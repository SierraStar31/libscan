"use client";

import type { MouseEvent } from "react";
import { buttonStyles } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { backendPath } from "@/lib/api";
import { googleCalendarUrl } from "@/lib/calendar";

export function CalendarLink({
  loanId,
  title,
  code,
  dueDate,
  size = "sm",
}: {
  loanId: string;
  title: string;
  code: string;
  dueDate: string;
  size?: "sm" | "md";
}) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!/Android/i.test(navigator.userAgent)) return;
    event.preventDefault();
    window.location.href = googleCalendarUrl({ title, code, dueDate });
  }

  return (
    <a
      href={backendPath(`/api/loans/${loanId}/calendar.ics`)}
      onClick={handleClick}
      className={buttonStyles("secondary", size)}
    >
      <Icon name="calendar" className="size-4" />
      Tambahkan pengingat ke kalender
    </a>
  );
}
