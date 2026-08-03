"use client";

import { useEffect, useState } from "react";

import type { SelectableTable } from "@/enums";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { OptionRow } from "@/types/ui";

export function useActiveOptions(table: SelectableTable) {
  const [options, setOptions] = useState<OptionRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const supabase = createSupabaseBrowserClient();

    supabase
      .from(table)
      .select("id, name")
      .eq("is_active", true)
      .order("name")
      .then(({ data }) => {
        if (isMounted) {
          setOptions(data ?? []);
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [table]);

  return { options, isLoading };
}
