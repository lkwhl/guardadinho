"use client";

import { Button } from "@/components/ui/button";

export function TentarNovamenteButton() {
  return (
    <Button type="button" size="lg" onClick={() => window.location.reload()}>
      Tentar novamente
    </Button>
  );
}
