"use client";

import { useEffect, useRef } from "react";

export function useDialogLifetime() {
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  return active;
}
