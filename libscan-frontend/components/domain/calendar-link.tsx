"use client";

import type { MouseEvent } from "react";
import { buttonStyles } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { deviceCalendarUrl } from "@/lib/calendar";

/**
 * PRD-009: tombol membuka langsung aplikasi kalender bawaan perangkat dengan
 * acara yang sudah terisi (Apple Calendar di iPhone/iPad, Google Calendar di
 * Android). Tidak ada unduhan berkas `.ics` lebih dahulu.
 */
export function CalendarLink({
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
    event.preventDefault();
    const url = deviceCalendarUrl({
      title,
      code,
      dueDate,
      userAgent: navigator.userAgent,
    });
    window.location.href = url;
  }

  const href = deviceCalendarUrl({ title, code, dueDate });

  return (
    <a
      href={href}
      onClick={handleClick}
      className={buttonStyles("secondary", size)}
    >
      <Icon name="calendar" className="size-4" />
      Tambahkan pengingat ke kalender
    </a>
  );
}
