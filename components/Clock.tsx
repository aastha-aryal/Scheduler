import { useEffect, useState } from "react";
import s from "@/styles/Landing.module.css";

export function Clock() {
  const [t, setT] = useState<number | null>(null);
  useEffect(() => {
    const d = new Date();
    setT((d.getHours() % 12) * 3600 + d.getMinutes() * 60 + d.getSeconds());
  }, []);

  return (
    <div className={s.clock} aria-hidden="true">
      <div className={s.dial}>
        <div className={s.ticks} />
        {t !== null && (
          <>
            <i className={s.hour} style={{ animationDelay: `-${t}s` }} />
            <i className={s.minute} style={{ animationDelay: `-${t % 3600}s` }} />
            <i className={s.second} style={{ animationDelay: `-${t % 60}s` }} />
          </>
        )}
        <em />
      </div>
    </div>
  );
}