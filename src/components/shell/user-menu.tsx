"use client";
import { LogOut, Settings, UserRound } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { turnOffPush } from "@/components/pwa/pwa";
import { Avatar } from "@/components/ui/avatar";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth-client";
import { reloadTo } from "@/lib/navigate";

export function UserMenu({ name, email, image }: { name: string; email: string; image: string | null }) {
  async function logOut() {
    await turnOffPush().catch(() => undefined);
    const { error } = await authClient.signOut();
    if (error) return void toast.error("Couldn't log you out. Check your connection and try again.");
    reloadTo("/login");
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label="Account menu" className="flex size-11 items-center justify-center rounded-full">
        <Avatar name={name} image={image} size={36} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-w-72">
        <div className="px-2.5 py-2">
          <p className="truncate text-sm font-semibold">{name}</p>
          <p className="truncate text-sm text-muted-foreground">{email}</p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link href="/app/profile"><UserRound aria-hidden /> Profile</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link href="/app/settings"><Settings aria-hidden /> Settings</Link></DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void logOut()}><LogOut aria-hidden /> Log out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
