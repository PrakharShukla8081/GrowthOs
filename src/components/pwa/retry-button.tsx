"use client";
import { Button } from "@/components/ui/button";

export const RetryButton = () => <Button onClick={() => window.location.reload()}>Try again</Button>;
