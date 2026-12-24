// A canvas for tests: it draws nothing, and throws on the numbers a real one silently ignores or chokes on.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** A 2D context that draws nothing, counts calls, and throws on NaN or Infinity. */
export function paper() {
  const log = { calls: 0, saves: 0 };
  const grad = { addColorStop() {} };
  const ctx: Any = new Proxy(
    {},
    {
      get(target: Any, key: string) {
        if (key in target) return target[key];
        return (...args: unknown[]) => {
          log.calls++;
          if (key === "save") log.saves++;
          if (key === "restore") log.saves--;
          for (const a of args)
            if (typeof a === "number" && !Number.isFinite(a)) throw new Error(`${key}(${args})`);
          if (key === "ellipse" || key === "arc")
            for (const r of key === "arc" ? [args[2]] : [args[2], args[3]])
              if ((r as number) < 0) throw new Error(`${key} with a negative radius (${args})`);
          if (key === "measureText") return { width: String(args[0]).length * 9 };
          if (/^create.*Gradient$/.test(key)) return grad;
        };
      },
      set(target: Any, key: string, value: unknown) {
        if (typeof value === "number" && !Number.isFinite(value)) throw new Error(`${key} = ${value}`);
        target[key] = value;
        return true;
      },
    },
  );
  return { ctx, log };
}
