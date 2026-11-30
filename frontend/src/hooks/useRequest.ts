import { useCallback, useEffect, useRef, useState } from "react";

export function useRequest<T>() {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const active = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => active.current?.abort();
  }, []);

  const request = useCallback(async (
    url: string,
    options?: Omit<RequestInit, "signal">,
  ): Promise<T | undefined> => {
    active.current?.abort();

    const controller = new AbortController();
    active.current = controller;
    setLoading(true);
    setData(null);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Ошибка запроса: HTTP ${response.status}`);
      }

      if (response.status === 204) return undefined;

      const result = (await response.json()) as T;
      if (controller.signal.aborted) return undefined;

      setData(result);
      return result;
    } catch (err) {
      return undefined;
    } finally {
      if (!controller.signal.aborted && active.current === controller) {
        active.current = null;
        setLoading(false);
      }
    }
  }, []);

  return { request, data, loading };
}