import type { ComponentType, SVGProps } from "react";
import {
  IconAlertTriangle,
  IconArrowBackUp,
  IconArrowLeft,
  IconBook,
  IconBookmark,
  IconBooks,
  IconCalendar,
  IconCheck,
  IconClock,
  IconCoin,
  IconEye,
  IconEyeOff,
  IconInfoCircle,
  IconLayoutDashboard,
  IconLibrary,
  IconLogout,
  IconMenu2,
  IconPlus,
  IconPrinter,
  IconQrcode,
  IconSearch,
  IconUsers,
  IconX,
} from "@tabler/icons-react";

export type IconName =
  | "book"
  | "scan"
  | "loans"
  | "reservation"
  | "dashboard"
  | "collection"
  | "returns"
  | "fines"
  | "users"
  | "search"
  | "menu"
  | "close"
  | "check"
  | "alert"
  | "plus"
  | "printer"
  | "calendar"
  | "logout"
  | "arrowLeft"
  | "clock"
  | "info"
  | "eye"
  | "eyeOff";

const map: Record<IconName, ComponentType<SVGProps<SVGSVGElement>>> = {
  book: IconBook,
  scan: IconQrcode,
  loans: IconBookmark,
  reservation: IconBooks,
  dashboard: IconLayoutDashboard,
  collection: IconLibrary,
  returns: IconArrowBackUp,
  fines: IconCoin,
  users: IconUsers,
  search: IconSearch,
  menu: IconMenu2,
  close: IconX,
  check: IconCheck,
  alert: IconAlertTriangle,
  plus: IconPlus,
  printer: IconPrinter,
  calendar: IconCalendar,
  logout: IconLogout,
  arrowLeft: IconArrowLeft,
  clock: IconClock,
  info: IconInfoCircle,
  eye: IconEye,
  eyeOff: IconEyeOff,
};

export function Icon({
  name,
  className = "size-5",
  ...props
}: { name: IconName } & SVGProps<SVGSVGElement>) {
  const Component = map[name];
  return (
    <Component
      strokeWidth={1.75}
      aria-hidden="true"
      focusable="false"
      className={className}
      {...props}
    />
  );
}
