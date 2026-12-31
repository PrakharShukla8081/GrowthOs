"use client";
import { Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { ThemePanel } from "./theme-panel";

export const ThemeButton = ({ persist = false }: { persist?: boolean }) => (
  <Dialog>
    <DialogTrigger asChild>
      <Button variant="ghost" size="icon" aria-label="Change theme"><Palette className="size-5!" aria-hidden /></Button>
    </DialogTrigger>
    <DialogContent title="Theme" description={persist ? "Saved to your account, on every device." : "Saved in this browser until you sign in."}>
      <ThemePanel persist={persist} />
    </DialogContent>
  </Dialog>
);
